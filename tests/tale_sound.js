// The sound button inside a tale and the lullaby (3.19): it silences the song and the narrator at once, the tale goes on, and the sound comes back;
// a tale opened without sound has the same button. The recordings really play here, starts of clips are counted.
// node tests/tale_sound.js dist/index.html ru|he [width] [height] [shots prefix]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, width, height, out] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = "  try { window.ZL_tale = ";
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), bad = [], errs = [];
  const ok = (c, m) => { if (!c) bad.push(m); };
  const page = async () => {
    const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) } });
    p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
    await p.addInitScript(l => {
      window.__n = 0; try { localStorage.setItem('zl-lang', l); } catch (e) {}
      const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__n++; return s.apply(this, a); };
    }, lang);
    await p.goto('file://' + tmp); await p.waitForTimeout(1500);
    if (lang === 'he' && await p.evaluate(() => window.__t('LANG')) !== 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1000); }
    await p.waitForFunction(() => window.__t('MyVoice.count(LANG)') > 0, null, { timeout: 40000 });
    p.t = c => p.evaluate(c => window.__t(c), c); p.n = () => p.evaluate(() => window.__n);
    p.loud = v => p.waitForFunction(v => { const x = window.__t('Song.loud()'); return x >= 0 && Math.abs(x - v) < 0.03; }, v, { timeout: 6000 }).then(() => true, () => false);
    p.shot = n => out ? p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }) : null;
    p.step = () => p.evaluate(() => { const w = document.querySelector('.tl-win'); return w.getAttribute('data-page') + ':' + w.getAttribute('data-step'); });
    return p;
  };
  const off = p => p.evaluate(() => document.querySelector('.tl-sound').classList.contains('is-silent') + ' ' + document.querySelector('.tl-sound').getAttribute('aria-pressed') + ' ' + document.querySelector('.tl-sound').getAttribute('aria-label'));
  /* it is seen in both states, and the drawing of the loudspeaker changes */
  const seen = async p => { const r = await p.evaluate(() => { const b = document.querySelector('.tl-sound'), d = s => getComputedStyle(b.querySelector(s)).display !== 'none', q = b.getBoundingClientRect(), l = document.querySelector('.tl-listen').getBoundingClientRect(); return [+getComputedStyle(b).opacity === 1, d('.tl-loud'), d('.tl-mute'), document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2).closest('button') === b, q.right <= l.left]; }); return r.join(); };
  const words = lang === 'he' ? ['הַקּוֹל פּוֹעֵל', 'הַקּוֹל כָּבוּי'] : ['Звук включён', 'Звук выключен'];
  await Promise.all([
    (async () => { /* sung */
      const p = await page(); await p.t('void ZL_tale("3")'); await p.waitForSelector('.tl-pick'); await p.waitForTimeout(400); await p.shot('pick'); ok(await seen(p) === 'true,true,false,true,true', 'the look when on ' + await seen(p)); await p.click('[data-way="sing"]');
      ok(await p.loud(1), 'the song does not sound'); const t = await p.t('Song.time()'); await p.click('.tl-sound'); ok(await p.loud(0), 'the song goes on sounding'); await p.waitForTimeout(500); await p.shot('off'); ok(await seen(p) === 'true,false,true,true,true', 'the look when off ' + await seen(p));
      ok(await off(p) === 'true false ' + words[1], 'the button when off: ' + await off(p)); ok(await p.t('muted') === true && await p.t("ZLS.getItem('zl-muted')") === '1', 'the game does not know that the sound is off');
      ok(await p.t('Song.time()') > t + 0.3, 'the song stands still without sound'); await p.click('.tl-next'); await p.waitForTimeout(700); ok(await p.loud(0), 'the next page sounds'); ok((await p.step()).startsWith('2:'), 'the next page ' + await p.step());
      await p.click('.tl-sound'); ok(await p.loud(1), 'the sound of the song does not come back'); ok(await off(p) === 'false true ' + words[0], 'the button when on: ' + await off(p)); ok((await p.step()).startsWith('2:'), 'the page after the sound is on');
      await p.click('.tl-close'); await p.waitForTimeout(700); ok(await p.t('Song.loud()') === -1, 'the song after closing'); await p.close();
    })(),
    (async () => { /* read by the narrator */
      const p = await page(); await p.t('void ZL_tale("1")'); await p.waitForSelector('.tl-pick'); await p.waitForTimeout(400); await p.click('[data-way="read"]');
      let n = await p.n(); await p.waitForFunction(n => window.__n > n, n, { timeout: 9000 }); await p.waitForTimeout(500); await p.click('.tl-sound'); n = await p.n(); const s = await p.step();
      await p.waitForFunction(s => { const w = document.querySelector('.tl-win'); return w.getAttribute('data-page') + ':' + w.getAttribute('data-step') !== s; }, s, { timeout: 15000 }).catch(() => bad.push('the tale stands still without sound'));
      await p.waitForTimeout(1500); ok(await p.n() === n, 'the narrator goes on without sound'); await p.shot('read-off');
      await p.click('.tl-listen'); await p.waitForTimeout(1500); ok(await p.n() === n, '«once more» sounds with the sound off');
      await p.click('.tl-sound'); await p.waitForFunction(n => window.__n > n, n, { timeout: 5000 }).catch(() => bad.push('the narrator does not come back')); await p.close();
    })(),
    (async () => { /* opened with the sound off */
      const p = await page(); await p.click('#btn-sound'); ok(await p.t('muted') === true, 'the button of the game'); const n = await p.n(); await p.t('void ZL_tale("2")'); await p.waitForSelector('.tl-pick'); await p.waitForTimeout(1200);
      ok(await p.n() === n, 'the question sounds with the sound off'); ok((await off(p)).startsWith('true'), 'the button of a tale opened without sound'); await p.click('[data-way="sing"]');
      ok(await p.loud(0), 'the song sounds though the sound is off'); await p.click('.tl-sound'); ok(await p.loud(1), 'the sound does not come on'); await p.click('.tl-close');
      ok(await p.evaluate(() => document.getElementById('btn-sound').getAttribute('aria-pressed')) === 'true', 'the button of the game after the tale'); await p.close();
    })(),
    (async () => { /* the lullaby */
      const p = await page(); await p.t('void runLullaby()'); await p.waitForSelector('.tl-win.is-lull'); ok(await p.loud(1), 'the lullaby does not sound'); await p.click('.tl-sound'); ok(await p.loud(0), 'the lullaby goes on sounding'); await p.waitForTimeout(400); await p.shot('lull');
      await p.click('.tl-next'); await p.waitForTimeout(500); ok(await p.loud(0), 'the next verse sounds'); await p.click('.tl-sound'); ok(await p.loud(1), 'the lullaby does not come back'); await p.close();
    })(),
  ]);
  console.log(JSON.stringify({ lang, size: [width, height], errs, bad })); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.log(String(e).slice(0, 900)); process.exit(1); });
