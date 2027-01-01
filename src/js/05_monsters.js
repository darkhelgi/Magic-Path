
/* Fifty monsters, each a mix of a body shape, a colour, eyes, something on the head, a mouth and a pattern.
   Ten shapes times five colours; within a shape every one differs in colour, eyes and head. */
var Monsters = (function () {
  var COLORS = [['#e2574a', '#a83a2f'], ['#f08a3c', '#bf5a1f'], ['#f6c945', '#c4961a'], ['#5fc46f', '#3a8e4c'],
    ['#3cc8b4', '#21917f'], ['#7cc6f2', '#4690c2'], ['#4f72d6', '#2f4a99'], ['#9361d6', '#6a3fa3'], ['#f28bb8', '#c45f8c'], ['#a3aab2', '#6b737c']];
  var CNAME = { ru: ['Красный', 'Оранжевый', 'Жёлтый', 'Зелёный', 'Бирюзовый', 'Голубой', 'Синий', 'Фиолетовый', 'Розовый', 'Серый'],
    he: ['אָדֹם', 'כָּתֹם', 'צָהֹב', 'יָרֹק', 'טוּרְקִיז', 'תְּכַלְכַּל', 'כָּחֹל', 'סָגֹל', 'וָרֹד', 'אָפֹר'] };
  var SNAME = { ru: ['лохматик', 'слизень', 'призрачок', 'колючик', 'грозовик', 'кубик', 'яйцевик', 'звездун', 'червячок', 'грибник'],
    he: ['שְׂעִירוֹן', 'דְּבִיקוֹן', 'רוּחוֹן', 'קוֹצוֹן', 'עֲנָנִי', 'קֻבִּיּוֹן', 'בֵּיצוֹן', 'כּוֹכָבוֹן', 'תּוֹלַעוֹן', 'פִּטְרִיּוֹן'] };
  var HOME = ['forest', 'cave', 'cave', 'mountain', 'mountain', 'mountain', 'cave', 'mountain', 'forest', 'forest'];
  var COUNT = 50;
  function def(i) {
    var s = i % 10, k = Math.floor(i / 10) % 5, ci = (3 * s + k) % 10;
    return { i: i, shape: s, ci: ci, col: COLORS[ci][0], dark: COLORS[ci][1], eyes: [1, 2, 3, 2, 1][k],
      acc: ['horns', 'ears', 'antenna', 'none', 'sprout'][(s + k) % 5], mouth: ['fangs', 'tooth', 'tongue', 'grin'][(s * 2 + k) % 4],
      pat: ['spots', 'stripes', 'none', 'belly'][(s + 2 * k) % 4], home: HOME[s] };
  }
  function name(i, lang) {
    var d = def(i);
    return lang === 'he' ? SNAME.he[d.shape] + ' ' + CNAME.he[d.ci] : CNAME.ru[d.ci] + ' ' + SNAME.ru[d.shape];
  }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 6.2832); c.fill(); }
  /* the face sits at fx, fy with size fr; everything else is the body */
  var FACE = [[0, -17, 12], [0, -12, 10], [0, -21, 10], [0, -14, 10], [1, -24, 9], [0, -16, 11], [0, -18, 9.5], [0, -17, 8], [-10, -14, 8], [0, -19, 9.5]];
  function draw(c, i, st, time, age, o) {
    o = o || {};
    var d = def(i), sil = !!o.silhouette, s = d.shape, t = time || 0, scared = st === 'scared' || st === 'hit';
    var col = sil ? '#0b1a16' : d.col, dark = sil ? '#0b1a16' : d.dark, F = FACE[s], fx = F[0], fy = F[1], fr = F[2];
    if (s === 4) fy = -24;
    c.save();
    if (s === 2 && !sil) c.globalAlpha = 0.92;
    /* arms, behind the body */
    if ([0, 3, 5, 6, 7, 9].indexOf(s) >= 0) {
      var boo = st === 'stay' && (t % 2.6) < 0.7, up = scared || boo, span = s === 9 ? 7 : 11, ay = s === 9 ? -9 : -11;
      c.strokeStyle = dark; c.lineWidth = 2.6; c.lineCap = 'round';
      [-1, 1].forEach(function (k) {
        c.beginPath(); c.moveTo(k * span * 0.8, ay);
        c.quadraticCurveTo(k * span * 1.35, ay - (up ? 4 : -2), k * span * 1.4, ay - (up ? 11 + Math.sin(t * 14) * 2 : -5));
        c.stroke();
      });
    }
    c.fillStyle = col;
    if (s === 0) {
      c.beginPath();
      for (var a = 0; a <= 22; a++) {
        var an = a / 22 * 6.2832, r = a % 2 ? 13.5 : 15.5 + Math.sin(t * 6 + a) * 0.6;
        c[a ? 'lineTo' : 'moveTo'](Math.cos(an) * r, -16 + Math.sin(an) * r);
      }
      c.closePath(); c.fill();
    } else if (s === 1) {
      c.beginPath(); c.moveTo(-15, 0);
      c.quadraticCurveTo(-16, -22, 0, -22); c.quadraticCurveTo(16, -22, 15, 0);
      c.quadraticCurveTo(10, 2.5, 7, 0); c.quadraticCurveTo(3, 3, 0, 0); c.quadraticCurveTo(-5, 3, -8, 0); c.quadraticCurveTo(-12, 2, -15, 0);
      c.fill();
    } else if (s === 2) {
      c.beginPath(); c.moveTo(-12, -4);
      c.quadraticCurveTo(-13, -33, 0, -33); c.quadraticCurveTo(13, -33, 12, -4);
      for (var w = 0; w < 4; w++) c.quadraticCurveTo(12 - w * 6 - 3, -4 + (w % 2 ? -4 : 4) + Math.sin(t * 6 + w) * 1.5, 12 - (w + 1) * 6, -4);
      c.closePath(); c.fill();
    } else if (s === 3) {
      c.fillStyle = dark;
      for (var j = 0; j < 7; j++) {
        var aa = Math.PI + 0.25 + j * (Math.PI - 0.5) / 6;
        c.beginPath(); c.moveTo(Math.cos(aa - 0.22) * 12, -14 + Math.sin(aa - 0.22) * 12);
        c.lineTo(Math.cos(aa) * 19, -14 + Math.sin(aa) * 19); c.lineTo(Math.cos(aa + 0.22) * 12, -14 + Math.sin(aa + 0.22) * 12); c.closePath(); c.fill();
      }
      c.fillStyle = col; ell(c, 0, -14, 13, 13);
    } else if (s === 4) {
      [[-8, -24, 8], [2, -28, 10], [10, -22, 7], [0, -19, 11]].forEach(function (b) { ell(c, b[0], b[1], b[2], b[2] * 0.85); });
      if (!scared && !sil && (t % 1.8) < 0.25) {
        c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(2, -12); c.lineTo(-3, -3); c.lineTo(1, -4); c.lineTo(-2, 4); c.lineTo(5, -7); c.lineTo(1, -6); c.closePath(); c.fill();
      }
    } else if (s === 5) {
      var sq = 1 + Math.sin(t * 5) * 0.04;
      c.beginPath(); if (c.roundRect) c.roundRect(-13 * sq, -28 / sq, 26 * sq, 28 / sq, 6); else c.rect(-13, -28, 26, 28); c.fill();
    } else if (s === 6) {
      ell(c, 0, -16, 11, 15.5);
    } else if (s === 7) {
      c.beginPath();
      for (var p = 0; p < 10; p++) {
        var pa = -Math.PI / 2 + p * Math.PI / 5, pr = p % 2 ? 8.5 : 17;
        c[p ? 'lineTo' : 'moveTo'](Math.cos(pa) * pr, -15 + Math.sin(pa) * pr);
      }
      c.closePath(); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = col; c.fill(); c.stroke();
    } else if (s === 8) {
      [[15, -6, 5], [8, -8, 6], [-1, -10, 7]].forEach(function (g, k) { ell(c, g[0], g[1] + Math.sin(t * 6 + k) * 1.2, g[2], g[2]); });
      ell(c, -10, -14, 9, 9);
    } else {
      c.fillStyle = sil ? col : '#f2efe1'; c.beginPath(); if (c.roundRect) c.roundRect(-6, -14, 12, 14, 3); else c.rect(-6, -14, 12, 14); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(0, -15, 16, 12, 0, Math.PI, 0); c.closePath(); c.fill();
    }
    /* a pattern on the body */
    if (!sil && !(s === 8 && d.pat !== 'belly')) {
      c.fillStyle = dark; c.globalAlpha *= 0.55;
      if (d.pat === 'spots' || s === 9) {
        var sp = s === 9 ? [[-8, -19, 2.4], [3, -23, 2], [9, -17, 1.8]] : [[-7, fy + 8, 2.2], [6, fy + 10, 1.8], [8, fy - 2, 1.5]];
        if (s === 9) c.fillStyle = '#ffffff', c.globalAlpha = 0.8;
        sp.forEach(function (q) { ell(c, q[0], q[1], q[2], q[2]); });
      } else if (d.pat === 'stripes') {
        c.lineWidth = 1.6; c.strokeStyle = dark;
        [-5, 0, 5].forEach(function (x) { c.beginPath(); c.moveTo(x - 2, fy + fr * 0.6); c.lineTo(x + 1, fy + fr * 1.05); c.stroke(); });
      } else if (d.pat === 'belly') {
        c.fillStyle = '#ffffff'; c.globalAlpha = s === 2 ? 0.25 : 0.3; ell(c, fx, fy + fr * 0.85, fr * 0.6, fr * 0.45);
      }
      c.globalAlpha = s === 2 ? 0.92 : 1;
    }
    /* something on the head */
    var top = fy - fr - (s === 0 ? 3 : s === 4 ? 6 : s === 9 ? 2 : 0);
    if (s === 9) top = -26;
    if (d.acc === 'horns') {
      c.fillStyle = sil ? col : '#efe3c2';
      [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(fx + k * 7, top + 3); c.lineTo(fx + k * 10, top - 6); c.lineTo(fx + k * 3, top + 2); c.closePath(); c.fill(); });
    } else if (d.acc === 'ears') {
      [-1, 1].forEach(function (k) {
        c.fillStyle = col; c.beginPath(); c.moveTo(fx + k * 3, top + 2); c.lineTo(fx + k * 9, top - 6); c.lineTo(fx + k * 10, top + 3); c.closePath(); c.fill();
        if (!sil) { c.fillStyle = '#ffb3c7'; c.beginPath(); c.moveTo(fx + k * 5, top + 2); c.lineTo(fx + k * 8.6, top - 3); c.lineTo(fx + k * 9, top + 2); c.closePath(); c.fill(); }
      });
    } else if (d.acc === 'antenna') {
      c.strokeStyle = dark; c.lineWidth = 1.4;
      [-1, 1].forEach(function (k) {
        c.beginPath(); c.moveTo(fx + k * 3, top + 2); c.quadraticCurveTo(fx + k * 5, top - 5, fx + k * 7, top - 8); c.stroke();
        c.fillStyle = sil ? col : '#ffd34d'; ell(c, fx + k * 7, top - 8, 1.8, 1.8);
      });
    } else if (d.acc === 'sprout') {
      c.strokeStyle = sil ? col : '#3f9a55'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(fx, top + 2); c.lineTo(fx, top - 4); c.stroke();
      c.fillStyle = sil ? col : '#5fc46f';
      c.beginPath(); c.ellipse(fx - 3, top - 5, 3.2, 1.6, -0.5, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(fx + 3, top - 6, 3.2, 1.6, 0.5, 0, 6.2832); c.fill();
    }
    if (o.crown) {
      c.fillStyle = sil ? col : '#ffd34d';
      c.beginPath(); c.moveTo(fx - 7, top - 1); c.lineTo(fx - 7, top - 8); c.lineTo(fx - 3.5, top - 4); c.lineTo(fx, top - 10);
      c.lineTo(fx + 3.5, top - 4); c.lineTo(fx + 7, top - 8); c.lineTo(fx + 7, top - 1); c.closePath(); c.fill();
    }
    /* feet */
    if ([0, 3, 5, 6, 7].indexOf(s) >= 0) { c.fillStyle = dark; ell(c, -6, -0.5, 3.6, 1.8); ell(c, 6, -0.5, 3.6, 1.8); }
    c.restore();
    if (sil) return;
    /* eyes: they look left, at the hero; in fright they go wide */
    var ex = d.eyes === 1 ? [[fx, fy - fr * 0.2, fr * 0.46]] : d.eyes === 2 ? [[fx - fr * 0.42, fy - fr * 0.2, fr * 0.33], [fx + fr * 0.42, fy - fr * 0.2, fr * 0.33]]
      : [[fx - fr * 0.48, fy - fr * 0.1, fr * 0.28], [fx + fr * 0.48, fy - fr * 0.1, fr * 0.28], [fx, fy - fr * 0.62, fr * 0.26]];
    if (s === 1) ex = ex.map(function (e) { return [e[0] * 1.3, e[1] - 12, e[2] * 1.05]; });
    if (s === 1) {
      c.strokeStyle = d.dark; c.lineWidth = 1.8;
      ex.forEach(function (e) { c.beginPath(); c.moveTo(e[0] * 0.6, -18); c.lineTo(e[0], e[1] + e[2]); c.stroke(); });
    }
    ex.forEach(function (e) {
      var r = e[2] * (scared ? 1.2 : 1);
      c.fillStyle = '#fff'; ell(c, e[0], e[1], r, r * (scared ? 1.12 : 1));
      c.fillStyle = '#1b1b25';
      var pr = scared ? r * 0.3 : r * 0.55, sh = scared ? Math.sin(t * 40 + e[0]) * r * 0.22 : -r * 0.3;
      ell(c, e[0] + sh, e[1] + (scared ? 0 : r * 0.1), pr, pr);
      if (!scared) {
        c.strokeStyle = '#1b1b25'; c.lineWidth = Math.max(0.8, r * 0.3); c.lineCap = 'round';
        c.beginPath(); c.moveTo(e[0] - r * 1.05, e[1] - r * 1.25); c.lineTo(e[0] + r * 0.9, e[1] - r * 0.85); c.stroke();
      }
    });
    /* mouth */
    var mx = fx, my = fy + fr * 0.45, mw = fr * 0.5;
    c.fillStyle = '#3a1020';
    if (scared) { ell(c, mx, my + mw * 0.2, mw * 0.32, mw * 0.42); return; }
    if (d.mouth === 'grin') {
      c.strokeStyle = '#3a1020'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(mx - mw, my); c.quadraticCurveTo(mx, my + mw * 0.9, mx + mw, my); c.stroke();
      return;
    }
    c.beginPath(); c.moveTo(mx - mw, my); c.quadraticCurveTo(mx, my + mw * 1.1, mx + mw, my); c.closePath(); c.fill();
    c.fillStyle = '#fff';
    if (d.mouth === 'fangs') {
      for (var q = 0; q < 4; q++) {
        var tx = mx - mw * 0.75 + q * mw * 0.5;
        c.beginPath(); c.moveTo(tx - mw * 0.14, my + 0.2); c.lineTo(tx + mw * 0.14, my + 0.2); c.lineTo(tx, my + mw * 0.32); c.closePath(); c.fill();
      }
    } else if (d.mouth === 'tooth') {
      c.fillRect(mx - mw * 0.18, my, mw * 0.36, mw * 0.32);
    } else {
      c.fillStyle = '#ff8fa8'; ell(c, mx + mw * 0.15, my + mw * 0.55, mw * 0.32, mw * 0.24);
    }
  }
  function forScene(kind) {
    var out = [];
    for (var i = 0; i < COUNT; i++) if (def(i).home === kind) out.push(i);
    return out;
  }
  return { COUNT: COUNT, def: def, name: name, draw: draw, forScene: forScene };
})();

