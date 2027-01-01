// Find the rhyme: the words, the rules of growing, then a child listens to the pictures and ties them with a rope.
// node tests/rhyme.js dist/index.html ru 5 shots/rhyme [width] [height] [step]
//   step: start at this step (0–4; by default the one of the age); WALK=1: the game is met on the path; MUTE=1: without a sound
const { chromium } = require('playwright'), assert = require('assert');
const R = require('../src/js/079_rhyme.js');

/* ---------- words and rules ---------- */
const VOWELS = 'аеёиоуыэюя', deaf = { б: 'п', в: 'ф', г: 'к', д: 'т', ж: 'ш', з: 'с' }, open = { я: 'а', ё: 'о', ю: 'у', ы: 'и', е: 'э', э: 'э' };
/* how the rhyming part sounds: voiced consonants at the end and before a deaf one go deaf, the last unstressed о is а; ш and ж stay hard */
const sound = t => { let s = t.replace(/ь/g, '').replace(/цц/g, 'ц').split(''); s = s.map((c, i) => deaf[c] && (i === s.length - 1 || 'кптсшц'.includes(s[i + 1])) ? deaf[c] : c); s = s.map(c => open[c] || c); if (s.length > 2 && s[s.length - 1] === 'о') s[s.length - 1] = 'а'; return s.join(''); };
for (const lang of ['ru', 'he']) {
  const all = R.lines(lang), pics = new Set();
  all.forEach(q => {
    assert(q.words.length >= 2, 'a line of one word: ' + q.words[0].word);
    q.words.forEach(w => { pics.add(w.pic); assert(w.tail, w.word); assert.equal(q.words.filter(x => x.word === w.word).length, 1); if (lang === 'ru') assert(VOWELS.includes([...w.tail].find(c => VOWELS.includes(c))), w.word); });
    if (lang === 'ru') assert.equal(new Set(q.words.map(w => sound(w.tail))).size, 1, 'do not rhyme: ' + q.words.map(w => w.word + ' ' + sound(w.tail)).join(', '));
    else assert.equal(new Set(q.words.map(w => w.tail.normalize('NFD').replace(/[^\u05D0-\u05EA]/g, '').replace(/[ךםןףץ]/g, c => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }[c])).slice(1))).size <= 2, true);
  });
  const has = () => true, painted = p => !/^[a-z]+$/.test(p);
  for (const can of [has, painted]) for (let step = 0; step < R.STEPS.length; step++) for (let i = 0; i < 300; i++) {
    const rec = { l: step }, d = R.next(rec, lang, 3, can), [side, pairs] = R.STEPS[step], on = d.left.concat(d.right), tell = on.map(x => x.w.word).join(' ');
    assert.equal(d.left.length, side); assert.equal(d.right.length, side);
    let n = 0; d.left.forEach(a => d.right.forEach(b => { if (a.k === b.k) { n++; assert(a.pair && b.pair); } })); assert.equal(n, pairs, tell);
    [d.left, d.right].forEach(s => assert.equal(new Set(s.map(x => x.k)).size, side, 'two that rhyme on one side: ' + tell));
    on.forEach((a, i) => on.forEach((b, j) => { if (i < j) { assert(!R.alike(a.w.pic, b.w.pic), 'the same picture: ' + tell); const A = all.find(q => q.id === a.k), B = all.find(q => q.id === b.k); assert(A === B || !A.near.some(m => B.near.includes(m)), 'sounds near: ' + tell); } }));
    if (step < 2) { const v = {}; on.forEach(x => (v[x.v] = v[x.v] || new Set()).add(x.k)); assert(Object.values(v).every(s => s.size === 1), 'the same vowel at the first steps: ' + tell); }
    assert(on.every(x => can(x.w.pic)));
  }
}
{ /* the pictures do not come again at once */
  const rec = {}; let was = []; for (let i = 0; i < 6; i++) { const d = R.next(rec, 'ru', 3, p => !/^[a-z]+$/.test(p)), now = d.left.concat(d.right).map(x => x.w.word); assert(now.filter(w => was.includes(w)).length <= 1, 'again: ' + now); was = now; }
}
const go = (l, list) => { const r = { l }; const to = list.map(x => R.note(r, 3, { miss: x[0], hints: x[1] || 0 })); return [r.l, to.join()]; };
assert.deepEqual(go(2, [[0], [1]]), [3, '0,1'], 'two good games: harder');
assert.deepEqual(go(2, [[0], [3], [0]]), [2, '0,0,0'], 'one good game is not enough');
assert.deepEqual(go(2, [[9], [0, 2]]), [1, '0,-1'], 'two hard games: easier');
assert.deepEqual(go(0, [[9], [9]]), [0, '0,0']); assert.deepEqual(go(4, [[0], [0]]), [4, '0,0']);
assert.deepEqual([1, 2, 3, 4, 5].map(s => R.fix({}, s).l), [0, 1, 2, 2, 2], 'the first step goes by the age');

