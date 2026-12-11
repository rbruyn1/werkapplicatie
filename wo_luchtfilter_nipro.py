"""
wo_luchtfilter_nipro.py
=======================
Verwerkt automatisch de PO-werkorders 'Reinigen luchtfilter' voor Nipro
Surdial-X dialysetoestellen (PO freq = 3 M).

Logica:
  - Na elke scrape-cyclus worden de verse werkorders gescand
  - Een WO komt in aanmerking als:
      * status GOED
      * type PO
      * omschrijving bevat 'Reinigen luchtfilter' én 'NIPRO'
      * de geplande datum (begindatum) langer dan MIN_DAGEN_NA_GEPLANDE_DATUM
        dagen geleden is
  - Afwerken = uitvoerder invullen -> opslaan (INUITV) -> rapportage-tab ->
    taakvinkje (Ja) aanzetten -> opmerking -> oplossing aanvinken ->
    uren op de uitvoerder -> status UITGEV -> definitief opslaan -> check UITGEV
  - Enkel op de hoofdscraper-pc (scraper.lock), zodat twee pc's niet
    dezelfde WO tegelijk afwerken.

Serieel: per run wordt telkens ÉÉN WO afgewerkt. Daarna volgt een refresh
(nieuwe scrape), die de volgende WO oppakt, enzovoort. Er draait nooit meer dan
één run tegelijk, zodat processen en logregels niet door elkaar lopen.

Deduplicatie: per WO-ID wordt bijgehouden of die al verwerkt is, of mislukt is
(in-memory, reset bij herstart). Een mislukte WO wordt in die sessie niet
opnieuw geprobeerd, zodat hij de wachtrij niet blokkeert.
"""

import asyncio
import logging
import threading
from datetime import datetime, date
from pathlib import Path

log = logging.getLogger(__name__)

# ══════════════════════════════════════════════════════════════════════════════
# CONFIGURATIE — hier aanpassen
# ══════════════════════════════════════════════════════════════════════════════

# Sleutelwoorden in de omschrijving (hoofdletterongevoelig)
LUCHTFILTER_KEYWORD = "Reinigen luchtfilter"
MERK_KEYWORD        = "NIPRO"

# Enkel WO's van dit type
WO_TYPE = "PO"

# WO wordt pas verwerkt als de geplande datum MEER dan dit aantal dagen
# geleden is (de scrape geeft enkel de geplande datum, niet sinds wanneer
# de WO op GOED staat).
MIN_DAGEN_NA_GEPLANDE_DATUM = 5

# Uitvoerder + registratie
LUCHTFILTER_OPRID     = "rbruyn1"
LUCHTFILTER_UREN      = "1"
LUCHTFILTER_OPMERKING = "Filter gereinigd"

# ══════════════════════════════════════════════════════════════════════════════

# ── Log bestand ───────────────────────────────────────────────────────────────
_LOG_PAD = Path(__file__).parent / "luchtfilter_nipro_log.txt"


def _schrijf_log(msg: str):
    """Schrijft een regel naar luchtfilter_nipro_log.txt én naar de Python logger."""
    ts = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    regel = f"[{ts}] {msg}"
    log.info(f"Luchtfilter Nipro: {msg}")
    try:
        with open(_LOG_PAD, "a", encoding="utf-8") as f:
            f.write(regel + "\n")
    except Exception as e:
        log.error(f"Kon niet schrijven naar luchtfilter_nipro_log.txt: {e}")


def _trigger_refresh():
    """Vraagt de Flask app om onmiddellijk een nieuwe scrape te doen."""
    try:
        import urllib.request, json as _json
        cfg_pad = Path(__file__).parent / "config.json"
        port = 5000
        try:
            with open(cfg_pad, encoding="utf-8") as f:
                port = _json.load(f).get("server_port", 5000)
        except Exception:
            pass
        urllib.request.urlopen(
            urllib.request.Request(
                f"http://localhost:{port}/api/refresh",
                data=b"",
                method="POST"
            ),
            timeout=5
        )
        _schrijf_log("✓ Refresh getriggerd na verwerking")
    except Exception as e:
        _schrijf_log(f"⚠ Refresh trigger mislukt (niet kritiek): {e}")


