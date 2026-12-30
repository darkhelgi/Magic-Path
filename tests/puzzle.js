// The puzzle for the youngest: the rules of growing, the cuts, then a child of three or four puts puzzles together with a finger and with taps.
// node tests/puzzle.js dist/index.html ru 3 shots/puzzle [width] [height] [parts]
//   parts: start with so many parts (3–10; by default 3, from five years on 6); WALK=1: the puzzle is met on the path
const { chromium } = require('playwright'), assert = require('assert');
const R = require('../src/js/079_puzzle.js');

/* ---------- rules ---------- */
const play = (n, times, hint) => { const r = R.fix({ n }); let to = 0; times.forEach((s, i) => { to = R.note(r, { secs: s, hints: hint && hint[i] || 0, done: s > 0 }) || to; }); return [r.n, to]; };
assert.deepEqual(play(4, [60, 55, 48, 41]), [4, 0], 'four puzzles are too few');
assert.deepEqual(play(4, [60, 55, 48, 41, 36]), [5, 1], 'quicker over five: one more part');
assert.deepEqual(play(4, [60, 62, 58, 61, 60]), [4, 0], 'no change over five: stay');
assert.deepEqual(play(4, [36, 41, 48, 55, 60]), [4, 0], 'slower: stay');
assert.deepEqual(play(4, [60, 62, 58, 61, 60, 59, 61, 60, 62, 60]), [5, 1], 'steady over ten: one more part');
assert.deepEqual(play(4, [12, 13, 12, 13, 12]), [5, 1], 'quick already');
assert.deepEqual(play(4, [60, 55, 48, 41, 36], [0, 0, 0, 0, 1]), [4, 0], 'a hint in the last one: stay');
assert.deepEqual(play(5, [90, 0, 0, 0]), [4, -1], 'given up three times: one less');
assert.deepEqual(play(3, [0, 0, 0, 0]), [3, 0], 'never under three');
assert.deepEqual(play(10, [60, 50, 40, 30, 20, 15]), [10, 0], 'never over ten');
assert(Math.abs(R.gain([50, 200, 40, 35, 30]) - R.gain([50, 45, 40, 35, 30])) < 0.25, 'one odd puzzle changes little');
Object.keys(R.CUTS).forEach(n => R.CUTS[n].forEach(rows => { assert.equal(rows.reduce((a, b) => a + b), +n); assert.equal(R.pieces(rows).length, +n); }));

