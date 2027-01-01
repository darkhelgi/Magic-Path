// What is kept from the balloon games (3.20): right and wrong taps per sign, which sign was taken for it, the spoken result,
// the mixed-up pair coming back together, and the parents' page.
// node tests/pops.js dist/index.html ru|he [shots/pops]
const { chromium } = require('playwright');
(async () => {
  const [file, lang, out] = process.argv.slice(2), he = lang === 'he', bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const A = he ? 'מ' : 'М', B = he ? 'ת' : 'Л';
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  await p.context().route(/supabase\.co/, r => r.abort());
  await p.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('off in the test'));
    window.TROPINKA_BALLOONS_P = 1; window.__said = [];
    const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); };
  });
  await p.goto('file://' + require('path').resolve(file)); await p.waitForSelector('#acc-new');
  const seed = () => p.evaluate(([lang, A, B]) => {
    localStorage.setItem('zl-myvoice', 'off');
    const born = (new Date().getFullYear() - 6) + '-01';
    ZLS.setItem('zl-lang', lang);
    ZLS.setItem('zl-players', JSON.stringify({ current: 'a', parent: 'f', parents: [{ id: 'f', name: 'Папа', pin: '1234' }], players: [{ id: 'a', name: 'Anna', parent: 'f', born }],
      data: { a: { lang, stars: 9, level: 5, passed: { 1: 9, 2: 9, 3: 9, 4: 9 }, rankSeen: 9, tally: { [A]: [9, 0] },
        pops: { [A]: { r: 18, w: 4, x: { [B]: 3 }, m: { [B]: 3 } }, [B]: { r: 9, w: 1, x: { [A]: 1 }, m: {} }, 6: { r: 10, w: 2, x: { 9: 2 }, m: {} } } } } }));
  }, [lang, A, B]);
  for (let i = 0; i < 6; i++) { await seed(); await p.waitForTimeout(1000); await p.reload(); await p.waitForSelector('#btn-parents', { state: 'visible' }); await p.waitForTimeout(500); if (await p.evaluate(() => /Anna/.test(ZLS.getItem('zl-players')))) break; }
  /* the pair is drawn together: B is the commonest wrong balloon when A is asked, and A when B is */
  const drawn = await p.evaluate(([A, B]) => {
    const n = {}, w = { [A]: {}, [B]: {} };
    for (let i = 0; i < 1500; i++) {
      const g = window.__tropinkaBalloonGame(); n[g.key] = (n[g.key] | 0) + 1;
      if (w[g.key]) for (let k = 0; k < 10; k++) { const q = g.make(false).key; w[g.key][q] = (w[g.key][q] | 0) + 1; }
    }
    const share = (a, c) => { const t = Object.values(w[a]).reduce((x, y) => x + y, 0); return t ? Math.round(100 * (w[a][c] | 0) / t) : null; };
    return { [A]: n[A] | 0, [B]: n[B] | 0, ofA: share(A, B), ofB: share(B, A) };
  }, [A, B]);
  ok(drawn[A] > 200 && drawn[B] > 200, 'the mixed letters are asked seldom'); ok(drawn.ofA >= 40 && drawn.ofB >= 40, 'the pair does not meet');
  /* the recorded voice has every result */
  const holes = await p.evaluate(() => { const r = []; for (let a = 1; a <= 20; a++) for (let e = 0; e <= 20; e++) { const t = window.__tropinkaScoreLine(a, e); if (!MyVoice.plan(LANG, t)) r.push(t); } return r; });
  ok(!holes.length, 'no recording: ' + holes.length + ' ' + holes[0]);
  /* one real game: a wrong tap, then all the right ones */
  const res = await p.evaluate(() => { window.__done = null; window.__key = null; const o = Balloons.open; Balloons.open = q => { const m = q.make; q.make = x => { const i = m(x); if (x) window.__key = i.key; else window.__bad = i.key; return i; }; return o(q).then(r => { window.__done = r; return r; }); };
    return (JSON.parse(ZLS.getItem('zl-players')).data.a.pops || {}); });
  ok(res[A] && res[A].r === 18, 'the record was not kept on load');
  const at = sel => p.evaluate(sel => {
    const f = document.querySelector('.bl-field'); if (!f) return null; const fr = f.getBoundingClientRect(), mid = e => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height * .43, q.width]; };
    const all = Array.from(document.querySelectorAll('.balloon:not(.is-pop)'));
    const e = all.find(e => { const m = mid(e); return e.matches(sel) && m[1] > fr.top + 40 && m[1] < fr.bottom - 40 && all.every(o => o === e || Math.hypot(mid(o)[0] - m[0], mid(o)[1] - m[1]) > m[2] * .7); });
    return e ? mid(e) : null;
  }, sel);
  const running = p.evaluate(() => window.__tropinkaRunBalloons());
  await p.waitForSelector('.bl-field');
  let wrong = 0;
  for (let i = 0; i < 600 && !(await p.$('.bl-end')); i++) {
    const m = await at(wrong < 1 ? '.balloon:not([data-ok])' : '.balloon[data-ok]');
    if (m) { await p.mouse.click(m[0], m[1]); if (wrong < 1) wrong++; }
    await p.waitForTimeout(60);
  }
  ok(!!await p.$('.bl-end'), 'the game did not end');
  const card = await p.$eval('.bl-end', e => e.textContent).catch(() => ''), said = (await p.evaluate(() => window.__said)).slice(-1)[0] || '';
  if (out) await p.screenshot({ path: out + '-end-' + lang + '.png' });
  await p.click('.bl-next'); await running; await p.waitForTimeout(400);
  const end = await p.evaluate(() => ({ r: window.__done, key: window.__key, pops: JSON.parse(ZLS.getItem('zl-players')).data.a.pops }));
  const was = res[end.key] || { r: 0, w: 0, x: {} }, now = end.pops[end.key];
  ok(end.r.missed === 1 && now && now.r === was.r + end.r.popped && now.w === was.w + 1, 'taps were not kept ' + JSON.stringify([end.r, was, now]));
  const took = Object.keys(end.r.wrong)[0]; ok(took && now.x[took] === ((was.x || {})[took] | 0) + 1, 'the taken sign was not kept');
  ok(card.includes(String(end.r.popped)) && card.includes('1') && said.length > 5, 'the result is not told: ' + card + ' / ' + said);
  /* the parents' page */
  await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible', timeout: 9000 }); await p.mouse.up();
  await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter'); await p.waitForSelector('#ptab-main');
  const main = await p.$eval('#ppanel-main', e => e.textContent);
  ok(/В шариках путает|בבלונים יש בלבול/.test(main) && main.includes(A) && main.includes(B), 'no pair on the first tab');
  if (out) await p.screenshot({ path: out + '-main-' + lang + '.png', fullPage: true });
  await p.click('#ptab-progress'); await p.click('[data-fold="pops"] > summary'); await p.waitForTimeout(300);
  const list = await p.$eval('[data-fold="pops"]', e => e.textContent);
  ok(/путает с|מתבלבל עם/.test(list) && !/undefined|NaN|\[object/.test(list + main), 'the list of signs');
  if (out) await (await p.$('[data-fold="pops"]')).screenshot({ path: out + '-list-' + lang + '.png' });
  console.log(JSON.stringify({ errs, bad, drawn, card, said, key: end.key, now }));
  await b.close();
  process.exit(errs.length || bad.length ? 1 : 0);
})();
