// Writes src/voice/lines.json: every phrase the narrator says, in Russian and in Hebrew, for recorder.html.
// The list comes from the game itself (voiceLines() in 08_main.js), so run it after a change to what the narrator says:
//   python tools/build.py && node tools/voice_lines.js && python tools/build.py
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..'), out = {};
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  for (const lang of ['ru', 'he']) {
    const p = await b.newPage({ locale: 'ru-RU' });
    await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} }, lang);
    await p.goto('file://' + path.join(root, 'dist', 'index.html'));
    await p.waitForFunction(() => window.__tropinkaVoiceLines && window.Hero && Hero.Paint.meta('rg_rig'), null, { timeout: 60000 });
    if (lang === 'he' && !(await p.evaluate(() => LANG === 'he'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); await p.waitForFunction(() => window.__tropinkaVoiceLines); }
    out[lang] = await p.evaluate(() => window.__tropinkaVoiceLines());
    if (await p.evaluate(() => LANG) !== lang) throw new Error('could not switch to ' + lang);
    console.log(lang, out[lang].map(s => s.sec + ': ' + s.items.length).join(', '));
    await p.close();
  }
  await b.close();
  fs.writeFileSync(path.join(root, 'src', 'voice', 'lines.json'), JSON.stringify(out, null, 0).replace(/\},\{"sec"/g, '},\n{"sec"'));
})();
