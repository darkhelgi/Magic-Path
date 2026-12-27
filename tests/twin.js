// Examples doubled with things (2.44): at 5 every sum up to 20 stands over the same sum in things, at 6 it does not.
// node tests/twin.js dist/index.html ru|he [shots/twin]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2), bad = [], errs = [], seen = {};
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  for (const age of [5, 6]) {
   let sums = 0;
   /* a new player each time: the start of a path is all questions, without monsters and chests to get past */
   for (let run = 0; run < 8 && sums < 8; run++) {
    const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
    p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {}
      window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_GEO_P = 0; window.TROPINKA_COINS_P = 0;
      Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test'));
      const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); }, lang);
    await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(1500);
    if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1000); }
    await require('./parent')(p);
    await p.fill('#new-name', 'T'); await p.click('#new-player .go'); await p.waitForTimeout(300);
    await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
    await p.click('#btn-sound'); /* the recorded voice reads in real time */ await p.click('#btn-go'); await p.waitForTimeout(1200);
    const t0 = Date.now();
    while (Date.now() - t0 < 20000 && sums < 8) {
      const q = await p.evaluate(() => {
        const e = document.querySelector('.task .prompt .expr[dir=ltr]'), a = document.querySelectorAll('.answer:not([disabled])');
        if (!a.length) return null;
        const o = document.querySelector('.prompt .is-twin .objs');
        return { expr: e ? e.textContent.replace(/\s+/g, ' ').trim() : '', small: !!document.querySelector('.prompt .is-small'), twin: !!o,
          groups: o ? [...o.querySelectorAll('.grp')].map(g => g.children.length) : [], res: o ? o.lastElementChild.textContent : '',
          fits: document.querySelector('.task').scrollWidth <= innerWidth, letter: !e };
      });
      if (q) {
        const m = /^(\d+) ([+−-]) (\d+) = \?$/.exec(q.expr); let right = null;
        if (m && !q.small) {
          sums++;
          right = String(m[2] === '+' ? +m[1] + +m[3] : m[1] - m[3]);
          const want = age < 6 && Math.max(+m[1], +right) <= 20;
          if (q.twin !== want) bad.push('age ' + age + ' ' + q.expr + ' twin ' + q.twin);
          if (q.twin && (q.groups.join() !== m[1] + ',' + m[3] || q.res !== '?')) bad.push(q.expr + ' shown as ' + q.groups + ' ' + q.res);
          if (!q.fits) bad.push('too wide ' + q.expr);
          if (out && q.twin && !seen[age]) { seen[age] = 1; for (const [w, h] of [[1280, 800], [800, 1280], [390, 800]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300); await p.screenshot({ path: out + '-' + lang + '-' + w + '.png' }); } await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(200); }
        }
        const sel = right !== null ? '.answer[data-v="' + right + '"]' : '.answer:not([disabled])';
        await p.click(sel, { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(300); continue;
      }
      await p.waitForTimeout(300);
    }
    await p.close();
   }
   if (sums < 5) bad.push('age ' + age + ': only ' + sums + ' sums seen');
  }
  console.log(JSON.stringify({ lang, bad, errs }));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