/* Painted monsters: three poses each (stay, boo, scared), one picture per pose, in a file beside the page.
   Until it arrives (or if it cannot be fetched) the vector monsters are drawn instead. */
var MonArt = (function () {
  var state = 'idle', D = null, M = null, imgs = {}, order = [], tints = {}, torder = [];
  function warm() {
    if (state !== 'idle' || !Pack.has('art-monsters')) return;
    state = 'loading';
    Pack.load('art-monsters')
      .then(function (j) { D = j.data; M = j.meta; state = 'ok'; })
      .catch(function () { state = 'fail'; });
  }
  function pic(name) {
    var im = imgs[name];
    if (!im) {
      if (!D || !D[name]) return null;
      im = imgs[name] = new Image(); im.src = D[name][0]; order.push(name);
      if (order.length > 70) delete imgs[order.shift()];   /* keep only what was drawn lately */
    }
    return im.complete && im.naturalWidth ? im : null;  /* not decoded yet: null */
  }
  /* key: 'm07' for a monster, 'b_forest' for a boss; pose: 's' stay, 'b' boo, 'c' scared
     o.k: darkness 0..1, o.sil: flat silhouette, o.flip: face right; drawn with the feet at 0,0 */
  function draw(c, key, pose, o) {
    o = o || {};
    if (state === 'fail' || (state === 'ok' && !M[key])) return false;
    if (state !== 'ok') { warm(); return 'wait'; }
    var im = pic(key + pose), mt = M[key];
    if (!im) return 'wait';   /* still decoding: draw nothing this frame */
    var suit = o.dress ? Holidays.dress(key, pose, im) : null;   /* Purim: the same picture in a hat and a mask, a little bigger than the plain one */
    var u = (key.charAt(0) === 'b' ? 62 / 470 : 54 / 330), src = suit ? suit.c : im, q = o.sil ? -1 : Math.round((o.k || 0) * 6);
    if (q !== 0) {
      var tk = key + pose + q + (suit ? 'p' : ''), t = tints[tk];
      if (!t) {
        t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight;
        if (suit) { t.width = suit.c.width; t.height = suit.c.height; }
        var g = t.getContext('2d'); g.drawImage(src, 0, 0);
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = q < 0 ? '#0b1a16' : 'rgba(12,18,44,' + (0.5 * q / 6).toFixed(3) + ')';
        g.fillRect(0, 0, t.width, t.height);
        tints[tk] = t; torder.push(tk);
        if (torder.length > 60) delete tints[torder.shift()];
      }
      src = t;
    }
    c.save();
    if (o.flip) c.scale(-1, 1);
    c.imageSmoothingQuality = 'high';
    if (suit) c.drawImage(src, -(mt[0] + suit.x) * u, -(mt[1] + suit.y) * u, suit.c.width * u, suit.c.height * u);
    else c.drawImage(src, -mt[0] * u, -mt[1] * u, mt[2] * u, mt[3] * u);
    c.restore();
    return true;
  }
  function key(i) { return 'm' + (i < 10 ? '0' : '') + i; }
  /* how far the standing picture reaches from the feet: left, right, up, down; null while the file is on its way */
  function reach(i) {
    var m = M && M[key(i)], u = 54 / 330;
    return m ? [m[0] * u, (m[2] - m[0]) * u, m[1] * u, (m[3] - m[1]) * u] : null;
  }
  setTimeout(warm, 0);
  return { draw: draw, warm: warm, key: key, reach: reach };
})();
