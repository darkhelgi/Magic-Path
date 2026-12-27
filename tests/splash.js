// The opening picture: shown on the sign-in, "who is going" and the age, never under the child's own scene;
// on every screen size the children, the lantern and the cave stay in sight, clear of the form and the buttons.
// node tests/splash.js dist/index.html ru shots/splash   -> JSON; "failed" lists what went wrong
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const res = { errs: [], failed: [] };
  const sizes = { desk: [1366, 768], wide: [1920, 1080], tablet: [1280, 800], upright: [800, 1280], phone: [390, 844], small: [360, 640], lying: [844, 390] };
  await Promise.all(Object.entries(sizes).map(async ([n, [width, height]]) => {
    const c = await b.newContext({ locale: 'ru-RU', viewport: { width, height } }), p = await c.newPage();
    p.on('pageerror', e => res.errs.push(n + ': ' + e));
    const look = async name => {
      const bad = await p.evaluate(() => {
        const bad = [], pic = document.querySelector('.sp-in'), img = pic.querySelector('img'), r = pic.getBoundingClientRect(), box = document.querySelector('.splash').getBoundingClientRect();
        if (!img.naturalWidth || !r.width) return ['no picture'];
        if (r.left > box.left + 1 || r.right < box.right - 1 || r.top > box.top + 1 || r.bottom < box.bottom - 1) bad.push('picture does not fill its place');
        const spots = { girl: [27, 52], boy: [36.5, 52], lantern: [41.3, 78], cave: [34, 12] };
        for (const k in spots) {
          const x = r.left + r.width * spots[k][0] / 100, y = r.top + r.height * spots[k][1] / 100;
          if (x < box.left || x > box.right || y < box.top || y > box.bottom) { bad.push(k + ' is cut off'); continue; }
          for (const e of [...document.querySelectorAll('#panel, .bar .tool')]) { const q = e.getBoundingClientRect(); if (x > q.left && x < q.right && y > q.top && y < q.bottom) bad.push(k + ' is under ' + (e.id || e.className)); }
        }
        document.querySelectorAll('#panel button, #panel input').forEach(e => { /* nothing lies over the form */
          const q = e.getBoundingClientRect(), v = (e.closest('#panel > section') || document.getElementById('panel')).getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
          if (!q.width || y < v.top || y > v.bottom) return;
          const t = document.elementFromPoint(x, y); if (t && !e.contains(t)) bad.push((e.id || e.className) + ' is covered by ' + (t.id || t.className));
        });
        return bad;
      });
      bad.forEach(t => res.failed.push(n + ', ' + name + ': ' + t));
      if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '-' + name + '.png' });
    };
    await p.goto('file://' + require('path').resolve(file)); await p.waitForSelector('#acc-mail');
    if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1200); }
    await look('sign-in');
    await require('./parent')(p); await look('who');
    await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForSelector('[data-age="6"]'); await look('age');
    await p.click('[data-age="6"]'); await p.waitForSelector('#btn-go');
    const st = await p.evaluate(() => [getComputedStyle(document.querySelector('.splash')).display, getComputedStyle(document.getElementById('forest')).visibility].join());
    if (st !== 'none,hidden') /* the map lies over the forest (2.90) */ res.failed.push(n + ', start: ' + st);
    await c.close();
  }));
  await b.close();
  console.log(JSON.stringify(res)); process.exit(res.errs.length || res.failed.length ? 1 : 0);
})();
