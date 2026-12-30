// The count of the balloon game (3.18): a wrong balloon takes one point off, never below zero; a second tap on a balloon
// that is still bouncing is the same mistake; the set is full at the goal.
// node tests/score.js dist/index.html ru [shots/score]   (or he)
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: lang === 'he' ? 'he-IL' : 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = [], steps = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  await p.evaluate(() => {
    window.__res = null;
    Balloons.open({ title: 'א', say: '', make: ok => ({ label: ok ? 'א' : 'בּ' }), goal: 6, secs: 60, max: 7, rise: 9, share: 0.5,
      muted: () => true, doneText: n => String(n), nextLabel: '>', closeLabel: 'x' }).then(r => { window.__res = r; });
  });
  const count = () => p.evaluate(() => +document.querySelector('.bl-count b').textContent);
  /* the middle of a balloon that is well inside the field and not covered by another one */
  const at = sel => p.evaluate(sel => {
    const f = document.querySelector('.bl-field').getBoundingClientRect(), mid = e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height * .43, q.width]; };
    const all = Array.from(document.querySelectorAll('.balloon:not(.is-pop)'));
    const e = all.find(e => { const m = mid(e); return e.matches(sel) && m[1] > f.top + 60 && m[1] < f.bottom - 60 && all.every(o => o === e || Math.hypot(mid(o)[0] - m[0], mid(o)[1] - m[1]) > m[2] * .7); });
    return e ? mid(e) : null;
  }, sel);
  const tap = async (ok, want, twice) => {
    let m = null;
    for (let i = 0; i < 80 && !m; i++) { m = await at(ok ? '[data-ok]' : ':not([data-ok]):not(.is-boing)'); if (!m) await p.waitForTimeout(100); }
    if (!m) { bad.push('no balloon to tap'); return; }
    await p.mouse.click(m[0], m[1]); if (twice) await p.mouse.click(m[0], m[1]);
    const got = await count(); steps.push((ok ? '+' : '-') + got);
    if (got !== want) bad.push((ok ? 'right' : 'wrong') + ' balloon: ' + got + ' instead of ' + want);
  };
  await tap(false, 0);
  for (let i = 1; i <= 5; i++) await tap(true, i);
  await tap(false, 4, true);
  if (out) { await p.waitForTimeout(150); await p.screenshot({ path: out + '.png' }); }
  await tap(true, 5);
  if (await p.$('.bl-end')) bad.push('ended before the goal');
  await tap(true, 6);
  await p.waitForTimeout(300);
  if (!(await p.$('.bl-end'))) bad.push('did not end at the goal'); else await p.click('.bl-next');
  await p.waitForTimeout(200);
  const res = await p.evaluate(() => window.__res);
  if (!res || !res.full || res.score !== 6 || res.popped !== 7 || res.missed !== 2) bad.push('result ' + JSON.stringify(res));
  console.log(JSON.stringify({ errs, bad, steps, res }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
