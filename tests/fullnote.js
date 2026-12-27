// Full screen and the browser's note (2.65): Chrome on Android covers the bottom of the page with "to exit full screen..."
// for a few seconds after the page goes full screen. The computer's browser has no such note, so the test draws one of about
// the same size and time, and looks that no task waits for an answer under it: at the first tap and when full screen was lost
// on the path.
// node tests/fullnote.js dist/index.html ru 3 shots/fullnote   (ru or he; the age 3 also meets the baskets)
const { chromium } = require('playwright'), path = require('path'), buildShape = require('./build_shape');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const c = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true }), p = await c.newPage();
  const errs = [], bad = [], ok = (name, v) => { if (!v) bad.push(name); };
  p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_BALLOONS_P = 0; window.covered = 0; window.notes = 0;
    const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20);
    let note = null;
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) return;
      window.notes++;
      if (!note) {
        note = document.createElement('div');
        note.textContent = 'darkhelgi.github.io: чтобы выйти из полноэкранного режима, проведите по экрану сверху вниз и нажмите кнопку "Назад".';
        note.style.cssText = 'position:fixed;left:50%;bottom:16px;width:560px;margin-left:-300px;padding:20px;border-radius:14px;background:#dfe9f7;color:#345;font:20px sans-serif;z-index:99999;pointer-events:none';
        document.body.appendChild(note);
      }
      note.hidden = false; setTimeout(() => { note.hidden = true; }, 3500);
    });
    setInterval(() => { if (note && !note.hidden && document.getElementById('app').getAttribute('data-phase') === 'play') window.covered++; }, 50);
  });
  const url = /^https?:/.test(file) ? file : 'file://' + path.resolve(file);
  const phase = () => p.getAttribute('#app', 'data-phase'), full = () => p.evaluate(() => !!document.fullscreenElement);
  const shot = async n => { if (out) await p.screenshot({ path: out + '-' + n + '.png' }); };
  await p.goto(url); await p.waitForTimeout(1500);
  if (lang === 'he') { await p.tap('#btn-lang'); await p.waitForTimeout(1200); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.tap('#new-player .go'); await p.waitForTimeout(400);
  await p.tap('[data-age="' + age + '"]'); await p.waitForTimeout(600);

  /* the child is known already, so the very first tap on the page is "go" */
  await p.reload(); await p.waitForSelector('#btn-go'); await p.waitForTimeout(800);
  await p.tap('#btn-go'); await p.waitForTimeout(700);
  ok('the first tap opens full screen', await full()); await shot('1-go');
  const t0 = Date.now();
  await p.waitForFunction(() => document.getElementById('app').getAttribute('data-phase') === 'play', null, { timeout: 9000 });
  const firstWait = Date.now() - t0 + 700; await p.waitForTimeout(300); await shot('2-task');
  ok('no task under the note at the start', await p.evaluate(() => window.covered) === 0);

  /* the system gesture closed full screen in the middle of a task */
  await p.evaluate(() => { if (document.fullscreenElement) return document.exitFullscreen(); }); await p.waitForTimeout(400);
  await p.tap('.question'); await p.waitForTimeout(500);
  ok('a tap during a task leaves the page as it is', !await full());
  let right = 0, wrong = 0;
  for (let i = 0; i < 300 && !right; i++) {
    if (await phase() === 'monster' && await p.$('#btn-write:not([disabled])')) { /* any scribble: after a few tries the monster lets the child pass */
      const r = await (await p.$('#pad')).boundingBox();
      await p.mouse.move(r.x + r.width * .3, r.y + r.height * .3); await p.mouse.down(); await p.mouse.move(r.x + r.width * .7, r.y + r.height * .7, { steps: 5 }); await p.mouse.up();
      await p.tap('#btn-write'); await p.waitForTimeout(900); continue;
    }
    if (await phase() !== 'play') { await p.waitForTimeout(200); continue; }
    if (await p.$('#sbox .sitem:not(.is-in)')) {
      const it = await p.$('#sbox .sitem:not(.is-in)'), bin = await it.getAttribute('data-bin');
      await it.tap(); await p.tap('.sbin[data-bin="' + bin + '"]'); await p.waitForTimeout(450);
    } else if (!await buildShape(p)) {
      const a = await p.$$('.answer:not([disabled]):not([hidden])');
      if (!a.length) { await p.waitForTimeout(200); continue; }
      await a[Math.floor(Math.random() * a.length)].tap();
    }
    await p.waitForTimeout(350);
    if (await p.$('.answer.is-right')) right++;
    else if (await p.$('.answer.is-wrong')) {
      if (!wrong++) ok('a wrong answer leaves the page as it is', !await full());
      await p.waitForTimeout(1500);
    }
  }
  ok('a right answer was given', right); ok('a right answer brings full screen back', await full()); await shot('3-right');
  const notes = await p.evaluate(() => window.notes);
  await p.waitForFunction(() => document.getElementById('app').getAttribute('data-phase') !== 'feedback', null, { timeout: 15000 });
  await p.waitForTimeout(300); await shot('4-next');
  const covered = await p.evaluate(() => window.covered);
  ok('no task under the note on the path', covered === 0);
  ok('one note for each entry', notes === 2);
  console.log(JSON.stringify({ lang, age, firstWait, wrong, covered, errs, bad }));
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
})();
