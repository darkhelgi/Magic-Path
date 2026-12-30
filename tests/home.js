// The first page of a child (2.90): the map with the levels, the shelf of pictures, the page of mini-games.
// On every screen size the way on, the open levels and the shelf are in sight and take the taps; the chosen level moves the hero;
// flags and crowns show the paths; the mini-games play five times a day without gifts and come back to their page.
// node tests/home.js dist/index.html ru|he [shots/home]   (SIZES=phone,desk: only these)   -> JSON; "bad" lists what went wrong
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2), he = lang === 'he', html = fs.readFileSync(file, 'utf8'), mark = "  if (hot && hot.ready) hot.ready(boot);";
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'home-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), errs = [], bad = [];
  /* over http: a page opened from a file, even an empty one, sometimes finds its storage empty after a reload in the test browser */
  const web = require('http').createServer((q, r) => { if (q.url !== '/') { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); fs.createReadStream(tmp).pipe(r); });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const sizes = { tablet: [1280, 800], upright: [800, 1280], phone: [390, 844], small: [360, 640], lying: [844, 390], desk: [1366, 768], wide: [1920, 1080] };
  await Promise.all(Object.entries(sizes).filter(([n]) => !process.env.SIZES || process.env.SIZES.split(',').includes(n)).map(([n, wh]) => run(n, wh).catch(e => bad.push(n + ': ' + String(e).split('\n')[0]))));
  async function run(n, [width, height]) {
    const p = await (await b.newContext({ locale: 'ru-RU', viewport: { width, height } })).newPage(), T = c => p.evaluate(c => window.__t(c), c);
    const ok = (c, m) => { if (!c) bad.push(n + ': ' + m); }, shot = async k => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '-' + k + '.png' }); };
    p.on('pageerror', e => errs.push(n + ': ' + String(e).slice(0, 300)));
    await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test'));
      const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 10); }, lang);
    await p.goto('http://127.0.0.1:' + web.address().port + '/'); await p.waitForSelector('#acc-mail');
    if (he && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1200); }
    await require('./parent')(p);
    await p.fill('#new-name', he ? 'מִיָּה' : 'Мия'); await p.click('#new-player .go'); await p.click('[data-age="7"]'); await p.waitForSelector('#btn-go');
    /* everything a finger needs is on the screen and nothing lies over it */
    const look = (name, sel) => p.evaluate(sel => {
      const bad = [], view = document.querySelector('.map-view'), v = view && view.getBoundingClientRect(), boxes = {};
      document.querySelectorAll(sel).forEach(e => {
        const q = e.getBoundingClientRect(), id = e.id || e.dataset.game || e.className, x = q.left + q.width / 2, y = q.top + q.height / 2, level = e.classList.contains('level');
        if (level && v && (x < v.left || x > v.right)) return; /* the map slides under the finger */
        if (q.width < 40 || q.height < 40) bad.push(id + ' is small: ' + Math.round(q.width) + '×' + Math.round(q.height));
        if (!level && (q.left < -1 || q.right > innerWidth + 1 || q.top < -1 || q.bottom > innerHeight + 1)) { bad.push(id + ' is off the screen'); return; }
        const t = document.elementFromPoint(x, y); if (!t || !(e === t || e.contains(t))) bad.push(id + ' is covered by ' + (t && (t.id || t.className)));
        if (!level) boxes[id] = q;
      });
      const line = document.querySelector('.level-line'), copy = document.querySelector('.map-page .copy'); if (line) boxes.line = line.getBoundingClientRect(); if (copy) boxes.copy = copy.getBoundingClientRect();
      const k = Object.keys(boxes); k.forEach((a, i) => k.slice(i + 1).forEach(c => { const A = boxes[a], B = boxes[c];
        if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 1) bad.push(a + ' and ' + c + ' overlap'); }));
      document.querySelectorAll('.shelf-name').forEach(e => { const q = e.getBoundingClientRect(); if (q.left < 0 || q.right > innerWidth) bad.push('name cut: ' + e.textContent); });
      if (document.documentElement.scrollWidth > innerWidth) bad.push('the page is wider than the screen');
      return bad;
    }, sel).then(a => a.forEach(m => bad.push(n + ', ' + name + ': ' + m)));
    const HOME = '.map-page .go, .shelf-item, .level:not([disabled]), .bar .tool:not([hidden]):not(#btn-restart), #btn-who';
    await p.waitForTimeout(500); await look('new player', HOME); await shot('new');
    ok(await p.$$eval('.level', l => l.length) === 5 && await p.$$eval('.level:not([disabled])', l => l.length) === 1 && await p.$$eval('.map .fog', l => l.length) === 4, 'one level of five is open, four lie under the mist');
    /* a child in the middle of the way */
    await T(`(function () { var i; P.level = 3; P.passed = { 1: 3, 2: 4, 3: 1 }; P.journey = [];
      for (i = 0; i < 13; i++) P.journey.push({ k: 'fmc'.charAt(i % 3), l: i < 12 ? 1 : 3, w: i % 5 === 3 ? 0 : 1, l2: LANG }); P.journey.push({ k: 'f', l: 2, w: 1, l2: LANG === 'he' ? 'ru' : 'he' });
      chosenLevel = 3; save(); renderStart(); })()`);
    await p.waitForTimeout(1500); await look('level 3', HOME); await shot('level3');
    const map = await p.evaluate(() => ({ stars: [...document.querySelectorAll('.level .stars')].map(e => e.querySelectorAll('.on').length).join(), crowns: document.querySelectorAll('.crown').length,
      flags: [...document.querySelectorAll('.level:not([disabled])')].map(e => e.querySelectorAll('.marks path[fill]:not([fill=none])').length + '/' + e.querySelectorAll('.marks circle').length).join(' '),
      painted: [...document.querySelectorAll('.map-page canvas, #btn-who canvas')].every(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 40) if (d[i]) return true; return false; }) }));
    ok(map.stars === '3,3,1' && map.crowns === 2, 'stars ' + map.stars + ', crowns ' + map.crowns); ok(map.flags === '8/2 0/0 1/0', 'flags ' + map.flags); ok(map.painted, 'a hero is not painted');
    const spot = () => p.evaluate(() => { const h = document.querySelector('.map-hero').getBoundingClientRect(), l = document.querySelector('.level[aria-pressed=true]').getBoundingClientRect(), v = document.querySelector('.map-view').getBoundingClientRect();
      return { off: Math.round(Math.abs(h.left + h.width / 2 - l.left - l.width / 2)), seen: l.left >= v.left - 1 && l.right <= v.right + 1, top: h.top >= 0, line: document.getElementById('level-line').textContent }; });
    const a = await spot(); await p.click('#level-2', { timeout: 3000 }); let c = null;
    for (let i = 0; i < 12; i++) { await p.waitForTimeout(400); const was = c; c = await spot(); if (was && c.off === was.off && c.off < 3 && c.seen) break; } /* it walks for .6 s, longer on a busy computer */
    ok(a.off < 3 && c.off < 3 && a.seen && c.seen && a.top && c.top, 'the hero is not on the chosen stop ' + JSON.stringify([a, c])); ok(a.line !== c.line && await T('chosenLevel') === 2, 'the line about the level');
    if (n === 'tablet') { await shot('level2'); ok(await p.evaluate(rtl => { const x = i => document.getElementById('level-' + i).getBoundingClientRect().left; return rtl ? x(1) > x(5) : x(1) < x(5); }, he), 'the way the road goes'); }
    /* the mini-games */
    await p.click('#btn-games'); await p.waitForTimeout(400); await look('games', '[data-game], .games .go'); await shot('games');
    if (n === 'tablet') {
      const day = k => T('today().' + k + ' | 0'), left = await T('[P.wands, P.items.length].join()'), close = async (sel, k) => { await p.click('[data-game="' + k + '"]'); await p.waitForSelector(sel); await p.waitForTimeout(500); };
      await close('.st-box', 'train'); await shot('train'); ok(await T('S.phase') === 'station', 'the train: ' + await T('S.phase')); await p.click('.st-box .sc-close'); await p.waitForTimeout(700); ok(!!await p.$('.games') && await day('tr') === 0, 'back from the train');
      await close('.sc-box', 'scales'); await shot('scales'); await p.click('.sc-box .sc-close'); await p.waitForTimeout(700); ok(await p.$('.games') && await day('sc') === 0, 'the scales left at once count nothing');
      await close('.bl-box', 'balloons'); await shot('balloons'); await p.click('.bl-box .bl-close'); await p.waitForTimeout(700); ok(!!await p.$('.games'), 'back from the balloons');
      await close('.pz-box', 'puzzle'); await p.click('.pz-box .sc-close'); await p.waitForTimeout(700); ok(!!await p.$('.games'), 'back from the puzzle');
      await close('.ry-box', 'rhyme'); ok(await T('S.phase') === 'rhyme', 'the rhymes: ' + await T('S.phase')); await p.click('.ry-box .sc-close'); await p.waitForTimeout(700); ok(!!await p.$('.games') && await day('ry') === 0, 'back from the rhymes');
      await close('.po-box', 'potion'); await shot('potion'); await p.click('.po-box .sc-close'); await p.waitForTimeout(700); ok(!!await p.$('.games') && await day('po') === 0, 'back from the potion');
      ok(await T('[P.wands, P.items.length].join()') === left, 'a gift from the page of mini-games');
      await T('today().sc = 5, renderGames()'); ok(await p.$eval('[data-game="scales"]', e => e.dataset.rest === '1'), 'the rest is not shown'); await p.click('[data-game="scales"]'); await p.waitForTimeout(300);
      ok(!await p.$('.sc-box') && await p.isVisible('#idle-note'), 'a sixth game of scales'); await shot('rest');
    }
    await p.click('.games #btn-back'); ok(!!await p.$('#btn-go') && await T('chosenLevel') === 2, 'back to the map');
    /* the pages of the shelf lead back; the chip leads to the players */
    for (const id of ['#btn-diary', '#btn-hero', '#btn-rating'].concat(he ? [] : ['#btn-tales'])) { await p.click(id); await p.waitForTimeout(250); ok(!await p.isVisible('#btn-who') && !await p.isVisible('#start-back'), id + ' keeps parts of the map'); await p.click('#btn-back'); await p.waitForSelector('#btn-go'); }
    await p.click('#btn-go'); await p.waitForTimeout(700); ok(await T('S.level') === 2 && await T('S.phase') !== 'start', 'the path of the chosen level'); await shot('path');
    await T('toStart()'); await p.click('#btn-who'); await p.waitForSelector('.player'); ok(!await p.isVisible('#btn-who'), 'the chip on the players page');
    if (n === 'tablet' || n === 'phone') { /* a child who comes back lands on the map at once */
      await p.fill('#new-name', 'A'); await p.click('#new-player .go'); await p.click('[data-age="7"]'); await p.waitForSelector('#btn-go'); await p.waitForTimeout(900); await p.reload();
      const back = await p.waitForSelector('#btn-go', { timeout: 9000 }).catch(() => null); ok(back && (await p.$$('.shelf-pic img')).length >= 3, 'the map after a reload: ' + await p.evaluate(() => [document.getElementById('app').dataset.phase, document.getElementById('panel').textContent.slice(0, 80)].join(' '))); await p.waitForTimeout(600); await look('after a reload', HOME);
      await p.click('#btn-who'); await p.waitForSelector('.player');
    }
    /* the youngest have three stops */
    await p.fill('#new-name', 'B'); await p.click('#new-player .go'); await p.click('[data-age="3"]'); await p.waitForSelector('#btn-go'); await p.waitForTimeout(600);
    ok(await p.$$eval('.level', l => l.length) === 3 && await p.$$eval('.map .fog', l => l.length) === 4, 'three stops at three years'); await look('three years', HOME); await shot('age3');
    await p.context().close();
  }
  await b.close(); web.close(); fs.rmSync(dir, { recursive: true });
  console.log(JSON.stringify({ errs, bad }, null, 1)); process.exit(errs.length || bad.length ? 1 : 0);
})();