# ── Hoofdscraper-check via scraper.lock ───────────────────────────────────────
_LOCK_PAD = Path(__file__).parent / "scraper.lock"


def _is_hoofdscraper() -> bool:
    """Geeft True als deze machine de hoofdscraper is (host in scraper.lock)."""
    import socket, json
    try:
        with open(_LOCK_PAD, encoding="utf-8") as f:
            data = json.load(f)
        return data.get("host", "").lower() == socket.gethostname().lower()
    except Exception:
        return False


# ── In-memory set van al verwerkte WO-ID's ────────────────────────────────────
_verwerkt: set[str] = set()
_mislukt: set[str] = set()   # mislukt in deze sessie -> niet opnieuw proberen
_verwerkt_lock = threading.Lock()
# Slot dat zorgt dat er maximaal ÉÉN run tegelijk draait (serieel). Een volgende
# scrape (elke 5 min) slaat gewoon over zolang er nog een run bezig is, en pakt
# de resterende WO's op na afloop. Zo werken nooit twee browsers tegelijk aan
# dezelfde WO en blijft de log leesbaar.
_run_slot = threading.Lock()


def _parse_datum(tekst: str) -> date | None:
    """'01-12-2026' (of '01/12/2026') -> date. Onleesbaar -> None."""
    tekst = (tekst or "").strip()[:10].replace("/", "-")
    try:
        return datetime.strptime(tekst, "%d-%m-%Y").date()
    except ValueError:
        return None


def is_luchtfilter_wo(wo: dict, vandaag: date | None = None) -> bool:
    """True als dit een Nipro-luchtfilter-PO is in status GOED die lang genoeg wacht."""
    if wo.get("status", "").upper() != "GOED":
        return False
    if wo.get("wo_type", "").upper() != WO_TYPE:
        return False
    omschr = wo.get("omschrijving", "")
    if LUCHTFILTER_KEYWORD.lower() not in omschr.lower():
        return False
    if MERK_KEYWORD.lower() not in omschr.lower():
        return False

    gepland = _parse_datum(wo.get("datum", ""))
    if gepland is None:
        return False  # datum onleesbaar -> niet automatisch afwerken
    vandaag = vandaag or date.today()
    return (vandaag - gepland).days > MIN_DAGEN_NA_GEPLANDE_DATUM


def filter_te_verwerken(werkorders: list[dict]) -> list[dict]:
    """Geeft de luchtfilter-WO's terug die nog verwerkt moeten worden."""
    if not _is_hoofdscraper():
        return []
    if _run_slot.locked():
        return []  # vorige run loopt nog; volgende scrape probeert het opnieuw
    kandidaten = [wo for wo in werkorders if is_luchtfilter_wo(wo)]
    if kandidaten:
        _schrijf_log(f"Scrape: {len(kandidaten)} luchtfilter WO('s) in aanmerking: "
                     f"{[w['wo_id'] for w in kandidaten]}")
    with _verwerkt_lock:
        te_doen = [wo for wo in kandidaten
                   if wo.get("wo_id") not in _verwerkt and wo.get("wo_id") not in _mislukt]
    if kandidaten and not te_doen:
        _schrijf_log("Alle gevonden WO's zijn al verwerkt of mislukt in deze sessie — overgeslagen")
    return te_doen


def markeer_verwerkt(wo_id: str):
    with _verwerkt_lock:
        _verwerkt.add(wo_id)


def markeer_mislukt(wo_id: str):
    with _verwerkt_lock:
        _mislukt.add(wo_id)


# ── Playwright: WO afwerken ───────────────────────────────────────────────────

