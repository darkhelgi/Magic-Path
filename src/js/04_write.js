
/* Writing letters and digits with a finger. The child's strokes are compared with the printed sign:
   how much of the sign the ink covers, and how much of the ink lies on the sign.
   Tracing compares in place; writing from a sample or from dictation first fits the ink into the
   sign's frame and must look more like the asked sign than like the other signs the child knows. */
var Write = (function () {
  var N = 64, INK = 7, cache = {};
  var FONT = "Rubik, 'Noto Sans Hebrew', 'Arial Hebrew', Arial, sans-serif";
  function glyphOn(c, ch, size, how) {
    c.font = '700 ' + Math.round(size * 0.74) + 'px ' + FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (how === 'stroke') c.strokeText(ch, size / 2, size * 0.53); else c.fillText(ch, size / 2, size * 0.53);
  }
  function blankMask(paint) {
    var cv = document.createElement('canvas'); cv.width = cv.height = N;
    var c = cv.getContext('2d'); paint(c);
    var d = c.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N), i;
    for (i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    return m;
  }
  function box(m) {
    var b = { x0: N, y0: N, x1: -1, y1: -1 }, x, y;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (m[y * N + x]) {
      if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
    }
    return b.x1 < 0 ? null : b;
  }
  function dilate(m, r) {
    var o = new Uint8Array(N * N), x, y, dx, dy, xx, yy;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      if (!m[y * N + x]) continue;
      for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r + 1) continue;
        xx = x + dx; yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < N && yy < N) o[yy * N + xx] = 1;
      }
    }
    return o;
  }
  function glyph(ch) {
    if (!cache[ch]) {
      var m = blankMask(function (c) { c.fillStyle = '#000'; glyphOn(c, ch, N); });
      cache[ch] = { m: m, box: box(m), near: dilate(m, 3) };
    }
    return cache[ch];
  }
  /* strokes are lists of [x, y] points from 0 to 1 across the writing pad */
  function inkOf(strokes) {
    return blankMask(function (c) {
      c.strokeStyle = '#000'; c.lineWidth = INK; c.lineCap = 'round'; c.lineJoin = 'round';
      strokes.forEach(function (s) {
        if (!s.length) return;
        c.beginPath(); c.moveTo(s[0][0] * N, s[0][1] * N);
        for (var i = 1; i < s.length; i++) c.lineTo(s[i][0] * N, s[i][1] * N);
        if (s.length === 1) c.lineTo(s[0][0] * N + 0.2, s[0][1] * N);
        c.stroke();
      });
    });
  }
  /* move and stretch the ink into the frame of a sign, without turning a dash into a slab */
  function fit(ink, kb, g) {
    var gb = g.box, kw = Math.max(kb.x1 - kb.x0 + 1, 6), kh = Math.max(kb.y1 - kb.y0 + 1, 6);
    var gw = gb.x1 - gb.x0 + 1, gh = gb.y1 - gb.y0 + 1;
    var base = Math.min(gw / kw, gh / kh), sx = Math.min(gw / kw, base * 1.8), sy = Math.min(gh / kh, base * 1.8);
    var kcx = (kb.x0 + kb.x1) / 2, kcy = (kb.y0 + kb.y1) / 2, gcx = (gb.x0 + gb.x1) / 2, gcy = (gb.y0 + gb.y1) / 2;
    var o = new Uint8Array(N * N), x, y, u, v;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      u = Math.round(kcx + (x - gcx) / sx); v = Math.round(kcy + (y - gcy) / sy);
      if (u >= 0 && v >= 0 && u < N && v < N && ink[v * N + u]) o[y * N + x] = 1;
    }
    return o;
  }
  function compare(g, k) {
    var gi = 0, both = 0, ki = 0, kin = 0, i;
    for (i = 0; i < N * N; i++) {
      if (g.m[i]) { gi++; if (k[i]) both++; }
      if (k[i]) { ki++; if (g.near[i]) kin++; }
    }
    var cover = gi ? both / gi : 0, prec = ki ? kin / ki : 0;
    return { cover: cover, prec: prec, much: gi ? ki / gi : 9, f: cover + prec ? 2 * cover * prec / (cover + prec) : 0 };
  }
  /* The middle line of a letter, found by thinning its printed shape, laid out as a row of dots. */
  var M = 96, dotCache = {};
  function bigMask(ch) {
    var cv = document.createElement('canvas'); cv.width = cv.height = M;
    var c = cv.getContext('2d'); c.fillStyle = '#000'; glyphOn(c, ch, M);
    var d = c.getImageData(0, 0, M, M).data, m = new Uint8Array(M * M), i;
    for (i = 0; i < M * M; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    return m;
  }
  function thin(src) {
    var m = new Uint8Array(src), x, y, k, changed = true, del = [];
    function at(xx, yy) { return xx < 0 || yy < 0 || xx >= M || yy >= M ? 0 : m[yy * M + xx]; }
    while (changed) {
      changed = false;
      for (var pass = 0; pass < 2; pass++) {
        del.length = 0;
        for (y = 1; y < M - 1; y++) for (x = 1; x < M - 1; x++) {
          if (!m[y * M + x]) continue;
          var n = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
          var b = 0, a = 0;
          for (k = 0; k < 8; k++) { b += n[k]; if (!n[k] && n[(k + 1) % 8]) a++; }
          if (b < 2 || b > 6 || a !== 1) continue;
          if (pass === 0 ? (n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) : (n[0] * n[2] * n[6] || n[0] * n[4] * n[6])) continue;
          del.push(y * M + x);
        }
        for (k = 0; k < del.length; k++) m[del[k]] = 0;
        if (del.length) changed = true;
      }
    }
    return m;
  }
  function trail(ch) {
    if (dotCache[ch]) return dotCache[ch];
    var body = bigMask(ch), sk = thin(body), pts = [], dots = [], x, y, i, j, ok, gap = 6.5;
    for (y = 0; y < M; y++) for (x = 0; x < M; x++) if (sk[y * M + x]) pts.push([x, y]);
    /* walk the thin line from its ends so that the dots come out evenly spaced */
    function nb(p) { var c = 0, dx, dy; for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) if ((dx || dy) && sk[(p[1] + dy) * M + p[0] + dx]) c++; return c; }
    pts.sort(function (a, b) { return nb(a) - nb(b); });
    for (i = 0; i < pts.length; i++) {
      ok = true;
      for (j = 0; j < dots.length; j++) {
        var ddx = pts[i][0] - dots[j][0], ddy = pts[i][1] - dots[j][1];
        if (ddx * ddx + ddy * ddy < gap * gap) { ok = false; break; }
      }
      if (ok) dots.push(pts[i]);
    }
    /* the outline the finger has to stay inside: the letter itself, a little widened */
    var edge = new Uint8Array(M * M), r = 2, dx, dy;
    for (y = 0; y < M; y++) for (x = 0; x < M; x++) if (body[y * M + x]) {
      for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
        var xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < M && yy < M) edge[yy * M + xx] = 1;
      }
    }
    dotCache[ch] = { dots: dots.map(function (d) { return [(d[0] + 0.5) / M, (d[1] + 0.5) / M]; }), edge: edge };
    return dotCache[ch];
  }
  /* does the line from a to b stay on the sign, widened by r of 96 parts of the pad? */
  var laneCache = {};
  function onSign(ch, a, b, r) {
    var key = ch + r, w = laneCache[key], x, y, dx, dy, j;
    if (!w) {
      var body = bigMask(ch); w = laneCache[key] = new Uint8Array(M * M);
      for (y = 0; y < M; y++) for (x = 0; x < M; x++) if (body[y * M + x]) for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r && x + dx >= 0 && y + dy >= 0 && x + dx < M && y + dy < M) w[(y + dy) * M + x + dx] = 1;
      }
    }
    var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.01));
    for (j = 0; j <= steps; j++) {
      x = Math.floor((a[0] + (b[0] - a[0]) * j / steps) * M); y = Math.floor((a[1] + (b[1] - a[1]) * j / steps) * M);
      if (x < 0 || y < 0 || x >= M || y >= M || !w[y * M + x]) return false;
    }
    return true;
  }
  function segDist(px, py, a, b) {
    var vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? ((px - a[0]) * vx + (py - a[1]) * vy) / l : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var x = a[0] + vx * t - px, y = a[1] + vy * t - py;
    return Math.sqrt(x * x + y * y);
  }
  /* which dots the finger has passed over, and how much of the ink stayed inside the letter */
  function traced(ch, strokes, near) {
    var tr = trail(ch), hit = tr.dots.map(function () { return false; }), R = near || 0.05, inside = 0, all = 0, i, j, k;
    strokes.forEach(function (s) {
      for (i = 0; i < s.length; i++) {
        var a = s[i], b = s[i + 1] || s[i];
        for (k = 0; k < tr.dots.length; k++) if (!hit[k] && segDist(tr.dots[k][0], tr.dots[k][1], a, b) <= R) hit[k] = true;
        var steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.008));
        for (j = 0; j < steps; j++) {
          var px = a[0] + (b[0] - a[0]) * j / steps, py = a[1] + (b[1] - a[1]) * j / steps;
          all++;
          if (tr.edge[Math.min(M - 1, Math.floor(py * M)) * M + Math.min(M - 1, Math.floor(px * M))]) inside++;
        }
      }
    });
    var got = hit.filter(Boolean).length;
    return { hit: hit, cover: tr.dots.length ? got / tr.dots.length : 0, prec: all ? inside / all : 0 };
  }
  /* mode: 'trace' over the shown sign, 'copy' from a sample, 'dictation' from the voice alone */
  function judge(ch, ink, mode, others) {
    var g = glyph(ch), kb = box(ink);
    if (!kb || !g.box) return { ok: false, f: 0, empty: !kb };
    if (mode === 'trace') {
      var r = compare(g, ink), top = 0;
      (others || []).forEach(function (o) {
        if (o !== ch && glyph(o).box) top = Math.max(top, compare(glyph(o), ink).f);
      });
      r.rivalF = top;
      r.ok = r.cover >= 0.6 && r.prec >= 0.72 && r.much <= 2 && r.f >= top - 0.03;
      return r;
    }
    /* the shape of the frame counts too: a tall thin stroke is not a wide letter */
    function shapeOf(gb) {
      var r = ((kb.x1 - kb.x0 + 1) / (kb.y1 - kb.y0 + 1)) / ((gb.x1 - gb.x0 + 1) / (gb.y1 - gb.y0 + 1));
      return 1 - Math.min(0.35, Math.abs(Math.log(r)) * 0.22);
    }
    function look(gl) {
      var r = compare(gl, fit(ink, kb, gl));
      r.f *= shapeOf(gl.box);
      return r;
    }
    var mine = look(g), best = 0, who = '';
    (others || []).forEach(function (o) {
      if (o === ch) return;
      var go = glyph(o);
      if (!go.box) return;
      var f = look(go).f;
      if (f > best) { best = f; who = o; }
    });
    mine.rival = who; mine.rivalF = best;
    mine.ok = mine.cover >= 0.5 && mine.prec >= 0.68 && mine.much <= 2 && mine.f >= 0.78 && mine.f >= best - 0.03;
    return mine;
  }
  function score(ch, strokes, mode, others) {
    if (mode === 'trace') {
      var t = traced(ch, strokes);
      t.ok = t.cover >= 0.8 && t.prec >= 0.85;
      t.outside = t.prec < 0.85;
      return t;
    }
    return judge(ch, inkOf(strokes), mode, others);
  }
  /* the pad: guide lines, the dotted sign for tracing, and the child's glowing strokes */
  function paint(cv, ch, strokes, guide, near) {
    var c = cv.getContext('2d'), S = cv.width, g = glyph(ch), i, j;
    c.clearRect(0, 0, S, S);
    c.setLineDash([]); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = Math.max(1, S * 0.006);
    if (g.box) [g.box.y0, g.box.y1 + 1].forEach(function (y) {
      c.beginPath(); c.moveTo(S * 0.06, y / N * S); c.lineTo(S * 0.94, y / N * S); c.stroke();
    });
    var hits = null;
    if (guide) {
      /* the letter's body as a pale lane with a thin edge, and the dotted line down its middle */
      c.fillStyle = 'rgba(255,255,255,' + (0.13 * guide).toFixed(3) + ')'; glyphOn(c, ch, S);
      c.lineWidth = Math.max(1, S * 0.005); c.strokeStyle = 'rgba(255,255,255,' + (0.38 * guide).toFixed(3) + ')'; glyphOn(c, ch, S, 'stroke');
      hits = traced(ch, strokes, near).hit;
    }
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.shadowColor = 'rgba(255,211,77,.8)'; c.shadowBlur = S * 0.03;
    c.strokeStyle = '#ffe680'; c.lineWidth = guide ? S * 0.045 : S * 0.065;
    for (i = 0; i < strokes.length; i++) {
      var s = strokes[i];
      if (!s.length) continue;
      c.beginPath(); c.moveTo(s[0][0] * S, s[0][1] * S);
      for (j = 1; j < s.length; j++) c.lineTo(s[j][0] * S, s[j][1] * S);
      if (s.length === 1) c.lineTo(s[0][0] * S + 0.5, s[0][1] * S);
      c.stroke();
    }
    c.shadowBlur = 0;
    if (hits) {
      /* dots the finger has reached light up */
      trail(ch).dots.forEach(function (d, k) {
        c.fillStyle = hits[k] ? '#fff6c8' : 'rgba(255,211,77,.85)';
        c.beginPath(); c.arc(d[0] * S, d[1] * S, S * (hits[k] ? 0.02 : near > 0.05 ? 0.026 : 0.016), 0, 6.2832); c.fill();
      });
    }
    c.shadowBlur = 0;
  }
  return { score: score, judge: judge, paint: paint, glyph: glyph, N: N, trail: trail, traced: traced, onSign: onSign,
    maskOf: function (paintFn) { return blankMask(paintFn); }, forget: function () { cache = {}; dotCache = {}; laneCache = {}; } };
})();
