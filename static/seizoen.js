/*
 * seizoen.js — seizoenslooks voor het dashboard (vervangt kerst.js)
 * ==================================================================
 * Eén motor, per feestdag een klein "thema" (zie THEMAS hieronder):
 *   Kerst · Sinterklaas · Halloween · Pasen · Nationale feestdag
 * Elk thema is automatisch actief in zijn periode, elk jaar opnieuw (Pasen wordt
 * per jaar uitgerekend). Geen jaartallen in de code.
 *
 * Wat een thema doet (en wat niet):
 *   - Warme/passende neutrale kleuren via de bestaande CSS-variabelen. Statuskleuren
 *     (groen/rood/oranje/geel) en de accentkleur blijven ongemoeid, zodat statussen
 *     leesbaar blijven.
 *   - Een dun snoer (lampjes, eitjes, vlaggetjes, ...) in de bovenste 14px van het
 *     scherm: dat is de padding van de header, het ligt er enkel over.
 *   - Enkel op het dashboard: een groet in de vrije ruimte van de werkbalk en "bling"
 *     (vallende deeltjes, glinsters, een bewegend figuurtje). Die stopt aan de
 *     onderkant van de werkbalk: boven de tabellen en meetwaarden valt niets.
 *   - Alles is een overlay: er schuift niets op in de indeling, klikken gaan erdoorheen
 *     (behalve op het snoer en het tandwieltje), en in print verdwijnt alles.
 *
 * Configuratiemenu (per browser):
 *   Klein tandwieltje links boven in de lege headermarge. Daar zet je alles aan/uit,
 *   per thema aan/uit (geldt voor die periode; volgend jaar staat het weer aan),
 *   bekijk je een voorbeeld, en kies je de beweging: Uit / Rustig / Vol.
 *   Klik je op een lampje/eitje/vlaggetje, dan gaat het huidige thema uit voor deze periode.
 *
 * Voorbeeld via de URL (wordt niet bewaard):  ?thema=kerst | sinterklaas | halloween | pasen |
 *   nationale  — (oude link ?kerst=aan werkt nog).
 *
 * Lettertypen staan lokaal in static/fonts (SIL Open Font License, zie OFL-*.txt) en worden
 * pas opgehaald als het bijhorende thema actief is.
 */