async def verwerk_luchtfilter_wo(page, wo_id: str, stap_log=None) -> dict:
    """
    Navigeer naar bestaande WO (GOED), vul in en zet op UITGEV:
      uitvoerder -> opslaan (INUITV) -> rapportage -> taakvinkje Ja ->
      opmerking -> oplossing aanvinken -> uren -> UITGEV -> definitief opslaan
    """
    from wo_ro_staalname import PS_USER, WO_DETAIL_URL

    async def _zoek_frame(page):
        tc = page
        for f in page.frames:
            try:
                if f.name == "TargetContent":
                    tc = f
                    break
            except Exception:
                pass
        if tc is page:
            for f in page.frames:
                try:
                    el = await f.query_selector('[id="UZFM_WO_WERKUUR_UZ_WO_UREN$0"]')
                    if el:
                        tc = f
                        break
                except Exception:
                    pass
        return tc

    def log_(msg):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"[{ts}] LUCHTFILTER {wo_id}: {msg}")
        if stap_log:
            stap_log(msg)

    log_(f"Start verwerking WO {wo_id}")

    url = WO_DETAIL_URL.format(wo_id=wo_id)
    await page.goto(url, wait_until="domcontentloaded", timeout=30_000)
    await page.wait_for_selector("#UZFM_WO_UZ_WO_STATUS", state="visible", timeout=20_000)
    status = (await page.locator("#UZFM_WO_UZ_WO_STATUS").inner_text(timeout=5_000)).strip()
    log_(f"Stap 1: ✓ WO geladen — status = '{status}'")
    if status.upper() != "GOED":
        raise RuntimeError(f"WO heeft status '{status}' i.p.v. GOED — niet verwerkt")

    # ── Uitvoerder ────────────────────────────────────────────────────────────
    uitvoerder_field = '[id="UZFM_WO_UITVOER_OPRID$0"]'
    log_(f"Stap 2: Uitvoerder ← '{LUCHTFILTER_OPRID}'")
    await page.click(uitvoerder_field)
    await page.keyboard.press("Control+a")
    await page.type(uitvoerder_field, LUCHTFILTER_OPRID, delay=50)
    await page.keyboard.press("Tab")
    await asyncio.sleep(2)
    log_("Stap 2: ✓ Uitvoerder ingevuld")

    # ── Eerste opslaan -> INUITV ──────────────────────────────────────────────
    log_("Stap 3: [KLIK] Opslaan -> wachten op INUITV")
    await page.click('[id="#ICSave"]')
    await asyncio.sleep(2)
    for poging in range(15):
        await asyncio.sleep(3)
        try:
            st = (await page.locator("#UZFM_WO_UZ_WO_STATUS").inner_text(timeout=5_000)).strip()
            log_(f"Stap 3: Status = '{st}' (poging {poging+1})")
            if st == "INUITV":
                log_("Stap 3: ✓ INUITV bereikt")
                break
        except Exception as e:
            log_(f"Stap 3: Status niet leesbaar: {e}")
    else:
        raise RuntimeError("Status werd niet INUITV na opslaan (timeout)")

    # ── Rapportage-tab ────────────────────────────────────────────────────────
    tc = await _zoek_frame(page)
    log_(f"Stap 4: ✓ Frame = '{getattr(tc, 'name', 'page')}'")
    log_("Stap 4: [KLIK] Rapportage-tab")
    for selector in ["#ICPanel2", "#ICTAB_2"]:
        try:
            btn = await tc.query_selector(selector)
            if btn:
                await tc.click(selector)
                break
        except Exception:
            pass
    await tc.wait_for_selector("#UZFM_WO_WRK_UZ_WO_COMMENT", state="visible", timeout=20_000)
    log_("Stap 4: ✓ Rapportage-tab geladen")

    # ── Taakvinkje (Ja) aanzetten ─────────────────────────────────────────────
    # Het aanklikken verstuurt een server-actie (submitAction) -> pagina
    # opnieuw laten settelen en het frame opnieuw bepalen.
    vink = '[id="UZFM_WO_WRK_UZ_WAARDE_VLAG_JA$0"]'
    log_("Stap 5: Taakvinkje (Ja) aanzetten")
    await tc.wait_for_selector(vink, state="visible", timeout=15_000)
    if await tc.is_checked(vink):
        log_("Stap 5: ✓ Vinkje stond al aan")
    else:
        await tc.click(vink)
        await asyncio.sleep(3)
        tc = await _zoek_frame(page)
        await tc.wait_for_selector("#UZFM_WO_WRK_UZ_WO_COMMENT", state="visible", timeout=20_000)
        if not await tc.is_checked(vink):
            raise RuntimeError("Taakvinkje (Ja) staat niet aan na aanklikken")
        log_("Stap 5: ✓ Vinkje aangezet")

    # ── Opmerking ─────────────────────────────────────────────────────────────
    log_(f"Stap 6: Opmerking ← '{LUCHTFILTER_OPMERKING}'")
    await tc.fill("#UZFM_WO_WRK_UZ_WO_COMMENT", LUCHTFILTER_OPMERKING)
    log_("Stap 6: ✓ Opmerking ingevuld")

    # ── Status -> UITGEV ──────────────────────────────────────────────────────
    log_("Stap 7: Status instellen op UITGEV")
    await tc.select_option("#UZFM_WO_WRK_UZ_WO_STAT_WZ_TECH\\$70\\$", "UITGEV")
    await asyncio.sleep(0.5)
    log_("Stap 7: ✓ Status UITGEV geselecteerd")

    # ── Oplossing aanvinken ───────────────────────────────────────────────────
    log_("Stap 8: [KLIK] Oplossing checkbox")
    await tc.click("#UZFM_WO_WRK_UZ_WO_OPLOSSING")
    await asyncio.sleep(1)
    log_("Stap 8: ✓ Oplossing aangevinkt")

    # ── Werkuren ──────────────────────────────────────────────────────────────
    log_(f"Stap 9: Werkuren — {LUCHTFILTER_UREN}u op {LUCHTFILTER_OPRID}")
    oprid_field = '[id="UZFM_WO_WERKUUR_OPRID$0"]'
    uren_field  = '[id="UZFM_WO_WERKUUR_UZ_WO_UREN$0"]'

    # OPRID enkel invullen als het niet de ingelogde user is
    if LUCHTFILTER_OPRID != PS_USER:
        for poging in range(10):
            await tc.click(oprid_field)
            await asyncio.sleep(0.2)
            await page.keyboard.press("Control+a")
            await page.keyboard.press("Delete")
            await asyncio.sleep(2)
            await tc.type(oprid_field, LUCHTFILTER_OPRID, delay=80)
            await page.keyboard.press("Tab")
            await asyncio.sleep(3)
            try:
                naam_field = '[id="UZ_GEBR_HISTVW2_UZ_NAAM_VOLLEDIG$0"]'
                naam_tekst = await tc.locator(naam_field).inner_text(timeout=5_000)
                if naam_tekst.strip():
                    log_(f"  ✓ Naam '{naam_tekst.strip()}'")
                    break
            except Exception as e:
                log_(f"  Naam niet leesbaar (poging {poging+1}): {e}")
    else:
        log_(f"  Ingelogde user = {LUCHTFILTER_OPRID} -> OPRID overslaan")

    await asyncio.sleep(1)
    await tc.click(uren_field)
    await asyncio.sleep(0.5)
    await page.keyboard.press("Control+a")
    await tc.type(uren_field, LUCHTFILTER_UREN, delay=100)
    await asyncio.sleep(0.5)
    await page.keyboard.press("Tab")
    await asyncio.sleep(1)
    try:
        val = await tc.locator(uren_field).input_value()
        log_(f"  ✓ Uren = '{val}'")
    except Exception:
        log_("  ✓ Uren ingevuld")
    log_("Stap 9: ✓ Werkuren klaar")

    # ── Definitief opslaan -> UITGEV ──────────────────────────────────────────
    log_("Stap 10: [KLIK] Definitief opslaan -> wachten op UITGEV")
    await page.click('[id="#ICSave"]')
    await asyncio.sleep(2)
    for poging in range(100):
        await asyncio.sleep(2)
        try:
            st = (await page.locator("#UZFM_WO_UZ_WO_STATUS").inner_text(timeout=5_000)).strip()
            log_(f"Stap 10: Status = '{st}' (poging {poging+1})")
            if st == "UITGEV":
                log_("Stap 10: ✓ Eindstatus UITGEV bereikt")
                break
        except Exception as e:
            log_(f"Stap 10: Status niet leesbaar: {e}")

    eindstatus = ""
    try:
        eindstatus = (await page.locator("#UZFM_WO_UZ_WO_STATUS").inner_text(timeout=5_000)).strip()
    except Exception:
        pass
    if eindstatus != "UITGEV":
        return {"ok": False, "wo_id": wo_id, "status": eindstatus,
                "fout": f"Eindstatus '{eindstatus}' i.p.v. UITGEV"}
    log_(f"✓ WO {wo_id} klaar — eindstatus: '{eindstatus}'")
    return {"ok": True, "wo_id": wo_id, "status": eindstatus, "fout": None}


