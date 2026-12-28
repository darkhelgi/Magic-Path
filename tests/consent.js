// What a parent decides about the data (2.51): statistics only after a yes, the password at every entry, names in the common
// rating only from the ready lists. node tests/consent.js dist/index.html ru|he [shots/consent]   (own stand-in server)
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
const [file, lang, out] = process.argv.slice(2), he = lang === 'he', P = 'secret77';
async function run(part) {
  const PORT = (he ? 5608 : 5601) + part, bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const srv = spawn(process.execPath, [path.join(__dirname, 'mock.js'), PORT], { stdio: 'ignore' }), url = 'http://localhost:' + PORT, key = { headers: { apikey: 'test' } };
  const dump = async () => (await fetch(url + '/__dump', key)).json(), last = [];
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  async function dev(seed, stats, l) {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); p.setDefaultTimeout(9000); last.push(p);
    p.on('pageerror', e => errs.push(String(e).slice(0, 300))); p.sent = 0; p.on('request', r => { if (/rpc\/tropinka_stat$/.test(r.url())) p.sent++; });
    await p.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); }, url);
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#acc-new');
    await p.evaluate(([l, s, st]) => { ZLS.setItem('zl-lang', l); if (s) ZLS.setItem('zl-players', JSON.stringify(s)); if (st) ZLS.setItem('zl-stats', st); }, [l || lang, seed, stats]);
    await again(p); return p;
  }
  const again = async p => { await p.waitForTimeout(800); await p.reload(); await p.waitForSelector('#panel .intro, #panel .map-page'); await p.waitForTimeout(1500); };
  const shot = async (p, n) => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  const saved = p => p.evaluate(() => JSON.parse(ZLS.getItem('zl-players'))), stat = p => p.evaluate(() => ZLS.getItem('zl-stats'));
  const hold = async p => { if (!await p.isVisible('#btn-parents')) await p.click('.player'); await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible' }); await p.mouse.up(); };
  const day = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const family = (id, kid, mail) => ({ current: '', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }], players: [{ id, name: kid, parent: 'f', born: '2019-03', rateName: 'Вася Пупкин' }],
    data: { [id]: { lang, stars: 7, days: { [day]: { n: 2, r: 9, w: 1, ms: 60000 } } } } });
  const enter = async (p, mail) => { await hold(p); await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter'); await p.waitForSelector('.ptab'); await p.click('#ptab-family');
    await p.fill('#acc-mail', mail); await p.fill('#acc-pass', P); await p.click('#acc-new'); await p.waitForSelector('#ratebox'); };
  const calm = async p => { await p.waitForFunction(() => { const m = document.querySelector('#rate-msg'); return m && m.textContent && !/…$/.test(m.textContent); }); return p.textContent('#rate-msg'); };
  const parts = [async () => {
    /* an old family: nothing goes out before the answer */
    const A = await dev(family('k', 'Kfir')); await A.waitForTimeout(4500); ok(!A.sent && await stat(A) === null, 'sent without asking');
    await hold(A); await A.fill('#lock-pin', '1234'); await A.press('#lock-pin', 'Enter'); await A.waitForSelector('#stats-ask'); await shot(A, 'ask');
    if (he) ok(!/[А-Яа-яЁё]/.test((await A.textContent('#parents-body')).replace(/Папа/g, '')), 'Russian in the Hebrew page');
    await A.click('[data-stats="0"]'); ok(await stat(A) === '0' && !await A.$('#stats-ask') && !await A.$('#stats-on:checked') && !A.sent, 'a no');
    await A.click('#ptab-settings'); await A.click('#stats-on'); await A.waitForTimeout(500); ok(await stat(A) === '1' && A.sent === 1, 'a yes in the settings');
    /* the first screen (2.66): what the account is for stands under the fields, the language is changed beside them and what is typed stays */
    const F = await dev(), top = (p, q) => p.$eval(q, e => e.getBoundingClientRect().top); ok(await top(F, '#acc-form .hint') > await top(F, '#acc-pass') && await top(F, '#acc-lang') < await top(F, '#acc-mail'), 'the order on the first screen');
    ok(await F.textContent('#acc-lang') === await F.textContent('#lang-label'), 'the two language buttons differ');
    await F.fill('#acc-mail', 'typed@example.com'); await F.fill('#acc-pass', P); await F.check('#acc-stats'); await F.click('#acc-lang');
    ok(await F.evaluate(() => LANG) === (he ? 'ru' : 'he') && await F.inputValue('#acc-mail') === 'typed@example.com' && await F.inputValue('#acc-pass') === P && await F.isChecked('#acc-stats'), 'lost with the language');
    await F.click('#acc-lang'); ok(await F.evaluate(() => LANG) === lang, 'back to the language'); if (he) ok(!/[А-Яа-яЁё]/.test((await F.textContent('#panel')).replace('Русский', '')), 'Russian on the Hebrew first screen');
    /* the form of a new account: the box is empty, and what it says is kept */
    for (const yes of [false, true]) {
      const B = await dev(); ok(!await B.isChecked('#acc-stats'), 'ticked in advance'); if (yes) { await B.check('#acc-stats'); await shot(B, 'form'); }
      await B.fill('#acc-mail', yes + '@example.com'); await B.fill('#acc-pass', '123'); await B.click('#acc-new'); ok(await stat(B) === null, 'kept before the account is there');
      await B.fill('#acc-pass', P); await B.click('#acc-new'); await B.waitForSelector('#new-name'); ok(await stat(B) === (yes ? '1' : '0'), 'the box says ' + yes);
    }
  }, async () => {
    /* the password every time, whatever way the page was closed */
    const A = await dev(); await A.fill('#acc-mail', 'lock@example.com'); await A.fill('#acc-pass', P); await A.click('#acc-new'); await A.waitForSelector('#new-name');
    await A.fill('#new-name', 'Anna'); await A.click('#new-player .go'); await A.click('[data-age="6"]'); await A.waitForSelector('#btn-go');
    for (const how of ['first', 'button', 'Escape']) {
      if (how === 'button') await A.click('#btn-parents-close'); if (how === 'Escape') await A.keyboard.press('Escape');
      if (how !== 'first') ok(!await A.isVisible('#parents') && !(await A.textContent('#parents-body')), 'left behind after: ' + how);
      await hold(A); ok(!await A.$('.ptab') && await A.isVisible('#acc-pass') && !await A.isVisible('#btn-bug'), 'open without the password: ' + how);
      if (how === 'first') await shot(A, 'lock');
      await A.fill('#acc-pass', P); await A.click('#acc-in'); await A.waitForSelector('.ptab'); ok(await A.isVisible('#btn-bug'), 'in: ' + how);
    }
    /* an old profile: the code opens the way to one new player, not to the next */
    const D = await dev(family('k', 'Kfir')); for (const i of [1, 2]) { await D.click('#btn-newkid'); await D.waitForSelector('#panel form'); ok(await D.$('#lock-pin'), 'the code, time ' + i);
      if (i === 1) { await D.fill('#lock-pin', '1234'); await D.press('#lock-pin', 'Enter'); await D.waitForSelector('#acc-mail'); await D.click('#btn-cancel'); } }
  }, async () => {
    const A = await dev(family('k', 'Kfir'), '0');
    await enter(A, 'a@example.com'); let t = await A.textContent('#ratebox'); if (he) ok(!/[А-Яа-яЁё]/.test(t), 'Russian in the Hebrew box');
    ok(!await A.isChecked('[data-share]'), 'in the rating without a tick');
    await A.selectOption('[data-rwho]', '4'); await calm(A); await A.selectOption('[data-rhow]', '0'); await calm(A); /* the squirrel is she in Russian */
    ok(await A.$eval('[data-rhow]', s => s.options[0].textContent) === (he ? 'אמיץ' : 'Смелая'), 'the word agrees with the animal');
    await A.check('[data-share]'); await calm(A); await A.$eval('#ratebox', e => e.scrollIntoView()); await shot(A, 'names');
    let d = await dump(); ok(d.kids.length === 1 && d.kids[0].public && d.kids[0].name === '0-4', 'the numbers on the server');
    ok(!/Пупкин/.test(JSON.stringify(d) + JSON.stringify(await saved(A))), 'the old typed name is still there');
    /* another family wants the same name and gets a free one */
    const C = await dev(family('z', 'Dan'), '0'); await enter(C, 'c@example.com'); await C.selectOption('[data-rwho]', '4'); await calm(C); await C.selectOption('[data-rhow]', '0'); await calm(C);
    await C.check('[data-share]'); await C.waitForFunction(() => /»/.test((document.querySelector('#rate-msg') || {}).textContent)); await shot(C, 'taken');
    d = await dump(); ok(d.kids.length === 2 && d.kids.every(k => k.public) && d.kids[0].name !== d.kids[1].name && await C.isChecked('[data-share]'), 'the same name twice');
    /* what everybody sees: words in their own language, never a typed name */
    await fetch(url + '/__dump', key); const board = [{ id: '1', name: '0-4', stage: 4, xp: 9, rank: 1, stars: 1, face: {} }, { id: '2', name: 'Вася <b>Пупкин', stage: 4, xp: 8, rank: 1, stars: 1, face: {} }, { id: '3', name: '99-99', stage: 4, xp: 7, rank: 1, stars: 1, face: {} }, { id: '4', name: '10-2', stage: 4, xp: 6, rank: 1, stars: 1, face: {} }];
    for (const l of ['ru', 'he']) {
      const W = await dev(family('w', 'Kid'), '0', l); await W.route(/tropinka_board/, r => r.fulfill({ json: board, headers: { 'access-control-allow-origin': '*' } }));
      await W.click('.player'); await W.click('#btn-rating'); await W.click('[data-btab="world"]'); await W.waitForSelector('#world-list .card');
      const n = await W.$$eval('#world-list .card b', x => x.map(y => y.textContent)); ok(n.length === 2 && n[0] === (l === 'he' ? 'סְנָאִי אַמִּיץ' : 'Смелая Белка'), 'the board in ' + l + ': ' + n.join());
      ok(await W.$$eval('#world-list .card b', x => x.every(y => y.scrollWidth <= y.clientWidth + 1)), 'a long name is cut'); if (l === lang) await shot(W, 'board');
    }
    /* the last decision wins on the second device too */
    const B = await dev(null, '0'); await B.fill('#acc-mail', 'a@example.com'); await B.fill('#acc-pass', P); await B.click('#acc-in'); await B.waitForSelector('.player');
    ok((await saved(B)).players[0].rn === '0-4' && (await saved(B)).players[0].share, 'the name came along');
    await A.uncheck('[data-share]'); await calm(A); d = await dump(); ok(d.kids.filter(k => k.public).length === 1, 'out of the rating');
    await again(B); await B.waitForTimeout(6000); d = await dump(); ok(d.kids.filter(k => k.public).length === 1 && !(await saved(B)).players[0].share, 'the second device put the child back');
  }];
  try { await parts[part](); } catch (e) { bad.push(String(e).slice(0, 300) + ((String(e.stack).match(/consent.js:\d+/g) || []).pop() || '')); }
  if (out && bad.length) for (const [i, p] of last.entries()) await p.screenshot({ path: out + '-fail-' + part + i + '.png' }).catch(() => {});
  srv.kill(); await b.close(); return { bad, errs };
}
Promise.all([0, 1, 2].map(run)).then(r => {
  const bad = [].concat(...r.map(x => x.bad)), errs = [].concat(...r.map(x => x.errs)), no = bad.length || errs.length;
  console.log(lang, no ? 'FAIL' : 'ok', JSON.stringify({ bad, errs })); process.exit(no ? 1 : 0);
});
