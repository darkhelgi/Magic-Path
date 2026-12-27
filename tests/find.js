// A find on the path (2.61): at 3 and 4 the child gets pictures and the narrator names the find, no reading;
// from 5 up the words stay. Wrong pictures never take the find away from the little ones.
// node tests/find.js dist/index.html ru|he 3|4|5 shots/find
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2), little = +age < 5;
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.__said = []; const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); }; });
  await p.goto('file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
  /* the synthesizer says everything, so that the phrases can be read here */
  await p.evaluate(() => localStorage.setItem('zl-myvoice', 'off'));
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  const words = { torch: ['факел', 'לַפִּיד'], hat: null, outfit: null };
  for (const id of Object.keys(words)) {
    await p.evaluate(id => { window.__said = []; window.__done = 0; window.__tropinkaFind(id).then(() => { window.__done = 1; }); }, id);
    await p.waitForTimeout(3500);
    if (out) await p.screenshot({ path: `${out}-${lang}-${age}-${id}.png` });
    const st = await p.evaluate(() => [...document.querySelectorAll('.fword')].map(e => {
      const c = e.querySelector('canvas'), r = e.getBoundingClientRect();
      let ink = 0; if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) ink++; }
      return { text: e.textContent.trim(), label: e.getAttribute('aria-label'), ink, w: r.width, h: r.height, off: r.bottom > innerHeight || r.top < 0 };
    }));
    assert.strictEqual(st.length, 3); assert(st.every(q => !q.off), 'a choice is off the screen');
    if (!little) assert(st.every(q => q.text && !q.ink), 'from 5 up there are words');
    else {
      assert(st.every(q => !q.text && q.label && q.ink > 1500 && q.w > 100 && q.h > 100), 'pictures: ' + JSON.stringify(st));
      const word = await p.evaluate(() => document.querySelector('.fq span').textContent), said = await p.evaluate(() => window.__said);
      if (words[id]) assert.strictEqual(word, words[id][lang === 'he' ? 1 : 0]);
      assert(said.some(s => s.replace(/[.\s]/g, '') === word.replace(/\s/g, '')), 'the find is named: ' + said.join('|'));
      const wrong = st.findIndex(q => q.label !== word), all = await p.$$('.fword');
      await p.evaluate(() => { window.__said = []; });
      for (let i = 0; i < 3; i++) if (st[i].label !== word) { await all[i].click(); await p.waitForTimeout(1500); }
      assert((await p.evaluate(() => window.__said)).some(s => s.indexOf(st[wrong].label) === 0), 'a wrong picture is named');
      assert(await p.$('.findbox'), 'two misses must not take the find away');
      if (out) await p.screenshot({ path: `${out}-${lang}-${age}-${id}-miss.png` });
      await all[st.findIndex(q => q.label === word)].click();
    }
    if (!little) for (const e of await p.$$('.fword')) { if (!await p.$('.findbox')) break; await e.click({ timeout: 1500 }).catch(() => {}); }
    await p.waitForFunction(() => window.__done, null, { timeout: 15000 });
    if (little && id === 'torch') assert(await p.evaluate(id => JSON.stringify(Object.keys(localStorage).map(k => localStorage.getItem(k))).indexOf(id) >= 0, id), id + ' is given and saved');
  }
  assert.deepStrictEqual(errs, []);
  console.log('ok', lang, age);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
