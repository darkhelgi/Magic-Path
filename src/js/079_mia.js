/* Mia in the forest (an easter egg, the signature of an author of the game): very seldom a girl stands on the path and paints.
   On the 13th of August every player meets her, once that day (P.days[day].mia).
   When the hero comes near she turns round and waves, then paints on. On her canvas is the very hero who walks by.
   Nothing is asked and nothing is given. Only in the painted forest. index.html?mia brings her to every forest path; tests may set window.TROPINKA_MIA_P.
   The pictures (pack art-mia): paint, paint2, look, wave1, wave2 {src, w, h, x: the middle of the boots}, easel {box: the clean canvas}, tall. */
var Mia = (function () {
  'use strict';
  var CHANCE = 0.04;                       /* about one forest path in twenty-five */
  var DAY = '8-13';                        /* month and day by the clock of the device */
  var EASEL = 0.625;                       /* the easel stands this far to her right, in her heights */
  var NEAR = 0.3, AGAIN = 0.07;            /* she notices the hero this far away, and once more when he passes by; in screens */
  var TURN = 0.6, WAVE = 4.5;              /* seconds: turning round, waving */
  var NAMES = ['paint', 'paint2', 'look', 'wave1', 'wave2', 'easel'];
  var D = null, img = null, asked = false, tint = {}, face = null, faceOf = '';

  function load() {
    if (asked || !Pack.has('art-mia')) return;
    asked = true;
    Pack.load('art-mia').then(function (j) {
      D = j; img = {};
      NAMES.forEach(function (n) { img[n] = new Image(); img[n].src = j[n].src; });
    }).catch(function () { asked = false; });
  }
  function ready() { return !!img && NAMES.every(function (n) { return img[n].complete && img[n].naturalWidth; }); }
  function day(d) { d = d || new Date(); return (d.getMonth() + 1) + '-' + d.getDate() === DAY; }
  /* it is her day and she has not waved to this player yet */
  function due(met) { return !met && window.TROPINKA_MIA_P !== 0 && Pack.has('art-mia') && day(); }
  /* does she come to this path; met: she has waved today */
  function comes(met) {
    var p = typeof window.TROPINKA_MIA_P === 'number' ? window.TROPINKA_MIA_P : /[?&]mia\b/.test(window.location ? location.search : '') ? 1 : day() ? (met ? 0 : 1) : CHANCE;
    if (!Pack.has('art-mia') || Math.random() >= p) return false;
    load();
    return true;
  }
  /* at: her place along the trail, 0..1 */
  function stand(at) { return { at: at, since: -1e9, hails: 0 }; }
  /* far: from the hero to her in screens, below zero when he has passed; true when she begins to wave */
  function see(m, far, time) {
    if (time - m.since < TURN + WAVE) return false;
    if ((m.hails === 0 && far < NEAR && far > -NEAR) || (m.hails === 1 && far < AGAIN && far > -NEAR)) { m.hails++; m.since = time; return true; }
    return false;
  }
  function pose(m, time, calm) {
    var t = time - m.since;
    if (t < TURN) return 'look';
    if (t < TURN + WAVE) return calm || Math.floor((t - TURN) / 0.3) % 2 === 0 ? 'wave1' : 'wave2';
    return calm || time % 1.8 < 1 ? 'paint' : 'paint2';
  }
  /* the same picture in the dusk, as the monsters are darkened; q: 0..6 */
  function shaded(n, q) {
    if (!q) return img[n];
    var key = n + q;
    if (!tint[key]) {
      var c = tint[key] = document.createElement('canvas'), g = c.getContext('2d');
      c.width = img[n].naturalWidth; c.height = img[n].naturalHeight; g.drawImage(img[n], 0, 0);
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,18,44,' + (0.5 * q / 6).toFixed(3) + ')'; g.fillRect(0, 0, c.width, c.height);
    }
    return tint[key];
  }
  /* the hero's portrait on the canvas: painted once; 'wait' while the hero's own pictures are on their way */
  function portrait(h, w, ht) {
    var key = JSON.stringify(h) + w;
    if (faceOf === key) return face;
    var c = document.createElement('canvas'), g = c.getContext('2d'), s = ht / 19;
    c.width = w; c.height = ht;
    g.fillStyle = '#cfe6ee'; g.fillRect(0, 0, w, ht); g.fillStyle = '#a9cf8b'; g.fillRect(0, ht * 0.72, w, ht);
    g.translate(w / 2 - 1.5 * s, ht * 0.52 + 47 * s); g.scale(s, s);
    Hero.draw(g, h, { time: 0.9, walk: 0.6, shadow: 0 });
    face = c; if (Hero.Paint.ready()) faceOf = key;
    return face;
  }
  /* (x, y) the ground between her boots; tall: her height on the screen; o: k darkness 0..1, calm, hero: the child's hero, for the portrait, easelY: the ground under the easel */
  function draw(cx, x, y, tall, m, time, o) {
    if (!ready()) return false;
    var u = tall / D.tall, q = Math.round((o.k || 0) * 6), e = D.easel, n = pose(m, time, o.calm), p = D[n], ex = x + EASEL * tall, ey = o.easelY == null ? y : o.easelY, b = e.box;
    function put(name, d, at, foot) { cx.drawImage(shaded(name, q), at - d.x * u, foot - d.h * u, d.w * u, d.h * u); }
    cx.save(); cx.imageSmoothingQuality = 'high';
    cx.fillStyle = 'rgba(30,52,28,' + (0.3 * (1 - 0.5 * (o.k || 0))).toFixed(3) + ')';
    [[x, 62, y], [ex, 76, ey]].forEach(function (s) { cx.beginPath(); cx.ellipse(s[0], s[2] - 3 * u, s[1] * u, 9 * u, 0, 0, 6.2832); cx.fill(); });
    put('easel', e, ex, ey);
    var px = ex + (b[0] - e.x) * u, py = ey + (b[1] - e.h) * u, pw = b[2] * u, ph = b[3] * u, in2 = 5 * u;
    cx.globalAlpha = 0.92 * (1 - 0.35 * (o.k || 0));
    cx.drawImage(portrait(o.hero, 2 * b[2], 2 * b[3]), px + in2, py + in2, pw - 2 * in2, ph - 2 * in2);
    cx.globalAlpha = 1;
    put(n, p, x, y);
    cx.restore();
    return true;
  }
  return { comes: comes, day: day, due: due, EASEL: EASEL, load: load, ready: ready, stand: stand, see: see, pose: pose, draw: draw, CHANCE: CHANCE, TURN: TURN, WAVE: WAVE };
})();
if (typeof module !== 'undefined') module.exports = Mia;
