// A hard Hebrew letter gets its own balloon game (2.42). A child misses every letter it is asked (takes one that is
// not in the word at all) and answers the rest with the first option; the game must open two tasks after a letter's second miss, ask for that letter by name, say the
// name on a pop, name a wrong balloon by its own letter (2.59), and give way to the next task.
// node tests/drill.js dist/index.html he 7 shots/drill      also: ... ru 7 shots/drill (no such game may open)
// With CARRY=1 the path is left right after the second miss: the game must come at the start of the next path.
const { chromium } = require('playwright');
(async () => {
  const [file, lang, age, out] = process.argv.slice(2), carry = process.env.CARRY === '1', secs = +(process.env.SECS || 240);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.addInitScript(() => {
    try { localStorage.setItem('zl-myvoice', 'off'); } catch (e) {} /* the recorded voice does not pass through speechSynthesis */
    window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_GEO_P = 0; window.__said = [];
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'D'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
  const isLetter = o => lang === 'he' ? /^[א-ת][\u05BC\u05C1\u05C2]?$/.test(o) : /^[А-ЯЁ]$/.test(o);
  /* the letter statistics as saved: { letter: {w, r, bl, bw} } */
  const stats = () => p.evaluate(() => {
    let best = null;
    const walk = o => { if (!o || typeof o !== 'object') return; if (o.stats && o.tally && Object.keys(o.stats).length) best = o.stats; Object.values(o).forEach(walk); };
    for (let i = 0; i < localStorage.length; i++) { try { walk(JSON.parse(localStorage.getItem(localStorage.key(i)))); } catch (e) {} }
    return best || {};
  });
  let n = 0, game = null, left = false, owedAt = null; const letters = [], t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    if (await p.$('.bl-field')) { game = { afterTask: n }; break; }
    /* the little ones' baskets: tap a shape, then its own basket */
    const shape = await p.$('.sitem:not(.is-in)');
    if (shape && await shape.isVisible()) {
      const q = await shape.boundingBox(), bin = await shape.getAttribute('data-bin');
      await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(150);
      await p.evaluate(v => { const e = Array.from(document.querySelectorAll('.sbin')).find((x, i) => (x.getAttribute('data-bin') || String(i)) === v); if (e) e.click(); }, bin);
      await p.waitForTimeout(500);
      if (!(await p.$('.sitem:not(.is-in)'))) n++;
      continue;
    }
    const opts = await p.$$eval('.answer:not([disabled]):not([hidden])', a => a.map(x => x.getAttribute('data-v')));
    if (opts.length) {
      const before = await stats();
      const absent = await p.evaluate(o => {
        const L = document.getElementById('lang-label').textContent === 'Русский' ? LogicHe : LogicRu, e = document.querySelector('.expr');
        const q = e ? e.textContent.trim().split('?') : [];
        const w = q.length === 2 && L.WORDS.find(x => { const v = String(x[0]); return v.length > q[0].length + q[1].length && v.indexOf(q[0]) === 0 && v.slice(-q[1].length || v.length) === (q[1] || v); });
        return w ? o.find(x => String(w[0]).toUpperCase().indexOf(x.charAt(0)) < 0) : null;
      }, opts);
      const pick = opts.every(isLetter) && absent || opts[0];
      await p.click('.answer[data-v="' + pick + '"]'); await p.waitForTimeout(300); n++;
      const after = await stats();
      const wrong = Object.keys(after).find(k => isLetter(k) && after[k].w > ((before[k] || {}).w || 0));
      if (wrong) {
        letters.push({ task: n, ch: wrong, w: after[wrong].w, owed: !!after[wrong].bl });
        if (after[wrong].bl && !owedAt) owedAt = { ch: wrong, task: n };
      }
      if (carry && owedAt && !left) { left = true; await p.reload(); await p.waitForTimeout(2500); n = 0; }
      await p.waitForTimeout(2600); continue;
    }
    const other = await p.evaluate(() => {
      for (const s of ['.fword', '.road', '.go']) { const e = Array.from(document.querySelectorAll(s)).find(x => x.getBoundingClientRect().width > 0 && !x.disabled); if (e) { e.click(); return s; } }
      return null;
    });
    const pad = await p.$('canvas[id*=writ], canvas[class*=writ], .write canvas');
    if (pad && await pad.isVisible()) {
      const r = await pad.boundingBox(); await p.mouse.move(r.x + r.width * .3, r.y + r.height * .2); await p.mouse.down();
      for (let k = 0; k < 12; k++) await p.mouse.move(r.x + r.width * (.3 + .03 * k), r.y + r.height * (.2 + .05 * k));
      await p.mouse.up();
      for (const bb of await p.$$('button')) { const t = (await bb.textContent()) || ''; if (/Готово|מוּכָן/.test(t) && await bb.isVisible()) { await bb.click().catch(() => {}); break; } }
    }
    await p.waitForTimeout(other ? 1200 : 400);
  }
  const bad = [];
  if (game) {
    await p.waitForTimeout(2500);
    game.title = await p.textContent('.bl-title'); game.ch = await p.textContent('.bl-title b');
    if (out) await p.screenshot({ path: out + '-open.png' });
    game.saidAtStart = await p.evaluate(() => window.__said.slice(-1));
    const at = sel => p.evaluate(sel => {
      const f = document.querySelector('.bl-field'); if (!f) return null; const fr = f.getBoundingClientRect();
      const e = Array.from(document.querySelectorAll(sel)).find(e => { const q = e.getBoundingClientRect(); return q.top > fr.top && q.top + q.height * .43 < fr.bottom - 5; });
      if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height * .43];
    }, sel);
    const heard = async f => { const k = await p.evaluate(() => window.__said.length); await f(); await p.waitForTimeout(250); return p.evaluate(k => window.__said.slice(k), k); };
    const decoys = new Set();
    for (let k = 0; k < 40 && !(game.saidOnWrong || []).length; k++) {
      const w = await at('.balloon:not([data-ok])');
      if (!w) { await p.waitForTimeout(200); continue; }
      game.saidOnWrong = await heard(() => p.mouse.click(w[0], w[1]));
      game.wrongName = await p.evaluate(() => { const e = document.querySelector('.balloon.is-boing .bl-label'); return e && LogicHe.NAME[e.textContent]; });
    }
    game.saidOnButton = await heard(() => p.click('.bl-again'));
    for (let i = 0; i < 400 && !(await p.$('.bl-end')); i++) {
      (await p.$$eval('.balloon:not([data-ok]) .bl-label', a => a.map(x => x.textContent))).forEach(c => decoys.add(c));
      const t = await at('.balloon[data-ok]:not(.is-pop)');
      if (t) { const s = await heard(() => p.mouse.click(t[0], t[1])); if (!game.saidOnPop && s.length) game.saidOnPop = s; } else await p.waitForTimeout(200);
    }
    game.decoys = Array.from(decoys).join(' ');
    if (out) await p.screenshot({ path: out + '-end.png' });
    const s = (await stats())[game.ch]; game.saved = s;
    await p.click('.bl-next'); await p.waitForTimeout(1200);
    game.taskAfter = await p.evaluate(() => document.querySelectorAll('.answer').length > 0);
    if (!s || s.bl || s.bw !== s.w) bad.push('the debt is not cleared');
    if (!letters.some(x => x.ch === game.ch && x.w >= 2)) bad.push('the letter was not missed twice');
    /* two tasks later; a monster on that step or the end of the path may push it one or two tasks further */
    const gap = carry ? game.afterTask : owedAt ? game.afterTask - owedAt.task : 0;
    if (gap < 2 || gap > 4) bad.push('wrong moment');
    if (!(game.saidOnWrong || []).length) bad.push('silent after a wrong balloon');
    else if (game.saidOnWrong[0] !== game.wrongName) bad.push('a wrong balloon is not named by its own letter');
    if (!game.saidOnButton.length) bad.push('silent button');
    if (!game.saidOnPop) bad.push('silent on a pop');
    if (decoys.has(game.ch)) bad.push('the letter itself among the wrong balloons');
    if (!game.taskAfter) bad.push('no task after the game');
  }
  if (!game && out) await p.screenshot({ path: out + '-stuck.png' });
  if (lang === 'he' ? !game : !!game) bad.push(game ? 'a game in Russian' : 'no game');
  console.log(JSON.stringify({ errs, bad, tasks: n, owedAt, letters, game }, null, 1));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
