const { chromium } = require('playwright'), buildShape = require('./build_shape');
const fs = require('fs');
(async () => {
  const [file, w, h, lang, secs, out, smart, age] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] });
  const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: +w, height: +h } });
  const p = await ctx.newPage();
  const errs = [], said = [], cyr = new Set(), seen = new Set();
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.exposeFunction('__said', t => said.push(t));
  await p.addInitScript((lang) => {
    if (lang === 'he') { try { localStorage.setItem('zl-lang', 'he'); } catch (e) {} }
    const S = window.speechSynthesis;
    if (S) {
      S.speak = function (u) {
        try { window.__said(u.text); } catch (e) {}
        setTimeout(() => { try { u.onstart && u.onstart({}); u.onend && u.onend({}); } catch (e) {} }, 30);
      };
    }
    
  }, lang);
  await p.addInitScript(s => { window.__smart = s; }, +(smart || 0));
  /* SCALES=1: the chest on the scales stands on every path */
  if (process.env.SCALES) await p.addInitScript(v => { window.TROPINKA_SCALES_P = v; window.TROPINKA_POTION_P = 0; window.TROPINKA_BALLOONS_P = 0; }, +process.env.SCALES);
  /* POTION=1: the potion recipe stands on every path */
  if (process.env.POTION) await p.addInitScript(v => { window.TROPINKA_POTION_P = v; window.TROPINKA_SCALES_P = window.TROPINKA_BALLOONS_P = 0; }, +process.env.POTION);
  await p.goto(/^(https?|file):/.test(file) ? file : 'file://' + require('path').resolve(file));
  await p.waitForTimeout(2000);
  if (lang === 'he' && !(await p.evaluate(() => document.getElementById('lang-label').textContent === 'Русский'))) { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await p.evaluate(() => { const m = Potion.make; Potion.make = (a, b, c) => (window.__q = m(a, b, c)); });
  await require('./parent')(p);
  await p.fill('#new-name', lang === 'he' ? 'מיה' : 'Мия');
  await p.click('#new-player .go');
  /* 2.27: a new player tells their age */
  await p.waitForTimeout(500);
  await p.click('[data-age="' + (age || 7) + '"]');
  const t0 = Date.now();
  let n = 0, shots = 0, endShots = 0, last = '', same = 0, maxSame = 0;
  const mem = [];
  while (Date.now() - t0 < secs * 1000) {
    if (await buildShape(p)) continue;
    n++;
    const r = await p.evaluate(() => {
      function vis(e) { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled; }
      const he = document.getElementById('lang-label').textContent === 'Русский';
      const texts = [];
      if (he) {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let x;
        while ((x = walker.nextNode())) {
          const el = x.parentElement;
          if (el && el.offsetParent && /[А-Яа-яЁё]/.test(x.textContent) && !el.closest('#btn-lang, #acc-lang') && !el.closest('script')) texts.push('TEXT:' + x.textContent.trim().slice(0, 90));
        }
        document.querySelectorAll('[aria-label],[data-say],[title],[placeholder]').forEach(e => {
          if (!e.offsetParent || e.closest('#btn-lang, #acc-lang')) return;
          ['aria-label', 'data-say', 'title', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v && /[А-Яа-яЁё]/.test(v)) texts.push(a + ':' + v.slice(0, 90)); });
        });
      }
      /* the chest on the scales (2.45): mark the next weight of an exact set; a weight that does not fit is taken off */
      document.querySelectorAll('.sc-item.bot-next').forEach(e => e.classList.remove('bot-next'));
      if (document.querySelector('.sc-box') && !document.querySelector('.sc-svg.is-open')) {
        const v = q => [...document.querySelectorAll(q)], w = a => a.reduce((x, e) => x + +e.dataset.v, 0);
        const fit = (a, k) => k === 0 ? [] : k < 0 || !a.length ? null : (r => r ? [a[0]].concat(r) : fit(a.slice(1), k))(fit(a.slice(1), k - +a[0].dataset.v));
        const set = fit(v('.sc-shelf .sc-item'), w(v('[data-pan="left"] .sc-item')) - w(v('[data-pan="right"] .sc-item')));
        const e = set && set.length ? set[0] : document.querySelector('[data-pan="right"] .sc-item:not(.is-lock)');
        if (e) e.classList.add('bot-next');
      }
      /* the potion recipe (2.81): the next thing of the recipe, then the button; now and then it is brewed too early */
      document.querySelectorAll('.po-add.bot-next, .po-cook.bot-next').forEach(e => e.classList.remove('bot-next'));
      if (document.querySelector('.po-box:not(.is-busy)') && window.__q) {
        const q = window.__q, has = t => { const e = document.querySelector('[data-t="' + t + '"] .po-less'); return e.hidden ? 0 : +e.querySelector('b').textContent; };
        const miss = q.rows.filter(w => has(w[0]) < w[1]).map(w => w[0]).concat(q.stir && has('stir') < Math.max(1, q.stir) ? ['stir'] : []);
        document.querySelector(miss.length && Math.random() > 0.04 ? '[data-t="' + miss[0] + '"] .po-add' : '.po-cook').classList.add('bot-next');
        window.__potions = window.__potions || 0;
      }
      const pri = ['.tl-next', '.sc-next', '.bot-next', '.bl-next', '.balloon', '.fword', '.sbox.has-sel .sbin', '.sitem:not(.is-in)', '.answer:not(.is-gone)', '.prize', '#btn-easier', '#btn-bonus', '.road', '.go'];
      let cands = [];
      for (const sel of pri) { if (sel === '.prize' && Math.random() < 0.75) continue; cands = Array.from(document.querySelectorAll(sel)).filter(vis); if (cands.length) break; }
      let target = null;
      if (cands.length) { const ok = cands.filter(x => x.getAttribute('data-ok')); const e = (window.__smart && ok.length && Math.random() < window.__smart) ? ok[0] : cands[Math.floor(Math.random() * cands.length)]; const q0 = e.getBoundingClientRect(); const off = q0.bottom > innerHeight || q0.top < 0; if (off) e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); window.__off = (window.__off || 0) + (off ? 1 : 0); target = [q.x + q.width / 2, q.y + q.height / 2, (e.getAttribute('class') || '') + '#' + e.id]; }
      const pads = Array.from(document.querySelectorAll('canvas')).filter(c => vis(c) && /writ|pad/i.test((c.id || '') + ' ' + (c.className || '') + ' ' + (c.parentElement ? c.parentElement.className : ''))).map(c => { const q = c.getBoundingClientRect(); return [q.x, q.y, q.width, q.height]; });
      const sig = (document.getElementById('panel') || document.body).innerText.slice(0, 200);
      return { texts, target, pads, sig, heap: performance.memory ? performance.memory.usedJSHeapSize : 0 };
    });
    r.texts.forEach(t => cyr.add(t));
    if (r.target) seen.add(r.target[2].split(' ')[0]);
    if (r.sig === last) { same++; maxSame = Math.max(maxSame, same); } else { same = 0; last = r.sig; }
    if (n % 40 === 0) mem.push(Math.round(r.heap / 1e6));
    if (r.pads.length) {
      seen.add('writepad');
      const [x, y, ww, hh] = r.pads[0];
      await p.mouse.move(x + ww * 0.3, y + hh * 0.2); await p.mouse.down();
      for (let k = 0; k < 12; k++) await p.mouse.move(x + ww * (0.3 + 0.03 * k), y + hh * (0.2 + 0.05 * k));
      await p.mouse.up();
      const bs = await p.$$('button');
      for (const bb of bs) { const t = (await bb.textContent()) || ''; if (/Готово|מוּכָן/.test(t) && await bb.isVisible()) { await bb.click().catch(() => {}); break; } }
    } else if (r.target) {
      await p.mouse.click(r.target[0], r.target[1]);
    }
    if (endShots < 4 && await p.$('.roads')) { await p.waitForTimeout(800); await p.screenshot({ path: `${out}-end${endShots}.png` }); endShots++; }
    if (shots < 40 && n % 20 === 1) { await p.screenshot({ path: `${out}-${String(shots).padStart(2, '0')}.png` }); shots++; }
    await p.waitForTimeout(300);
  }
  fs.writeFileSync(out + '-said.txt', said.join('\n'));
  console.log(JSON.stringify({ steps: n, nerr: errs.length, errs: errs.slice(0, 20), ncyr: cyr.size, cyr: Array.from(cyr).slice(0, 60), mem, maxSame, said: said.length, seen: Array.from(seen) }, null, 1));
  await b.close();
})();
