// Levels of the youngest (2.40): stages 1–2 have three levels, the next one opens after three paths and 80% learned.
// The page gets a small hook into the game's own code, so the paths can be played with right answers at a given rate.
// node tests/levels.js dist/index.html ru [shots/levels]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = "  if (hot && hot.ready) hot.ready(boot);";
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lv-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(l => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; try { localStorage.setItem('zl-lang', l); } catch (e) {} window.TROPINKA_BALLOONS_P = 0;
    const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 10); }, lang);
  const web = require('http').createServer((q, r) => { if (q.url !== '/') { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); fs.createReadStream(tmp).pipe(r); }); await new Promise(r => web.listen(0, '127.0.0.1', r));
  /* over http: a page opened from a file sometimes finds its storage empty after a reload in the test browser */
  await p.goto('http://127.0.0.1:' + web.address().port + '/'); await p.waitForTimeout(2000);
  if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  const T = c => p.evaluate(c => window.__t(c), c);
  const shot = async n => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="3"]'); await p.waitForTimeout(600);
  ok(await p.$$eval('.level', l => l.length) === 3, 'three tiles'); ok(await p.$$eval('.level:not([disabled])', l => l.length) === 1, 'one open');
  await shot('start');
  const res = {};
  /* every task of every level is sound, and how many paths a level takes at a given share of right answers */
  for (const st of [1, 2]) {
    res['stage' + st] = await T(`(function () {
      var out = { bad: [], tasks: [], paths: {} }, keep = [ST, P, S.level]; ST = ${st};
      for (var l = 1; l <= 3; l++) {
        S.level = l; S.recent = []; var kinds = {};
        for (var i = 0; i < 3000; i++) {
          if (i % 40 === 0) { P = blank(); }
          var t = littleTask(), n = t.options.length, who = l + ' ' + t.key;
          S.recent.push(t.key); if (S.recent.length > 14) S.recent.shift();
          kinds[progKey(t)] = 1;
          if (t.options.indexOf(t.answer) < 0) out.bad.push('no answer ' + who);
          if (n !== t.options.filter(function (o, i) { return t.options.indexOf(o) === i; }).length) out.bad.push('same options ' + who);
          if (n > little(l).n) out.bad.push('options ' + n + ' ' + who);
          if (t.kind === 'math' && (Math.max(t.a, t.op === '+' ? t.a + t.b : 0) > little(l).max || +t.answer < 1)) out.bad.push('sum ' + who);
          if (smallKeys(l).indexOf(progKey(t)) < 0) out.bad.push('not counted ' + who);
        }
        smallKeys(l).forEach(function (k) { if (!kinds[k]) out.bad.push('never asked ' + l + ' ' + k); });
        out.tasks.push(Object.keys(kinds).length);
      }
      [1, 0.9, 0.8, 0.7, 0.33].forEach(function (rate) {
        var sums = [0, 0, 0], runs = 60;
        for (var r = 0; r < runs; r++) {
          P = blank();
          for (var l = 1; l <= 2; l++) {
            S.level = l; S.recent = []; var n = 0;
            do { n++; for (var i = 0; i < (ST === 1 ? 6 : 8); i++) { var t = littleTask(); S.recent.push(t.key); if (S.recent.length > 14) S.recent.shift(); learn(progKey(t), Math.random() < rate); }
              smallRec().passed[l] = n; } while (!levelReady(l) && n < 200);
            sums[l] += n;
          }
        }
        out.paths[rate] = [Math.round(sums[1] / runs), Math.round(sums[2] / runs)];
      });
      ST = keep[0]; P = keep[1]; S.level = keep[2]; out.bad = out.bad.slice(0, 12); return out;
    })()`);
    ok(!res['stage' + st].bad.length, 'tasks of stage ' + st);
  }
  /* 79% does not open the level, 80% and the third path do; played through the real end of a path */
  const walk = async (pct, passed) => {
    await T(`(function () { var l = S.level = topLevel(), ks = smallKeys(l), pr = smallProg(l), q = smallRec(); chosenLevel = l; q.passed[l] = ${passed};
      ks.forEach(function (k) { pr[k] = { p: 50 * ${pct} / 100, r: 0, w: 0 }; }); startGame(); S.done = S.total; S.right = S.total; finish(run); })()`);
    await p.waitForFunction(() => document.querySelector('.road'), null, { timeout: 15000 }); await p.waitForTimeout(500);
    return T('({ top: topLevel(), opened: S.opened, school: P.level, chosen: chosenLevel, goal: (document.querySelector(".goal") || { getAttribute: function () { return ""; } }).getAttribute("aria-label") })');
  };
  let q = res.at79 = await walk(79.5, 2); ok(q.top === 1 && !q.opened, '79% opened'); await shot('end79');
  q = res.twoPaths = await walk(95, 1); ok(q.top === 1, 'opened after two paths');
  q = res.at80 = await walk(80, 2); ok(q.top === 2 && q.opened === 2 && q.school === 1 && q.chosen === 2, '80% did not open'); await shot('end80');
  await p.click('#btn-levels'); await p.waitForTimeout(500); await shot('start2');
  await p.click('#btn-go'); await p.waitForTimeout(800); ok(await T('S.level') === 2, 'plays level 2');
  await T('S.task = lookTask("sort"); showTask()'); await p.waitForTimeout(400); await shot('sort2');
  q = res.last = await walk(100, 5); ok(q.top === 3, 'level 3'); q = await walk(100, 5); ok(q.top === 3 && !q.opened, 'beyond the last level');
  /* kept over a reload; another age has its own levels; the older ones are not touched */
  await p.reload(); await p.waitForFunction(() => window.__t && window.__t('typeof DB === "object" && !!kidRec(DB.current)'), null, { timeout: 30000 }); await p.waitForTimeout(1500);
  ok(await T('topLevel()') === 3, 'kept after reload');
  await T('renderStart()'); await p.waitForTimeout(900); await shot('map');
  await T('unlocked = true, renderParents(), 0').catch(e => bad.push('parents ' + String(e).slice(0, 200)));
  res.parents = await p.evaluate(() => document.getElementById('parents-body').textContent.match(/(Следующий уровень откр|הרמה הבאה נפתחת)[^]{0,200}/)?.[0]);
  await T('kidRec(DB.current).stage = 2, setStage(), renderStart()'); ok(await T('topLevel()') === 1, 'stage 2 starts at 1'); await shot('start4y');
  await T('smallRec().level = 3, setStage(), startGame(), S.level');
  for (const k of ['sort', 'next', 'more']) { await T(`S.task = lookTask("${k}"); showTask()`); await p.waitForTimeout(400); await shot('4y3-' + k); }
  await T('S.task = littleMath("+1"); showTask()'); await p.waitForTimeout(400); await shot('4y3-math');
  await T('kidRec(DB.current).stage = 3, setStage(), renderStart()');
  ok(await T('topLevel() === 1 && P.level === 1') && await p.$$eval('.level', l => l.length) === 5, 'age 5 starts at 1 of 5');
  /* a save from before 2.40: the paths walked and what was learned count for level 1 */
  res.old = await T('(function () { var keep = P, o = JSON.parse(JSON.stringify(blank())); delete o.small; o.passed = { 1: 7 }; o.prog = { "look:color": { p: 100, r: 0, w: 0 } }; ST = 1; P = clean(o); var r = [topLevel(), passedAt(1), smallPct(1)]; P = keep; setStage(); return r; })()');
  ok(res.old.join() === '1,7,8', 'old save');
  console.log(JSON.stringify({ errs, bad, res }, null, 1));
  await b.close(); web.close(); fs.rmSync(dir, { recursive: true });
  if (errs.length || bad.length) process.exit(1);
})();
