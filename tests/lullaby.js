// The lullaby in the album of tales (2.74): open from the start; the song sounds, pictures and lines follow its clock, any verse can be skipped.
// [LANG_=he] node tests/lullaby.js dist/index.html [shots/lull] [width] [height]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, out, width, height] = process.argv.slice(2), he = process.env.LANG_ === 'he';
  /* seconds of the song: before the last firefly, the first star, the last star, the end; the second line of the first verse */
  const [FLIES, STAR, STARS, END, SECOND] = he ? [158, 165.5, 172.8, 232.5, 'מִי עוֹד לֹא הָלַךְ לִישֹׁן?'] : [146.5, 155, 161, 214, 'Тихо в сказочном лесу.'];
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: he ? 'he-IL' : 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); localStorage.setItem('zl-myvoice', 'off'); } catch (e) {} }, he ? 'he' : 'ru');
  await p.goto('file://' + tmp); await p.waitForTimeout(1500);
  const T = c => p.evaluate(c => window.__t(c), c), shot = async n => { if (out) await p.screenshot({ path: out + '-' + n + '.png' }); };
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="3"]'); await p.waitForTimeout(700); await shot('levels');
  await p.click('#btn-tales'); await p.waitForTimeout(500); await shot('album');
  ok(await p.evaluate(() => [...document.querySelectorAll('[data-tale]')].map(x => x.getAttribute('data-tale')).join()) === 'sleep', 'a new child should have only the lullaby');
  const win = k => p.evaluate(k => document.querySelector('.tl-win').getAttribute(k), k);
  await p.click('[data-tale="sleep"]'); await p.waitForFunction(() => window.__t('Song.time() > 1'), null, { timeout: 20000 });
  ok(await win('data-verse') === 'title' && await win('data-scene') === 'in', 'the beginning'); await shot('title');
  const order = ['in', '1', '2', '3', 'R', '4', '5', '6', 'R', '7', '8', '9', '0', 'end', 'R', 'R'], seen = [];
  for (let i = 0; i < order.length; i++) {
    await p.click('.tl-next'); await p.waitForFunction(i => document.querySelector('.tl-win').getAttribute('data-verse') === String(i), i, { timeout: 5000 });
    ok(await win('data-scene') === order[i], 'picture of verse ' + i + ': ' + await win('data-scene'));
    await p.waitForFunction(() => window.__t('Song.time() > 0') && document.querySelector('.tl-text .is-on'), null, { timeout: 5000 });
    ok(await p.evaluate(() => { const f = document.querySelector('.tl-foot').getBoundingClientRect(), t = document.querySelector('.tl-text').getBoundingClientRect(), n = document.querySelector('.ll-near').getBoundingClientRect(); return t.top >= f.top - 1 && t.bottom <= f.bottom + 1 && n.width > 200; }), 'the words do not fit, verse ' + i);
    if (['1', '7', '0', 'end'].includes(order[i])) { await p.waitForTimeout(1100); await shot(order[i]); }
    seen.push(await p.evaluate(() => document.querySelector('.tl-text .is-on').textContent));
  }
  /* the fireflies and the stars come out in their time */
  const at = async s => { await T(`(function () { var f = Song.play; Song.play = function (d) { Song.play = f; return f(d, ${s}); }; })()`); await p.click('.tl-listen'); };
  const lit = q => p.evaluate(q => document.querySelectorAll(q).length, q);
  await at(FLIES); await p.waitForFunction(() => document.querySelectorAll('.ll-fly.is-on').length === 8, null, { timeout: 9000 }); await p.waitForTimeout(2000); await shot('8');
  await at(STAR); await p.waitForFunction(() => document.querySelectorAll('.ll-star.is-on').length === 1, null, { timeout: 5000 }); ok(await lit('.ll-star') === 9, 'nine stars');
  await at(STARS); await p.waitForFunction(() => document.querySelectorAll('.ll-star.is-on').length === 9, null, { timeout: 5000 }); await p.waitForTimeout(800); await shot('9');
  /* at the end it closes by itself, back into the album; closed by hand, the song stops */
  await at(END); await p.waitForFunction(() => !document.querySelector('.tl-box'), null, { timeout: 12000 }); ok(await p.$('.tgrid') && await T('Song.time()') < 0, 'the end');
  await p.waitForTimeout(300); await p.click('[data-tale="sleep"]'); await p.waitForFunction(() => window.__t('Song.time() > 0.5'), null, { timeout: 20000 });
  await p.click('.tl-close'); await p.waitForTimeout(300); ok(!await p.$('.tl-box') && await T('Song.time()') < 0, 'the song goes on after closing');
  /* with the sound off the pictures go on with the song, which is not heard (3.19); if the song cannot sound at all, by a clock */
  await T('muted = true'); await p.click('[data-tale="sleep"]'); await p.waitForTimeout(400); await p.click('.tl-next'); await p.waitForFunction(q => { const e = document.querySelector('.tl-text .is-on'); return e && e.textContent === q; }, SECOND, { timeout: 8000 }).catch(() => {});
  ok(await T('Song.loud()') === 0 && await p.evaluate(() => document.querySelector('.tl-text .is-on').textContent) === SECOND, 'without the sound'); await p.click('.tl-close');
  await T('muted = false, window.__play = Song.play, Song.play = function () { return Promise.resolve(false); }, 0'); await p.waitForTimeout(300); await p.click('[data-tale="sleep"]'); await p.waitForTimeout(400); await p.click('.tl-next'); await p.waitForFunction(q => { const e = document.querySelector('.tl-text .is-on'); return e && e.textContent === q; }, SECOND, { timeout: 8000 }).catch(() => {});
  ok(await T('Song.time()') < 0 && await p.evaluate(() => document.querySelector('.tl-text .is-on').textContent) === SECOND, 'a song that cannot sound'); await p.click('.tl-close'); await T('Song.play = window.__play, 0');
  console.log(JSON.stringify({ size: [width, height], errs, bad, lines: seen.length })); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
