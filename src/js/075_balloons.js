/* "Pop the balloon" (2.30): a little window over the game. Balloons float up from the bottom; a balloon with
   the asked sign pops, any other one bounces away from the finger. On a computer with a mouse the wrong balloons
   may also dodge the pointer before the click (a switch in the parents' menu).
   The game decides what is on the balloons: Balloons.open(o) asks o.make(ok) for each new balloon.
   2.34: a balloon may carry a word to say (it.say) — the narrator names the letter or digit of every popped balloon.
   2.42: with o.again (a letter being drilled) a button says it once more.
   2.59: a wrong balloon says what is on it, never the asked sign, or the child ties that sound to a wrong sign.
   3.20: every wrong balloon takes one point off the count (never below zero), so tapping at random does not fill the set.
   A balloon may carry it.key; the result tells in res.wrong how many times each wrong key was tapped.
   3.29: from the fourth mistake of a game on a wrong balloon does not bounce, it lets its air out with a funny sound and whirls away. */
var Balloons = (function () {
  'use strict';
  var ac = null, quiet = function () { return false; };
  function actx() {
    if (quiet()) return null;
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ac = new C(); } catch (e) { return null; }
    }
    if (ac.state === 'suspended') { try { ac.resume().catch(function () {}); } catch (e) {} }
    return ac;
  }
  /* a pop: a short burst of noise with a bright click on top */
  function popSound() {
    var a = actx(); if (!a) return;
    try {
      var t = a.currentTime, n = Math.floor(a.sampleRate * 0.12), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 900;
      s.buffer = buf; g.gain.value = 0.5;
      s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
      var o = a.createOscillator(), og = a.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(2400, t + 0.08);
      og.gain.setValueAtTime(0.12, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(og); og.connect(a.destination); o.start(t); o.stop(t + 0.16);
    } catch (e) {}
  }
  /* a wrong balloon: a springy "boing" */
  function boingSound() {
    var a = actx(); if (!a) return;
    try {
      var t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.09);
      o.frequency.exponentialRampToValueAtTime(260, t + 0.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.4);
    } catch (e) {}
  }
  /* a balloon letting its air out: a raspberry that flutters slower and slower, with a hiss under it */
  var DEFLATE = 1.1;
  function deflateSound() {
    var a = actx(); if (!a) return;
    try {
      var t = a.currentTime, L = DEFLATE, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(), lfo = a.createOscillator(), depth = a.createGain(), trem = a.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(190, t); o.frequency.linearRampToValueAtTime(330, t + L * 0.3);
      o.frequency.linearRampToValueAtTime(210, t + L * 0.6); o.frequency.exponentialRampToValueAtTime(75, t + L);
      f.type = 'lowpass'; f.frequency.value = 1500;
      lfo.type = 'square'; lfo.frequency.setValueAtTime(34, t); lfo.frequency.linearRampToValueAtTime(11, t + L);
      depth.gain.value = 0.45; trem.gain.value = 0.55;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.04); g.gain.setValueAtTime(0.2, t + L * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + L);
      lfo.connect(depth); depth.connect(trem.gain);
      o.connect(f); f.connect(trem); trem.connect(g); g.connect(a.destination);
      o.start(t); lfo.start(t); o.stop(t + L + 0.02); lfo.stop(t + L + 0.02);
      var n = Math.floor(a.sampleRate * L), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var s = a.createBufferSource(), sg = a.createGain(), sf = a.createBiquadFilter();
      sf.type = 'bandpass'; sf.frequency.value = 2600; sg.gain.value = 0.09;
      s.buffer = buf; s.connect(sf); sf.connect(sg); sg.connect(a.destination); s.start(t);
    } catch (e) {}
  }
  var PALETTE = ['#e8524a', '#3d7be0', '#f4c430', '#3fae5a', '#f28c28', '#9b59d0', '#f06ba8', '#22b3a8'];

  var DEFLATE_FROM = 4; /* the mistake of a game from which wrong balloons deflate */

  /* o: { title, say, make(ok) -> {v, label, color, say, big (a letter with a vowel sign)}, goal, secs, max, rise (seconds to cross the field), share (of right balloons),
          dodge, muted(), voice(text), praise() -> text, doneText(n) -> text, nextLabel, closeLabel, reduce, again, againLabel, againIcon } */
  function open(o) {
    quiet = o.muted || quiet;
    return new Promise(function (resolve) {
      var box = document.createElement('div');
      box.className = 'bl-box';
      box.innerHTML = '<div class="bl-win" role="dialog" aria-modal="true" aria-label="' + (o.say || '').replace(/"/g, '') + '">' +
        '<div class="bl-head"><p class="bl-title">' + o.title + '</p>' +
        '<span class="bl-count" dir="ltr" aria-live="polite"><b>0</b> / ' + o.goal + '</span>' +
        (o.again ? '<button type="button" class="bl-again" aria-label="' + o.againLabel + '">' + o.againIcon + '</button>' : '') +
        '<button type="button" class="bl-close" aria-label="' + o.closeLabel + '">×</button></div>' +
        '<div class="bl-time"><i></i></div>' +
        '<div class="bl-field"></div></div>';
      document.body.appendChild(box);
      var field = box.querySelector('.bl-field'), bar = box.querySelector('.bl-time i'), cnt = box.querySelector('.bl-count b');
      var W = 0, H = 0, R = 40, list = [], score = 0, popped = 0, missed = 0, escaped = 0, wrong = {}, t0 = performance.now(), last = t0, spawnIn = 0.2;
      var speedK = 1, over = false, raf = 0, ptr = null, sinceVoice = 0, sayLater = 0;
      function size() {
        var q = field.getBoundingClientRect();
        W = q.width; H = q.height;
        R = Math.max(30, Math.min(62, Math.min(W / 9, H / 6)));
      }
      size();
      window.addEventListener('resize', size);
      function okOnScreen() { return list.some(function (b) { return b.ok && !b.gone; }); }
      function spawn(y0) {
        var ok = !okOnScreen() ? true : Math.random() < (o.share || 0.35);
        var it = o.make(ok), x = 0, tries = 0;
        do { x = R + Math.random() * Math.max(1, W - 2 * R); tries++; }
        while (tries < 12 && list.some(function (b) { return !b.gone && b.y > H - 2.6 * R && Math.abs(b.x - x) < 2.1 * R; }));
        var el = document.createElement('div');
        el.className = 'balloon';
        if (ok) el.setAttribute('data-ok', '1');
        var col = it.color || PALETTE[Math.floor(Math.random() * PALETTE.length)];
        el.style.setProperty('--bc', col);
        el.style.width = (2 * R) + 'px'; el.style.height = (2.3 * R) + 'px';
        el.innerHTML = '<span class="bl-skin"></span>' + (it.label ? '<span class="bl-label" dir="ltr" style="font-size:' + Math.round(R * (it.big ? 1.3 : String(it.label).replace(/[\u0591-\u05C7]/g, '').length > 2 ? 0.55 : 0.95)) + 'px">' + it.label + '</span>' : '');
        field.appendChild(el);
        list.push({ el: el, ok: ok, say: it.say || '', key: it.key || '', x: x, y: y0 == null ? H + R * 1.2 : y0, vx: 0, vy: 0, ph: Math.random() * 6.28, gone: false, boing: 0 });
      }
      function burst(b) {
        var col = getComputedStyle(b.el).getPropertyValue('--bc') || '#fff';
        for (var i = 0; i < 9; i++) {
          var p = document.createElement('i'), a = i / 9 * 6.28 + Math.random() * 0.4, d = R * (1.1 + Math.random() * 0.8);
          p.className = 'bl-bit';
          p.style.left = b.x + 'px'; p.style.top = b.y + 'px';
          p.style.background = i % 3 === 0 ? '#ffd34d' : col;
          p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px');
          field.appendChild(p);
          setTimeout(function (q) { return function () { if (q.parentNode) q.parentNode.removeChild(q); }; }(p), 700);
        }
      }
      /* the lost point flies off the wrong balloon, and the count blinks */
      function minus(b) {
        var m = document.createElement('b');
        m.className = 'bl-minus'; m.textContent = '−1'; m.setAttribute('aria-hidden', 'true');
        m.style.left = b.x + 'px'; m.style.top = Math.max(70, b.y - R * 1.15) + 'px';
        field.appendChild(m);
        setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 900);
        var c = cnt.parentNode;
        c.classList.remove('is-minus'); void c.offsetWidth; c.classList.add('is-minus');
      }
      function hit(px, py) {
        if (over) return;
        var best = null, bd = 1e9;
        list.forEach(function (b) {
          if (b.gone) return;
          var d = Math.hypot(b.x - px, b.y - py);
          if (d < R * 1.15 && d < bd) { best = b; bd = d; }
        });
        if (!best) return;
        clearTimeout(sayLater);
        if (best.ok) {
          best.gone = true; popped++; score++; cnt.textContent = score;
          burst(best); popSound();
          best.el.classList.add('is-pop');
          setTimeout(function () { if (best.el.parentNode) best.el.parentNode.removeChild(best.el); }, 180);
          speedK = Math.min(1.2, speedK * 1.03);
          sinceVoice++;
          /* the narrator repeats the sign on the popped balloon; plain colour games get a word of praise now and then */
          if (o.voice && best.say && score < o.goal) o.voice(best.say);
          else if (o.voice && o.praise && sinceVoice >= 3 && score < o.goal) { sinceVoice = 0; o.voice(o.praise()); }
          if (score >= o.goal) end(true);
        } else {
          /* a wrong balloon jumps away from the finger */
          var dx = best.x - px, dy = best.y - py, d = Math.max(8, Math.hypot(dx, dy));
          best.vx += dx / d * R * 9; best.vy += dy / d * R * 8 - R * 2;
          /* a second tap on a balloon that is still bouncing is the same mistake */
          if (!best.boing) { missed++; if (best.key) wrong[best.key] = (wrong[best.key] | 0) + 1; if (score > 0) { score--; cnt.textContent = score; minus(best); } }
          speedK = Math.max(0.6, speedK * 0.9);
          if (missed >= DEFLATE_FROM && !best.boing) {
            /* the air goes out first, then the narrator names the sign, or the sound would cover the name */
            best.gone = true; best.air = 0; best.turn = Math.random() < 0.5 ? -1 : 1;
            best.el.classList.remove('is-boing'); best.el.classList.add('is-deflate');
            deflateSound();
            if (o.voice && best.say) sayLater = setTimeout(function () { if (!over) o.voice(best.say); }, DEFLATE * 1000);
            return;
          }
          best.boing = 0.45;
          best.el.classList.remove('is-boing'); void best.el.offsetWidth; best.el.classList.add('is-boing');
          boingSound();
          if (o.voice && best.say) o.voice(best.say);
        }
      }
      function where(e) { var q = field.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; }
      field.addEventListener('pointerdown', function (e) { var p = where(e); hit(p[0], p[1]); });
      field.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') ptr = where(e); });
      field.addEventListener('pointerleave', function () { ptr = null; });
      /* whirls in loops up and away, getting smaller; for those who asked for less motion it only shrinks */
      function deflate(b, dt) {
        b.air += dt;
        var k = Math.min(1, b.air / (DEFLATE * 1.25)), small = 1 - 0.75 * k, a = b.turn * b.air * 11, spin = 0;
        if (!o.reduce) {
          b.x += (Math.cos(a) * R * 9 + b.turn * R * 2) * dt; b.y += (Math.sin(a) * R * 7 - R * 7 * k) * dt;
          b.x = Math.max(R * 0.5, Math.min(W - R * 0.5, b.x));
          spin = b.turn * b.air * 430;
        }
        b.el.style.opacity = k > 0.8 ? (1 - k) * 5 : 1;
        b.el.style.transform = 'translate(' + (b.x - R) + 'px,' + (b.y - R) + 'px) rotate(' + spin.toFixed(0) + 'deg) scale(' + (small * (1 + 0.1 * Math.sin(b.air * 55))).toFixed(2) + ',' + small.toFixed(2) + ')';
        if (k >= 1 && b.el.parentNode) b.el.parentNode.removeChild(b.el);
      }
      function step(now) {
        if (over) return;
        var dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (document.hidden) dt = 0;
        var el = (now - t0) / 1000;
        bar.style.width = Math.max(0, 100 - 100 * el / o.secs) + '%';
        if (el >= o.secs) { end(false); return; }
        spawnIn -= dt;
        var alive = list.filter(function (b) { return !b.gone; }).length;
        if (spawnIn <= 0 && alive < o.max) { spawn(); spawnIn = 0.55 + Math.random() * 0.6; }
        var rise = H / (o.rise || 7) * speedK * (o.reduce ? 0.7 : 1);
        list.forEach(function (b) {
          if (b.air != null) { if (b.el.parentNode) deflate(b, dt); return; }
          if (b.gone) return;
          /* dodging the mouse: only the wrong balloons, and only when the parent switched it on */
          if (o.dodge && ptr && !b.ok) {
            var dx = b.x - ptr[0], dy = b.y - ptr[1], d = Math.hypot(dx, dy), zone = R * 2.6;
            if (d < zone && d > 1) { var f = (1 - d / zone) * R * 60 * dt; b.vx += dx / d * f; b.vy += dy / d * f; }
          }
          b.vx *= Math.max(0, 1 - 2.2 * dt);
          b.vy += (-rise - b.vy) * Math.min(1, 1.6 * dt);
          b.x += (b.vx + Math.sin(now / 900 + b.ph) * R * 0.35) * dt;
          b.y += b.vy * dt;
          if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.7; }
          if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.7; }
          if (b.y > H + R * 1.3) { b.y = H + R * 1.3; b.vy = -Math.abs(b.vy) * 0.5; }
          if (b.y < -R * 1.3) { b.gone = true; if (b.ok) escaped++; if (b.el.parentNode) b.el.parentNode.removeChild(b.el); return; }
          b.boing = Math.max(0, b.boing - dt);
          b.el.style.transform = 'translate(' + (b.x - R) + 'px,' + (b.y - R) + 'px) rotate(' + (b.vx / (R * 14) * 18).toFixed(1) + 'deg)';
        });
        list = list.filter(function (b) { return !b.gone || b.el.parentNode; });
        raf = requestAnimationFrame(step);
      }
      function end(full) {
        if (over) return;
        over = true; cancelAnimationFrame(raf); clearTimeout(sayLater);
        window.removeEventListener('resize', size);
        var res = { score: score, popped: popped, missed: missed, wrong: wrong, escaped: escaped, full: full };
        /* the game may give a prize for a full set of balloons: a thing for the hero (2.31) */
        var rw = o.reward ? o.reward(res) : null;
        var card = document.createElement('div');
        card.className = 'bl-end';
        card.innerHTML = '<p class="bl-big">🎈 ' + score + '</p><p>' + o.doneText(res) + '</p>' + (rw ? rw.html : '') +
          '<button type="button" class="go bl-next">' + o.nextLabel + '</button>';
        box.querySelector('.bl-win').appendChild(card);
        if (rw && rw.paint) rw.paint(card);
        if (o.voice) o.voice(o.doneText(res) + (rw && rw.say ? ' ' + rw.say : ''));
        card.querySelector('.bl-next').addEventListener('click', function () { close(res); });
      }
      function close(res) {
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve(res);
      }
      if (o.again) box.querySelector('.bl-again').addEventListener('click', function () { if (!over) o.voice(o.again); });
      box.querySelector('.bl-close').addEventListener('click', function () {
        if (!over) { over = true; cancelAnimationFrame(raf); clearTimeout(sayLater); window.removeEventListener('resize', size); }
        close({ score: score, popped: popped, missed: missed, wrong: wrong, escaped: escaped, full: false, closed: true });
      });
      /* the sky is not empty at the start: a few balloons are already on their way up */
      for (var k = 0; k < Math.min(3, o.max - 1); k++) spawn(H * (0.35 + 0.18 * k) + Math.random() * R);
      if (o.voice && o.say) o.voice(o.say);
      raf = requestAnimationFrame(function (n) { last = n; step(n); });
    });
  }
  return { open: open };
})();
