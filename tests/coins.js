// Shekel coins (2.38): every example becomes a coin task (window.TROPINKA_COINS_P = 1); plays answers at random,
// checks that each coin total fits the level range and the right answer is among the buttons, and takes screenshots.
// node tests/coins.js dist/index.html ru 6 shots/coins
const { chromium } = require('playwright');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_GEO_P = 0; window.TROPINKA_COINS_P = 1; window.TROPINKA_BALLOONS_P = 0;
    const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  let coins = 0, shots = 0, answered = 0; const bad = [];
  for (let i = 0; i < 300 && answered < 25; i++) {
    if (await p.$('.bl-close, .tl-close')) { await p.click('.bl-close, .tl-close'); await p.waitForTimeout(500); continue; }
    const st = await p.evaluate(() => {
      const a = document.querySelectorAll('.answer:not([disabled])'); if (!a.length) return null;
      const c = [...document.querySelectorAll('.coins .coin')].map(e => +e.dataset.d);
      return { c, opts: [...a].map(e => e.dataset.v), q: document.querySelector('.question').textContent };
    });
    if (st) {
      if (st.c.length) {
        coins++;
        const sum = st.c.reduce((x, y) => x + y, 0);
        if (!st.opts.includes(String(sum)) || sum > 30) bad.push(st);
        if (shots < 2) { await p.screenshot({ path: out + '-q' + (++shots) + '.png' }); }
        const wrong = coins === 2; /* the second coin task is answered wrongly on purpose */
        const a = await p.$$('.answer:not([disabled])');
        let btn = null;
        for (const x of a) { const v = await x.getAttribute('data-v'); if ((v === String(sum)) !== wrong && !btn) btn = x; }
        await btn.click(); answered++;
        if (coins <= 3) { await p.waitForTimeout(500); await p.screenshot({ path: out + '-a' + coins + '.png' }); }
      } else if (await p.$('#sbox')) { /* sorting into baskets: tap each thing, then a basket */
        for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[0].click(); await p.waitForTimeout(200); }
        answered++;
      } else { const a = await p.$$('.answer:not([disabled])'); await a[0].click(); answered++; }
      await p.waitForTimeout(300); continue;
    }
    const r = await p.$('.road'); if (r) { await r.click(); await p.waitForTimeout(1500); continue; }
    await p.waitForTimeout(400);
  }
  console.log(JSON.stringify({ errs, answered, coins, bad }));
  await b.close();
})();
