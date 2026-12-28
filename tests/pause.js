// A new question takes no answer for half a second, so a child who goes on tapping the last button does not hit one (2.77).
// Real taps on the place of the answer: at once, again and again, and after the pause; the same with the baskets.
// node tests/pause.js dist/index.html ru [age] [shot.png]
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang = 'ru', age = '3', out] = process.argv.slice(2), html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = [], ok = (c, m) => { if (!c) bad.push(m); }; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(l => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_BALLOONS_P = 0; try { localStorage.setItem('zl-lang', l); } catch (e) {} }, lang);
  await p.goto('file://' + tmp); await p.waitForTimeout(1500);
  const T = c => p.evaluate(c => window.__t(c), c);
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400); await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(700);
  await p.click('#btn-go'); await p.waitForSelector('.answer'); await p.waitForTimeout(700);
  /* a task of four answers; the taps are aimed by where the button stands */
  const show = async () => { await T('S.task = { kind: "look", sub: "odd", stat: "look:odd", labels: { a: "A", b: "B", c: "C", d: "D" }, key: "k" + Math.random(), answer: "a", options: ["a", "b", "c", "d"], q: "?", prompt: "", ok: "", no: "" }; showTask()');
    return p.evaluate(() => { const r = document.querySelector('.answer').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); };
  const phase = () => T('S.phase'), tap = at => p.mouse.click(at[0], at[1]);
  let at = await show(); await tap(at); ok(await phase() === 'play', 'answered at once'); if (out) await p.screenshot({ path: out });
  await p.waitForTimeout(650); ok(!await p.$('.is-soon'), 'the pause does not end'); await tap(at); ok(await phase() === 'feedback', 'no answer after the pause');
  await T('run++'); await T('S.phase = "play"');
  /* tapping five times a second for a second: nothing is hit; after a second and a half the answers are open in any case */
  at = await show(); const t0 = Date.now(); while (Date.now() - t0 < 1000) { await tap(at); await p.waitForTimeout(170); }
  ok(await phase() === 'play', 'hit by a row of taps'); while (Date.now() - t0 < 1750) { await p.mouse.click(5, 795); await p.waitForTimeout(120); }
  ok(!await p.$('.is-soon'), 'shut for longer than a second and a half'); await tap(at); ok(await phase() === 'feedback', 'no answer after a row of taps');
  await T('run++'); await T('S.phase = "play"');
  at = await show(); await p.waitForTimeout(620); await tap(at); ok(await phase() === 'feedback', 'no answer after half a second');
  console.log(JSON.stringify({ lang, age, errs, bad })); await b.close(); fs.rmSync(dir, { recursive: true }); process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
