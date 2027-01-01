// The potion recipe (2.81): a child of the given age gets a recipe, first puts in one thing too few, then brews it right.
// Checks: after a wrong brew the enchantress turns green, leaves the picture, comes back sad and the wrong lines are marked;
// after the right one there is a bottle, it is kept in the child's record, and the path goes on.
// node tests/potion.js dist/index.html ru 7 shots/potion [level] [width] [height] [drag]     PHOTO=1 — a picture of every step, ID=5 — this potion,
// WALK=1 — the child walks the path to the cottage
const { chromium } = require('playwright');
(async () => {
  const [file, lang, age, out, level, width, height, how] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: lang === 'he' ? 'he-IL' : 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) } });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(walk => {
    window.TROPINKA_SCALES_P = window.TROPINKA_BALLOONS_P = window.TROPINKA_GEO_P = 0; window.TROPINKA_POTION_P = walk; window.__said = [];
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  }, process.env.WALK ? 1 : 0);
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(1500);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'כפיר' : 'Кфир'); await p.click('#new-player .go'); await p.waitForTimeout(500);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(800);
  await p.evaluate(l => { const m = Potion.make; Potion.make = (st, lv, r) => { window.__lv = lv; return (window.__q = m(st, l || lv, r)); }; }, +level || 0);
  await p.click('#btn-go'); await p.waitForTimeout(1200);
  let id = +(process.env.ID || 4);
  if (!process.env.WALK) await p.evaluate(i => ZL_potion(i), id);
  else {
    const pad = () => p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(e => e.id === 'pad'); if (!c) return null; const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    for (let i = 0; i < 900 && !(await p.$('.po-box')); i++) {
      const a = await p.$$('.answer:not([disabled]):not([hidden])'), w = await pad();
      if (a.length) await a[i % a.length].click({ timeout: 800 }).catch(() => {});
      else if (w) { await p.mouse.move(w[0] + w[2] * 0.3, w[1] + w[3] * 0.3); await p.mouse.down(); await p.mouse.move(w[0] + w[2] * 0.6, w[1] + w[3] * 0.7, { steps: 4 }); await p.mouse.up(); await p.click('#btn-write', { timeout: 800 }).catch(() => {}); }
      else { const r = await p.$('.road, #btn-write'); if (r) await r.click({ timeout: 800 }).catch(() => {}); }
      await p.waitForTimeout(250);
    }
  }
  await p.waitForSelector('.po-box'); await p.waitForTimeout(1500);
  if (process.env.WALK) id = await p.evaluate(() => { const n = document.querySelector('.po-name').textContent; for (let i = 0; i < Potion.COUNT; i++) if (Potion.name(i, LANG) === n) return i; });
  const shot = n => process.env.PHOTO || n === 'open' || n === 'end' ? p.screenshot({ path: out + '-' + n + '.png' }) : null;
  await shot('open');
  const q = await p.evaluate(() => window.__q);
  if (await p.evaluate(() => window.__lv) !== 1) bad.push('a new child does not begin with the simple recipes');
  // nothing sticks out of the window, the recipe fits its sheet, the counter's buttons do not cover one another
  const fit = await p.evaluate(() => {
    const win = document.querySelector('.po-win').getBoundingClientRect(), t = document.querySelector('.po-text'), out = [];
    document.querySelectorAll('.po-add, .po-cook, .po-paper, .po-iron').forEach(e => { const r = e.getBoundingClientRect(); if (r.left < win.left - 1 || r.right > win.right + 1 || r.bottom > win.bottom + 1 || r.top < win.top - 1) out.push(e.className); });
    const a = [...document.querySelectorAll('.po-add, .po-cook')].map(e => e.getBoundingClientRect());
    a.forEach((x, i) => a.forEach((y, j) => { if (i < j && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) out.push('overlap ' + i + ' ' + j); }));
    if (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1) out.push('the recipe does not fit');
    const room = document.querySelector('.po-room').getBoundingClientRect(); if (room.left > win.left + 1 || room.right < win.right - 1) out.push('the room is too narrow');
    return { out, font: t.style.fontSize, tile: Math.round(a[0].width) };
  });
  bad.push(...fit.out);
  const centre = sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  const put = async t => {
    const c = await centre('[data-t="' + t + '"] .po-add');
    if (how !== 'drag' || t === 'stir') await p.mouse.click(c[0], c[1]);
    else { const m = await centre('.po-brew'); await p.mouse.move(c[0], c[1]); await p.mouse.down(); await p.mouse.move((c[0] + m[0]) / 2, (c[1] + m[1]) / 2, { steps: 5 }); await p.mouse.move(m[0], m[1], { steps: 5 }); await p.mouse.up(); }
    await p.waitForTimeout(120);
  };
  const badge = t => p.evaluate(s => { const e = document.querySelector('[data-t="' + s + '"] .po-less'); return e.hidden ? 0 : +e.querySelector('b').textContent; }, t);
  // a tap on the recipe reads it aloud line by line, in her own voice, and a thing put in stops the reading
  await p.evaluate(() => { const was = MyVoice.play; window.__played = []; MyVoice.play = l => { l.forEach(c => window.__played.push([c.lang, c.text])); return was(l); }; });
  await p.click('.po-name'); const heard = [], rows = await p.$$eval('.po-text li', a => a.length);
  for (let i = 0; i < 300; i++) { const n = await p.$eval('.po-text ol', e => [...e.children].findIndex(c => c.classList.contains('is-read'))); if (n >= 0 && heard[heard.length - 1] !== n) heard.push(n); if (n < 0 && heard.length) break; await p.waitForTimeout(60); }
  const aloud = await p.evaluate(() => window.__played);
  if (heard.join() !== [...Array(rows).keys()].join() || aloud.length !== rows || aloud.some(c => c[0] !== lang + '-potion')) bad.push('a tap on the recipe read: ' + JSON.stringify([heard, rows, aloud]));
  await p.click('.po-text li:last-child'); await p.waitForTimeout(250);
  if (await p.$$eval('.po-text li', a => a.findIndex(c => c.classList.contains('is-read'))) !== 0) bad.push('a tap on a line does not begin the recipe anew');
  // an empty cauldron is not lit
  await p.click('.po-cook'); await p.waitForTimeout(300);
  if (await p.$('.is-fire')) bad.push('an empty cauldron was lit');
  await p.click('.po-name'); await p.waitForTimeout(250);
  // the first line one thing short, everything else right
  const need = q.rows.filter(w => w[1]), stirs = q.stir < 0 ? 1 : q.stir;
  for (const [i, w] of need.entries()) for (let n = 0; n < w[1] - (i ? 0 : 1); n++) await put(w[0]);
  for (let n = 0; n < stirs; n++) await put('stir');
  if (await p.$('.po-text .is-read')) bad.push('the reading goes on while things are put in');
  // too much of one thing and back again
  await put(need[1][0]); const over = await badge(need[1][0]); await p.click('[data-t="' + need[1][0] + '"] .po-less'); 
  if (over !== need[1][1] + 1 || await badge(need[1][0]) !== need[1][1]) bad.push('a thing could not be taken back: ' + over);
  await p.waitForTimeout(700); await shot('full');
  const inPot = await p.$$eval('.po-in span', a => a.length), sum = need.reduce((s, w) => s + w[1], 0) - 1;
  if (inPot !== sum) bad.push('in the cauldron ' + inPot + ', put in ' + sum);
  await p.click('.po-cook'); await p.waitForTimeout(900);
  if (!(await p.$('.is-fire'))) bad.push('no fire'); await shot('fire');
  const seen = [];
  for (let i = 0; i < 160; i++) {
    const s = await p.evaluate(() => { const w = document.querySelector('.po-witch'); return w.getAttribute('data-pose') + (w.classList.contains('is-out') ? ' out' : ''); });
    if (seen[seen.length - 1] !== s) { seen.push(s); if (s !== 'scoop') await p.waitForTimeout(s === 'sick out' ? 450 : 200); else await p.waitForTimeout(700); await shot(s.replace(' ', '-')); }
    if (s === 'sad') break; await p.waitForTimeout(60);
  }
  if (seen.join() !== 'hello,scoop,taste,sick,sick out,sad') bad.push('a wrong brew went: ' + seen);
  await p.waitForSelector('.po-box:not(.is-busy)', { timeout: 6000 }); await p.waitForTimeout(500); await shot('again');
  const red = await p.$$eval('.po-text .is-bad', a => a.map(e => e.textContent));
  if (red.length < 1) bad.push('the wrong line is not marked');
  await put(need[0][0]); await p.waitForTimeout(600);
  if (await p.$('.po-text .is-bad')) bad.push('a line put right is still marked');
  // one thing more than the recipe asks for: she turns into a frog, croaks three times and comes back without leaving the picture
  const extra = q.bank.find(i => !q.rows.some(w => w[0] === i)), turned = [];
  await put(extra); await p.waitForTimeout(600); await p.click('.po-cook');
  for (const end = Date.now() + 25000; Date.now() < end;) {
    const s = await p.evaluate(() => { const w = document.querySelector('.po-witch'); return w.getAttribute('data-pose') + (w.classList.contains('is-out') ? ' out' : ''); });
    if (turned[turned.length - 1] !== s) { turned.push(s); if (s === 'frog' && turned.filter(x => x === s).length === 1) { await p.waitForTimeout(80); await shot('puff'); await p.waitForTimeout(450); await shot('frog'); } else if (s === 'croak') await shot('croak'); }
    if (turned.length > 3 && s === 'sad') break; await p.waitForTimeout(40);
  }
  if (turned.join() !== 'sad,scoop,taste,sick,frog,croak,frog,croak,frog,croak,frog,sad') bad.push('too many things went: ' + turned);
  await p.waitForSelector('.po-box:not(.is-busy)', { timeout: 6000 });
  if (await p.$('.po-puff')) { await p.waitForTimeout(700); if (await p.$('.po-puff')) bad.push('the smoke stays'); }
  if (!(await p.$('[data-t="' + extra + '"].is-extra'))) bad.push('the thing too many is not marked');
  await p.click('[data-t="' + extra + '"] .po-less'); await p.waitForTimeout(200);
  await p.click('.po-cook');
  await p.waitForSelector('.po-end', { timeout: 15000 }).catch(() => bad.push('no bottle'));
  await p.waitForTimeout(1300); await shot('end');
  const end = await p.textContent('.po-end p').catch(() => '');
  await p.click('.po-end .sc-next'); await p.waitForTimeout(900);
  const after = await p.evaluate(() => {
    const kid = Object.keys(localStorage).map(k => { try { return Object.values(JSON.parse(localStorage.getItem(k)).data); } catch (e) { return []; } }).flat().filter(v => v && v.potion)[0];
    return { box: !!document.querySelector('.po-box'), phase: document.getElementById('app').getAttribute('data-phase'), potion: kid && kid.potion };
  });
  if (after.box || after.phase !== 'play') bad.push('the path did not go on');
  const c = after.potion;
  if (!c || c.g !== 1 || c.m !== 2 || c.got[id] !== 1 || !c.rec[id]) bad.push('the record is wrong: ' + JSON.stringify(c));
  const line = c && await p.evaluate(([r, l]) => Potion.recipe(r, l), [c.rec[id], lang]);
  const said = await p.evaluate(() => window.__said);
  // the enchantress speaks with her own recorded voice: every phrase of hers has a clip and the synthesizer stays silent
  const mute = await p.evaluate(l => Potion.lines(l).filter(s => !MyVoice.plan(l + '-potion', s)), lang);
  if (mute.length) bad.push('no clip of the enchantress: ' + mute.join(' | '));
  if (said.length) bad.push('read by the synthesizer: ' + said.join(' | '));
  console.log(JSON.stringify({ errs, bad, q, fit, red, end, line, after, said }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
