const { chromium } = require('playwright');
(async () => {
  const [file, outfit, gender, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1400, height: 700 } });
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
  const res = await p.evaluate(async ([outfit, gender]) => {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 700;
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#cfe3d6';
    document.body.appendChild(c);
    const cx = c.getContext('2d');
    const h = Hero.fresh ? Hero.fresh() : {};
    h.gender = gender; h.mount = '';
    h.rigEq = Object.assign({}, Hero.Paint.rigEq(), { outfit: outfit === 'none' ? '' : outfit, prop: '' });
    let r;
    for (let tries = 0; tries < 40; tries++) {
      cx.clearRect(0, 0, 1400, 700); r = [];
      for (let i = 0; i < 7; i++) {
        cx.save(); cx.translate(100 + i * 200, 640); cx.scale(8, 8);
        r.push(Hero.draw(cx, h, { time: 1, walk: i * Math.PI * 2 / 7, moving: true }));
        cx.restore();
      }
      if (r.every(x => x === true)) break;
      await new Promise(z => setTimeout(z, 250));
    }
    return r;
  }, [outfit, gender]);
  await p.screenshot({ path: out });
  console.log(JSON.stringify(res), errs);
  await b.close();
})();
