// The button "for parents" (2.98): the seconds are counted 5 to 1, also with animations off; held for five seconds by mouse, finger or Enter it opens the page, and the page STAYS open when the press ends;
// the golden strip runs while it is held; a press let go too early leaves "hold for 5 seconds" on the button; the way back takes the next tap.
// node tests/hold.js dist/index.html ru|he [shots/hold]   (SIZES=phone,desk: only these; MOTION=reduce: animations off in the system)   -> JSON; "bad" lists what went wrong
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [file, lang, out] = process.argv.slice(2), he = lang === 'he', bad = [], errs = [];
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const web = require('http').createServer((q, r) => { if (q.url !== '/') { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); fs.createReadStream(file).pipe(r); });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const sizes = { desk: [1366, 768], win: [1000, 720], tablet: [1280, 800], upright: [800, 1280], phone: [390, 844], lying: [844, 390] };
  const names = Object.keys(sizes).filter(n => !process.env.SIZES || process.env.SIZES.split(',').includes(n));
  await Promise.all(names.map(n => run(n, sizes[n]).catch(e => bad.push(n + ': ' + String(e).split('\n')[0]))));
  async function run(n, [width, height]) {
    const ctx = await b.newContext({ locale: 'ru-RU', reducedMotion: process.env.MOTION || 'no-preference', viewport: { width, height }, hasTouch: true }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    p.on('pageerror', e => errs.push(n + ': ' + String(e).slice(0, 300)));
    await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test')); });
    await p.goto('http://127.0.0.1:' + web.address().port + '/'); await p.waitForSelector('#acc-mail');
    if (await p.evaluate(() => LANG) !== lang) { await p.click('#btn-lang'); await p.waitForTimeout(1200); }
    await require('./parent')(p);
    await p.fill('#new-name', he ? 'מִיָּה' : 'Мия'); await p.click('#new-player .go'); await p.click('[data-age="7"]'); await p.waitForSelector('#btn-go'); await p.waitForTimeout(500);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const press = { mouse: async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); }, touch: (x, y) => touch('touchStart', x, y), key: async () => { await p.focus('#btn-parents'); await p.keyboard.down('Enter'); } };
    const free = { mouse: () => p.mouse.up(), touch: () => touch('touchEnd'), key: () => p.keyboard.up('Enter') };
    const see = () => p.evaluate(() => { const e = document.getElementById('btn-parents'), q = e.getBoundingClientRect(), s = getComputedStyle(e), l = document.getElementById('parents-label');
      return { x: q.left + q.width / 2, y: q.top + q.height / 2, strip: /gradient/.test(s.backgroundImage), label: getComputedStyle(l).display !== 'none' && l.textContent, open: !document.getElementById('parents').hidden, cut: q.left < 0 || q.right > innerWidth }; });
    const digit = async () => { const m = /\d$/.exec((await see()).label || ''); return m ? +m[0] : 0; };
    const hint = he ? 'להחזיק 5 שניות' : 'Держите 5 секунд';
    async function hold(where, how) {
      const name = n + ', ' + where + ', ' + how + ': ', ok = (c, m) => { if (!c) bad.push(name + m); }, q = await see();
      await press[how](q.x, q.y); const d = [await digit()]; await p.waitForTimeout(1300); d.push(await digit()); await p.waitForTimeout(1000); d.push(await digit());
      ok(d.join() === '5,4,3' && (await see()).label.indexOf(he ? 'להחזיק' : 'Держите') === 0, 'the count: ' + d);
      const h = await see(); ok(h.strip, 'no golden strip'); ok(!h.cut, 'the button is off the screen'); ok(!h.open, 'opened too early');
      if (out && how === 'mouse') await p.screenshot({ path: out + '-' + lang + '-' + n + '-' + where + '.png' });
      const opened = await p.waitForFunction(() => !document.getElementById('parents').hidden, null, { timeout: 9000 }).then(() => true, () => false); ok(opened, 'not opened after five seconds');
      if (how === 'key') for (let i = 0; i < 3; i++) await p.keyboard.down('Enter'); /* a held key repeats */
      await p.waitForTimeout(400); await free[how](); await p.waitForTimeout(600);
      if (!opened) return; if (!(await see()).open) return ok(false, 'shut when the press ended');
      await p.tap('#btn-parents-close'); await p.waitForTimeout(200); ok(!(await see()).open, 'the way back does not work');
    }
    async function early(how) {
      const q = await see(); await press[how](q.x, q.y); await p.waitForTimeout(80); await free[how](); await p.waitForTimeout(500);
      const a = await see(); if (a.label !== hint || a.open) bad.push(n + ', short ' + how + ': label ' + a.label);
      if (out && how === 'mouse') await p.screenshot({ path: out + '-' + lang + '-' + n + '-short.png' });
      if (how === 'mouse') { await p.waitForTimeout(2600); if ((await see()).label !== hint) bad.push(n + ': the hint left a waiting mouse'); await p.mouse.move(5, height - 5); }
      await p.waitForTimeout(3100); const c = await see(); if (c.label === hint) bad.push(n + ', short ' + how + ': the hint stays');
    }
    await early('mouse'); await early('touch');
    await hold('start', 'touch'); await hold('start', 'mouse'); await hold('start', 'key');
    await p.click('#btn-go'); await p.waitForTimeout(1500); await hold('path', 'touch'); await hold('path', 'mouse');
    await ctx.close();
  }
  await b.close(); web.close();
  console.log(JSON.stringify({ lang, sizes: names, bad, errs }, null, 1)); process.exit(bad.length || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
