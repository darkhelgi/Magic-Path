// Tasks for the youngest (2.31): plays a 3- or 4-year-old's paths with random answers and takes a screenshot
// of every new kind of question. node tests/look.js dist/index.html ru 3 shots/look
const { chromium } = require('playwright');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  const seen = {}; let answered = 0;
  for (let i = 0; i < 300 && answered < 60; i++) {
    if (await p.$('.bl-close')) { await p.click('.bl-close'); await p.waitForTimeout(500); continue; }
    const q = await p.evaluate(() => { const e = document.querySelector('.question'); const a = document.querySelectorAll('.answer:not([disabled])'); return e && a.length ? e.textContent : null; });
    if (q) {
      const k = q.replace(/[0-9]+/g, '#').split(' ').slice(0, 2).join(' ');
      if (!seen[k]) { seen[k] = q; await p.screenshot({ path: out + '-' + Object.keys(seen).length + '.png' }); }
      const a = await p.$$('.answer:not([disabled])'); await a[Math.floor(Math.random() * a.length)].click(); answered++;
      await p.waitForTimeout(300); continue;
    }
    const r = await p.$('.road'); if (r) { await r.click(); await p.waitForTimeout(1500); continue; }
    await p.waitForTimeout(400);
  }
  console.log(JSON.stringify({ errs, answered, kinds: Object.values(seen) }));
  await b.close();
})();