(async () => {
  const [file, lang, age, out, width, height, step] = process.argv.slice(2), he = lang === 'he';
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) } });
  const errs = [], bad = [], ok = (c, m) => { if (!c) bad.push(m); }; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('off'));
    window.TROPINKA_RHYME_P = 1; window.TROPINKA_SCALES_P = 0; window.TROPINKA_BALLOONS_P = 0; window.__said = [];
    const S = window.speechSynthesis; if (S) S.speak = u => { setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(1500);
  if (he && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', he ? 'כפיר' : 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(500);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(800);
  if (process.env.MUTE) await p.click('#btn-sound').catch(() => bad.push('no sound button'));
  await p.evaluate(n => {
    const open = Rhyme.open, next = Rhyme.next;
    Rhyme.next = (rec, ...a) => { if (n !== null) { rec.l = n; n = null; } window.__rec = rec; return next(rec, ...a); };
    Rhyme.open = o => { window.__z = o.puzzle; const v = o.voice; o.voice = t => { window.__said.push([].concat(t).join(' | ')); v(t); }; return open(o); };
  }, step === undefined ? null : +step);
  const shot = n => out && p.screenshot({ path: out + '-' + n + '.png' });
  const look = () => p.evaluate(() => {
    const W = document.querySelector('.ry-win').getBoundingClientRect(), z = window.__z;
    const cards = [...document.querySelectorAll('.ry-card')].map(e => { const r = e.getBoundingClientRect(), side = +e.dataset.side, x = (side ? z.right : z.left)[+e.dataset.i], w = e.querySelector('.ry-word'), q = w.getBoundingClientRect();
      return { side, k: x.k, pair: !!x.pair, word: x.w.word, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top, tied: e.classList.contains('is-tied'), hint: e.classList.contains('is-hint'),
        name: getComputedStyle(w).display !== 'none', cut: q.width > r.width - 4 || q.bottom > r.bottom + 1, painted: e.querySelector('img').naturalWidth > 0,
        out: r.left < W.left - 1 || r.right > W.right + 1 || r.top < W.top - 1 || r.bottom > W.bottom + 1 }; });
    return { cards, ropes: document.querySelectorAll('.ry-ropes g.is-tied').length, all: document.querySelectorAll('.ry-ropes g').length, dots: document.querySelectorAll('.ry-count i').length, on: document.querySelectorAll('.ry-count i.is-on').length,
      end: !!document.querySelector('.ry-end'), said: window.__said.slice() };
  });
  const drag = async (a, c) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + c.x) / 2, (a.y + c.y) / 2 + 5, { steps: 4 }); await p.mouse.move(c.x, c.y, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150); };
  const fits = (s, when) => {
    s.cards.forEach(c => { ok(!c.out, when + ': ' + c.word + ' sticks out'); ok(c.w >= 60, when + ': a small picture ' + Math.round(c.w)); ok(c.painted, 'no picture for ' + c.word); ok(!c.name || !c.cut, when + ': the word does not fit: ' + c.word); });
    s.cards.forEach((a, i) => s.cards.forEach((c, j) => { if (i < j && Math.abs(a.x - c.x) < a.w - 1 && Math.abs(a.y - c.y) < a.h - 1) bad.push(when + ': ' + a.word + ' lies over ' + c.word); }));
  };
  const little = +age <= 4, solve = async (l, first) => {
    await p.waitForSelector('.ry-box'); await p.waitForTimeout(900);
    const [side, pairs] = R.STEPS[l]; let s = await look();
    ok(s.cards.length === 2 * side && s.dots === pairs, 'step ' + l + ': ' + s.cards.length + ' pictures, ' + s.dots + ' rhymes'); fits(s, 'start');
    ok(s.cards.every(c => c.name === !!process.env.MUTE), 'words under the pictures at the start');
    await shot('step' + l + (first ? '' : '-again'));
    if (first) {
      /* every picture says its name and nothing else happens */
      for (const c of s.cards) { await p.mouse.click(c.x, c.y); await p.waitForTimeout(60); const t = await look(); ok(t.said[t.said.length - 1] === c.word, 'a tap on ' + c.word + ' said ' + t.said[t.said.length - 1]); ok(!t.all && !t.on, 'a tap tied something'); }
      const a = s.cards.find(c => !c.side && c.pair), no = s.cards.find(c => c.side && c.k !== a.k), same = s.cards.find(c => !c.side && c !== a);
      await drag(a, same); await p.waitForTimeout(500); s = await look(); ok(!s.all, 'a rope between two pictures of one side'); const n = s.said.length;
      await drag(a, no); s = await look(); ok(!s.on && /\|/.test(s.said[s.said.length - 1]) && s.said.length > n, 'a wrong line: ' + s.said[s.said.length - 1]);
      await p.waitForTimeout(500); ok(!(await look()).all, 'the wrong rope did not fall');
      await drag(a, no); await drag(a, no); await p.waitForTimeout(900); s = await look();
      const h = s.cards.filter(c => c.hint); ok(h.length === 2 && h[0].k === h[1].k, 'no hint after three wrong lines'); await shot('hint');
      const v = p.viewportSize(); await p.setViewportSize({ width: v.height, height: v.width }); await p.waitForTimeout(500); fits(await look(), 'turned'); await shot('turned'); await p.setViewportSize(v); await p.waitForTimeout(500);
    }
    for (let i = 0; i < pairs; i++) {
      s = await look(); const a = s.cards.filter(c => !c.side && c.pair && !c.tied)[0], c = s.cards.find(x => x.side && x.k === a.k);
      /* from either side, and not quite to the middle */
      const to = q => ({ x: q.x + q.w * 0.3, y: q.y - q.h * 0.3 });
      if (i % 2) await drag(c, to(a)); else await drag(a, to(c));
      s = await look(); ok(s.ropes === i + 1 && s.on === i + 1, a.word + ' and ' + c.word + ' are not tied');
      s.cards.filter(x => x.k === a.k).forEach(x => ok(x.name === (!little || !!process.env.MUTE), 'the word under a tied picture: ' + x.word));
      ok(s.said[s.said.length - 1].startsWith(a.word + ' | ' + c.word), 'said after the tie: ' + s.said[s.said.length - 1]);
      if (i === 1) await shot('step' + l + '-two');
    }
    await p.waitForSelector('.ry-end', { timeout: 5000 }); await p.waitForTimeout(500); s = await look(); fits(s, 'end');
    /* the pictures left over are named too, but stay without a rope */
    s.cards.filter(c => !c.pair).forEach(c => ok(!c.tied && c.name === (!little || !!process.env.MUTE), 'a left-over picture at the end: ' + c.word));
    await shot('step' + l + '-end' + (first ? '' : '-again'));
  };

  const l0 = step === undefined ? R.fix({}, +age <= 3 ? 1 : +age === 4 ? 2 : 3).l : +step;
  if (process.env.WALK) {
    await p.click('#btn-go'); await p.waitForTimeout(1500);
    for (let i = 0; i < 200 && !(await p.$('.ry-box')); i++) {
      if (await p.$('.tl-close')) { await p.click('.tl-close'); continue; }
      if (await p.$('#sbox')) { for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[k % bs.length].click(); await p.waitForTimeout(80); } }
      const a = await p.$$('.answer:not([disabled]):not([hidden])');
      if (a.length) await a[0].click().catch(() => {}); else { const r = await p.$('.road'); if (r) await r.click(); }
      await p.waitForTimeout(400);
    }
    await solve(l0, false); await shot('path-end');
    ok(!await p.$('.ry-stop'), 'a second button on the path');
    await p.click('.ry-next'); await p.waitForTimeout(900);
    ok(!await p.$('.ry-box') && await p.evaluate(() => document.getElementById('app').dataset.phase) === 'play', 'the path did not go on');
  } else {
    await p.click('#btn-games'); await p.waitForTimeout(400); await shot('games'); await p.click('[data-game="rhyme"]');
    await solve(l0, true); let l = l0;
    for (let k = 1; k < 5; k++) { await p.click('.ry-next'); await p.waitForTimeout(300); l = await p.evaluate(() => __rec.l); await solve(l, false); }
    ok(await p.evaluate(() => __rec.g) === 5, 'five games are not written down'); ok(await p.evaluate(() => __rec.l) === Math.min(4, l0 + 2), 'the step after a hard game and four good ones: ' + await p.evaluate(() => __rec.l));
    ok(!await p.$('.ry-stop'), 'a sixth game is offered');
    await p.click('.ry-next'); await p.waitForTimeout(500); await p.click('[data-game="rhyme"]'); await p.waitForTimeout(500);
    ok(!await p.$('.ry-box'), 'a sixth game opened'); ok(await p.isVisible('#idle-note'), 'no word about tomorrow');
    const kept = await p.evaluate(() => { const r = Saves.read(); return r.data[r.current].rhyme; }); ok(kept && kept.g === 5, 'not saved');
  }
  const said = await p.evaluate(() => window.__said); if (he) ok(!said.some(t => /[а-яё]/i.test(t)), 'Russian speech in Hebrew');
  console.log(JSON.stringify({ errs, bad, said: said.slice(0, 3) }));
  await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})();
