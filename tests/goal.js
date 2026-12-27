// The end of a path (2.68): the long name of an outfit stays inside its card; the way to the next level says "letters and sums",
// not "tasks", and a tap opens the list of them with the learned ones green. Ages 3–4 only hear it, their list has no letters to show.
// node tests/goal.js dist/index.html ru|he [shots/goal]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = "  if (hot && hot.ready) hot.ready(boot);";
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goal-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} }, lang);
  await p.goto('file://' + tmp); await p.waitForTimeout(2000);
  const T = c => p.evaluate(c => window.__t(c), c);
  if (lang === 'he' && await T("LANG !== 'he'")) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="6"]'); await p.waitForTimeout(600);
  const res = { said: [] };
  /* the end of a won path with a given outfit, some keys learned and some paths walked */
  const end = (girl, outfit, known, half, paths, level) => T(`(function () {
    P.hero.gender = '${girl ? 'girl' : 'boy'}'; P.level = ${level}; chosenLevel = ${level}; P.passed[${level}] = ${paths}; P.prog = {};
    var ks = levelKeys(${level}); ks.slice(0, ${known}).forEach(function (k) { P.prog[k] = { p: 50, r: 0, w: 0 }; });
    ks.slice(${known}, ${known + half}).forEach(function (k) { P.prog[k] = { p: 25, r: 0, w: 0 }; });
    startGame(); run++; S.level = ${level}; S.right = 10; S.dayPaths = 1; S.opened = 0; S.mount = null; P.clean = 1;
    S.found = { id: '${outfit}', slot: 'outfit', name: rigName('${outfit}') }; setPhase('won'); renderEnd(); return S.found.name; })()`);
  const inside = () => p.evaluate(() => {
    const out = [], W = document.documentElement.clientWidth;
    document.querySelectorAll('.endpics > button').forEach(b => {
      const q = b.getBoundingClientRect(); if (q.left < -1 || q.right > W + 1) out.push('off the page: ' + b.textContent);
      b.querySelectorAll('b, small, span, canvas, svg').forEach(e => {
        const r = document.createRange(); r.selectNodeContents(e);
        [e.getBoundingClientRect(), r.getBoundingClientRect()].forEach(r => { if (r.width && (r.left < q.left - 1 || r.right > q.right + 1 || r.bottom > q.bottom + 1)) out.push('out of the card: ' + e.textContent); });
      });
    });
    return Array.from(new Set(out));
  });
  /* the game goes full screen from a tap, and then the window cannot be resized */
  await p.evaluate(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('test')); return document.fullscreenElement && document.exitFullscreen(); }); await p.waitForTimeout(500);
  const sizes = { tablet: [1280, 800], small: [1024, 600], upright: [800, 1280], phone: [390, 780], lying: [780, 390] };
  for (const n in sizes) {
    await p.setViewportSize({ width: sizes[n][0], height: sizes[n][1] });
    for (const [girl, list] of [[true, await T("r2Outfits('girl').map(function (o) { return o.id; })")], [false, await T("r2Outfits('boy').map(function (o) { return o.id; })")]])
      for (const o of list) {
        const name = await end(girl, o, 1, 2, 3, 1); await p.waitForTimeout(60);
        if (lang === 'ru') ok(/костюм|^(Костюм|Платье) |^Пижама$/.test(name), 'name ' + name);
        (await inside()).forEach(x => bad.push(n + ' ' + o + ' ' + x));
      }
    await end(true, 'o13', 1, 2, 3, 1); await p.waitForTimeout(1200);
    if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' });
    await p.click('.goal'); await p.waitForTimeout(300);
    ok(await p.$$eval('.gtile', l => l.length) === await T('levelKeys(1).length'), 'tiles');
    ok(await p.$$eval('.gtile.is-known', l => l.length) === 1, 'known tiles');
    ok(await p.evaluate(() => { const q = document.querySelector('.goalbox .ecard2'); return q.scrollWidth <= q.clientWidth + 1; }), n + ' window too wide');
    if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '-list.png' });
    await p.click('.goalbox .e-no'); ok(!await p.$('.exitbox'), 'closes');
  }
  await p.setViewportSize({ width: 390, height: 780 });
  await end(true, 'o13', 20, 5, 1, 4); await p.click('.goal'); await p.waitForTimeout(300);
  if (out) await p.screenshot({ path: out + '-' + lang + '-phone-list4.png' });
  await p.click('.goalbox .e-no');
  await p.setViewportSize({ width: 1280, height: 800 });
  /* what is said */
  for (const [k, n] of [[1, 3], [1, 1], [9, 2], [14, 1]]) {
    await end(true, 'o13', k, 0, n, 1); const t = await p.getAttribute('.goal', 'data-say'); res.said.push(t);
    ok(!/задани|מְשִׂימ/.test(t), 'still tasks: ' + t);
  }
  /* the recorded voice has every piece of it, and the names of the outfits */
  const names = await T("r2Outfits('girl').concat(r2Outfits('boy')).map(function (o) { return tr(o.name); })");
  const say = res.said.concat(names.map(n => (lang === 'ru' ? 'В сундуке нашлась новая вещь: ' : 'בַּתֵּבָה חִכָּה דָּבָר חָדָשׁ: ') + n + '!'));
  for (const t of say) for (const q of t.replace(/([.!?])\s+/g, '$1\n').split('\n')) ok(await T(`!!MyVoice.plan(LANG, ${JSON.stringify(q)})`), 'not recorded: ' + q);
  /* age 4: no window, the same picture */
  await T("kidRec(DB.current).stage = 2, setStage(), 0"); await T(`(function () { startGame(); run++; S.level = 1; S.right = 8; S.dayPaths = 1; S.opened = 0; S.mount = S.found = null; setPhase('won'); renderEnd(); })()`);
  await p.waitForTimeout(400); if (out) await p.screenshot({ path: out + '-' + lang + '-age4.png' });
  await p.click('.goal'); await p.waitForTimeout(200); ok(!await p.$('.exitbox'), 'age 4 window'); res.said.push(await p.getAttribute('.goal', 'data-say'));
  console.log(JSON.stringify({ lang, res, bad, errs }, null, 1));
  await b.close(); fs.rmSync(dir, { recursive: true });
  process.exit(errs.length || bad.length ? 1 : 0);
})();