async def verwerk_alle(werkorders: list[dict], stap_log=None) -> list[dict]:
    """
    Werkt telkens ÉÉN luchtfilter-WO af (de eerstvolgende), en vraagt daarna een
    refresh aan; de nieuwe scrape start de run voor de volgende WO.
    Maximaal één run tegelijk (zie _run_slot).
    """
    if not _is_hoofdscraper():
        return []

    # Serieel: is er al een run bezig, dan doet deze niets; de volgende scrape
    # pakt de resterende WO's op na afloop.
    if not _run_slot.acquire(blocking=False):
        return []
    resultaten: list[dict] = []
    try:
        with _verwerkt_lock:
            te_verwerken = [wo for wo in werkorders
                            if is_luchtfilter_wo(wo)
                            and wo.get("wo_id") not in _verwerkt
                            and wo.get("wo_id") not in _mislukt][:1]
        if te_verwerken:
            resultaten = await _verwerk_lijst(te_verwerken, stap_log)
    finally:
        _run_slot.release()

    # Refresh pas NA vrijgave van het slot, zodat de scrape die erop volgt de
    # volgende WO meteen kan oppakken. Niet bij een mislukte login (lege
    # resultaten), anders ontstaat een lus van loginpogingen.
    if resultaten:
        _trigger_refresh()
    return resultaten


