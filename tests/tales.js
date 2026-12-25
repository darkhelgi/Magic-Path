// Tales about living digits (2.70): hears the tale about 3 from the levels screen page by page, brings the mushroom to the last bird,
// draws the digit; then on a path misses the digit 3 and checks that the tale comes and the same question returns after it.
// DIGIT=1 or 2: another tale (they are only in Russian).
// WAY=sing: the tale is sung; the song sounds for a second, then a clock three times as fast stands in for it.
// [DIGIT=1] [WAY=sing] node tests/tales.js dist/index.html ru 3 [shots/tales] [width] [height] [hero|moss]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, age, out, width, height, hero] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: +(width || 1280), height: +(height || 800) }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(([l, h]) => {
    window.TROPINKA_SCALES_P = 0; window.TROPINKA_BALLOONS_P = 0; if (h) window.TROPINKA_TALE_HERO = h; window.__said = [];
    try { localStorage.setItem('zl-lang', l); localStorage.setItem('zl-myvoice', 'off'); } catch (e) {}
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 60); };
  }, [lang, hero || '']);
  await p.goto('file://' + tmp); await p.waitForTimeout(1500);
  if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1200); }
  const T = c => p.evaluate(c => window.__t(c), c);
  const shot = async n => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(700); await shot('0-levels');

  /* the tale itself: in Russian the child first chooses between the song and the reading */
  const digit = process.env.DIGIT || '3', sing = process.env.WAY === 'sing', way = async w => {
    if (lang !== 'ru') { ok(!await p.$('.tl-pick'), 'a choice without a song'); return; }
    await p.waitForSelector('.tl-pick'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const f = document.querySelector('.tl-field').getBoundingClientRect(), h = document.querySelector('.tl-hero').getBoundingClientRect();
      return [...document.querySelectorAll('.tl-pick button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= f.left && r.right <= f.right && r.top >= f.top && r.bottom <= f.bottom && r.width > 90 && (r.left >= h.right - h.width * 0.15 || r.top >= h.bottom - h.height * 0.1); }); }), 'the choice does not fit');
    await shot('pick'); await p.click('[data-way="' + w + '"]');
  };
  await p.click('[data-tale="' + digit + '"]'); await way(sing ? 'sing' : 'read');
  if (sing) {
    await p.waitForFunction(() => window.__t('Song.time() > 1'), null, { timeout: 15000 });
    await T(`(function () { var from = Song.time(), t0 = Date.now(), on = true; Song.stop(); Song.stop = function () { on = false; };
      Song.play = function (d, s) { from = s; t0 = Date.now(); on = true; return Promise.resolve(true); }; Song.time = function () { return on ? from + (Date.now() - t0) / 1000 * 3 : -1; }; })()`);
  }
  const pageIs = n => p.waitForFunction(n => { const w = document.querySelector('.tl-win'); return w && w.getAttribute('data-page') === String(n); }, n, { timeout: 60000 });
  const see = () => p.evaluate(digit => {
    const s = JSON.parse(document.querySelector('.tl-win').getAttribute('data-state')), n = q => document.querySelectorAll(q).length;
    if (digit === '1') return [s.night, s.beast.join(), s.lamp, s.house, s.moon];
    if (digit === '2') return [s.a, s.b, s.flower, s.rock, s.dusk];
    return [n('.tl-bird:not(.is-away)'), n('.tl-bird.is-wet'), n('.tl-mush:not(.is-away)'), !!n('.is-rain'), !!n('.is-sign')];
  }, digit);
  const want = {
    '1': { 1: [false, ',', '', false, false], 2: [true, 'eyes,', '', false, false], 3: [true, 'sad,eyes', '', false, false], 4: [true, 'sad,sad', '', false, false], 5: [true, 'sad,sad', 'off', false, false], 6: [true, 'glad,glad', 'on', true, false], 7: [true, 'home,sleep', 'on', true, true] },
    '2': { 1: ['', '', '', false, false], 2: ['sad', '', '', false, false], 3: ['sad', '', 'seat', false, false], 4: ['sad', 'peek', 'ground', false, false], 5: ['sad', 'loose', 'ground', false, false], 6: ['glad', 'seat', 'ground', true, false], 7: ['glad', 'seat', 'ground', true, true] },
    '3': { 1: [0, 0, 0, false, false], 2: [3, 3, 0, true, false], 3: [3, 2, 1, true, false], 4: [3, 1, 2, true, false], 5: [3, 1, 3, true, false], 6: [3, 0, 3, true, false], 7: [3, 0, 3, false, true] } }[digit];
  const seen = {};
  /* verse: no line is broken by the edge of the screen, so four lines are the most */
  await p.evaluate(() => { window.__rows = 0; new MutationObserver(() => { const t = document.querySelector('.tl-box.is-verse .tl-text'); if (!t) return;
    const ys = new Set(); t.querySelectorAll('span').forEach(s => [...s.getClientRects()].forEach(r => ys.add(Math.round(r.top / 6)))); window.__rows = Math.max(window.__rows, ys.size); }).observe(document.body, { subtree: true, childList: true }); });
  for (let n = 1; n <= 7; n++) {
    await pageIs(n);
    if (n === 1) { await p.waitForFunction(() => document.querySelector('.is-arcs'), null, { timeout: 9000 }); await p.waitForTimeout(sing ? 900 : 3400); await shot('page1'); }
    /* the last phrase of the page is on: everything it tells about is there */
    await p.waitForFunction(() => { const s = document.querySelector('.tl-win').getAttribute('data-step').split('/'); return s[0] === s[1]; }, null, { timeout: 30000 });
    const v = await see(); seen[n] = v; ok(JSON.stringify(v) === JSON.stringify(want[n]), 'page ' + n + ': ' + JSON.stringify(v));
    /* as many fingers are up as things are named, and only then */
    ok(await p.evaluate(() => !!document.querySelector('.tl-hero.is-three')) === { 1: [5, 6, 7], 2: [6, 7], 3: [2, 6, 7] }[digit].includes(n), 'fingers on page ' + n);
    if (n > 1 && !(sing && n === 4)) { await p.waitForTimeout(n === 5 ? 900 : 650); await shot('page' + n); }
    if (n === 5) {
      const c = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.3]; }, s);
      const a = await c(digit === '1' ? '.tl-lamp .tl-hint' : '.tl-thing.is-ask'), z = digit === '1' ? a : await c('.tl-ghost.is-on');
      await p.waitForTimeout(1500); ok(await p.evaluate(() => document.querySelector('.tl-win').getAttribute('data-page')) === '5', 'did not wait for the child');
      if (sing) await p.waitForFunction(() => window.__t('Song.time() < 0'), null, { timeout: 9000 }); /* the song waits too */
      await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 5 }); await p.mouse.move(z[0], z[1], { steps: 5 }); await p.mouse.up();
    }
  }
  /* every part fits into the window */
  ok(await p.evaluate(() => window.__rows) <= 4, 'rows of verse: ' + await p.evaluate(() => window.__rows));
  await pageIs('draw'); await p.waitForTimeout(900); await shot('draw1');
  const fits = await p.evaluate(() => { const f = document.querySelector('.tl-field').getBoundingClientRect(), r = document.querySelector('.tl-pad').getBoundingClientRect(); return r.left >= f.left && r.right <= f.right && r.top >= f.top && r.bottom <= f.bottom; });
  ok(fits, 'the pad is cut off');
  /* a finger follows the dots of the digit from the top to the bottom */
  const dots = await p.evaluate(d => { const r = document.querySelector('.tl-pad').getBoundingClientRect(); return Write.trail(d).dots.map(q => [r.x + q[0] * r.width, r.y + q[1] * r.height]); }, digit);
  let left = dots.slice().sort((x, y) => x[1] - y[1] || x[0] - y[0]), cur = left.shift();
  await p.mouse.move(cur[0], cur[1]); await p.mouse.down();
  while (left.length) { left.sort((x, y) => Math.hypot(x[0] - cur[0], x[1] - cur[1]) - Math.hypot(y[0] - cur[0], y[1] - cur[1])); cur = left.shift(); await p.mouse.move(cur[0], cur[1], { steps: 2 }); }
  await p.mouse.up(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('.tl-pad.is-done')), 'the drawn digit was not taken'); await shot('draw2');
  await p.waitForFunction(() => !document.querySelector('.tl-box'), null, { timeout: 15000 });
  ok(await T('P.signs["' + digit + '"].told') === 1, 'not counted as told'); ok(await T('S.phase') === 'start', 'phase ' + await T('S.phase'));

  /* any page can be skipped, read again and closed */
  await p.click('[data-tale="' + digit + '"]'); await way(sing ? 'sing' : 'read'); for (let i = 0; i < 6; i++) { await p.waitForTimeout(120); await p.click('.tl-next'); }
  await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('.tl-win').getAttribute('data-page')) === '7', 'skipping'); await p.click('.tl-listen'); await p.waitForTimeout(300);
  await p.click('.tl-close'); await p.waitForTimeout(300); ok(!await p.$('.tl-box'), 'did not close');
  if (sing) {
    ok(await T('Song.time()') < 0, 'the song goes on after closing');
    /* with the sound off there is nothing to choose */
    await T('muted = true'); await p.click('[data-tale="' + digit + '"]'); await p.waitForTimeout(400); ok(!await p.$('.tl-pick'), 'a song with the sound off');
    console.log(JSON.stringify({ lang, age, digit, way: 'sing', size: [width, height], errs, bad })); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
  }

  /* on the path: signs come first; a miss on 3 brings the tale, then another task, then the same question */
  await T('P.signs = {}'); await p.click('#btn-go'); await p.waitForTimeout(1200);
  const first = await T('S.task.sub'); ok(/^d/.test(first), 'first task ' + first); await shot('task-first');
  await T('S.task = signTask("dname", "' + digit + '"); showTask()'); await p.waitForTimeout(400); await shot('task-name');
  const q = await p.textContent('.question');
  await p.click('.answer:not([data-v="' + digit + '"])');
  await p.waitForSelector('.tl-box', { timeout: 20000 }); await p.waitForTimeout(500); await p.click('.tl-close'); await p.waitForTimeout(800);
  const mid = await T('S.task.key'); ok(mid !== 'dname:' + digit, 'the question came back at once');
  await T('(function () { var b = [].filter.call(document.querySelectorAll(".answer"), function (x) { return x.getAttribute("data-v") === S.task.answer; })[0]; answer(b); })()');
  await p.waitForFunction(d => window.__t('S.phase === "play" && S.task.key === "dname:' + d + '"'), digit, { timeout: 20000 });
  await T('S.task = signTask("lsame"); showTask()'); await p.waitForTimeout(400); await shot('task-letter');
  /* look-alike signs do not meet while they are new; every question has its answer once */
  const wrong = await T(`(function () { var out = [], keep = [ST, S.level, P.signs]; P.signs = {}; [1, 2].forEach(function (a) { ST = a; [1, 2, 3].forEach(function (l) { S.level = l; SIGN_SUBS.forEach(function (s) {
    if (little(l).looks.indexOf(s) < 0) return; for (var i = 0; i < 400; i++) { var t = signTask(s); if (t.options.length !== little(l).n || t.options.indexOf(t.answer) < 0 || t.options.some(function (x, j) { return t.options.indexOf(x) !== j || t.options.some(function (y) { return x !== y && signAlike(t.digit, x, y); }); })) { out.push(a + '.' + l + ' ' + t.key + ' ' + t.options); break; } }
  }); }); }); ST = keep[0]; S.level = keep[1]; P.signs = keep[2]; return out; })()`);
  ok(!wrong.length, 'signs: ' + wrong.join('; '));
  /* what the narrator says is in the list of recordings */
  const missing = process.env.VOICE ? await T('Tales.lines(LANG).concat([]).filter(function (x) { return !MyVoice.plan(LANG, x); })') : [];
  ok(!missing.length, 'not recorded: ' + missing.join(' | '));
  console.log(JSON.stringify({ lang, age, digit, size: [width, height], errs, bad, first, q, said: (await p.evaluate(() => window.__said.length)) }));
  await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
