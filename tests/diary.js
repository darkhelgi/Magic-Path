// The diary of adventures (2.85): the monsters by the place where they live, met ones with a name and a story, the others as shapes;
// turning the pages by the arrows and by a finger, the tab of potions, everything stays inside the screen without scrolling.
// Without window.Potion in the game a stand-in takes its place here (POTION=off: checks that the tab is absent then).
// [POTION=off] [DPR=2] node tests/diary.js dist/index.html ru 6 [shots/diary] [width] [height]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, age, out, width, height] = process.argv.slice(2), he = lang === 'he', off = process.env.POTION === 'off';
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dr-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  p.setDefaultTimeout(8000);
  await p.addInitScript(l => {
    try { localStorage.setItem('zl-lang', l); localStorage.setItem('zl-myvoice', 'off'); } catch (e) {}
    if (window.speechSynthesis) window.speechSynthesis.speak = u => setTimeout(() => { u.onend && u.onend({}); }, 30);
  }, lang);
  await p.goto('file://' + tmp); await p.waitForTimeout(1000);
  if (he && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1000); }
  const T = c => p.evaluate(c => window.__t(c), c);
  const shot = async n => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  const text = q => p.evaluate(q => { const e = document.querySelector(q); return e ? e.textContent : ''; }, q);
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(300);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(400);

  if (off) await p.evaluate(() => { delete window.Potion; window.Potion = undefined; });
  else await p.evaluate(() => {
    if (window.Potion && window.Potion.COUNT) return;
    const pic = i => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="150" height="200"><path d="M58 14h34v52l38 84q8 38-30 40H50q-38-2-30-40l38-84z" fill="hsl(' + i * 47 + ',65%,55%)" stroke="#4a2c16" stroke-width="6"/><rect x="52" y="4" width="46" height="20" rx="6" fill="#a8763e"/></svg>');
    window.Potion = { COUNT: 30, pic, name: (i, l) => l === 'he' ? 'שִׁקּוּי הָאֹמֶץ' : 'Зелье смелости', about: (i, l) => l === 'he' ? 'מִי שֶׁשּׁוֹתֶה אוֹתוֹ לֹא מְפַחֵד מֵהַחֹשֶׁךְ.' : 'Кто его выпьет, не боится темноты.',
      recipe: (r, l) => l === 'he' ? r.r.map(w => w[1] + ' פִּטְרִיּוֹת').join(', ') + ', לְעַרְבֵּב' : r.r.map(w => w[1] + ' гриба').join(', ') + ', размешать' };
  });
  /* an empty diary first, then one with finds */
  await T('renderStart()'); await p.click('#btn-diary'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.querySelectorAll('.dcell').length) === 15 && !await p.$('.dcell:not(.is-dark)'), 'an empty first page');
  ok(await text('.dtext h2') === '?', 'a name on an empty page'); ok(!!await p.$('.dsmall') === +age < 5, 'the line about the age'); await shot('0-empty');
  await T('for (var i = 0; i < 50; i += 3) { P.met[i] = 1; if (i) P.album[i] = i % 23; } P.potion = { g: 9, m: 1, got: { 0: 7, 4: 1, 16: 2 }, rec: { 0: { r: [[0, 3], [1, 2]], s: -1 }, 16: { r: [[0, 2], [2, 4]], s: 2 } } }; save(); renderStart()');
  const before = await T('JSON.stringify(P)');
  await p.click('#btn-diary'); await p.waitForTimeout(900);

  /* everything is on the screen at once, large enough for a finger, and no words are cut */
  const fits = async n => {
    const r = await p.evaluate(() => {
      const f = document.querySelector('#panel').getBoundingClientRect(), W = innerWidth, H = innerHeight, list = [];
      const inside = (q, box) => document.querySelectorAll(q).forEach(e => { const a = e.getBoundingClientRect(), o = box ? e.closest(box).getBoundingClientRect() : { left: 0, right: W, top: f.top, bottom: H };
        if (a.left < o.left - 1 || a.right > o.right + 1 || a.top < o.top - 1 || a.bottom > o.bottom + 1) list.push(q + ' is out'); });
      inside('.dbook');
      /* the way back and the title stand in the top line of the screen (2.92), beside its buttons */
      const top = ['#btn-back', '.dhead h1'].map(q => [q, document.querySelector(q).getBoundingClientRect()]), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      top.forEach(([q, a]) => { if (a.left < 0 || a.right > W || a.top < 0) list.push(q + ' is off the screen');
        [...document.querySelectorAll('.bar .tool, .dbook')].concat(q === '#btn-back' ? [document.querySelector('.dhead h1')] : []).forEach(e => { if (e.offsetWidth && hit(a, e.getBoundingClientRect())) list.push(q + ' meets ' + (e.id || e.className || e.tagName)); }); });
      inside('.dtab'); inside('.dcell', '.dshelf'); inside('.dphoto', '.is-entry'); inside('.dtext', '.is-entry'); inside('.dtext h2', '.is-entry');
      const e = document.querySelector('.is-entry'); if (e.scrollHeight > e.clientHeight + 1) list.push('the story scrolls ' + e.scrollHeight + '>' + e.clientHeight);
      const c = document.querySelector('.dcell').getBoundingClientRect(); if (c.width < 40) list.push('small cells ' + c.width);
      return [...new Set(list)];
    });
    r.forEach(m => bad.push(n + ': ' + m));
  };
  const same = async (n, title, total, seen) => {
    const r = await p.evaluate(() => [document.querySelector('.dchap h2').firstChild.textContent.trim(), document.querySelectorAll('.dcell').length, document.querySelectorAll('.dcell:not(.is-dark)').length]);
    ok(r[0] === title && r[1] === total && r[2] === seen, n + ' ' + r.join('|')); await fits(n);
  };
  const painted = () => p.waitForFunction(() => [...document.querySelectorAll('.diary canvas')].every(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 40) if (d[i]) return true; return false; }), null, { timeout: 15000 }).catch(() => bad.push('a monster is not drawn'));
  const place = he ? ['בַּיַּעַר', 'בֶּהָרִים', 'בַּמְּעָרָה'] : ['В лесу', 'В горах', 'В пещере'];
  const met = await T('[0, 1, 2].map(function (k) { var h = ["forest", "mountain", "cave"][k], n = 0; for (var i = 0; i < 50; i += 3) if (Monsters.def(i).home === h) n++; return n; }).join()').then(s => s.split(',').map(Number));
  await painted(); await same('forest', place[0], 15, met[0]); await shot('1-forest');
  ok((await text('.dtab.is-mon b')) === '17/50', 'the count ' + await text('.dtab.is-mon b'));
  ok(await text('.dtext h2') === await T('Monsters.name(0, LANG)'), 'the first met monster is told about');
  await p.click('.dcell.is-dark'); await p.waitForTimeout(400); ok(await text('.dtext h2') === '?', 'the name of a monster not met'); await fits('not met'); await shot('2-unknown');
  await p.click('.dturn.is-next'); await p.waitForTimeout(500); await painted(); await same('mountain', place[1], 20, met[1]); await shot('3-mountain');
  await p.click('.dturn.is-next'); await p.waitForTimeout(400); await same('cave', place[2], 15, met[2]);
  ok(await p.evaluate(() => document.querySelector('.is-next').disabled), 'a page after the last one');
  /* a finger turns back: to the right in Russian, to the left in Hebrew */
  await p.evaluate(he => {
    const e = document.querySelector('.dshelf'), t = x => new Touch({ identifier: 1, target: e, clientX: x, clientY: 300 }), go = (n, l, x) => e.dispatchEvent(new TouchEvent(n, { bubbles: true, touches: l ? [t(x)] : [], changedTouches: [t(x)] }));
    go('touchstart', 1, 200); go('touchend', 0, he ? 90 : 310);
  }, he);
  await p.waitForTimeout(300); await same('swiped back', place[1], 20, met[1]);
  /* every story fits: the longest names and counts are somewhere among them */
  for (let k = 0; k < 20; k++) { await p.evaluate(k => document.querySelectorAll('.dcell')[k].click(), k); await p.waitForTimeout(20); }
  await p.waitForTimeout(400); await fits('the last of the mountain');

  if (off) ok(!await p.$('.dtab.is-pot'), 'a tab without potions');
  else {
    await p.click('.dtab.is-pot'); await p.waitForTimeout(600); await same('potions', he ? 'מַדָּף 1' : 'Полка 1', 15, 2); await shot('4-potions');
    ok(/3.*2/.test(await text('.drecipe')), 'the recipe'); ok(!!await p.$('.dtally'), 'the strokes');
    await p.click('[data-i="4"]'); await p.waitForTimeout(400); ok(!await p.$('.drecipe'), 'a recipe from nowhere'); await fits('no recipe');
    await p.click('.dturn.is-next'); await p.waitForTimeout(400); await same('potions 2', he ? 'מַדָּף 2' : 'Полка 2', 15, 1);
    await p.click('.dtab.is-mon'); await p.waitForTimeout(300); await same('back to the monsters', place[1], 20, met[1]);
    /* every bottle with a long recipe: the picture is there and all the words fit; then the record is put back */
    await T('for (var i = 0; i < 30; i++) { P.potion.got[i] = 19; P.potion.rec[i] = { r: [[0, 4], [4, 5], [6, 5]], s: 4 }; }');
    await p.click('.dtab.is-pot'); await p.click('.dturn.is-prev');
    for (let k = 0; k < 30; k++) {
      if (k === 15) await p.click('.dturn.is-next');
      await p.click('[data-i="' + k + '"]'); await p.waitForFunction(() => document.querySelector('.dphoto img').naturalWidth > 20).catch(() => bad.push('no picture of the potion ' + k));
      await p.evaluate(() => document.getAnimations().forEach(a => a.finish())); await fits('potion ' + k); if (k === 13) await shot('6-long');
    }
    await p.evaluate(b => { window.__b = b; }, before); await T('P.potion = JSON.parse(window.__b).potion');
    await p.click('.dtab.is-mon'); await p.waitForTimeout(200);
  }
  ok(await T('JSON.stringify(P)') === before, 'the diary changed the record of the child');
  await p.click('#btn-back'); await p.waitForTimeout(400); ok(!!await p.$('#btn-diary') && !await p.$('.diary'), 'the way back'); await shot('5-start');
  await p.click('#btn-diary'); await p.waitForTimeout(300); await same('opened again', place[1], 20, met[1]);
  console.log(JSON.stringify({ lang, age, size: [width, height], errs, bad })); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})();
