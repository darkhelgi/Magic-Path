/* "The chest on the scales" (2.45): a chest on the path is locked with a bolt, and the bolt hangs on a pair of scales.
   A load lies on the left pan; the child puts weights (or things) on the right one. When both pans weigh the same,
   the beam comes level, the rope pulls the bolt out and the chest opens. Nothing is lost by trying: a pan that is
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
  var WIDE = { w: 1000, h: 560, px: 320, py: 96, half: 205, drop: 212, foot: 412, chest: [650, 146, 300], pull: 44, shelf: 512, rows: 1 };
  var TALL = { w: 640, h: 990, px: 320, py: 420, half: 195, drop: 212, foot: 738, chest: [350, 140, 260], pull: 40, shelf: 846, rows: 2 };
  var PAN = 206; /* width of a pan */
  var LIFT = 92; /* how far the bolt goes up, in the units of the chest; the same number stands in the css */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function sizeOf(q, v, big) {
    if (q.mode === 'things') return 58;
    return Math.round(50 + 24 * Math.min(1, v / big));
  }
  /* a weight stands on (0, 0); iron ones belong to the lock, brass ones are the child's */
  function weightSvg(v, s, iron, dots) {
    var h = s * 0.8, t = s * 0.36, b = s * 0.48, ink = iron ? '#f4f1e4' : '#4a2f00', d = '', i;
    if (dots && v <= 5) for (i = 0; i < v; i++) d += '<circle cx="' + ((i - (v - 1) / 2) * s * 0.155).toFixed(1) + '" cy="' + (-s * 0.13).toFixed(1) + '" r="' + (s * 0.055).toFixed(1) + '" fill="' + ink + '"/>';
    return '<rect x="' + (-s * 0.1).toFixed(1) + '" y="' + (-h - s * 0.12).toFixed(1) + '" width="' + (s * 0.2).toFixed(1) + '" height="' + (s * 0.2).toFixed(1) + '" fill="url(#sc-' + (iron ? 'iron' : 'brass') + ')"/>' +
      '<ellipse cx="0" cy="' + (-h - s * 0.15).toFixed(1) + '" rx="' + (s * 0.2).toFixed(1) + '" ry="' + (s * 0.11).toFixed(1) + '" fill="url(#sc-' + (iron ? 'iron' : 'brass') + ')" stroke="' + (iron ? '#1f262c' : '#7d5510') + '" stroke-width="1.5"/>' +
      '<path d="M' + -t + ' ' + -h + 'H' + t + 'Q' + (t + 5) + ' ' + -h + ' ' + (t + 6) + ' ' + (-h + 6) + 'L' + b + ' -5Q' + b + ' 0 ' + (b - 5) + ' 0H' + (5 - b) + 'Q' + -b + ' 0 ' + -b + ' -5L' + (-t - 6) + ' ' + (-h + 6) + 'Q' + (-t - 5) + ' ' + -h + ' ' + -t + ' ' + -h + 'Z" fill="url(#sc-' + (iron ? 'iron' : 'brass') + ')" stroke="' + (iron ? '#1f262c' : '#7d5510') + '" stroke-width="2"/>' +
      '<text x="0" y="' + (-h * (d ? 0.56 : 0.45)).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="' + Math.round(s * (d ? 0.42 : 0.5)) + '" font-weight="700" fill="' + ink + '">' + v + '</text>' + d;
  }
  function thingSvg(th, s) {
    return th.pic ? '<image href="' + th.pic + '" x="' + -s / 2 + '" y="' + -s + '" width="' + s + '" height="' + s + '"/>'
      : '<text x="0" y="' + -s * 0.46 + '" text-anchor="middle" dominant-baseline="central" font-size="' + s * 0.86 + '">' + esc(th.emoji) + '</text>';
  }
  /* the painted chest of the game is cut along the edge of its lid; without the picture a plain one is drawn */
  function chestSvg(L, pic) {
    var x = L.chest[0], y = L.chest[1], k = L.chest[2] / 260, cut = 'M0 115L70 117L186 117L260 98';
    var art = pic ? '<image href="' + pic + '" width="260" height="206"/>'
      : '<path d="M8 206V60Q8 6 60 6H200Q252 6 252 60V206Z" fill="#a8662e" stroke="#5f3714" stroke-width="5"/><path d="M8 116H252M62 6V206M198 6V206" stroke="#e0a93a" stroke-width="13"/><rect x="72" y="92" width="48" height="52" rx="9" fill="#f2c14e" stroke="#7d5510" stroke-width="3"/>';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k.toFixed(3) + ')">' +
      '<ellipse cx="128" cy="203" rx="138" ry="13" fill="rgba(20,40,20,.28)"/>' +
      '<g class="sc-in"><path d="M8 117L78 92L256 92L256 101L186 121Z" fill="#2c1808"/><path d="M26 118Q48 84 92 88Q120 66 158 84Q212 76 240 104L186 121Z" fill="url(#sc-glow)" stroke="#b87a14" stroke-width="2"/></g>' +
      '<g clip-path="url(#sc-low)">' + art + '</g>' +
      '<g class="sc-lid"><g clip-path="url(#sc-top)">' + art + '</g></g>' +
      '<g class="sc-rays"><circle cx="118" cy="84" r="150" fill="url(#sc-ray)"/></g>' +
      /* two staples and the bolt through them */
      '<g class="sc-bolt"><rect x="88" y="54" width="16" height="112" rx="7" fill="url(#sc-iron)" stroke="#1f262c" stroke-width="2.5"/>' +
      '<circle cx="96" cy="45" r="10" fill="none" stroke="#3c4750" stroke-width="6"/></g>' +
      '<path d="M76 147v-13q0-5 5-5h30q5 0 5 5v13" fill="none" stroke="#59656f" stroke-width="8" stroke-linecap="round"/>' +
      '<g class="sc-lidstaple"><path d="M76 105V92q0-5 5-5h30q5 0 5 5v13" fill="none" stroke="#59656f" stroke-width="8" stroke-linecap="round"/></g>' +
      '</g><defs><clipPath id="sc-top"><path d="' + cut + 'V-20H0Z"/></clipPath><clipPath id="sc-low"><path d="' + cut + 'V226H0Z"/></clipPath></defs>';
  }

  /* ---------- the window ----------
     o: { puzzle, thing {pic, emoji}, chest (picture address), backdrop(w, h) -> a canvas with the place around, title, closeLabel, listenLabel, listenIcon, nextLabel, reduce,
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
        var c = L.chest, k = c[2] / 260, bx = c[0] + 96 * k, by = c[1] + 36 * k, top = L.py - 52, planks = '', i;
        for (i = 0; i < L.rows; i++) planks += '<rect x="24" y="' + (L.shelf + i * 118) + '" width="' + (L.w - 48) + '" height="20" rx="7" fill="url(#sc-wood)" stroke="#6b431c" stroke-width="2"/>';
        field.innerHTML = '<svg class="sc-svg" viewBox="0 0 ' + L.w + ' ' + L.h + '" direction="ltr">' +
          '<defs><linearGradient id="sc-brass" x1="0" x2="1"><stop offset="0" stop-color="#d79a2b"/><stop offset=".35" stop-color="#ffe08a"/><stop offset="1" stop-color="#c98a1e"/></linearGradient>' +
          '<linearGradient id="sc-iron" x1="0" x2="1"><stop offset="0" stop-color="#3f4a53"/><stop offset=".35" stop-color="#83919c"/><stop offset="1" stop-color="#36414a"/></linearGradient>' +
          '<linearGradient id="sc-wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c98b4a"/><stop offset="1" stop-color="#92602b"/></linearGradient>' +
          '<radialGradient id="sc-glow"><stop offset="0" stop-color="#fffbe0"/><stop offset=".6" stop-color="#ffdf6b"/><stop offset="1" stop-color="#e79a1f"/></radialGradient>' +
          '<radialGradient id="sc-ray"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>' +
          '<ellipse cx="' + L.px + '" cy="' + (L.foot + 8) + '" rx="150" ry="13" fill="rgba(20,40,20,.22)"/>' +
          chestSvg(L, o.chest) +
          /* the rope: from the scales over two wheels down to the bolt */
          '<path class="sc-rope" d="M' + L.px + ' ' + top + 'V' + (L.pull - 13) + 'H' + bx + '"/>' +
          '<path class="sc-rope sc-end-rope" d="M' + bx + ' ' + (L.pull - 13) + 'V' + by + '" style="transform-origin:0 ' + (L.pull - 13) + 'px;--k:' + (1 - LIFT * k / (by - L.pull + 13)).toFixed(3) + '"/>' +
          '<g class="sc-wheel" transform="translate(' + L.px + ' ' + L.pull + ')"><g class="sc-turn"><circle r="15"/><path d="M-10 0H10M0 -10V10"/></g></g>' +
          '<g class="sc-wheel" transform="translate(' + bx + ' ' + L.pull + ')"><g class="sc-turn"><circle r="15"/><path d="M-10 0H10M0 -10V10"/></g></g>' +
          /* the stand */
          '<path d="M' + (L.px - 95) + ' ' + (L.foot + 6) + 'Q' + (L.px - 90) + ' ' + (L.foot - 22) + ' ' + (L.px - 16) + ' ' + (L.foot - 26) + 'H' + (L.px + 16) + 'Q' + (L.px + 90) + ' ' + (L.foot - 22) + ' ' + (L.px + 95) + ' ' + (L.foot + 6) + 'Z" fill="url(#sc-wood)" stroke="#6b431c" stroke-width="3"/>' +
          '<rect x="' + (L.px - 10) + '" y="' + top + '" width="20" height="' + (L.foot - 24 - top) + '" rx="6" fill="url(#sc-wood)" stroke="#6b431c" stroke-width="3"/>' +
          '<g class="sc-sign" transform="translate(' + L.px + ' ' + (L.py + 128) + ')"><circle r="33"/><text text-anchor="middle" dominant-baseline="central" y="1"></text></g>' +
          '<g class="sc-beam"><path d="M' + -L.half + ' -5Q' + -L.half / 2 + ' -15 0 -17Q' + L.half / 2 + ' -15 ' + L.half + ' -5V5Q' + L.half / 2 + ' 7 0 15Q' + -L.half / 2 + ' 7 ' + -L.half + ' 5Z" fill="url(#sc-brass)" stroke="#7d5510" stroke-width="3"/>' +
          '<circle cx="' + -L.half + '" r="9" fill="#ffe08a" stroke="#7d5510" stroke-width="3"/><circle cx="' + L.half + '" r="9" fill="#ffe08a" stroke="#7d5510" stroke-width="3"/>' +
          '<circle r="13" fill="#ffe08a" stroke="#7d5510" stroke-width="3"/></g>' +
          ['left', 'right'].map(function (side) {
            var e = PAN / 2;
            return '<g class="sc-pan" data-pan="' + side + '"><path d="M' + (4 - e) + ' 0L0 ' + -L.drop + 'L' + (e - 4) + ' 0" fill="none" stroke="#7a6a4a" stroke-width="3"/>' +
              '<g class="sc-load"></g><path d="M' + -e + ' 0H' + e + 'Q' + e * 0.8 + ' 24 0 25Q' + -e * 0.8 + ' 24 ' + -e + ' 0Z" fill="url(#sc-brass)" stroke="#7d5510" stroke-width="3"/>' +
              '<g class="sc-total" transform="translate(0 47)"><rect x="-27" y="-18" width="54" height="36" rx="12"/><text text-anchor="middle" dominant-baseline="central" y="1"></text></g></g>';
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
            if (!row || row.w + w > PAN - 6) { row = { w: 0, h: 0, a: [] }; rows.push(row); }
            row.a.push(it); row.w += w; row.h = Math.max(row.h, it.s * (q.mode === 'things' ? 1 : 1.04));
          });
          rows.forEach(function (rw) {
            var x = -rw.w / 2;
            rw.a.forEach(function (it) { it.tx = x + it.s / 2 + 1; it.ty = y; x += it.s + 2; });
            y -= rw.h;
          });
        });
        var n = q.bank.length, per = Math.ceil(n / L.rows), gap = (L.w - 80) / Math.max(per, L.rows > 1 ? 4 : 6);
        on('shelf').forEach(function (it) {
          var rw = Math.floor(it.slot / per), inRow = Math.min(per, n - rw * per);
          it.tx = L.w / 2 + (it.slot % per - (inRow - 1) / 2) * gap; it.ty = L.shelf + rw * 118;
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
