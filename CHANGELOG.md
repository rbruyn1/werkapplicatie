# Changelog

Alle noemenswaardige wijzigingen aan deze applicatie worden hier bijgehouden.
Dit bestand is gestart op 17/09/2026 — wijzigingen van vóór die datum staan
niet met terugwerkende kracht vermeld (zie `git log` voor de volledige
historiek).

## 2026-12-28

### Snelle werkorder — roepnaam in het logboek
- Het logboek toont naast het T-nummer nu ook de roepnaam (verkortingsnummer).
  Oudere regels en ingaves met een rechtstreeks T-nummer tonen "—".
- Filterveld boven het logboek: toont enkel de regels van één roepnaam (of T-nummer).
- Eenmalig script `vul_roepnamen.py` vult de roepnaam aan bij bestaande regels.
- Wordt het invoerveld gewijzigd, dan moet het toestel opnieuw opgezocht worden.

## 2026-12-11

### Seizoenslooks voor alle feestdagen + configuratiemenu (nieuw: `static/seizoen.js`)
- Nieuwe seizoensmotor die `kerst.js` vervangt, met vijf thema's die elk jaar vanzelf aan- en uitgaan:
  **Kerst** (10 dec t/m 5 jan), **Sinterklaas** (15 nov t/m 6 dec), **Halloween** (24 t/m 31 okt),
  **Pasen** (14 dagen vóór paaszondag t/m paasmaandag, elk jaar uitgerekend) en
  **Nationale feestdag** (14 t/m 21 juli). Per thema eigen kleuren, snoer (lampjes, eitjes,
  vlaggetjes), groet, lettertype (lokaal in `static/fonts/`, SIL OFL) en bling: o.a. pepernoten en
  gouden sterren, gloeiende vonken met vleermuizen en spinnetjes, bloemblaadjes en een hoppende haas,
  confetti en vuurwerk in zwart-geel-rood.
- **Configuratiemenu per browser:** klein tandwiel links boven in de lege header-marge. Hoofdschakelaar,
  per thema aan/uit (geldt voor die periode; volgend jaar weer aan), "Voorbeeld" per thema, en beweging
  Uit / Rustig / Vol. Voorbeeld ook via de URL: `?thema=kerst|sinterklaas|halloween|pasen|nationale`.
