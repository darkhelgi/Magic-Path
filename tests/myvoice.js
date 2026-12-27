// My voice (2.39). Part 1, recorder.html with a fake microphone: three takes of one phrase, the first chosen as the best,
// one more phrase, takes kept after a reload, a zip saved with the chosen takes and loaded back.
// Part 2, the game: every phrase of the list filled with a short tone and packed as a voice zip, loaded through
// "Для родителей → Загрузить голос из файла"; then a bot plays a minute and the narrator must not use the synthesizer.
// node tests/myvoice.js dist ru [shots/mv] [said.txt]
//   said.txt: sentences the game said in an earlier bot run (bot.js writes <out>-said.txt); prints those the list does not cover
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [dist, lang, out, saidFile] = process.argv.slice(2);
  const url = f => 'file://' + path.resolve(dist, f);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['microphone'] });
  const errs = [], res = {};
  /* ---------- part 1: the recorder page ---------- */
  const r = await ctx.newPage();
  r.on('pageerror', e => errs.push('rec: ' + String(e).slice(0, 300)));
  await r.goto(url('recorder.html')); await r.waitForTimeout(800);
  if (lang === 'he') { await r.click('#lang-he'); await r.waitForTimeout(400); }
  for (let i = 0; i < 3; i++) { await r.keyboard.press('Space'); await r.waitForTimeout(1100); await r.keyboard.press('Space'); await r.waitForTimeout(2200); }
  res.takes = await r.$$eval('.take', l => l.length);
  await r.click('.take:nth-child(1) .take-pick'); await r.waitForTimeout(300);
  res.pickedFirst = await r.$eval('.take:nth-child(1)', e => e.classList.contains('is-pick'));
  if (out) await r.screenshot({ path: out + '-recorder.png' });
  await r.keyboard.press(lang === 'he' ? 'ArrowLeft' : 'ArrowRight'); await r.waitForTimeout(300);
  await r.keyboard.press('Space'); await r.waitForTimeout(1000); await r.keyboard.press('Space'); await r.waitForTimeout(2200);
  await r.reload(); await r.waitForTimeout(1200);
  res.tallyAfterReload = await r.textContent('#tally');
  const [dl] = await Promise.all([r.waitForEvent('download'), r.click('#save')]);
  const zipPath = (out || '/tmp/mv') + '-takes.zip'; await dl.saveAs(zipPath);
  res.saved = await r.textContent('#msg');
  await r.evaluate(() => new Promise(ok => { const q = indexedDB.deleteDatabase('tropinka-voice-rec'); q.onsuccess = q.onerror = ok; }));
  await r.reload(); await r.waitForTimeout(1000);
  await r.setInputFiles('#file', zipPath); await r.waitForTimeout(1500);
  res.reloaded = await r.textContent('#msg'); res.tallyAfterLoad = await r.textContent('#tally');
  /* every phrase of the list as a short tone, packed the way the recorder packs it */
  const full = await r.evaluate(async (lang) => {
    const L = JSON.parse(document.getElementById('voice-lines').textContent)[lang];
    const sr = 16000, n = sr * 0.25, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const W = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); W(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / sr * 2 * Math.PI * 440) * 12000, true);
    const blob = new Blob([buf], { type: 'audio/wav' }), clips = [];
    L.forEach(s => s.items.forEach(it => clips.push({ lang, key: MyVoice.norm(it.text), text: it.text, blob, a: 0, b: 0.25, g: 1 })));
    const z = await MyVoice.writePack(clips), ab = new Uint8Array(await z.arrayBuffer());
    let s = ''; for (let i = 0; i < ab.length; i += 0x8000) s += String.fromCharCode.apply(null, ab.subarray(i, i + 0x8000));
    return { n: clips.length, b64: btoa(s), keys: clips.map(c => c.key) };
  }, lang);
  const fullPath = (out || '/tmp/mv') + '-full.zip'; fs.writeFileSync(fullPath, Buffer.from(full.b64, 'base64'));
  res.listed = full.n;
  /* coverage of what the game said in a bot run */
  if (saidFile && fs.existsSync(saidFile)) {
    const said = fs.readFileSync(saidFile, 'utf8').split('\n').filter(Boolean);
    res.uncovered = await r.evaluate(([said, keys]) => {
      const K = {}; let L = 1; keys.forEach(k => { K[k] = 1; L = Math.max(L, k.split(' ').length); });
      const parts = []; said.forEach(s => s.replace(/([.!?])\s+/g, '$1\n').split('\n').forEach(z => { z = z.trim(); if (z) parts.push(z); }));
      const miss = parts.filter(s => !MyVoice.covers(s, K, L));
      return { total: parts.length, missed: miss.length, unique: Array.from(new Set(miss)) };
    }, [said, full.keys]);
  }
  await r.close();
  /* ---------- part 2: the game plays the voice ---------- */
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('game: ' + String(e).slice(0, 300)));
  await p.addInitScript(() => {
    window.__synth = [];
    const S = window.speechSynthesis;
    if (S) S.speak = u => { window.__synth.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(url('index.html')); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  res.noRecorderInGame = !(await p.evaluate(() => !!document.querySelector('#rec, #btn-myvoice')));
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'מיה' : 'Мия'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="7"]'); await p.waitForTimeout(800);
  const bb = await (await p.$('#btn-parents')).boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(5600); await p.mouse.up(); await p.waitForTimeout(800);
  if (await p.$('#make-name')) { await p.fill('#make-name', 'Папа'); await p.fill('#make-pin', '1234'); await p.click('#make button'); await p.waitForTimeout(800); }
  else if (await p.$('#lock-pin')) { await p.fill('#lock-pin', '1234'); await p.click('#lock button'); await p.waitForTimeout(800); }
  else if (await p.$('#acc-pass')) { await p.fill('#acc-pass', 'secret77'); await p.click('#acc-in'); await p.waitForSelector('.ptab'); }
  res.noVoiceUpload = !(await p.$('#voice-file, #btn-voice-load'));
  res.voiceSwitch = !!(await p.$('#myvoice-on'));
  await p.click('#ptab-settings');
  await (await p.$('.voicebox')).scrollIntoViewIfNeeded();
  if (out) await p.screenshot({ path: out + '-parents.png' });
  await p.click('#btn-parents-close'); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__mine = []; const pl = MyVoice.play; MyVoice.play = function (l) { window.__mine.push(l.map(x => x.key).join(' + ')); return pl.apply(this, arguments); }; window.__synth = []; });
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    const sel = await p.evaluate(() => {
      for (const s of ['.answer[data-ok]:not([disabled])', '.answer:not([disabled])', '.road', '.go', '.bl-next']) {
        const e = Array.from(document.querySelectorAll(s)).filter(x => x.getBoundingClientRect().width > 0)[0];
        if (e) { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }
      }
      return null;
    });
    if (sel) await p.mouse.click(sel[0], sel[1]);
    await p.waitForTimeout(900);
  }
  const mine = await p.evaluate(() => window.__mine), synth = await p.evaluate(() => window.__synth);
  Object.assign(res, { mine: mine.length, mineSample: mine.slice(0, 8), synth: synth.length, synthSample: synth.slice(0, 10), errs });
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
