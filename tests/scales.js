// The chest on the scales (2.45): a child of the given age meets the locked chest, makes the pan too heavy, takes the weight off, then finds the exact weight by itself.
// Checks that the beam leans the right way, the chest opens only on the exact weight, and the path goes on.
// node tests/scales.js dist/index.html ru 7 shots/scales [level] [width] [height] [drag]
// The chest is called at once; with WALK=1 the child walks the path to it (ages 3–5: no monster on the way at 3 and 4).
const { chromium } = require('playwright');
(async () => {
  const [file, lang, age, out, level, width, height, how] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    window.TROPINKA_SCALES_P = 1; window.TROPINKA_POTION_P = 0; window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_GEO_P = 0; window.__said = [];
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(1500);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'כפיר' : 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(500);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(800);
  if (+level > 1) await p.evaluate(l => { const m = Scales.make; Scales.make = (st, max, lv, r) => m(st, st < 3 ? [0, 0, 7, 10][l] || 5 : 5 + 5 * l, l, r); }, +level);
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  if (!process.env.WALK) await p.evaluate(() => ZL_scales());
  for (let i = 0; i < 300 && !(await p.$('.sc-field')); i++) {
    if (await p.$('.bl-close, .tl-close')) { await p.click('.bl-close, .tl-close'); continue; }
    if (await p.$('#sbox')) { for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[k % bs.length].click(); await p.waitForTimeout(150); } }
    const a = await p.$$('.answer:not([disabled]):not([hidden])');
    if (a.length) await a[0].click().catch(() => {}); else { const r = await p.$('.road'); if (r) await r.click(); }
    await p.waitForTimeout(400);
  }
  await p.waitForTimeout(1800);
  await p.screenshot({ path: out + '-open.png' });
  const state = () => p.evaluate(() => {
    const vals = q => [...document.querySelectorAll(q)].map(e => +e.dataset.v), sum = a => a.reduce((x, y) => x + y, 0);
    const y = s => new DOMPoint(0, 0).matrixTransform(document.querySelector('[data-pan="' + s + '"]').getCTM()).y;
    return { left: sum(vals('[data-pan="left"] .sc-item')), right: sum(vals('[data-pan="right"] .sc-item')), shelf: vals('.sc-shelf .sc-item'),
      on: vals('[data-pan="right"] .sc-item:not(.is-lock)'), dy: Math.round(y('right') - y('left')), open: !!document.querySelector('.sc-svg.is-open') };
  });
  const centre = sel => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.6]; }, sel);
  const put = async v => {
    const c = await centre('.sc-shelf .sc-item[data-v="' + v + '"]');
    if (how !== 'drag') return p.mouse.click(c[0], c[1]);
    const t = await centre('[data-pan="right"]');
    await p.mouse.move(c[0], c[1]); await p.mouse.down(); await p.mouse.move((c[0] + t[0]) / 2, (c[1] + t[1]) / 2, { steps: 6 }); await p.mouse.move(t[0], t[1], { steps: 6 }); await p.mouse.up();
  };
  const bad = [], start = await state(), log = [start];
  const title = await p.textContent('.sc-title');
  if (!(start.dy < 0)) bad.push('the heavy left pan is not lower');
  // too heavy on purpose: the biggest weights first
  for (let i = 0; i < 12; i++) {
    const s = await state(); if (s.right > s.left) break;
    const set = s.shelf.filter(v => s.right + v !== s.left).sort((x, y) => y - x);
    if (!set.length) break;
    // things weigh one each: only the last one tips the pan, so the exact count is passed in one go
    if (s.right + set[0] === s.left) break;
    await put(set[0]); await p.waitForTimeout(500);
  }
  await p.waitForTimeout(1500);
  const heavy = await state(); log.push(heavy);
  if (heavy.right > heavy.left && !(heavy.dy > 0)) bad.push('the too heavy pan is not lower');
  if (heavy.open) bad.push('opened on a wrong weight');
  await p.screenshot({ path: out + '-heavy.png' });
  // take the child's weights off again
  for (let i = 0; i < 12 && (await state()).on.length; i++) { const c = await centre('[data-pan="right"] .sc-item:not(.is-lock)'); await p.mouse.click(c[0], c[1]); await p.waitForTimeout(500); }
  await p.waitForTimeout(700);
  const clean = await state();
  if (clean.shelf.length !== start.shelf.length) bad.push('a weight did not come back to the shelf');
  // the exact weight
  const plan = (set, n) => n === 0 ? [] : !set.length || n < 0 ? null : (r => r ? [set[0]].concat(r) : plan(set.slice(1), n))(plan(set.slice(1), n - set[0]));
  const need = plan(clean.shelf, clean.left - clean.right);
  for (const v of need) { if ((await state()).open) bad.push('opened too early'); await put(v); await p.waitForTimeout(450); }
  await p.waitForTimeout(750); await p.screenshot({ path: out + '-even.png' });
  await p.waitForSelector('.sc-end', { timeout: 6000 }).catch(() => bad.push('the chest did not open'));
  await p.waitForTimeout(1500);
  const end = await state(); log.push(end);
  if (Math.abs(end.dy) > 2) bad.push('the pans are not level: ' + end.dy);
  await p.screenshot({ path: out + '-end.png' });
  const eq = await p.textContent('.sc-eq'), prize = await p.textContent('.sc-end');
  const said = await p.evaluate(() => window.__said.slice(-12));
  await p.click('.sc-next'); await p.waitForTimeout(900);
  const after = await p.evaluate(() => ({ box: !!document.querySelector('.sc-box'), phase: document.getElementById('app').getAttribute('data-phase') }));
  if (after.box || after.phase !== 'play') bad.push('the path did not go on');
  console.log(JSON.stringify({ errs, bad, title, log, need, eq, prize, after, said }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
