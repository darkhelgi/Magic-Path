// The station with a broken clock inside the game: it is met on the path, the level grows with the child, at 7:40 the passengers dance.
// The turning of the hands by a finger is tested by tests/station.js on the trial page; here they are turned by the arrow keys.
// node tests/station_path.js dist/index.html ru|he 7|8 [shots prefix] [width] [height]
const { chromium } = require('playwright'), assert = require('assert');
const S = require('../src/js/079_station.js');

/* ---------- rules ---------- */
const run = (stage, list) => { const r = {}; return list.map(m => S.grow(r, stage, typeof m === 'object' ? m : { miss: m }).l).join(''); };
assert.equal(run(4, [0, 0, 0, 0, 0, 0, 0, 0]), '12233444', 'two clean trains: a level up, never over four');
assert.equal(run(5, [0, 0, 0, 0, 3, 4, 3, 5, 3, 3]), '1223322111', 'two hard games: a level back, never under one');
assert.equal(run(4, [0, 1, 0, 2, 0, 0]), '111112', 'a small slip only starts the count again');
assert.equal(run(4, [0, { miss: 5, egg: true }, 0]), '112', '7:40 does not count as easy or hard');
assert.equal(S.level({ g: 9, st: 4, l: 3, s: 1 }, 5), 1, 'a new age begins with the simplest');
for (let i = 0; i < 4000; i++) {
  assert(!S.isEgg(S.make(4 + i % 2, 1 + i % 4, i % 3)), '7:40 in the first three games');
  assert.equal(S.make(4, 1, 0).t % 60, 0, 'the first level is whole hours');
}

