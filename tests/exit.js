// The exit window: «На главную» must lead to the title screen from the middle of a path, from a wrong answer
// still being explained, and from the end of a path; «Играть снова» must leave the path as it was.
// node tests/exit.js dist/index.html ru shots/exit   -> JSON: page errors, phase after each step
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    window.close = () => {}; /* a tab the page may not close, as on the tablet */
    window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_GEO_P = 0;
    const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20);
  });
  const phase = () => p.$eval('#app', e => e.getAttribute('data-phase'));
  const res = { errs, steps: {} };
  const check = async (name, want) => { const got = await phase(); res.steps[name] = got; if (want.indexOf(got) < 0) res.failed = (res.failed || []).concat(name); };
  const leave = async how => { await p.click('#btn-exit'); await p.click('.exitbox .e-yes'); await p.waitForSelector('.exitbox .e-home'); if (how.shot) await p.screenshot({ path: out + '-' + how.shot + '.png' }); await p.click('.exitbox ' + how.btn); await p.waitForTimeout(400); };
  await p.goto('file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="3"]'); await p.waitForTimeout(600);

  await p.click('#btn-go'); await p.waitForTimeout(1500);
  await leave({ btn: '.e-no' }); await check('again', ['play']);
  await leave({ btn: '.e-home', shot: 'window' }); await check('home from a task', ['start']);
  await p.screenshot({ path: out + '-title.png' });

  await p.click('#btn-go'); await p.waitForSelector('.answer:visible, .sitem:visible');
  if (await p.$('.answer:visible')) await p.click('.answer:visible'); /* a sorting task has only baskets */
  await leave({ btn: '.e-home' });
  await p.waitForTimeout(9000); await check('home while the answer is explained, 9 s later', ['start']);

  await p.click('#btn-go');
  for (const t0 = Date.now(); Date.now() - t0 < 150000 && !/won|lost/.test(await phase());) {
    const r = await p.evaluate(() => {
      const vis = e => { const q = e.getBoundingClientRect(); return q.width > 0 && !e.disabled && getComputedStyle(e).visibility !== 'hidden'; };
      for (const sel of ['.fword', '.sbox.has-sel .sbin', '.sitem:not(.is-in)', '.answer:not(.is-gone)']) {
        const c = Array.from(document.querySelectorAll(sel)).filter(vis);
        if (c.length) { const q = c[Math.floor(Math.random() * c.length)].getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }
      }
      return null;
    });
    if (r) await p.mouse.click(r[0], r[1]);
    await p.waitForTimeout(300);
  }
  await check('end of a path', ['won', 'lost']);
  await leave({ btn: '.e-home', shot: 'end' }); await p.waitForTimeout(4000); await check('home from the end', ['start']);
  await p.evaluate(() => document.fullscreenElement && document.exitFullscreen()); await p.waitForTimeout(500);
  await p.setViewportSize({ width: 390, height: 780 });
  await p.click('#btn-exit'); await p.click('.exitbox .e-yes'); await p.screenshot({ path: out + '-phone.png' });
  console.log(JSON.stringify(res));
  await b.close();
  process.exit(errs.length || res.failed ? 1 : 0);
})();
