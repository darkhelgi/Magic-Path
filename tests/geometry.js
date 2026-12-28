// Geometry (2.47): shapes by name, corners, sides, and a shape built from parts.
// Checks the tasks and the figures without a browser, then plays every kind of task at every age on the real page:
// a right and a wrong answer, every figure put together by dragging, some with a finger, a tap that does nothing, wrong places, the odd part.
// node tests/geometry.js dist/index.html ru [shots/geo]
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const Geo = require('../src/js/079_geometry.js');
(async () => {
  const [file, lang, out] = process.argv.slice(2), bad = [], errs = [];
  const ok = (c, m) => { if (!c && bad.length < 30) bad.push(m); };
  for (const f of Geo.FIG) {
    ok(Math.abs(f.p.reduce((s, p) => s + Geo.area(p), 0) - Geo.area(f.out)) < 1e-6, 'parts do not fill ' + f.id);
    ok(Geo.solve(f.out, f.p, f.ends).some(w => w.length === f.p.length && w.every(m => Math.abs(m.x) + Math.abs(m.y) < 1e-6)), 'no way to build ' + f.id);
    ok(Geo.SHAPES[f.n], 'no name ' + f.n);
  }
  /* what a drawing looks like, told from its outline alone */
  const looks = svg => {
    const g = svg.slice(svg.indexOf('<g '), svg.indexOf('</g>')), m = g.match(/<path d="([^"]+)"/);
    if (!m) return [g.includes('<circle') ? 'circle' : 'oval'];
    const q = m[1].match(/-?[\d.]+/g).map(Number), p = []; for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]);
    if (p.length !== 4) return [{ 3: 'triangle', 5: 'pent', 6: 'hex', 7: 'hept', 8: 'oct' }[p.length]];
    const e = p.map((a, i) => [p[(i + 1) % 4][0] - a[0], p[(i + 1) % 4][1] - a[1]]), l = e.map(v => Math.hypot(v[0], v[1]));
    const turned = (i, j) => { const a = Math.abs(Math.atan2(e[i][1], e[i][0]) - Math.atan2(e[j][1], e[j][0])) * 180 / Math.PI % 180; return Math.min(a, 180 - a); };
    const same = Math.max(...l) / Math.min(...l) < 1.05, right = turned(0, 1) > 88, a = turned(0, 2), b = turned(1, 3);
    if (a < 3 && b < 3) return [same ? (right ? 'square' : 'rhomb') : right ? 'rect' : 'para'];
    if (a < 3 || b < 3) return ['trap'];
    return a > 15 && b > 15 && Math.max(...l) / Math.min(...l) > 1.7 ? ['quad'] : ['quad close to a known shape'];
  };
  const said = {}; Geo.lines(lang).forEach(l => { said[l] = 1; });
  const heard = s => s.match(/[^.!?]+[.!?]?/g).map(x => x.trim()).every(x => said[x]) || said[s];
  for (let st = 1; st <= 5; st++) for (let level = 1; level <= 5; level++) for (const sub of Geo.SUBS) for (let i = 0; i < 400; i++) {
    const t = Geo.make(sub, { st, level, lang, recent: [], n: st === 1 && level === 1 ? 3 : 4 }), who = [st, level, t.key].join(' ');
    ok(t.options.indexOf(t.answer) >= 0 && new Set(t.options).size === t.options.length, 'options ' + who);
    ok(!/undefined|NaN/.test([t.q, t.ok, t.no, t.prompt, Object.values(t.labels)].join(' ')), 'text ' + who);
    ok(heard(t.q) && heard(t.ok) && (sub !== 'build' && heard(t.no) || sub === 'build'), 'not in the voice list ' + who);
    if (sub === 'geo') {
      /* the shape is explained after a right answer as well as after a wrong one */
      ok([t.ok, t.no].every(x => x.endsWith(Geo.SHAPES[t.answer].fact[lang === 'he' ? 1 : 0])), 'no explanation ' + who);
      ok(t.options.length >= 3, 'few answers ' + who);
      /* a square is a rectangle, a rhombus and a parallelogram: no second right answer */
      t.options.forEach(o => { if (o !== t.answer) ok(((t.back ? Geo.KIN[o] : Geo.KIN[t.answer]) || []).indexOf(t.back ? t.answer : o) < 0, 'two right answers ' + who + ' ' + o); });
    }
    if (sub === 'corners' || sub === 'sides') {
      /* the shape drawn is the shape named, and "a four-sided shape" never looks like a rhombus, a square or a trapezium */
      const k = t.key.split(':')[1], S = Geo.SHAPES[k], he = lang === 'he';
      ok(t.ok.split(' ').includes(he ? S.he[2] : S.ru[1]) && t.no === t.ok && t.prompt.includes('data-shape="' + k + '"'), 'wrong name ' + who + ' ' + t.ok);
      ok(looks(t.prompt).includes(k), 'drawn as ' + looks(t.prompt) + ' ' + who);
    }
    if (sub === 'build') ok(t.build.fig.p.length >= 2 && t.build.fig.p.length <= 4, 'parts ' + who);
  }
  /* the page, with a small hook into the game's own code */
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'geo-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  /* a full-screen window cannot be resized by the test */
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); });
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0;
    const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 10); }, lang);
  await p.goto('file://' + tmp); await p.waitForTimeout(2000);
  if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  const T = c => p.evaluate(c => window.__t(c), c);
  const shot = async n => { if (out) { await p.waitForTimeout(250); await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); } };
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="6"]'); await p.waitForTimeout(600);
  await T('muted = true, 0');
  const stage = (st, level) => T(`kidRec(DB.current).stage = ${st}, setStage(), startGame(), S.level = ${level}, S.total = 99, S.flags.mAt = -1, 0`);
  /* find a task with a given key, put it on the screen */
  /* a new question takes no answer for half a second */
  const ask = async (sub, test) => { const key = await T(`(function () { for (var i = 0, t; i < 4000; i++) { t = lookTask('${sub}'); if (${test || 'true'}) { S.phase = 'play'; S.task = t; showTask(); return t.key; } } return null; })()`); await p.waitForFunction(() => !document.querySelector('.is-soon')); return key; };
  const spot = (x, y) => p.evaluate(([x, y]) => { const s = document.querySelector('#gbox svg'), q = s.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(s.getScreenCTM()); return [r.x, r.y]; }, [x, y]);
  /* a part that stirs after a tap or slides back is drawn a few points off its place: it is measured when it lies still */
  const still = () => p.waitForFunction(() => !document.querySelector('.gpiece.is-stir, .gpiece.is-back'));
  /* where the first part still lying outside has to go: from the figure's own parts, by colour and place in the drawing */
  const pieces = () => p.evaluate(() => [...document.querySelectorAll('.gpiece')].filter(g => !g.classList.contains('is-in')).map(g => { const r = g.querySelector('path').getBoundingClientRect(); return { i: +g.dataset.i, x: r.x, y: r.y, w: r.width, h: r.height }; }));
  const goals = () => T(`(function () { var B = S.task.build, o = document.querySelector('.gout').getBoundingClientRect(), xs = [], ys = [];
    B.fig.out.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); });
    var x0 = Math.min.apply(0, xs), y0 = Math.min.apply(0, ys), k = o.width / (Math.max.apply(0, xs) - x0);
    return B.parts.map(function (q) { if (q.spare) return null; var a = q.p.map(function (v) { return v[0]; }), c = q.p.map(function (v) { return v[1]; });
      return { x: o.x + (Math.min.apply(0, a) - x0) * k, y: o.y + (Math.min.apply(0, c) - y0) * k }; }); })()`);
  /* a point inside the part itself, not only inside its box */
  const grip = i => p.evaluate(i => { const e = document.querySelector('.gpiece[data-i="' + i + '"] path'), l = e.getTotalLength(), s = e.ownerSVGElement; let x = 0, y = 0;
    for (let k = 0; k < 60; k++) { const q = e.getPointAtLength(l * k / 60); x += q.x; y += q.y; } const q = s.createSVGPoint(); q.x = x / 60; q.y = y / 60; const r = q.matrixTransform(e.getScreenCTM()); return [r.x, r.y]; }, i);
  const drag = async (from, dx, dy) => { await p.mouse.move(from[0], from[1]); await p.mouse.down(); await p.mouse.move(from[0] + dx / 2, from[1] + dy / 2, { steps: 3 }); await p.mouse.move(from[0] + dx, from[1] + dy, { steps: 3 }); await p.mouse.up(); };
  /* a real finger: the browser may take it for scrolling, a mouse never shows that */
  const cdp = await p.context().newCDPSession(p);
  const finger = async (from, dx, dy) => {
    const t = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: from[0] + dx * k, y: from[1] + dy * k }] });
    await t('touchStart', 0); for (let k = 1; k <= 8; k++) { await t('touchMove', k / 8); await p.waitForTimeout(16); } await t('touchEnd'); await p.waitForTimeout(60);
  };
  /* by: 'finger', or the mouse; off: how far from the exact place the part is let go */
  const buildAll = async (by, off = [7, -6]) => {
    const g = await goals();
    for (const q of await pieces()) {
      if (!g[q.i]) continue;
      const from = await grip(q.i), dx = g[q.i].x - q.x, dy = g[q.i].y - q.y;
      await (by === 'finger' ? finger : drag)(from, dx + off[0], dy + off[1]);
      await p.waitForTimeout(20);
    }
    await p.waitForFunction(() => window.__t('S.phase') !== 'play', null, { timeout: 1500 }).catch(() => {});
  };
  const phase = () => T('({ phase: S.phase, right: S.right, wrong: S.errors, fb: document.getElementById("feedback").textContent })');

  await T('window.__plan = JSON.parse(JSON.stringify(Geo.PLAN)), 0');
  /* every figure can be put together by hand, at the hardest stage's rules, and at five with drawn places */
  for (const f of Geo.FIG) {
    await stage(f.id.length % 2 ? 5 : 3, 5);
    await T(`Geo.PLAN[ST].forEach(function (r) { r.parts = [2, 3, 4]; r.names = Object.keys(Geo.SHAPES).filter(function (k) { return Geo.SHAPES[k].fact; }); }), 0`);
    ok(await ask('build', `t.key === 'build:${f.id}'`), 'never asked ' + f.id);
    if (['circle-4', 'hex-3', 'rocket-4', 'oct-3'].includes(f.id)) await shot(f.id);
    await buildAll();
    const r = await phase(); ok(r.phase === 'feedback' && r.right === 1 && !r.wrong, 'not built by dragging ' + f.id + ' ' + JSON.stringify(r));
    if (f.id === 'hex-3') await shot('built');
  }
  await T('Object.keys(__plan).forEach(function (k) { Geo.PLAN[k] = __plan[k]; }), 0');
  /* a tap on a part and then on its place puts nothing in: the child carries the part */
  await stage(1, 3); await ask('build', "t.key === 'build:house-3'"); let r;
  for (const q of await pieces()) { const from = await grip(q.i), g = (await goals())[q.i]; await p.mouse.click(from[0], from[1]); await p.waitForTimeout(90); await p.mouse.click(from[0] + g.x - q.x, from[1] + g.y - q.y); }
  ok(!(await p.$('.gpiece.is-in')) && (r = await phase()).phase === 'play' && !r.wrong, 'a tap put a part in');
  await still();
  /* let go a good way off, as small hands do; then the same with a finger, on a tablet and on a phone */
  await buildAll('mouse', [25, 25]); r = await phase(); ok(r.right === 1, 'not built when let go nearby ' + JSON.stringify(r));
  /* a child who taps a part and at once carries it: the stirring does not get in the way */
  await stage(1, 3); await ask('build', "t.key === 'build:house-3'");
  const all = await pieces(), to = await goals(), at = [];
  for (const q of all) at.push(await grip(q.i));
  for (const [n, q] of all.entries()) {
    await p.mouse.click(at[n][0], at[n][1]); await p.waitForTimeout(100);
    await drag(at[n], to[q.i].x - q.x + 25, to[q.i].y - q.y + 25);
    ok((await p.$$('.gpiece.is-in')).length === n + 1, 'a part carried right after a tap did not go in');
  }
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  for (const [w, h] of [[1280, 800], [800, 1280], [390, 844]]) for (const [st, level, key] of [[1, 3, 'house-3'], [4, 2, 'hex-4']]) {
    await p.setViewportSize({ width: w, height: h }); await stage(st, level); await ask('build', `t.key === 'build:${key}'`);
    await p.evaluate(() => document.getElementById('gbox').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    await buildAll('finger', [w < 500 ? 10 : 20, 10]); r = await phase(); ok(r.right === 1, 'not built with a finger ' + [w, h, key, JSON.stringify(r)]);
  }
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }); await p.setViewportSize({ width: 1280, height: 800 });
  /* wrong places: the part goes back, the right place lights up, the task counts as a mistake but still gets finished */
  await stage(3, 1); await ask('build', "t.key === 'build:house-2' || t.key === 'build:house-3'");
  for (let k = 0; k < 2; k++) {
    const q = (await pieces())[0], o = await p.evaluate(() => { const r = document.querySelector('.gframe.is-board').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), g = (await goals())[q.i], from = await grip(q.i);
    const ty = g.y > o[1] + o[3] / 2 ? o[1] - q.h * 0.3 : o[1] + o[3] - q.h * 0.7;
    await drag(from, o[0] + 4 - q.x, ty - q.y); await p.waitForTimeout(350);
  }
  ok((await pieces()).length === (await T('S.task.build.parts.length')), 'a wrong place took the part');
  ok(await p.evaluate(() => document.querySelector('.ghelp').getAttribute('d').length > 0), 'no help after two slips'); await shot('help');
  await buildAll(); r = await phase(); ok(r.wrong === 1 && !r.right, 'slips not counted ' + JSON.stringify(r));
  /* the odd part never fits and gets pale */
  await stage(5, 3); ok(await ask('build', 't.build.parts.length > t.build.fig.p.length'), 'no odd part'); await shot('spare');
  const odd = await T('S.task.build.parts.map(function (q) { return !!q.spare; }).indexOf(true)'), qo = (await pieces()).find(q => q.i === odd);
  const board = await p.evaluate(() => { const r = document.querySelector('.gframe.is-board').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), go = await grip(odd);
  await drag(go, board[0] - go[0], board[1] - go[1]); await p.waitForTimeout(400);
  ok(await p.$('.gpiece.is-off'), 'odd part'); await buildAll(); r = await phase(); ok(r.phase === 'feedback', 'odd part blocks the end');

  /* the other tasks at every age: how they look, a right and a wrong answer */
  for (const [st, level] of [[1, 3], [2, 2], [3, 1], [4, 1], [4, 3], [5, 2]]) for (const sub of Geo.SUBS) {
    if (st <= 2 && !(await T(`LITTLE[${st}][${level - 1}].looks`)).includes(sub)) continue;
    for (const right of [true, false]) {
      await stage(st, level); await ask(sub, st === 4 && level === 3 && sub === 'geo' ? 't.back' : sub === 'corners' && st === 4 ? "t.answer !== '0'" : 'true');
      if (right) await shot('s' + st + level + '-' + sub);
      const fits = await p.evaluate(() => { const t = document.querySelector('.task').getBoundingClientRect(); return [t.bottom, innerHeight, document.documentElement.scrollWidth, innerWidth]; });
      ok(fits[0] <= fits[1] + 1 && fits[2] <= fits[3] + 1, 'does not fit ' + [st, level, sub, fits].join(' '));
      if (sub === 'build') { if (right) await buildAll(); }
      else {
        if (right && sub !== 'geo' && await p.$('.gmark')) { /* counting marks go on and off */
          const m = await p.$$('.gmark .ghit'); for (const x of m) await x.click({ force: true, position: undefined }).catch(() => {});
          await p.evaluate(() => document.querySelectorAll('.gmark').forEach(g => { if (!g.classList.contains('is-on')) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }));
          const n = await p.$$eval('.gmark.is-on', a => a.length); ok(n === m.length, 'marks ' + n + ' of ' + m.length);
          if (st === 4) await shot('marks-' + sub);
        }
        await p.evaluate(right => { const a = [...document.querySelectorAll('.answer')], k = window.__t('S.task.answer'); a.find(x => (x.dataset.v === k) === right).click(); }, right);
        await p.waitForTimeout(right ? 300 : 1000); r = await phase();
        ok(right ? r.right === 1 : r.wrong === 1 && r.fb.length > 5, 'answer ' + [st, level, sub, right, JSON.stringify(r)].join(' '));
        if (sub === 'geo') { /* and what the words are about is marked on the shape */
          await p.waitForFunction(() => document.querySelector('.gshape.is-told'), null, { timeout: 2500 }).catch(() => {});
          const told = await p.$$eval('.gshape.is-told', a => a.map(x => x.dataset.shape + ':' + getComputedStyle(x.querySelector('.gtell') || x).display)), k = await T('S.task.answer');
          ok(told.length === 1 && told[0] === k + ':block', 'not explained ' + [st, level, k, told]);
          if (right) { await p.waitForTimeout(1200); await shot('s' + st + level + '-geo-right'); }
        }
        if (!right) await shot('s' + st + level + '-' + sub + '-wrong');
      }
    }
  }
  /* they come by themselves on a real path */
  await stage(4, 1); const met = await T(`(function () { var n = {}, i; S.recent = []; for (i = 0; i < 3000; i++) { newTask(); if (S.task.geo) n[S.task.sub] = (n[S.task.sub] || 0) + 1; else n.other = (n.other || 0) + 1; S.redo = []; } return n; })()`);
  ok(Geo.SUBS.every(k => met[k] > 20), 'share ' + JSON.stringify(met));
  /* parents see them as a subject of their own */
const inParents = await T('progressHtml()').catch(e => 'parents ' + e);
  ok(inParents.includes('data-fold="geometry"') && Geo.SUBS.every(k => inParents.includes((lang === 'he' ? { geo: 'שְׁמוֹת הַצּוּרוֹת', corners: 'כַּמָּה פִּנּוֹת', sides: 'כַּמָּה צְלָעוֹת', build: 'הַרְכָּבַת צוּרָה' } : { geo: 'названия фигур', corners: 'сколько углов', sides: 'сколько сторон', build: 'собрать фигуру' })[k])), 'no subject for parents');
  /* a phone held upright: the parts lie under the frames */
  await p.setViewportSize({ width: 390, height: 844 }); await T('closeParents(), 0').catch(() => {});
  for (const sub of Geo.SUBS) { await stage(4, 2); await ask(sub); await shot('phone-' + sub); const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(w[0] <= w[1] + 1, 'phone ' + sub + ' ' + w); }
  await stage(4, 2); await ask('build'); await p.evaluate(() => document.getElementById('gbox').scrollIntoView({ block: 'center' })); await buildAll(); r = await phase(); ok(r.right === 1, 'phone build ' + JSON.stringify(r));
  console.log(JSON.stringify({ lang, errs, bad, met }));
  await b.close(); fs.rmSync(dir, { recursive: true });
  if (errs.length || bad.length) process.exit(1);
})();