(async () => {
  const [file, lang, age, out, width, height] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: +(width || 1280), height: +(height || 800) } });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e)));
  const ok = (c, t) => { if (!c) bad.push(t); };
  await p.addInitScript(() => {
    window.TROPINKA_STATION_P = 1; window.TROPINKA_PUZZLE_P = 0; window.TROPINKA_SCALES_P = 0; window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_GEO_P = 0; window.__said = [];
    /* the way to the station is walked with the pauses four times shorter */
    const later = window.setTimeout; window.setTimeout = (f, ms, ...a) => later(f, window.__fast ? (ms || 0) / 4 : ms, ...a);
    const s = window.speechSynthesis; if (s) s.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(1500);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'כפיר' : 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(500);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(800);
  await p.evaluate(() => {
    const open = Station.open, make = Station.make, music = Station.music;
    Station.make = (...a) => { window.__made = a.slice(0, 3); return make(...a); };
    Station.open = o => { window.__q = o.puzzle; return open(o); };
    Station.music = (ac, to, rec) => { window.__dance = { rec: rec ? rec.duration : 0, m: music(ac, to, rec) }; return window.__dance.m; };
  });
  const shot = n => out && p.screenshot({ path: out + '-' + n + '.png' });
  const phase = () => p.evaluate(() => document.getElementById('app').dataset.phase);
  const saved = () => p.evaluate(() => { const r = Saves.read(); return r.data[r.current].station; });
  /* goes along the path until the station opens */
  const walk = async () => {
    await p.evaluate(() => { window.__fast = true; });
    for (const t0 = Date.now(); Date.now() - t0 < 100000 && !(await p.$('.st-box'));) {
      if (await p.$('.tl-close')) { await p.click('.tl-close'); continue; }
      /* the monster on the trail: a scribble and "ready" until it goes away */
      if (await p.$('#btn-write')) {
        const q = await p.evaluate(() => { const c = [...document.querySelectorAll('#panel canvas, .writebox canvas, canvas')].filter(e => e.id !== 'forest' && e.offsetParent).map(e => e.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return c && [c.x, c.y, c.width, c.height]; });
        if (q) { await p.mouse.move(q[0] + q[2] * 0.3, q[1] + q[3] * 0.25); await p.mouse.down(); await p.mouse.move(q[0] + q[2] * 0.6, q[1] + q[3] * 0.7, { steps: 8 }); await p.mouse.up(); }
        await p.click('#btn-write', { timeout: 800 }).catch(() => {}); await p.waitForTimeout(250); continue;
      }
      if (await p.$('#sbox')) { for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[k % bs.length].click(); await p.waitForTimeout(150); } }
      const a = await p.$$('.answer:not([disabled]):not([hidden])');
      if (a.length) await a[Math.floor(Math.random() * a.length)].click({ timeout: 800 }).catch(() => {}); else { const r = await p.$('.road'); if (r) await r.click({ timeout: 800 }).catch(() => {}); }
      await p.waitForTimeout(200);
    }
    if (!(await p.$('.st-box'))) { await shot('stuck'); throw new Error('the station was not met; phase ' + await phase() + ': ' + (await p.evaluate(() => (document.getElementById('panel') || document.body).innerText)).slice(0, 300)); }
    await p.evaluate(() => { window.__fast = false; });
    await p.waitForSelector('.st-clock', { timeout: 5000 });
  };
  /* turns the hands to the right time and lets the train in */
  const solve = async () => {
    const q = await p.evaluate(() => __q), n = ((q.t - q.start) % 720 + 720) % 720;
    await p.focus('.st-clock');
    for (let i = 0; i < Math.floor(n / 60); i++) await p.keyboard.press('ArrowUp');
    for (let i = 0; i < n % 60 / q.snap; i++) await p.keyboard.press('ArrowRight');
    await p.click('.st-ready'); await p.waitForSelector('.sc-next', { timeout: 9000 });
    return q;
  };

  await p.click('#btn-go'); await p.waitForTimeout(1500);
  await walk(); await p.waitForTimeout(500);
  ok(await phase() === 'station', 'phase: ' + await phase());
  const made = await p.evaluate(() => __made);
  ok(made[0] === (+age >= 8 ? 5 : 4) && made[1] === 1 && made[2] === 0, 'the first task is made for ' + made);
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) bad.push('the page is wider than the screen');
  await shot('ask');
  await solve(); await p.waitForTimeout(400); await shot('train');
  let s = await saved(); ok(s && s.g === 1 && s.l === 1 && s.s === 1, 'saved after the first train: ' + JSON.stringify(s));
  await p.click('.sc-next'); await p.waitForTimeout(900);
  ok(!(await p.$('.st-box')) && await phase() === 'play', 'the path did not go on: ' + await phase());

  /* the second clean train: the next task is a level higher; then a close half-way costs nothing */
  await p.evaluate(() => ZL_station()); await p.waitForSelector('.st-clock'); await solve();
  s = await saved(); ok(s.g === 2 && s.l === 2, 'no level up: ' + JSON.stringify(s));
  await p.click('.sc-next'); await p.waitForTimeout(700);
  await p.evaluate(() => ZL_station()); await p.waitForSelector('.st-clock');
  ok(await p.evaluate(() => __made[1]) === 2, 'the task did not grow');
  await p.click('.st-ready'); await p.click('.sc-close'); await p.waitForTimeout(700);
  s = await saved(); ok(s.g === 2 && s.l === 2, 'a closed station was counted: ' + JSON.stringify(s));
  ok(await phase() === 'play', 'after closing: ' + await phase());

  /* 7:40 */
  await p.evaluate(() => ZL_station('7:40')); await p.waitForSelector('.st-clock'); await p.waitForTimeout(1500);
  await solve(); await p.waitForTimeout(3000); await shot('dance');
  const d = await p.evaluate(() => ({ rec: window.__dance && __dance.rec, beat: window.__dance && __dance.m.beat(), men: document.querySelectorAll('.st-place').length }));
  ok(d.rec > 60 && d.beat > 1 && d.men === 5, 'the dance: ' + JSON.stringify(d));
  s = await saved(); ok(s.g === 3 && s.l === 2, '7:40 changed the level: ' + JSON.stringify(s));
  await p.click('.sc-next'); await p.waitForTimeout(700);
  ok(!(await p.$('.st-box')) && await phase() === 'play', 'after the dance: ' + await phase());

  console.log(lang, age, p.viewportSize().width + '×' + p.viewportSize().height, '| dance:', JSON.stringify(d), '| errors:', errs.length ? errs : 'none', '|', bad.length ? 'BAD: ' + bad.join('; ') : 'ok');
  await b.close(); if (bad.length || errs.length) process.exit(1);
})();
