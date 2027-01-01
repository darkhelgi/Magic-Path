// What a phone and a quick finger showed in the audit (3.3): the way out stays on the screen with a long name and at the end of the path,
// the page of the writing monster is in sight whole, two quick taps open one mini-game, "На главную" leaves no window behind,
// the narrator is silent while the game is hidden, and the first page works before the narrator's voice has come.
// node tests/phone.js dist/index.html ru|he [shots/phone]   -> JSON; "bad" lists what went wrong
const { chromium } = require('playwright'), fs = require('fs'), http = require('http');
(async () => {
  const [file, lang, out] = process.argv.slice(2), he = lang === 'he', mark = '  if (hot && hot.ready) hot.ready(boot);';
  let html = fs.readFileSync(file, 'utf8');
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  html = html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark);
  const cut = html.lastIndexOf('<script type="application/octet-stream" id="voice-pack">'), whole = Buffer.from(html), first = Buffer.from(html.slice(0, cut + 1000)); html = null;
  const web = http.createServer((q, r) => {
    if (q.url !== '/' && q.url !== '/slow') { r.writeHead(404); return r.end(); }
    r.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (q.url === '/') r.end(whole); else r.write(first); /* the voice never comes */
  });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + web.address().port, b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), bad = [], errs = [];
  const sizes = { phone: [390, 844], small: [360, 640], lying: [844, 390] };
  async function open(name, width, height, way, name2) {
    const p = await (await b.newContext({ locale: 'ru-RU', viewport: { width, height }, hasTouch: true })).newPage();
    p.on('pageerror', e => errs.push(name + ': ' + String(e).slice(0, 300)));
    await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test'));
      window.__said = 0; const S = window.speechSynthesis; if (S) S.speak = u => { window.__said++; setTimeout(() => { u.onend && u.onend({}); }, 10); }; }, lang);
    await p.goto(url + way, { waitUntil: 'commit' }); await p.waitForSelector('#acc-mail', { timeout: 20000 });
    if (await p.evaluate(l => LANG !== l, lang)) { await p.click('#btn-lang'); await p.waitForFunction(l => LANG === l && document.getElementById('acc-mail'), lang, { timeout: 20000 }); await p.waitForTimeout(300); }
    await require('./parent')(p);
    await p.fill('#new-name', name2); await p.click('#new-player .go'); await p.click('[data-age="6"]'); await p.waitForSelector('#btn-go');
    return p;
  }
  const T = (p, c) => p.evaluate(c => window.__t(c), c);
  /* everything in the list is whole on the screen */
  const inSight = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetWidth).map(e => { const q = e.getBoundingClientRect(); return { id: e.id || e.className, bad: q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1 }; }), sel);
  async function screens(n) {
    const p = await open(n, ...sizes[n], '/', he ? 'אלכסנדרה-מריה' : 'Александра-Мария');
    const look = async (what, sel, least) => { const l = await inSight(p, sel); if (l.length < least) bad.push(n + ' ' + what + ': only ' + l.length + ' things found'); l.filter(x => x.bad).forEach(x => bad.push(n + ' ' + what + ': ' + x.id + ' is off the screen')); if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '-' + what + '.png' }); };
    await look('start', '.bar .tool, #btn-who, .level-line', 6);
    await T(p, 'startGame(),S.right=9,S.done=10,finish(run)'); await p.waitForTimeout(2000); await look('end', '.bar .tool, .steps', 5);
    for (const mode of ['copy', 'trace', 'boss']) {
      await T(p, 'toStart(),startGame(),' + (mode === 'boss' ? 'meetBoss(run)' : 'meetMonster(run)')); await p.waitForTimeout(500);
      /* the widest letters */
      await T(p, 'S.monster.ch="' + (he ? 'ש' : 'Щ') + '"' + (mode === 'boss' ? '' : ',S.monster.mode="' + mode + '"') + ',renderWrite()');
      await p.evaluate(t => { document.getElementById('feedback').textContent = t; }, he ? 'כִּמְעַט! נַסּוּ שׁוּב.' : 'Почти получилось! Попробуй ещё раз.');
      await look('monster-' + mode, '#pad, .sample, #btn-write, #btn-erase, #btn-listen, #feedback, .write-side h2', mode === 'copy' ? 7 : 6);
      const s = await p.evaluate(() => { const a = document.getElementById('pad').getBoundingClientRect(), s = document.querySelector('.sample'), c = s && s.getBoundingClientRect(); return { pad: a.width, over: !!c && Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1 }; });
      if (s.pad < 185) bad.push(n + ' monster-' + mode + ': the pad is only ' + Math.round(s.pad)); if (s.over) bad.push(n + ' monster-' + mode + ': the sample lies over the pad');
    }
    await p.context().close();
  }
  async function taps() {
    const p = await open('taps', 1280, 800, '/', he ? 'מיה' : 'Мия'), boxes = '.sc-box, .bl-box';
    for (const g of ['balloons', 'scales', 'train', 'puzzle', 'rhyme', 'potion']) {
      await T(p, 'toStart(),renderGames()'); const q = await (await p.waitForSelector('[data-game="' + g + '"]')).boundingBox();
      await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(700);
      const k = await p.evaluate(s => document.querySelectorAll(s).length, boxes); if (k !== 1) bad.push(g + ': two quick taps opened ' + k + ' windows');
      await T(p, 'exitAsk()'); await p.evaluate(() => { window.close = () => {}; }); await p.click('.exitbox .e-yes'); await p.click('.exitbox .e-home'); await p.waitForTimeout(700);
      if (await p.evaluate(s => document.querySelectorAll(s).length, boxes)) bad.push(g + ': the window stays over the first page after "На главную"');
      if (await T(p, 'S.phase') === 'rating') bad.push(g + ': "На главную" did not lead home');
      /* after a game is closed it opens again */
      await T(p, 'renderGames()'); await p.click('[data-game="' + g + '"]'); await p.waitForTimeout(500);
      if (await p.evaluate(s => document.querySelectorAll(s).length, boxes) !== 1) bad.push(g + ': does not open the second time');
      await p.evaluate(() => document.querySelectorAll('.sc-box .sc-close, .bl-box .bl-close').forEach(c => c.click())); await p.waitForTimeout(400);
      await p.click('[data-game="' + g + '"]'); await p.waitForTimeout(500);
      if (await p.evaluate(s => document.querySelectorAll(s).length, boxes) !== 1) bad.push(g + ': does not open again from the same page');
      await p.evaluate(() => document.querySelectorAll('.sc-box .sc-close, .bl-box .bl-close').forEach(c => c.click())); await p.waitForTimeout(300);
    }
    await p.context().close();
  }
  async function hidden() {
    const p = await open('hidden', 1280, 800, '/', he ? 'מיה' : 'Мия');
    await p.waitForFunction(l => MyVoice.count(l) > 100, lang, { timeout: 30000 });
    const r = await p.evaluate(async () => {
      let n = 0; const s0 = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { n++; return s0.apply(this, arguments); }; window.__said = 0;
      const wait = ms => new Promise(r => setTimeout(r, ms)), T = window.__t, hide = v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
      T('Voice.say(ruHe("Верно! Теперь это твоё. Верно! Теперь это твоё. Верно!", "נָכוֹן! נָכוֹן! נָכוֹן! נָכוֹן! נָכוֹן!"))');
      await wait(700); const spoke = n; hide(true); const a = n + window.__said; T('Voice.say(ruHe("Верно!", "נָכוֹן!"))'); await wait(3500); const quiet = n + window.__said - a;
      hide(false); const c = n; T('Voice.say(ruHe("Верно!", "נָכוֹן!"))'); await wait(700); return { spoke, quiet, back: n - c };
    });
    if (!r.spoke) bad.push('the narrator said nothing at all'); if (r.quiet) bad.push('the narrator goes on in the background: ' + r.quiet + ' phrases'); if (!r.back) bad.push('the narrator is silent after the return');
    await p.context().close();
  }
  async function slow() { /* the first page takes the taps while the voice is still on its way */
    const p = await open('slow', 1280, 800, '/slow', he ? 'מיה' : 'Мия'); await p.click('#btn-go'); await p.waitForFunction(() => document.getElementById('app').dataset.phase !== 'start', null, { timeout: 8000 });
    if (await p.evaluate(() => document.readyState) !== 'loading') bad.push('slow: the page was not cut'); await p.context().close();
  }
  await Promise.all([...Object.keys(sizes).map(n => () => screens(n)), taps, hidden, slow].map(f => f().catch(e => bad.push((f.name || 'screens') + ': ' + String(e).split('\n').slice(0, 2).join(' ')))));
  console.log(JSON.stringify({ lang, bad, errs }, null, 1));
  await b.close(); web.closeAllConnections(); web.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