- Dezelfde regels als bij kerst: alles is een overlay, de indeling verschuift niet (per thema op alle
  7 pagina's en 2 breedtes vergeleken), de bling dooft aan de onderkant van de werkbalk, en bij
  "minder beweging" in Windows staat de beweging uit. Een dashboard dat dagenlang openstaat, schakelt
  om middernacht zelf naar het juiste thema.
- Overgenomen: de oude "lampje uit"-vlag van `kerst.js` geldt eenmalig voor de eerstvolgende kerstperiode.
- **Actief sinds 13 december:** de 7 pagina's laden `seizoen.js`; `kerst.js` is verwijderd. De kerstlook
  ziet er hetzelfde uit; nieuw is het tandwieltje links boven (het lichtsnoer begint daardoor 22px
  verder van de linkerrand). Per pagina gecontroleerd op de echte pagina's: indeling identiek.

## 2026-12-10

### Kerstlook (nieuw: `static/kerst.js`)
- Zachte kerstlook die **elk jaar automatisch** actief is van **10 december t/m 5 januari** (over
  de jaargrens heen, geen jaartal in de code): warme neutrale tinten (achtergrond, randen, grijze
  tekst) en een dun lichtsnoer met kleine sterretjes bovenaan het scherm.
- **De indeling blijft ongewijzigd:** het snoer ligt als overlay in de 14px padding van de header,
  verschuift geen enkel element en blokkeert geen klikken (behalve de lampjes zelf). Per pagina
  gecontroleerd: geen enkel element verschoven. Statuskleuren (groen/rood/oranje/geel) en de
  accentkleur blijven ongewijzigd, zodat statussen leesbaar blijven.
- **Dashboard:** de tekst "Prettige feestdagen" (lettertype Dancing Script, lokaal meegeleverd in
  `static/fonts/`, SIL Open Font License) staat in de vrije ruimte van de werkbalk tussen de
  Com-Server-knop en de radio. Ook dit is een overlay: verschuift niets, en past de lettergrootte aan
  de beschikbare ruimte aan of verdwijnt als er te weinig plaats is. De werkbalk zelf krijgt een warme tint.
- **Dashboard-bling:** een zacht sneeuwgordijn (ijsblauwe stipjes, sneeuwkristallen en enkele gouden
  glitterstipjes) dat door de header en werkbalk valt en **aan de onderkant van de werkbalk dooft**: boven
  de tabellen en meetwaarden valt niets, zodat data leesbaar blijft. Daarnaast willekeurige glinsters op
  lege plekken (nooit op knoppen of tekst), af en toe een vallende ster en een zachte gouden gloed op de
  groet. Alles is klik-doorlaatbaar, pauzeert in een verborgen tabblad en staat uit bij "minder beweging"
  in Windows. Intensiteit en tempo staan bovenaan `kerst.js` (`BLING`, `SNEEUW_PER_1000PX`, ...).
- Op alle pagina's behalve de afdrukpagina met ticketten (`ro_ticketten`); in print verdwijnt alles.
- Uitzetten: klik op een lampje (wordt onthouden in die browser). Terug aan of buiten de periode
  bekijken: `?kerst=aan` achter de URL; `?kerst=uit` zet hem uit. Periode en kleuren staan bovenaan
  `kerst.js`. Respecteert "minder beweging" (dan geen flikkering).

### Nipro luchtfilter-PO's automatisch afwerken (nieuw: `wo_luchtfilter_nipro.py`)
- Nieuwe automatische verwerker, naast Lage Temperatuur en Melkkoppelingen, die na elke
  scrape de PO-werkorders "Reinigen luchtfilter" voor Nipro (Surdial-X, PO freq 3 M)
  afwerkt. Een WO komt in aanmerking als: status **GOED**, type **PO**, omschrijving bevat
  "Reinigen luchtfilter" én "NIPRO", en de geplande datum is **meer dan 5 dagen** geleden
  (de scrape geeft enkel de geplande datum, niet sinds wanneer een WO op GOED staat).
- Afwerking: uitvoerder `rbruyn1` → opslaan (INUITV) → rapportage-tab → taakvinkje "Ja"
  aanzetten → opmerking "Filter gereinigd" → oplossing aanvinken → **1 uur** op
  `rbruyn1` → UITGEV → definitief opslaan → eindstatus controleren.
- Enkel op de hoofdscraper-pc (zoals Lage Temperatuur); elke WO max. één keer per sessie.
- **Serieel:** per run wordt telkens één WO afgewerkt, daarna volgt een refresh die de volgende
  oppakt. Er draait nooit meer dan één run tegelijk, dus processen en logregels lopen niet
  meer door elkaar. Een mislukte WO wordt in die sessie niet opnieuw geprobeerd (blokkeert de
  wachtrij niet); bij een mislukte login volgt geen refresh (geen lus van loginpogingen).
- Instellingen (sleutelwoorden, aantal dagen, uitvoerder, uren, opmerking) staan bovenaan
  `wo_luchtfilter_nipro.py`. Eigen logbestand `luchtfilter_nipro_log.txt`, zichtbaar op de
  logpagina onder "Luchtfilter Nipro".

## 2026-11-20

### Snelle werkorder — uitvoerder en werkuren op de echte gebruiker
- Voorheen werd bij een snelle toestel-WO (`wo_toestel_werkorder.py`) het Uitvoerder-veld
  en de werkuren altijd op `rbruyn1` gezet, ook als een andere gebruiker de WO aanmaakte.
- Nu wordt het OPRID van de Windows-gebruiker gebruikt via `bepaal_uitvoerder()`
  (`uitvoerder_utils.py`), zoals bij de RO-staalnamen. De gebruiker moet voorkomen in
  `werkuren_users` in `config.json`; een onbekend account valt terug op `rbruyn1`, het
  account `sa_water` (master-scraper-PC) blijft `rbruyn1`.

### Service rapporten — werkuren enkel op de uitvoerder
- Voorheen werd bij een andere gebruiker dan `rbruyn1` een urenlijn ingevuld voor
  **alle** gebruikers in `werkuren_users` (ook voor `rbruyn1`); enkel als de uitvoerder
  `rbruyn1` was, werd het beperkt tot zijn eigen lijn.
- Nu komt er altijd één urenlijn, voor de uitvoerder (het OPRID van de Windows-gebruiker).
  Staat die niet in `werkuren_users`, dan worden de uren op `rbruyn1` gezet (met een
  waarschuwing in de log), zodat er altijd uren ingevuld worden.

### Logs — changelog lezen in de app
- Op de Logs-pagina staat onder "Overzichten" een nieuw item "📝 Changelog" dat
  `CHANGELOG.md` toont (nieuwe route `/api/changelog` in `app.py`).

## 2026-10-28

### CCS-containerbestelling — wachtrij en "precies één keer per event" (dubbele bestellingen)
- Probleem: op zaterdag 24/10 werden containers 2.1 en 1.2 besteld (ESS + WO) en op
  maandag 26/10 nog eens, terwijl die events al verwerkt waren. Oorzaak: een
  bestelling kon op twee manieren starten (de log-watcher op de master én het
  dashboard in de browser, 6 s nadat de groene herstel-popup verschijnt) en de
  ontdubbeling zat enkel in het geheugen, per container en maximaal 10 minuten.
  Een dashboard dat na het weekend opende, toonde de nog onbevestigde herstel-alerts
  van zaterdag en bestelde dezelfde events opnieuw (de popups komen 6 s na elkaar,
  vandaar 11:50:44 en 11:50:51). Daarnaast liepen twee containers parallel, elk met
  een eigen browser en PeopleSoft-sessie.
- **Wachtrij**: de watcher en het dashboard zetten bestellingen nu achteraan één
  wachtrij; een worker voert ze na elkaar uit (FIFO), dus nooit meer twee
  PeopleSoft-sessies tegelijk. Een wachtende bestelling blijft status `bezig`
  houden, zodat de scraper-master niet herstart zolang er nog iets in de rij staat.
- **Eén keer per event**: elk event wordt geïdentificeerd door zijn CCS-logregel
  (bv. `24.10.2026 09:23:53 container 2.1 enabled`; de watcher en het dashboard geven
  die beide mee). Wat er per event al gebeurd is, staat duurzaam in
  `ccs_bestel_staat.json` (enkel de 20 recentste events per container; in `.gitignore`).
  Is een event al volledig verwerkt, dan wordt een nieuwe trigger genegeerd
  (WARNING in `app.log`: "dubbele trigger genegeerd"). Een nieuw event voor dezelfde
  container wordt wel gewoon besteld.
- Lukt de ESS-aanvraag maar faalt de werkorder daarna, dan bestelt een nieuwe poging
  de ESS niet opnieuw: de ESS wordt meteen bewaard en enkel de WO wordt herhaald.
- Events van vóór deze update staan niet in `ccs_bestel_staat.json`: een nog
  onbevestigde herstel-alert van vóór de update kan dus één keer opnieuw bestellen.

## 2026-10-19

### CCS-containerbestelling — meerdere regels in dezelfde seconde
- `CcsLogWatcher` bewaart naast het tijdstempel van de laatst verwerkte regel nu ook
  hoeveel regels met **exact** dat tijdstempel al verwerkt zijn (`ccs_watch_staat.json`:
  `{"CCS 465": {"ts": ..., "n": ...}}`). Twee containers die in dezelfde seconde
  wisselen, worden zo allebei precies één keer verwerkt, ook als ze in
  verschillende pollrondes binnenkomen. Het oude formaat (enkel een tijdstempel)
  wordt automatisch omgezet zonder iets opnieuw af te spelen.

### Com-Server reset — master-herstart wacht op een lopende reset
- `_er_lopen_taken()` (herstart van de scraper-master na een update op een andere
  pc) kent nu ook een lopende Com-Server reset (`comserver.is_bezig()`): de master
  wacht met herstarten tot de reset klaar is, i.p.v. de telnet-sessie te onderbreken.

## 2026-10-17

### Com-Server reset — werkt met de echte toestellen
- Het setup-menu van de W&T Com-Server Highspeed zit op **TCP-poort 1111**, niet op
  23 (`poort` per Com-Server instelbaar in `config.json`). Het menu verschijnt pas
  nadat de client de telnet-opties ECHO en SGA aanvaardt (zoals PuTTY); de eigen
  telnet-client in `comserver.py` doet dat (`telnetlib` bestaat niet meer vanaf
  Python 3.13). Blijft het menu toch weg, dan wordt af en toe ENTER gestuurd en
  staat in `logs/comserver.log` wat de Com-Server stuurde.
- Mislukte automatische pogingen tellen niet meer mee voor het maximum van 3
  resets per 24 u (enkel geslaagde). Na elke poging geldt wel de cooldown.
- **Reset vanaf een andere pc dan de logging-pc**: pc's mogen onderling niet
  rechtstreeks communiceren, dus de dashboardknop zet een verzoekbestand in
  `comserver_verzoeken\` op de gedeelde map. De app op `UZLDT11866` kijkt daar elke
  3 s, voert de reset uit, schrijft `resultaat_<id>.json` en verwijdert het
  verzoek; het dashboard wacht op dat resultaat. Het IP moet in de lijst met
  Com-Servers staan, verzoeken ouder dan 3 minuten worden niet meer uitgevoerd en
  een verzoek dat niet verwijderd kan worden, wordt maar één keer uitgevoerd.
  De map staat in `.gitignore`.

## 2026-10-16

### Com-Server reset (W&T, via telnet)
- Nieuw `comserver.py`: reset via telnet zoals manueel via WuTility/PuTTY
  (hoofdmenu `2` SETUP System → `7` Reset → `Y`). Enkel op de logging-pc
  `UZLDT11866` (`COMSERVER_RESET_PC`) en enkel naar de IP's uit `config.json` →
  `comservers` (standaard 192.168.10.10 en 192.168.10.11, zonder telnet-wachtwoord).
- Dashboard: knop **🔌 Com-Server reset** in de statusbalk (na de type-filters):
  Com-Server kiezen, bevestigen, resultaat en stappen zien. API:
  `GET /api/comserver`, `POST /api/comserver/reset`,
  `GET /api/comserver/reset-status/<id>`.
- Automatische bewaking (enkel op `UZLDT11866`, opt-in): per Com-Server staan in
  `comservers[].bestanden` de logs die eraan hangen (namen uit `ro_logs`/`hr_logs`,
  `ccs_log` of een pad). Is **één** van die bestanden langer dan `stale_minuten`
  (standaard 15) niet bijgewerkt, dan volgt een reset (één stilgevallen poort
  volstaat). Cooldown `cooldown_minuten` (standaard 60) en maximaal 3 resets per
  24 u; elke reset of mislukking gaat naar Matrix. Staat in `comserver_staat.json`.
  Zonder `bestanden` is alleen handmatig resetten actief.
- Eigen log `logs/comserver.log` (op de Logs-pagina voor iedereen zichtbaar):
  detectie, telnet-stappen, resultaat en wie de reset aanvroeg.
- Logs-pagina: de RO-formulierenlog is enkel nog zichtbaar voor het Windows-account
  `rbruyn1` (niet voor `sa_water`). Onbekende Windows-accounts vielen daarvoor
  terug op `config.json` → `username` en zagen de log dus ook.

### Scraper-master herstart mee na een update op een andere pc
- Na een update via de knop herstart de pc van de gebruiker, maar de scraper-master
  bleef op de oude code draaien. Nu zet die pc het vlagbestand `herstart_master.flag`
  in de gedeelde map (enkel als de master een andere pc is). De master kijkt elke 5 s,
  wist het bestand en herstart zichzelf (zelfde mechanisme als na een update).
- De master wacht met herstarten tot er geen PeopleSoft-taak meer loopt (RO-sheets-ronde
  of een job met status "bezig"), maximaal 15 minuten, en start intussen geen nieuwe
  RO-sheets-ronde. Zijn `scraper.lock` blijft staan, zodat geen andere pc master wordt.
- Een vlagbestand van vóór het opstarten van de master wordt bij het opstarten gewist.
  Kan de vlag niet gewist worden, dan herstart de master niet (anders eindeloos herstarten).
- `herstart_master.flag` staat in `.gitignore`.
- Werkt enkel voor de update-knop (`/api/update-nu`), niet voor een handmatige `git pull`.

### RO-formulieren: taken op het werkorder
- Het automatisch aangemaakte WO krijgt nu taaklijnen met de tekstwaarden uit het
  formulier: 0000001962 aantal zakken zout, 0000001963 ingangsdruk, 0000001964
  stand waterteller, 0000001965 Soft Control, 0000001966 geleidbaarheid,
  0000001967 controle hittedesinfectie, 0000001968 opmerkingen (in die volgorde).
- De commentaar van het WO bevat het aantal zakken zout niet meer ("Zout aangevuld +
  algemene controle — ingave formulier …"): dat staat nu in de taak 0000001962.
- Een leeg veld of "nvt" (ook "NVT", "n vt", "n.v.t.") geeft géén taaklijn. Andere
  waarden, ook "0", wel. Regeleinden in opmerkingen worden een spatie en de tekst
  wordt begrensd op 250 tekens (wordt gelogd).
- De kolom wordt in de sheet gezocht op een deel van de header, hoofdletter- en
  spatie-ongevoelig (zie `TAKEN` in `wo_ro_sheets.py`; "Controle SoftControl" wordt
  gevonden met "softcontrol"). Per taak overschrijfbaar via `ro_sheets.taak_kolommen`
  (`{"0000001963": "zoekwoord"}`). Wordt een kolom niet gevonden, dan staat dat met
  de headers in `logs/ro_sheets_wo.log` en wordt die taak overgeslagen.
- De taken worden ingevuld vóór het definitief opslaan (UITGEV). Daarna worden de
  taak-ID's teruggelezen en vergeleken. Lukt het invullen niet (taak niet herkend,
  taaklijn 0 al ingevuld) of klopt de controle niet, dan volgt de popup-alert zoals
  bij andere fouten en moet het WO manueel nagekeken worden: het staat dan mogelijk
  nog op INUITV, zonder werkuren.
- Ingaven die vóór deze wijziging al verwerkt waren (`ro_sheets_staat.json`) krijgen
  niet achteraf taken.
- `ro_sheets.taken_toevoegen: false` schakelt dit uit. Dry-run logt de taken die
  aangemaakt zouden worden.
- Nieuwe gedeelde helpers in `wo_aanmaken.py`: `vul_taaklijnen_tekst` en
  `lees_taak_ids`. `dialyse_resultaten.py` is ongewijzigd.

### RO-formulieren → automatisch werkorder (eerste versie)
- Nieuwe module `wo_ro_sheets.py`: pollt elke 5 minuten de Google Sheets achter
  de RO-formulieren (RO1 465, RO2 465, RO 304) en maakt voor elke nieuwe ingave
  een WO "Aanvullen zout + algemene controle" aan met 1 werkuur voor `rbruyn1`
  (status UITGEV, zelfde aanpak als de CCS-container-WO).
- Draait enkel op de scraper-master, in een eigen achtergrondthread.
- Eerste keer = baseline: bestaande rijen worden niet verwerkt. Elke rij wordt
  maar één keer verwerkt (`ro_sheets_staat.json`). Bij een fout geen blinde
  herpoging, wel een popup-alert om manueel aan te maken.
- Staat standaard UIT en in `dry_run`: zet in `config.json` onder `ro_sheets`
  `enabled: true`, vul de T-nummers in en zet pas daarna `dry_run` op `false`.
  Zie `config.example.json`. Log: `logs/ro_sheets_wo.log`. Dat log is in de
  Logs-pagina enkel zichtbaar als het Windows-account van de pc `rbruyn1` is
  (dus niet voor `sa_water` op de master-pc); voor anderen ontbreekt het in de
  lijst en geeft het 404.
- `vul_werkuren_lijn` controleert het urenveld nu tegen de meegegeven uren i.p.v.
  hard tegen 0.5.

## 2026-10-15

### CCS-containerbestelling — gemiste `enabled`-regels
- Probleem: de log-watcher op `CCS_error.txt` werkte met een bytepositie en
  `watchdog`. Wordt het bestand ingekort, of valt `watchdog` op de netwerkshare
  stil (de share viel o.a. rond 23:00 weg), dan werd een `enabled`-regel (= vat
  vervangen → ESS-bestelling + WO) stilletjes gemist, en regels tijdens een
  herstart werden nooit ingehaald.
- Nu verwerkt `CcsLogWatcher` de regels op **tijdstempel** (bewaard in
  `ccs_watch_staat.json`), bij elke wijziging én elke 30 s (polling-vangnet).
  Onvolledig geschreven regels worden pas verwerkt als ze compleet zijn. Gemiste
  regels na een herstart worden ingehaald tot 24 u terug; oudere worden enkel als
  WARNING gelogd om late of dubbele bestellingen te vermijden. De eerste keer
  wordt geen historiek afgespeeld.

### Werkuren — naamverificatie
- `wo_aanmaken.py`: de verwachte naam uit `config.json` stond dubbel verkeerd
  gecodeerd (`JOSÃƒâ€° RYDANT`), waardoor de controle 10 keer faalde (±75 s extra).
  `_naam_norm()` herstelt zulke tekst en negeert accenten en hoofdletters.
  Dezelfde vergelijking staat nog (niet aangepast) in `wo_lage_temperatuur.py` en
  `wo_ro_staalname.py`.

## 2026-10-14

### Service rapporten — Vantive-rapporten met onleesbare PDF-tekst
- Sommige Vantive-service rapporten (Salesforce-export) hebben een font zonder
  bruikbare tekenmapping: `pdfplumber` gaf enkel `(cid:..)`-rommel, waardoor geen
  enkel veld werd herkend. `_pdf_tekst()` detecteert dat en valt automatisch terug
  op OCR (PyMuPDF rendert de pagina, Tesseract leest `nld+eng` met `--psm 6`).
- Formaatdetectie voor Vantive versoepeld (`Servicerapport` i.p.v. verplicht
  `Detail Servicerapport`); de regex's tolereren een ontbrekende of vervormde dubbele
  punt (OCR); `Repair` als waarde bij Type Verzoek werd verward met het `Repair`-label
  in de interventietabel (nu enkel aan regelbegin gematcht).
- Nieuwe pakketten `pymupdf` en `pytesseract` (`requirements.txt`, `installeer.ps1`
  en automatische installatie bij het opstarten). Tesseract zelf: zie hieronder.

### Service rapporten — OCR-terugval (Tesseract) opstarten
- Tesseract wordt nu ook gevonden als het niet op PATH staat (standaardmap
  `C:\Program Files\Tesseract-OCR`). Winget draait enkel nog bij een echt
  ontbrekende installatie, i.p.v. bij elke start.
- Het Nederlandse taalpakket komt in een eigen map `tessdata\` naast `app.py`
  (eng + nld) en `TESSDATA_PREFIX` wijst daarheen. Dat werkt zonder
  adminrechten; voorheen faalde de download met "Permission denied" op
  `C:\Program Files`. De map staat in `.gitignore`.
- `fitz` vervangen door `pymupdf` (de oude import gaf bij elke start een
  waarschuwing). Vereist PyMuPDF 1.24.3 of nieuwer; een oudere versie wordt bij
  het opstarten automatisch bijgewerkt. De OCR-code valt voor de zekerheid nog
  terug op `fitz`.

### Herstart na "update nu"
- Op Windows geeft `os.execv` de PowerShell-prompt meteen terug terwijl de app
  op de achtergrond doorloopt. Vermoedelijk bleef daardoor een verweesde
  instantie poort 5000 bezet houden (Werkzeug laat op Windows dubbele binding
  toe), zodat de herstarte app geen verzoeken kreeg en pas na meerdere
  handmatige herstarts werkte.
- `python app.py` start nu eerst een kleine supervisor die de echte app als
  kindproces draait en in de voorgrond van de console blijft. Na een update
  sluit de app af met exitcode 75 en start de supervisor meteen een verse
  instantie (nieuwe code, zelfde console, poort vrij). Ctrl+C stopt alles.
- `start.py` zet zelf `WO_SUPERVISED`, zodat er niet dubbel gesupervised wordt.
  Zonder supervisor (andere opstartwijze) blijft de oude `os.execv`-herstart
  gelden.
- De eerste herstart naar deze versie verliep nog via de oude code; de nieuwe
  herstart wordt pas bij de update daarna gebruikt.

## 2026-10-12

### RO-resultaten — keuze bij meerdere gevonden werkorders
- Bij "WO opzoeken" op de RO-resultaten werd altijd stilzwijgend de eerste
  gevonden WO genomen. Worden er meerdere WO's gevonden, dan verschijnt nu een
  popup met alle opties (WO-nummer, status, omschrijving) om de juiste te
  kiezen. INUITV-WO's staan in het groen.
- "Later kiezen" slaat het staal over; via de knop **⚠ Kies WO (n)** in de
  WO-kolom kan alsnog gekozen worden. Zolang de keuze openstaat wordt het staal
  bij verzenden overgeslagen met de melding "WO-keuze nog te maken".
- Nieuwe route `POST /api/ro-resultaten/wo-keuze`; de gekozen WO moet bij de
  opgeslagen opties van dat staal horen.
- Zelfde keuze nu ook voor de TD-stalen (zie hieronder).

### TD-resultaten — keuze bij meerdere gevonden werkorders
- Ook bij de TD-stalen (zowel "WO opzoeken" als het verwerken van PDF-stalen)
  wordt niet langer stilzwijgend de eerste WO genomen: bij meerdere WO's komt
  dezelfde popup als bij RO, met de knop **⚠ Kies WO (n)** in de WO-kolom.
- De popup toont enkel stalen uit de lopende zoekjob, zodat een eerder
  overgeslagen keuze niet bij elke nieuwe zoekopdracht terugkomt.
- Nieuwe route `POST /api/dialyse-resultaten/wo-keuze`; RO en TD delen de
  validatie (gekozen WO moet bij de opgeslagen opties horen).
- Zonder gemaakte keuze wordt het staal bij verzenden overgeslagen met de
  melding "WO-keuze nog te maken".

### TD-resultaten — "WO opzoeken selectie" zocht alle stalen op
- De route negeerde de selectie en zocht steeds alle stalen op. Nu worden enkel
  de geselecteerde stalen opgezocht; de overige stalen blijven ongewijzigd
  bewaard (voorheen zou de lijst vervangen worden door enkel de gezochte).
- De knop doet niets meer als er niets geselecteerd is, i.p.v. stilzwijgend alles
  op te zoeken. De knop "WO opzoeken" (alles) blijft ongewijzigd.

## 2026-09-17

### Service rapporten — bestaande PO-werkorder herkennen
- Bij een service rapport van het type "Preventief onderhoud" wordt nu eerst
  gezocht naar een reeds bestaande werkorder voor het T-nummer, vóór er een
  nieuwe wordt aangemaakt:
  - Bestaande WO in status **GOED** → het rapport wordt hieraan gekoppeld
    (geen dubbele WO meer).
  - Bestaande WO in status **INUITV** → er wordt niets aangemaakt; het
    rapport krijgt status "fout" met melding om de WO manueel te
    controleren in PeopleSoft.
  - Geen bestaande WO gevonden → een nieuwe WO wordt aangemaakt met type
    **PO** (voorheen altijd hardcoded op "AO").
- Nieuw bewerkbaar type-veld (Herstelling / Preventief onderhoud) per
  rapport in het overzicht van Service Rapporten — **standaard op
  "Herstelling"**; de gebruiker kiest zelf bewust voor "Preventief
  onderhoud" wanneer van toepassing.
- Fix: werktype-selectie "PO" in het zoekscherm vereist slechts 1x een druk
  op de toets "p" (was voorheen 2x, wat een verkeerde selectie kon geven).

### Service rapporten — meerdere PDF's per rapport/WO
- Nieuwe knop "📎+" per rapport om een extra PDF-bijlage te koppelen (bv.
  het onderhoudsprotocol naast het service rapport bij een PO). Extra
  bijlagen worden getoond als klein chipje met bestandsnaam en een ✕ om
  ze terug te verwijderen.
- Bij het aanmaken/koppelen van de WO worden het hoofd-service-rapport én
  alle gekoppelde extra bijlagen na elkaar naar dezelfde WO geüpload
  (beschrijving = bestandsnaam zonder extensie voor de extra bijlagen).
- Een extra bijlage kan nu ook rechtstreeks op de rij van het rapport
  gesleept worden (bv. een PDF-bijlage rechtstreeks vanuit Outlook, zonder
  ze eerst lokaal te moeten opslaan) — als alternatief op de "📎+"-knop.
- Fix: upload van een 2e (of volgende) bijlage mislukte met "Upload modal
  iframe niet gevonden", omdat de popup-iframenaam hardcoded op
  `ptModFrame_0` stond. PeopleSoft geeft elke volgende popup een oplopende
  naam (`ptModFrame_1`, `ptModFrame_2`, ...) — dit wordt nu dynamisch
  opgezocht.

### Service rapporten — automatische inschatting Herstelling/PO
- Nieuwe `_classificeer_type_verzoek()` in `wo_service_rapport.py`: scant de
  geëxtraheerde rapporttekst op sleutelwoorden ("Preventief onderhoud",
  "Preventive Maintenance", "Planned Maintenance", "PO volgens protocol",
  losstaand "PO"/"PM") om in te schatten of een rapport een PO betreft.
- Bij twijfel (geen enkele indicator gevonden) blijft de standaardwaarde
  altijd **"Herstelling"** — de gebruiker kan dit nog altijd manueel
  aanpassen via de dropdown vóór de WO aangemaakt wordt.
- Deze inschatting geldt voor alle rapportformaten (Fresenius, B.Braun,
  Nipro, ...), niet enkel de firma's waarvoor voorheen een vast type
  gehardcode stond.

### Genius-staalnameresultaten — PDF-bijlage upload gefixt
- Fix: dezelfde `ptModFrame_0`-hardcoding als bij de service rapporten zat
  ook in `dialyse_resultaten.py` (`afwerk_wo_voor_staal`), waardoor het
  analyseverslag (PDF) niet werd opgeladen bij de WO en de daaropvolgende
  stap ("commentaarveld") in timeout liep doordat de niet-gesloten popup de
  pagina blokkeerde. De popup-iframe wordt nu net als bij de service
  rapporten dynamisch opgezocht (`ptModFrame_N`).

