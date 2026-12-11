/*
 * kerst.js — zachte kerstlook voor het dashboard
 * ==============================================
 * Actief van 10 december t/m 5 januari (over de jaargrens heen, elk jaar
 * automatisch; geen jaartal in de code).
 *
 * Wat het doet (en wat niet):
 *   - Warme neutrale kleuren (achtergrond, randen, grijze tekst) via de
 *     bestaande CSS-variabelen. Statuskleuren (groen/rood/oranje/geel) en de
 *     accentkleur blijven ongemoeid, zodat statussen leesbaar blijven.
 *   - Een dun lichtsnoer met kleine sterretjes in de bovenste 14px van het
 *     scherm. Dat is de padding van de header: het ligt er enkel over, schuift
 *     niets op en onderschept geen klikken (behalve de lampjes zelf).
 *   - Enkel op het dashboard: de tekst "Prettige feestdagen" in de vrije ruimte van
 *     de werkbalk (tussen de Com-Server-knop en de radio). Ook die ligt er als
 *     overlay over; ze past zich aan de beschikbare ruimte aan en verdwijnt als
 *     die te klein is. Lettertype: Dancing Script (SIL OFL, static/fonts/).
 *   - Geen extra elementen in de pagina-indeling, geen bibliotheken.
 *
 * Uitzetten / aanzetten:
 *   - Klik op een lampje -> kerstlook uit (onthouden in deze browser).
 *   - Terug aan, of de look buiten de periode bekijken: voeg ?kerst=aan toe aan
 *     de URL. ?kerst=uit zet hem uit.
 */
