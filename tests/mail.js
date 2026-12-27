// Letters with a code (2.53): confirming the address of a new account, a forgotten password, a wrong address, no letters at all.
// node tests/mail.js dist/index.html ru|he [shots/mail]      starts its own stand-in server (tests/mock.js)
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2), PORT = lang === 'he' ? 5612 : 5611, bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const srv = spawn(process.execPath, [path.join(__dirname, 'mock.js'), PORT], { stdio: 'ignore' }), url = 'http://localhost:' + PORT, key = { apikey: 'test' };
  const dump = async () => (await fetch(url + '/__dump', { headers: key })).json(), mode = q => fetch(url + '/__mail?' + q, { headers: key });
  const code = async (to, kind) => { const l = (await dump()).mails.filter(m => m.to === to).pop(); ok(l && l.kind === kind, 'a letter of the kind ' + kind + ' to ' + to); return l ? l.code : ''; };
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  async function dev() {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); p.setDefaultTimeout(9000);
    p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await p.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); }, url);
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#acc-new');
    await p.evaluate(l => { ZLS.setItem('zl-lang', l); }, lang); await again(p); return p;
  }
  const again = async p => { await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('#panel .intro, #panel .map-page'); await p.waitForTimeout(400); };
  const saved = p => p.evaluate(() => JSON.parse(ZLS.getItem('zl-players')));
  const net = (p, on) => p.context().setOffline(!on);
  const fill = async (p, o) => { for (const k in o) await p.fill('#acc-' + k, o[k]); };
  const send = p => p.click('#acc-form .is-main');
  const msg = async p => { await p.waitForFunction(() => { const m = document.querySelector('#acc-msg'); return m && m.textContent && !/…$/.test(m.textContent); }); return p.textContent('#acc-msg'); };
  const menu = async p => { if (!await p.isVisible('#btn-parents')) { await p.click('.player'); await p.waitForSelector('#btn-go'); } await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible' }); await p.mouse.up(); };
  const kid = async (p, n) => { await p.fill('#new-name', n); await p.click('#new-player .go'); await p.click('[data-age="6"]'); await p.waitForSelector('#btn-go'); };
  const look = async (p, n) => {
    if (lang === 'he') ok(!/[А-Яа-яЁё]/.test(await p.evaluate(() => (document.querySelector('#parents:not([hidden]) #parents-body') || document.querySelector('#panel')).innerText.replace('Русский', ''))), 'Russian in the Hebrew window: ' + n);
    if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' });
  };
  try {
    await mode('confirm=1');
    /* a new account: later, then a wrong code, then the right one; the child reaches the cloud only after it */
    const A = await dev(); await fill(A, { mail: 'one@example.com', pass: 'secret77' }); await A.click('#acc-new'); await A.waitForSelector('#acc-code'); await look(A, 'code');
    await A.click('#acc-later'); await A.waitForSelector('#new-name'); await kid(A, 'Anna'); await A.waitForTimeout(600);
    ok(!(await dump()).kids.length, 'nothing in the cloud before the address is proved'); ok(!/secret77/.test(JSON.stringify(await A.evaluate(() => Object.values(localStorage)))), 'the password is not kept');
    await menu(A); await fill(A, { pass: 'secret77' }); await A.click('#acc-in'); await A.waitForSelector('#acc-code');
    await A.click('#acc-later'); await A.waitForSelector('.ptab'); await A.click('#ptab-family'); await look(A, 'family');
    await A.fill('#join-pass', 'secret77'); await A.press('#join-pass', 'Enter'); await A.waitForSelector('#cloudbox #acc-code');
    await fill(A, { code: '12' }); await send(A); ok(await msg(A), 'a short code');
    await fill(A, { code: '999999' }); await send(A); await A.waitForTimeout(400); await msg(A); ok(await A.$('#acc-code'), 'a wrong code');
    const first = await code('one@example.com', 'signup'); await A.click('#acc-more'); await A.waitForTimeout(400); await msg(A);
    await fill(A, { code: first }); await send(A); await A.waitForTimeout(400); await msg(A); ok(await A.$('#acc-code'), 'the code of an older letter');
    const c = await code('one@example.com', 'signup'); await fill(A, { code: ' ' + c.slice(0, 3) + ' ' + c.slice(3) }); await send(A); await A.waitForSelector('#cloud-sync');
    let d = await dump(); ok(d.kids.length === 1 && d.users['one@example.com'].pass === 'secret77', 'the child is in the cloud'); ok(!(await saved(A)).parents[0].wait, 'the mark is gone');

    /* the address is taken: the server hides it, the game still says so */
    const B = await dev(); await fill(B, { mail: 'one@example.com', pass: 'other777' }); await B.click('#acc-new'); await msg(B); ok(!await B.$('#acc-code') && !(await saved(B) || { parents: [] }).parents.length, 'a taken address');

    /* forgotten on a new device: the code and a new password; the child arrives */
    await B.click('#acc-forgot'); ok(await B.inputValue('#acc-mail') === 'one@example.com', 'the typed address comes along'); await look(B, 'forgot');
    await send(B); await B.waitForSelector('#acc-code'); await look(B, 'reset');
    await fill(B, { code: '000000', pass: 'newpass1' }); await send(B); await msg(B); ok((await dump()).users['one@example.com'].pass === 'secret77', 'a wrong code changes nothing');
    /* the network breaks between the code and the password: the code is not asked for again */
    const cut = /auth\/v1\/user/; await B.context().route(cut, r => r.abort()); await fill(B, { code: await code('one@example.com', 'recovery'), pass: 'newpass1' }); await send(B); await B.waitForTimeout(500); await msg(B); await B.context().unroute(cut);
    await send(B); await B.waitForSelector('.player'); ok((await dump()).users['one@example.com'].pass === 'newpass1' && /Anna/.test(await B.textContent('.player')), 'a new password on a new device');
    /* the first device takes the new password too */
    await again(A); await menu(A); await fill(A, { pass: 'newpass1' }); await A.click('#acc-in'); await A.waitForSelector('.ptab');

    /* asked twice within a minute: the window for the code opens all the same */
    await A.click('#btn-parents-close'); await menu(A); await mode('confirm=1&often=1'); await A.click('#acc-forgot'); await send(A); await A.waitForSelector('#acc-code'); ok(await msg(A), 'too often'); await mode('confirm=1');
    /* no internet */
    await A.click('#acc-back'); await A.click('#acc-forgot'); await net(A, false); await send(A); await msg(A); ok(!await A.$('#acc-code'), 'a letter needs the internet'); await net(A, true);

    /* a mistyped address is corrected, the child stays; the account of the wrong address is left without a word */
    const C = await dev(); await fill(C, { mail: 'tow@example.com', pass: 'secret77' }); await C.click('#acc-new'); await C.waitForSelector('#acc-code'); await C.click('#acc-later'); await C.waitForSelector('#new-name'); await kid(C, 'Ben');
    await menu(C); await fill(C, { pass: 'secret77' }); await C.click('#acc-in'); await C.waitForSelector('#acc-code'); await C.click('#acc-fix'); await look(C, 'fix');
    await fill(C, { mail: 'two@example.com', pass: 'secret77' }); await C.click('#acc-new'); await C.waitForSelector('#acc-code'); await fill(C, { code: await code('two@example.com', 'signup') }); await send(C); await C.waitForSelector('.ptab');
    let s = await saved(C); d = await dump(); ok(s.parents.length === 1 && s.parents[0].email === 'two@example.com' && /"Ben"/.test(JSON.stringify(d.saves[d.users['two@example.com'].id])), 'the corrected address');

    /* somebody started an account with this address and a password of their own: the owner's password wins */
    await fetch(url + '/auth/v1/signup', { method: 'POST', headers: key, body: JSON.stringify({ email: 'three@example.com', password: 'stranger' }) });
    const D = await dev(); await fill(D, { mail: 'three@example.com', pass: 'owner777' }); await D.click('#acc-new'); await D.waitForSelector('#acc-code'); await fill(D, { code: await code('three@example.com', 'signup') }); await send(D); await D.waitForSelector('#new-name');
    ok((await dump()).users['three@example.com'].pass === 'owner777', "the owner's password");

    /* letters do not go out: the account starts on the device; later the same letter that resets the password makes it in the cloud */
    await mode('confirm=1&none=1'); const E = await dev(); await fill(E, { mail: 'four@example.com', pass: 'secret77' }); await E.click('#acc-new'); await E.waitForSelector('#new-name'); await kid(E, 'Dan');
    await menu(E); await E.click('#acc-forgot'); await send(E); ok(/@/.test(await msg(E)) && !await E.$('#acc-code'), 'says that letters do not go out'); await mode('confirm=1');
    await send(E); await E.waitForSelector('#acc-code'); await fill(E, { code: await code('four@example.com', 'email'), pass: 'fresh777' }); await send(E); await E.waitForSelector('.ptab');
    d = await dump(); ok(d.users['four@example.com'].pass === 'fresh777' && /"Dan"/.test(JSON.stringify(d.saves[d.users['four@example.com'].id])), 'an account that was only on the device');

    /* an account that is not confirmed can be deleted from the device */
    const F = await dev(); await fill(F, { mail: 'five@example.com', pass: 'secret77' }); await F.click('#acc-new'); await F.waitForSelector('#acc-code'); await F.click('#acc-later'); await F.waitForSelector('#new-name'); await kid(F, 'Eva');
    await menu(F); await fill(F, { pass: 'secret77' }); await F.click('#acc-in'); await F.waitForSelector('#acc-code'); await F.click('#acc-later'); await F.waitForSelector('.ptab'); await F.click('#ptab-family');
    await F.click('[data-fold="bye"] > summary'); await F.fill('#bye-pass', 'secret77'); await F.click('#bye-form button'); await F.waitForFunction(() => /[^…]$/.test(document.querySelector('#bye-msg').textContent)); await look(F, 'bye');
    await F.fill('#bye-pass', 'secret77'); await F.click('#bye-form button'); await F.waitForSelector('#acc-new'); ok(!(await saved(F)).players.length, 'deleted from the device');
  } catch (e) { bad.push(String(e).slice(0, 300) + (/mail.js:\d+/g.exec(String(e.stack).split('\n').filter(l => /mail.js/.test(l)).pop()) || '')); }
  srv.kill(); await b.close();
  console.log(lang, bad.length || errs.length ? 'FAIL' : 'ok', JSON.stringify({ bad, errs })); process.exit(bad.length || errs.length ? 1 : 0);
})();
