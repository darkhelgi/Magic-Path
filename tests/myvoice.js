// My voice (2.38): opens the recorder from the parents' menu with a fake microphone, records phrases, saves and loads
// the zip, then fills every phrase with a short tone and plays: the narrator must use the recordings, not the synthesizer.
// node tests/myvoice.js dist/index.html ru [shots/myvoice] [said.txt]
//   said.txt: sentences the game said in an earlier bot run (bot.js writes <out>-said.txt); prints those the list does not cover
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [file, lang, out, saidFile] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true, permissions: ['microphone'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => {
    window.__synth = [];
    const S = window.speechSynthesis;
    if (S) S.speak = u => { window.__synth.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + path.resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await p.fill('#new-name', lang === 'he' ? 'מיה' : 'Мия'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="7"]'); await p.waitForTimeout(800);
  async function openParents() {
    const bb = await (await p.$('#btn-parents')).boundingBox();
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(5600); await p.mouse.up(); await p.waitForTimeout(800);
    if (await p.$('#make-name')) { await p.fill('#make-name', 'Папа'); await p.fill('#make-pin', '1234'); await p.click('#make button'); await p.waitForTimeout(800); }
    else if (await p.$('#lock-pin')) { await p.fill('#lock-pin', '1234'); await p.click('#lock button'); await p.waitForTimeout(800); }
  }
  await openParents();
  await (await p.$('#btn-myvoice')).scrollIntoViewIfNeeded();
  if (out) await p.screenshot({ path: out + '-parents.png' });
  await p.click('#btn-myvoice'); await p.waitForTimeout(1500);
  const secs = await p.$$eval('.mv-sec option', o => o.map(x => x.textContent));
  await p.selectOption('.mv-sec', '-1'); await p.waitForTimeout(300);
  const items = await p.$$eval('.mv-item', l => l.map(x => x.textContent));
  /* three recordings with the fake microphone, by keyboard */
  for (let i = 0; i < 3; i++) {
    await p.keyboard.press('Space'); await p.waitForTimeout(1200); await p.keyboard.press('Space'); await p.waitForTimeout(2500);
  }
  const tally = await p.textContent('.mv-tally');
  const done = await p.$$eval('.mv-item.is-done', l => l.length);
  if (out) await p.screenshot({ path: out + '-recorder.png' });
  /* save to a zip, wipe, load it back */
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.mv-save')]);
  const zipPath = (out || '/tmp/myvoice') + '-voice.zip'; await dl.saveAs(zipPath);
  await p.evaluate(() => Promise.all(Array.from(document.querySelectorAll('.mv-item.is-done')).map(() => 0)));
  await p.evaluate(async () => { const l = MyVoice; const all = await new Promise(r => { const q = indexedDB.open('tropinka-voice'); q.onsuccess = () => { const t = q.result.transaction('clips', 'readwrite'); t.objectStore('clips').clear(); t.oncomplete = () => { q.result.close(); r(); }; }; }); });
  await p.setInputFiles('#myvoice input[type=file]', zipPath); await p.waitForTimeout(1500);
  const loaded = await p.textContent('.mv-msg');
  /* coverage of what the game said in a bot run */
  let uncovered = null;
  if (saidFile && fs.existsSync(saidFile)) {
    const said = fs.readFileSync(saidFile, 'utf8').split('\n').filter(Boolean);
    uncovered = await p.evaluate(([said, items]) => {
      const keys = {}; let L = 1;
      items.forEach(t => { const k = MyVoice.norm(t); keys[k] = 1; L = Math.max(L, k.split(' ').length); });
      function covers(text) {
        const w = MyVoice.norm(text).split(' '), n = w.length, ok = [true];
        for (let i = 1; i <= n; i++) { ok[i] = false; for (let j = Math.max(0, i - L); j < i && !ok[i]; j++) if (ok[j] && keys[w.slice(j, i).join(' ')]) ok[i] = true; }
        return ok[n];
      }
      const parts = []; said.forEach(s => s.replace(/([.!?])\s+/g, '$1\n').split('\n').forEach(z => { z = z.trim(); if (z) parts.push(z); }));
      const miss = Array.from(new Set(parts.filter(s => !covers(s))));
      return { total: parts.length, missed: parts.filter(s => !covers(s)).length, unique: miss };
    }, [said, items]);
  }
  /* every phrase as a short tone: the narrator should now speak only from recordings */
  await p.click('.mv-close'); await p.waitForTimeout(500);
  const filled = await p.evaluate(async (items) => {
    const sr = 16000, n = sr * 0.25, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const W = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); W(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); W(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / sr * 2 * Math.PI * 440) * 12000, true);
    const blob = new Blob([buf], { type: 'audio/wav' });
    const lang = document.documentElement.lang === 'he' || document.getElementById('lang-label').textContent === 'Русский' ? 'he' : 'ru';
    for (const t of items) await MyVoice.keep(lang, t, blob);
    return MyVoice.count(lang);
  }, items);
  await p.click('#btn-parents-close'); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__mine = []; const pl = MyVoice.play; MyVoice.play = function (l) { window.__mine.push(l.map(x => x.key).join(' + ')); return pl.apply(this, arguments); }; window.__synth = []; });
  /* play a minute: right answers mostly */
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
  console.log(JSON.stringify({ errs, secs, items: items.length, tally, done, loaded, filled, uncovered,
    mine: mine.length, mineSample: mine.slice(0, 12), synth: synth.length, synthSample: synth.slice(0, 15) }, null, 1));
  if (out) fs.writeFileSync(out + '-items.txt', items.join('\n'));
  await b.close();
})();
