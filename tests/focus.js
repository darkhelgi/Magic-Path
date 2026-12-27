// The ring around the chosen field or button (2.100): walks every page and window with the Tab key and checks that nothing
// cuts the ring: neither the sliding part of the paper sheet nor the edge of the screen.
// node tests/focus.js dist/index.html ru|he [shots/focus] [tablet,phone,lying]
const { chromium } = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const [file, lang, out, sizes] = process.argv.slice(2), he = lang === 'he';
const SIZE = { tablet: [1280, 800], phone: [390, 844], lying: [844, 390] };
const PAGES = {
  'who': 'renderWho()', age: 'renderAge("Мия")', start: 'renderStart()', games: 'renderGames()', diary: 'renderDiary()', hero: 'heroTab="look",renderHero()',
  gear: 'heroTab="gear",renderHero()', board: 'boardTab="family",renderRating()', world: 'boardTab="world",renderRating()',
  exit: 'renderStart(),document.getElementById("btn-exit").click()', goal: 'goalWindow(3)',
  end: 'S.level=3,S.right=10,S.errors=2,S.dayPaths=3,setPhase("won"),renderEnd()', task: 'startGame()', find: 'window.__tropinkaFind("torch")',
  write: 'S.task=null,meetMonster(run)', lock: 'openParents()'
};
if (!he) PAGES.tales = 'renderTales()';
for (const t of ['main', 'progress', 'settings', 'family', 'about']) PAGES['parents ' + t] = 'openParents(),unlocked=true,renderParents(),(document.getElementById("ptab-' + t + '")||{click(){throw new Error("no tab")}}).click()';
PAGES.method = 'openMethod()'; PAGES.bug = 'openParents(),unlocked=true,renderParents(),document.getElementById("btn-bug").click()';
(async () => {
  /* a hook to the game's own functions; served over http, because the test browser forgets the storage of a file page now and then */
  const mark = '  if (hot && hot.ready) hot.ready(boot);', src = fs.readFileSync(path.resolve(file), 'utf8');
  if (src.split(mark).length !== 2) throw new Error('no place for the hook');
  const page = Buffer.from(src.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const web = http.createServer((q, r) => { if (q.url !== '/') { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(page); });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), bad = [], errs = []; let rings = 0;
  await Promise.all((sizes || 'tablet,phone,lying').split(',').map(async size => {
    const ctx = await b.newContext({ viewport: { width: SIZE[size][0], height: SIZE[size][1] }, locale: he ? 'he-IL' : 'ru-RU' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(size + ': ' + String(e).slice(0, 200)));
    await p.addInitScript(l => { localStorage.setItem('zl-lang', l); window.TROPINKA_BALLOONS_P = window.TROPINKA_SCALES_P = 0; Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onend && u.onend({}); }, 10); }, lang);
    await p.goto('http://127.0.0.1:' + web.address().port + '/'); await p.waitForSelector('#acc-mail');
    const walk = async name => {
      const seen = new Set(), told = new Set(); let shot = !!out;
      for (let i = 0; i < 45; i++) {
        await p.keyboard.press('Tab');
        const r = await p.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body) return null;
          e.__n = e.__n || (window.__n = (window.__n || 0) + 1);
          const s = getComputedStyle(e), w = s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset), q = e.getBoundingClientRect(), cut = [];
          if (!q.width || !e.matches(':focus-visible')) return { n: e.__n };
          const ring = [q.left - w, q.top - w, q.right + w, q.bottom + w], sides = ['left', 'top', 'right', 'bottom'];
          const check = (box, by, x, y) => sides.forEach((k, i) => { if (!(i % 2 ? y : x)) return; const over = i < 2 ? box[i] - ring[i] : ring[i] - box[i]; if (over > 0.6) cut.push(k + ' cut by ' + by + ' ' + over.toFixed(1)); });
          check([0, 0, innerWidth, innerHeight], 'the screen', 1, 1);
          let free = s.position === 'absolute'; /* cut only from its containing block up */
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
            const c = getComputedStyle(a); if (free && c.position === 'static') continue; free = c.position === 'absolute';
            if (c.overflowX === 'visible' && c.overflowY === 'visible') { if (c.position === 'fixed') break; continue; }
            const z = a.getBoundingClientRect(), L = z.left + a.clientLeft, T = z.top + a.clientTop;
            check([L, T, L + a.clientWidth, T + a.clientHeight], a.id || a.className || a.tagName, c.overflowX !== 'visible', c.overflowY !== 'visible');
            if (c.position === 'fixed') break;
          }
          const big = q.height + 2 * w > innerHeight * .5;
          return { n: e.__n, el: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '.' + String(e.className).split(' ').join('.')), w, none: s.outlineStyle === 'none', cut: big ? cut.filter(x => !/^(top|bottom)/.test(x)) : cut };
        });
        if (!r) continue; if (seen.has(r.n)) break; seen.add(r.n); if (!r.el) continue;
        rings++;
        if (r.none) r.cut.push('has no ring');
        for (const c of r.cut) { const key = r.el.replace(/#.*|\d+/g, '') + c.replace(/[\d.]+$/, ''); if (told.has(key)) continue; told.add(key); bad.push(size + ' ' + name + ': ' + r.el + ' ' + c); if (shot) { shot = false; await p.screenshot({ path: out + '-' + lang + '-' + size + '-' + name.replace(' ', '_') + '.png' }); } }
      }
      if (seen.size < 2) bad.push(size + ' ' + name + ': the Tab key finds only ' + seen.size);
    };
    await walk('sign in'); await p.click('#acc-new'); await p.waitForTimeout(200);
    await p.evaluate(() => 0); if (await p.$('#acc-mail')) await walk('new account');
    await p.reload(); await p.waitForSelector('#acc-mail');
    await require('./parent')(p);
    await p.evaluate(() => window.__t('["Anna","Ben","Kfir"].forEach(function(n,i){addPlayer(n,8-i*2);P.stars=9;P.level=3;P.passed={1:3,2:4,3:1};rigInit();save();});usePlayer(DB.players[0].id);renderStart()'));
    for (const name of Object.keys(PAGES)) {
      await p.evaluate(() => { document.querySelectorAll('.exitbox,.findbox,.bugbox').forEach(e => e.remove()); document.querySelectorAll('.sheet').forEach(e => { e.hidden = true; }); if (document.activeElement) document.activeElement.blur(); });
      try { await p.evaluate(c => { window.__t('(function(){' + c + '})()'); }, PAGES[name]); } catch (e) { bad.push(size + ' ' + name + ': does not open ' + String(e).slice(0, 120)); continue; }
      await p.waitForTimeout(name === 'bug' ? 2500 : 500); await walk(name);
    }
    await ctx.close();
  }));
  await b.close(); web.close();
  console.log(JSON.stringify({ lang, rings, errs, bad }, null, 1)); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
