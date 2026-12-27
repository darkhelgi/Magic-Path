// "How the game teaches" (2.41): opens from the parents' page only (2.44), in both languages; every number leads to a source.
// node tests/method.js dist/index.html ru|he [shots/method]
const { chromium } = require('playwright');
const path = require('path');
const M = require('../src/js/078_method.js');
(async () => {
  const [file, lang, out] = process.argv.slice(2), bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  /* the two texts have the same shape and cite the same sources, except the Russian programmes */
  const ids = M.SRC.map(s => s[0]), used = {};
  for (const l of ['ru', 'he']) {
    used[l] = new Set([...JSON.stringify(M.TEXT[l]).matchAll(/\[([A-Za-z0-9]+)\]/g)].map(m => m[1]));
    for (const u of used[l]) ok(ids.includes(u), l + ' cites unknown ' + u);
  }
  ids.forEach(i => { ok(used.ru.has(i), 'ru never cites ' + i); ok(used.he.has(i) || i.startsWith('ru'), 'he never cites ' + i); });
  for (const k of Object.keys(M.TEXT.ru)) if (Array.isArray(M.TEXT.ru[k])) ok(M.TEXT.ru[k].length === M.TEXT.he[k].length, 'length of ' + k);

  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {}
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test')); }, lang);
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(1500);
  if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1000); }
  const shot = async n => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(300);
  await p.click('[data-age="6"]'); await p.waitForTimeout(800);
  await shot('start');
  ok(!await p.evaluate(() => /Как игра учит|אֵיךְ הַמִּשְׂחָק מְלַמֵּד/.test(document.getElementById('panel').textContent)), 'no button on the start screen');
  /* the parents' page: hold the button for five seconds, then the family code */
  await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForTimeout(5300); await p.mouse.up();
  ok(await p.isVisible('#parents'), 'parents open');
  if (await p.$('#make-name')) { await p.fill('#make-name', 'Mama'); await p.fill('#make-pin', '1234'); await p.press('#make-pin', 'Enter'); }
  else if (await p.$('#lock-pin')) { await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter'); }
  else if (await p.$('#acc-pass')) { await p.fill('#acc-pass', 'secret77'); await p.click('#acc-in'); await p.waitForSelector('.ptab'); }
  await p.waitForTimeout(500);
  for (const [w, h] of [[1280, 800], [800, 1280], [390, 800]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200);
    await p.click('#btn-method-p');
    ok(await p.isVisible('#method'), 'opens at ' + w);
    ok(await p.$eval('#method', m => m.scrollWidth <= m.clientWidth), 'no sideways scroll at ' + w);
    await shot('page-' + w);
    if (w === 1280) {
      ok(await p.$eval('#method', m => m.dir) === (lang === 'he' ? 'rtl' : 'ltr'), 'direction');
      ok(await p.$$eval('#method .m-src li', l => l.length) === ids.length, 'sources');
      ok(!/undefined|NaN|\[[a-zA-Z]+\]/.test(await p.textContent('#method')), 'raw marks in the text');
      for (let i = 1; i < 6 && out; i++) { await p.$eval('#method', (m, i) => { m.scrollTop = i * 700; }, i); await shot('page-' + w + '-' + i); }
      await p.click('#method .cite >> nth=0');
      ok(await p.evaluate(() => document.activeElement.id.indexOf('m-src-') === 0), 'number leads to its source');
      await p.click('#btn-method-lang');
      ok(await p.$eval('#method', m => m.lang) !== lang && await p.evaluate(() => LANG) === lang, 'page language changes, game language stays');
      await p.click('#btn-method-lang');
    }
    if (w === 1280) await p.keyboard.press('Escape'); else await p.click('#btn-method-close');
    ok(!await p.isVisible('#method') && await p.isVisible('#parents'), 'closes only the top page at ' + w);
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  console.log(lang, bad.length || errs.length ? 'FAIL' : 'ok', JSON.stringify({ bad, errs }));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
