// The progress in the other language of the game (2.69): the switch «Русский | עברית» on the first two tabs of the parents' page.
// node tests/seelang.js dist/index.html ru|he [shots/seelang]
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2), bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); }, he = lang === 'he', other = he ? 'ru' : 'he';
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.context().route(/supabase\.co/, r => r.abort());
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test')); });
  await p.goto('file://' + require('path').resolve(file)); await p.waitForSelector('#acc-new');
  const part = {
    ru: { stats: { М: { w: 2, r: 0 }, '8+5': { w: 3, r: 0 } }, mix: { М: { Л: 2 } }, tally: { М: [5, 2], А: [9, 0], МА: [3, 1], '3+4': [6, 1], '8+5': [1, 4] },
      prog: { М: { p: 60 }, А: { p: 100 }, МА: { p: 40 }, '+1': { p: 75 } }, level: 2, passed: { 1: 3, 2: 1 }, small: {} },
    he: { stats: { ל: { w: 2, r: 0 } }, mix: { ל: { ר: 2 } }, tally: { ל: [7, 2], מ: [9, 1], אַ: [4, 1], '@לA': [3, 1], '9−2': [3, 0] },
      prog: { ל: { p: 50 }, מ: { p: 100 }, אַ: { p: 45 }, '−1': { p: 30 } }, level: 3, passed: { 1: 4, 2: 3 }, small: {} }
  };
  const seed = () => p.evaluate(([lang, other, part]) => {
    const now = new Date(), day = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2), born = a => (now.getFullYear() - a) + '-01';
    const kid = () => Object.assign({ lang, stars: 9, rankSeen: 1, bank: { [other]: part[other] }, days: { [day]: { n: 3, r: 16, w: 7, ms: 540000 } }, mastered: { А: Date.now() - 1e7, מ: Date.now() - 1e7 },
      write: { М: [2, 2], ל: [1, 3], 4: [1, 1] } }, part[lang]);
    ZLS.setItem('zl-lang', lang);
    ZLS.setItem('zl-players', JSON.stringify({ current: 'a', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }],
      players: [{ id: 'a', name: 'Anna', parent: 'f', born: born(7) }, { id: 'b', name: 'Ben', parent: 'f', born: born(7) }, { id: 'c', name: 'Gil', parent: 'f', born: born(4) }],
      data: { a: kid(), b: kid(), c: { lang, stars: 1, tally: { 'look:shadow': [4, 1] }, prog: { 'look:shadow': { p: 50 } } } } }));
  }, [lang, other, part]);
  /* Chromium can lose a fresh write when a file page reloads at once */
  for (let i = 0; i < 6; i++) { await seed(); await p.waitForTimeout(1000); await p.reload(); await p.waitForSelector('#panel .intro, #panel .map-page'); await p.waitForTimeout(400); if (await p.evaluate(() => /Anna/.test(ZLS.getItem('zl-players')))) break; }
  const text = s => p.$eval(s, e => e.textContent), saved = () => p.evaluate(() => JSON.parse(ZLS.getItem('zl-players')));
  const open = async () => { await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible', timeout: 9000 }); await p.mouse.up(); await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter'); await p.waitForSelector('.ptab'); };
  const has = async (l, m) => { /* what the two tabs show is the progress in l */
    const main = await text('#ppanel-main'), prog = await text('#ppanel-progress'), w = l === 'he';
    ok(!/undefined|NaN|\[object/.test(main + prog), 'broken text: ' + m);
    ok(new RegExp((he ? 'רמה ' : 'Уровень ') + (w ? 3 : 2)).test(main), 'level: ' + m);
    ok((w ? /ל/ : /М/).test(await text('#ppanel-main .hardlist')) && !(w ? /М/ : /8/).test(w ? await text('#ppanel-main .hardlist') : ''), 'hard now: ' + m);
    const good = await text('#ppanel-main .hardlist.is-good'); ok(w ? /מ$/.test(good) : /А$/.test(good), 'learned this week: ' + m + ' ' + good);
    ok((await p.$$eval('[data-fold="letters"] .abc-cell b', x => x.map(e => e.textContent).join(''))).includes(w ? 'א' : 'А'), 'letters: ' + m);
    ok(!!await p.$('[data-fold="' + (w ? 'nikud' : 'syl') + '"]') && !await p.$('[data-fold="' + (w ? 'syl' : 'nikud') + '"]'), 'syllables or vowels: ' + m);
    const chips = await text('.wchips'); ok(chips.includes(w ? 'ל' : 'М') && !chips.includes(w ? 'М' : 'ל') && chips.includes('4'), 'writing: ' + m);
    /* the page speaks its own language: the other alphabet only in single letters and syllables */
    const words = (main + prog).replace(/Русский|עברית|Папа/g, '').match(he ? /[А-Яа-яЁё]{3,}/g : /[\u05D0-\u05EA][\u0591-\u05EA]{5,}/g);
    ok(!words, 'words of the other language: ' + m + ' ' + (words || []).slice(0, 5));
  };
  const before = JSON.stringify((await saved()).data);
  try {
    await open(); ok(await p.getAttribute('[data-see="' + lang + '"]', 'aria-pressed') === 'true', 'opens on the language of the game'); await has(lang, 'own');
    for (const [w, h] of [[1280, 800], [800, 1280], [390, 800]]) {
      await p.setViewportSize({ width: w, height: h });
      for (const t of ['main', 'progress', 'settings', 'family', 'about']) {
        await p.click('#ptab-' + t); ok(await p.isVisible('#p-lang') === (t === 'main' || t === 'progress'), 'the switch on ' + t + ' at ' + w);
        ok(await p.$eval('#parents', e => e.scrollWidth <= e.clientWidth), 'sideways scroll: ' + t + ' at ' + w);
      }
      await p.click('#ptab-progress'); await p.click('[data-see="' + other + '"]'); ok(await p.isVisible('#ppanel-progress'), 'stays on the tab');
      if (w === 1280) for (const f of ['letters', he ? 'syl' : 'nikud']) await p.click('[data-fold="' + f + '"] > summary');
      ok(await p.$eval('#parents', e => e.scrollWidth <= e.clientWidth), 'sideways scroll with the other language at ' + w);
      if (out) { await p.screenshot({ path: out + '-' + lang + '-' + w + '-progress.png' }); await p.click('#ptab-main'); await p.evaluate(() => { document.getElementById('parents').scrollTop = 0; }); await p.screenshot({ path: out + '-' + lang + '-' + w + '-main.png' }); }
      await has(other, 'other at ' + w); await p.click('#ptab-main'); await p.click('[data-see="' + lang + '"]'); await has(lang, 'back at ' + w);
    }
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.click('[data-see="' + other + '"]'); await p.click('.kid-tab[data-kid="b"]'); await has(other, 'the other child');
    await p.click('.kid-tab[data-kid="c"]'); ok(!/undefined|NaN/.test(await text('#ppanel-progress')), 'a child who played in one language');
    await p.click('.kid-tab[data-kid="a"]');
    ok(await p.evaluate(() => LANG) === lang && await p.evaluate(() => document.documentElement.lang) === lang, 'the game stays in its language');
    const now = (await saved()).data; for (const k of ['a', 'b']) for (const f of ['tally', 'prog', 'stats', 'level', 'passed']) {
      const was = JSON.parse(before)[k]; ok(JSON.stringify(now[k][f]) === JSON.stringify(was[f]) && JSON.stringify(now[k].bank[other][f]) === JSON.stringify(was.bank[other][f]), 'looking changes nothing: ' + k + ' ' + f); }
    /* a reset clears the language on view and names it */
    await p.click('#ptab-settings'); ok(new RegExp(other === 'he' ? 'иврит' : 'רוסית').test(await text('[data-fold="reset"] > summary')), 'the reset names the language');
    await p.click('[data-fold="reset"] > summary'); const m = /(\d+) \+ (\d+)/.exec(await text('#reset-task'));
    await p.fill('#reset-answer', String(+m[1] + +m[2])); await p.press('#reset-answer', 'Enter'); await p.waitForTimeout(300);
    const d = (await saved()).data; ok(!Object.keys(d.a.bank[other].tally).length && Object.keys(d.a.tally).length === Object.keys(part[lang].tally).length && Object.keys(d.b.bank[other].tally).length, 'reset of one language of one child');
    /* opened again: the language of the game */
    await p.click('#ptab-main'); await p.click('.kid-tab[data-kid="b"]'); await p.click('[data-see="' + other + '"]'); await p.click('#btn-parents-close'); await open();
    await p.click('.kid-tab[data-kid="b"]'); await has(lang, 'opened again');
  } catch (e) { bad.push(String(e).slice(0, 300) + ' ' + (/seelang.js:\d+/.exec(String(e.stack)) || '')); }
  console.log(lang, bad.length || errs.length ? 'FAIL' : 'ok', JSON.stringify({ bad, errs }));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
