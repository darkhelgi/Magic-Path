/* "The puzzle" for the youngest (2.84): a painted picture is cut into three to ten parts, the child drags every part to its place.
   A part let go near its place slips in by itself; a part put elsewhere glides back, nothing is lost. Tapping works too:
   a part, then its place. The number of parts grows with the child: Puzzle.note() looks at the last five puzzles.
   Puzzle.next(rec) chooses the puzzle, Puzzle.open(o) shows it, Puzzle.note(rec, res) writes the result down.
   The pictures lie in art/puzzles.json, tools/puzzle_art.py makes them. */
var Puzzle = (function () {
  'use strict';

  /* ---------- how the puzzles get harder ----------
     rec (kept in the child's record): n — parts now, t — the puzzles with this many parts [seconds, hints, 1 when finished],
     g — finished puzzles in all, seen — the last pictures, was — steps passed { parts: [first time, last time, how many] }.
     One more part comes after at least FIVE finished puzzles with as many parts, when the last two needed no hint and
     – the time goes down over the last five, or – the child is quick already, or – after TEN puzzles the time holds steady.
     One part less: three puzzles in a row were given up or needed many hints. */
  var LEAST = 3, MOST = 10, FIVE = 5, TEN = 10, FASTER = 0.15, QUICK = 4, KEEP = 12;
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  /* the share of time won over these puzzles: 0.2 — a fifth quicker. The middle of all the slopes, so one odd puzzle changes little */
  function gain(times) {
    var s = [], i, j;
    for (i = 0; i < times.length; i++) for (j = i + 1; j < times.length; j++) s.push((times[j] - times[i]) / (j - i));
    return s.length ? -median(s) * (times.length - 1) / median(times) : 0;
  }
  function hard(n, e) { return !e[2] || e[1] >= Math.max(2, Math.ceil(n / 3)); }
  function judge(n, list) {
    var last = list.slice(-3);
    if (n > LEAST && last.length === 3 && last.every(function (e) { return hard(n, e); })) return -1;
    var done = list.filter(function (e) { return e[2]; }), five = done.slice(-FIVE);
    if (n >= MOST || five.length < FIVE || five.slice(-2).some(function (e) { return e[1]; })) return 0;
    var times = five.map(function (e) { return e[0]; }), g = gain(times);
    return g >= FASTER || median(times) <= QUICK * n || (done.length >= TEN && g > -FASTER) ? 1 : 0;
  }
  function fix(rec) {
    rec = rec && typeof rec === 'object' ? rec : {};
    rec.n = Math.max(LEAST, Math.min(MOST, rec.n | 0)); rec.g = rec.g | 0;
    if (!Array.isArray(rec.t)) rec.t = [];
    if (!Array.isArray(rec.seen)) rec.seen = [];
    if (!rec.was || typeof rec.was !== 'object') rec.was = {};
    return rec;
  }
  /* res: { secs, hints, done } -> 1 (one more part from now on), -1 (one less) or 0 */
  function note(rec, res) {
    fix(rec);
    rec.t.push([Math.round(res.secs * 10) / 10, res.hints, res.done ? 1 : 0]);
    if (res.done) rec.g++;
    var to = judge(rec.n, rec.t);
    if (to) {
      if (to > 0) { var d = rec.t.filter(function (e) { return e[2]; }); rec.was[rec.n] = [d[0][0], d[d.length - 1][0], d.length]; }
      rec.n += to; rec.t = [];
    } else if (rec.t.length > KEEP) rec.t = rec.t.slice(-KEEP);
    return to;
  }

  /* ---------- which picture and how it is cut ---------- */
  var CUTS = { 3: [[3], [1, 2], [2, 1]], 4: [[2, 2]], 5: [[2, 3], [3, 2]], 6: [[3, 3], [2, 2, 2]], 7: [[3, 4], [4, 3], [2, 3, 2]], 8: [[4, 4], [3, 2, 3]], 9: [[3, 3, 3]], 10: [[3, 4, 3], [5, 5]] };
  function kinds(n) { return n === 3 ? ['thing'] : n <= 5 ? ['thing', 'thing', 'scene'] : n <= 7 ? ['scene', 'tale', 'map'] : ['tale', 'map', 'scene']; }
  function pickOf(a, r) { return a[Math.floor(r() * a.length)]; }
  var pics = null;
  function art() {
    if (!pics) { var el = document.getElementById('art-puzzles'); pics = JSON.parse(el.textContent); el.parentNode.removeChild(el); }
    return pics;
  }
  /* a picture not met lately; when all of this kind were met, the one met longest ago */
  function pickPic(list, kind, seen, r) {
    var of = list.filter(function (p) { return p.kind === kind; }), fresh = of.filter(function (p) { return seen.indexOf(p.id) < 0; });
    return fresh.length ? pickOf(fresh, r) : of.sort(function (a, b) { return seen.lastIndexOf(a.id) - seen.lastIndexOf(b.id); })[0];
  }
  function next(rec, r, list) {
    fix(rec); r = r || Math.random;
    var p = pickPic(list || art(), pickOf(kinds(rec.n), r), rec.seen, r);
    rec.seen = rec.seen.filter(function (id) { return id !== p.id; }).concat(p.id).slice(-20);
    return { n: rec.n, pic: p, rows: pickOf(CUTS[rec.n], r) };
  }

  /* ---------- cutting ----------
     The picture is W × H. A cut is a list of points: a start and then cubic curves, three points each; a part is a closed chain of cuts. */
  var W = 880, H = 660;
  function line(a, b) { return [a, a, b, b]; }
  /* a cut from a to b with a knob in the middle, to the left of the way (side 1) or to the right (-1); too short — straight */
  function cut(a, b, size, side) {
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.min(size, len * 0.3), m = len / 2;
    if (len < 130) return line(a, b);
    var ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    return [[0, 0], [m * 0.4, 0], [m - d * 1.1, 0], [m - d * 0.5, 0], [m - d * 0.1, 0], [m - d * 0.18, d * 0.2], [m - d * 0.32, d * 0.4],
      [m - d * 0.62, d * 0.78], [m - d * 0.36, d * 1.12], [m, d * 1.12], [m + d * 0.36, d * 1.12], [m + d * 0.62, d * 0.78], [m + d * 0.32, d * 0.4],
      [m + d * 0.18, d * 0.2], [m + d * 0.1, 0], [m + d * 0.5, 0], [m + d * 1.1, 0], [len - m * 0.4, 0], [len, 0]].map(function (p) {
      return [a[0] + ux * p[0] - uy * p[1] * side, a[1] + uy * p[0] + ux * p[1] * side];
    });
  }
  function back(c) { return c.slice().reverse(); }
  function pieces(rows, r) {
    r = r || Math.random;
    var out = [], h = H / rows.length, seams = [], size = Math.min(h, W / Math.max.apply(null, rows)) * 0.24;
    function side() { return r() < 0.5 ? 1 : -1; }
    /* the seams between the rows: a point wherever a part above or below ends */
    rows.forEach(function (k, i) {
      if (!i) return;
      var xs = [0, W], j;
      [rows[i - 1], k].forEach(function (c) { for (j = 1; j < c; j++) if (!xs.some(function (x) { return Math.abs(x - W * j / c) < 1; })) xs.push(W * j / c); });
      xs.sort(function (a, b) { return a - b; });
      seams[i] = xs.slice(1).map(function (x, q) { return { a: xs[q], b: x, c: cut([xs[q], i * h], [x, i * h], size, side()) }; });
    });
    function seam(i, x0, x1) { return seams[i].filter(function (s) { return s.a > x0 - 1 && s.b < x1 + 1; }).map(function (s) { return s.c; }); }
    rows.forEach(function (k, i) {
      var y0 = i * h, y1 = y0 + h, w = W / k, left = line([0, y0], [0, y1]);
      for (var j = 0; j < k; j++) {
        var x0 = j * w, x1 = x0 + w, right = j < k - 1 ? cut([x1, y0], [x1, y1], size, side()) : line([x1, y0], [x1, y1]);
        var top = i ? seam(i, x0, x1) : [line([x0, y0], [x1, y0])];
        var low = i < rows.length - 1 ? seam(i + 1, x0, x1) : [line([x0, y1], [x1, y1])];
        var chain = top.concat([right], low.map(back).reverse(), [back(left)]), xs = [], ys = [];
        chain.forEach(function (c) { c.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
        var bx = Math.max(0, Math.min.apply(null, xs)), by = Math.max(0, Math.min.apply(null, ys));
        out.push({ cell: [x0, y0, w, h], chain: chain, box: [bx, by, Math.min(W, Math.max.apply(null, xs)) - bx, Math.min(H, Math.max.apply(null, ys)) - by] });
        left = right;
      }
    });
    return out;
  }
  function trace(g, chain) {
    g.beginPath(); g.moveTo(chain[0][0][0], chain[0][0][1]);
    chain.forEach(function (c) { for (var i = 1; i < c.length; i += 3) g.bezierCurveTo(c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], c[i + 2][0], c[i + 2][1]); });
    g.closePath();
  }

  /* ---------- words ---------- */
  var SAY = {
    ru: { ask: 'Собери картинку! Перетащи кусочки на свои места.', miss: 'Этот кусочек живёт в другом месте.', hint: 'Смотри, вот его место!',
      done: ['Картинка собрана!', 'Получилось! Какая красивая картинка!'], more: 'Здорово получается! Теперь кусочков будет больше.',
      rest: 'На сегодня пазлы закончились. Пойдём по тропинке!' },
    he: { ask: 'הַרְכִּיבוּ אֶת הַתְּמוּנָה! גִּרְרוּ כָּל חֵלֶק לַמָּקוֹם שֶׁלּוֹ.', miss: 'הַחֵלֶק הַזֶּה שַׁיָּךְ לְמָקוֹם אַחֵר.', hint: 'הִנֵּה הַמָּקוֹם שֶׁלּוֹ!',
      done: ['הַתְּמוּנָה מוּכָנָה!', 'הִצְלַחְתֶּם! אֵיזוֹ תְּמוּנָה יָפָה!'], more: 'יֹפִי! עַכְשָׁו יִהְיוּ יוֹתֵר חֲלָקִים.',
      rest: 'הַפָּאזֶלִים לְהַיּוֹם נִגְמְרוּ. בּוֹאוּ נֵלֵךְ בַּשְּׁבִיל!' }
  };
  function lines(lang) { var out = []; Object.keys(SAY[lang]).forEach(function (k) { out = out.concat(SAY[lang][k]); }); return out; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------- the window ----------
     o: { puzzle (from next), lang, backdrop(w, h) -> a canvas with the place around, reduce, voice(text or list), sound(name), title,
          listenIcon, listenLabel, closeLabel, nextLabel, stopLabel (a second button at the end: enough for today),
          finish(res) -> {html, say, paint(card), up} once the picture is whole }
     -> a promise of { done, secs, hints, misses, touched, more (the child asked to go on) } */
  var IDLE = 14, GAP = 12;
  function open(o) {
    return new Promise(function (resolve) {
      var q = o.puzzle, n = q.n, say = SAY[o.lang === 'he' ? 'he' : 'ru'], parts = pieces(q.rows), box = document.createElement('div');
      box.className = 'sc-box pz-box' + (o.reduce ? ' is-calm' : '');
      box.innerHTML = '<div class="sc-win pz-win" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
        '<div class="sc-head"><button type="button" class="sc-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<p class="sc-title">' + esc(o.title) + '</p><button type="button" class="sc-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="sc-field pz-field" dir="ltr"><div class="pz-tray"></div><div class="pz-board"><canvas></canvas><img alt="" draggable="false"></div></div></div>';
      document.body.appendChild(box);
      var win = box.querySelector('.pz-win'), field = box.querySelector('.pz-field'), tray = box.querySelector('.pz-tray'), board = box.querySelector('.pz-board');
      var ground = board.querySelector('canvas'), whole = board.querySelector('img'), sample = null;
      var B = null, T = null, drag = null, picked = null, ready = false, done = false, gone = false, timers = [], tick = 0;
      var hints = 0, misses = 0, touched = 0, active = 0, idle = 0, asked = false, order = parts.map(function (p, i) { return i; });
      function later(f, ms) { timers.push(setTimeout(function () { if (!gone) f(); }, ms)); }
      function voice(t) { if (o.voice && t) o.voice(t); }
      function sound(k) { if (o.sound) o.sound(k); }
      /* only the time the child is busy counts: a long pause is counted as GAP seconds */
      function busy() { var now = Date.now(); if (touched) active += Math.min(GAP, (now - touched) / 1000); touched = now; idle = 0; }

      /* the parts lie mixed, never in the order of the picture */
      do { for (var i = n - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; } } while (order.every(function (v, k) { return v === k; }));
      parts.forEach(function (p, i) {
        p.slot = order[i]; p.wrong = 0; p.el = document.createElement('canvas'); p.el.className = 'pz-part'; p.el.setAttribute('data-part', i);
        field.appendChild(p.el);
      });

      /* ---------- layout; again when the window turns ---------- */
      function scenery() {
        var r = win.getBoundingClientRect(), c = o.backdrop && o.backdrop(Math.round(r.width), Math.round(r.height)), old = win.querySelector('.sc-back');
        if (!c) return;
        c.className = 'sc-back'; c.setAttribute('aria-hidden', 'true');
        if (old) win.replaceChild(c, old); else win.insertBefore(c, win.firstChild);
        win.classList.add('has-back');
      }
      function css(el, x, y, w, h) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; }
      function layout() {
        var fw = field.clientWidth, fh = field.clientHeight, pad = Math.max(18, Math.min(fw, fh) * 0.03), wide = fw > fh * 1.05, k;
        if (!fw || !fh) return;
        if (wide) {
          k = Math.min((fh - 2 * pad) / H, (fw * 0.63 - 1.5 * pad) / W);
          B = { k: k, x: pad, y: (fh - H * k) / 2 }; T = { x: pad * 2 + W * k, y: pad, w: fw - W * k - pad * 3, h: fh - pad * 2 };
        } else {
          k = Math.min((fw - 2 * pad) / W, (fh * 0.58 - pad) / H);
          B = { k: k, x: (fw - W * k) / 2, y: pad }; T = { x: pad, y: pad * 2 + H * k, w: fw - pad * 2, h: fh - H * k - pad * 3 };
        }
        css(board, B.x, B.y, W * k, H * k); css(tray, T.x, T.y, T.w, T.h);
        /* the tray: as many columns as make the parts biggest; from six parts on the whole picture stands there too */
        var bw = Math.max.apply(null, parts.map(function (p) { return p.box[2] * k; })), bh = Math.max.apply(null, parts.map(function (p) { return p.box[3] * k; }));
        var inner = null, best = 0, cols = 1;
        function tryOut(sam, room) {
          for (var c = 1; c <= n; c++) { var s = Math.min(1, room.w / c / bw, room.h / Math.ceil(n / c) / bh); if (s > best + 0.001) { best = s; cols = c; inner = room; inner.sam = sam; } }
        }
        if (n < 6) tryOut(null, { x: T.x, y: T.y, w: T.w, h: T.h });
        else {
          if (!sample) { sample = document.createElement('img'); sample.className = 'pz-sample'; sample.alt = ''; sample.draggable = false; sample.src = q.pic.src; field.insertBefore(sample, parts[0].el); }
          /* over the parts or beside them, wherever the parts come out bigger */
          var sh = Math.min(T.h * 0.26, T.w * 0.5 * H / W), sw = Math.min(T.w * 0.26, T.h * 0.4 * W / H);
          tryOut([T.x + (T.w - sh * W / H) / 2, T.y + 8, sh * W / H, sh], { x: T.x, y: T.y + sh + 12, w: T.w, h: T.h - sh - 12 });
          tryOut([T.x + 8, T.y + (T.h - sw * H / W) / 2, sw, sw * H / W], { x: T.x + sw + 12, y: T.y, w: T.w - sw - 12, h: T.h });
          css.apply(null, [sample].concat(inner.sam));
        }
        var rows = Math.ceil(n / cols), dpr = Math.min(2, window.devicePixelRatio || 1);
        parts.forEach(function (p) {
          var row = Math.floor(p.slot / cols), inRow = Math.min(cols, n - row * cols);
          p.tx = inner.x + inner.w * (p.slot % cols + 0.5 + (cols - inRow) / 2) / cols; p.ty = inner.y + inner.h * (row + 0.5) / rows; p.ts = best * 0.9;
          p.tw = inner.w / cols / 2; p.th = inner.h / rows / 2;
          /* the middle of the part as it stands in the picture */
          p.hx = B.x + (p.box[0] + p.box[2] / 2) * k; p.hy = B.y + (p.box[1] + p.box[3] / 2) * k;
          paint(p, dpr);
          if (p === drag) return;
          if (p.at) put(p, p.hx, p.hy, 1); else put(p, p.tx, p.ty, p.ts);
        });
        floor(dpr);
      }
      var img = new Image(), M = 7; /* room for the edge of a part, in units of the picture */
      function paint(p, dpr) {
        var k = B.k, w = (p.box[2] + 2 * M) * k, h = (p.box[3] + 2 * M) * k, g;
        p.w = w; p.h = h;
        p.el.width = Math.ceil(w * dpr); p.el.height = Math.ceil(h * dpr); p.el.style.width = w + 'px'; p.el.style.height = h + 'px';
        g = p.el.getContext('2d'); g.scale(k * dpr, k * dpr); g.translate(M - p.box[0], M - p.box[1]);
        g.save(); trace(g, p.chain); g.clip(); g.drawImage(img, 0, 0, W, H);
        /* a light edge above, a dark one below, as on cardboard */
        g.lineJoin = 'round'; g.lineWidth = 7;
        g.save(); g.translate(1.6, 2.2); trace(g, p.chain); g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); g.restore();
        g.save(); g.translate(-1.6, -2.2); trace(g, p.chain); g.strokeStyle = 'rgba(60,30,0,.3)'; g.stroke(); g.restore();
        g.restore();
        trace(g, p.chain); g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = 'rgba(70,42,14,.75)'; g.stroke();
      }
      /* the board: up to five parts the picture shows through, then it grows paler, from eight on only the cuts are seen */
      function floor(dpr) {
        var k = B.k, g; ground.width = Math.ceil(W * k * dpr); ground.height = Math.ceil(H * k * dpr);
        g = ground.getContext('2d'); g.scale(k * dpr, k * dpr);
        g.fillStyle = '#f6ecd4'; g.fillRect(0, 0, W, H);
        g.globalAlpha = n <= 5 ? 0.36 : n <= 7 ? 0.17 : 0; if (g.globalAlpha) g.drawImage(img, 0, 0, W, H); g.globalAlpha = 1;
        parts.forEach(function (p) { trace(g, p.chain); g.lineWidth = 3; g.strokeStyle = 'rgba(120,82,34,.55)'; g.stroke(); });
      }
      function put(p, x, y, s) {
        p.x = x; p.y = y; p.s = s;
        p.el.style.transform = 'translate(' + (x - p.w / 2).toFixed(1) + 'px,' + (y - p.h / 2).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
      }

      /* ---------- finger and mouse ---------- */
      function at(e) { var r = field.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      function loose(x, y) { return parts.filter(function (p) { return !p.at && Math.abs(x - p.tx) <= p.tw && Math.abs(y - p.ty) <= p.th; })[0]; }
      function inCell(p, x, y, room) {
        var c = p.cell, k = B.k, px = (x - B.x) / k, py = (y - B.y) / k;
        return px > c[0] - c[2] * room && px < c[0] + c[2] * (1 + room) && py > c[1] - c[3] * room && py < c[1] + c[3] * (1 + room);
      }
      function onBoard(x, y) { return x > B.x && y > B.y && x < B.x + W * B.k && y < B.y + H * B.k; }
      function pick(p) { if (picked) picked.el.classList.remove('is-picked'); picked = p; if (p) p.el.classList.add('is-picked'); }
      function home(p) { p.el.classList.remove('is-held'); put(p, p.tx, p.ty, p.ts); }
      function drop(p, x, y) {
        p.el.classList.remove('is-held');
        if (inCell(p, x, y, 0.12)) { seat(p); return; }
        home(p);
        /* let go beside the board — the child only changed their mind */
        if (!onBoard(x, y)) return;
        misses++; p.wrong++; sound('nope');
        if (p.wrong >= 3) hint(p); else if (p.wrong === 1) voice(say.miss);
      }
      function seat(p) {
        p.at = true; pick(null);
        p.el.classList.remove('is-hint'); p.el.classList.add('is-in'); put(p, p.hx, p.hy, 1);
        glow(null); sound('drop');
        if (parts.every(function (x) { return x.at; })) finish();
      }
      /* the place of a part lights up; the part itself trembles a little */
      var light = document.createElement('i'); light.className = 'pz-light'; board.appendChild(light);
      function glow(p) {
        light.classList.toggle('is-on', !!p);
        parts.forEach(function (x) { x.el.classList.toggle('is-hint', x === p); });
        if (p) css(light, p.cell[0] * B.k, p.cell[1] * B.k, p.cell[2] * B.k, p.cell[3] * B.k);
      }
      function hint(p) { hints++; p.wrong = 0; glow(p); voice(say.hint); }
      field.addEventListener('pointerdown', function (e) {
        if (!ready || done || drag) return;
        var m = at(e), p = loose(m[0], m[1]);
        if (!p) {
          if (picked && onBoard(m[0], m[1])) { e.preventDefault(); busy(); var q = picked; pick(null); drop(q, m[0], m[1]); }
          return;
        }
        e.preventDefault(); busy();
        drag = p; p.id = e.pointerId; p.from = m; p.moved = false; p.dx = (p.x - m[0]) / p.s; p.dy = (p.y - m[1]) / p.s;
        try { field.setPointerCapture(e.pointerId); } catch (x) {}
      });
      field.addEventListener('pointermove', function (e) {
        var p = drag;
        if (!p || e.pointerId !== p.id) return;
        var m = at(e);
        if (!p.moved) {
          if (Math.hypot(m[0] - p.from[0], m[1] - p.from[1]) < 8) return;
          p.moved = true; pick(null); p.el.classList.add('is-held');
        }
        busy();
        put(p, m[0] + p.dx, m[1] + p.dy, 1.04);
      });
      function up(e) {
        var p = drag;
        if (!p || e.pointerId !== p.id) return;
        drag = null; busy();
        if (e.type !== 'pointerup') { home(p); return; }
        if (!p.moved) { pick(picked === p ? null : p); return; }
        /* the middle of the part's own field, without the knobs */
        var c = p.cell, b = p.box;
        drop(p, p.x + (c[0] + c[2] / 2 - b[0] - b[2] / 2) * B.k, p.y + (c[1] + c[3] / 2 - b[1] - b[3] / 2) * B.k);
      }
      field.addEventListener('pointerup', up);
      field.addEventListener('pointercancel', up);

      function finish() {
        done = true;
        var res = { done: true, secs: active, hints: hints, misses: misses }, rw = o.finish ? o.finish(res) || {} : {};
        later(function () { box.classList.add('is-whole'); sound('magic'); }, 350);
        later(function () {
          sound('fanfare');
          var card = document.createElement('div');
          card.className = 'pz-end'; css(card, T.x, T.y, T.w, T.h); card.dir = o.lang === 'he' ? 'rtl' : 'ltr';
          var words = say.done[Math.floor(Math.random() * say.done.length)];
          card.innerHTML = '<p>' + esc(rw.up ? say.more : words) + '</p>' + (rw.html || '') +
            '<button type="button" class="go pz-next">' + o.nextLabel + '</button>' + (o.stopLabel ? '<button type="button" class="tool pz-stop"><span>' + o.stopLabel + '</span></button>' : '');
          field.appendChild(card); tray.classList.add('is-off'); if (sample) sample.classList.add('is-off');
          if (rw.paint) rw.paint(card);
          voice([words, rw.up ? say.more : '', rw.say || ''].filter(Boolean));
          card.querySelector('.pz-next').addEventListener('click', function () { res.more = true; close(res); });
          if (o.stopLabel) card.querySelector('.pz-stop').addEventListener('click', function () { close(res); });
        }, o.reduce ? 500 : 1300);
      }
      function close(res) {
        if (gone) return;
        gone = true; clearInterval(tick); timers.forEach(clearTimeout); window.removeEventListener('resize', turn);
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve(res);
      }
      function turn() { if (!ready) return; if (drag) { drag.el.classList.remove('is-held'); drag = null; } glow(null); scenery(); layout(); var c = box.querySelector('.pz-end'); if (c) css(c, T.x, T.y, T.w, T.h); }
      box.querySelector('.sc-close').addEventListener('click', function () { if (touched && !done) busy(); close({ done: done, secs: active, hints: hints, misses: misses, touched: !!touched, closed: true }); });
      box.querySelector('.sc-listen').addEventListener('click', function () { idle = 0; if (!done) voice(say.ask); });
      window.addEventListener('resize', turn);
      /* a long pause: first the task once more, then the place of one part */
      tick = setInterval(function () {
        if (!ready || done || drag || document.hidden) return;
        if (++idle < IDLE) return;
        idle = 0;
        if (!touched) { if (!asked) { asked = true; voice(say.ask); } return; }
        if (!box.querySelector('.is-hint')) hint(picked || parts.filter(function (p) { return !p.at; })[0]);
      }, 1000);
      scenery();
      img.onload = function () { if (gone) return; whole.src = q.pic.src; ready = true; layout(); box.classList.add('is-ready'); voice(say.ask); };
      img.onerror = function () { close({ done: false, secs: 0, hints: 0, misses: 0, touched: false, closed: true }); };
      img.src = q.pic.src;
    });
  }
  return { next: next, note: note, judge: judge, gain: gain, fix: fix, pieces: pieces, open: open, lines: lines, SAY: SAY, CUTS: CUTS, LEAST: LEAST, MOST: MOST, FIVE: FIVE };
})();
if (typeof module !== 'undefined') module.exports = Puzzle;