(function () {
  'use strict';

  // ── Instellingen ────────────────────────────────────────────────────────────
  var START = { maand: 12, dag: 10 };   // vanaf 10 december
  var EIND  = { maand: 1,  dag: 5  };   // t/m 5 januari
  var OPSLAG_SLEUTEL = 'kerstlook_uit';
  var KLEUREN = ['#c0392b', '#e8a317', '#2e7d4f', '#d9822b']; // rood, goud, groen, warm oranje
  var SEGMENT_BREEDTE = 44;             // px per lampje
  var STER_ELKE = 7;                    // elk 7e item is een sterretje
  var GROET = 'Prettige feestdagen';    // tekst in de werkbalk van het dashboard
  var GROET_MARGE = 24;                 // px vrije ruimte tot de knoppen links en rechts
  var GROET_GROOTTES = [30, 26, 22, 18];// probeert deze lettergroottes (px), van groot naar klein
  // ────────────────────────────────────────────────────────────────────────────

  function inPeriode(nu) {
    var m = nu.getMonth() + 1, d = nu.getDate();
    return (m === START.maand && d >= START.dag) || (m === EIND.maand && d <= EIND.dag);
  }

  function lees(sleutel) {
    try { return window.localStorage.getItem(sleutel); } catch (e) { return null; }
  }
  function schrijf(sleutel, waarde) {
    try {
      if (waarde === null) window.localStorage.removeItem(sleutel);
      else window.localStorage.setItem(sleutel, waarde);
    } catch (e) { /* opslag niet beschikbaar: look blijft dan alleen deze sessie uit */ }
  }

  // ?kerst=aan | ?kerst=uit
  var param = null;
  try { param = new URLSearchParams(window.location.search).get('kerst'); } catch (e) {}
  if (param === 'aan') schrijf(OPSLAG_SLEUTEL, null);
  if (param === 'uit') schrijf(OPSLAG_SLEUTEL, '1');

  var forceer = (param === 'aan');
  if (!forceer && (!inPeriode(new Date()) || lees(OPSLAG_SLEUTEL) === '1')) return;

  // ── CSS ─────────────────────────────────────────────────────────────────────
  var css = [
    // Warme neutrale tinten; specifieker dan de :root van de pagina's, dus ze winnen.
    ':root.kerstlook { --bg:#f8f1e7; --border:#e3d4c0; --muted:#7b5d47; }',
    ':root.kerstlook header { border-bottom-color:#dcc0a0; }',
    ':root.kerstlook body { background:var(--bg); }',   // ook pagina\'s met vaste achtergrondkleur

    // werkbalk van het dashboard: warme tint i.p.v. het koele blauwgrijs
    ':root.kerstlook .statusbar { background:#f1e6d6; }',
    '@font-face { font-family:"Dancing Script"; src:url("/static/fonts/DancingScript.ttf") format("truetype");',
    '  font-weight:400 700; font-display:swap; }',
    '#kerst-groet { position:fixed; z-index:120; display:flex; align-items:center; justify-content:center;',
    '  pointer-events:none; white-space:nowrap; overflow:hidden; visibility:hidden; font-weight:700;',
    '  font-family:"Dancing Script","Segoe Script","Brush Script MT",cursive; color:#a52a2a;',
    '  text-shadow:0 1px 0 rgba(255,255,255,.75); }',
    '#kerst-lichtjes { position:fixed; top:0; left:0; right:0; height:14px; z-index:150;',
    '  display:flex; overflow:hidden; pointer-events:none; }',
    '#kerst-lichtjes .ks { position:relative; flex:0 0 ' + SEGMENT_BREEDTE + 'px; height:14px; }',
    // het doorhangende draadje
    '#kerst-lichtjes .ks::before { content:""; position:absolute; left:0; right:0; top:-6px; height:12px;',
    '  border-bottom:1.5px solid #7b5a45; border-radius:0 0 50% 50% / 0 0 100% 100%; }',
    // lampje
    '#kerst-lichtjes .kb { position:absolute; left:50%; top:6px; width:6px; height:8px; margin-left:-3px;',
    '  border-radius:50% 50% 50% 50% / 40% 40% 60% 60%; background:var(--k); box-shadow:0 0 5px 1px var(--k);',
    '  pointer-events:auto; cursor:pointer; animation:kerst-twinkle 2.6s ease-in-out infinite;',
    '  animation-delay:calc(var(--i) * -0.41s); }',
    // sterretje
    '#kerst-lichtjes .kb.ster { width:10px; height:10px; margin-left:-5px; top:4px; border-radius:0; box-shadow:none;',
    '  background:#e8a317; clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%); }',
    '@keyframes kerst-twinkle { 0%,100% { opacity:1; } 50% { opacity:.45; } }',
    '@media (prefers-reduced-motion: reduce) { #kerst-lichtjes .kb { animation:none; } }',
    '@media print { #kerst-lichtjes, #kerst-groet { display:none !important; } }'
  ].join('\n');

  var stijl = document.createElement('style');
  stijl.id = 'kerstlook-css';
  stijl.textContent = css;
  document.head.appendChild(stijl);
  document.documentElement.classList.add('kerstlook');

  // ── Lichtsnoer ──────────────────────────────────────────────────────────────
  var snoer = document.createElement('div');
  snoer.id = 'kerst-lichtjes';
  snoer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(snoer);

  function bouw() {
    var aantal = Math.ceil(window.innerWidth / SEGMENT_BREEDTE) + 1;
    var html = '';
    for (var i = 0; i < aantal; i++) {
      var ster = (i % STER_ELKE === STER_ELKE - 1);
      html += '<div class="ks"><div class="kb' + (ster ? ' ster' : '') + '"' +
              ' style="--k:' + KLEUREN[i % KLEUREN.length] + '; --i:' + i + '"' +
              ' title="Klik om de kerstlook uit te zetten"></div></div>';
    }
    snoer.innerHTML = html;
  }
  bouw();

  var wachtend = null;
  window.addEventListener('resize', function () {
    clearTimeout(wachtend);
    wachtend = setTimeout(bouw, 150);
  });

  // ── Groet in de werkbalk (enkel waar #statusbar bestaat = dashboard) ────────
  var stopGroet = function () {};
  (function startGroet() {
    var balk = document.getElementById('statusbar');
    if (!balk) return;

    var groet = document.createElement('div');
    groet.id = 'kerst-groet';
    groet.setAttribute('aria-hidden', 'true');
    groet.textContent = GROET;
    document.body.appendChild(groet);

    function verberg() { groet.style.visibility = 'hidden'; }

    // De werkbalk wordt bij elke filterklik/refresh volledig opnieuw opgebouwd,
    // daarom hangt de groet er niet in maar erboven en meten we telkens opnieuw.
    function plaats() {
      var cs = document.getElementById('cs-btn');
      var radio = balk.querySelector('.radio-wrap');
      if (!cs || !radio) return verberg();

      var b = balk.getBoundingClientRect(),
          l = cs.getBoundingClientRect(),
          r = radio.getBoundingClientRect();
      // staan knop en radio niet op dezelfde rij (balk gewrapt), dan geen groet
      if (!(l.bottom > r.top && r.bottom > l.top)) return verberg();

      var vrij = r.left - l.right - 2 * GROET_MARGE;
      if (vrij < 60) return verberg();

      groet.style.left = (l.right + GROET_MARGE) + 'px';
      groet.style.width = vrij + 'px';
      groet.style.top = b.top + 'px';
      groet.style.height = b.height + 'px';

      for (var i = 0; i < GROET_GROOTTES.length; i++) {
        groet.style.fontSize = GROET_GROOTTES[i] + 'px';
        if (groet.scrollWidth <= groet.clientWidth) {
          groet.style.visibility = 'visible';
          return;
        }
      }
      verberg();   // past zelfs op de kleinste grootte niet
    }

    var waarnemer = new MutationObserver(plaats);
    waarnemer.observe(balk, { childList: true, subtree: true });
    window.addEventListener('resize', plaats);
    var groottewaarnemer = null;
    if (window.ResizeObserver) { groottewaarnemer = new ResizeObserver(plaats); groottewaarnemer.observe(balk); }
    if (document.fonts && document.fonts.load) {
      document.fonts.load('700 26px "Dancing Script"').then(plaats, plaats);
    }
    plaats();

    stopGroet = function () {
      waarnemer.disconnect();
      if (groottewaarnemer) groottewaarnemer.disconnect();
      window.removeEventListener('resize', plaats);
      groet.remove();
    };
  })();

  // klik op een lampje -> look uit
  snoer.addEventListener('click', function (e) {
    if (!e.target.classList.contains('kb')) return;
    schrijf(OPSLAG_SLEUTEL, '1');
    stopGroet();
    snoer.remove();
    stijl.remove();
    document.documentElement.classList.remove('kerstlook');
  });
})();
