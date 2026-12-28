// The game in parts, as it lies on the site (3.6): what the first visit fetches, what a visit after a new release fetches,
// a broken connection, a file that is gone, the mini-games and tales that must wait for their pictures, the children's record.
// python tools/build.py --site && node tests/modules.js dist/site ru|he [shots/modules]   -> JSON; "bad" lists what went wrong
const { chromium } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path'), crypto = require('crypto');
(async () => {
  const [dir, lang, out] = process.argv.slice(2), he = lang === 'he', mark = '  if (hot && hot.ready) hot.ready(boot);', bad = [], errs = [], told = {};
  let page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  if (page.split(mark).length !== 2) throw new Error('hook place not found');
  page = page.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark);
  const mods = JSON.parse(page.match(/TROPINKA_MODULES = (\{.*?\});<\/script>/)[1]), names = m => [].concat(...Object.values(m)).map(f => f[0]);
  const files = {}; fs.readdirSync(path.join(dir, 'm')).filter(n => !/^list-/.test(n)).forEach(n => { files[n] = fs.readFileSync(path.join(dir, 'm', n)); });
  if (names(mods).sort().join() !== Object.keys(files).sort().join()) bad.push('the list of files and the folder differ');
  names(mods).forEach(n => { if (!n.includes(crypto.createHash('sha256').update(files[n]).digest('hex').slice(0, 16))) bad.push(n + ': the name does not follow from the contents'); });

  /* the site: may be broken on purpose; asked — the files it was asked for since the last look */
  let asked = [], how = () => null, html = page;
  const web = http.createServer((q, r) => {
    const n = q.url.split('?')[0].replace(/^\/(m\/)?/, '');
    if (!n) { r.setHeader('Content-Type', 'text/html; charset=utf-8'); asked.push('page'); return r.end(html); }
    if (q.url.startsWith('/site/m/')) return far(n.replace('site/m/', ''), r);
    if (!q.url.startsWith('/m/')) { r.writeHead(404); return r.end(); }
    asked.push(n);
    const h = how(n);
    if (h === 'cut') return q.socket.destroy();
    if (h === 'hang') return;
    if (h === 'login') { r.setHeader('Content-Type', 'text/html'); return r.end('<html>please sign in</html>'); }
    if (!files[n] || h === 'gone') { r.writeHead(404); return r.end(); }
    r.setHeader('Cache-Control', 'no-store'); r.end(files[n]);
  });
  /* the site, as the Windows program sees it */
  let distant = [], list = null; const far = (n, r) => {
    r.setHeader('Access-Control-Allow-Origin', '*'); distant.push(n);
    if (n === 'list-9.10.json' && list) return r.end(JSON.stringify(list));
    if (!list || !files[n]) { r.writeHead(404); return r.end(); }
    r.end(files[n]);
  };
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + web.address().port + '/', b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const look = () => { const a = asked; asked = []; return a; }, mine = l => l.filter(n => n !== 'page');
  const size = l => +(mine(l).reduce((s, n) => s + files[n].length, 0) / 1e6).toFixed(1);
  const T = (p, c) => p.evaluate(c => window.__t(c), c), box = '.sc-box:not(.pk-box), .tl-box';
  const start = async () => {
    const c = await b.newContext({ locale: he ? 'he-IL' : 'ru-RU', viewport: { width: 1280, height: 800 } });
    await c.route(/supabase\.co/, r => r.abort());
    await c.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test')); const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onend && u.onend({}); }, 10); });
    return c;
  };
  const visit = async (c, what) => { const p = await c.newPage(); p.on('pageerror', e => errs.push(what + ': ' + String(e).slice(0, 300))); await p.goto(url, { waitUntil: 'commit' }); return p; };
  const player = async (p, age) => { await p.waitForSelector('#acc-mail'); await require('./parent')(p); await p.fill('#new-name', he ? 'מיה' : 'Мия'); await p.click('#new-player .go'); await p.click('[data-age="' + age + '"]'); await p.waitForSelector('#btn-go'); tales = await T(p, 'Tales.list(LANG).length > 0'); };
  const kept = p => p.evaluate(async () => (await (await caches.open('tropinka-modules')).keys()).map(r => r.url.split('/').pop()));
  let tales = true; /* the language has them */
  /* everything this language needs is in the store */
  const need = m => Object.keys(m).filter(k => k !== 'voice-' + (he ? 'ru' : 'he') && !(he && /^song-(\d|sleep)$|lullaby/.test(k) || !he && /^song-he/.test(k) || !tales && /tales/.test(k)));
  const all = async (p, m, what) => {
    const want = need(m).reduce((l, k) => l.concat(m[k].map(f => f[0])), []);
    for (let i = 0; i < 240; i++) { const k = await kept(p); if (want.every(n => k.includes(n))) return k; await p.waitForTimeout(250); }
    const k = await kept(p); bad.push(what + ': not in the store after a minute: ' + want.filter(n => !k.includes(n)).slice(0, 5)); return k;
  };
  const shot = async (p, n) => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };

  /* 1. the first visit, 2. the second one, 3. a visit after a release */
  async function visits() {
    const c = await start(); let p = await visit(c, 'first'); await player(p, 6);
    let k = await all(p, mods, 'first visit'), l = look(); told.first = size(l);
    const other = mods['voice-' + (he ? 'ru' : 'he')].map(f => f[0]);
    if (l.some(n => other.includes(n))) bad.push('first visit: fetched the voice of the other language');
    if (new Set(mine(l)).size !== mine(l).length) bad.push('first visit: a file was fetched twice');
    await p.close(); p = await visit(c, 'second'); await p.waitForSelector('#btn-go'); await p.waitForTimeout(6000);
    l = look(); if (mine(l).length) bad.push('second visit: fetched again: ' + mine(l).slice(0, 5));
    const clips = await p.evaluate(() => MyVoice.packCount()); told.clips = clips; const inPack = mods['voice-' + lang].reduce((s, f) => s + JSON.parse(files[f[0]].toString('latin1').match(/voice\.json(\{.*\})PK/s)[1]).clips.length, 0); if (clips !== inPack) bad.push('second visit: ' + clips + ' phrases of the narrator instead of ' + inPack);
    await T(p, 'startGame()'); await p.waitForTimeout(2500); await shot(p, 'path');
    if (mine(look()).length) bad.push('second visit: the path fetched something');
    /* a release: one picture file and one voice file have changed, the songs have not */
    const next = JSON.parse(JSON.stringify(mods)), fresh = [], gone = [];
    const change = (id, i, f) => { const was = next[id][i][0], data = f(files[was]), n = was.replace(/[0-9a-f]{16}/, crypto.createHash('sha256').update(data).digest('hex').slice(0, 16)); files[n] = data; next[id][i] = [n, data.length]; fresh.push(n); gone.push(was); };
    change('art-potion', 0, d => Buffer.from(d.toString('utf8') + ' ')); change('voice-' + lang, 3, d => { const q = Buffer.from(d); q[10] ^= 1; return q; });
    html = page.replace(JSON.stringify(mods), () => JSON.stringify(next));
    await p.close(); look(); p = await visit(c, 'release'); await p.waitForSelector('#btn-go', { timeout: 20000 }).catch(() => bad.push('release: the child is gone'));
    k = await all(p, next, 'release'); l = look(); told.release = size(l);
    if (mine(l).sort().join() !== fresh.slice().sort().join()) bad.push('release: fetched ' + mine(l).length + ' files instead of the 2 changed');
    await p.waitForTimeout(1500); k = await kept(p); if (gone.some(n => k.includes(n))) bad.push('release: the old files stay in the store');
    if (!await p.$('#btn-go')) bad.push('release: the child is gone');
    /* the other language brings its voice */
    await p.click('#btn-lang'); await p.waitForFunction(l => LANG !== l, lang); const v = other; let k2;
    for (let i = 0; i < 120; i++) { k2 = await kept(p); if (v.every(n => k2.includes(n))) break; await p.waitForTimeout(250); }
    if (!v.every(n => k2.includes(n))) bad.push('the other language: its voice has not come');
    html = page; await c.close();
  }
  /* 4. every game, tale and the lullaby open when nothing is here yet, and wait with a sign while the pictures come */
  async function games() {
    const c = await start(), p = await visit(c, 'games'), late = [];
    const hold = /^art-(scales|puzzles|potion|station|tales|lullaby)|^song/; let shut = true; how = n => shut && hold.test(n) ? 'cut' : null;
    await player(p, 6);
    for (const [g, call, pack] of [['scales', 'runScales(true)'], ['puzzle', 'puzzleTime()'], ['potion', 'runPotion(null,true)'], ['station', 'runStation(null,true)'], ['tales', 'renderTales'], ['diary', 'renderDiary']].filter(x => tales || x[0] !== 'tales')) {
      if (g === 'tales') await p.click('#btn-tales'); else await T(p, 'void ' + call + (g === 'diary' ? '()' : ''));
      const w = await p.waitForSelector('.pk-box', { timeout: 3000 }).catch(() => null); if (!w) { bad.push(g + ': no sign that the pictures are on their way'); continue; }
      if (g === 'scales') { await p.waitForTimeout(700); await shot(p, 'wait'); await p.waitForTimeout(8000); await shot(p, 'wait-long'); }
      await p.click('.pk-box .sc-close'); await p.waitForTimeout(200);
      if (await p.$('.sc-box')) bad.push(g + ': the window does not close');
      if (await T(p, 'S.phase') !== 'start') bad.push(g + ': after closing the phase is ' + await T(p, 'S.phase'));
    }
    /* on the path the game gives way */
    await T(p, 'startGame()'); await p.waitForTimeout(600); await T(p, 'void meetScales(run)'); await p.waitForSelector('.pk-box'); const t0 = Date.now();
    await p.waitForSelector('.pk-box', { state: 'detached', timeout: 12000 }).catch(() => bad.push('path: the game does not give way')); told.gaveWay = Date.now() - t0;
    await p.waitForTimeout(800); if (await T(p, 'S.phase') !== 'play') bad.push('path: no next task, phase ' + await T(p, 'S.phase'));
    await T(p, 'toStart()'); shut = false; await p.evaluate(() => window.dispatchEvent(new Event('online')));
    for (const [g, call] of [['scales', 'runScales(true)'], ['puzzle', 'puzzleTime()'], ['potion', 'runPotion(null,true)'], ['station', 'runStation(null,true)']].concat(!tales ? [] : he ? [['tale', 'runTale("3",true)']] : [['tale', 'runTale("3",true)'], ['lullaby', 'runLullaby()']])) {
      await T(p, 'void ' + call); await p.waitForSelector(box, { timeout: 30000 }).catch(() => bad.push(g + ': did not open')); await p.waitForTimeout(500); await shot(p, g);
      const broken = await p.evaluate(s => [...document.querySelectorAll(s)].flatMap(e => [...e.querySelectorAll('img')]).filter(i => i.complete && !i.naturalWidth && i.getAttribute('src')).length, box); if (broken) bad.push(g + ': ' + broken + ' broken pictures');
      await T(p, 'goHome()'); await p.waitForTimeout(400);
      if (await p.$(box)) bad.push(g + ': does not close');
    }
    if (tales) { await p.click('#btn-tales'); await p.waitForSelector('.tcard', { timeout: 20000 }).catch(() => bad.push('the album did not open')); await p.waitForTimeout(400); await shot(p, 'album'); }
    if (!he) { await T(p, 'void Song.play("1",0).then(function(r){window.__song=r})'); await p.waitForFunction(() => window.__song !== undefined, null, { timeout: 15000 }).catch(() => {}); if (await p.evaluate(() => window.__song) !== true) bad.push('the song does not play'); }
    how = () => null; await c.close();
  }
  /* 5. a public network answers with its own page, the line breaks: the files come later and nothing wrong is kept */
  async function troubles() {
    const c = await start(); let n = 0; how = f => (/^art-hero/.test(f) && n++ < 9 ? (n % 2 ? 'login' : 'cut') : null); look();
    const p = await visit(c, 'troubles'); await player(p, 3); await T(p, 'startGame()'); await all(p, mods, 'troubles');
    const wrong = await p.evaluate(async m => { const c = await caches.open('tropinka-modules'), l = []; for (const f of [].concat(...Object.values(m))) { const r = await c.match('m/' + f[0]); if (r && (await r.arrayBuffer()).byteLength !== f[1]) l.push(f[0]); } return l; }, mods);
    if (wrong.length) bad.push('troubles: wrong files in the store: ' + wrong);
    how = () => null; await c.close();
  }
  /* 6. the page is older than the site: it opens anew once, not in a circle and not in the middle of a path */
  async function old() {
    const c = await start(); look(); how = f => (/^art-(forest|station)/.test(f) ? 'gone' : null);
    const p = await visit(c, 'old'); await p.waitForSelector('#acc-mail'); await require('./parent')(p); await p.waitForTimeout(5000);
    await p.reload(); await p.waitForTimeout(5000); const k = look().filter(x => x === 'page').length; told.reloads = k; if (k !== 3) bad.push('old: the page was opened ' + k + ' times instead of 3: at first, anew by itself, by the reload');
    how = () => null; await c.close();
  }
  /* 7. the children of the version in one file are still here when the same address gives the game in parts */
  async function upgrade() {
    const one = path.join(dir, '..', 'index.html'); if (!fs.existsSync(one)) return;
    const c = await start(); html = fs.readFileSync(one, 'utf8').replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark); let p = await visit(c, 'one file'); await player(p, 6); await p.waitForTimeout(1500);
    const was = await p.evaluate(() => localStorage.length); html = page; await p.close(); p = await visit(c, 'in parts');
    await p.waitForSelector('#btn-go', { timeout: 20000 }).catch(() => bad.push('upgrade: the child is gone'));
    if (await T(p, 'DB.players.length === 1 && DB.current === DB.players[0].id && DB.players[0].name') !== (he ? 'מיה' : 'Мия')) bad.push('upgrade: no record');
    told.kept = [was, await p.evaluate(() => localStorage.length)]; await c.close();
  }
  /* 8. the Windows program: the full installer has every part inside, an update brings the page alone and the changed parts come from the site */
  async function windows() {
    const c = await start(), wait = async (what, f, sec) => { for (let i = 0; i < sec * 5; i++) { if (await f().catch(() => false)) return true; await new Promise(r => setTimeout(r, 200)); } bad.push('windows: ' + what); return false; };
    await c.addInitScript(s => {
      window.TROPINKA_SITE = s; window.__calls = [];
      const invoke = (cmd, a) => { __calls.push(cmd + (a && a.light !== undefined ? ':' + a.light : '')); return Promise.resolve(cmd === 'update_check' && !sessionStorage.getItem('updated') ? '9.10.0' : undefined); };
      window.__TAURI__ = { core: { invoke, Channel: function () {} } };
    }, url + 'site/');
    let p = await visit(c, 'windows'); await player(p, 6); await p.waitForSelector('.newver .u-go'); await p.waitForTimeout(6000);
    if (distant.length) bad.push('windows: the full program asked the site for ' + distant); if ((await kept(p)).length) bad.push('windows: the full program keeps its parts twice');
    /* the site does not answer: the whole installer */
    await p.click('.newver .u-go'); await wait('no full installer when the site is silent', async () => (await p.evaluate(() => __calls)).includes('update_download:false'), 5);
    /* two parts are new */
    const next = JSON.parse(JSON.stringify(mods)), fresh = [];
    for (const id of ['art-potion', 'voice-he']) { const was = next[id][0][0], n = was.replace(/[0-9a-f]{16}/, 'f'.repeat(16)), d = Buffer.concat([files[was]]); files[n] = d; next[id][0] = [n, d.length]; fresh.push(n); }
    list = next; distant = []; await p.reload(); await p.waitForSelector('.newver .u-go'); await p.click('.newver .u-go');
    await wait('no light update', async () => (await p.evaluate(() => __calls)).includes('update_install'), 40);
    const calls = await p.evaluate(() => __calls); if (!calls.includes('update_download:true') || calls.includes('update_download:false')) bad.push('windows: the update was not light: ' + calls);
    if (distant.filter(n => !/^list/.test(n)).sort().join() !== fresh.sort().join()) bad.push('windows: from the site came ' + distant.length + ' files: ' + distant.slice(0, 5));
    const k = await kept(p); if (names(next).some(n => !k.includes(n))) bad.push('windows: before the update not everything is in the store');
    /* the light program without the internet */
    list = null; distant = []; asked = []; html = page.replace(JSON.stringify(mods), () => JSON.stringify(next)).replace('window.TROPINKA_MODULES = ', () => 'window.TROPINKA_LIGHT = 1; window.TROPINKA_MODULES = ');
    await p.evaluate(() => sessionStorage.setItem('updated', 1)); await p.reload(); await p.waitForSelector('#btn-go'); await p.waitForTimeout(4000); await T(p, 'void runPotion(null,true)'); await p.waitForSelector(box, { timeout: 5000 }).catch(() => bad.push('windows: the potion does not open after the update'));
    if (distant.length || mine(look()).length) bad.push('windows: after the update something is still missing: ' + distant.slice(0, 5));
    const clips = await p.evaluate(() => MyVoice.packCount()); if (clips < 1000) bad.push('windows: only ' + clips + ' phrases after the update');
    html = page; await c.close();
  }
  const only = process.env.ONLY;
  for (const f of [visits, games, troubles, old, upgrade, windows]) if (!only || only === f.name) await f().catch(e => bad.push(f.name + ': ' + String(e).slice(0, 400)));
  console.log(JSON.stringify({ lang, bad, errs, told }, null, 1));
  await b.close(); web.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