async def _verwerk_lijst(te_verwerken: list[dict], stap_log=None) -> list[dict]:
    """Werkt de WO's één voor één af (zie verwerk_alle)."""
    from wo_ro_staalname import login, PS_HEADLESS
    from playwright.async_api import async_playwright

    def log_(msg):
        _schrijf_log(msg)
        if stap_log:
            stap_log(msg)

    _schrijf_log(f"START verwerking — {len(te_verwerken)} WO('s): "
                 f"{[w['wo_id'] for w in te_verwerken]}")
    resultaten = []

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=PS_HEADLESS)
        context = await browser.new_context(viewport={"width": 1280, "height": 900}, locale="nl-BE")
        page    = await context.new_page()
        try:
            _schrijf_log("Login poging...")
            if not await login(page, log_):
                _schrijf_log("❌ Login mislukt — luchtfilter WO's niet verwerkt")
                return []  # geen refresh-lus bij login-problemen; volgende scrape probeert opnieuw
            _schrijf_log("✓ Login geslaagd")

            for wo in te_verwerken:
                wo_id = wo["wo_id"]
                _schrijf_log(f"══ Start WO {wo_id} ══")
                try:
                    res = await verwerk_luchtfilter_wo(page, wo_id, stap_log=stap_log)
                    resultaten.append(res)
                    if res["ok"]:
                        markeer_verwerkt(wo_id)
                        _schrijf_log(f"══ WO {wo_id} ✓ KLAAR — eindstatus: {res['status']} ══")
                    else:
                        markeer_mislukt(wo_id)
                        _schrijf_log(f"══ WO {wo_id} ❌ MISLUKT: {res['fout']} — "
                                     f"in deze sessie niet opnieuw geprobeerd ══")
                except Exception as exc:
                    markeer_mislukt(wo_id)
                    _schrijf_log(f"══ WO {wo_id} ❌ UITZONDERING: {exc} — "
                                 f"in deze sessie niet opnieuw geprobeerd ══")
                    resultaten.append({"ok": False, "wo_id": wo_id, "fout": str(exc)})
        finally:
            await browser.close()

    _schrijf_log(f"EINDE — {sum(1 for r in resultaten if r['ok'])}/{len(resultaten)} geslaagd")
    return resultaten