(async () => {
  const [file, lang, age, out, width, height, parts] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) } });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); /* a window over the whole screen cannot be turned */
    window.TROPINKA_PUZZLE_P = 1; window.TROPINKA_SCALES_P = 0; window.TROPINKA_BALLOONS_P = 0; window.__said = [];
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(1500);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'כפיר' : 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(500);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(800);
  await p.evaluate(n => {
    const open = Puzzle.open, next = Puzzle.next;
    Puzzle.next = (rec, ...a) => { if (n) { rec.n = n; n = 0; } window.__rec = rec; return next(rec, ...a); };
    Puzzle.open = o => { window.__rows = o.puzzle.rows; window.__pic = o.puzzle.pic.id; return open(o); };
  }, +(parts || 0));
  const shot = n => out && p.screenshot({ path: out + '-' + n + '.png' });
  const look = () => p.evaluate(() => {
    const B = document.querySelector('.pz-board').getBoundingClientRect(), W = document.querySelector('.pz-win').getBoundingClientRect(), rows = window.__rows, cells = [];
    rows.forEach((k, i) => { for (let j = 0; j < k; j++) cells.push([B.x + B.width * (j + 0.5) / k, B.y + B.height * (i + 0.5) / rows.length]); });
    const part = [...document.querySelectorAll('.pz-part')].map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, in: e.classList.contains('is-in'), out: r.x < W.x - 9 || r.y < W.y - 9 || r.right > W.right + 9 || r.bottom > W.bottom + 9 }; });
    return { cells, part, hint: !!document.querySelector('.is-hint'), end: !!document.querySelector('.pz-end'), sample: !!document.querySelector('.pz-sample') };
  });
  const drag = async (a, c) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + c[0]) / 2, (a.y + c[1]) / 2, { steps: 4 }); await p.mouse.move(c[0], c[1], { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(550); };
  const ready = async () => { await p.waitForSelector('.pz-box.is-ready'); await p.waitForTimeout(700); };

  const solve = async (n, how) => {
    await ready();
    let s = await look();
    if (s.part.length !== n) bad.push('parts: ' + s.part.length + ' instead of ' + n);
    if (s.sample !== (n >= 6)) bad.push('the sample picture');
    s.part.forEach((q, i) => { if (q.out) bad.push('part ' + i + ' of ' + n + ' sticks out'); if (Math.min(q.w, q.h) < 40) bad.push('part ' + i + ' of ' + n + ' is small: ' + Math.round(q.w) + '×' + Math.round(q.h)); });
    if (how === 'first') {
      /* a wrong place: the part goes back; after three misses its place lights up */
      const wrong = s.cells[n - 1];
      await drag(s.part[0], wrong);
      const t = await look(); if (t.part[0].in || Math.abs(t.part[0].x - s.part[0].x) > 3) bad.push('a wrong part did not go back');
      if (t.hint) bad.push('the hint came too early');
      await drag(s.part[0], wrong); await drag(s.part[0], wrong); if (!(await look()).hint) bad.push('no hint after three misses');
      await shot(n + '-hint');
      /* the window turns while the puzzle is open */
      const v = p.viewportSize(); await p.setViewportSize({ width: v.height, height: v.width }); await p.waitForTimeout(500); await shot(n + '-turned');
      if ((await look()).part.some(q => q.out)) bad.push('a part sticks out after the turn');
      await p.setViewportSize(v); await p.waitForTimeout(500);
    }
    for (let i = 0; i < n; i++) {
      s = await look();
      if (how === 'tap') { await p.mouse.click(s.part[i].x, s.part[i].y); await p.waitForTimeout(80); await p.mouse.click(...s.cells[i]); await p.waitForTimeout(300); }
      else await drag(s.part[i], [s.cells[i][0] + 12, s.cells[i][1] - 10]);
      if (!(await look()).part[i].in) bad.push('part ' + i + ' of ' + n + ' did not stay');
      if (i === Math.floor(n / 2) - 1) await shot(n + '-half');
    }
    await p.waitForSelector('.pz-end', { timeout: 4000 }); await p.waitForTimeout(700);
  };

  if (process.env.WALK) {
    await p.click('#btn-go'); await p.waitForTimeout(1500);
    for (let i = 0; i < 200 && !(await p.$('.pz-box')); i++) {
      if (await p.$('.tl-close')) { await p.click('.tl-close'); continue; }
      if (await p.$('#sbox')) { for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[k % bs.length].click(); await p.waitForTimeout(150); } }
      const a = await p.$$('.answer:not([disabled]):not([hidden])');
      if (a.length) await a[0].click().catch(() => {}); else { const r = await p.$('.road'); if (r) await r.click(); }
      await p.waitForTimeout(400);
    }
    await solve(+(parts || 3), 'drag'); await shot('path-end');
    if (await p.$('.pz-stop')) bad.push('a second button on the path');
    await p.click('.pz-next'); await p.waitForTimeout(900);
    if (await p.$('.pz-box') || await p.evaluate(() => document.getElementById('app').dataset.phase) !== 'play') bad.push('the path did not go on');
  } else {
    await shot('start');
    let n = +(parts || (+age >= 5 ? 6 : 3)), many = parts && +parts >= 10 ? 1 : 5;
    await p.click('#btn-games'); await p.click('#btn-puzzle');
    for (let k = 0; k < many; k++) {
      await solve(n, k === 0 ? 'first' : k % 2 ? 'tap' : 'drag');
      const rec = await p.evaluate(() => __rec);
      if (rec.g !== k + 1) bad.push('finished: ' + rec.g + ' instead of ' + (k + 1));
      if (k === 0 && rec.t[0][1] !== 1) bad.push('hints written down: ' + rec.t[0][1]);
      await shot(n + '-end' + k);
      if (k === 4 && !(rec.n === n + 1 && rec.t.length === 0 && rec.was[n])) bad.push('no step up after five quick puzzles: ' + JSON.stringify(rec));
      if (k < 4) { if (!await p.$('.pz-stop')) bad.push('no way to stop'); if (k < many - 1) await p.click('.pz-next'); else await p.click('.pz-stop'); }
    }
    if (many === 5) {
      const seen = await p.evaluate(() => __rec.seen); if (new Set(seen).size !== 5) bad.push('a picture came twice');
      if (await p.$('.pz-stop')) bad.push('a sixth puzzle is offered');
      await p.click('.pz-next'); await p.waitForTimeout(500);
      await p.click('#btn-puzzle'); await p.waitForTimeout(500);
      if (await p.$('.pz-box')) bad.push('a sixth puzzle opened');
      if (!await p.isVisible('#idle-note')) bad.push('no word about tomorrow');
      await shot('rest');
      const kept = await p.evaluate(() => { const r = Saves.read(); return r.data[r.current].puzzle; });
      if (!kept || kept.g !== 5) bad.push('not saved');
    }
    if (await p.evaluate(() => document.querySelector('.pz-box') || document.getElementById('app').dataset.phase !== 'rating' || !document.querySelector('.games'))) bad.push('the page of mini-games did not come back');
  }
  const said = await p.evaluate(() => window.__said.slice(0, 20));
  if (lang === 'he' && said.some(t => /[а-яё]/i.test(t))) bad.push('Russian speech in Hebrew');
  /* since 3.12 the narrator reads every phrase of the puzzles, the voice of the device only what has no recording */
  const own = R.lines(lang).join(' '), device = await p.evaluate(() => window.__said); device.filter(t => own.indexOf(t) >= 0).forEach(t => bad.push('the device reads: ' + t));
  console.log(JSON.stringify({ errs, bad, said }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
