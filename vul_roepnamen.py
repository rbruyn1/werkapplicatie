"""
vul_roepnamen.py — eenmalig de roepnaam invullen in snelle_werkorder_log.json.

Zoekt voor elk T-nummer zonder roepnaam op het WO-zoekscherm (ook afgesloten
WO's) en neemt de roepnaam uit het resultaat over. Bestaande roepnamen blijven
ongewijzigd. Voor het schrijven wordt een back-up (.bak) gemaakt.

Gebruik (in de map van de applicatie):  python vul_roepnamen.py
"""

import asyncio
import json
import shutil

from playwright.async_api import async_playwright

from wo_aanmaken import login
from wo_toestel_werkorder import PS_PSC_URL, PS_HEADLESS, _LOG_PAD

WO_ZOEK_URL = (
    PS_PSC_URL.rstrip("/") + "/"
    + "EMPLOYEE/ERP/c/UZFM_MENU.UZFM_WO_ZK.GBL"
    "?FolderPath=PORTAL_ROOT_OBJECT.UZFM.UZFM_WERKORDER.UZFM_WO_ZK_GBL"
    "&IsFolder=false&PortalHostNode=ERP&NoCrumbs=yes&PortalKeyStruct=yes"
)


def lees_log() -> list[dict]:
    with open(_LOG_PAD, encoding="utf-8") as f:
        return json.load(f)


async def zoek_roepnaam(page, t_nummer: str) -> str:
    """Geeft de roepnaam van het toestel, of '' als die niet gevonden wordt."""
    await page.goto(WO_ZOEK_URL, wait_until="domcontentloaded", timeout=30_000)
    await page.wait_for_selector("#UZFM_WO_ZK_WRK_UZ_OBJ_ID", state="visible", timeout=20_000)
    await page.select_option("#UZFM_WO_ZK_WRK_UZ_WO_OPEN_ZK", "")  # ook afgesloten WO's
    await asyncio.sleep(0.5)
    # T-nummer als laatste invullen, anders resetten andere velden
    await page.fill("#UZFM_WO_ZK_WRK_UZ_OBJ_ID", "")
    await page.type("#UZFM_WO_ZK_WRK_UZ_OBJ_ID", t_nummer, delay=80)
    await page.keyboard.press("Tab")
    await asyncio.sleep(0.5)
    await page.click("#UZFM_WO_ZK_WRK_UZ_ZOEK")
    await page.wait_for_selector("#UZFM_WO_ZK_UZ_OMSCHR254\\$0", timeout=30_000)

    obj_el = await page.query_selector("#UZ_OBJ_ID\\$0")
    if obj_el:
        gevonden = (await obj_el.inner_text()).strip()
        if gevonden.upper() != t_nummer.upper():
            print(f"  ⚠ resultaat hoort bij {gevonden}, overgeslagen")
            return ""
    label_el = await page.query_selector("#UZFM_WO_ZK_UZ_OBJ_LABEL_ID\\$0")
    return (await label_el.inner_text()).strip() if label_el else ""


def bewaar(roepnamen: dict[str, str]) -> int:
    """Vul de roepnamen in; leest het logboek opnieuw zodat nieuwe regels behouden blijven."""
    regels = lees_log()
    aantal = 0
    for r in regels:
        naam = roepnamen.get(r.get("t_nummer"))
        if naam and not r.get("verkortingsnummer"):
            r["verkortingsnummer"] = naam
            aantal += 1
    if aantal:
        shutil.copy2(_LOG_PAD, _LOG_PAD.with_suffix(".json.bak"))
        with open(_LOG_PAD, "w", encoding="utf-8") as f:
            json.dump(regels, f, ensure_ascii=False, indent=2)
    return aantal


async def main():
    if not _LOG_PAD.exists():
        print(f"Geen logboek gevonden: {_LOG_PAD}")
        return
    te_zoeken = sorted({r["t_nummer"] for r in lees_log()
                        if r.get("t_nummer") and not r.get("verkortingsnummer")})
    if not te_zoeken:
        print("Alle regels hebben al een roepnaam.")
        return
    print(f"{len(te_zoeken)} T-nummer(s) op te zoeken")

    roepnamen = {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=PS_HEADLESS)
        page = await browser.new_page()
        if not await login(page, print):
            print("❌ Login mislukt")
            await browser.close()
            return
        await asyncio.sleep(2)
        for i, t_nummer in enumerate(te_zoeken, 1):
            try:
                naam = await zoek_roepnaam(page, t_nummer)
            except Exception as e:
                print(f"[{i}/{len(te_zoeken)}] {t_nummer}: fout — {str(e).splitlines()[0]}")
                continue
            print(f"[{i}/{len(te_zoeken)}] {t_nummer}: {naam or 'geen roepnaam gevonden'}")
            if naam:
                roepnamen[t_nummer] = naam
        await browser.close()

    print(f"✓ {bewaar(roepnamen)} regel(s) aangevuld")


if __name__ == "__main__":
    asyncio.run(main())
