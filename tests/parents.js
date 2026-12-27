// The parents' page in five tabs (2.46): the tabs, the child on top, the parts that open, every switch and form.
// node tests/parents.js dist/index.html ru|he [shots/parents]
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2), bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test')); });
  await p.goto('file://' + require('path').resolve(file)); await p.waitForSelector('#acc-new');
  await p.evaluate(lang => {
    const now = new Date(), day = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
    const l = lang === 'he' ? 'מ' : 'М', born = a => (now.getFullYear() - a) + '-01';
    ZLS.setItem('zl-lang', lang);
    ZLS.setItem('zl-players', JSON.stringify({ current: 'a', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }],
      players: [{ id: 'a', name: 'Anna', parent: 'f', born: born(6) }, { id: 'b', name: 'Ben', parent: 'f', born: born(3) }],
      data: {
        a: { lang, stars: 5, level: 2, passed: { 1: 3, 2: 1 }, tally: { [l]: [5, 2], '3+4': [6, 1], '8+5': [1, 4], 'look:clock': [4, 1] },
          prog: { [l]: { p: 60 }, '+1': { p: 75 }, 'look:clock': { p: 50 } }, stats: { '8+5': { w: 4, r: 0 }, [l]: { w: 2, r: 0 } },
          mix: { '8+5': { 12: 3 } }, mastered: { '+1': Date.now() - 1e8 }, days: { [day]: { n: 3, r: 16, w: 7, ms: 540000 } }, rankSeen: 1 },
        b: { lang, stars: 1, tally: { 'look:shadow': [4, 1] }, prog: { 'look:shadow': { p: 50 } }, stats: { 'look:shadow': { w: 1, r: 0 } }, days: {}, rankSeen: 1 }
      } }));
  }, lang);
  await p.waitForTimeout(800); /* Chromium loses a fresh write when a file page reloads at once */
  await p.reload(); await p.waitForSelector('#btn-parents', { state: 'visible' }); await p.waitForTimeout(500);
  const open = async () => { await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible', timeout: 9000 }); await p.mouse.up(); };
  const text = s => p.$eval(s, e => e.textContent), saved = () => p.evaluate(() => JSON.parse(ZLS.getItem('zl-players')));
  const shown = () => p.$$eval('.ppanel', l => l.filter(x => !x.hidden).map(x => x.id.slice(7)).join());
  await open(); ok(!await p.$('.ptab'), 'tabs before the code');
  await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter');

  ok(await shown() === 'main', 'opens on the first tab');
  ok(!/undefined|NaN|\[object/.test(await text('#parents-body')), 'broken text');
  ok(await p.$$eval('#parents-body [id]', l => new Set(l.map(x => x.id)).size === l.length), 'the same id twice');
  if (lang === 'he') ok(!/[А-Яа-яЁё]/.test((await text('#parents-body')).replace('Папа', '')), 'Russian in the Hebrew page');
  ok((await p.$$('#ppanel-main .hardlist:not(.is-good) li')).length === 2, 'hard list');
  ok(/12/.test(await text('#ppanel-main .hardlist')), 'what it is mixed up with');
  ok(/16 \/ 23/.test(await text('#ppanel-main table.week')), 'the week table');
  for (const [w, h] of [[1280, 800], [800, 1280], [390, 800]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const t of ['main', 'progress', 'settings', 'family', 'about']) {
      await p.click('#ptab-' + t);
      ok(await shown() === t, t + ' at ' + w);
      ok(await p.isVisible('.kid-tabs') === (t !== 'family' && t !== 'about'), 'children on top of ' + t);
      ok(await p.$eval('#parents', e => e.scrollWidth <= e.clientWidth), 'sideways scroll: ' + t + ' at ' + w);
      ok(await p.$$eval('.ptab', l => l.every(x => x.scrollWidth <= x.clientWidth + 1)), 'a tab name is cut at ' + w);
      if (out) await p.screenshot({ path: out + '-' + lang + '-' + w + '-' + t + '.png' });
    }
  }
  await p.setViewportSize({ width: 800, height: 1280 });
  /* arrow keys walk the tabs in the direction of reading */
  await p.click('#ptab-main'); await p.keyboard.press(lang === 'he' ? 'ArrowLeft' : 'ArrowRight');
  ok(await shown() === 'progress', 'arrow key');
  /* a subject opens, and stays open when the child changes; the little one has other subjects */
  await p.click('[data-fold="life"] > summary'); ok(await p.isVisible('[data-fold="life"] .meter'), 'a subject opens');
  await p.click('.kid-tab[data-kid="b"]');
  ok(await shown() === 'progress' && await p.$('[data-fold="look"]') && !await p.$('[data-fold="life"]'), 'subjects of the little one');
  await p.click('.kid-tab[data-kid="a"]'); ok(await p.isVisible('[data-fold="life"] .meter'), 'stays open');
  /* settings */
  await p.click('#ptab-settings');
  for (const [id, key, want] of [['stats-on', 'zl-stats', '1'], ['dodge-on', 'zl-dodge', '1'], ['myvoice-on', 'zl-myvoice', 'off']]) {
    await p.click('#' + id);
    ok(await p.evaluate(k => ZLS.getItem(k) || localStorage.getItem(k), key) === want, id);
  }
  await p.click('#paint-on'); await p.click('#paint-on');
  await p.click('[data-stage-set="5"]'); ok((await saved()).players[0].stage === 5 && await shown() === 'settings', 'stage by hand');
  await p.click('[data-stage-set="auto"]');
  await p.click('[data-age-set="7"]'); ok(await p.getAttribute('[data-age-set="7"]', 'aria-pressed') === 'true', 'age');
  /* family */
  await p.click('#ptab-main'); await p.click('#ppanel-main [data-go="family"]'); ok(await shown() === 'family', 'to the account');
  await p.context().route(/supabase\.co/, r => r.abort()); /* no real account from a test */
  await p.fill('#acc-mail', 'parent@example.com'); await p.fill('#acc-pass', 'secret77'); await p.click('#acc-new');
  await p.waitForSelector('#join-form');
  const f = (await saved()).parents;
  ok(f.length === 1 && f[0].id === 'f' && f[0].email === 'parent@example.com' && !f[0].pin && !/secret77/.test(JSON.stringify(f)), 'the old profile became an account');
  if (out) await p.screenshot({ path: out + '-' + lang + '-800-account.png' });
  await p.click('#ptab-main'); ok(!await p.$('#ppanel-main [data-go="family"]'), 'the reminder is gone'); await p.click('#ptab-family');
  ok(await p.isVisible('#btn-export') && await p.isVisible('#cloud-out'), 'backup and the way out');
  const dl = p.waitForEvent('download'); await p.click('#btn-export');
  const file2 = await dl; ok(/^tropinka-.*json$/.test(file2.suggestedFilename()), 'backup file');
  ok(!/"h"/.test(require('fs').readFileSync(await file2.path(), 'utf8')), 'no password in the backup file');
  await p.click('.kidlist [data-kid="b"]'); ok(await shown() === 'main' && /Ben/.test(await text('.kid-line')), 'a child from the list opens the first tab');
  /* how the game teaches: from the first tab and from the last */
  await p.click('#btn-method-p'); ok(await p.isVisible('#method'), 'method'); await p.keyboard.press('Escape');
  await p.click('#ptab-about'); await p.click('#btn-method-a'); ok(await p.isVisible('#method'), 'method from about'); await p.keyboard.press('Escape');
  ok(await p.isVisible('#contact-form'), 'letter to the authors');
  /* reset: only with the right sum, only the child on view */
  await p.click('#ptab-settings'); await p.click('.kid-tab[data-kid="a"]'); await p.click('[data-fold="reset"] > summary');
  await p.fill('#reset-answer', '1'); await p.press('#reset-answer', 'Enter');
  ok(Object.keys((await saved()).data.a.tally).length > 0, 'a wrong sum must not reset');
  await p.waitForTimeout(150); /* onSend() skips a second Enter that comes at once; no person types three digits that fast */
  const m = /(\d+) \+ (\d+)/.exec(await text('#reset-task'));
  await p.fill('#reset-answer', String(+m[1] + +m[2])); await p.press('#reset-answer', 'Enter');
  const d = (await saved()).data;
  ok(!Object.keys(d.a.tally).length && Object.keys(d.b.tally).length, 'reset');
  ok(await p.isVisible('#reset-msg'), 'reset says so');
  /* closed and opened again: the first tab */
  await p.click('#btn-parents-close'); ok(!await p.isVisible('#parents'), 'closes');
  await open(); ok(!await p.$('.ptab'), 'the password every time');
  await p.fill('#acc-pass', 'secret77'); await p.click('#acc-in'); await p.waitForSelector('.ptab'); ok(await shown() === 'main', 'again on the first tab');
  /* a second parent has no children yet */
  await p.click('#ptab-family'); await p.click('#cloud-out'); ok(!await p.$('.ptab'), 'out');
  if (out) await p.screenshot({ path: out + '-' + lang + '-800-lock.png' });
  await p.click('#acc-other'); await p.fill('#acc-mail', 'mama@example.com'); await p.fill('#acc-pass', 'secret88'); await p.click('#acc-new'); await p.waitForSelector('.ptab');
  await p.click('#ptab-main'); await p.click('[data-go="family"]'); ok(await shown() === 'family', 'to the family tab');
  for (const t of ['progress', 'settings', 'about']) await p.click('#ptab-' + t);
  console.log(lang, bad.length || errs.length ? 'FAIL' : 'ok', JSON.stringify({ bad, errs }));
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
