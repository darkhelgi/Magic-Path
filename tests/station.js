// The station with a broken clock: the hands are turned by real touches (or the mouse), a wrong time gives a hint, the right one brings the train.
// node tests/station.js <page with Station and a button #play> ru|he <shots prefix> [width] [height] [mouse]
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out, width, height, how] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) }, hasTouch: how !== 'mouse' });
  const p = await ctx.newPage(), errs = [], bad = []; p.on('pageerror', e => errs.push(String(e)));
  const ok = (c, t) => { if (!c) bad.push(t); };
  await p.addInitScript(() => { window.__said = []; const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); }; });
  await p.goto('file://' + require('path').resolve(file));
  await p.evaluate(() => { Station.make = () => window.__q; });
  if (lang === 'he') await p.click('#lang button:nth-child(2)');
  const cdp = await ctx.newCDPSession(p);
  const time = () => p.getAttribute('.st-clock', 'aria-valuetext');
  // a finger takes a hand at its grip and leads it round the dial by `deg`
  const turn = async (hand, deg) => {
    const s = await p.evaluate(h => {
      const g = document.querySelector('.st-hand.st-' + h + ' .st-grip'), r = g.getBoundingClientRect(), c = document.querySelector('.st-clock').getScreenCTM();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, cx: c.e, cy: c.f };
    }, hand);
    const R = Math.hypot(s.x - s.cx, s.y - s.cy), a0 = Math.atan2(s.x - s.cx, -(s.y - s.cy)), n = Math.max(4, Math.ceil(Math.abs(deg) / 12));
    const at = i => { const a = a0 + deg * Math.PI / 180 * i / n; return { x: s.cx + R * Math.sin(a), y: s.cy - R * Math.cos(a) }; };
    const send = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [q] : [] });
    if (how === 'mouse') { let q = at(0); await p.mouse.move(q.x, q.y); await p.mouse.down(); for (let i = 1; i <= n; i++) { q = at(i); await p.mouse.move(q.x, q.y); } await p.mouse.up(); }
    else { await send('touchStart', at(0)); for (let i = 1; i <= n; i++) await send('touchMove', at(i)); await send('touchEnd'); }
  };
  const start = async (v, from, extra) => { await p.evaluate(([v, from, extra]) => { const q = Station.at(v), s = Station.at(from); q.start = s.t; window.__q = Object.assign(q, extra || {}); }, [v, from, extra]); await p.click('#play'); await p.waitForSelector('.st-clock'); };

  await start('4:30', '9:00'); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '-start.png' });
  await turn('m', 173); ok(await time() === '9:30', 'long hand by half a circle (nearly) -> ' + await time());
  await p.click('.st-ready'); ok(!(await p.$('.is-done')), 'the wrong time opened the way');
  const said1 = await p.evaluate(() => window.__said.slice(-1)[0]);
  await p.click('.st-ready'); await p.click('.st-ready'); await p.waitForTimeout(600);
  ok(await p.$('.is-ghost'), 'no pale hands after three misses');
  await p.screenshot({ path: out + '-ghost.png' });
  await turn('h', -146); ok(await time() === '4:30', 'short hand -> ' + await time());
  await p.click('.st-ready'); await p.waitForTimeout(4600);
  ok(await p.$('.is-there'), 'no train'); await p.screenshot({ path: out + '-train.png' });
  await p.evaluate(() => { const q = Station.at('3:00'); q.start = Station.at('2:45').t; q.from = Station.at('2:30').t; q.late = 30; window.__q = q; });
  await p.click('.sc-next'); await p.waitForSelector('.st-ready'); await p.waitForTimeout(300);
  await p.screenshot({ path: out + '-late.png' });
  await turn('m', 92); ok(await time() === '3:00', 'over the hour -> ' + await time());
  await p.click('.sc-close'); ok(!(await p.$('.st-box')), 'the cross did not close');
  await start('7:40', '7:45'); await turn('m', -28); ok(await time() === '7:40', '7:40 -> ' + await time());
  await p.click('.st-ready'); await p.waitForSelector('.is-party'); await p.waitForTimeout(2300); await p.screenshot({ path: out + '-dance1.png' });
  await p.waitForTimeout(700); await p.screenshot({ path: out + '-dance2.png' });
  const said = await p.evaluate(() => window.__said);
  if (lang === 'he') ok(!said.some(t => /[а-я]/i.test(t)), 'Russian words in Hebrew');
  console.log(lang, width, height, how || 'touch', '| hint:', said1, '| errors:', errs.length ? errs : 'none', '|', bad.length ? 'FAILED ' + bad.join('; ') : 'ok');
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
