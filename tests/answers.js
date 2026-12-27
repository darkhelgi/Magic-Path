// How large the answers are drawn: plays a path at a given screen size and measures every new kind of answer button.
// Fails when a number or a letter is drawn small, does not fit into its button, or the answers leave the screen.
// node tests/answers.js dist/index.html 1280 800 ru 3 shots/answers [answers to give, 40]
const { chromium } = require('playwright'), buildShape = require('./build_shape');
(async () => {
  const [file, w, h, lang, age, out, count] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +w, height: +h } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_BALLOONS_P = 0; const S = window.speechSynthesis; if (S) S.speak = u => setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); });
  await p.goto(/^https?:/.test(file) ? file : 'file://' + require('path').resolve(file)); await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(600);
  await p.click('#btn-go'); await p.waitForTimeout(1500);
  const kinds = {}; let answered = 0, n = 0;
  for (let i = 0; i < 400 && answered < +(count || 40); i++) {
    const m = await p.evaluate(() => {
      const a = [...document.querySelectorAll('.answer')].filter(e => !e.hidden && !e.disabled);
      if (!a.length || document.querySelector('.answer.is-right, .answer.is-answer')) return null;
      const words = e => { const c = e.cloneNode(true); c.querySelectorAll('svg').forEach(x => x.remove()); return c.textContent.trim(); };
      const text = a.filter(e => words(e) && !e.querySelector('.lgrp'));
      const panel = document.getElementById('panel').getBoundingClientRect();
      const r = { kind: 'picture', px: 0, tight: 0, below: Math.round(Math.max(...a.map(e => e.getBoundingClientRect().bottom)) - Math.min(panel.bottom, innerHeight)) };
      if (!text.length) return r;
      const inner = e => e.querySelector('.coin-ans, .ctime, .gname, .gnum') || e;
      const l = inner(text[0]);
      r.kind = l !== text[0] ? l.className : text.every(e => /^\d+$/.test(e.textContent)) ? 'number' : text.every(e => /^[<>=]$/.test(e.textContent)) ? 'sign' : text[0].querySelector('.cells') ? 'cells' : 'letters';
      if (document.querySelector('.is-twin')) r.kind += '+things'; else if (document.querySelector('.vis')) r.kind += '+picture';
      r.px = Math.round(parseFloat(getComputedStyle(l).fontSize));
      /* the widest text against its own button */
      text.forEach(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), c = e.getBoundingClientRect(); r.tight = Math.max(r.tight, +(q.width / c.width).toFixed(2)); });
      const q = a[0].getBoundingClientRect();
      r.button = Math.round(q.width) + 'x' + Math.round(q.height);
      r.text = text.map(e => e.textContent).join(' ');
      return r;
    });
    if (m) {
      const k = kinds[m.kind];
      if (!k) { kinds[m.kind] = m; n++; await p.screenshot({ path: out + '-' + n + '-' + m.kind.replace(/\W+/g, '_') + '.png' }); }
      else { k.px = Math.min(k.px, m.px); k.below = Math.max(k.below, m.below); if (m.tight > k.tight) { k.tight = m.tight; k.text = m.text; } }
    }
    if (await buildShape(p)) { answered++; continue; }
    if (await p.$('#sbox')) {
      for (let k = 0; k < 40 && await p.$('#sbox .sitem:not(.is-in)'); k++) { await p.click('#sbox .sitem:not(.is-in)'); const bs = await p.$$('.sbin'); await bs[k % bs.length].click(); await p.waitForTimeout(250); }
      answered++; await p.waitForTimeout(600); continue;
    }
    const a = await p.$$('.answer:not([disabled]):not([hidden])');
    if (a.length) { await a[Math.floor(Math.random() * a.length)].click({ timeout: 1500 }).catch(() => {}); answered++; await p.waitForTimeout(300); continue; }
    const pad = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(c => c.offsetParent && /writ|pad/i.test((c.id || '') + ' ' + c.className + ' ' + (c.parentElement ? c.parentElement.className : ''))); if (!c) return null; const q = c.getBoundingClientRect(); return [q.x, q.y, q.width, q.height]; });
    if (pad) { /* the monster's writing pad: a stroke, then "done" */
      const [x, y, pw, ph] = pad; await p.mouse.move(x + pw * 0.3, y + ph * 0.2); await p.mouse.down();
      for (let k = 0; k < 12; k++) await p.mouse.move(x + pw * (0.3 + 0.03 * k), y + ph * (0.2 + 0.05 * k));
      await p.mouse.up();
      for (const bb of await p.$$('button')) { const t = (await bb.textContent()) || ''; if (/Готово|מוּכָן/.test(t) && await bb.isVisible()) { await bb.click().catch(() => {}); break; } }
      await p.waitForTimeout(800); continue;
    }
    for (const s of ['.bl-next', '.fword', '#btn-easier', '#btn-bonus', '.road', '.go']) { const r = await p.$(s + ':visible'); if (r) { await r.click({ timeout: 1500 }).catch(() => {}); break; } }
    await p.waitForTimeout(400);
  }
  const bad = Object.values(kinds).filter(k => (/^(number|sign|letters)/.test(k.kind) && k.px < 40) || k.tight > 0.95 || k.below > 0);
  console.log(w + 'x' + h + ' ' + lang + ' age ' + age + ': ' + answered + ' answers, errors ' + errs.length + ' ' + errs.slice(0, 3));
  Object.values(kinds).forEach(k => console.log((bad.includes(k) ? '  BAD ' : '  ok  ') + JSON.stringify(k)));
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
})();
