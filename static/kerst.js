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
 *   - Enkel op het dashboard ook "bling": een zacht sneeuwgordijn door de header en
 *     werkbalk, willekeurige glinsters in lege ruimte, af en toe een vallende ster
 *     en een zachte gloed op de groet. De sneeuw stopt aan de onderkant van de
 *     werkbalk: boven de tabellen en meetwaarden valt niets, zodat data leesbaar
 *     blijft. Alles is pointer-events:none, pauzeert in een verborgen tabblad en
 *     staat uit bij "minder beweging" in Windows.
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
  var BLING = true;                     // sneeuw, glinsters en vallende ster op het dashboard
  var SNEEUW_PER_1000PX = 38;           // aantal sneeuwvlokken per 1000px schermbreedte
  var GLINSTER_INTERVAL = [300, 900];   // ms tussen twee glinsters (willekeurig in dit bereik)
  var STER_INTERVAL = [30000, 75000];   // ms tussen twee vallende sterren
  var MAX_GLINSTERS = 10;               // maximaal tegelijk zichtbaar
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
    // bling: sneeuwgordijn, glinsters, vallende ster
    '#kerst-sneeuw { position:fixed; left:0; top:0; z-index:119; pointer-events:none; }',
    '.kerst-glinster { position:fixed; z-index:121; pointer-events:none; width:var(--g); height:var(--g);',
    '  margin:calc(var(--g) / -2) 0 0 calc(var(--g) / -2); background:var(--c); opacity:0;',
    '  clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);',
    '  animation:kerst-glinster var(--d) ease-in-out forwards; }',
    '@keyframes kerst-glinster { 0% { opacity:0; transform:scale(.2) rotate(0deg); }',
    '  45% { opacity:1; transform:scale(1) rotate(45deg); } 100% { opacity:0; transform:scale(.3) rotate(90deg); } }',
    '.kerst-komeet { position:fixed; left:0; top:0; z-index:121; pointer-events:none; width:110px; height:2px;',
    '  border-radius:2px; transform-origin:0 50%; opacity:0;',
    '  background:linear-gradient(90deg,rgba(255,224,138,0),#ffe08a 80%,#fff);',
    '  box-shadow:0 0 8px 1px rgba(255,214,102,.8); }',
    '@keyframes kerst-gloed { 0%,100% { text-shadow:0 1px 0 rgba(255,255,255,.75),0 0 0 rgba(232,163,23,0); }',
    '  50% { text-shadow:0 1px 0 rgba(255,255,255,.75),0 0 12px rgba(232,163,23,.6); } }',
    '#kerst-groet { animation:kerst-gloed 5s ease-in-out infinite; }',
    '@media (prefers-reduced-motion: reduce) { #kerst-groet { animation:none; } }',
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
    '@media print { #kerst-lichtjes, #kerst-groet, #kerst-sneeuw, .kerst-glinster, .kerst-komeet { display:none !important; } }'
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
  var opruimers = [];   // functies die alles weer netjes weghalen als de look uitgezet wordt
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

    opruimers.push(function () {
      waarnemer.disconnect();
      if (groottewaarnemer) groottewaarnemer.disconnect();
      window.removeEventListener('resize', plaats);
      groet.remove();
    });
  })();

  // ── Bling (enkel dashboard): sneeuwgordijn, glinsters, vallende ster ─────────
  (function startBling() {
    var balk = document.getElementById('statusbar');
    if (!BLING || !balk) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function willekeurig(a, b) { return a + Math.random() * (b - a); }
    function onderkant() { return Math.ceil(balk.getBoundingClientRect().bottom); }

    // --- Sneeuwgordijn: valt door header + werkbalk en dooft aan de onderkant ---
    var cv = document.createElement('canvas');
    cv.id = 'kerst-sneeuw';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, vlokken = [];

    function nieuweVlok(start) {
      var r = willekeurig(1.1, 3.1);
      return {
        x: Math.random() * W, y: start ? Math.random() * H : -r - Math.random() * 30, r: r,
        vy: willekeurig(14, 36) * (0.6 + r / 4),            // grotere vlokken vallen iets sneller
        zwaai: willekeurig(5, 16), fase: Math.random() * 6.28, hz: willekeurig(0.4, 1.1),
        a: willekeurig(0.6, 0.95), goud: Math.random() < 0.14   // ~1 op 7 is een gouden glitterstipje
      };
    }

    function pasAan() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = onderkant();
      if (H < 30) { H = 0; cv.style.display = 'none'; return; }
      cv.style.display = '';
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var doel = Math.max(18, Math.round(W / 1000 * SNEEUW_PER_1000PX));
      while (vlokken.length < doel) vlokken.push(nieuweVlok(true));
      vlokken.length = Math.min(vlokken.length, doel);
    }

    var raf = 0, vorige = 0;
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!H || t - vorige < 33) return;                    // ~30 beelden/s is ruim genoeg
      var dt = vorige ? Math.min((t - vorige) / 1000, 0.1) : 0.033;
      vorige = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < vlokken.length; i++) {
        var f = vlokken[i];
        f.y += f.vy * dt; f.fase += f.hz * dt;
        if (f.y - f.r > H) { vlokken[i] = f = nieuweVlok(false); }
        var a = f.a * Math.min(1, f.y / 14 + 0.15) * Math.min(1, (H - f.y) / 45);
        if (a <= 0.02) continue;
        tekenVlok(f, f.x + Math.sin(f.fase) * f.zwaai, a);
      }
    }

    // Op een lichte achtergrond zijn witte vlokken onzichtbaar: daarom ijsblauw.
    function tekenVlok(f, x, a) {
      if (f.goud) {                                   // gouden glitterstipje
        ctx.beginPath(); ctx.arc(x, f.y, f.r * 0.75 + 0.5, 0, 6.2832);
        ctx.fillStyle = 'rgba(240,180,58,' + a + ')'; ctx.fill();
      } else if (f.r >= 2.1) {                        // sneeuwkristal met zes armen
        var l = f.r * 1.9;
        ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.fase * 0.5);
        ctx.strokeStyle = 'rgba(120,160,206,' + a + ')'; ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (var k = 0; k < 3; k++) {
          var hoek = k * Math.PI / 3;
          ctx.moveTo(-Math.cos(hoek) * l, -Math.sin(hoek) * l); ctx.lineTo(Math.cos(hoek) * l, Math.sin(hoek) * l);
        }
        ctx.stroke(); ctx.restore();
      } else {                                        // zacht ijsblauw stipje
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832);
        ctx.fillStyle = 'rgba(190,216,242,' + a + ')'; ctx.fill();
        ctx.strokeStyle = 'rgba(135,172,212,' + (a * 0.7) + ')'; ctx.lineWidth = 0.7; ctx.stroke();
      }
    }
    pasAan();
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', pasAan);
    var rw = null;
    if (window.ResizeObserver) { rw = new ResizeObserver(pasAan); rw.observe(balk); }

    // --- Glinsters: kleine sterretjes op lege plekken (nooit op knoppen of tekst) ---
    var glinsterKleuren = ['#e8a317', '#ffcf5a', '#f4b942', '#d94a3a', '#2e7d4f', '#f2a65a'];
    var actief = 0, tGlinster = 0;
    function leeg(el) {
      return el && (el.tagName === 'HEADER' || el.tagName === 'BODY' || el.tagName === 'HTML' || el === balk);
    }
    function glinster() {
      tGlinster = setTimeout(glinster, willekeurig(GLINSTER_INTERVAL[0], GLINSTER_INTERVAL[1]));
      if (document.hidden || actief >= MAX_GLINSTERS) return;
      var onder = onderkant(), groet = document.getElementById('kerst-groet'), x = 0, y = 0, gevonden = false;
      for (var poging = 0; poging < 8 && !gevonden; poging++) {
        if (groet && groet.style.visibility === 'visible' && Math.random() < 0.4) {
          var g = groet.getBoundingClientRect();           // rond de groet extra glans
          x = willekeurig(g.left - 10, g.right + 10); y = willekeurig(g.top, g.bottom);
        } else {
          x = Math.random() * window.innerWidth; y = willekeurig(16, onder);
        }
        gevonden = leeg(document.elementFromPoint(x, y));  // vlakken zijn pointer-events:none, dus tellen niet mee
      }
      if (!gevonden) return;
      var el = document.createElement('div');
      el.className = 'kerst-glinster';
      el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--g:' + Math.round(willekeurig(9, 19)) + 'px;' +
        '--c:' + glinsterKleuren[Math.floor(Math.random() * glinsterKleuren.length)] + ';' +
        '--d:' + Math.round(willekeurig(1300, 2300)) + 'ms';
      actief++;
      el.addEventListener('animationend', function () { el.remove(); actief--; });
      document.body.appendChild(el);
    }
    tGlinster = setTimeout(glinster, 800);

    // --- Vallende ster: af en toe een gouden streepje door de header ---
    var tKomeet = 0;
    function komeet() {
      tKomeet = setTimeout(komeet, willekeurig(STER_INTERVAL[0], STER_INTERVAL[1]));
      if (document.hidden || !H || !cv.parentNode || !document.body.animate) return;
      var x0 = willekeurig(window.innerWidth * 0.1, window.innerWidth * 0.6), y0 = willekeurig(18, 40);
      var dx = willekeurig(260, 420), dy = Math.max(30, H * willekeurig(0.55, 0.85)), hoek = Math.atan2(dy, dx) * 180 / Math.PI;
      var k = document.createElement('div');
      k.className = 'kerst-komeet';
      document.body.appendChild(k);
      var tr = function (x, y) { return 'translate(' + x + 'px,' + y + 'px) rotate(' + hoek + 'deg)'; };
      var ani = k.animate([
        { transform: tr(x0, y0), opacity: 0 },
        { transform: tr(x0 + dx * 0.15, y0 + dy * 0.15), opacity: 1, offset: 0.15 },
        { transform: tr(x0 + dx * 0.8, y0 + dy * 0.8), opacity: 1, offset: 0.7 },
        { transform: tr(x0 + dx, y0 + dy), opacity: 0 }
      ], { duration: 1500, easing: 'ease-in' });
      ani.onfinish = function () { k.remove(); };
    }
    tKomeet = setTimeout(komeet, willekeurig(6000, 14000));  // de eerste snel, zodat je het ziet

    opruimers.push(function () {
      cancelAnimationFrame(raf);
      clearTimeout(tGlinster); clearTimeout(tKomeet);
      window.removeEventListener('resize', pasAan);
      if (rw) rw.disconnect();
      cv.remove();
      var rest = document.querySelectorAll('.kerst-glinster, .kerst-komeet');
      for (var i = 0; i < rest.length; i++) rest[i].remove();
    });
  })();

  // klik op een lampje -> look uit
  snoer.addEventListener('click', function (e) {
    if (!e.target.classList.contains('kb')) return;
    schrijf(OPSLAG_SLEUTEL, '1');
    opruimers.forEach(function (f) { try { f(); } catch (err) {} });
    snoer.remove();
    stijl.remove();
    document.documentElement.classList.remove('kerstlook');
  });
})();