(function () {
  'use strict';

  // ══════════════════════════════════════════════════════════════════════════════
  // ALGEMENE INSTELLINGEN — hier aanpassen
  // ══════════════════════════════════════════════════════════════════════════════
  var OPSLAG_SLEUTEL      = 'seizoenlook_v1';
  var OUDE_KERST_SLEUTEL  = 'kerstlook_uit';       // vlag van kerst.js, wordt eenmalig overgenomen
  var SEGMENT_BREEDTE     = 44;                    // px per hangend item in het snoer
  var SPECIAAL_ELKE       = 7;                     // elk 7e item is het "speciale" item (ster, mijter, spin, ...)
  var GROET_MARGE         = 24;                    // px vrije ruimte tot de knoppen links en rechts
  var GROET_GROOTTES      = [30, 26, 22, 18];      // lettergroottes die de groet probeert (px)
  var DEELTJES_PER_1000PX = 38;                    // vallende deeltjes per 1000px schermbreedte (bij "Vol")
  var GLINSTER_INTERVAL   = [300, 900];            // ms tussen twee glinsters (bij "Vol")
  var MAX_GLINSTERS       = 10;                    // maximaal tegelijk zichtbaar (bij "Vol")
  var BEWEGING            = { uit: 0, rustig: 0.4, vol: 1 };   // factor op aantal/tempo van de bling
  var BEWEGING_NAMEN      = { uit: 'Uit', rustig: 'Rustig', vol: 'Vol' };

  // Paasdatum (Gregoriaanse kalender, Meeus/Jones/Butcher)
  function pasen(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4;
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var maand = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(j, maand - 1, dag);
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // THEMA'S — volgorde = voorrang als perioden ooit overlappen
  //   periode(j) -> { van, tot } (beide inclusief) voor het jaar waarin de periode BEGINT
  //   kleuren    -> bg / border / muted: CSS-variabelen; balk: werkbalk; kop: lijn onder de header
  //   snoer      -> item: 'lamp' | 'ei' | 'vlag';  speciaal: 'ster' | 'mijter' | 'spin' | 'bloem' | null
  //   deeltjes   -> sleutel in DEELTJES (vallend/stijgend materiaal in de werkbalk)
  //   beweger    -> 'komeet' | 'vleermuis' | 'haas' | null (af en toe een bewegend figuurtje)
  // ══════════════════════════════════════════════════════════════════════════════
  var THEMAS = [
    {
      id: 'kerst', naam: 'Kerst',
      periode: function (j) { return { van: new Date(j, 11, 10), tot: new Date(j + 1, 0, 5) }; },
      kleuren: { bg: '#f8f1e7', border: '#e3d4c0', muted: '#7b5d47', balk: '#f1e6d6', kop: '#dcc0a0' },
      swatch: ['#c0392b', '#2e7d4f'],
      snoer: { item: 'lamp', kleuren: ['#c0392b', '#e8a317', '#2e7d4f', '#d9822b'], speciaal: 'ster', draad: '#7b5a45' },
      groet: { tekst: 'Prettige feestdagen', font: 'Dancing Script', bestand: 'DancingScript.ttf', gewicht: 700,
               kleur: '#a52a2a', gloed: '232,163,23', fallback: '"Segoe Script","Brush Script MT",cursive' },
      deeltjes: 'sneeuw',
      glinster: ['#e8a317', '#ffcf5a', '#f4b942', '#d94a3a', '#2e7d4f', '#f2a65a'],
      beweger: 'komeet'
    },
    {
      id: 'sinterklaas', naam: 'Sinterklaas',
      periode: function (j) { return { van: new Date(j, 10, 15), tot: new Date(j, 11, 6) }; },
      kleuren: { bg: '#faf0ea', border: '#e6cdc2', muted: '#8a4b3d', balk: '#f4ddd3', kop: '#dfb0a0' },
      swatch: ['#c0392b', '#e8a317'],
      snoer: { item: 'lamp', kleuren: ['#c0392b', '#e8a317', '#c0392b', '#f4d06f'], speciaal: 'mijter', draad: '#8a4b3d' },
      groet: { tekst: 'Zet je schoentje!', font: 'Kaushan Script', bestand: 'KaushanScript-Regular.ttf', gewicht: 400,
               kleur: '#b3261e', gloed: '232,163,23', fallback: '"Segoe Script","Brush Script MT",cursive' },
      deeltjes: 'sint',
      glinster: ['#e8a317', '#ffcf5a', '#c0392b', '#f4d06f'],
      beweger: 'komeet'
    },
    {
      id: 'halloween', naam: 'Halloween',
      periode: function (j) { return { van: new Date(j, 9, 24), tot: new Date(j, 9, 31) }; },
      kleuren: { bg: '#f3eef6', border: '#d8c9e4', muted: '#5b4872', balk: '#ebdff2', kop: '#c3aad8' },
      swatch: ['#f28c1c', '#7b3fa0'],
      snoer: { item: 'lamp', kleuren: ['#f28c1c', '#7b3fa0', '#f28c1c', '#8bc34a'], speciaal: 'spin', draad: '#4a3b5c' },
      groet: { tekst: 'Gruwelijk Halloween', font: 'Creepster', bestand: 'Creepster-Regular.ttf', gewicht: 400,
               kleur: '#c4570c', gloed: '106,27,154', fallback: 'Impact,fantasy' },
      deeltjes: 'gloed',
      glinster: ['#f28c1c', '#a259d9', '#ffb84d', '#8bc34a'],
      beweger: 'vleermuis'
    },
    {
      id: 'pasen', naam: 'Pasen',
      periode: function (j) {
        var z = pasen(j);   // 14 dagen vóór paaszondag t/m paasmaandag
        return { van: new Date(j, z.getMonth(), z.getDate() - 14), tot: new Date(j, z.getMonth(), z.getDate() + 1) };
      },
      kleuren: { bg: '#f5f7ec', border: '#dce4c6', muted: '#66784a', balk: '#e9f1da', kop: '#c9d9a8' },
      swatch: ['#f7b6c8', '#c9e8b5'],
      snoer: { item: 'ei', kleuren: ['#f7b6c8', '#b9dcf2', '#fbe58a', '#c9e8b5', '#d8c2f0'], speciaal: 'bloem', draad: '#7d8a5c' },
      groet: { tekst: 'Zalig Pasen', font: 'Pacifico', bestand: 'Pacifico-Regular.ttf', gewicht: 400,
               kleur: '#b5447f', gloed: '251,229,138', fallback: '"Segoe Script","Brush Script MT",cursive' },
      deeltjes: 'blad',
      glinster: ['#f7b6c8', '#fbe58a', '#d8c2f0', '#b9dcf2', '#c9e8b5'],
      beweger: 'haas'
    },
    {
      id: 'nationale', naam: 'Nationale feestdag',
      periode: function (j) { return { van: new Date(j, 6, 14), tot: new Date(j, 6, 21) }; },
      kleuren: { bg: '#f7f3e6', border: '#ded3b4', muted: '#5e5844', balk: '#f6eecb', kop: '#d9c88a' },
      swatch: ['#1a1a1a', '#f6c500', '#d62828'],
      snoer: { item: 'vlag', kleuren: ['#1a1a1a', '#f6c500', '#d62828'], speciaal: null, draad: '#5e5844' },
      groet: { tekst: 'Gelukkige nationale feestdag', font: 'Lobster', bestand: 'Lobster-Regular.ttf', gewicht: 400,
               kleur: '#c1121f', gloed: '246,197,0', fallback: '"Segoe Script","Brush Script MT",cursive' },
      deeltjes: 'confetti',
      vuurwerk: ['#d62828', '#f6c500', '#1a1a1a'],
      glinster: ['#f6c500', '#d62828', '#1a1a1a', '#f6c500'],
      beweger: null
    }
  ];

  // ══════════════════════════════════════════════════════════════════════════════
  // Hulpfuncties
  // ══════════════════════════════════════════════════════════════════════════════
  var MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  function willekeurig(a, b) { return a + Math.random() * (b - a); }
  function dagStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function maakEl(tag, id, klasse) {
    var e = document.createElement(tag);
    if (id) e.id = id;
    if (klasse) e.className = klasse;
    return e;
  }
  function vindThema(id) {
    for (var i = 0; i < THEMAS.length; i++) if (THEMAS[i].id === id) return THEMAS[i];
    return null;
  }
  function fmt(d) { return d.getDate() + ' ' + MAANDEN[d.getMonth()]; }

  // De instantie van een periode die vandaag loopt (of null). jaar = jaar waarin ze begint.
  function actieveInstantie(thema, nu) {
    var j = nu.getFullYear(), t = dagStart(nu).getTime();
    for (var y = j - 1; y <= j; y++) {
      var p = thema.periode(y);
      if (t >= p.van.getTime() && t <= p.tot.getTime()) return { van: p.van, tot: p.tot, jaar: y };
    }
    return null;
  }
  // De lopende of eerstvolgende instantie
  function volgendeInstantie(thema, nu) {
    var j = nu.getFullYear(), t = dagStart(nu).getTime();
    for (var y = j - 1; y <= j + 1; y++) {
      var p = thema.periode(y);
      if (t <= p.tot.getTime()) return { van: p.van, tot: p.tot, jaar: y };
    }
    return null;
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Instellingen (per browser, localStorage; valt terug op geheugen)
  // ══════════════════════════════════════════════════════════════════════════════
  var inst = leesInstellingen();

  function leesInstellingen() {
    var o = {};
    try { o = JSON.parse(window.localStorage.getItem(OPSLAG_SLEUTEL) || '{}') || {}; } catch (e) { o = {}; }
    return {
      master: o.master !== false,
      beweging: BEWEGING.hasOwnProperty(o.beweging) ? o.beweging : 'vol',
      themas: (o.themas && typeof o.themas === 'object') ? o.themas : {}
    };
  }
  function bewaar() {
    try { window.localStorage.setItem(OPSLAG_SLEUTEL, JSON.stringify(inst)); } catch (e) { /* alleen deze sessie */ }
  }
  function isUit(id, jaar) { return !!(inst.themas[id] && inst.themas[id].uit === jaar); }
  function zetUit(id, jaar, uit) {
    if (uit) inst.themas[id] = { uit: jaar }; else delete inst.themas[id];
    bewaar();
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Toestand
  // ══════════════════════════════════════════════════════════════════════════════
  var nu = new Date();
  var voorbeeldId = null;          // thema dat als voorbeeld getoond wordt (alleen in geheugen)
  var actief = null;               // { thema, instantie, voorbeeld, opruimers[] }
  var menuOpen = false;
  var tandEl = null, menuEl = null;
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function osMinderBeweging() { return !!(reduceMq && reduceMq.matches); }
  function effectieveBeweging() { return osMinderBeweging() ? 'uit' : inst.beweging; }

  // URL-voorbeeld (?thema=...) en oude link (?kerst=aan)
  (function leesUrl() {
    var p = null, oud = null;
    try {
      var q = new URLSearchParams(window.location.search);
      p = q.get('thema'); oud = q.get('kerst');
    } catch (e) {}
    if (p && vindThema(p)) voorbeeldId = p;
    else if (oud === 'aan') voorbeeldId = 'kerst';
  })();

  // Vlag van de oude kerst.js ("lampje uit") eenmalig overnemen voor de eerstvolgende kerstperiode
  (function migreer() {
    try {
      if (window.localStorage.getItem(OUDE_KERST_SLEUTEL) === '1') {
        var i = volgendeInstantie(vindThema('kerst'), nu);
        if (i) zetUit('kerst', i.jaar, true);
        window.localStorage.removeItem(OUDE_KERST_SLEUTEL);
      }
    } catch (e) {}
  })();

  function kiesThema() {
    if (voorbeeldId) {
      var v = vindThema(voorbeeldId);
      return v ? { thema: v, voorbeeld: true, instantie: null } : null;
    }
    if (!inst.master) return null;
    for (var i = 0; i < THEMAS.length; i++) {
      var ins = actieveInstantie(THEMAS[i], nu);
      if (ins && !isUit(THEMAS[i].id, ins.jaar)) return { thema: THEMAS[i], voorbeeld: false, instantie: ins };
    }
    return null;
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // CSS
  // ══════════════════════════════════════════════════════════════════════════════
  var BASIS_CSS = `
#sz-tand { position:fixed; top:0; left:3px; width:16px; height:14px; z-index:160; display:flex; align-items:center;
  justify-content:center; cursor:pointer; color:#6d5d4d; opacity:.38; transition:opacity .15s; background:none;
  border:0; padding:0; margin:0; }
#sz-tand:hover, #sz-tand:focus-visible, #sz-tand.open { opacity:.95; outline:none; }
#sz-tand svg { width:11px; height:11px; display:block; }
#sz-menu { position:fixed; top:20px; left:6px; width:360px; max-width:calc(100vw - 12px); max-height:calc(100vh - 32px);
  overflow:auto; z-index:5000; box-sizing:border-box; background:#fff; color:#2a2a2a; border:1px solid #d9d2c8;
  border-radius:8px; box-shadow:0 10px 30px rgba(0,0,0,.25); padding:14px 16px 12px;
  font:13px/1.4 "Segoe UI",Arial,sans-serif; text-align:left; letter-spacing:normal; text-transform:none; }
#sz-menu h3 { margin:0; font-size:15px; font-weight:600; }
#sz-menu .sz-sub { color:#777; font-size:11.5px; margin:2px 0 10px; }
#sz-menu .sz-kop { display:flex; align-items:flex-start; justify-content:space-between; }
#sz-menu .sz-x { border:0; background:none; font-size:18px; line-height:1; color:#888; cursor:pointer; padding:0 2px; }
#sz-menu .sz-x:hover { color:#222; }
#sz-menu .sz-rij { display:flex; align-items:center; gap:9px; padding:8px 0; border-top:1px solid #eee; }
#sz-menu .sz-rij.sz-uitgeschakeld .sz-tekst, #sz-menu .sz-rij.sz-uitgeschakeld .sz-sw { opacity:.45; }
#sz-menu .sz-tekst { flex:1; min-width:0; }
#sz-menu .sz-naam { font-weight:600; }
#sz-menu .sz-periode { color:#777; font-size:11.5px; }
#sz-menu .sz-nu, #sz-menu .sz-vb { display:inline-block; white-space:nowrap; }
#sz-menu .sz-nu { color:#1f7a3d; font-size:11px; font-weight:600; margin-left:4px; }
#sz-menu .sz-vb { color:#1a6bdd; font-size:11px; font-weight:600; margin-left:4px; }
#sz-menu .sz-sw { display:inline-flex; flex:0 0 32px; width:32px; }
#sz-menu .sz-sw i { width:10px; height:10px; border-radius:50%; display:block; margin-left:-3px; border:1px solid rgba(0,0,0,.18); }
#sz-menu .sz-sw i:first-child { margin-left:0; }
#sz-menu .sz-knop { font:inherit; font-size:11.5px; padding:3px 9px; border:1px solid #cfc7bb; border-radius:4px;
  background:#faf7f2; cursor:pointer; color:#3a3a3a; white-space:nowrap; min-width:104px; text-align:center; }
#sz-menu .sz-knop:hover { background:#f1ebe2; }
#sz-menu .sz-sch { position:relative; width:34px; height:19px; flex:0 0 34px; }
#sz-menu .sz-sch input { position:absolute; inset:0; opacity:0; margin:0; cursor:pointer; z-index:1; }
#sz-menu .sz-sch span { position:absolute; inset:0; background:#c9c2b6; border-radius:19px; transition:.15s; }
#sz-menu .sz-sch span::after { content:""; position:absolute; top:2px; left:2px; width:15px; height:15px; border-radius:50%;
  background:#fff; transition:.15s; box-shadow:0 1px 2px rgba(0,0,0,.3); }
#sz-menu .sz-sch input:checked + span { background:#2e8b57; }
#sz-menu .sz-sch input:checked + span::after { left:17px; }
#sz-menu .sz-sch input:focus-visible + span { outline:2px solid #1a6bdd; outline-offset:2px; }
#sz-menu .sz-seg { display:inline-flex; border:1px solid #cfc7bb; border-radius:5px; overflow:hidden; }
#sz-menu .sz-seg button { font:inherit; font-size:11.5px; padding:4px 12px; border:0; border-left:1px solid #cfc7bb;
  background:#faf7f2; cursor:pointer; color:#3a3a3a; }
#sz-menu .sz-seg button:first-child { border-left:0; }
#sz-menu .sz-seg button.sel { background:#2e8b57; color:#fff; }
#sz-menu .sz-sectie { font-size:10.5px; letter-spacing:.6px; text-transform:uppercase; color:#999; margin:12px 0 2px; }
#sz-menu .sz-noot { color:#888; font-size:11px; margin-top:10px; }
@media print { #sz-tand, #sz-menu { display:none !important; } }
`;

  function maakThemaCss(t) {
    var k = t.kleuren, g = t.groet, sn = t.snoer;
    return `
@font-face { font-family:"${g.font}"; src:url("/static/fonts/${g.bestand}") format("truetype"); font-weight:400 700; font-display:swap; }
:root.seizoenlook { --bg:${k.bg}; --border:${k.border}; --muted:${k.muted}; }
:root.seizoenlook header { border-bottom-color:${k.kop}; }
:root.seizoenlook body { background:var(--bg); }
:root.seizoenlook .statusbar { background:${k.balk}; }

#sz-groet { position:fixed; z-index:120; display:flex; align-items:center; justify-content:center; pointer-events:none;
  white-space:nowrap; overflow:hidden; visibility:hidden; font-weight:${g.gewicht}; color:${g.kleur};
  font-family:"${g.font}",${g.fallback}; --gl:${g.gloed}; text-shadow:0 1px 0 rgba(255,255,255,.75);
  animation:sz-gloed 5s ease-in-out infinite; }
@keyframes sz-gloed { 0%,100% { text-shadow:0 1px 0 rgba(255,255,255,.75),0 0 0 rgba(var(--gl),0); }
  50% { text-shadow:0 1px 0 rgba(255,255,255,.75),0 0 12px rgba(var(--gl),.6); } }

#sz-snoer { position:fixed; top:0; left:22px; right:0; height:14px; z-index:150; display:flex; overflow:hidden;
  pointer-events:none; --draad:${sn.draad}; }
#sz-snoer .sz-ks { position:relative; flex:0 0 ${SEGMENT_BREEDTE}px; height:14px; }
#sz-snoer .sz-ks::before { content:""; position:absolute; left:0; right:0; top:-6px; height:12px;
  border-bottom:1.5px solid var(--draad); border-radius:0 0 50% 50% / 0 0 100% 100%; }
#sz-snoer .sz-it { position:absolute; left:50%; top:6px; pointer-events:auto; cursor:pointer; }
#sz-snoer .sz-i-lamp { width:6px; height:8px; margin-left:-3px; border-radius:50% 50% 50% 50% / 40% 40% 60% 60%;
  background:var(--k); box-shadow:0 0 5px 1px var(--k); animation:sz-twinkle 2.6s ease-in-out infinite;
  animation-delay:calc(var(--i) * -0.41s); }
#sz-snoer .sz-i-ster { width:10px; height:10px; margin-left:-5px; top:4px; background:#e8a317;
  clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%); }
#sz-snoer .sz-i-mijter { width:9px; height:11px; margin-left:-4.5px; top:3px;
  background:linear-gradient(90deg,transparent 40%,#c0392b 40%,#c0392b 60%,transparent 60%),#e8a317;
  clip-path:polygon(50% 0,100% 55%,88% 100%,12% 100%,0 55%); }
#sz-snoer .sz-i-ei { width:6px; height:8px; margin-left:-3px; border-radius:50% 50% 50% 50% / 62% 62% 38% 38%;
  background:linear-gradient(180deg,var(--k) 0 38%,rgba(255,255,255,.9) 38% 50%,var(--k) 50% 100%);
  box-shadow:0 0 0 .5px rgba(0,0,0,.14); transform-origin:50% -6px; animation:sz-zwaai 3.2s ease-in-out infinite;
  animation-delay:calc(var(--i) * -0.37s); }
#sz-snoer .sz-i-bloem { width:3px; height:3px; margin-left:-1.5px; top:8px; border-radius:50%; background:#f6c500;
  box-shadow:0 -3.2px 0 .3px #f7a3c0, 0 3.2px 0 .3px #f7a3c0, -3.2px 0 0 .3px #f7a3c0, 3.2px 0 0 .3px #f7a3c0; }
#sz-snoer .sz-i-vlag { width:9px; height:11px; margin-left:-4.5px; top:3px; background:var(--k);
  clip-path:polygon(0 0,100% 0,50% 100%); transform-origin:50% 0; animation:sz-zwaai 3.6s ease-in-out infinite;
  animation-delay:calc(var(--i) * -0.5s); }
#sz-snoer .sz-i-spin { width:12px; height:8px; margin-left:-6px; top:6px; transform-origin:50% 0;
  animation:sz-zwaai 3s ease-in-out infinite; }
#sz-snoer .sz-i-spin svg { display:block; width:12px; height:8px; }
@keyframes sz-twinkle { 0%,100% { opacity:1; } 50% { opacity:.45; } }
@keyframes sz-zwaai { 0%,100% { transform:rotate(-7deg); } 50% { transform:rotate(7deg); } }

#sz-deeltjes { position:fixed; left:0; top:0; z-index:119; pointer-events:none; }
.sz-glinster { position:fixed; z-index:121; pointer-events:none; width:var(--g); height:var(--g);
  margin:calc(var(--g) / -2) 0 0 calc(var(--g) / -2); background:var(--c); opacity:0;
  clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);
  animation:sz-glinster var(--d) ease-in-out forwards; }
@keyframes sz-glinster { 0% { opacity:0; transform:scale(.2) rotate(0deg); }
  45% { opacity:1; transform:scale(1) rotate(45deg); } 100% { opacity:0; transform:scale(.3) rotate(90deg); } }
.sz-komeet { position:fixed; left:0; top:0; z-index:121; pointer-events:none; width:110px; height:2px; border-radius:2px;
  transform-origin:0 50%; opacity:0; background:linear-gradient(90deg,rgba(255,224,138,0),#ffe08a 80%,#fff);
  box-shadow:0 0 8px 1px rgba(255,214,102,.8); }
.sz-beest { position:fixed; left:0; top:0; z-index:121; pointer-events:none; will-change:transform; }
.sz-beest svg { display:block; }
.sz-beest .sz-flap { animation:sz-flap .26s ease-in-out infinite alternate; transform-origin:50% 60%; }
@keyframes sz-flap { from { transform:scaleY(1); } to { transform:scaleY(.55); } }

:root.sz-stil #sz-snoer .sz-it, :root.sz-stil #sz-groet { animation:none !important; }
@media (prefers-reduced-motion: reduce) { #sz-snoer .sz-it, #sz-groet { animation:none !important; } }
@media print { #sz-snoer, #sz-groet, #sz-deeltjes, .sz-glinster, .sz-komeet, .sz-beest { display:none !important; } }
`;
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Figuurtjes (inline SVG)
  // ══════════════════════════════════════════════════════════════════════════════
  var SVG_SPIN = '<svg viewBox="0 0 12 8" aria-hidden="true"><g stroke="#2b2233" stroke-width=".7" fill="none" stroke-linecap="round">' +
    '<path d="M6 0V2.4"/><path d="M4.3 4.4 1.6 3.2 .8 4.6M4.2 5.4 1.2 6 .8 7.6M7.7 4.4l2.7-1.2.8 1.4M7.8 5.4l3 .6.4 1.6"/></g>' +
    '<circle cx="6" cy="5.3" r="2.2" fill="#2b2233"/><circle cx="6" cy="3.2" r="1.2" fill="#2b2233"/></svg>';

  var SVG_VLEERMUIS = '<svg viewBox="0 0 28 14" width="30" height="15" aria-hidden="true"><g fill="#3b2a52">' +
    '<path id="szw" d="M14 4.2L15.3 1.6L16.2 4C19 3 23 2.8 27 5.2C25.6 6 25.2 7 24.8 8.6C23.8 7.6 22.6 7.4 21.6 8.6C20.8 7.8 19.6 7.6 18.6 8.8C17.4 10.5 16 12 14 12.4Z"/>' +
    '<path d="M14 4.2L12.7 1.6L11.8 4C9 3 5 2.8 1 5.2C2.4 6 2.8 7 3.2 8.6C4.2 7.6 5.4 7.4 6.4 8.6C7.2 7.8 8.4 7.6 9.4 8.8C10.6 10.5 12 12 14 12.4Z"/></g>' +
    '<circle cx="13" cy="5.6" r=".55" fill="#ffb84d"/><circle cx="15" cy="5.6" r=".55" fill="#ffb84d"/></svg>';

  var SVG_HAAS = '<svg viewBox="0 0 30 26" width="30" height="26" aria-hidden="true"><g fill="#fffdf7" stroke="#cdbfa6" stroke-width=".8">' +
    '<ellipse cx="14" cy="18" rx="9" ry="6"/><circle cx="23" cy="12.5" r="4.4"/>' +
    '<ellipse cx="22" cy="4.8" rx="1.6" ry="4.6" transform="rotate(-8 22 4.8)"/><ellipse cx="26" cy="5.2" rx="1.6" ry="4.4" transform="rotate(10 26 5.2)"/>' +
    '<circle cx="5" cy="17.2" r="2.6"/></g><ellipse cx="22.1" cy="5" rx=".7" ry="3" fill="#f4a9bf"/>' +
    '<circle cx="24.6" cy="11.7" r=".7" fill="#4a3b2a"/><circle cx="27.2" cy="13" r=".8" fill="#f4a9bf"/></svg>';

  var SVG_TAND = '<svg viewBox="0 0 16 16" aria-hidden="true"><g fill="currentColor">' +
    '<rect x="7" y="0.4" width="2" height="3.6" rx=".7"/><rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(45 8 8)"/>' +
    '<rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(90 8 8)"/><rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(135 8 8)"/>' +
    '<rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(180 8 8)"/><rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(225 8 8)"/>' +
    '<rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(270 8 8)"/><rect x="7" y="0.4" width="2" height="3.6" rx=".7" transform="rotate(315 8 8)"/></g>' +
    '<circle cx="8" cy="8" r="3.9" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';

  // ══════════════════════════════════════════════════════════════════════════════
  // Vallende/stijgende deeltjes (canvas, enkel in de werkbalkzone van het dashboard)
  // ══════════════════════════════════════════════════════════════════════════════
  function ster4(ctx, x, y, r) {
    ctx.beginPath();
    for (var k = 0; k < 8; k++) {
      var rr = (k % 2) ? r * 0.38 : r, an = k * Math.PI / 4 - Math.PI / 2;
      var px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr;
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  function confetti(ctx, f, x, a) {
    ctx.globalAlpha = a;
    ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.hoek + f.fase * f.rot);
    ctx.fillStyle = f.kl; ctx.fillRect(-f.r * 1.1, -f.r * 0.5, f.r * 2.2, f.r);
    ctx.restore(); ctx.globalAlpha = 1;
  }

  var DEELTJES = {
    // Kerst — op een lichte achtergrond zijn witte vlokken onzichtbaar: daarom ijsblauw
    sneeuw: {
      richting: 'neer',
      maak: function (f) { f.goud = Math.random() < 0.14; },
      teken: function (ctx, f, x, a) {
        if (f.goud) {
          ctx.beginPath(); ctx.arc(x, f.y, f.r * 0.75 + 0.5, 0, 6.2832);
          ctx.fillStyle = 'rgba(240,180,58,' + a + ')'; ctx.fill();
        } else if (f.r >= 2.1) {
          var l = f.r * 1.9;
          ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.fase * 0.5);
          ctx.strokeStyle = 'rgba(120,160,206,' + a + ')'; ctx.lineWidth = 1.1; ctx.beginPath();
          for (var k = 0; k < 3; k++) {
            var h = k * Math.PI / 3;
            ctx.moveTo(-Math.cos(h) * l, -Math.sin(h) * l); ctx.lineTo(Math.cos(h) * l, Math.sin(h) * l);
          }
          ctx.stroke(); ctx.restore();
        } else {
          ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832);
          ctx.fillStyle = 'rgba(190,216,242,' + a + ')'; ctx.fill();
          ctx.strokeStyle = 'rgba(135,172,212,' + (a * 0.7) + ')'; ctx.lineWidth = 0.7; ctx.stroke();
        }
      }
    },
    // Sinterklaas — gouden sterretjes, pepernoten en rood/gouden confetti
    sint: {
      richting: 'neer',
      maak: function (f) {
        var r = Math.random();
        f.soort = r < 0.32 ? 'ster' : (r < 0.62 ? 'noot' : 'confetti');
        f.kl = Math.random() < 0.5 ? '#c0392b' : '#e8a317';
        f.hoek = Math.random() * 6.28; f.rot = willekeurig(-2.5, 2.5);
        if (f.soort === 'ster') f.r = willekeurig(2.4, 4);
      },
      teken: function (ctx, f, x, a) {
        if (f.soort === 'ster') {
          ctx.globalAlpha = a; ster4(ctx, x, f.y, f.r * 1.3); ctx.fillStyle = '#e8a317'; ctx.fill(); ctx.globalAlpha = 1;
        } else if (f.soort === 'noot') {
          ctx.globalAlpha = a;
          ctx.beginPath(); ctx.arc(x, f.y, f.r * 0.95 + 0.6, 0, 6.2832); ctx.fillStyle = '#9a6334'; ctx.fill();
          ctx.beginPath(); ctx.arc(x - f.r * 0.3, f.y - f.r * 0.3, f.r * 0.3, 0, 6.2832); ctx.fillStyle = '#c48a55'; ctx.fill();
          ctx.globalAlpha = 1;
        } else confetti(ctx, f, x, a);
      }
    },
    // Halloween — gloeiende vonken die langzaam omhoog stijgen
    gloed: {
      richting: 'op',
      maak: function (f) {
        var r = Math.random();
        f.kl = r < 0.55 ? '#ff8f1f' : (r < 0.88 ? '#a259d9' : '#8bc34a');
        f.r = willekeurig(1.2, 2.8); f.vy *= 0.7;
      },
      teken: function (ctx, f, x, a) {
        ctx.fillStyle = f.kl;
        ctx.globalAlpha = a * 0.28; ctx.beginPath(); ctx.arc(x, f.y, f.r * 2.6, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 1;
      }
    },
    // Pasen — pastelkleurige bloemblaadjes
    blad: {
      richting: 'neer',
      maak: function (f) {
        f.kl = ['#f7b6c8', '#f9c9d8', '#d8c2f0', '#fbe58a', '#c9e8b5'][Math.floor(Math.random() * 5)];
        f.hoek = Math.random() * 6.28; f.rot = willekeurig(-1.6, 1.6); f.r = willekeurig(1.8, 3.4);
      },
      teken: function (ctx, f, x, a) {
        ctx.globalAlpha = a; ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.hoek + f.fase * f.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, f.r * 1.7, f.r * 0.95, 0, 0, 6.2832);
        ctx.fillStyle = f.kl; ctx.fill(); ctx.strokeStyle = 'rgba(120,90,110,.28)'; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.restore(); ctx.globalAlpha = 1;
      }
    },
    // Nationale feestdag — confetti in zwart, geel en rood
    confetti: {
      richting: 'neer',
      maak: function (f) {
        f.kl = ['#1a1a1a', '#f6c500', '#d62828'][Math.floor(Math.random() * 3)];
        f.hoek = Math.random() * 6.28; f.rot = willekeurig(-3, 3); f.r = willekeurig(1.5, 2.8);
      },
      teken: function (ctx, f, x, a) { confetti(ctx, f, x, a); }
    }
  };

  // ══════════════════════════════════════════════════════════════════════════════
  // Bewegende figuurtjes (Web Animations API)
  // ══════════════════════════════════════════════════════════════════════════════
  // Laat een element langs een reeks punten [x, y] over het scherm bewegen.
  function volgPad(el, punten, duur, spiegel) {
    var pts = spiegel ? punten.slice().reverse() : punten;
    var frames = [];
    for (var i = 0; i < pts.length; i++) {
      frames.push({ transform: 'translate(' + pts[i][0] + 'px,' + pts[i][1] + 'px)', offset: i / (pts.length - 1) });
    }
    var ani = el.animate(frames, { duration: duur, easing: 'linear' });
    ani.onfinish = function () { el.remove(); };
    return ani;
  }

  var BEWEGERS = {
    // Gouden vallende ster
    komeet: { interval: [30000, 75000], eerste: [6000, 14000], doe: function (H) {
      var W = window.innerWidth;
      var x0 = willekeurig(W * 0.1, W * 0.6), y0 = willekeurig(18, 40);
      var dx = willekeurig(260, 420), dy = Math.max(30, H * willekeurig(0.55, 0.85)), hoek = Math.atan2(dy, dx) * 180 / Math.PI;
      var k = maakEl('div', null, 'sz-komeet'); document.body.appendChild(k);
      var tr = function (x, y) { return 'translate(' + x + 'px,' + y + 'px) rotate(' + hoek + 'deg)'; };
      var ani = k.animate([
        { transform: tr(x0, y0), opacity: 0 },
        { transform: tr(x0 + dx * 0.15, y0 + dy * 0.15), opacity: 1, offset: 0.15 },
        { transform: tr(x0 + dx * 0.8, y0 + dy * 0.8), opacity: 1, offset: 0.7 },
        { transform: tr(x0 + dx, y0 + dy), opacity: 0 }
      ], { duration: 1500, easing: 'ease-in' });
      ani.onfinish = function () { k.remove(); };
    } },
    // Vleermuis die door de header vliegt
    vleermuis: { interval: [9000, 22000], eerste: [4000, 9000], doe: function (H) {
      var W = window.innerWidth, N = 18, y0 = willekeurig(24, Math.max(44, H * 0.6)), pts = [];
      for (var i = 0; i <= N; i++) pts.push([-40 + (W + 80) * i / N, y0 + Math.sin(i * 0.9) * 12]);
      var links = Math.random() < 0.5;
      var b = maakEl('div', null, 'sz-beest');
      b.innerHTML = '<div class="sz-flap">' + SVG_VLEERMUIS + '</div>';
      if (links) b.firstChild.style.transform = 'scaleX(-1)';
      document.body.appendChild(b);
      volgPad(b, pts, willekeurig(6000, 9000), links);
    } },
    // Haas die over de onderrand van de werkbalk hupt
    haas: { interval: [20000, 45000], eerste: [8000, 16000], doe: function (H) {
      var W = window.innerWidth, hups = Math.max(4, Math.round(W / 260)), pts = [], basis = H - 28;
      for (var h = 0; h < hups; h++) {
        for (var s = 0; s < 3; s++) {
          var f = (h + s / 3) / hups;
          pts.push([-40 + (W + 80) * f, basis - Math.sin(Math.PI * s / 3) * 18]);
        }
      }
      pts.push([W + 40, basis]);
      var links = Math.random() < 0.5;
      var b = maakEl('div', null, 'sz-beest');
      b.innerHTML = '<div>' + SVG_HAAS + '</div>';
      if (links) b.firstChild.style.transform = 'scaleX(-1)';
      document.body.appendChild(b);
      volgPad(b, pts, hups * 750, links);
    } }
  };

  // ══════════════════════════════════════════════════════════════════════════════
  // Het thema toepassen
  // ══════════════════════════════════════════════════════════════════════════════
  function pasToe(a, beweging) {
    var t = a.thema, op = a.opruimers, root = document.documentElement;

    var stijl = maakEl('style', 'sz-css');
    stijl.textContent = maakThemaCss(t);
    document.head.appendChild(stijl);
    var klassen = ['seizoenlook', 'sz-' + t.id].concat(beweging === 'uit' ? ['sz-stil'] : []);
    klassen.forEach(function (c) { root.classList.add(c); });
    op.push(function () { stijl.remove(); klassen.forEach(function (c) { root.classList.remove(c); }); });

    startSnoer(a);
    if (document.getElementById('statusbar')) {          // enkel op het dashboard
      startGroet(a);
      if (beweging !== 'uit') startBling(a, BEWEGING[beweging]);
    }
  }

  // ── Snoer ─────────────────────────────────────────────────────────────────────
  function startSnoer(a) {
    var t = a.thema, s = t.snoer, snoer = maakEl('div', 'sz-snoer');
    snoer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(snoer);

    function bouw() {
      var aantal = Math.ceil((window.innerWidth - 22) / SEGMENT_BREEDTE) + 1, html = '';
      for (var i = 0; i < aantal; i++) {
        var speciaal = s.speciaal && (i % SPECIAAL_ELKE === SPECIAAL_ELKE - 1);
        var soort = speciaal ? s.speciaal : s.item;
        html += '<div class="sz-ks"><div class="sz-it sz-i-' + soort + '" style="--k:' + s.kleuren[i % s.kleuren.length] +
          ';--i:' + i + '" title="Klik: deze look uitzetten (instellingen: tandwiel links boven)">' +
          (soort === 'spin' ? SVG_SPIN : '') + '</div></div>';
      }
      snoer.innerHTML = html;
    }
    bouw();

    var wacht = null;
    function opResize() { clearTimeout(wacht); wacht = setTimeout(bouw, 150); }
    window.addEventListener('resize', opResize);

    // klik op een hangend item -> dit thema uit voor deze periode
    snoer.addEventListener('click', function (e) {
      if (e.target.className.indexOf('sz-it') === -1 && !(e.target.closest && e.target.closest('.sz-it'))) return;
      if (a.voorbeeld) voorbeeldId = null;
      else zetUit(t.id, a.instantie.jaar, true);
      render();
    });

    a.opruimers.push(function () { clearTimeout(wacht); window.removeEventListener('resize', opResize); snoer.remove(); });
  }

  // ── Groet in de werkbalk ──────────────────────────────────────────────────────
  function startGroet(a) {
    var t = a.thema, balk = document.getElementById('statusbar');
    var groet = maakEl('div', 'sz-groet');
    groet.setAttribute('aria-hidden', 'true');
    groet.textContent = t.groet.tekst;
    document.body.appendChild(groet);

    function verberg() { groet.style.visibility = 'hidden'; }

    // De werkbalk wordt bij elke filterklik/refresh volledig opnieuw opgebouwd, daarom hangt
    // de groet er niet in maar erboven en meten we telkens opnieuw.
    function plaats() {
      var cs = document.getElementById('cs-btn'), radio = balk.querySelector('.radio-wrap');
      if (!cs || !radio) return verberg();
      var b = balk.getBoundingClientRect(), l = cs.getBoundingClientRect(), r = radio.getBoundingClientRect();
      if (!(l.bottom > r.top && r.bottom > l.top)) return verberg();     // balk gewrapt -> geen groet
      var vrij = r.left - l.right - 2 * GROET_MARGE;
      if (vrij < 60) return verberg();
      groet.style.left = (l.right + GROET_MARGE) + 'px';
      groet.style.width = vrij + 'px';
      groet.style.top = b.top + 'px';
      groet.style.height = b.height + 'px';
      for (var i = 0; i < GROET_GROOTTES.length; i++) {
        groet.style.fontSize = GROET_GROOTTES[i] + 'px';
        if (groet.scrollWidth <= groet.clientWidth) { groet.style.visibility = 'visible'; return; }
      }
      verberg();                                                          // past zelfs op de kleinste grootte niet
    }

    var waarnemer = new MutationObserver(plaats);
    waarnemer.observe(balk, { childList: true, subtree: true });
    window.addEventListener('resize', plaats);
    var groottewaarnemer = null;
    if (window.ResizeObserver) { groottewaarnemer = new ResizeObserver(plaats); groottewaarnemer.observe(balk); }
    if (document.fonts && document.fonts.load) {
      document.fonts.load(t.groet.gewicht + ' 26px "' + t.groet.font + '"').then(plaats, plaats);
    }
    plaats();

    a.opruimers.push(function () {
      waarnemer.disconnect();
      if (groottewaarnemer) groottewaarnemer.disconnect();
      window.removeEventListener('resize', plaats);
      groet.remove();
    });
  }

  // ── Bling: deeltjes, glinsters, bewegend figuurtje, vuurwerk ───────────────────
  function startBling(a, factor) {
    var t = a.thema, balk = document.getElementById('statusbar'), op = a.opruimers;
    var D = DEELTJES[t.deeltjes];
    function onderkant() { return Math.ceil(balk.getBoundingClientRect().bottom); }

    // --- Canvas met deeltjes (valt/stijgt door header + werkbalk en dooft aan de rand) ---
    var cv = maakEl('canvas', 'sz-deeltjes');
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W = 0, H = 0, vlokken = [], uitbarstingen = [];

    function nieuwDeeltje(start) {
      var r = willekeurig(1.1, 3.1), omhoog = D.richting === 'op';
      var f = { x: Math.random() * W, r: r, vy: willekeurig(14, 36) * (0.6 + r / 4), zwaai: willekeurig(5, 16),
                fase: Math.random() * 6.28, hz: willekeurig(0.4, 1.1), a: willekeurig(0.6, 0.95) };
      f.y = start ? Math.random() * H : (omhoog ? H + r + Math.random() * 30 : -r - Math.random() * 30);
      D.maak(f);
      return f;
    }

    function pasAan() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = onderkant();
      if (H < 30) { H = 0; cv.style.display = 'none'; return; }
      cv.style.display = '';
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var doel = Math.max(Math.round(12 * factor), Math.round(W / 1000 * DEELTJES_PER_1000PX * factor));
      while (vlokken.length < doel) vlokken.push(nieuwDeeltje(true));
      vlokken.length = Math.min(vlokken.length, doel);
    }

    function tekenUitbarstingen(dt) {
      for (var b = uitbarstingen.length - 1; b >= 0; b--) {
        var u = uitbarstingen[b];
        u.t += dt;
        if (u.t > u.leef) { uitbarstingen.splice(b, 1); continue; }
        var k = u.t / u.leef;
        for (var i = 0; i < u.delen.length; i++) {
          var p = u.delen[i], g = 70;
          var px = u.x + p.vx * u.t, py = u.y + p.vy * u.t + 0.5 * g * u.t * u.t;
          var tp = u.t - 0.06, qx = u.x + p.vx * tp, qy = u.y + p.vy * tp + 0.5 * g * tp * tp;
          ctx.fillStyle = p.kl;
          ctx.globalAlpha = (1 - k * k) * 0.95;
          ctx.beginPath(); ctx.arc(px, py, 1.8 * (1 - k * 0.5), 0, 6.2832); ctx.fill();
          ctx.globalAlpha *= 0.45;
          ctx.beginPath(); ctx.arc(qx, qy, 1.3, 0, 6.2832); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    var raf = 0, vorige = 0;
    function frame(tt) {
      raf = requestAnimationFrame(frame);
      if (!H || tt - vorige < 33) return;                       // ~30 beelden/s is ruim genoeg
      var dt = vorige ? Math.min((tt - vorige) / 1000, 0.1) : 0.033;
      vorige = tt;
      ctx.clearRect(0, 0, W, H);
      var omhoog = D.richting === 'op';
      for (var i = 0; i < vlokken.length; i++) {
        var f = vlokken[i];
        f.y += (omhoog ? -f.vy : f.vy) * dt; f.fase += f.hz * dt;
        if (omhoog ? (f.y + f.r < 0) : (f.y - f.r > H)) f = vlokken[i] = nieuwDeeltje(false);
        var begin = omhoog ? (H - f.y) : f.y, einde = omhoog ? f.y : (H - f.y);
        var al = f.a * Math.min(1, begin / 14 + 0.15) * Math.min(1, einde / 45);
        if (al <= 0.02) continue;
        D.teken(ctx, f, f.x + Math.sin(f.fase) * f.zwaai, al);
      }
      tekenUitbarstingen(dt);
    }
    pasAan();
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', pasAan);
    var rw = null;
    if (window.ResizeObserver) { rw = new ResizeObserver(pasAan); rw.observe(balk); }

    // --- Glinsters: kleine sterretjes op lege plekken (nooit op knoppen of tekst) ---
    var maxG = Math.max(2, Math.round(MAX_GLINSTERS * factor)), nGlinster = 0, tGlinster = 0;
    function leeg(el) { return el && (el.tagName === 'HEADER' || el.tagName === 'BODY' || el.tagName === 'HTML' || el === balk); }
    function glinster() {
      tGlinster = setTimeout(glinster, willekeurig(GLINSTER_INTERVAL[0], GLINSTER_INTERVAL[1]) / factor);
      if (document.hidden || nGlinster >= maxG) return;
      var onder = onderkant(), groet = document.getElementById('sz-groet'), x = 0, y = 0, gevonden = false;
      for (var poging = 0; poging < 8 && !gevonden; poging++) {
        if (groet && groet.style.visibility === 'visible' && Math.random() < 0.4) {
          var g = groet.getBoundingClientRect();                 // rond de groet extra glans
          x = willekeurig(g.left - 10, g.right + 10); y = willekeurig(g.top, g.bottom);
        } else { x = Math.random() * window.innerWidth; y = willekeurig(16, onder); }
        gevonden = leeg(document.elementFromPoint(x, y));        // overlays zijn pointer-events:none, tellen niet mee
      }
      if (!gevonden) return;
      var el = maakEl('div', null, 'sz-glinster');
      el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--g:' + Math.round(willekeurig(9, 19)) + 'px;' +
        '--c:' + t.glinster[Math.floor(Math.random() * t.glinster.length)] + ';--d:' + Math.round(willekeurig(1300, 2300)) + 'ms';
      nGlinster++;
      el.addEventListener('animationend', function () { el.remove(); nGlinster--; });
      document.body.appendChild(el);
    }
    tGlinster = setTimeout(glinster, 800);

    // --- Bewegend figuurtje (komeet / vleermuis / haas) ---
    var tBeweger = 0, bw = t.beweger && BEWEGERS[t.beweger];
    function beweeg() {
      tBeweger = setTimeout(beweeg, willekeurig(bw.interval[0], bw.interval[1]) / factor);
      if (document.hidden || !H || !document.body.animate) return;
      bw.doe(H);
    }
    if (bw) tBeweger = setTimeout(beweeg, willekeurig(bw.eerste[0], bw.eerste[1]));
    a.beweger = bw ? function () { if (H) bw.doe(H); } : null;   // voor testen: window.seizoenlook.beweger()

    // --- Vuurwerk (enkel thema's met t.vuurwerk) ---
    var tVuur = 0;
    function vuurwerk() {
      tVuur = setTimeout(vuurwerk, willekeurig(3500, 8000) / factor);
      if (document.hidden || !H) return;
      uitbarstingen.push(maakUitbarsting());
    }
    function maakUitbarsting() {
      var kleuren = t.vuurwerk, c1 = kleuren[Math.floor(Math.random() * kleuren.length)], c2 = kleuren[Math.floor(Math.random() * kleuren.length)];
      var delen = [], n = 28;
      for (var i = 0; i < n; i++) {
        var hoek = (i / n) * 6.2832 + willekeurig(-0.1, 0.1), snelh = willekeurig(50, 115);
        delen.push({ vx: Math.cos(hoek) * snelh, vy: Math.sin(hoek) * snelh, kl: (i % 2) ? c1 : c2 });
      }
      return { x: willekeurig(W * 0.1, W * 0.9), y: willekeurig(H * 0.3, H * 0.65), t: 0, leef: 1.3, delen: delen };
    }
    a.vuurwerk = t.vuurwerk ? function () { if (H) uitbarstingen.push(maakUitbarsting()); } : null;
    if (t.vuurwerk) tVuur = setTimeout(vuurwerk, willekeurig(1500, 3500));

    op.push(function () {
      cancelAnimationFrame(raf);
      clearTimeout(tGlinster); clearTimeout(tBeweger); clearTimeout(tVuur);
      window.removeEventListener('resize', pasAan);
      if (rw) rw.disconnect();
      cv.remove();
      var rest = document.querySelectorAll('.sz-glinster, .sz-komeet, .sz-beest');
      for (var i = 0; i < rest.length; i++) rest[i].remove();
    });
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Render: kiest het juiste thema en past het toe (of ruimt alles op)
  // ══════════════════════════════════════════════════════════════════════════════
  function ruimOp() {
    if (!actief) return;
    actief.opruimers.forEach(function (f) { try { f(); } catch (e) {} });
    actief = null;
  }

  function render() {
    ruimOp();
    var k = kiesThema();
    if (k) {
      actief = { thema: k.thema, instantie: k.instantie, voorbeeld: k.voorbeeld, opruimers: [] };
      pasToe(actief, effectieveBeweging());
    }
    if (tandEl) tandEl.classList.toggle('open', menuOpen);
    if (menuOpen) tekenMenu();
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // Configuratiemenu
  // ══════════════════════════════════════════════════════════════════════════════
  function bouwTandwiel() {
    tandEl = maakEl('button', 'sz-tand');
    tandEl.type = 'button';
    tandEl.title = 'Seizoenslook instellen';
    tandEl.setAttribute('aria-label', 'Seizoenslook instellen');
    tandEl.innerHTML = SVG_TAND;
    tandEl.addEventListener('click', function (e) { e.stopPropagation(); zetMenu(!menuOpen); });
    document.body.appendChild(tandEl);
  }

  function zetMenu(open) {
    menuOpen = open;
    if (open) {
      if (!menuEl) {
        menuEl = maakEl('div', 'sz-menu');
        menuEl.setAttribute('role', 'dialog');
        menuEl.setAttribute('aria-label', 'Seizoenslook');
        menuEl.addEventListener('click', opMenuKlik);
        menuEl.addEventListener('change', opMenuWijziging);
        document.body.appendChild(menuEl);
      }
      tekenMenu();
    } else if (menuEl) {
      menuEl.remove(); menuEl = null;
    }
    if (tandEl) tandEl.classList.toggle('open', open);
  }

  function themaAan(t) {
    var i = actieveInstantie(t, nu) || volgendeInstantie(t, nu);
    return !(i && isUit(t.id, i.jaar));
  }

  function tekenMenu() {
    if (!menuEl) return;
    var os = osMinderBeweging(), eff = effectieveBeweging(), rijen = '';
    THEMAS.forEach(function (t) {
      var i = actieveInstantie(t, nu), vol = i || volgendeInstantie(t, nu);
      var periode = vol ? (fmt(vol.van) + ' t/m ' + fmt(vol.tot) + ' ' + vol.tot.getFullYear()) : '';
      var label = '';
      if (actief && actief.thema.id === t.id) label = actief.voorbeeld ? '<span class="sz-vb">• voorbeeld</span>' : '<span class="sz-nu">• nu actief</span>';
      var sw = t.swatch.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('');
      var isVb = voorbeeldId === t.id;
      rijen += '<div class="sz-rij' + (inst.master ? '' : ' sz-uitgeschakeld') + '">' +
        '<span class="sz-sw">' + sw + '</span>' +
        '<div class="sz-tekst"><div class="sz-naam">' + t.naam + label + '</div><div class="sz-periode">' + periode + '</div></div>' +
        '<label class="sz-sch" title="Dit thema aan/uit voor deze periode"><input type="checkbox" data-a="thema" data-id="' + t.id + '"' +
        (themaAan(t) ? ' checked' : '') + (inst.master ? '' : ' disabled') + '><span></span></label>' +
        '<button type="button" class="sz-knop" data-a="voorbeeld" data-id="' + t.id + '">' + (isVb ? 'Stop voorbeeld' : 'Voorbeeld') + '</button></div>';
    });
    var seg = ['uit', 'rustig', 'vol'].map(function (w) {
      return '<button type="button" data-a="beweging" data-w="' + w + '" class="' + (inst.beweging === w ? 'sel' : '') + '">' + BEWEGING_NAMEN[w] + '</button>';
    }).join('');

    menuEl.innerHTML =
      '<div class="sz-kop"><h3>Seizoenslook</h3><button type="button" class="sz-x" data-a="sluit" aria-label="Sluiten">×</button></div>' +
      '<div class="sz-sub">Deze instellingen gelden alleen voor deze browser.</div>' +
      '<div class="sz-rij" style="border-top:0"><div class="sz-tekst"><div class="sz-naam">Seizoensversiering</div>' +
      '<div class="sz-periode">Alles tegelijk aan of uit</div></div>' +
      '<label class="sz-sch"><input type="checkbox" data-a="master"' + (inst.master ? ' checked' : '') + '><span></span></label></div>' +
      '<div class="sz-sectie">Thema\'s</div>' + rijen +
      '<div class="sz-sectie">Beweging (sneeuw, glinsters, figuurtjes)</div>' +
      '<div class="sz-rij" style="border-top:0"><div class="sz-seg">' + seg + '</div></div>' +
      (os ? '<div class="sz-noot">Windows staat op "minder beweging": de beweging staat daardoor uit (' + BEWEGING_NAMEN[eff] + ').</div>' : '') +
      '<div class="sz-noot">Een thema uitzetten geldt voor die periode; volgend jaar staat het weer aan.</div>';
  }

  function opMenuKlik(e) {
    var knop = e.target.closest ? e.target.closest('[data-a]') : null;
    if (!knop || knop.tagName === 'INPUT') return;
    var a = knop.getAttribute('data-a');
    if (a === 'sluit') { zetMenu(false); return; }
    if (a === 'voorbeeld') {
      var id = knop.getAttribute('data-id');
      voorbeeldId = (voorbeeldId === id) ? null : id;
      render();
    } else if (a === 'beweging') {
      inst.beweging = knop.getAttribute('data-w');
      bewaar(); render();
    }
  }

  function opMenuWijziging(e) {
    var inp = e.target, a = inp.getAttribute('data-a');
    if (a === 'master') { inst.master = inp.checked; bewaar(); render(); }
    else if (a === 'thema') {
      var t = vindThema(inp.getAttribute('data-id')), i = actieveInstantie(t, nu) || volgendeInstantie(t, nu);
      if (i) zetUit(t.id, i.jaar, !inp.checked);
      render();
    }
  }

  // Sluiten: klik ernaast of Esc
  document.addEventListener('click', function (e) {
    if (!menuOpen) return;
    // Het klikpad is vastgelegd vóór het menu opnieuw getekend wordt; e.target kan dan al
    // losgekoppeld zijn (bv. na een klik op "Voorbeeld") en zou ten onrechte "ernaast" lijken.
    var pad = e.composedPath ? e.composedPath() : [];
    if (menuEl && (pad.indexOf(menuEl) !== -1 || menuEl.contains(e.target))) return;
    if (tandEl && (pad.indexOf(tandEl) !== -1 || tandEl.contains(e.target))) return;
    zetMenu(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) zetMenu(false); });

  // ══════════════════════════════════════════════════════════════════════════════
  // Start
  // ══════════════════════════════════════════════════════════════════════════════
  var basisStijl = maakEl('style', 'sz-basis-css');
  basisStijl.textContent = BASIS_CSS;
  document.head.appendChild(basisStijl);
  bouwTandwiel();
  render();

  // Windows "minder beweging" aan/uit tijdens het gebruik
  if (reduceMq) {
    if (reduceMq.addEventListener) reduceMq.addEventListener('change', render);
    else if (reduceMq.addListener) reduceMq.addListener(render);
  }
  // Een dashboard blijft vaak dagen open: bij een nieuwe dag opnieuw kijken welk thema geldt
  setInterval(function () {
    var d = new Date();
    if (dagStart(d).getTime() !== dagStart(nu).getTime()) { nu = d; render(); }
  }, 60000);

  // Kleine hulp voor testen/uitproberen in de console: seizoenlook.beweger(), seizoenlook.vuurwerk()
  window.seizoenlook = {
    beweger: function () { if (actief && actief.beweger) actief.beweger(); },
    vuurwerk: function () { if (actief && actief.vuurwerk) actief.vuurwerk(); }
  };
})();
