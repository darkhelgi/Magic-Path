// The language a new player meets (2.93): Russian in a Russian browser, Hebrew in every other; the language chosen with the
// button, the one the first player was made in and the Russian of families from before 2.93 stay whatever the browser says.
// node tests/lang.js dist/index.html [shots/lang]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [file, out] = process.argv.slice(2), bad = [], errs = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad.push(m); };
  if (out) fs.mkdirSync(path.dirname(out), { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  /* over http: a page opened from a file can find its storage empty after a reload in the test browser */
  const web = require('http').createServer((q, r) => { if (q.url !== '/') { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); fs.createReadStream(file).pipe(r); });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + web.address().port + '/';
  const open = async (locale, state, seed) => {
    const c = await b.newContext({ locale, storageState: state, viewport: { width: 1280, height: 800 } }), p = await c.newPage();
    p.on('pageerror', e => errs.push(locale + ': ' + String(e).slice(0, 300)));
    await c.route(/supabase\.co/, r => r.abort());
    if (seed) await p.addInitScript(([base, seed]) => { if (localStorage.length) return; for (const k in seed) localStorage.setItem('tropinka-v1.0:@' + base + ':' + k, seed[k]); }, [url, seed]);
    await p.goto(url); await p.waitForSelector('#panel button'); return p;
  };
  const sees = p => p.evaluate(() => { const d = document.documentElement, t = document.getElementById('panel').textContent.replace(/Русский|עברית/g, ''), he = /[\u05D0-\u05EA]/.test(t), ru = /[А-Яа-я]{4}/.test(t);
    return [LANG, d.lang, d.dir, he && !ru ? 'he' : ru && !he ? 'ru' : 'mixed', document.getElementById('lang-label').textContent].join(' '); });
  const RU = 'ru ru ltr ru עברית', HE = 'he he rtl he Русский', is = async (p, want, m) => { const s = await sees(p); ok(s === want, m + (s === want ? '' : ': ' + s)); };
  const again = async p => { await p.reload(); await p.waitForSelector('#panel button'); };

  for (const [l, want] of [['ru-RU', RU], ['ru', RU], ['ru-IL', RU], ['he-IL', HE], ['en-US', HE], ['uk-UA', HE], ['fr', HE], ['ar', HE]]) {
    const p = await open(l); await is(p, want, 'a new player, browser ' + l);
    if (out && /^(ru-RU|en-US)$/.test(l)) await p.screenshot({ path: out + '-' + l + '.png' });
    if (l === 'en-US' || l === 'ru-RU') {
      const other = want === RU ? HE : RU, from = l === 'en-US' ? 'ru-RU' : 'en-US';
      /* nobody plays yet: the page still follows the browser */
      await is(await open(from, await p.context().storageState()), other, 'no players yet, the browser changed to ' + from);
      await p.click('#btn-lang'); await is(p, other, 'the button in ' + l);
      await again(p); await is(p, other, 'the choice of the button stays in ' + l);
    }
    await p.context().close();
  }
  for (const [l, want] of [['ru-RU', RU], ['en-US', HE]]) {
    const p = await open(l); await require('./parent')(p); await p.fill('#new-name', 'Noa'); await p.click('#new-player .go'); await p.click('[data-age="7"]'); await p.waitForSelector('#btn-go');
    await again(p); await is(p, want, 'a player made in ' + l + ' comes back');
    const from = l === 'en-US' ? 'ru-RU' : 'en-US';
    await is(await open(from, await p.context().storageState()), want, 'and keeps the language when the browser changes to ' + from);
    await p.context().close();
  }
  const kid = JSON.stringify({ current: 'a', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }], players: [{ id: 'a', name: 'Anna', parent: 'f', born: '2019-01' }], data: { a: { lang: 'ru', stars: 3, level: 1, passed: { 1: 3 } } } });
  await is(await open('en-US', undefined, { 'zl-players': kid }), RU, 'a family from before 2.93 without a written language stays in Russian');
  await is(await open('en-US', undefined, { 'zl-players': '{"current":"a","pla', 'zl-players-2': kid }), RU, 'the same from the spare copy');
  await is(await open('ru-RU', undefined, { 'zl-players': kid, 'zl-lang': 'he' }), HE, 'a family that chose Hebrew stays in Hebrew');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  web.close(); await b.close(); process.exit(bad.length ? 1 : 0);
})();
