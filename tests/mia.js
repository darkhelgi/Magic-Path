// Mia in the forest (079_mia.js): how seldom she comes, when she notices the hero, and that she stands on a forest path and nowhere else.
// node tests/mia.js dist/index.html [shots prefix] [width] [height]
const assert = require('assert'), fs = require('fs'), path = require('path');
/* ---------- rules ---------- */
global.window = {}; global.Pack = { has: () => true, load: () => new Promise(() => {}) };
const M = require('../src/js/079_mia.js');
let n = 0; for (let i = 0; i < 20000; i++) if (M.comes()) n++;
assert(Math.abs(n / 20000 - M.CHANCE) < 0.01, 'she comes too often or too seldom: ' + n / 20000);
window.location = global.location = { search: '?mia' }; for (let i = 0; i < 50; i++) assert(M.comes(), '?mia brings her every time');
window.TROPINKA_MIA_P = 0; assert(!M.comes());
const m = M.stand(0.4);
M.see(m, 0.6, 10); assert(/^paint/.test(M.pose(m, 10)), 'the hero is far: she paints');
M.see(m, 0.2, 20); assert.equal(M.pose(m, 20.1), 'look'); assert(/^wave/.test(M.pose(m, 22)));
M.see(m, 0.2, 30); assert(/^paint/.test(M.pose(m, 30)), 'he waits on his stone: she paints on');
M.see(m, 0.01, 40); assert(/^wave/.test(M.pose(m, 42)), 'he passes by: she waves again');
M.see(m, -0.1, 60); assert(/^paint/.test(M.pose(m, 60)), 'twice is enough');
assert.equal(M.pose(Object.assign(M.stand(0.4), { since: 0 }), 1.0, true), M.pose(Object.assign(M.stand(0.4), { since: 0 }), 1.3, true), 'calm: the hand does not move');

(async () => {
  const [file, out, width, height] = process.argv.slice(2), { chromium } = require('playwright');
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) } });
  const errs = [], bad = [], ok = (c, t) => { if (!c) bad.push(t); }; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { ['MIA', 'SCALES', 'BALLOONS', 'GEO'].forEach(k => { window['TROPINKA_' + k + '_P'] = k === 'MIA' ? 1 : 0; }); });
  /* a copy of the game with a way into its own variables, as in tests/diary.js */
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const tmp = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'mia-')), 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const t = c => p.evaluate(c => window.__t(c), c);
  await p.goto('file://' + tmp); await require('./parent')(p);
  await p.fill('#new-name', 'Кфир'); await p.click('#new-player .go'); await p.click('[data-age="7"]'); await p.waitForSelector('#btn-go');
  await p.evaluate(() => { const d = Mia.draw; window.__seen = []; Mia.draw = function (cx, x, y, h, m, time, o) { const r = d.apply(this, arguments); if (r) window.__seen.push([Mia.pose(m, time, o.calm), Math.round(h), x]); return r; }; });
  await t("startGame('cave')"); await p.waitForTimeout(600);
  ok(!(await p.evaluate(() => __seen.length)), 'she is in the cave');
  await t("startGame('forest')");
  await p.waitForFunction(() => __seen.length && __t('Hero.Paint.ready()'), null, { timeout: 40000 }).catch(() => bad.push('she did not come to the forest'));
  await t('Scene.mia(4)'); await p.waitForTimeout(800);
  ok(/^paint/.test((await p.evaluate(() => __seen[__seen.length - 1]))[0]), 'she does not paint at first'); if (out) await p.screenshot({ path: out + '-1.png' });
  await t('S.done = 3; Scene.snap(); __seen.length = 0'); await p.waitForTimeout(1400); if (out) await p.screenshot({ path: out + '-2.png' });
  const seen = await p.evaluate(() => __seen.map(s => s[0]));
  ok(seen[0] === 'look' && seen.includes('wave1') && seen.includes('wave2'), 'she does not wave: ' + [...new Set(seen)]);
  await p.evaluate(() => { window.TROPINKA_MIA_P = 0; }); await t("startGame('forest'); __seen.length = 0"); await p.waitForTimeout(400);
  ok(!(await p.evaluate(() => __seen.length)), 'she stayed on the next path');
  console.log('mia | errors:', errs.length ? errs : 'none', '|', bad.length ? 'BAD: ' + bad.join('; ') : 'ok');
  await b.close(); fs.rmSync(path.dirname(tmp), { recursive: true, force: true }); if (bad.length || errs.length) process.exit(1);
})();
