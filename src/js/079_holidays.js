/* Holidays (3.25, Oleg's ideas of 1.01.2027): on Hanukkah a dreidel rolls along the path, round the New Year it snows, on Purim the monsters
   wear costumes, and on Israel's Independence Day the child gets a flag and the station has a festive train of the future.
   The days are written down for twenty years ahead. They are the days of Israel: Purim is 14 and 15 Adar (Jerusalem has the 15th), and Independence Day
   is moved by law when 5 Iyar falls on Friday, Saturday or Monday. tests/holidays.js counts every one of them again from the Hebrew calendar.
   A Hebrew day begins in the evening before. Independence Day begins at eight: until then it is still Memorial Day, a day of mourning.
   Holidays.is('purim') — is it now; the word holiday=purim in the address (or window.TROPINKA_HOLIDAY) shows a holiday on any day, holiday=none shows none. */
var Holidays = (function () {
  'use strict';
  /* year: [Purim, Independence Day, the first day of Hanukkah], month-day */
  var DAYS = {
    2026: ['03-03', '04-22', '12-05'], 2027: ['03-23', '05-12', '12-25'], 2028: ['03-12', '05-02', '12-13'], 2029: ['03-01', '04-19', '12-02'],
    2030: ['03-19', '05-08', '12-21'], 2031: ['03-09', '04-29', '12-10'], 2032: ['02-26', '04-15', '11-28'], 2033: ['03-15', '05-04', '12-17'],
    2034: ['03-05', '04-25', '12-07'], 2035: ['03-25', '05-15', '12-26'], 2036: ['03-13', '05-01', '12-14'], 2037: ['03-01', '04-21', '12-03'],
    2038: ['03-21', '05-11', '12-22'], 2039: ['03-10', '04-28', '12-12'], 2040: ['02-28', '04-18', '11-30'], 2041: ['03-17', '05-07', '12-18'],
    2042: ['03-06', '04-24', '12-08'], 2043: ['03-26', '05-14', '12-27'], 2044: ['03-13', '05-03', '12-15'], 2045: ['03-03', '04-20', '12-04'], 2046: ['03-22', '05-10', '12-24']
  };
  /* name: [which of the days, how many days it lasts, the hour it begins on the evening before] */
  var RULE = { purim: [0, 2, 16], independence: [1, 1, 20], hanukkah: [2, 8, 16] };
  var NAMES = ['hanukkah', 'newyear', 'purim', 'independence'];
  /* the holidays at a moment of this device's clock; Hanukkah and the New Year may come together */
  function at(d) {
    var y = d.getFullYear(), out = [], m = d.getMonth(), q = d.getDate();
    if ((m === 11 && q >= 28) || (m === 0 && q <= 3)) out.push('newyear');
    Object.keys(RULE).forEach(function (n) {
      var r = RULE[n];
      [y - 1, y].forEach(function (k) { /* Hanukkah of the last year may still go on in January */
        if (!DAYS[k]) return;
        var p = DAYS[k][r[0]].split('-'), a = new Date(k, p[0] - 1, p[1] - 1, r[2]), b = new Date(k, p[0] - 1, +p[1] + r[1]);
        if (d >= a && d < b) out.push(n);
      });
    });
    return out;
  }
  var ADDR = null; try { ADDR = (/[?&#]holiday=(\w+)/.exec(location.href) || [])[1]; } catch (e) {}
  var now = [], when = 0, last;
  function list() {
    var want = window.TROPINKA_HOLIDAY || ADDR, t = Date.now();
    if (want !== last || Math.abs(t - when) > 5000) { last = want; when = t; now = want ? (NAMES.indexOf(want) >= 0 ? [want] : []) : at(new Date()); }
    return now;
  }
  function is(n) { return list().indexOf(n) >= 0; }

  /* ---------- pictures: art/holidays.json, fetched only when a holiday needs them ---------- */
  var ART = null, asking = false, pics = {};
  function art() {
    if (ART || !Pack.has('art-holidays')) return ART;
    if (Pack.ready('art-holidays')) ART = Pack.json('art-holidays');
    else if (!asking) { asking = true; Pack.need('art-holidays').then(function () { asking = false; art(); }, function () { asking = false; }); }
    return ART;
  }
  function pic(n) {
    var a = art(), im = pics[n];
    if (!a || !a[n]) return null;
    if (!im) { im = pics[n] = new Image(); im.src = a[n].src; }
    return im.complete && im.naturalWidth ? im : null;
  }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------- Hanukkah: a dreidel with nun, gimel, he and pe comes spinning from the right and rolls away to the left ---------- */
  var path = null, since = 0, ROLL = 11, REST = 9; /* seconds on the way and seconds until the next one */
  /* a picture of the unit square laid on the corner p and the sides u, v */
  function lay(c, im, p, u, v) {
    c.save(); c.transform(u[0], u[1], v[0], v[1], p[0], p[1]); c.drawImage(im, 0, 0, 1.01, 1.01); c.restore();
  }
  /* stands with its point on 0,0; s: the width of a side; a: the turn */
  function dreidel(c, s, a, lean) {
    var side = [0, 1, 2, 3].map(function (i) { return pic('sev-' + i); }), tip = pic('sev-tip'), stem = pic('sev-stem');
    if (!tip || !stem || side.some(function (q) { return !q; })) return false;
    var r = s * 0.707, squash = 0.22, h = s, drop = s * 0.72, top = -h - drop, i, t, p, q, sh;
    function corner(t) { return [Math.sin(t) * r, top + Math.cos(t) * r * squash]; }
    c.save(); c.rotate(lean);
    for (i = 0; i < 4; i++) {
      t = a + i * Math.PI / 2;
      if (Math.cos(t) <= 0.02) continue;
      p = corner(t - Math.PI / 4); q = corner(t + Math.PI / 4);
      sh = (0.34 * (1 - Math.cos(t)) + (Math.sin(t) > 0 ? 0.1 * Math.sin(t) : 0)).toFixed(3);
      /* the point: a triangle from the lower edge of the side to 0,0 */
      c.save(); c.beginPath(); c.moveTo(p[0], p[1] + h); c.lineTo(q[0], q[1] + h); c.lineTo(0, 0); c.closePath(); c.clip();
      lay(c, tip, [p[0], p[1] + h], [q[0] - p[0], q[1] - p[1]], [-(p[0] + q[0]) / 2, -(p[1] + q[1]) / 2 - h]);
      c.fillStyle = 'rgba(40,20,10,' + sh + ')'; c.fill(); c.strokeStyle = '#4a2f1c'; c.lineWidth = s * 0.06; c.lineJoin = 'round'; c.stroke(); c.restore();
      lay(c, side[i], p, [q[0] - p[0], q[1] - p[1]], [0, h]);
      c.fillStyle = 'rgba(40,20,10,' + sh + ')';
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + h); c.lineTo(p[0], p[1] + h); c.closePath(); c.fill();
    }
    c.beginPath(); for (i = 0; i < 4; i++) { p = corner(a + Math.PI / 4 + i * Math.PI / 2); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } c.closePath();
    c.fillStyle = '#f0c65a'; c.strokeStyle = '#4a2f1c'; c.lineWidth = s * 0.02; c.lineJoin = 'round'; c.fill(); c.stroke();
    c.drawImage(stem, -s * 0.11, top - s * 0.47, s * 0.22, s * 0.52);
    c.restore();
    return true;
  }
  /* v: { W, H, time, still (less motion), rtl (the picture is turned over), path (another number on every path), y(x): the trail under the point x of the screen } */
  function roll(c, v) {
    if (v.path !== path) { path = v.path; since = v.time - ROLL - REST + 2.5; } /* the first one comes soon after the path begins */
    var ph = (v.time - since) % (ROLL + REST), s = v.H * 0.115, x, y, a, lean, way;
    if (v.still) { x = v.W * 0.82; a = 0.45; lean = 0.18; way = 1; }
    else {
      if (ph > ROLL) return;
      way = ph / ROLL;
      /* it slows down a little in the middle to be looked at */
      x = v.W * 1.08 - (way + 0.075 * Math.sin(way * 2 * Math.PI)) * v.W * 1.16;
      a = v.time * (5.2 + 2.6 * Math.abs(way - 0.5)); lean = 0.1 * Math.sin(v.time * 5.1) - 0.07;
    }
    y = v.y(x) + v.H * 0.09;
    var hop = v.still ? 0 : Math.abs(Math.sin(v.time * 3.3)) * v.H * 0.008;
    c.fillStyle = 'rgba(20,24,20,.28)'; c.beginPath(); c.ellipse(x, y + 1, s * 0.62, s * 0.13, 0, 0, 6.2832); c.fill();
    c.save(); c.translate(x, y - hop); if (v.rtl) c.scale(-1, 1); /* in Hebrew the page turns the whole picture over: the letters must not turn with it */
    dreidel(c, s, a % (2 * Math.PI), lean);
    if (!v.still) {
      c.strokeStyle = 'rgba(255,246,214,.75)'; c.lineWidth = s * 0.05; c.lineCap = 'round';
      [[1.02, -1.15], [1.1, -0.85]].forEach(function (q, i) { c.beginPath(); c.ellipse(0, q[1] * s, s * q[0], s * 0.24, 0, 0.15 + i * 0.1, 0.75); c.stroke(); c.beginPath(); c.ellipse(0, q[1] * s, s * q[0], s * 0.24, 0, 2.4, 3 - i * 0.1); c.stroke(); });
    }
    c.restore();
  }

  /* ---------- the New Year: the ground is white, snow lies on every tree and bush and falls over the whole picture ---------- */
  function white(v, a) { return 'rgba(' + [250, 253, 255].map(function (n, i) { return Math.round(n + ([92, 104, 156][i] - n) * Math.min(1, v.k)); }) + ',' + a + ')'; }
  /* the far meadow: haze at the horizon, then snow down to the lower edge */
  function field(c, v) {
    if (!is('newyear') || v.cave) return;
    var g = c.createLinearGradient(0, v.H * 0.5, 0, v.H * 0.68);
    g.addColorStop(0, white(v, 0)); g.addColorStop(0.45, white(v, 0.6)); g.addColorStop(1, white(v, 0.84));
    c.fillStyle = g; c.fillRect(0, v.H * 0.5, v.W, v.H * 0.5);
  }
  /* on a climb the near ground lies along the trail; then soft blue hollows, so that the snow is not a flat sheet */
  function ground(c, v) {
    var i, x, y, w, H = v.H;
    if (v.slope) {
      c.fillStyle = white(v, 0.74); c.beginPath(); c.moveTo(0, H);
      for (i = 0; i <= 40; i++) { x = i / 40 * v.W; c.lineTo(x, v.y(x) - H * (0.076 + 0.005 * Math.sin((x + v.cam) / H * 9))); }
      c.lineTo(v.W, H); c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(' + (v.k > 0.5 ? '40,50,104' : '120,158,206') + ',.17)';
    for (i = 0; i < 40; i++) {
      x = (i + rnd(i)) / 40 * v.world - v.cam; if (x < -90 || x > v.W + 90) continue;
      w = H * (0.07 + 0.1 * rnd(i + 50)); y = v.y(x) + H * (0.085 + 0.13 * rnd(i + 90));
      c.beginPath(); c.ellipse(x, y, w, w * 0.14, 0, 0, 6.2832); c.fill();
    }
  }
  /* snow blown over both edges of the trail */
  function edges(c, v) {
    var i, x, w, H = v.H; c.fillStyle = white(v, 0.86);
    for (i = 0; i < 90; i++) {
      x = (i + rnd(i + 7)) / 90 * v.world - v.cam; if (x < -60 || x > v.W + 60) continue;
      w = H * (0.03 + 0.05 * rnd(i + 50));
      c.beginPath(); c.ellipse(x, v.y(x) + (i % 2 ? 1 : -1) * H * (0.044 + 0.008 * rnd(i + 90)), w, w * 0.19, 0, 0, 6.2832); c.fill();
    }
  }
  /* a painted thing with snow on everything that looks up; d: how thick, in pixels of the picture. One copy is kept for every picture */
  var BARE = /^(c_|sky|m_sky|m_tex|m_l2|l2$|cloud|mist|snow|butterfly|bird|eagle|ibex|marmot|wolf|yeti|chest|tuft|grass|flower|aflower)/, caps = window.WeakMap ? new WeakMap() : null;
  function cap(name, im, d) {
    if (!caps || !is('newyear') || BARE.test(name)) return im;
    var o = caps.get(im), t, g, n;
    if (o) return o;
    o = document.createElement('canvas'); t = document.createElement('canvas'); o.width = t.width = im.width; o.height = t.height = im.height;
    g = t.getContext('2d'); n = o.getContext('2d'); d = Math.max(1.5, Math.min(d, im.height * 0.09)); n.drawImage(im, 0, 0);
    [[1, 0.95], [1.7, 0.45]].forEach(function (q) {
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, t.width, t.height); g.drawImage(im, 0, 0);
      g.globalCompositeOperation = 'destination-out'; g.drawImage(im, 0, d * q[0]); if (/l4t$/.test(name)) g.fillRect(0, 0, t.width, d * q[0] + 2); /* branches that hang from above the picture */
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f7fbff'; g.fillRect(0, 0, t.width, t.height);
      n.globalAlpha = q[1]; n.drawImage(t, 0, 0);
    });
    caps.set(im, o);
    return o;
  }
  function star6(c, x, y, r, a) {
    c.beginPath();
    for (var i = 0; i < 6; i++) {
      var t = a + i * Math.PI / 3, dx = Math.cos(t), dy = Math.sin(t);
      c.moveTo(x, y); c.lineTo(x + dx * r, y + dy * r);
      [-0.6, 0.6].forEach(function (b) { c.moveTo(x + dx * r * 0.6, y + dy * r * 0.6); c.lineTo(x + dx * r * 0.6 + Math.cos(t + b) * r * 0.34, y + dy * r * 0.6 + Math.sin(t + b) * r * 0.34); });
    }
    c.stroke();
  }
  function snow(c, v) {
    var n = Math.round(Math.min(190, 70 + v.W * v.H / 5000)), t = v.still ? 3 : v.time, i, d, x, y, r;
    c.lineCap = 'round';
    /* a bank of snow along the lower edge */
    c.fillStyle = white(v, 0.95);
    c.beginPath(); c.moveTo(0, v.H);
    for (i = 0; i <= 40; i++) { x = i / 40 * v.W; d = (x + v.cam * 1.2) / v.H; c.lineTo(x, v.H * (0.968 + 0.012 * Math.sin(d * 3.1) + 0.007 * Math.sin(d * 7.7 + 1))); }
    c.lineTo(v.W, v.H); c.closePath(); c.fill();
    for (i = 0; i < n; i++) {
      d = 0.45 + 0.55 * rnd(i + 200); r = v.H * (0.0045 + 0.006 * rnd(i + 300)) * (0.6 + d);
      x = ((rnd(i) + t * (0.006 + 0.01 * rnd(i + 400)) - v.cam / v.W * 0.5 * d) % 1 + 1) % 1 * v.W * 1.06 - v.W * 0.03 + Math.sin(t * 0.9 + i) * v.H * 0.018;
      y = (rnd(i + 100) + t * (0.045 + 0.06 * d)) % 1 * v.H * 1.06 - v.H * 0.03;
      if (i % 7 === 0) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(1, r * 0.34); star6(c, x, y, r * 2.3, t * 0.4 + i); }
      else { c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.4 * d).toFixed(2) + ')'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
    }
  }

  /* ---------- Purim: a hat on every monster and a carnival mask round its eyes. Every monster keeps its own costume ----------
     fit (from tools/holiday_fit.py): [x, y, width of the head, tilt, eyes [x, y, rx, ry], other heads] in pixels of the picture */
  var HATS = ['clown', 'crown', 'pirate', 'wizard', 'jester', 'cowboy', 'sombrero', 'chef'], MASKS = ['#d6336c', '#3f6fd8', '#2f9e6b', '#8a4fd0', '#e8862e'], suits = {}, order = [];
  /* how wide each hat is against the head: a brim is wider, a cone narrower */
  var WIDE = { clown: 0.9, crown: 0.95, pirate: 1, wizard: 1.05, jester: 1, cowboy: 0.92, sombrero: 0.95, chef: 1.05 };
  function suit(key) {
    if (key.charAt(0) === 'b') return { b_forest: ['clown'], b_cave: ['jester'], b_mountain: ['cowboy', 'crown', 'pirate'] }[key].map(function (h) { return 'hat-' + h; });
    var i = +key.slice(1);
    return ['hat-' + HATS[(i * 3 + Math.floor(i / 10)) % HATS.length]];
  }
  function mask(c, eyes, col) {
    var x0 = eyes[0][0] - eyes[0][2], e1 = eyes[eyes.length - 1], x1 = e1[0] + e1[2], r = eyes.reduce(function (m, e) { return Math.max(m, e[3]); }, 0);
    c.save();
    /* outside the eyes only */
    c.beginPath(); c.rect(-400, -400, 1600, 1600);
    eyes.forEach(function (e) { c.moveTo(e[0] + e[2] + 3, e[1]); c.ellipse(e[0], e[1], e[2] + 3, e[3] + 3, 0, 0, 6.2832, true); });
    c.clip('evenodd');
    function shape(grow) {
      c.beginPath();
      eyes.forEach(function (e) { c.moveTo(e[0] + e[2] + r * 0.42 + grow, e[1]); c.ellipse(e[0], e[1], e[2] + r * 0.42 + grow, e[3] + r * 0.4 + grow, 0, 0, 6.2832); });
      /* two pointed corners, like the wings of a carnival mask */
      [[x0, eyes[0][1], -1], [x1, e1[1], 1]].forEach(function (q) {
        c.moveTo(q[0] - q[2] * r * 0.6, q[1] - r * 1.1 - grow); c.quadraticCurveTo(q[0] + q[2] * r * 0.5, q[1] - r * 1.1 - grow, q[0] + q[2] * (r * 1.05 + grow), q[1] - r * 1.5 - grow);
        c.quadraticCurveTo(q[0] + q[2] * (r * 0.9 + grow), q[1] - r * 0.2, q[0] + q[2] * r * 0.2, q[1] + r * 0.5); c.closePath();
      });
    }
    c.fillStyle = '#4a2f1c'; shape(2.5); c.fill('nonzero'); c.fillStyle = col; shape(0); c.fill('nonzero');
    c.fillStyle = '#ffe27a';
    [[x0 - r * 0.62, eyes[0][1] - r * 1.02], [x1 + r * 0.62, e1[1] - r * 1.02]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], r * 0.14, 0, 6.2832); c.fill(); });
    c.restore();
  }
  /* the picture im of a monster (key m07, pose s, b or c) in its costume: { c: canvas, x, y: how far the picture stands from its corner }, null while something is missing */
  function dress(key, pose, im) {
    var a = art(), f = a && a.fit && a.fit[key + pose], have = suits[key + pose];
    if (have) return have;
    if (!f) return null;
    var names = suit(key), hats = names.map(pic);
    if (hats.some(function (h) { return !h; })) return null;
    var up = 250, by = 60, c = document.createElement('canvas'), g;
    c.width = im.naturalWidth + 2 * by; c.height = im.naturalHeight + up;
    g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.translate(by, up); g.drawImage(im, 0, 0);
    if (f[4].length) mask(g, f[4], MASKS[+key.slice(1) % MASKS.length]);
    [f].concat(f[5] || []).forEach(function (q, i) {
      var n = names[i % names.length], b = a[n].box, k = q[2] / 100 * WIDE[n.slice(4)];
      g.save(); g.translate(q[0], q[1] + 8 * k); g.rotate((q[3] + (f[5] || key.charAt(0) === 'b' ? 0 : [-5, 4, -3][+key.slice(1) % 3])) * Math.PI / 180); g.scale(k, k);
      g.drawImage(hats[i % hats.length], b[0], b[1], b[2], b[3]); g.restore();
    });
    have = suits[key + pose] = { c: c, x: by, y: up }; order.push(key + pose);
    if (order.length > 24) delete suits[order.shift()];
    return have;
  }

  /* ---------- Independence Day: the parts of the festive train, their names begin with i- ---------- */
  function train() { var a = art(), o = {}; if (a) Object.keys(a).forEach(function (n) { if (n.slice(0, 2) === 'i-') o[n] = a[n]; }); return o; }

  /* the scene of the path calls these from the back to the front: field, under (the near ground), trail, over (in front of everything) */
  function under(c, v) { if (is('newyear') && !v.cave) ground(c, v); }
  function trail(c, v) { if (is('newyear') && !v.cave) edges(c, v); }
  function over(c, v) { if (is('hanukkah')) roll(c, v); if (is('newyear') && !v.cave) snow(c, v); }
  return { is: is, list: list, at: at, DAYS: DAYS, NAMES: NAMES, field: field, under: under, trail: trail, cap: cap, over: over, dress: dress, train: train, art: art, pack: function (n) { return is(n) && 'art-holidays'; } };
})();
