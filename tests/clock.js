// «Который час?» (2.38): plays paths with random answers at a given age and screenshots the clock tasks.
// node tests/clock.js dist/index.html ru 8 shots/clock   -> JSON: page errors, clock tasks seen (question, options)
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
  const clocks = []; let answered = 0, shots = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < (+process.env.SECS || 150) * 1000 && clocks.length < 12) {
    if (await buildShape(p)) continue;
    const isClock = await p.$('.task .clock') && await p.$('.answer:not([disabled])');
    if (isClock) {
      const q = await p.$eval('.question', e => e.textContent);
      const opts = await p.$$eval('.answer', a => a.map(x => x.getAttribute('data-v')));
      const back = !!(await p.$('.answer .clock'));
      if (shots < 3) await p.screenshot({ path: out + '-' + (++shots) + '.png' });
      const a = await p.$$('.answer:not([disabled])'); await a[Math.floor(Math.random() * a.length)].click();
      await p.waitForTimeout(2800);
      const fb = await p.$eval('#feedback', e => e.textContent).catch(() => '');
      if (shots <= 3 && !clocks.some(c => c.shot === shots)) await p.screenshot({ path: out + '-' + shots + 'a.png' });
      clocks.push({ q, opts, back, fb, shot: shots });
      continue;
    }
    const pad = await p.evaluate(() => { const c = Array.from(document.querySelectorAll('canvas')).find(c => c.offsetParent && /writ|pad/i.test((c.id || '') + ' ' + c.className + ' ' + (c.parentElement ? c.parentElement.className : ''))); if (!c) return null; const q = c.getBoundingClientRect(); return [q.x, q.y, q.width, q.height]; });
    if (pad) { /* the monster's writing pad: a stroke, then "done" */
      const [x, y, w, h] = pad; await p.mouse.move(x + w * 0.3, y + h * 0.2); await p.mouse.down();
      for (let k = 0; k < 12; k++) await p.mouse.move(x + w * (0.3 + 0.03 * k), y + h * (0.2 + 0.05 * k));
      await p.mouse.up();
      for (const bb of await p.$$('button')) { const t = (await bb.textContent()) || ''; if (/Готово|מוּכָן/.test(t) && await bb.isVisible()) { await bb.click().catch(() => {}); break; } }
      await p.waitForTimeout(800); continue;
    }
    const r = await p.evaluate(() => {
      function vis(e) { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled; }
      const pri = ['.bl-next', '.balloon', '.fword', '.sbox.has-sel .sbin', '.sitem:not(.is-in)', '.answer:not(.is-gone)', '#btn-easier', '#btn-bonus', '.road', '.go'];
      for (const sel of pri) { const c = Array.from(document.querySelectorAll(sel)).filter(vis); if (c.length) { const e = c[Math.floor(Math.random() * c.length)]; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, sel]; } }
      return null;
    });
    if (r) { await p.mouse.click(r[0], r[1]); if (r[2].indexOf('answer') >= 0) answered++; }
    await p.waitForTimeout(300);
  }
  await p.screenshot({ path: out + '-end.png' });
  console.log(JSON.stringify({ errs, answered, clocks }));
  await b.close();
})();
