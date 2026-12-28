// The painted coach (2.36): draws the coach with a girl and a boy driver in its five walking frames, and the
// builder's full-figure portrait. node tests/coach.js dist/index.html o16 shots/coach.png
const { chromium } = require('playwright');
(async () => {
  const [file, outfit, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1500, height: 900 } });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(/^(https?|file):/.test(file) ? file : 'file://' + require('path').resolve(file));
  await p.waitForTimeout(2000);
  await require('./parent')(p);
  await p.fill('#new-name', 'T');
  await p.click('#new-player .go');
  await p.waitForTimeout(500);
  await p.click('[data-age="7"]');
  await p.waitForTimeout(1500);
  const res = await p.evaluate(async (outfit) => {
    const c = document.createElement('canvas'); c.width = 1500; c.height = 900;
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#cfe3d6';
    document.body.appendChild(c);
    const cx = c.getContext('2d');
    const pc = document.createElement('canvas'); pc.style.cssText = 'position:fixed;left:1060px;top:470px;width:420px;height:300px;z-index:100000;background:#fff';
    document.body.appendChild(pc);
    let r;
    for (let tries = 0; tries < 40; tries++) {
      cx.clearRect(0, 0, 1500, 900); r = [];
      ['girl', 'boy'].forEach((g, row) => {
        const h = Hero.fresh ? Hero.fresh() : {};
        h.gender = g; h.mount = 'coach';
        h.rigEq = Object.assign({}, Hero.Paint.rigEq(), { outfit: g === 'girl' ? outfit : '', prop: '' });
        for (let i = 0; i < (row ? 2 : 3); i++) {
          cx.save(); cx.translate(260 + i * 480, 380 + row * 420); cx.scale(2.6, 2.6);
          r.push(Hero.draw(cx, h, { time: 1, walk: (i + row * 3) * Math.PI * 2 / 5 + 0.01, moving: true }));
          cx.restore();
        }
        if (row) Hero.paint(pc, h, 'full');
      });
      if (r.every(x => x === true)) break;
      await new Promise(z => setTimeout(z, 250));
    }
    return r;
  }, outfit);
  await p.screenshot({ path: out });
  console.log(JSON.stringify(res), errs);
  await b.close();
})();
