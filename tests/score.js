// The count of the balloon game (3.20): a wrong balloon takes one point off, never below zero; a second tap on a balloon
// that is still bouncing is the same mistake; the set is full at the goal;
// from the fourth mistake on a wrong balloon deflates and is gone, and its sign is named after the sound (3.32).
// node tests/score.js dist/index.html ru [shots/score]   (or he)
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: lang === 'he' ? 'he-IL' : 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = [], steps = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  await p.evaluate(() => {
    window.__res = null; window.__said = []; window.__air = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { if (this.buffer.duration > 1) { const d = this.buffer.getChannelData(0); window.__air.push([+this.buffer.duration.toFixed(1), +Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length).toFixed(3)]); } return start.apply(this, arguments); };
    Balloons.open({ title: 'א', say: '', make: ok => ({ label: ok ? 'א' : 'בּ', say: ok ? 'right' : 'wrong' }), voice: t => window.__said.push([t, performance.now()]), goal: 6, secs: 60, max: 7, rise: 9, share: 0.5,
      muted: () => false, doneText: n => String(n), nextLabel: '>', closeLabel: 'x' }).then(r => { window.__res = r; });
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
  if (await p.$('.is-deflate')) bad.push('deflated too early');
  await tap(false, 4);
  if (await p.$('.is-deflate')) bad.push('deflated at the third mistake');
  for (const want of [3, 2]) {
    const n = await p.evaluate(() => window.__said.length), t = await p.evaluate(() => performance.now());
    await tap(false, want, true); /* the second tap meets a balloon that is already gone */
    if ((await p.$$('.is-deflate')).length !== 1) bad.push('no deflating at mistake ' + (7 - want));
    await p.waitForTimeout(350); if (out) await p.screenshot({ path: out + '-deflate.png' });
    await p.waitForTimeout(2000);
    if (await p.$('.is-deflate')) bad.push('the deflated balloon stays');
    const said = (await p.evaluate(() => window.__said)).slice(n);
    if (said.length !== 1 || said[0][0] !== 'wrong' || said[0][1] - t < 1600) bad.push('the name of the deflated one ' + JSON.stringify(said));
  }
  for (const want of [3, 4, 5]) await tap(true, want);
  if (await p.$('.bl-end')) bad.push('ended before the goal');
  await tap(true, 6);
  await p.waitForTimeout(300);
  if (!(await p.$('.bl-end'))) bad.push('did not end at the goal'); else await p.click('.bl-next');
  await p.waitForTimeout(200);
  const res = await p.evaluate(() => window.__res);
  if (!res || !res.full || res.score !== 6 || res.popped !== 10 || res.missed !== 5) bad.push('result ' + JSON.stringify(res));
  const air = await p.evaluate(() => window.__air);
  if (air.length !== 2 || air.some(x => x[0] < 1.6 || x[1] < 0.02 || x[1] > 0.08)) bad.push('the recording was not played quietly twice');
  console.log(JSON.stringify({ errs, bad, steps, res, air }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
