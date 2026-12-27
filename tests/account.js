// One account for the parent (2.46): signing in, signing up, the old code, no internet, a new password, two devices.
// node tests/account.js dist/index.html ru|he [shots/account]      starts its own stand-in server (tests/mock.js)
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2), PORT = lang === 'he' ? 5592 : 5591, bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const srv = spawn(process.execPath, [path.join(__dirname, 'mock.js'), PORT], { stdio: 'ignore' }), url = 'http://localhost:' + PORT;
  const dump = async () => (await fetch(url + '/__dump', { headers: { apikey: 'test' } })).json();
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  async function dev(seed) {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await p.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); }, url);
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#acc-new');
    await p.evaluate(([l, s]) => { ZLS.setItem('zl-lang', l); if (s) ZLS.setItem('zl-players', JSON.stringify(s)); }, [lang, seed]);
    await again(p); return p;
  }
  const again = async p => { await p.waitForTimeout(800); await p.reload(); await p.waitForSelector('#panel .intro, #panel .map-page'); await p.waitForTimeout(400); };
  const saved = p => p.evaluate(() => JSON.parse(ZLS.getItem('zl-players')));
  const net = (p, on) => p.context().setOffline(!on);
  const enter = async (p, mail, pass, btn) => { if (mail) await p.fill('#acc-mail', mail); await p.fill('#acc-pass', pass); await p.click(btn || '#acc-in'); };
  const msg = async p => { await p.waitForFunction(() => { const m = document.querySelector('#acc-msg'); return m && m.textContent && !/…$/.test(m.textContent); }); return p.textContent('#acc-msg'); };
  const menu = async p => { await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible', timeout: 9000 }); await p.mouse.up(); };
  const kid = async (p, n) => { await p.fill('#new-name', n); await p.click('#new-player .go'); await p.click('[data-age="6"]'); await p.waitForSelector('#btn-go'); };
  const shot = async (p, n) => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  try {
    /* a clean device: no player without a parent's e-mail */
    const A = await dev();
    ok(!await A.$('#new-name'), 'a player without an account');
    if (lang === 'he') ok(!/[А-Яа-яЁё]/.test((await A.textContent('#panel')).replace('Русский', '')), 'Russian in the Hebrew window');
    await enter(A, 'nothing', 'secret77'); ok(await msg(A) && await A.isVisible('#acc-new'), 'a wrong address');
    await enter(A, 'one@example.com', '123'); ok(await msg(A), 'a short password');
    await enter(A, 'one@example.com', 'secret77'); ok(await msg(A) && !await A.$('#new-name'), 'signing in to an account that is not there');
    await shot(A, 'first');
    await A.click('#acc-new'); await A.waitForSelector('#new-name');
    await kid(A, 'Anna'); await A.waitForTimeout(4200);
    let d = await dump(); const uid = d.users['one@example.com'].id;
    ok(d.kids.length === 1 && /^\d+-\d+$/.test(d.kids[0].name) && /Anna/.test(JSON.stringify(d.saves[uid])) && d.kids[0].family === uid, 'a new player goes to the account at once');
    let s = await saved(A); ok(s.players[0].parent === s.parents[0].id && !/secret77/.test(JSON.stringify(s)), 'the player is of this parent, the password is not kept');

    /* the parents' page: this password, with no internet too */
    await again(A); await net(A, false); await menu(A);
    ok(await A.inputValue('#acc-mail') === 'one@example.com' && !await A.$('#acc-new'), 'the e-mail is remembered'); await shot(A, 'lock');
    await enter(A, '', 'secret00'); await msg(A); ok(!await A.$('.ptab'), 'a wrong password with no internet');
    await enter(A, '', 'secret77'); await A.waitForSelector('.ptab'); await A.click('#btn-parents-close'); await net(A, true);

    /* a second device: the child arrives with the account */
    const B = await dev();
    await enter(B, 'One@Example.com', 'secret77', '#acc-new'); await msg(B); ok(!await B.$('#new-name'), 'an account that is already there cannot be made again');
    await enter(B, 'one@example.com', 'secret77'); await B.waitForSelector('.player'); ok(/Anna/.test(await B.textContent('.player')), 'the child on the second device');

    /* a new password on A works on B, and the old one still opens B with no internet only until then */
    await again(A); await menu(A); await enter(A, '', 'secret77'); await A.waitForSelector('.ptab'); await A.click('#ptab-family');
    await A.click('[data-fold="pass"] > summary'); await A.fill('#pass-new', 'newpass1'); await A.press('#pass-new', 'Enter');
    await A.waitForTimeout(900); ok((await dump()).users['one@example.com'].pass === 'newpass1', 'the password changed in the cloud');
    await A.$eval('#ppanel-family', e => e.scrollIntoView()); await shot(A, 'family');
    await again(B); await B.click('.player'); await menu(B); await enter(B, '', 'newpass1'); await B.waitForSelector('.ptab');
    ok(!/newpass1/.test(JSON.stringify(await saved(B))), 'the password is not kept on B');

    /* forgotten: a code from a letter, then a new password everywhere (more in tests/mail.js) */
    await again(B); await menu(B); await B.click('#acc-forgot');
    ok(await B.inputValue('#acc-mail') === 'one@example.com', 'the letter goes to the e-mail of this account'); await B.press('#acc-mail', 'Enter'); await B.waitForSelector('#acc-code');
    await B.fill('#acc-code', '000000'); await B.fill('#acc-pass', 'third333'); await B.press('#acc-pass', 'Enter'); await msg(B); ok(!await B.$('.ptab'), 'a wrong code'); await shot(B, 'forgot');
    await B.fill('#acc-code', (await dump()).mails.pop().code); await B.fill('#acc-pass', 'third333'); await B.press('#acc-pass', 'Enter'); await B.waitForSelector('.ptab');
    ok((await dump()).users['one@example.com'].pass === 'third333', 'forgotten password');
    /* out, and in again: the cloud comes back by itself */
    await B.click('#ptab-family'); await B.click('#cloud-out'); await B.waitForSelector('#acc-pass'); await enter(B, '', 'third333'); await B.waitForSelector('.ptab');
    await B.click('#ptab-family'); ok(await B.$('#cloud-sync'), 'the cloud after signing in again');

    /* no internet on the first day: the account starts here and joins the cloud later, and nothing in the cloud is lost */
    const C = await dev(); await net(C, false);
    await enter(C, 'two@example.com', 'secret77'); await msg(C); ok(!await C.$('#new-name'), 'signing in needs the internet');
    await C.click('#acc-new'); await C.waitForSelector('#new-name'); await kid(C, 'Ben');
    ok(!(await dump()).users['two@example.com'], 'no account in the cloud yet');
    await net(C, true); await again(C); await menu(C); await enter(C, '', 'secret77'); await C.waitForSelector('.ptab'); await C.waitForTimeout(500);
    d = await dump(); ok(d.users['two@example.com'] && /"Ben"/.test(JSON.stringify(d.saves[d.users['two@example.com'].id])), 'joined later');

    /* a family from before 2.46: a name and a code; its children stay */
    const old = { current: '', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }], players: [{ id: 'k', name: 'Kfir', parent: 'f', born: '2021-01' }], data: { k: { lang, stars: 7 } } };
    const D = await dev(old);
    ok(await D.$('.player') && !await D.$('#new-name'), 'old players play on'); await D.click('#btn-newkid');
    await D.fill('#lock-pin', '0000'); await D.press('#lock-pin', 'Enter'); ok(!await D.$('#acc-mail'), 'a wrong code');
    await D.fill('#lock-pin', '1234'); await D.press('#lock-pin', 'Enter'); await D.waitForSelector('#acc-mail'); await shot(D, 'upgrade');
    await enter(D, 'one@example.com', 'third333'); await D.waitForSelector('#new-name');
    s = await saved(D); ok(s.parents.length === 1 && !s.parents[0].pin && s.data.k.stars === 7 && s.players.map(q => q.name).sort().join() === 'Anna,Kfir' && s.players.every(q => q.parent === 'f'), 'the old family and the cloud family together');
    ok((await dump()).kids.filter(k => k.family === uid).length === 2, 'both in the cloud');

    /* two parents on one device see only their own children */
    await D.click('.player'); await menu(D); await enter(D, '', 'third333'); await D.waitForSelector('.ptab'); await D.click('#ptab-family'); await D.click('#cloud-out');
    await D.click('#acc-other'); await enter(D, 'two@example.com', 'secret77'); await D.waitForSelector('.ptab');
    await D.click('#btn-parents-close'); await D.waitForSelector('.player'); ok((await D.$$eval('.player b', l => l.map(x => x.textContent))).join() === 'Ben', 'only the children of the second parent');
    await D.click('#btn-family'); await shot(D, 'families'); await D.click('.player[data-id="f"]'); await enter(D, '', 'third333'); await D.waitForSelector('#new-name');
    ok((await D.$$('.player')).length === 2, 'back to the first parent');
  } catch (e) { bad.push(String(e).slice(0, 200) + (/account.js:\d+/g.exec(String(e.stack).split('\n').filter(l => /account.js/.test(l)).pop()) || '')); }
  srv.kill(); await b.close();
  console.log(lang, bad.length || errs.length ? 'FAIL' : 'ok', JSON.stringify({ bad, errs })); process.exit(bad.length || errs.length ? 1 : 0);
})();
