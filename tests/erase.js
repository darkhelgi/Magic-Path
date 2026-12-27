// Deleting a child and the whole account (2.49), the page delete-account.html, the privacy policy.
// node tests/erase.js dist/index.html ru|he [shots/erase]      starts its own stand-in server (tests/mock.js)
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
// Three parts run side by side, each with a server of its own: the family on two devices, an old profile with a code, the site.
const [file, lang, out] = process.argv.slice(2);
async function run(part) {
  const PORT = (lang === 'he' ? 5595 : 5592) + part, bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const srv = spawn(process.execPath, [path.join(__dirname, 'mock.js'), PORT], { stdio: 'ignore' }), url = 'http://localhost:' + PORT, key = { headers: { apikey: 'test' } };
  const dump = async () => (await fetch(url + '/__dump', key)).json(), rpc = (name, on) => fetch(url + '/__off?path=/rest/v1/rpc/' + name + '&on=' + (on ? 0 : 1), key);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), dir = path.dirname(path.resolve(file)), P = 'secret77';
  const last = [];
  const init = u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); };
  async function dev(seed) {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); p.setDefaultTimeout(9000); last.push(p);
    p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await p.addInitScript(init, url);
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#acc-new');
    await p.evaluate(([l, s]) => { ZLS.setItem('zl-lang', l); if (s) ZLS.setItem('zl-players', JSON.stringify(s)); }, [lang, seed]);
    await again(p, 300); return p;
  }
  const again = async (p, ms) => { await p.waitForTimeout(ms || 800); await p.reload(); await p.waitForSelector('#panel .intro, #panel .map-page'); await p.waitForTimeout(2600); };
  const saved = p => p.evaluate(() => JSON.parse(ZLS.getItem('zl-players')));
  const net = (p, on) => p.context().setOffline(!on);
  const names = async p => (await saved(p)).players.map(q => q.name).sort().join();
  const cloud = async () => { const d = await dump(), n = [].concat(...Object.values(d.saves).map(s => (s.data || s).players.map(q => q.name))); ok(n.length === d.kids.length && !d.kids.some(k => !/^\d+-\d+$/.test(k.name)), 'a row per child, without the real name'); return n.sort().join(); };
  const kid = async (p, n) => { await p.fill('#new-name', n); await p.click('#new-player .go'); await p.click('[data-age="6"]'); await p.waitForSelector('#btn-go'); };
  const family = async (p, pass) => {
    if (!await p.isVisible('#btn-parents')) { await p.click('.player'); await p.waitForSelector('#btn-go'); }
    await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible', timeout: 9000 }); await p.mouse.up();
    if (await p.$('#acc-pass')) { await p.fill('#acc-pass', pass || P); await p.click('#acc-in'); }
    await p.waitForSelector('.ptab'); await p.click('#ptab-family');
  };
  const open = async (p, id) => { if (!await p.$('[data-fold="' + id + '"][open]')) await p.click('[data-fold="' + id + '"] > summary'); };
  const shot = async (p, n) => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  /* press the button and wait for the answer; the message after a success stands above the form or on the first screen */
  const bye = async (p, id, pass, who) => {
    await open(p, id);
    if (who) await p.selectOption('#kidbye-kid', { label: who });
    await p.fill('#' + id + '-pass', pass); await p.evaluate(() => { document.querySelector('#kid-msg').textContent = ''; }); await p.click('#' + id + '-form button');
    await p.waitForFunction(i => { const m = document.querySelector('#' + i + '-msg'); return !m || !document.querySelector('#parents:not([hidden])') || (m.textContent && !/…$/.test(m.textContent)) || (document.querySelector('#kid-msg') || {}).textContent; }, id);
    return (await p.$('#parents:not([hidden]) #' + id + '-msg') ? (await p.textContent('#' + id + '-msg')) || (await p.textContent('#kid-msg')) : p.textContent('#panel'));
  };
  const parts = [async () => {
    /* two children with statistics, one of them in the common rating; a second device */
    const A = await dev();
    ok(await A.isVisible('#acc-privacy'), 'the policy is offered before the account'); await A.click('#acc-privacy');
    let t = await A.textContent('#method-body'); ok(/@/.test(t) && t.length > 2500, 'the policy opens'); ok(!/@@/.test(await A.innerHTML('#method-body')), 'marks left in the policy');
    if (lang === 'he') ok(!/[А-Яа-я]{4,}/.test(t.replace('«Заколдованная тропинка»', '')), 'Russian in the Hebrew policy');
    await shot(A, 'policy'); await A.click('#btn-method-close');
    await A.fill('#acc-mail', 'one@example.com'); await A.fill('#acc-pass', P); await A.check('#acc-stats'); await A.click('#acc-new'); await A.waitForSelector('#new-name');
    await kid(A, 'Anna'); await A.click('#btn-who'); await kid(A, 'Ben'); await A.waitForTimeout(300);
    const day = await A.evaluate(() => { const d = JSON.parse(ZLS.getItem('zl-players')), n = new Date(), k = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
      d.players.forEach(q => { d.data[q.id].days = { [k]: { n: 2, r: 9, w: 1, ms: 60000 } }; }); d.players[1].share = true; ZLS.setItem('zl-players', JSON.stringify(d)); return k; });
    await A.reload(); await A.waitForTimeout(6500);
    let d = await dump(); ok(Object.keys(d.stats).length === 2 && d.stats[Object.keys(d.stats)[0]][day], 'statistics of both children');
    const B = await dev(); await B.fill('#acc-mail', 'one@example.com'); await B.fill('#acc-pass', P); await B.click('#acc-in'); await B.waitForSelector('.player');
    ok(await names(B) === 'Anna,Ben', 'both on the second device'); await B.click('.player:has-text("Ben")'); await B.waitForSelector('#btn-go');

    /* a child: nothing without a choice or with a wrong password; then gone everywhere */
    const before = JSON.stringify({ app: 'tropinka', v: 1, players: await saved(A) });
    await family(A); await open(A, 'kidbye');
    await bye(A, 'kidbye', P); ok(await names(A) === 'Anna,Ben', 'no child chosen');
    await bye(A, 'kidbye', 'secret00', 'Ben'); ok(await names(A) === 'Anna,Ben' && await cloud() === 'Anna,Ben', 'a wrong password'); await shot(A, 'kid');
    t = await bye(A, 'kidbye', P, 'Ben'); ok(/Ben/.test(t), 'said which child'); await shot(A, 'kid-done');
    d = await dump(); ok(await names(A) === 'Anna' && await cloud() === 'Anna', 'Ben is gone here and in the cloud');
    ok(Object.keys(d.stats).length === 1 && !/"Ben"/.test(JSON.stringify(d.saves)), 'Ben left no statistics and no copy');
    ok(!/"Ben"/.test(await A.evaluate(() => JSON.stringify(localStorage))), 'Ben left nothing on the device');
    ok(await B.isVisible('#btn-go'), 'B still shows Ben'); await again(B); await B.waitForTimeout(3500);
    ok(await names(B) === 'Anna' && await B.$('.player') && await cloud() === 'Anna', 'the second device let Ben go and did not bring him back');

    /* a backup file brings the child back on purpose */
    await A.setInputFiles('#import-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(before) }); await A.click('#btn-import-ok');
    await A.waitForTimeout(1500); await A.waitForSelector('#panel .intro, #panel .map-page'); await A.waitForTimeout(6000);
    ok(await names(A) === 'Anna,Ben' && await cloud() === 'Anna,Ben', 'the file brought Ben back'); await again(B); ok(await names(B) === 'Anna,Ben', 'and on the second device');

    /* the last children without the internet: the cloud lets go later, the account stays */
    await family(A); await net(A, false);
    await bye(A, 'kidbye', P, 'Ben'); await bye(A, 'kidbye', P, 'Anna'); ok(await names(A) === '' && await cloud() === 'Anna,Ben', 'offline: only here so far');
    ok(await A.$('.ptab') && !await A.$('#kidbye-form'), 'nobody left to delete'); await again(A);
    let s = await saved(A); ok(s.parents.length === 1 && await A.$('#new-name'), 'the account stays without children');
    await net(A, true); await again(A); await A.waitForTimeout(3500); ok(await cloud() === '' && await names(A) === '', 'the cloud let them go');
    d = await dump(); ok(!Object.keys(d.stats).length, 'and the statistics');

    /* the account: nothing is deleted before the server agrees */
    await kid(A, 'Carl'); await A.waitForTimeout(4000); await family(A);
    await bye(A, 'bye', 'secret00'); ok(await cloud() === 'Carl', 'account: a wrong password');
    await net(A, false); await bye(A, 'bye', P); ok(await names(A) === 'Carl', 'account: no internet'); await net(A, true);
    await rpc('tropinka_delete_me', false); t = await bye(A, 'bye', P); ok(/@/.test(t) && await names(A) === 'Carl' && await cloud() === 'Carl', 'account: the server refused'); await shot(A, 'account');
    await rpc('tropinka_delete_me', true); t = await bye(A, 'bye', P); await shot(A, 'account-done');
    d = await dump(); ok(!d.users['one@example.com'] && !d.kids.length && !Object.keys(d.saves).length, 'the account is gone from the server');
    ok(await A.isVisible('#acc-new') && await A.textContent('#acc-msg'), 'the first screen says so');
    ok(!/one@example|Carl/.test(await A.evaluate(() => JSON.stringify(localStorage))), 'nothing left on the device');
    if (lang === 'he') ok(!/[А-Яа-яЁё]/.test(t.replace('Русский', '')), 'Russian in the Hebrew window');

    /* the other device: the cloud does not know the account any more */
    await again(B); await family(B); await bye(B, 'bye', P); ok((await saved(B)).parents.length === 1, 'asked first'); await shot(B, 'here');
    await bye(B, 'bye', P); ok(!/one@example/.test(await B.evaluate(() => JSON.stringify(localStorage))), 'only here');
  }, async () => {
    /* the server without the new function: the numbers wait */
    await rpc('tropinka_forget', false); const s0 = { current: '', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }], players: [{ id: 'k', name: 'Kfir', parent: 'f', sid: '11111111-1111-4111-8111-111111111111' }, { id: 'm', name: 'Mia', parent: 'f' }], data: { k: { lang, stars: 7 }, m: { lang } } };
    const D = await dev(s0); await D.click('.player'); await D.hover('#btn-parents'); await D.mouse.down(); await D.waitForSelector('#lock-pin'); await D.mouse.up(); await D.fill('#lock-pin', '1234'); await D.press('#lock-pin', 'Enter'); await D.waitForSelector('.ptab'); await D.click('#ptab-family');
    ok(!await D.$('#bye-form'), 'no account, nothing to delete'); await bye(D, 'kidbye', '0000', 'Kfir'); ok(await names(D) === 'Kfir,Mia', 'a wrong code');
    await bye(D, 'kidbye', '1234', 'Kfir'); ok(await names(D) === 'Mia', 'the old code deletes a child'); await D.waitForTimeout(500);
    ok(/11111111/.test(await D.evaluate(() => ZLS.getItem('zl-forget'))), 'the number waits'); await D.keyboard.press('Escape'); await D.waitForSelector('.player');
    await rpc('tropinka_forget', true); await again(D); await D.waitForTimeout(3500); ok(!await D.evaluate(() => ZLS.getItem('zl-forget')), 'the number went');
  }, async () => {
    /* the page on the site */
    const E = await dev(); await E.fill('#acc-mail', 'web@example.com'); await E.fill('#acc-pass', P); await E.click('#acc-new'); await E.waitForSelector('#new-name'); await kid(E, 'Dan'); await E.waitForTimeout(4200);
    const W = await (await b.newContext({ locale: 'ru-RU', viewport: { width: 420, height: 900 } })).newPage(); W.on('pageerror', e => errs.push(String(e).slice(0, 300))); await W.addInitScript(init, url);
    await W.goto('file://' + dir + '/delete-account.html#' + lang); const f = '#' + lang + ' ';
    const send = async pass => { await W.fill(f + '[name=mail]', 'web@example.com'); await W.fill(f + '[name=pass]', pass); await W.check(f + '[name=sure]'); await W.click(f + 'button'); await W.waitForFunction(q => /[^…]$/.test(document.querySelector(q).textContent), f + '[role=status]'); };
    ok((await W.$$eval('article', l => l.filter(x => !x.hidden).length)) === 1, 'one language'); await send('secret00'); ok(await cloud() === 'Dan', 'page: a wrong password');
    await send(P); d = await dump(); ok(!d.users['web@example.com'] && !d.kids.length, 'page: the account is gone');
    if (out) await W.screenshot({ path: out + '-' + lang + '-page.png', fullPage: true });
    await W.goto('file://' + dir + '/privacy.html#' + lang); ok(!/@@/.test(await W.content()) && await W.isVisible('#' + lang), 'privacy.html');
    if (out) await W.screenshot({ path: out + '-' + lang + '-privacy.png', fullPage: true });
    ok(await W.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than a phone');
  }];
  try { await parts[part](); } catch (e) { bad.push(String(e).slice(0, 300) + ((String(e.stack).match(/erase.js:\d+/g) || []).pop() || '')); }
  if (out && bad.length) for (const [i, p] of last.entries()) await p.screenshot({ path: out + '-fail-' + part + i + '.png' }).catch(() => {});
  srv.kill(); await b.close();
  return { bad, errs };
}
Promise.all([0, 1, 2].map(run)).then(r => {
  const bad = [].concat(...r.map(x => x.bad)), errs = [].concat(...r.map(x => x.errs)), no = bad.length || errs.length;
  console.log(lang, no ? 'FAIL' : 'ok', JSON.stringify({ bad, errs })); process.exit(no ? 1 : 0);
});
