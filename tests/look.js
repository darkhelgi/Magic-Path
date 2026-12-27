// Tasks for the youngest (2.31): plays a 3- or 4-year-old's paths with random answers and takes a screenshot
// of every new kind of question. node tests/look.js dist/index.html ru 3 shots/look
const { chromium } = require('playwright'), buildShape = require('./build_shape');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2);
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
  const seen = {}; let answered = 0;
  for (let i = 0; i < 300 && answered < 60; i++) {
    if (await p.$('.bl-close, .tl-close')) { await p.click('.bl-close, .tl-close'); await p.waitForTimeout(500); continue; }
    const q = await p.evaluate(() => { const e = document.querySelector('.question'); const a = document.querySelectorAll('.answer:not([disabled])'); return e && a.length ? e.textContent : null; });
    if (q) {
      const k = q.replace(/[0-9]+/g, '#').split(' ').slice(0, 2).join(' ');
      if (!seen[k]) { seen[k] = q; await p.screenshot({ path: out + '-' + Object.keys(seen).length + '.png' }); }
      if (await buildShape(p)) { answered++; continue; }
      if (await p.$('#sbox')) { /* sorting: tap each thing, then a random basket, until all are in */
        for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[Math.floor(Math.random() * bs.length)].click(); await p.waitForTimeout(250); }
        answered++; await p.waitForTimeout(600); continue;
      }
      const a = await p.$$('.answer:not([disabled])'); await a[Math.floor(Math.random() * a.length)].click(); answered++;
      await p.waitForTimeout(300); continue;
    }
    const r = await p.$('.road'); if (r) { await r.click(); await p.waitForTimeout(1500); continue; }
    await p.waitForTimeout(400);
  }
  console.log(JSON.stringify({ errs, answered, kinds: Object.values(seen) }));
  await b.close();
})();
