/* "The chest on the scales" (2.45): a chest on the path is locked with a bolt, and the bolt hangs on a pair of scales.
   A load lies on the left pan; the child puts weights (or things) on the right one. When both pans weigh the same,
   the beam comes level, the rope pulls the bolt out and the chest opens. The parts are painted (2.60, art/scales.json). Nothing is lost by trying: a pan that is
   too heavy goes down, and any weight can be taken off again.
   Scales.make(stage, max, level, r) gives a puzzle, Scales.open(o) shows it. */
var Scales = (function () {
  'use strict';

  /* ---------- puzzles ---------- */
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function int(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function ones(n) { var a = []; while (a.length < n) a.push(1); return a; }
  /* can some of these weights make exactly n? */
  function reach(set, n) {
    if (n === 0) return true;
    if (n < 0 || !set.length) return false;
    return reach(set.slice(1), n - set[0]) || reach(set.slice(1), n);
  }
  /* k different weights that make n together, none heavier than cap; null when there are none */
  function split(n, k, lo, cap, r) {
    for (var i = 0; i < 80; i++) {
      var left = n, set = [];
      while (set.length < k - 1) { set.push(int(r, lo, cap)); left -= set[set.length - 1]; }
      set.push(left);
      if (left >= lo && left <= cap && set.every(function (v, q) { return set.indexOf(v) === q; })) return set;
    }
    return null;
  }
  var lastLoad = 0;
  /* stage: 1 — 3 years, 2 — 4, 3 — 5, 4 — 6–7, 5 — 8+; max — the biggest number of the child's level; level — 1 and up.
     -> { mode, left, fixed, bank }: 'things' — the same things on both pans, one each; 'dots' — small weights with dots
     to count; 'num' — weights with numbers. fixed: weights that already stand on the right pan and stay there. */
  function puzzle(stage, max, level, r) {
    if (stage === 1) {
      var n = int(r, level > 2 ? 3 : 2, Math.min(max, level + 3));
      return { mode: 'things', left: ones(n), fixed: [], bank: ones(n + 2) };
    }
    if (stage === 2) {
      if (level <= 1) { var m = int(r, 2, Math.min(5, max)); return { mode: 'things', left: ones(m), fixed: [], bank: ones(m + 2) }; }
      return { mode: 'dots', left: [int(r, 3, Math.min(max, 10))], fixed: [], bank: max > 7 ? [1, 1, 2, 2, 3, 5] : [1, 1, 1, 2, 2, 3] };
    }
    var top = Math.min(max, stage === 3 ? 20 : 30), load = int(r, stage === 3 ? 4 : 6, top), left = [load], fixed = [], how = r();
    if (stage >= 4) {
      /* what is still missing (4 + ? = 10) and a sum on both sides (8 + 5 = 10 + ?) */
      if (how < 0.35) fixed = [int(r, 2, load - 3)];
      else if (how < (stage === 5 ? 0.8 : 0.6)) { var a = int(r, 2, load - 2); left = [a, load - a]; }
    }
    var need = load - sum(fixed), lo = stage === 5 && need >= 7 ? 2 : 1, cap = Math.max(5, Math.min(need - 1, need <= 14 ? 9 : 12));
    var k = need >= 9 && (need > 2 * cap - 1 || r() < (stage === 5 ? 0.6 : 0.3)) ? 3 : 2;
    var bank = split(need, k, lo, cap, r) || split(need, 2, 1, Math.max(5, need - 1), r);
    if (!bank) return null;
    /* the other weights: all different, and none of them is the whole answer by itself */
    var others = [];
    for (var v = lo; v <= Math.max(cap, 8); v++) if (v !== need && bank.indexOf(v) < 0) others.push(v);
    bank = bank.concat(shuffle(others, r).slice(0, (stage === 3 ? 5 : 6) - bank.length)).sort(function (x, y) { return x - y; });
    return { mode: 'num', left: left, fixed: fixed, bank: bank };
  }
  function make(stage, max, level, r) {
    r = r || Math.random;
    for (var i = 0, q = null; i < 60; i++) {
      q = puzzle(stage, max, level, r);
      if (q && (sum(q.left) !== lastLoad || i > 20)) break;
    }
    lastLoad = sum(q.left);
    return q;
  }

  /* ---------- drawing ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  /* two layouts: wide (tablet, computer) and tall (a phone held upright) */
  var WIDE = { w: 1000, h: 560, px: 320, py: 96, half: 205, drop: 212, foot: 418, chest: [648, 178, 300], pull: 42, shelf: 512, rows: 1 };
  var TALL = { w: 640, h: 1000, px: 320, py: 420, half: 195, drop: 212, foot: 742, chest: [350, 152, 260], pull: 40, shelf: 852, rows: 2 };
  var PAN = 188; /* width of a pan between its cords */
  var ROPE = 17; /* how high over the middle of a wheel the rope runs */
  var PLANK = 28; /* thickness of the shelf */
  var BOLT = [96, 58]; /* the ring of the bolt, in the units of the chest */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  /* the painted parts: { src, box: where the picture lies around its joint, in units of the game } */
  var parts = null;
  function art(name) {
    if (!parts) { var el = document.getElementById('art-scales'); parts = JSON.parse(el.textContent); el.parentNode.removeChild(el); }
    return parts[name];
  }
  function pic(name, k, cls) {
    var a = art(name), b = a.box; k = k || 1;
    return '<image' + (cls ? ' class="' + cls + '"' : '') + ' href="' + a.src + '" x="' + (b[0] * k).toFixed(2) + '" y="' + (b[1] * k).toFixed(2) + '" width="' + (b[2] * k).toFixed(2) + '" height="' + (b[3] * k).toFixed(2) + '" preserveAspectRatio="none"/>';
  }
  /* a piece of a painted part, from x0 to x1 and from y0 to y1 of its picture (0..1), stretched over a rectangle */
  function piece(name, x0, y0, x1, y1, x, y, w, h) {
    var a = art(name), W = 1000, H = 1000;
    return '<svg x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) + '" viewBox="' + [x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H].join(' ') + '" preserveAspectRatio="none"><image href="' + a.src + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none"/></svg>';
  }
  /* a plank of any length: its brass ends keep their shape, the wood between them is stretched */
  function plank(x, y, w, h) {
    var b = art('shelf').box, e = 0.036, c = e * b[2] * h / b[3];
    return piece('shelf', e, 0, 1 - e, 1, x + c - 0.5, y, w - 2 * c + 1, h) + piece('shelf', 0, 0, e, 1, x, y, c, h) + piece('shelf', 1 - e, 0, 1, 1, x + w - c, y, c, h);
  }
  function sizeOf(q, v, big) {
    if (q.mode === 'things') return 58;
    return Math.round(50 + 24 * Math.min(1, v / big));
  }
  /* a weight stands on (0, 0); iron ones belong to the lock, brass ones are the child's */
  function weightSvg(v, s, iron, dots) {
    var ink = iron ? '#fffbe8' : '#3d2600', d = '', i;
    if (dots && v <= 5) for (i = 0; i < v; i++) d += '<circle cx="' + ((i - (v - 1) / 2) * s * 0.155).toFixed(1) + '" cy="' + (-s * 0.13).toFixed(1) + '" r="' + (s * 0.055).toFixed(1) + '" fill="' + ink + '"/>';
    return pic(iron ? 'iron' : 'brass', s) +
      '<text x="0" y="' + (-s * (d ? 0.44 : 0.35)).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="' + Math.round(s * (d ? 0.44 : 0.54)) + '" font-weight="800" fill="' + ink + '" stroke="' + (iron ? '#1d242b' : '#ffe9a8') + '" stroke-width="' + (s * 0.05).toFixed(1) + '" stroke-linejoin="round" paint-order="stroke">' + v + '</text>' + d;
  }
  function thingSvg(th, s) {
    return th.pic ? '<image href="' + th.pic + '" x="' + -s / 2 + '" y="' + -s + '" width="' + s + '" height="' + s + '"/>'
      : '<text x="0" y="' + -s * 0.46 + '" text-anchor="middle" dominant-baseline="central" font-size="' + s * 0.86 + '">' + esc(th.emoji) + '</text>';
  }
  /* the chest is painted shut and open; the bolt goes through two staples, whose bars lie over it */
  function chestSvg(L) {
    var k = L.chest[2] / 260;
    return '<g transform="translate(' + L.chest[0] + ' ' + L.chest[1] + ') scale(' + k.toFixed(3) + ')">' +
      '<circle class="sc-rays" cx="140" cy="60" r="200" fill="url(#sc-ray)"/>' +
      '<ellipse cx="128" cy="203" rx="138" ry="12" fill="rgba(20,40,20,.28)"/>' +
      pic('shut', 1, 'sc-shut') +
      '<g class="sc-bolt" style="--up:' + (-lift(L)).toFixed(1) + 'px"><g transform="translate(' + BOLT.join(' ') + ')">' + pic('bolt') + '</g></g>' +
      /* the lid swings open in front of the bolt, which is out by then */
      pic('staples', 1, 'sc-shut') + pic('wide', 1, 'sc-wide') + '</g>';
  }
  /* how far the bolt goes up, in the units of the chest: its ring stops under the wheel */
  function lift(L) { return (L.chest[1] - L.pull - 34) / (L.chest[2] / 260) + BOLT[1]; }

  /* ---------- the window ----------
     o: { puzzle, thing {pic, emoji}, backdrop(w, h) -> a canvas with the place around, title, closeLabel, listenLabel, listenIcon, nextLabel, reduce,
          count (say how many things lie on the pan), sign (show < and > while weighing), totals (show both weights from the start),
          say {ask, heavy, light, other, done}, equation(right weights) -> what is said about the result, voice(text), sound(name),
          reward(res) -> {html, say, paint(card)} }
     -> a promise of { opened, over (how many times the pan got too heavy), closed } */
  function open(o) {
    return new Promise(function (resolve) {
      var q = o.puzzle, goal = sum(q.left), box = document.createElement('div');
      box.className = 'sc-box';
      box.innerHTML = '<div class="sc-win" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
        '<div class="sc-head"><button type="button" class="sc-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<p class="sc-title">' + o.title + '</p>' +
        '<button type="button" class="sc-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="sc-field"></div></div>';
      document.body.appendChild(box);
      var field = box.querySelector('.sc-field'), L = null, svg = null, els = {}, items = [], angle = 0, spin = 0, raf = 0, last = 0;
      var over = 0, done = false, gone = false, drag = null, idle = 0, nudges = 0, hint = !!o.totals, timers = [], big = Math.max.apply(null, q.bank.concat(q.left, q.fixed));
      q.left.forEach(function (v) { items.push({ v: v, at: 'left', lock: true }); });
      q.fixed.forEach(function (v) { items.push({ v: v, at: 'right', lock: true }); });
      q.bank.forEach(function (v, i) { items.push({ v: v, at: 'shelf', slot: i }); });
      function on(place) { return items.filter(function (it) { return it.at === place; }); }
      function weight(place) { return sum(on(place).map(function (it) { return it.v; })); }
      function later(f, ms) { timers.push(setTimeout(function () { if (!gone) f(); }, ms)); }
      function say(t) { if (o.voice && t) o.voice(t); }
      function sound(n) { if (o.sound) o.sound(n); }

      /* ---------- the picture; drawn anew when the window turns ---------- */
      /* the place the child is walking through, a little hazy, so that the scales stand out */
      function scenery() {
        var win = box.querySelector('.sc-win'), r = win.getBoundingClientRect(), c = o.backdrop && o.backdrop(Math.round(r.width), Math.round(r.height)), old = win.querySelector('.sc-back');
        if (!c) return;
        c.className = 'sc-back'; c.setAttribute('aria-hidden', 'true');
        if (old) win.replaceChild(c, old); else win.insertBefore(c, win.firstChild);
        win.classList.add('has-back');
      }
      function draw() {
        var r = field.getBoundingClientRect(), want = r.width < r.height * 0.95 ? TALL : WIDE;
        if (want === L) return;
        if (L) scenery();
        L = want; drag = null;
        var c = L.chest, k = c[2] / 260, bx = c[0] + BOLT[0] * k, by = c[1] + (BOLT[1] - 7) * k, top = L.py - 52, high = L.pull - ROPE, planks = '', i;
        for (i = 0; i < L.rows; i++) planks += plank(24, L.shelf + i * 112, L.w - 48, PLANK);
        field.innerHTML = '<svg class="sc-svg" viewBox="0 0 ' + L.w + ' ' + L.h + '" direction="ltr">' +
          '<defs><radialGradient id="sc-ray"><stop offset="0" stop-color="#fff3b0" stop-opacity="1"/><stop offset=".45" stop-color="#ffe98a" stop-opacity=".7"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>' +
          '<ellipse cx="' + L.px + '" cy="' + (L.foot + 2) + '" rx="112" ry="10" fill="rgba(20,40,20,.25)"/>' +
          /* the post, higher on a phone, and the arm that carries the second wheel */
          (top > L.pull + 4 ? piece('stand', 0.44, 0.02, 0.565, 0.19, L.px - 12.2, L.pull - 6, 24.4, top - L.pull + 10) : '') +
          plank(L.px - 16, L.pull - 7, bx - L.px + 32, 15) +
          '<g transform="translate(' + L.px + ' ' + L.py + ')">' + pic('stand') + '</g>' +
          chestSvg(L) +
          /* the rope: from the scales over two wheels down to the bolt */
          '<path class="sc-rope" d="M' + (L.px - ROPE) + ' ' + (L.py - 8) + 'V' + L.pull + 'A' + ROPE + ' ' + ROPE + ' 0 0 1 ' + L.px + ' ' + high + 'H' + (bx - ROPE) + 'A' + ROPE + ' ' + ROPE + ' 0 0 1 ' + bx + ' ' + L.pull + '"/>' +
          '<path class="sc-rope sc-end-rope" d="M' + bx + ' ' + L.pull + 'V' + by + '" style="transform-origin:0 ' + L.pull + 'px;--k:' + (1 - lift(L) * k / (by - L.pull)).toFixed(3) + '"/>' +
          [L.px, bx - ROPE].map(function (x) { return '<g transform="translate(' + x + ' ' + L.pull + ')"><g class="sc-turn">' + pic('wheel', 16) + '</g></g>'; }).join('') +
          '<g class="sc-sign" transform="translate(' + L.px + ' ' + (L.py + 128) + ')"><circle r="33"/><text text-anchor="middle" dominant-baseline="central" y="1"></text></g>' +
          '<g class="sc-beam"><g transform="scale(' + L.half / 205 + ' 1)">' + pic('beam') + '</g></g>' +
          ['left', 'right'].map(function (side) {
            /* the things lie behind the edge of the bowl and before the cords */
            var b = art('pan').box, cut = (L.drop - b[1] - 1) / b[3];
            return '<g class="sc-pan" data-pan="' + side + '">' + piece('pan', 0, 0, 1, cut, b[0], -L.drop + b[1], b[2], b[3] * cut) +
              '<g class="sc-load"></g>' + piece('pan', 0, cut, 1, 1, b[0], -L.drop + b[1] + b[3] * cut, b[2], b[3] * (1 - cut)) +
              '<g class="sc-total" transform="translate(0 52)"><rect x="-27" y="-18" width="54" height="36" rx="12"/><text text-anchor="middle" dominant-baseline="central" y="1"></text></g></g>';
          }).join('') +
          planks + '<g class="sc-shelf"></g><g class="sc-hand"></g></svg>';
        svg = field.firstChild;
        els = { beam: svg.querySelector('.sc-beam'), left: svg.querySelector('[data-pan="left"]'), right: svg.querySelector('[data-pan="right"]'),
          shelf: svg.querySelector('.sc-shelf'), hand: svg.querySelector('.sc-hand'), sign: svg.querySelector('.sc-sign') };
        items.forEach(function (it) {
          it.s = sizeOf(q, it.v, big);
          it.el = document.createElementNS(NS, 'g');
          it.el.setAttribute('class', 'sc-item' + (it.lock ? ' is-lock' : ''));
          it.el.setAttribute('data-v', it.v);
          /* a wide unseen spot under a small finger */
          it.el.innerHTML = (it.lock ? '' : '<rect x="-42" y="' + (-it.s - 18) + '" width="84" height="' + (it.s + 26) + '" fill="transparent"/>') +
            (q.mode === 'things' ? thingSvg(o.thing, it.s) : weightSvg(it.v, it.s, it.lock, q.mode === 'dots'));
          if (!it.lock) { it.el.setAttribute('role', 'button'); it.el.setAttribute('tabindex', '0'); it.el.setAttribute('aria-label', q.mode === 'things' ? '1' : it.v); }
          place(it, true);
        });
        layout(true); pose(); badges();
        svg.classList.toggle('is-open', done);
      }
      function ends(side) {
        var a = angle * Math.PI / 180, s = side === 'left' ? -1 : 1;
        return [L.px + s * L.half * Math.cos(a), L.py + s * L.half * Math.sin(a) + L.drop];
      }
      function groupOf(it) { return it.at === 'shelf' ? els.shelf : it.at === 'hand' ? els.hand : els[it.at].querySelector('.sc-load'); }
      function origin(at) { return at === 'left' || at === 'right' ? ends(at) : [0, 0]; }
      /* hang the thing on the group it now belongs to; on the screen it stays where it was and then glides to its place */
      function place(it, fresh, from) {
        if (!fresh) { var a = origin(from), b = origin(it.at); it.x += a[0] - b[0]; it.y += a[1] - b[1]; }
        groupOf(it).appendChild(it.el);
      }
      function layout(jump) {
        ['left', 'right'].forEach(function (side) {
          var list = on(side), rows = [], row = null, y = 0;
          list.forEach(function (it) {
            var w = it.s + 2;
            if (!row || row.w + w > PAN) { row = { w: 0, h: 0, a: [] }; rows.push(row); }
            row.a.push(it); row.w += w; row.h = Math.max(row.h, it.s * (q.mode === 'things' ? 1 : 1.04));
          });
          rows.forEach(function (rw) {
            var x = -rw.w / 2;
            rw.a.forEach(function (it) { it.tx = x + it.s / 2 + 1; it.ty = y + 2; x += it.s + 2; });
            y -= rw.h;
          });
        });
        var n = q.bank.length, per = Math.ceil(n / L.rows), gap = (L.w - 80) / Math.max(per, L.rows > 1 ? 4 : 6);
        on('shelf').forEach(function (it) {
          var rw = Math.floor(it.slot / per), inRow = Math.min(per, n - rw * per);
          it.tx = L.w / 2 + (it.slot % per - (inRow - 1) / 2) * gap; it.ty = L.shelf + rw * 112 + 4;
        });
        if (jump) items.forEach(function (it) { it.x = it.tx; it.y = it.ty; });
      }
      function pose() {
        els.beam.setAttribute('transform', 'translate(' + L.px + ' ' + L.py + ') rotate(' + angle.toFixed(2) + ')');
        ['left', 'right'].forEach(function (s) { var e = ends(s); els[s].setAttribute('transform', 'translate(' + e[0].toFixed(1) + ' ' + e[1].toFixed(1) + ')'); });
        items.forEach(function (it) { it.el.setAttribute('transform', 'translate(' + it.x.toFixed(1) + ' ' + it.y.toFixed(1) + ')' + (it.at === 'hand' ? ' scale(1.12)' : '')); });
      }
      /* how far the beam leans: one unit is already easy to see, a big difference does not tip it over */
      function lean() {
        var d = weight('right') - goal;
        return d ? (d < 0 ? -1 : 1) * (4 + 8 * Math.min(1, (Math.abs(d) - 1) / Math.max(3, goal * 0.7))) : 0;
      }
      function step(now) {
        if (gone) return;
        var dt = Math.min(0.04, (now - last) / 1000 || 0), want = lean(); last = now;
        if (document.hidden) dt = 0;
        if (o.reduce) angle += (want - angle) * Math.min(1, dt * 8);
        else { spin += ((want - angle) * 34 - spin * 5.2) * dt; angle += spin * dt; }
        items.forEach(function (it) { if (it.at !== 'hand') { var k = Math.min(1, dt * 13); it.x += (it.tx - it.x) * k; it.y += (it.ty - it.y) * k; } });
        pose();
        if (!done) {
          idle += dt;
          if (idle > 14 && nudges < 3) { idle = 0; nudges++; nudge(); }
        }
        raf = requestAnimationFrame(step);
      }
      function badges() {
        var r = weight('right'), l = goal, sg = r === l ? '=' : l > r ? '>' : '<';
        els.sign.querySelector('text').textContent = sg;
        els.sign.classList.toggle('is-on', !!o.sign || r === l);
        els.sign.classList.toggle('is-even', r === l);
        [['left', l], ['right', r]].forEach(function (p) {
          var t = els[p[0]].querySelector('.sc-total');
          t.classList.toggle('is-on', hint || done);
          t.querySelector('text').textContent = p[1];
        });
      }
      /* a long pause: say what the scales show */
      function nudge() {
        var r = weight('right'), free = on('shelf').map(function (it) { return it.v; });
        if (!items.some(function (it) { return !it.lock && it.at === 'right'; })) say(o.say.ask);
        else if (r > goal) say(o.say.heavy);
        else say(reach(free, goal - r) ? o.say.light : o.say.other);
      }
      function move(it, to) {
        var before = weight('right') + (it.from === 'right' ? it.v : 0), from = it.at;
        it.at = to; place(it, false, from); layout(false); badges();
        idle = 0;
        if (to !== 'right') return;
        sound('drop');
        var r = weight('right');
        if (r === goal) { win(); return; }
        if (r > goal && before <= goal) { over++; hint = true; badges(); say(o.say.heavy); }
        else if (o.count) say(String(on('right').length));
      }
      function toggle(it) { it.from = it.at; move(it, it.at === 'right' ? 'shelf' : 'right'); }

      /* ---------- finger, mouse and keyboard: a tap sends a weight to the pan or back, dragging works too ---------- */
      function at(e) { var m = svg.getScreenCTM().inverse(); return [e.clientX * m.a + m.e, e.clientY * m.d + m.f]; }
      function hit(e) { var g = e.target.closest && e.target.closest('.sc-item'); return items.filter(function (it) { return it.el === g && !it.lock; })[0]; }
      field.addEventListener('pointerdown', function (e) {
        var it = hit(e);
        if (done || drag || !it) return;
        e.preventDefault();
        drag = { it: it, id: e.pointerId, p: at(e), moved: false };
        try { field.setPointerCapture(e.pointerId); } catch (x) {}
      });
      field.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id || done) return;
        var p = at(e), it = drag.it;
        if (!drag.moved) {
          if (Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) < 10) return;
          drag.moved = true; it.from = it.at;
          it.at = 'hand'; place(it, false, it.from); layout(false); badges();
          drag.dx = it.x - drag.p[0]; drag.dy = it.y - drag.p[1];
        }
        it.x = p[0] + drag.dx; it.y = p[1] + drag.dy; idle = 0;
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag, it = d.it; drag = null;
        if (done) return;
        if (!d.moved) { if (e.type === 'pointerup') toggle(it); return; }
        /* anywhere over the right half of the scales is the right pan */
        var over = Math.abs(it.x - (L.px + L.half)) < PAN * 0.72 && it.y < ends('right')[1] + 70 && it.y > L.py - 40;
        move(it, e.type === 'pointerup' && over ? 'right' : 'shelf');
      }
      field.addEventListener('pointerup', up);
      field.addEventListener('pointercancel', up);
      field.addEventListener('keydown', function (e) {
        var it = hit(e);
        if (done || !it || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault(); toggle(it); it.el.focus();
      });

      function win() {
        done = true; badges();
        items.forEach(function (it) { it.el.removeAttribute('tabindex'); });
        later(function () { sound('magic'); svg.classList.add('is-open'); }, o.reduce ? 200 : 900);
        later(function () { sound('fanfare'); finish(); }, o.reduce ? 500 : 2100);
      }
      function finish() {
        var res = { opened: true, over: over }, mine = on('right').map(function (it) { return it.v; }), rw = o.reward ? o.reward(res) : null;
        var card = document.createElement('div');
        card.className = 'sc-end';
        card.innerHTML = '<p class="sc-eq" dir="ltr">' + (q.mode === 'things' ? goal + ' = ' + goal : q.left.join(' + ') + ' = ' + mine.join(' + ')) + '</p>' +
          (rw ? rw.html : '') + '<button type="button" class="go sc-next">' + o.nextLabel + '</button>';
        box.querySelector('.sc-win').appendChild(card);
        if (rw && rw.paint) rw.paint(card);
        say([o.say.done, o.equation ? o.equation(q.left, mine) : '', rw && rw.say || ''].filter(Boolean));
        card.querySelector('.sc-next').addEventListener('click', function () { close(res); });
      }
      function close(res) {
        gone = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        window.removeEventListener('resize', draw);
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve(res);
      }
      box.querySelector('.sc-close').addEventListener('click', function () { close({ opened: done, over: over, closed: true }); });
      box.querySelector('.sc-listen').addEventListener('click', function () { idle = 0; if (!done) say(o.say.ask); });
      window.addEventListener('resize', draw);
      scenery(); draw(); angle = lean(); pose();
      say(o.say.ask);
      raf = requestAnimationFrame(function (n) { last = n; step(n); });
    });
  }
  return { make: make, open: open, reach: reach };
})();
if (typeof module !== 'undefined') module.exports = Scales;
