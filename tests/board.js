// The board of heroes: every child is painted, even when the pictures come late, and wears their own clothes.
// node tests/board.js dist/index.html ru|he [shots/board]   -> JSON; "bad" lists what went wrong
const { chromium } = require('playwright'), fs = require('fs'), http = require('http');
(async () => {
  const [file, lang, out] = process.argv.slice(2), he = lang === 'he', mark = '  if (hot && hot.ready) hot.ready(boot);', bad = [], errs = [];
  let html = fs.readFileSync(file, 'utf8'); if (html.split(mark).length !== 2) throw new Error('hook place not found');
  html = Buffer.from(html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const web = http.createServer((q, r) => { if (q.url !== '/') { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), T = c => p.evaluate(c => window.__t(c), c);
  p.on('pageerror', e => errs.push(String(e).slice(0, 300))); const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} if (window.speechSynthesis) window.speechSynthesis.speak = u => setTimeout(() => { u.onend && u.onend({}); }, 10); }, lang);
  await p.goto('http://127.0.0.1:' + web.address().port + '/'); await p.waitForSelector('#acc-mail');
  if (he && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1000); }
  await require('./parent')(p);
  /* three boys alike in everything but the outfit */
  await T(`['A', 'B', 'C'].forEach(function (n, i) { addPlayer(n, 7); P.hero.gender = 'boy'; rigInit(); var o = r2Outfits('boy')[i * 2 + 1].id; P.rig.owned.push(o); P.rig.eq.outfit = o; save(); }); boardTab = 'family'; renderRating()`);
  /* what is on each picture: a sum of its bytes */
  const look = () => p.evaluate(() => [...document.querySelectorAll('canvas.face')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { n++; s = (s * 31 + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) % 2147483647; } return n > 500 ? s : 0; }));
  await p.waitForTimeout(3500); const a = await look();
  ok(a.length === 3 && a.every(Boolean), 'an empty picture ' + a); ok(new Set(a).size === 3, 'children wear the same clothes ' + a);
  if (out) await p.screenshot({ path: out + '-' + lang + '.png' });
  /* what goes to the common rating: the clothes too, within the limit of the server */
  const f = await T(`JSON.stringify(kidRow(kidRec(DB.players[0].id), { uid: 'u' }).face)`); ok(JSON.parse(f).rigEq.outfit && f.length < 3000, 'face for the rating ' + f.length);
  /* the names of the rows are in the language of the game */
  await T(`renderHero()`); const rows = await p.$$eval('.hrow h3', l => l.map(e => e.textContent)); ok(!he || !rows.some(t => /[а-яё]/i.test(t)), 'Russian in Hebrew: ' + rows);
  console.log(JSON.stringify({ lang, pictures: a, face: f.length, rows, errs, bad })); await b.close(); web.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
