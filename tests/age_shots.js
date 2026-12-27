// screenshots of the age screen and of the parents' age section (2.27)
const { chromium } = require('playwright');
(async () => {
  const [file, out, lang] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  if (lang === 'he') await p.addInitScript(() => { try { localStorage.setItem('zl-lang', 'he'); } catch (e) {} });
  await p.goto(/^(https?|file):/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(600);
  await p.screenshot({ path: out + '-age.png' });
  await p.click('[data-age="3"]'); await p.waitForTimeout(800);
  await p.screenshot({ path: out + '-start.png' });
  await p.click('#btn-go'); await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '-task.png' });
  const info = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.endsWith('zl-players')))); return d.players; });
  // open the parents page directly
  const bb = await (await p.$('#btn-parents')).boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(5600); await p.mouse.up();
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '-pre.png' });
  if (await p.$('#make-name')) { await p.fill('#make-name', 'Мама'); await p.fill('#make-pin', '1234'); await p.click('#make button'); await p.waitForTimeout(800); }
  else if (await p.$('#lock-pin')) { await p.fill('#lock-pin', '1234'); await p.click('#lock button'); await p.waitForTimeout(800); }
  else if (await p.$('#acc-pass')) { await p.fill('#acc-pass', 'secret77'); await p.click('#acc-in'); await p.waitForSelector('.ptab'); }
  await p.click('#ptab-settings');
  const box = await p.$('.agebox');
  if (box) { await box.scrollIntoViewIfNeeded(); await p.screenshot({ path: out + '-parents.png' });
    await p.click('[data-stage-set="4"]'); await p.waitForTimeout(500); await (await p.$('.agebox')).scrollIntoViewIfNeeded(); await p.screenshot({ path: out + '-parents2.png' }); }
  console.log(JSON.stringify({ errs, players: info, box: !!box }));
  await b.close();
})();
