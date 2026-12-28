const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await (await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(l => { if (l === 'he') localStorage.setItem('zl-lang', 'he'); }, lang);
  await p.goto(/^(https?|file):/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  // seed three kids with different progress through the game's own storage key
  const keys = [];
  await p.evaluate(() => {
    const raw = { players: [], data: {}, parents: [] };
    const mk = (r, stars) => ({ lang: document.getElementById('lang-label').textContent === 'Русский' ? 'he' : 'ru', stars, days: { '2026-12-01': { n: 1, r, w: 3, ms: 1 } }, met: { 0: 1, 1: 1 }, rankSeen: 1 });
    raw.players = [{ id: 'a', name: 'Мия' }, { id: 'b', name: 'Кфир' }, { id: 'c', name: 'Лея' }];
    raw.data = { a: mk(300, 25), b: mk(20, 1), c: mk(5000, 400) };
    raw.current = 'a';
    ZLS.setItem('zl-players', JSON.stringify(raw));
  });

  await p.reload(); await p.waitForTimeout(2500);
  console.log(await p.evaluate(() => (ZLS.getItem('zl-players')||'').slice(0,200)));
  if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(2000); }
  await p.screenshot({ path: out + '-start.png' });
  await p.click('#btn-rating'); await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '-board.png', fullPage: true });
  console.log(lang, keys, errs);
  await b.close();
})();
