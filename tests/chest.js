// The chest at the end of a path (2.96): a new thing after four mistakes or fewer, half the time three wands after more, never wands
// on two paths in a row, and wands when everything is found. A hat or a thing for the hand is drawn by itself, without the hero.
// node tests/chest.js dist/index.html ru|he [shots/chest]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = "  if (hot && hot.ready) hot.ready(boot);";
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chest-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } });
  const errs = [], bad = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300)));
  const ok = (c, m) => { if (!c) bad.push(m); };
  await p.addInitScript(() => { window.__said = []; const S = window.speechSynthesis; if (S) S.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onstart && u.onstart({}); u.onend && u.onend({}); }, 20); }; });
  await p.goto('file://' + tmp); await p.waitForTimeout(2000);
  const T = c => p.evaluate(c => window.__t(c), c);
  if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
  await require('./parent')(p);
  await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
  await p.click('[data-age="6"]'); await p.waitForTimeout(600);
  await p.evaluate(() => localStorage.setItem('zl-myvoice', 'off'));
  /* the end of a path with this many mistakes, by the game's own finish() */
  const walk = async (errors, right = 12) => {
    await T(`(function () { window.__said = []; startGame(); run++; S.level = 1; S.right = ${right}; S.errors = ${errors}; finish(run); })()`);
    await p.waitForFunction(() => window.__t("S.phase === 'won' || S.phase === 'lost'"), null, { timeout: 8000 });
    return T(`({ phase: S.phase, found: S.found, got: S.wands, wands: P.wands, owned: P.rig.owned.length, pic: !!document.getElementById('end-prize'), icons: document.querySelectorAll('.prize svg').length })`);
  };
  const shot = async n => { if (out) { await p.waitForTimeout(1200); await p.screenshot({ path: `${out}-${lang}-${n}.png` }); } };
  await T('window.TROPINKA_WANDS_P = 1');
  let r = await walk(4);
  ok(r.phase === 'won' && r.found && r.got === 0 && r.wands === 0 && r.owned === 5 && r.pic, 'four mistakes still bring a thing: ' + JSON.stringify(r));
  await shot('thing');
  r = await walk(5);
  ok(r.phase === 'won' && !r.found && r.got === 3 && r.wands === 3 && r.owned === 5 && !r.pic && r.icons >= 4, 'five mistakes bring three wands: ' + JSON.stringify(r));
  await p.waitForTimeout(1500);
  const said = (await p.evaluate(() => window.__said)).join(' ');
  ok(/3/.test(said) && !/золотая звезда|כּוֹכַב זָהָב/.test(said), 'the wands are said: ' + said);
  await shot('wands');
  r = await walk(6);
  ok(r.found && r.got === 0 && r.wands === 3 && r.owned === 6, 'never wands twice in a row: ' + JSON.stringify(r));
  r = await walk(6);
  ok(!r.found && r.wands === 6, 'wands again after a thing: ' + JSON.stringify(r));
  await T('window.TROPINKA_WANDS_P = 0');
  r = await walk(6); ok(r.found && r.owned === 7, 'with no luck for wands it is a thing: ' + JSON.stringify(r));
  r = await walk(14, 12); ok(r.phase === 'lost' && r.got === 3 && r.wands === 9, 'a lost path gives three wands as before: ' + JSON.stringify(r));
  await T('delete window.TROPINKA_WANDS_P');
  const share = await T(`(function () { var n = 0, i; S.errors = 5; P.chest = { w: 0 }; for (i = 0; i < 4000; i++) if (!chestThing()) n++; return n / 4000; })()`);
  ok(share > 0.45 && share < 0.55, 'about half: ' + share);
  ok(await T(`(function () { S.errors = 4; for (var i = 0; i < 500; i++) if (!chestThing()) return false; return true; })()`), 'four mistakes never lose the thing');
  /* the note about the last chest survives saving */
  ok(await T(`clean(JSON.parse(JSON.stringify(Object.assign({}, P, { chest: { w: 1 } }))), LANG).chest.w === 1`), 'chest is saved');
  await T(`P.rig.owned = P.rig.owned.concat(rigLeft().map(function (q) { return q.id; })), 0`);
  r = await walk(0); ok(!r.found && r.got === 3, 'everything found: wands instead of an empty chest: ' + JSON.stringify(r));
  /* a find on the path: 5% without help, with a helper in the hand more, never above 10% */
  for (const [id, all] of [['', 0], ['sword', 0], ['lantern', 7], ['torch', 7], ['crystal', 7], ['compass', 8], ['map', 8], ['magnifier', 10], ['spyglass', 10]]) {
    const h = await T(`(Hero.Paint.rigEq().prop = '${id}', { all: Math.round((LUCK_CHANCE + luckBonus()) * 100), line: helpLine(), name: '${id}' ? rigName('${id}') : '' })`);
    ok(h.all === (all || 5) && (all ? h.line.includes(`5% → ${all}%`) && h.line.includes(h.name) : !/%/.test(h.line)), 'chance of a find with ' + id + ': ' + JSON.stringify(h));
  }
  /* the narrator has a recording for the name and the short word of every thing for the hand; the presents of the holidays are checked in holidays.js */
  const mute = await T(`Hero.Paint.meta('rg_rig').props.filter(function (q) { return !q.day; }).reduce(function (o, q) { [rigName(q.id), readWord({ id: q.id, name: q.name })].forEach(function (w) { if (!MyVoice.plan(LANG, w)) o.push(w); }); return o; }, [])`);
  ok(!mute.length, 'no recording for: ' + mute);
  /* every hat and thing alone: a picture of its own for a boy and a girl, no hero in it */
  for (const g of ['boy', 'girl']) {
    await T(`P.hero.gender = '${g}', P.rig.owned = RIG_START.slice(), 0`);
    const miss = await T(`rigLeft().filter(function (q) { return q.slot !== 'outfit' && !thingKey(q); }).map(function (q) { return q.id; })`);
    ok(!miss.length, g + ': no picture of its own for ' + miss);
    await T(`P.rig.owned = P.rig.owned.concat(rigLeft().map(function (q) { return q.id; })), S.found = null, 0`);
    for (const tab of ['look', 'gear']) {
      await T(`heroTab = '${tab}', renderHero(), 0`); await p.waitForTimeout(2600);
      const st = await p.$$eval('.pick[data-slot="hat"], .pick[data-slot="prop"]', a => a.map(e => { const c = e.querySelector('canvas'); let ink = 0;
        if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) ink++; }
        return { id: e.getAttribute('data-id'), alone: !!(c && c.getAttribute('data-thing')), none: !!e.querySelector('.pnone'), ink: c ? ink / c.width / c.height : 0 }; }));
      ok(st.length === (tab === 'look' ? 5 : 51), g + ' ' + tab + ': tiles ' + st.length);
      st.forEach(q => ok(q.id ? q.alone && q.ink > 0.03 && q.ink < 0.85 : q.none, g + ' ' + JSON.stringify(q)));
      if (tab === 'look') await p.evaluate(() => { document.querySelector('.hblock').scrollTop = 9999; });
      await shot(g + '-' + tab);
    }
    await p.click('.pick[data-slot="prop"][data-id="sword"]'); await p.waitForTimeout(300);
    ok(await T("Hero.Paint.rigEq().prop === 'sword'"), 'a tap on the thing puts it in the hand');
    await p.click('.pick[data-slot="prop"][data-id=""]'); await p.waitForTimeout(300);
    ok(await T("!Hero.Paint.rigEq().prop"), 'the empty tile takes it off');
  }
  /* the prize of the mini-games and of balloons shows the thing alone as well */
  await T(`(function () { P.rig.owned = RIG_START.slice(); var w = thingPrize(), d = document.createElement('div'); d.id = 'tp'; d.style.cssText = 'position:fixed;z-index:99;left:0;top:0;background:#fff3c9;color:#3b2412'; d.innerHTML = w.html; document.body.appendChild(d); w.paint(d); })()`);
  await p.waitForTimeout(1200);
  ok(await p.evaluate(() => { const c = document.querySelector('#tp canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true; }), 'the prize is drawn');
  ok(!errs.length, 'errors: ' + errs.join(' | '));
  console.log(bad.length ? 'BAD\n' + bad.join('\n') : 'ok ' + lang);
  await b.close(); fs.rmSync(dir, { recursive: true, force: true });
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
