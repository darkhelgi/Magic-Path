// Tales about living digits (2.74): hears the tale about 3 page by page, brings the mushroom to the last bird, draws the digit;
// then opens the album of tales, where only this one and the lullaby are open; then on the path: a missed digit returns
// without a tale, a new tale comes by itself on its path, the next one waits two or three paths, and none comes from five years on.
// Age 5 to 8: the album has every tale open from the start.
// DIGIT=1, 2, 4 to 9 or 0: another tale. In Hebrew 2 and 7 are other stories: a hare's shoe, a tortoise with painted dots.
// A Hebrew tale that the narrator has not read yet (TalesHe.VOICED) is sung without a choice; WAY=read then turns the sound off.
// WAY=sing: the tale is sung; the song sounds for a second, then a clock three times as fast stands in for it.
// OWN=1: the narrator's recordings really sound (else the synthesizer stands in for them), and the synthesizer must say nothing.
// [DIGIT=1] [WAY=sing] [OWN=1] node tests/tales.js dist/index.html ru 3 [shots/tales] [width] [height]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, age, out, width, height] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = '  if (hot && hot.ready) hot.ready(boot);';
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: +(width || 1280), height: +(height || 800) }, deviceScaleFactor: +(process.env.DPR || 1), hasTouch: true });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(([l, own]) => {
    window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; window.TROPINKA_BALLOONS_P = 0; window.__said = [];
    try { localStorage.setItem('zl-lang', l); if (!own) localStorage.setItem('zl-myvoice', 'off'); } catch (e) {}
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 60); };
  }, [lang, !!process.env.OWN]);
  await p.goto('file://' + tmp); await p.waitForTimeout(1500);
  if (lang === 'he' && await p.evaluate(() => LANG !== 'he')) { await p.click('#btn-lang'); await p.waitForTimeout(1200); }
  const T = c => p.evaluate(c => window.__t(c), c);
  const shot = async n => { if (out) await p.screenshot({ path: out + '-' + lang + '-' + n + '.png' }); };
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="' + age + '"]'); await p.waitForTimeout(700); await shot('0-levels');

  /* from five years on: the whole album is open, and nothing comes by itself on the path */
  if (+age >= 5) {
    ok(await T('ST') > 2, 'the stage'); await p.click('#btn-tales'); await p.waitForTimeout(500); await shot('album-all');
    const all = await T('Tales.list(LANG).join()'), row = () => p.evaluate(() => [[...document.querySelectorAll('[data-tale]')].map(b => b.getAttribute('data-tale')).join(), document.querySelectorAll('.tcard.is-dark').length].join('|'));
    ok(await row() === 'sleep,' + all + '|0', 'the open album ' + await row());
    for (const d of all.split(',')) {
      await p.click('[data-tale="' + d + '"]'); await p.waitForSelector('.tl-win.is-d' + d); await p.waitForTimeout(100); if (await p.$('[data-way="read"]')) await p.click('[data-way="read"]');
      for (let i = 0; i < 6; i++) { await p.waitForTimeout(120); await p.click('.tl-next'); }
      await p.waitForTimeout(200); ok(await p.evaluate(() => document.querySelector('.tl-win').getAttribute('data-page')) === '7', 'pages of the tale ' + d);
      await p.click('.tl-close'); await p.waitForTimeout(300);
    }
    await p.click('#btn-back'); await p.waitForTimeout(300); await T('P.tales.wait = 0');
    ok(await T('(function () { for (var i = 0; i < 30; i++) { startGame(); if (S.flags.tAt !== -1) return false; } return true; })()'), 'a tale on the path of an older child');
    console.log(JSON.stringify({ lang, age, size: [width, height], errs, bad })); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
  }

  /* the tale itself: the child first chooses between the song and the reading */
  const digit = process.env.DIGIT || '3', sing = process.env.WAY === 'sing', sung = await T('Pack.has("song-" + songOf("' + digit + '"))'), voiced = await T('Tales.voiced("' + digit + '", LANG)'), way = async w => {
    if (!voiced) { await p.waitForSelector('.tl-win[data-page="1"]'); ok(!await p.$('.tl-pick'), 'a choice though the narrator has not read it'); return; }
    if (!sung) { ok(!await p.$('.tl-pick'), 'a choice without a song'); return; }
    await p.waitForSelector('.tl-pick'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const f = document.querySelector('.tl-field').getBoundingClientRect(), h = document.querySelector('.tl-hero').getBoundingClientRect();
      return [...document.querySelectorAll('.tl-pick button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= f.left && r.right <= f.right && r.top >= f.top && r.bottom <= f.bottom && r.width > 90 && (r.left >= h.right - h.width * 0.15 || r.top >= h.bottom - h.height * 0.1); }); }), 'the choice does not fit');
    await shot('pick'); await p.click('[data-way="' + w + '"]');
  };
  ok(!await p.$('[data-tale]') && !!await p.$('#btn-tales'), 'the button of tales on the levels screen');
  if (!voiced && !sing) await T('muted = true');
  const said0 = await p.evaluate(() => window.__said.length);
  await T('void ZL_tale("' + digit + '")');
  /* both hands with all their fingers are inside the picture, with room for the swaying (2.99: the left hand of Nine was cut by the edge) */
  await p.waitForSelector('.tl-hero image');
  const room = await p.evaluate(async () => {
    const f = document.querySelector('.tl-field').getBoundingClientRect(), h = document.querySelector('.tl-hero'), m = h.getScreenCTM(), out = [];
    for (const i of h.querySelectorAll('image')) {
      const im = new Image(); im.src = i.getAttribute('href'); await im.decode();
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0);
      const q = x.getImageData(0, 0, c.width, c.height).data; let l = c.width, r = 0;
      for (let k = 3; k < q.length; k += 4) if (q[k] > 40) { const u = ((k - 3) / 4) % c.width; if (u < l) l = u; if (u > r) r = u; }
      const at = u => m.e + m.a * (+i.getAttribute('x') + u / c.width * +i.getAttribute('width'));
      out.push((at(l) - f.left) / f.width, (f.right - at(r)) / f.width);
    }
    return out;
  });
  ok(room.length === 4 && Math.min(...room) > 0.025, 'a hand at the edge: ' + room.map(v => v.toFixed(3)));
  await way(sing ? 'sing' : 'read');
  if (sing) {
    await p.waitForFunction(() => window.__t('Song.time() > 1'), null, { timeout: 15000 });
    await T(`(function () { var from = Song.time(), t0 = Date.now(), on = true; Song.stop(); Song.stop = function () { on = false; };
      Song.play = function (d, s) { from = s; t0 = Date.now(); on = true; return Promise.resolve(true); }; Song.time = function () { return on ? from + (Date.now() - t0) / 1000 * 3 : -1; }; })()`);
  }
  const pageIs = n => p.waitForFunction(n => { const w = document.querySelector('.tl-win'); return w && w.getAttribute('data-page') === String(n); }, n, { timeout: 60000 });
  const see = () => p.evaluate(([digit, he]) => {
    const s = JSON.parse(document.querySelector('.tl-win').getAttribute('data-state')), n = q => document.querySelectorAll(q).length;
    if (he && digit === '2') return [s.girl, s.pot, s.boot, s.shoe, s.walk, s.dusk];
    if (he && digit === '7') return [s.tort, s.dots.join(), s.hands, s.fly, s.walk, s.dusk];
    if (digit === '1') return [s.night, s.beast.join(), s.lamp, s.house, s.moon];
    if (digit === '2') return [s.a, s.b, s.flower, s.rock, s.dusk];
    if (digit === '4') return [s.land, s.ants.join()];
    if (digit === '5') return [s.bees.join(), s.glove, s.moon];
    if (digit === '6') return [s.bug, s.shoes.join(), s.party];
    if (digit === '7') return [String(s.hog), s.steps.join(), s.gran, s.tea];
    if (digit === '8') return [s.body, s.legs.join(), s.leaf, s.party];
    if (digit === '9') return [s.guests, s.mood, s.cook.join(), s.six];
    if (digit === '0') return [s.table, s.cook.join(), s.guests];
    return [n('.tl-bird:not(.is-away)'), n('.tl-bird.is-wet'), n('.tl-mush:not(.is-away)'), !!n('.is-rain'), !!n('.is-sign')];
  }, [digit, lang === 'he']);
  const want = (lang === 'he' && {
    '2': { 1: ['', '', '', '', false, false], 2: ['sad', '', '', '', false, false], 3: ['sad', 'down', '', '', false, false], 4: ['gone', '', 'ears', '', false, false], 5: ['sad', '', '', 'peek', false, false], 6: ['two', '', '', 'on', true, false], 7: ['sleep', '', '', 'on', true, true] },
    '7': { 1: ['', ',,,,,,', false, false, false, false], 2: ['sad', ',,,,,,', false, true, false, false], 3: ['glad', 'on,on,,,,,', false, true, false, false], 4: ['glad', 'on,on,on,on,on,on,', true, true, false, false], 5: ['glad', 'on,on,on,on,on,on,', true, true, false, false], 6: ['glad', 'on,on,on,on,on,on,on', false, true, false, false], 7: ['glad', 'on,on,on,on,on,on,on', false, true, true, true] },
    '8': { 1: ['', ',,,,,,,', false, false], 2: ['sad', 'knot,knot,knot,knot,knot,knot,knot,knot', false, false], 3: ['sad', 'on,on,on,on,knot,knot,knot,knot', false, false], 4: ['glad', 'on,on,on,on,on,on,on,knot', false, false], 5: ['sad', 'on,on,on,on,on,on,on,leaf', true, false], 6: ['glad', 'on,on,on,on,on,on,on,on', false, true], 7: ['glad', 'on,on,on,on,on,on,on,on', false, false] } }[digit]) || {
    '1': { 1: [false, ',', '', false, false], 2: [true, 'eyes,', '', false, false], 3: [true, 'sad,eyes', '', false, false], 4: [true, 'sad,sad', '', false, false], 5: [true, 'sad,sad', 'off', false, false], 6: [true, 'glad,glad', 'on', true, false], 7: [true, 'home,sleep', 'on', true, true] },
    '2': { 1: ['', '', '', false, false], 2: ['sad', '', '', false, false], 3: ['sad', '', 'seat', false, false], 4: ['sad', 'peek', 'ground', false, false], 5: ['sad', 'loose', 'ground', false, false], 6: ['glad', 'seat', 'ground', true, false], 7: ['glad', 'seat', 'ground', true, true] },
    '4': { 1: ['', ',,,'], 2: ['tuft', 'wait,wait,wait,wait'], 3: ['tuft', 'seat,wait,wait,wait'], 4: ['tuft', 'seat,seat,seat,wait'], 5: ['tuft', 'seat,seat,seat,wait'], 6: ['tuft', 'seat,seat,seat,seat'], 7: ['home', 'home,home,home,home'] },
    '5': { 1: [',,,,', false, false], 2: ['sad,sad,sad,sad,sad', false, false], 3: ['glad,glad,glad,glad,glad', true, false], 4: ['in,in,in,in,glad', true, false], 5: ['in,in,in,in,last', true, false], 6: ['in,in,in,in,in', true, false], 7: ['in,in,in,in,in', true, true] },
    '6': { 1: ['', ',,,,,', false], 2: ['sad', ',,,,,', false], 3: ['sad', 'on,on,,,,', false], 4: ['sad', 'on,on,on,on,,', false], 5: ['sad', 'on,on,on,on,on,hand', false], 6: ['glad', 'on,on,on,on,on,on', false], 7: ['glad', 'on,on,on,on,on,on', true] },
    '7': { 1: ['', ',,,,,,', false, false], 2: ['low', ',,,,,,', true, false], 3: ['foot', 'on,on,on,,,,', true, false], 4: ['2', 'on,on,on,on,on,on,', true, false], 5: ['5', 'on,on,on,on,on,on,loose', true, false], 6: ['top', 'on,on,on,on,on,on,on', true, false], 7: ['seat', 'on,on,on,on,on,on,on', true, true] },
    '8': { 1: ['', ',,,,,,,', false, false], 2: ['sad', 'knot,knot,knot,knot,knot,knot,knot,knot', false, false], 3: ['sad', 'on,on,on,on,knot,knot,knot,knot', false, false], 4: ['glad', 'on,on,on,on,on,on,on,knot', false, false], 5: ['sad', 'on,on,on,on,on,on,on,leaf', true, false], 6: ['glad', 'on,on,on,on,on,on,on,on', false, false], 7: ['glad', 'on,on,on,on,on,on,on,on', false, true] },
    '9': { 1: [0, 'glad', ',,,,,,,,', false], 2: [4, 'glad', ',,,,,,,,', false], 3: [4, 'glad', 'on,on,on,,,,,,', false], 4: [4, 'glad', 'on,on,on,on,on,on,,,', true], 5: [4, 'sad', 'on,on,on,on,on,on,on,on,loose', true], 6: [4, 'glad', 'on,on,on,on,on,on,on,on,on', true], 7: [4, 'glad', 'hand,hand,hand,hand,hand,on,on,on,on', true] },
    '0': { 1: [false, ',,', 0], 2: [true, 'on,on,on', 0], 3: [true, 'eaten,on,on', 1], 4: [true, 'eaten,eaten,on', 2], 5: [true, 'eaten,eaten,on', 3], 6: [true, 'eaten,eaten,eaten', 3], 7: [true, 'eaten,eaten,eaten', 3] },
    '3': { 1: [0, 0, 0, false, false], 2: [3, 3, 0, true, false], 3: [3, 2, 1, true, false], 4: [3, 1, 2, true, false], 5: [3, 1, 3, true, false], 6: [3, 0, 3, true, false], 7: [3, 0, 3, false, true] } }[digit];
  const seen = {};
  /* verse: no line is broken by the edge of the screen, so four lines are the most */
  await p.evaluate(() => { window.__rows = 0; new MutationObserver(() => { const t = document.querySelector('.tl-box.is-verse .tl-text'); if (!t) return;
    const ys = new Set(); t.querySelectorAll('span').forEach(s => [...s.getClientRects()].forEach(r => ys.add(Math.round(r.top / 6)))); window.__rows = Math.max(window.__rows, ys.size); }).observe(document.body, { subtree: true, childList: true }); });
  for (let n = 1; n <= 7; n++) {
    await pageIs(n);
    if (n === 1) { await p.waitForFunction(() => document.querySelector('.is-arcs'), null, { timeout: 15000 }); await p.waitForTimeout(sing ? 900 : 3400); await shot('page1'); }
    /* the last phrase of the page is on: everything it tells about is there */
    await p.waitForFunction(() => { const s = document.querySelector('.tl-win').getAttribute('data-step').split('/'); return s[0] === s[1]; }, null, { timeout: 30000 });
    const v = await see(); seen[n] = v; ok(JSON.stringify(v) === JSON.stringify(want[n]), 'page ' + n + ': ' + JSON.stringify(v));
    /* as many fingers are up as things are named, and only then */
    ok(await p.evaluate(() => !!document.querySelector('.tl-hero.is-three')) === { 1: [5, 6, 7], 2: [6, 7], 3: [2, 6, 7], 4: [2, 6, 7], 5: [1, 6, 7], 6: [2, 6, 7], 7: [6, 7], 8: [6, 7], 9: [6, 7], 0: [6, 7] }[digit].includes(n), 'fingers on page ' + n);
    if (n > 1 && !(sing && n === 4)) { await p.waitForTimeout(n === 5 ? 900 : 650); await shot('page' + n); }
    if (n === 5) {
      const c = s => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.3]; }, s);
      const a = await c(digit === '1' ? '.tl-lamp .tl-hint' : '.tl-thing.is-ask'), z = digit === '1' ? a : await c('.tl-ghost.is-on');
      await p.waitForTimeout(1500); ok(await p.evaluate(() => document.querySelector('.tl-win').getAttribute('data-page')) === '5', 'did not wait for the child');
      if (sing) await p.waitForFunction(() => window.__t('Song.time() < 0'), null, { timeout: 9000 }); /* the song waits too */
      await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 5 }); await p.mouse.move(z[0], z[1], { steps: 5 }); await p.mouse.up();
    }
  }
  /* every part fits into the window */
  ok(await p.evaluate(() => window.__rows) <= 4, 'rows of verse: ' + await p.evaluate(() => window.__rows));
  await pageIs('draw'); await p.waitForTimeout(900); await shot('draw1');
  const fits = await p.evaluate(() => { const f = document.querySelector('.tl-field').getBoundingClientRect(), r = document.querySelector('.tl-pad').getBoundingClientRect(); return r.left >= f.left && r.right <= f.right && r.top >= f.top && r.bottom <= f.bottom; });
  ok(fits, 'the pad is cut off');
  /* a finger follows the dots of the digit from the top to the bottom */
  const dots = await p.evaluate(d => { const r = document.querySelector('.tl-pad').getBoundingClientRect(); return Write.trail(d).dots.map(q => [r.x + q[0] * r.width, r.y + q[1] * r.height]); }, digit);
  let left = dots.slice().sort((x, y) => x[1] - y[1] || x[0] - y[0]), cur = left.shift();
  await p.mouse.move(cur[0], cur[1]); await p.mouse.down();
  const isDone = () => p.evaluate(() => !!document.querySelector('.tl-pad.is-done'));
  /* the digit is written part by part; a line that leaves it is wiped off, and all begins anew; a touch beside the digit draws nothing */
  const board = await p.evaluate(() => { const r = document.querySelector('.tl-pad').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const ink = () => p.evaluate(() => { const c = document.querySelector('.tl-pad'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] > 222 && d[i + 2] > 110 && d[i + 3] > 200) n++; return n; });
  const order = left.slice(), start = cur, half = left.length >> 1; let wiped = false;
  while (left.length > 1) {
    if (left.length === half && !wiped) {
      wiped = true; const was = await ink(); await shot('draw-half'); ok(was > 50, 'nothing drawn ' + was);
      await p.mouse.move(board[0] + board[2] * 0.02, cur[1], { steps: 12 }); ok(await ink() < was / 4, 'the line that left the digit is still there: ' + was + ' ' + await ink());
      await p.mouse.move(cur[0], cur[1], { steps: 6 }); ok(await ink() < was / 4, 'the line goes on after it was wiped'); await p.mouse.up();
      await p.mouse.move(board[0] + board[2] * 0.03, board[1] + board[3] * 0.5); await p.mouse.down(); await p.mouse.move(cur[0], cur[1], { steps: 6 }); await p.mouse.up(); ok(await ink() < was / 4, 'drawn from beside the digit');
      await p.waitForTimeout(450); await shot('draw-wiped'); left = order.slice(); cur = start; await p.mouse.move(cur[0], cur[1]); await p.mouse.down();
    }
    left.sort((x, y) => Math.hypot(x[0] - cur[0], x[1] - cur[1]) - Math.hypot(y[0] - cur[0], y[1] - cur[1])); const to = left.shift(), jump = Math.hypot(to[0] - cur[0], to[1] - cur[1]) > board[2] * 0.1;
    if (jump) await p.mouse.up(); cur = to; await p.mouse.move(cur[0], cur[1], { steps: 2 }); if (jump) await p.mouse.down();
  }
  /* without the last dot it is not ready: not on lifting the finger, and not while the line only comes near */
  await p.mouse.up(); await p.waitForTimeout(200); ok(!await isDone(), 'taken without the last dot');
  const far = await p.evaluate(() => document.querySelector('.tl-pad').getBoundingClientRect().width) * 0.062, gap = Math.hypot(left[0][0] - cur[0], left[0][1] - cur[1]);
  await p.mouse.move(cur[0], cur[1]); await p.mouse.down(); await p.mouse.move(left[0][0] + (cur[0] - left[0][0]) * far / gap, left[0][1] + (cur[1] - left[0][1]) * far / gap, { steps: 8 });
  await p.waitForTimeout(150); ok(!await isDone(), 'taken before the line came to the last dot'); await p.mouse.move(left[0][0], left[0][1], { steps: 4 });
  await p.waitForTimeout(100); ok(await isDone(), 'not taken at the last dot'); await p.mouse.up(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('.tl-pad.is-done')), 'the drawn digit was not taken'); await shot('draw2');
  await p.waitForFunction(() => !document.querySelector('.tl-box'), null, { timeout: 15000 });
  if (!voiced || process.env.OWN) { ok(await p.evaluate(() => window.__said.length) === said0, 'the synthesizer reads the tale: ' + await p.evaluate(n => window.__said.slice(n, n + 3).join(' | '), said0)); await T('muted = false'); }
  ok(await T('P.signs["' + digit + '"].told') === 1, 'not counted as told'); ok(await T('S.phase') === 'start', 'phase ' + await T('S.phase'));

  /* the album: what was heard is open, the rest is dark */
  await p.click('#btn-tales'); await p.waitForTimeout(500); await shot('album');
  const cards = await p.evaluate(() => [[...document.querySelectorAll('[data-tale]')].map(b => b.getAttribute('data-tale')).join(), document.querySelectorAll('.tcard').length]);
  ok(cards[0] === 'sleep,' + digit && cards[1] === 11, 'album ' + JSON.stringify(cards));
  ok(await p.evaluate(() => { const g = document.querySelector('.tgrid'); return document.documentElement.scrollWidth <= innerWidth && g.scrollWidth <= g.clientWidth + 1; }), 'the album is wider than the screen');

  /* any page can be skipped, read again and closed */
  await p.click('[data-tale="' + digit + '"]'); await way(sing ? 'sing' : 'read'); for (let i = 0; i < 6; i++) { await p.waitForTimeout(120); await p.click('.tl-next'); }
  await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('.tl-win').getAttribute('data-page')) === '7', 'skipping'); await p.click('.tl-listen'); await p.waitForTimeout(300);
  await p.click('.tl-close'); await p.waitForTimeout(300); ok(!await p.$('.tl-box') && await p.$('.tgrid'), 'did not close into the album');
  if (sing) {
    ok(await T('Song.time()') < 0, 'the song goes on after closing');
    /* with the sound off the choice is the same, the sound can be turned on inside (3.19) */
    await T('muted = true'); await p.click('[data-tale="' + digit + '"]'); await p.waitForTimeout(400); ok(!!await p.$('.tl-pick') && !!await p.$('.tl-sound.is-silent'), 'no choice with the sound off');
    console.log(JSON.stringify({ lang, age, digit, way: 'sing', size: [width, height], errs, bad })); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
  }

  /* on the path: signs come first; a missed digit returns after another task, and the first path has no tale */
  await p.click('#btn-back'); await p.waitForTimeout(300);
  await T('P.signs = {}; P.tales = {}');
  /* every tale is for everyone from three years on, also on the first level, one after another */
  const row = await T('(function () { var a = [], keep = P.signs, d; P.signs = {}; while ((d = nextTale()) && a.length < 12) { a.push(d); signRec(d).told = 1; } P.signs = keep; return [S.level, a.join(), Tales.list(LANG).join()]; })()');
  ok(row[0] === 1 && row[1] === row[2] && row[1], 'the row of tales ' + JSON.stringify(row));
  /* the tasks about digits still follow the level: 4 comes on the second one at three, 6 on the second one at four */
  if (digit === '4' && age === '3' || digit === '6' && age === '4') { ok(await T('signSet(true).indexOf("' + digit + '")') < 0, 'the digit ' + digit + ' on the first level'); await T('smallRec().level = 2; chosenLevel = 2'); }
  await p.click('#btn-go'); await p.waitForTimeout(1200);
  ok(await T('S.flags.tAt') === -1, 'a tale on the very first path');
  const first = await T('S.task.sub'); ok(/^d/.test(first), 'first task ' + first); await shot('task-first');
  await T('S.task = signTask("dname", "' + digit + '"); showTask()'); await p.waitForTimeout(400); await shot('task-name');
  const q = await p.textContent('.question');
  const right = () => T('(function () { var b = [].filter.call(document.querySelectorAll(".answer"), function (x) { return x.getAttribute("data-v") === S.task.answer; })[0]; answer(b); })()');
  const next = async n => p.waitForFunction(n => window.__t('S.phase === "play" && S.done === ' + n + ' || S.phase === "tale" || S.phase === "won"'), n, { timeout: 30000 });
  await p.click('.answer:not([data-v="' + digit + '"])'); await next(1);
  ok(await T('S.task.key') !== 'dname:' + digit, 'the question came back at once');
  await T('S.task = signTask("lsame"); showTask()'); await p.waitForTimeout(300); await right();
  await p.waitForFunction(d => window.__t('S.phase === "play" && S.task.key === "dname:' + d + '"'), digit, { timeout: 20000 });
  /* a finished path brings the next tale one path nearer */
  await T('S.done = S.total; nextStep(run)'); await next(-1); ok(await T('P.tales.wait') === 0, 'wait after a path ' + await T('P.tales.wait'));
  /* the path of the tale: the digit that was missed goes first; closed early, it is not in the album and comes again later */
  const plan = await T('(function () { var a = []; for (var i = 0; i < 60; i++) { startGame(); a.push([S.flags.tAt, S.flags.bAt, S.flags.sAt]); } return [a, S.total]; })()');
  ok(plan[0].every(x => x[0] >= 2 && x[0] <= plan[1] - 2 && x[1] < 0 && x[2] < 0), 'places of the tale ' + JSON.stringify(plan));
  await T('S.done = S.flags.tAt; nextStep(run)'); await p.waitForSelector('.tl-box'); await p.waitForTimeout(400);
  ok(await p.$('.tl-win.is-d' + digit), 'not the tale about the missed digit'); await p.click('.tl-close'); await p.waitForTimeout(600);
  ok(await T('S.phase') === 'play' && !await T('taleHeard("' + digit + '")'), 'closed early'); ok([2, 3].includes(await T('P.tales.wait')), 'the next one in ' + await T('P.tales.wait'));
  ok(await T('(function () { startGame(); return S.flags.tAt; })()') === -1, 'two tales on neighbouring paths');
  ok(await T('(function () { var k = ST, w = P.tales.wait; ST = 3; P.tales.wait = 0; startGame(); var t = S.flags.tAt; ST = k; Tales.list(LANG).forEach(function (d) { signRec(d).told = 1; }); startGame(); var u = S.flags.tAt; P.tales.wait = w; return t === -1 && u === -1; })()'), 'a tale at five, or one already heard');
  await p.waitForTimeout(500);
  await T('S.task = signTask("lsame"); showTask()'); await p.waitForTimeout(400); await shot('task-letter');
  /* look-alike signs do not meet while they are new; every question has its answer once */
  const wrong = await T(`(function () { var out = [], keep = [ST, S.level, P.signs]; P.signs = {}; [1, 2].forEach(function (a) { ST = a; [1, 2, 3].forEach(function (l) { S.level = l; SIGN_SUBS.forEach(function (s) {
    if (little(l).looks.indexOf(s) < 0) return; for (var i = 0; i < 400; i++) { var t = signTask(s); if (t.options.length !== little(l).n || t.options.indexOf(t.answer) < 0 || t.options.some(function (x, j) { return t.options.indexOf(x) !== j || t.options.some(function (y) { return x !== y && signAlike(t.digit, x, y); }); })) { out.push(a + '.' + l + ' ' + t.key + ' ' + t.options); break; } }
  }); }); }); ST = keep[0]; S.level = keep[1]; P.signs = keep[2]; return out; })()`);
  ok(!wrong.length, 'signs: ' + wrong.join('; '));
  /* what is said about drawing the digit is in the narrator's own voice */
  { const old = await T('Tales.list(LANG).filter(function (d) { return Tales.voiced(d, LANG); }).reduce(function (a, d) { return a.concat(Tales.drawing(d, LANG), ruHe("Споём или почитаем?", "נָשִׁיר אוֹ נִקְרָא?")); }, []).filter(function (x) { return !MyVoice.plan(LANG, x); })'); ok(!old.length, 'the drawing is not recorded: ' + old.join(' | ')); }
  /* what the narrator says is in the list of recordings */
  const missing = process.env.VOICE ? await T('Tales.lines(LANG).concat([]).filter(function (x) { return !MyVoice.plan(LANG, x); })') : [];
  ok(!missing.length, 'not recorded: ' + missing.join(' | '));
  console.log(JSON.stringify({ lang, age, digit, size: [width, height], errs, bad, first, q, said: (await p.evaluate(() => window.__said.length)) }));
  await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
