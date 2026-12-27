// Mistakes come back (2.35): plays one 7-year-old, misses the first maths tasks on purpose and checks that
// each missed example returns on the same path two or three tasks later, offering again the answer picked by mistake.
// node tests/redo.js dist/index.html ru 120 [shots/redo]   (with a 4th argument: a screenshot of the parents' list)
const { chromium } = require('playwright');
(async () => {
  const [file, lang, secs, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_GEO_P = 0; const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'R'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="7"]'); await p.waitForTimeout(600);
  const log = []; let misses = 0; const t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    const q = await p.evaluate(() => {
      const a = Array.from(document.querySelectorAll('.answer:not([disabled])'));
      const e = document.querySelector('.question'), x = document.querySelector('.expr');
      if (!a.length || !e) return null;
      return { text: e.textContent.replace(/\s+/g, ' ').trim(), expr: x ? x.textContent.replace(/\s+/g, ' ').trim() : '', opts: a.map(x => x.getAttribute('data-v')) };
    });
    if (q) {
      const m = /^(\d+)\s*([+−-])\s*(\d+)\s*=\s*\?$/.exec(q.expr);
      let pick;
      if (m && q.opts.every(o => /^\d+$/.test(o))) {
        const right = String(m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]);
        q.math = m[1] + m[2] + m[3]; q.right = right;
        pick = misses < 4 && !log.some(x => x.math === q.math) ? q.opts.find(o => o !== right) : right;
        if (pick !== right) misses++;
      } else pick = q.opts[Math.floor(Math.random() * q.opts.length)];
      q.pick = pick;
      await p.click('.answer[data-v="' + pick + '"]');
      await p.waitForTimeout(2600);
      q.right = q.right || await p.evaluate(() => { const c = document.querySelector('.answer.is-answer, .answer.is-right'); return c && c.getAttribute('data-v'); });
      log.push(q); continue;
    }
    const other = await p.evaluate(() => {
      const sel = ['.bl-close', '.bl-next', '.balloon', '.fword', '.prize', '.road', '.go'];
      for (const s of sel) { const e = Array.from(document.querySelectorAll(s)).find(x => x.getBoundingClientRect().width > 0 && !x.disabled); if (e) { e.click(); return s; } }
      return null;
    });
    const pad = await p.$('canvas[id*=writ], canvas[class*=writ], .write canvas');
    if (pad && await pad.isVisible()) {
      const r = await pad.boundingBox(); await p.mouse.move(r.x + r.width * .3, r.y + r.height * .2); await p.mouse.down();
      for (let k = 0; k < 12; k++) await p.mouse.move(r.x + r.width * (.3 + .03 * k), r.y + r.height * (.2 + .05 * k));
      await p.mouse.up();
      for (const bb of await p.$$('button')) { const t = (await bb.textContent()) || ''; if (/Готово|מוּכָן/.test(t) && await bb.isVisible()) { await bb.click().catch(() => {}); break; } }
    }
    await p.waitForTimeout(other ? 1200 : 400);
  }
  /* every wrong answer: did the same example (or the same letter) come back 2–5 tasks later, with the wrong pick offered again? */
  const checks = [];
  log.forEach((x, i) => {
    if (x.pick === x.right || !x.right) return;
    const later = log.slice(i + 1, i + 6), end = i + 4 >= log.length;
    const back = x.math ? later.find(y => y.math === x.math) : later.find(y => y.opts.indexOf(x.right) >= 0 && y.opts.indexOf(x.pick) >= 0);
    const again = back && x.math ? back.opts.indexOf(x.pick) >= 0 : null;
    checks.push({ i, math: !!x.math, task: x.math || x.text.slice(0, 30), pick: x.pick, right: x.right, back: back ? log.indexOf(back) - i : null, again, end });
  });
  const mathMiss = checks.filter(c => c.math && (!c.back || !c.again) && !c.end);
  const saved = await p.evaluate(() => { let n = 0; for (let i = 0; i < localStorage.length; i++) if (/"mix":\{"/.test(localStorage.getItem(localStorage.key(i)))) n++; return n; });
  let listed = null;
  if (out) { /* the parents' page lists what is still hard and what it is mixed up with */
    const bb = await (await p.$('#btn-parents')).boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(5600); await p.mouse.up(); await p.waitForTimeout(800);
    if (await p.$('#make-name')) { await p.fill('#make-name', 'Мама'); await p.fill('#make-pin', '1234'); await p.click('#make button'); await p.waitForTimeout(800); }
    else if (await p.$('#lock-pin')) { await p.fill('#lock-pin', '1234'); await p.click('#lock button'); await p.waitForTimeout(800); }
    else if (await p.$('#acc-pass')) { await p.fill('#acc-pass', 'secret77'); await p.click('#acc-in'); await p.waitForSelector('.ptab'); }
    const h = await p.$('#ppanel-main .hardlist:not(.is-good) li');
    if (h) { await h.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: out + '-parents.png' }); listed = await p.$$eval('#ppanel-main .hardlist:not(.is-good) li', l => l.map(x => x.textContent)); }
  }
  console.log(JSON.stringify({ errs, listed, tasks: log.length, wrong: checks.length, mathChecked: checks.filter(c => c.math).length, mathNotBack: mathMiss,
    lettersBackAfter: checks.filter(c => !c.math).map(c => c.back).join(','), savedWithMix: saved, sample: checks.slice(0, 8) }, null, 1));
  await b.close();
  process.exit(errs.length || mathMiss.length ? 1 : 0);
})();
