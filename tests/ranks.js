// The 20 ranks (3.4): every name in the form of the child, a boy or a girl, on the end of a path, on the board of heroes, in the common
// rating and on the parents' page; the longest names stay inside their cards on five screens.
// node tests/ranks.js dist/index.html ru|he [shots/ranks]
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2), he = lang === 'he', mark = '  if (hot && hot.ready) hot.ready(boot);', bad = [], errs = [];
  const html = fs.readFileSync(file, 'utf8'); if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ranks-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const T = c => p.evaluate(c => window.__t(c), c), ok = (c, m) => { if (!c) bad.push(m); }, shot = async n => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} if (window.speechSynthesis) window.speechSynthesis.speak = u => setTimeout(() => { u.onend && u.onend({}); }, 10); }, lang);
  /* the game goes full screen from a tap, and then the window cannot be resized */
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('test')); });
  await p.goto('file://' + tmp); await p.waitForSelector('#acc-mail');
  if (he && await T("LANG !== 'he'")) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  /* the list itself */
  const names = await T(`RANKS.map(function (r) { return [rankName(r, { gender: 'boy' }), rankName(r, { gender: 'girl' }), r.icon, r.xp]; })`);
  ok(names.length === 20, 'ranks ' + names.length); ok(names[0][3] === 0 && names[1][3] === 40 && names[19][3] === 12250, 'thresholds moved');
  names.forEach(n => n.slice(0, 2).forEach(t => ok(he ? /^[\u0590-\u05FF\s]+$/.test(t) : /^[А-Яа-яЁё\s]+$/.test(t), 'name ' + t)));
  [0, 1, 2].forEach(i => ok(new Set(names.map(n => n[i])).size === 20, 'repeated in column ' + i));
  /* the narrator has each of them recorded (3.15) */
  const start = he ? 'דַּרְגָּה חֲדָשָׁה: ' : 'Новое звание: ';
  for (const n of names) for (const t of n.slice(0, 2)) ok(await T(`!!MyVoice.plan(LANG, ${JSON.stringify(start + t + '!')})`), 'not recorded: ' + t);
  /* a boy and a girl on each of the ranks with long names */
  const ranks = [6, 11, 14, 18, 19, 20];
  await T(`${JSON.stringify(ranks)}.forEach(function (n, i) { ['boy', 'girl'].forEach(function (g) { addPlayer('K' + n + g[0], 7); P.hero.gender = g; rigInit();
    P.days = { '2026-12-01': { n: 1, r: RANKS[n - 1].xp + 3, w: 0, ms: 1 } }; P.rankSeen = n; save(); }); })`);
  const spill = (sel) => p.evaluate(sel => {
    const bad = [], W = document.documentElement.clientWidth;
    document.querySelectorAll(sel).forEach(c => {
      const q = c.getBoundingClientRect(); if (q.left < -1 || q.right > W + 1) bad.push('off the page: ' + c.textContent);
      c.querySelectorAll('b, .rank-line, .sub, .rank-ico, h3, p').forEach(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect();
        if (r.width && (r.left < q.left - 1 || r.right > q.right + 1 || r.bottom > q.bottom + 1)) bad.push('out of the card: ' + e.textContent); });
    });
    return bad;
  }, sel);
  const sizes = { tablet: [1280, 800], small: [1024, 600], upright: [800, 1280], phone: [390, 780], lying: [780, 390] };
  for (const n in sizes) {
    await p.setViewportSize({ width: sizes[n][0], height: sizes[n][1] });
    await T(`boardTab = 'family'; renderRating()`); await p.waitForTimeout(n === 'tablet' || n === 'phone' ? 2500 : 300);
    const lines = await p.$$eval('.board .rank-line', l => l.map(e => e.textContent));
    ranks.forEach(r => [0, 1].forEach(g => ok(lines.includes(names[r - 1][2] + names[r - 1][g]), n + ' board lacks ' + names[r - 1][g])));
    ok(await p.$$eval('.board .card', l => l.length) === 12, 'cards'); (await spill('.board .card')).forEach(x => bad.push(n + ' board ' + x));
    if (n === 'tablet' || n === 'phone') await shot('board-' + n);
    /* the common rating: the form comes from the face that the server sends */
    await T(`net = function () { return Promise.resolve([[20, 'girl'], [11, 'boy'], [4, 'girl']].map(function (q, i) { return { id: i, name: '0-' + (i + 1), stage: 4, xp: 9, rank: q[0], stars: 1, face: { gender: q[1] } }; })); }; worldStage = 4; boardTab = 'world'; renderRating()`);
    await p.waitForTimeout(300); const w = await p.$$eval('#world-list .rank-line', l => l.map(e => e.textContent));
    ok(w.join() === [[20, 1], [11, 0], [4, 1]].map(q => names[q[0] - 1][2] + names[q[0] - 1][q[1]]).join(), 'world ' + w); (await spill('#world-list .card')).forEach(x => bad.push(n + ' world ' + x));
    /* the end of a path with a new rank */
    for (const r of ranks) for (const g of [0, 1]) {
      await T(`(function () { P.hero.gender = '${g ? 'girl' : 'boy'}'; startGame(); run++; S.level = 1; S.right = 10; S.dayPaths = 1; S.opened = 0; S.mount = S.found = null; S.rankUp = RANKS[${r - 1}]; setPhase('won'); renderEnd(); })()`);
      await p.waitForTimeout(60); const say = await p.getAttribute('.rank-up', 'data-say');
      ok(say.endsWith(names[r - 1][g] + '!'), 'said ' + say); ok((await p.textContent('.rank-up')).includes(names[r - 1][g]), 'end lacks ' + names[r - 1][g]);
      (await spill('.rank-up')).forEach(x => bad.push(n + ' end ' + x));
    }
    await p.waitForTimeout(700); await shot('end-' + n);
  }
  /* the parents' page */
  await p.setViewportSize({ width: 390, height: 780 }); await T(`openParents(); unlocked = true; renderParents()`); await p.waitForTimeout(500);
  const line = await p.textContent('.kid-line p'); ok(line.includes(names[19][1]), 'parents ' + line); (await spill('.kid-line')).forEach(x => bad.push('parents ' + x)); await shot('parents');
  console.log(JSON.stringify({ lang, names: names.map(n => n.join(' | ')), errs, bad }, null, 1)); await b.close(); fs.rmSync(dir, { recursive: true });
  process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
