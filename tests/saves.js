// Saves (2.50): no room in the browser, no storage at all, a damaged record with and without the spare copy.
// node tests/saves.js dist/index.html ru|he [shots/saves]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2), bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), url = 'file://' + path.resolve(file);
  async function dev(init) {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 }, acceptDownloads: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await ctx.route(/supabase\.co/, r => r.abort());
    await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); });
    if (init) await p.addInitScript(init);
    await p.goto(url); await p.waitForSelector('#panel .intro, #panel .map-page');
    if (!init) await p.evaluate(l => ZLS.setItem('zl-lang', l), lang);
    if (!init) await again(p);
    return p;
  }
  const again = async p => { await p.reload(); await p.waitForSelector('#panel .intro, #panel .map-page'); await p.waitForTimeout(300); };
  const get = (p, k) => p.evaluate(k => ZLS.getItem(k), k), set = (p, k, v) => p.evaluate(([k, v]) => ZLS.setItem(k, v), [k, v]);
  const names = async (p, k) => { try { return JSON.parse(await get(p, k || 'zl-players')).players.map(q => q.name).join(); } catch (e) { return 'unreadable'; } };
  const kid = async (p, n) => { await p.fill('#new-name', n); await p.click('#new-player .go'); await p.click('[data-age="6"]'); await p.waitForSelector('#btn-go'); };
  const shot = async (p, n) => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  const text = (p, s) => p.$eval(s, e => e.textContent);
  const native = async (p, s) => { if (lang === 'he') ok(!/[А-Яа-яЁё]/.test(await text(p, s)), 'Russian in Hebrew: ' + s); else ok(!/[\u0590-\u05ff]/.test(await text(p, s)), 'Hebrew in Russian: ' + s); };
  /* fill what is left of the storage to the last character */
  const fill = p => p.evaluate(() => { let i = 0; for (const n of [524288, 65536, 8192, 1024, 64, 1]) try { for (;;) localStorage.setItem('fill' + i++, 'x'.repeat(n)); } catch (e) {} });
  const free = p => p.evaluate(() => Object.keys(localStorage).filter(k => /^fill/.test(k)).forEach(k => localStorage.removeItem(k)));
  const family = async p => {
    await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible', timeout: 9000 }); await p.mouse.up();
    if (await p.$('#acc-pass')) { await p.fill('#acc-pass', 'secret77'); await p.click('#acc-in'); }
    await p.waitForSelector('.ptab'); await p.click('#ptab-family');
  };
  /* the record also lies in the damaged text put aside and in the copy of 2.25 */
  const litter = p => p.evaluate(() => { const d = ZLS.getItem('zl-players'); ZLS.setItem('zl-players-bad', d.slice(0, -9)); const o = JSON.parse(d); delete o.parents; delete o.parent; localStorage.setItem('tropinka-v1.0:zl-players', JSON.stringify(o)); });
  const everything = p => p.evaluate(() => JSON.stringify(localStorage));
  try {
    const p = await dev(); await require('./parent')(p); await kid(p, 'Anna');
    ok(await names(p) === 'Anna' && await names(p, 'zl-players-2') === 'Anna', 'a new player is in both copies');
    ok(!await p.isVisible('#save-warn') && !await p.$('.savebox'), 'no warning when all is well');

    /* no room: the spare copy gives way first, then the strip appears */
    await fill(p);
    await p.click('#btn-who'); await kid(p, 'Boris');
    ok(await names(p) === 'Anna,Boris', 'the record takes the room of the spare copy: ' + await names(p));
    ok(!await p.isVisible('#save-warn'), 'no strip while the record is saved');
    await fill(p); await p.click('#btn-who'); await kid(p, 'Clara'.repeat(2));
    ok(await p.isVisible('#save-warn'), 'the strip when saving fails'); await native(p, '#save-warn'); await shot(p, 'strip');
    ok(await names(p) === 'Anna,Boris', 'the earlier record is still whole');
    await p.click('#btn-exit'); ok(await p.$('.exitbox p'), 'the exit window warns'); await native(p, '.exitbox'); await shot(p, 'exit');
    await p.click('.exitbox .e-yes'); ok(!/Всё сохранено|הַכֹּל נִשְׁמַר/.test(await text(p, '.exitbox p')), 'the goodbye does not say that all is saved');
    await native(p, '.exitbox'); await p.click('.exitbox .e-home');
    await p.click('#save-warn'); await native(p, '.savebox'); await p.click('.savebox .e-home');
    ok(await text(p, '.s-msg') && await p.isVisible('#save-warn'), 'still no room'); await shot(p, 'window');
    await p.setViewportSize({ width: 390, height: 780 }); await shot(p, 'phone'); await p.setViewportSize({ width: 1280, height: 800 });
    await free(p); await p.click('.savebox .e-home');
    ok(await names(p) === 'Anna,Boris,ClaraClara' && !await p.isVisible('#save-warn'), 'saved after room is made');
    ok(await names(p, 'zl-players-2') === 'Anna,Boris,ClaraClara', 'the spare copy is back');
    await p.click('.savebox .e-no');

    /* a damaged record: the spare copy opens, once */
    await set(p, 'zl-players', (await get(p, 'zl-players')).slice(0, -20)); await again(p);
    ok(await p.$('.savebox') && await p.$('#btn-go'), 'the spare copy opens with a word about it'); await native(p, '.savebox'); await shot(p, 'spare');
    ok(await names(p) === 'Anna,Boris,ClaraClara', 'the record is mended'); await p.click('.savebox .e-no');
    await again(p); ok(!await p.$('.savebox'), 'said once');
    await p.evaluate(() => ZLS.removeItem('zl-players')); await again(p);
    ok(await names(p) === 'Anna,Boris,ClaraClara', 'a vanished record comes from the spare copy');
    await p.click('.savebox .e-no');

    /* a deleted child leaves every copy at once */
    await again(p); await litter(p); await family(p);
    await p.click('[data-fold="kidbye"] > summary'); await p.selectOption('#kidbye-kid', { label: 'Boris' }); await p.fill('#kidbye-pass', 'secret77'); await p.click('#kidbye-form button');
    await p.waitForFunction(() => document.querySelector('#kid-msg').textContent);
    ok(await names(p) === 'Anna,ClaraClara' && await names(p, 'zl-players-2') === 'Anna,ClaraClara', 'the child is out of both copies');
    ok(!/Boris/.test(await everything(p)), 'the deleted child is nowhere on the device');

    /* a file that does not fit says so and leaves the players */
    const big = { app: 'tropinka', v: 1, players: { current: '', players: [{ id: 'z', name: 'Zed' }], data: { z: { pad: 'y'.repeat(6e6) } }, parents: [], parent: '' } };
    const load = async d => { await p.setInputFiles('#import-file', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); await p.click('#btn-import-ok'); };
    await load(big); await p.waitForTimeout(1500);
    ok(await p.isVisible('#backup-note') && await names(p) === 'Anna,ClaraClara', 'a file too big is refused'); await native(p, '#backup-note');
    big.players.data.z = {}; await load(big); await p.waitForTimeout(2500); await p.waitForSelector('#panel .intro, #panel .map-page');
    ok(await names(p) === 'Zed' && await names(p, 'zl-players-2') === 'Zed', 'a file replaces both copies');

    /* damaged and no spare copy (a record of an earlier version): told, and the text is put aside */
    await set(p, 'zl-players', '{"current":"a","players":[{"id":"a","na'); await p.evaluate(() => ZLS.removeItem('zl-players-2')); await again(p);
    ok(await p.$('.savebox') && await p.$('#acc-new'), 'a lost record is told about'); await native(p, '.savebox'); await shot(p, 'lost');
    ok(/"na$/.test(await get(p, 'zl-players-bad') || ''), 'the damaged text is put aside');
    await p.click('.savebox .e-no');

    /* a clean device says nothing; a browser with no storage says so at once */
    const q = await dev(); ok(!await q.$('.savebox') && !await q.isVisible('#save-warn'), 'nothing on a clean device');
    /* a deleted account does the same, and the spare copy does not bring it back */
    await require('./parent')(q); await kid(q, 'Dina'); await litter(q); await family(q);
    await q.click('[data-fold="bye"] > summary'); await q.fill('#bye-pass', 'secret77'); await q.click('#bye-form button'); await q.waitForSelector('#acc-new');
    ok(!/Dina|parent@example/.test(await everything(q)), 'the deleted account is nowhere on the device');
    await again(q); ok(!await q.$('.savebox') && await q.$('#acc-new'), 'the deleted account does not come back');
    const n = await dev(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); });
    ok(await n.isVisible('#save-warn'), 'the strip with no storage'); await n.click('#save-warn'); ok(await n.$('.savebox'), 'its window');
  } catch (e) { bad.push('stopped: ' + String(e).slice(0, 400)); }
  console.log(JSON.stringify({ lang, bad, errs }));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
