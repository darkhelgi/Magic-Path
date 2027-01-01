// "Six seven" (3.29): after a right 6 + 7 and after 60 + 7 = 67 the hero weighs the two digits on his palms; a mistake or another
// example never starts it. 60 + 7 comes from 6 years on levels 4–5 only, now and then, and all its phrases are recorded.
// The page gets a small hook into the game's own code, as in tests/levels.js.
// node tests/six7.js dist/index.html ru shots/six7   (ru or he; then width, height)
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out, w, h] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 's67-')), 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +w || 1280, height: +h || 800 } });
  const errs = [], bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(l => { try { localStorage.setItem('zl-lang', l); } catch (e) {} ['SCALES', 'POTION', 'GEO', 'COINS', 'BALLOONS', 'STATION'].forEach(k => { window['TROPINKA_' + k + '_P'] = 0; });
    const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 10); }, lang);
  await p.goto('file://' + tmp); await p.waitForTimeout(2000);
  if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  const T = c => p.evaluate(c => window.__t(c), c);
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="7"]'); await p.waitForTimeout(600);
  await p.click('#btn-go'); await p.waitForSelector('.answer:not([disabled])'); await p.waitForTimeout(700);
  await T(`window.moods = []; window.react0 = Scene.react; Scene.react = function (m, s) { moods.push(m); react0(m, s); }; 0`);
  /* how often 60 + 7 comes, by age and level */
  const often = await T(`(function () { var keep = [ST, S.level, S.recent], r = {}; S.recent = [];
    [[3, 5], [4, 3], [4, 4], [5, 5]].forEach(function (q) { ST = q[0]; S.level = q[1]; var n = 0; for (var i = 0; i < 20000; i++) if (tensTurn()) n++; r[q.join('-')] = n / 20000; });
    ST = keep[0]; S.level = keep[1]; S.recent = keep[2]; return r; })()`);
  ok(often['3-5'] === 0 && often['4-3'] === 0, 'comes too early'); ok(often['4-4'] > 0.03 && often['5-5'] < 0.07, 'not about one in twenty');
  /* each kind of example, answered right or wrong */
  async function play(name, code, right, want) {
    await T(`run++; S.task = ${code}; moods.length = 0; ['tAt', 'mAt', 'bAt', 'sAt', 'gAt'].forEach(function (k) { S.flags[k] = -1; }); S.run = 0; setPhase('play'); showTask(); 0`);
    await p.waitForSelector('.answer:not([disabled])'); await p.waitForTimeout(700);
    if (out && right) await p.screenshot({ path: out + '-' + lang + '-' + name + '-q.png' });
    const a = await T('S.task.answer'), i = await p.$$eval('.answer', (l, [a, r]) => l.findIndex(x => (x.dataset.v === a) === r), [a, right]);
    await p.click('#answer-' + i); const t0 = Date.now(), m = await p.evaluate(() => moods[0]);
    ok(m === want, name + ': the hero is "' + m + '", not "' + want + '"');
    if (want === '67' && out) { await p.waitForTimeout(1900); await p.screenshot({ path: out + '-' + lang + '-' + name + '-a.png' }); }
    await p.waitForFunction(() => window.__t("S.phase === 'play'"), null, { timeout: 15000 }).catch(() => bad.push(name + ': the game does not go on'));
    return Date.now() - t0;
  }
  const M = (k, max) => `LogicRu.mathFromKey('${k}', ${max}, Math.random)`, ms = {};
  ms.sum = await play('6+7', M('6+7', 15), true, '67');
  ms.tens = await play('60+7', 'tensTask()', true, '67');
  ms.other = await play('8+5', M('8+5', 15), true, 'happy');
  ms.wrong = await play('60+7 wrong', 'tensTask()', false, 'sad');
  await T(`P.hero.mount = Hero.MOUNTS ? Hero.MOUNTS[0].id : 'horse'; 0`);
  ms.rider = await play('7+6 rider', M('7+6', 15), true, '67');
  const miss = await p.evaluate(he => (he ? ['כַּמָּה זֶה 60 וְעוֹד 7?', '60 וְעוֹד 7 שָׁוֶה 67.', 'הַתְּשׁוּבָה הַנְּכוֹנָה: 67.'] : ['Сколько будет 60 плюс 7?', '60 плюс 7 равно 67.', 'Правильный ответ: 67.']).filter(t => !MyVoice.plan(LANG, t)), lang === 'he');
  ok(!miss.length, 'not recorded: ' + miss.join(' | '));
  console.log(lang, JSON.stringify({ errs, bad, often, ms, voice: await p.evaluate(() => MyVoice.count(LANG)) }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
