// What the balloons on the path ask for (2.43): letters and digits first, hard ones most of all, and in Hebrew one letter
// with different vowel signs. Draws many games for ages 3, 4, 5 and 7, then plays one vowel-sign game to the end.
// node tests/signs.js dist/index.html he shots/signs   (or ru)
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = [], ages = {}; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => {
    window.TROPINKA_BALLOONS_P = 1; window.__said = [];
    ['PUZZLE', 'RHYME', 'STATION', 'POTION', 'SCALES'].forEach(k => { window['TROPINKA_' + k + '_P'] = 0; }); /* the walker below cannot play the other games of the path */
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => LANG === 'he'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await p.evaluate(() => { try { localStorage.setItem('zl-myvoice', 'off'); } catch (e) {} }); /* everything through the synthesizer, to be read here */
  for (const age of [3, 4, 5, 7]) {
    if (age !== 3) { await p.click('#btn-who'); await p.waitForTimeout(400); }
    await require('./parent')(p);
    await p.fill('#new-name', 'S' + age); await p.click('#new-player .go'); await p.waitForTimeout(300);
    await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(500);
    ages[age] = await p.evaluate(() => {
      const kinds = {}, wrong = [], T = /[\u05B0-\u05BB]/, SAME = { '\u05B8': 'A', '\u05B7': 'A', '\u05B5': 'E', '\u05B6': 'E' };
      const examples = {};
      for (let i = 0; i < 1500; i++) {
        const g = window.__tropinkaBalloonGame(), t = g.title.replace(/<[^>]*>/g, ''), ch = (/<b[^>]*>(.*?)<\/b>/.exec(g.title) || [])[1];
        const kind = /bl-swatch/.test(g.title) ? 'colour' : /is-nikud/.test(g.title) ? 'nikud' : /получается|שֶׁהַתּוֹצָאָה/.test(t) ? 'example' : /^\d$/.test(ch) ? 'digit' : 'letter';
        kinds[kind] = (kinds[kind] || 0) + 1; if (!examples[kind]) examples[kind] = [g.say, g.make(true).say, g.again, g.make(false)];
        for (let k = 0; k < 4; k++) {
          const ok = g.make(true), no = g.make(false);
          /* a wrong balloon says its own sign, never the asked one (2.59) */
          if (!no.say || no.say === ok.say) wrong.push('says ' + no.say + ' on a wrong balloon, asked ' + ok.say);
          if (kind === 'digit' && no.say !== no.label) wrong.push('says ' + no.say + ' on ' + no.label);
          if (kind === 'letter' && LANG === 'he' && no.say !== LogicHe.NAME[no.label]) wrong.push('says ' + no.say + ' on ' + no.label);
          if (kind === 'colour') continue;
          if (!ok.say || !no.label || no.label === ok.label) wrong.push(kind + ' ' + ok.label + '/' + no.label);
          if (kind === 'nikud') {
            const a = ok.label.match(T)[0], c = no.label.match(T)[0];
            if (a === c || (SAME[a] && SAME[a] === SAME[c])) wrong.push('same sound ' + ok.label + '/' + no.label);
            if (ok.label.replace(T, '') !== no.label.replace(T, '')) wrong.push('other letter ' + ok.label + '/' + no.label);
          }
        }
      }
      return { kinds, wrong: wrong.slice(0, 5), examples };
    });
    if (ages[age].wrong.length) bad.push(age + ': ' + ages[age].wrong.join(', '));
    if (!!ages[age].kinds.nikud !== (lang === 'he' && age >= 5)) bad.push(age + ': vowel signs ' + ages[age].kinds.nikud);
  }
  /* one vowel-sign game played through (in Russian: any letter) */
  let play = null;
  await p.evaluate(want => {
    const open = Balloons.open;
    Balloons.open = o => { for (let i = 0; i < 500; i++) { const g = window.__tropinkaBalloonGame(); if (g.title.indexOf(want) >= 0) { Object.assign(o, g); break; } } return open(o); };
  }, lang === 'he' ? 'is-nikud' : 'буквой');
  await p.click('#btn-go'); await p.waitForTimeout(1200);
  for (let i = 0; i < 160 && !(await p.$('.bl-field')); i++) {
    await p.evaluate(() => { for (const s of ['.answer:not([disabled])', '.road', '.go']) { const e = Array.from(document.querySelectorAll(s)).find(x => x.getBoundingClientRect().width > 0); if (e) return e.click(); } });
    const pad = await p.$('canvas[id*=writ], canvas[class*=writ], .write canvas'); /* a monster: write anything */
    if (pad && await pad.isVisible()) {
      const r = await pad.boundingBox(); await p.mouse.move(r.x + r.width * .3, r.y + r.height * .2); await p.mouse.down();
      for (let k = 0; k < 12; k++) await p.mouse.move(r.x + r.width * (.3 + .03 * k), r.y + r.height * (.2 + .05 * k));
      await p.mouse.up();
      for (const bb of await p.$$('button')) { const t = (await bb.textContent()) || ''; if (/Готово|מוּכָן/.test(t) && await bb.isVisible()) { await bb.click().catch(() => {}); break; } }
    }
    await p.waitForTimeout(500);
  }
  if (await p.$('.bl-field')) {
    await p.waitForTimeout(2000); if (out) await p.screenshot({ path: out + '-' + lang + '.png' });
    const from = await p.evaluate(() => window.__said.length);
    const wrongAt = async sel => p.evaluate(sel => {
      const f = document.querySelector('.bl-field'); if (!f) return null; const fr = f.getBoundingClientRect();
      const e = Array.from(document.querySelectorAll(sel)).find(e => { const q = e.getBoundingClientRect(); return q.top > fr.top && q.top + q.height * .43 < fr.bottom - 5; });
      if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height * .43];
    }, sel);
    let bounced = null;
    for (let i = 0; i < 30 && !bounced; i++) {
      const w = await wrongAt('.balloon:not([data-ok])');
      if (!w) { await p.waitForTimeout(200); continue; }
      const k = await p.evaluate(() => window.__said.length);
      await p.mouse.click(w[0], w[1]); await p.waitForTimeout(200);
      bounced = await p.evaluate(k => ({ on: (document.querySelector('.balloon.is-boing .bl-label') || {}).textContent, said: window.__said.slice(k) }), k);
    }
    for (let i = 0; i < 200 && !(await p.$('.bl-end')); i++) {
      const t = await wrongAt('.balloon[data-ok]:not(.is-pop)');
      if (t) await p.mouse.click(t[0], t[1]);
      await p.waitForTimeout(200);
    }
    play = await p.evaluate(k => ({ title: document.querySelector('.bl-title').textContent, asked: window.__said.slice(0, k).slice(-2), said: Array.from(new Set(window.__said.slice(k))), end: !!document.querySelector('.bl-end') }), from);
    play.bounced = bounced;
    if (!bounced || !bounced.said.length) bad.push('silent on a wrong balloon');
    if (!play.end || !play.said.length) bad.push('the game did not finish or was silent');
  } else bad.push('no balloons on the path');
  console.log(JSON.stringify({ errs, bad, ages, play }, null, 1));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
