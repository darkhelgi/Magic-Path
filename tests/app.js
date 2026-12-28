// The page inside the Android app, without the app: a pretended bridge (window.TropinkaApp) stands in for MainActivity.java.
// Checks the "back" gesture on every kind of window, the voice of the device, saving to a file and the way out.
// python tools/build.py && node tests/app.js dist/index.html ru shots/app      (or he)
// The app itself, on a virtual device: tests/android.js.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [GAME = 'dist/index.html', LANG = 'ru', OUT = 'shots/app'] = process.argv.slice(2);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  try {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => {
      window.TROPINKA_BALLOONS_P = window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = window.TROPINKA_GEO_P = 0;
      const log = window.__app = { spoken: [], hush: 0, files: [], exit: 0, answer: 'ok', ready: false };
      window.TropinkaApp = {
        voices: () => log.ready ? JSON.stringify([{ name: 'ru-x', lang: 'ru-RU', localService: true }, { name: 'he-x', lang: 'he-IL', localService: true }]) : '[]',
        speak: (id, text, lang, voice, rate, pitch) => { log.spoken.push({ id, text, lang, voice, rate, pitch }); setTimeout(() => AppCalls.spoke(id, true), 30); },
        hush: () => { log.hush++; },
        save: (id, name, type, data) => { log.files.push({ name, type, data }); setTimeout(() => AppCalls.saved(id, log.answer), 30); },
        exit: () => { log.exit++; }
      };
      setTimeout(() => { log.ready = true; window.AppCalls && AppCalls.voices(); }, 1200); /* Android starts its synthesizer later than the page */
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    let downloads = 0; p.on('download', () => downloads++);
    await p.goto('file://' + path.resolve(GAME)); await p.waitForTimeout(2000);
    if (LANG === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
    const back = async () => { await p.evaluate(() => AppCalls.back()); await p.waitForTimeout(300); };
    const app = f => p.evaluate(f);
    const parents = async () => {
      await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible' }); await p.mouse.up();
      if (await p.$('#acc-pass')) { await p.fill('#acc-pass', 'secret77'); await p.click('#acc-form .is-main'); }
      await p.waitForSelector('.ptab');
    };

    await require('./parent')(p);
    await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400); await p.click('[data-age="5"]'); await p.waitForSelector('#btn-go');

    await back(); ok(await p.isVisible('.exitbox'), 'back on the title screen asks whether to leave');
    await back(); ok(!await p.$('.exitbox'), 'back once more stays in the game');
    await p.click('#btn-rating'); await p.waitForSelector('#btn-back'); await back(); ok(await p.isVisible('#btn-go') && !await p.$('.exitbox'), 'back leaves the rating');
    await parents(); await back(); ok(!await p.isVisible('#parents') && !await p.$('.exitbox'), 'back closes the parents page');
    await parents(); await p.click('#btn-bug'); await p.waitForSelector('#bugbox', { timeout: 15000 });
    await p.click('.bug-shot a'); await p.waitForTimeout(300); ok(ctx.pages().length === 1, 'the picture does not open instead of the game');
    await back(); ok(!await p.$('#bugbox') && await p.isVisible('#parents'), 'back closes the report, not the page under it');

    await p.click('#ptab-family'); await p.click('#btn-export'); await p.waitForFunction(() => document.getElementById('backup-note').textContent);
    const file = (await app(() => __app.files))[0], data = file && JSON.parse(Buffer.from(file.data, 'base64').toString('utf8'));
    ok(/^tropinka-.*\.json$/.test(file.name) && file.type === 'application/json' && data.app === 'tropinka' && data.players.players.length === 1, 'the progress goes to the app as a file');
    const note = () => p.textContent('#backup-note'), done = await note();
    ok(!/Загрузк|הורדות/.test(done), 'no word about a folder the app does not know: ' + done);
    for (const how of ['declined', 'failed']) {
      await p.evaluate(h => { __app.answer = h; document.getElementById('backup-note').textContent = ''; }, how);
      await p.click('#btn-export'); await p.waitForFunction(() => document.getElementById('backup-note').textContent); ok(await note() !== done, how + ': ' + await note());
    }
    await p.evaluate(() => { __app.answer = 'ok'; });
    ok(downloads === 0, 'no download of the browser');

    /* no server: the picture is saved first, the letter comes after it */
    await p.click('#btn-bug'); await p.waitForSelector('#bugbox', { timeout: 15000 }); await p.fill('#bug-text', 'offline'); await p.click('.bug-send'); await p.waitForSelector('.bug-letter');
    const n = await app(() => __app.files.length); await p.click('.bug-letter'); await p.waitForTimeout(500);
    const shot = await app(() => __app.files[__app.files.length - 1]);
    ok(await app(() => __app.files.length) === n + 1 && shot.type === 'image/jpeg' && Buffer.from(shot.data, 'base64').readUInt16BE(0) === 0xffd8, 'the picture for the letter is saved through the app');
    await back(); await back();

    /* a phrase without a recording is read by the voice of the device */
    const said = await p.evaluate(l => new Promise(r => {
      const u = new SpeechSynthesisUtterance('1'); u.lang = l; u.voice = speechSynthesis.getVoices().filter(v => v.lang === l)[0]; u.rate = 0.9;
      u.onend = () => r(__app.spoken[__app.spoken.length - 1]); u.onerror = () => r(null); speechSynthesis.speak(u);
    }), LANG === 'he' ? 'he-IL' : 'ru-RU');
    ok(said && said.text === '1' && said.voice === (LANG === 'he' ? 'he-x' : 'ru-x') && Math.abs(said.rate - 0.9) < 0.01, 'the synthesizer of the device speaks and reports the end');
    ok(await p.evaluate(() => new Promise(r => { const u = new SpeechSynthesisUtterance('2'); u.onend = () => r('end'); u.onerror = () => r('error'); speechSynthesis.speak(u); speechSynthesis.cancel(); })) === 'error', 'a phrase cut off does not wait for its end');

    await p.click('#btn-go'); await p.waitForTimeout(1500); await back(); ok(await p.isVisible('.exitbox'), 'back on the path asks whether to leave');
    await p.screenshot({ path: OUT + '-exit.png' });
    await p.click('.exitbox .e-yes'); ok(await app(() => __app.exit) === 1, '«Выйти» closes the app');
    ok(await p.evaluate(() => { const ids = Array.from(document.querySelectorAll('[id]')).map(e => e.id); return ids.every((x, i) => ids.indexOf(x) === i) && !Array.from(document.scripts).some(q => q.getClientRects().length); }), 'no id is taken twice and no code is on the screen');
    ok(!errs.length, 'no page errors ' + errs.join(' | '));
  } finally { await b.close(); }
  console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
