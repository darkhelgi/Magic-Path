// The page inside the Windows program, without the program: a pretended window.__TAURI__ stands in for windows/src/main.rs.
// Checks the offer of a new version (seen on the title screens only, never closes a path), full screen, keys and the way out.
// python tools/build.py && node tests/windows.js dist/index.html ru shots/windows      (or he)
// The program itself, on Windows: windows/test-app.mjs and windows/test-update.mjs in GitHub Actions.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [GAME = 'dist/index.html', LANG = 'ru', OUT = 'shots/windows'] = process.argv.slice(2);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  try {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 720 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => {
      window.TROPINKA_BALLOONS_P = window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = window.TROPINKA_GEO_P = 0;
      const log = window.__win = { calls: [], full: true, fail: false, progress: null, loaded: null };
      const Channel = function () { log.progress = this; };
      const invoke = (cmd, a) => {
        log.calls.push(cmd);
        if (cmd === 'full_screen') log.full = a.on;
        if (cmd === 'update_check') return Promise.resolve('9.10.0');
        if (cmd === 'update_download') return log.fail ? Promise.reject('no net') : new Promise(r => { log.loaded = r; });
        return Promise.resolve();
      };
      window.__TAURI__ = { core: { invoke, Channel } };
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + path.resolve(GAME)); await p.waitForTimeout(2000);
    const count = c => p.evaluate(x => __win.calls.filter(y => y === x).length, c), bar = () => p.textContent('.newver span');
    ok(/9\.10(?!\.0)/.test(await bar()) && await p.isVisible('.newver'), 'the first page offers the new version: ' + await bar());
    if (LANG === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1500); ok(/גרסה חדשה/.test(await bar()), 'the offer follows the language: ' + await bar()); }
    /* what the strip lies over: buttons, links and fields */
    const covered = () => p.evaluate(() => {
      const a = document.querySelector('.newver').getBoundingClientRect();
      return Array.from(document.querySelectorAll('#app button, #app a, #app input')).filter(e => { const g = e.getBoundingClientRect(); return g.width && !(a.top >= g.bottom || a.bottom <= g.top || a.left >= g.right || a.right <= g.left); }).map(e => e.id || e.className || e.tagName).join(' ');
    });
    ok(await covered() === '', 'nor a field of the form: ' + await covered());
    await p.screenshot({ path: OUT + '-who.png' });
    await require('./parent')(p);
    await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400); await p.click('[data-age="5"]'); await p.waitForSelector('#btn-go');
    await p.waitForTimeout(500); await p.screenshot({ path: OUT + '-start.png' });
    ok(await covered() === '', 'the strip covers no button: ' + await covered());

    /* full screen and keys */
    await p.keyboard.press('F11'); ok(await p.evaluate(() => !__win.full && !document.fullscreenElement), 'F11 leaves the full screen');
    await p.mouse.click(5, 400); ok(await p.evaluate(() => !__win.full), 'a tap does not bring it back after F11');
    await p.keyboard.press('F11'); ok(await p.evaluate(() => __win.full), 'F11 again returns it');
    ok(await p.evaluate(() => ['F5', 'F7'].every(k => !document.body.dispatchEvent(new KeyboardEvent('keydown', { code: k, bubbles: true, cancelable: true })))
      && !document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', ctrlKey: true, bubbles: true, cancelable: true }))
      && document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true, cancelable: true }))), 'a key does not reload the game, letters still type');
    ok(await p.evaluate(() => !document.getElementById('panel').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))), 'no browser menu on the right button');

    /* failure, then the download while the child plays */
    await p.evaluate(() => { __win.fail = true; }); await p.click('.newver .u-go'); await p.waitForTimeout(200);
    ok(await p.isVisible('.newver .u-go') && /интернет|לאינטרנט/.test(await bar()), 'without the internet: ' + await bar());
    await p.evaluate(() => { __win.fail = false; }); await p.click('.newver .u-go'); await p.evaluate(() => __win.progress.onmessage(37));
    ok(/37%/.test(await bar()) && !await p.isVisible('.newver .u-go'), 'the download is shown: ' + await bar());
    await p.click('#btn-go'); await p.waitForTimeout(1000);
    ok(!await p.isVisible('.newver'), 'the strip is not seen on the path');
    await p.evaluate(() => { __win.loaded(); }); await p.waitForTimeout(8000);
    ok(await count('update_install') === 0, 'the game does not close in the middle of a path');
    await p.click('#btn-exit'); await p.click('.exitbox .e-yes');
    ok(await count('quit') === 1, '«Выйти» closes the program'); ok(await p.evaluate(() => !__win.full), 'and leaves the full screen first');
    await p.click('.exitbox .e-home'); await p.waitForTimeout(3000);
    ok(await p.isVisible('.newver') && await count('update_install') === 0, 'on the title screen it says what is going to happen: ' + await bar());
    await p.screenshot({ path: OUT + '-ready.png' });
    await p.waitForTimeout(5000); ok(await count('update_install') === 1, 'and then installs the new version, once');
    ok(!errs.length, 'no page errors ' + errs.join(' | '));

    /* the same page in a browser */
    const q = await (await b.newContext({ locale: 'ru-RU' })).newPage(); const e2 = []; q.on('pageerror', e => e2.push(String(e)));
    await q.route(/supabase\.co/, r => r.abort());
    await q.goto('file://' + path.resolve(GAME)); await q.waitForTimeout(1500);
    ok(await q.evaluate(() => !Desktop.on && !document.querySelector('.newver')) && !e2.length, 'in a browser nothing changes');
  } finally { await b.close(); }
  console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
