// "Pop the balloon" (2.30): walks the path of a child of the given age until the balloons come,
// pops the right balloons, taps a wrong one and checks that it bounced instead of popping.
// node tests/balloons.js dist/index.html ru 3 shots/bl
// Balloons come on about every second path (the start-screen button is gone since 2.43), forced here with
// window.TROPINKA_BALLOONS_P = 1); a full set brings a thing only sometimes. "said" lists what the narrator spoke.
const { chromium } = require('playwright'), buildShape = require('./build_shape');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_GEO_P = 0;
    window.TROPINKA_BALLOONS_P = 1; window.__said = [];
    try { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { window.__said.push(u.text); return sp(u); }; } catch (e) {}
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'כפיר' : 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(500);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(800);
  const button = !!(await p.$('#btn-balloons'));
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  for (let i = 0; i < 200 && !(await p.$('.bl-field')); i++) {
    if (await buildShape(p)) continue;
    const a = await p.$$('.answer:not([disabled])');
    const shape = await p.$('.sitem:not(.is-in)');
      if (shape && await shape.isVisible()) {
        const q = await shape.boundingBox(), bin = await shape.getAttribute('data-bin');
        await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(150);
        await p.click('.sbin[data-bin="' + bin + '"]');
      } else if (a.length && await a[0].isVisible()) await a[0].click(); else { const r = await p.$('.road'); if (r) await r.click(); }
    await p.waitForTimeout(400);
  }
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '-open.png' });
  const title = await p.textContent('.bl-title');
  // tap a wrong balloon: it must stay and move away
  let wrong = null;
  for (let k = 0; k < 30 && !wrong; k++) { if (k) await p.waitForTimeout(200); wrong = await p.evaluate(() => {
    const f = document.querySelector('.bl-field').getBoundingClientRect();
    const w = Array.from(document.querySelectorAll('.balloon:not([data-ok])')).find(e => { const q = e.getBoundingClientRect(); return q.top > f.top + 20 && q.bottom < f.bottom - 20; });
    if (!w) return null;
    const q = w.getBoundingClientRect(); w.id = 'probe';
    return [q.x + q.width / 2, q.y + q.height * 0.43];
  }); }
  let bounced = null;
  if (wrong) {
    await p.mouse.click(wrong[0] + 6, wrong[1] + 6);
    await p.waitForTimeout(120);
    await p.screenshot({ path: out + '-boing.png' });
    await p.waitForTimeout(300);
    bounced = await p.evaluate(([x, y]) => { const e = document.getElementById('probe'); if (!e) return 'gone'; const q = e.getBoundingClientRect(); return { stays: e.isConnected, moved: Math.round(Math.hypot(q.x + q.width / 2 - x, q.y + q.height * 0.43 - y)), boing: e.classList.contains('is-boing') }; }, wrong);
  }
  // pop right balloons until the end card shows
  let clicks = 0;
  for (let i = 0; i < 400 && !(await p.$('.bl-end')); i++) {
    const t = await p.evaluate(() => {
      const f = document.querySelector('.bl-field'); if (!f) return null; const fr = f.getBoundingClientRect();
      const e = Array.from(document.querySelectorAll('.balloon[data-ok]:not(.is-pop)')).find(e => { const q = e.getBoundingClientRect(); return q.top > fr.top && q.top + q.height * 0.43 < fr.bottom - 5; });
      if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height * 0.43];
    });
    if (t) { await p.mouse.click(t[0], t[1]); clicks++; }
    await p.waitForTimeout(t ? 150 : 250);
  }
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '-end.png' });
  const endText = await p.textContent('.bl-end').catch(() => null);
  const prize = !!(await p.$('.bl-prize canvas'));
  const said = await p.evaluate(() => window.__said.slice());
  await p.click('.bl-next'); await p.waitForTimeout(800);
  const after = await p.evaluate(() => ({ box: !!document.querySelector('.bl-box'), phase: document.getElementById('app').getAttribute('data-phase') }));
  console.log(JSON.stringify({ errs, button, title, bounced, clicks, endText, prize, after, said }));
  await b.close();
})();
