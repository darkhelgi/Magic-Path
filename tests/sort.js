// Sorting into baskets (2.32): plays a 3- or 4-year-old's path until a sorting task comes, then sorts it.
// mode drag: one wrong drag first, then every thing dragged into its basket; mode tap: tap a thing, then its basket.
// node tests/sort.js dist/index.html ru 3 drag shots/sort
const { chromium } = require('playwright'), buildShape = require('./build_shape');
(async () => {
  const [file, lang, age, mode, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  const center = async el => { const r = await el.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const res = { errs, sorted: 0, question: null, feedback: null, wrongBack: null };
  for (let i = 0; i < 400 && res.sorted < 2; i++) {
    if (await p.$('.bl-close, .tl-close')) { await p.click('.bl-close, .tl-close'); await p.waitForTimeout(500); continue; }
    if (await p.$('#sbox .sitem:not(.is-in)') && await p.evaluate(() => document.querySelector('.answer') && !document.querySelector('.answer').disabled)) {
      res.question = await p.textContent('.question');
      if (!res.sorted) await p.screenshot({ path: out + '-1.png' });
      let first = true;
      while (await p.$('#sbox .sitem:not(.is-in)')) {
        const it = await p.$('#sbox .sitem:not(.is-in)'), want = await it.getAttribute('data-bin');
        const bin = await p.$(first && mode === 'drag' ? '.sbin:not([data-bin="' + want + '"])' : '.sbin[data-bin="' + want + '"]');
        const [x0, y0] = await center(it), [x1, y1] = await center(bin);
        if (mode === 'tap') { await it.click(); await p.waitForTimeout(150); await bin.click(); }
        else { await p.mouse.move(x0, y0); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8); await p.mouse.up(); }
        await p.waitForTimeout(500);
        if (first && mode === 'drag') res.wrongBack = await it.evaluate(e => !e.classList.contains('is-in') && e.parentElement.classList.contains('sitems'));
        first = false;
      }
      await p.waitForTimeout(700);
      res.feedback = await p.textContent('#feedback');
      res.fbBottom = await p.evaluate(() => Math.round(document.getElementById('feedback').getBoundingClientRect().bottom));
      if (!res.sorted) await p.screenshot({ path: out + '-2.png' });
      res.sorted++;
      res.tally = await p.evaluate(() => { try { return JSON.stringify(Object.keys(localStorage).filter(k => /zl|tropinka/.test(k)).map(k => (localStorage[k].match(/"look:sort":\[[^\]]*\]/) || [''])[0]).filter(Boolean)); } catch (e) { return String(e); } });
      await p.waitForTimeout(3500); continue;
    }
    if (await buildShape(p)) continue;
    const a = await p.$$('.answer:not([disabled]):not([hidden])');
    if (a.length) { await a[Math.floor(Math.random() * a.length)].click(); await p.waitForTimeout(300); continue; }
    const r = await p.$('.road'); if (r) { await r.click(); await p.waitForTimeout(1500); continue; }
    await p.waitForTimeout(400);
  }
  console.log(JSON.stringify(res));
  await b.close();
})();
