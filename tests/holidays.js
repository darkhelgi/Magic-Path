// Holidays (3.26): every date counted again from the Hebrew calendar, then each holiday in the game itself.
// node tests/holidays.js dist/index.html ru|he [shots/holidays]
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [file, lang, out] = process.argv.slice(2);
  const html = fs.readFileSync(file, 'utf8'), mark = "  if (hot && hot.ready) hot.ready(boot);";
  if (html.split(mark).length !== 2) throw new Error('hook place not found');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'holidays-')), tmp = path.join(dir, 'index.html');
  fs.writeFileSync(tmp, html.replace(mark, () => '  window.__t = function (c) { return eval(c); };\n' + mark));
  const bad = [], errs = [], ok = (c, m) => { if (!c) bad.push(m); };
  const mons = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/art/monsters.json'), 'utf8')).data;
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const open = async (holiday, age) => {
    const c = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 } }), p = await c.newPage();
    p.on('pageerror', e => errs.push(holiday + ': ' + String(e).slice(0, 300)));
    await p.addInitScript(h => {
      window.TROPINKA_HOLIDAY = h; window.TROPINKA_BALLOONS_P = 0; window.TROPINKA_SCALES_P = 0; window.__said = [];
      const s = window.speechSynthesis; if (s) s.speak = u => { window.__said.push(u.text); setTimeout(() => { u.onend && u.onend({}); }, 20); };
    }, holiday);
    await p.goto('file://' + tmp); await p.waitForTimeout(2000);
    if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(1500); }
    await require('./parent')(p);
    await p.fill('#new-name', 'K'); await p.click('#new-player .go'); await p.waitForTimeout(400);
    await p.click(`[data-age="${age || 6}"]`); await p.waitForTimeout(600);
    await p.evaluate(() => localStorage.setItem('zl-myvoice', 'off'));
    p.T = s => p.evaluate(s => window.__t(s), s);
    p.shot = async n => { if (out) await p.screenshot({ path: `${out}-${lang}-${n}.png` }); };
    return p;
  };
  /* ---------- the days ---------- */
  const days = async () => {
    const p = await open('none'), D = await p.T('Holidays.DAYS');
    const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const md = t => new Date(t).toISOString().slice(5, 10);
    for (const y of Object.keys(D)) {
      const want = [];
      for (let t = Date.UTC(y, 0, 1); t < Date.UTC(+y + 1, 0, 1); t += 864e5) {
        const q = fmt.formatToParts(t), d = +q.find(x => x.type === 'day').value, m = q.find(x => x.type === 'month').value, w = new Date(t).getUTCDay();
        if (d === 14 && (m === 'Adar' || m === 'Adar II')) want[0] = md(t);
        if (d === 5 && m === 'Iyar') want[1] = md(t + ({ 5: -1, 6: -2, 1: 1 }[w] || 0) * 864e5); /* Friday and Saturday: Thursday; Monday: Tuesday */
        if (d === 25 && m === 'Kislev') want[2] = md(t);
      }
      ok(want.join() === D[y].join(), `dates of ${y}: ${D[y]}, by the calendar ${want}`);
    }
    ok(Object.keys(D).length === 21 && D[2046], 'the days are written down until 2046');
    const at = async s => (await p.T(`Holidays.at(new Date(${s})).join()`));
    for (const [when, want] of [['2026,11,27,12', ''], ['2026,11,28,0', 'newyear'], ['2027,0,3,23,59', 'newyear'], ['2027,0,4,0', ''],
      ['2027,2,22,15,59', ''], ['2027,2,22,16', 'purim'], ['2027,2,24,23', 'purim'], ['2027,2,25,0', ''],
      ['2027,4,11,19,59', ''], ['2027,4,11,20', 'independence'], ['2027,4,12,23', 'independence'], ['2027,4,13,0', ''],
      ['2027,11,24,16', 'hanukkah'], ['2027,11,30,12', 'newyear,hanukkah'], ['2028,0,1,23', 'newyear,hanukkah'], ['2028,0,2,0', 'newyear'], ['2060,5,1', '']])
      ok(await at(when) === want, `at ${when}: "${await at(when)}", not "${want}"`);
    ok(await p.T('Holidays.list().length') === 0, 'holiday=none shows none');
    await p.T("startGame('forest')"); await p.waitForTimeout(800);
    ok(!await p.$('#gift-ok'), 'no flag on a common day');
    ok(await p.T("!rigLeft().some(function (q) { return q.id === 'flag_il'; })"), 'the flag never comes from a chest');
  };
  /* ---------- the dreidel: counts what is drawn in front of the path ---------- */
  const hanukkah = async () => {
    const p = await open('hanukkah');
    const r = await p.evaluate(async rtl => {
      const c = document.createElement('canvas'); c.width = 600; c.height = 200; const g = c.getContext('2d'), v = { W: 600, H: 200, k: 0, rtl, path: 1, cam: 0, world: 600, y: () => 120 }, seen = [];
      for (let t = 0; t < 60 && !Holidays.art(); t++) await new Promise(f => setTimeout(f, 50));
      for (let round = 0; round < 2; round++) for (let t = 0; t < 24; t += 1) {
        v.time = t; g.clearRect(0, 0, 600, 200); Holidays.over(g, v);
        if (!round) { await new Promise(f => setTimeout(f, 8)); continue; }
        const d = g.getImageData(0, 0, 600, 200).data; let n = 0, x = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) { n++; x += (i >> 2) % 600; }
        seen.push(n ? Math.round(x / n) : -1);
      }
      return seen;
    }, lang === 'he');
    const on = r.filter(x => x >= 0);
    ok(on.length >= 9 && on.length < 22, 'the dreidel comes and goes: ' + r);
    ok(on[1] > on[5] && on[5] > on[8], 'it rolls to the traveller: ' + on);
    await p.T("startGame('forest')"); await p.waitForTimeout(7500); await p.shot('hanukkah');
  };
  /* ---------- the snow ---------- */
  const newyear = async () => {
    const p = await open('newyear');
    const kinds = await p.T("(function () { var o = {}; for (var i = 0; i < 60; i++) o[newWoods().kind] = 1; return Object.keys(o).sort().join(); })()");
    ok(kinds === 'forest,mountain', 'no caves are chosen while it snows: ' + kinds);
    const light = async () => p.evaluate(() => { const c = document.querySelector('#forest canvas') || document.querySelector('canvas#forest'), g = document.createElement('canvas'); g.width = 128; g.height = 32; const x = g.getContext('2d'); x.drawImage(c, 0, 0, 128, 32); const d = x.getImageData(0, 24, 128, 7).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.min(d[i], d[i + 1], d[i + 2]); return Math.round(s / d.length * 4); });
    for (const k of ['forest', 'mountain']) {
      await p.evaluate(() => { window.TROPINKA_HOLIDAY = 'newyear'; }); await p.T(`startGame('${k}')`); await p.waitForTimeout(2500);
      const a = await light(); await p.shot('newyear-' + k);
      await p.evaluate(() => { window.TROPINKA_HOLIDAY = 'none'; }); await p.waitForTimeout(400);
      const z = await light(); ok(a > z + 40, `${k}: the ground is white, ${a} against ${z}`);
    }
  };
  /* ---------- the costumes ---------- */
  const purim = async () => {
    const p = await open('purim');
    const r = await p.evaluate(async M => {
      const keys = ['b_forest', 'b_cave', 'b_mountain'], out = []; for (let i = 0; i < 50; i++) keys.push('m' + String(i).padStart(2, '0'));
      for (let t = 0; t < 60 && !Holidays.art(); t++) await new Promise(f => setTimeout(f, 50));
      for (const k of keys) for (const s of 'sbc') {
        const v = M[k + s], im = new Image(); im.src = Array.isArray(v) ? v[0] : v; await im.decode();
        let d; for (let t = 0; t < 40 && !(d = Holidays.dress(k, s, im)); t++) await new Promise(f => setTimeout(f, 25));
        if (!d) { out.push(k + s + ' has no costume'); continue; }
        const g = d.c.getContext('2d'), top = g.getImageData(0, 0, d.c.width, 2).data; let cut = 0, more = 0; for (let i = 3; i < top.length; i += 4) if (top[i] > 40) cut++;
        const plain = document.createElement('canvas'); plain.width = d.c.width; plain.height = d.c.height; const h = plain.getContext('2d'); h.drawImage(im, d.x, d.y);
        const A = g.getImageData(0, 0, d.c.width, d.c.height).data, B = h.getImageData(0, 0, d.c.width, d.c.height).data; for (let i = 0; i < A.length; i += 4) if (A[i + 3] > 200 && Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) more++;
        if (cut) out.push(k + s + ': the hat is cut off'); if (more < 3000) out.push(k + s + ': no hat to be seen, ' + more);
      }
      return out;
    }, mons);
    ok(!r.length, 'costumes: ' + r.join('; '));
    await p.T("startGame('forest')"); await p.waitForTimeout(1500); await p.T('meetMonster(run)'); await p.waitForTimeout(3500); await p.shot('purim');
  };
  /* ---------- the flag and the train ---------- */
  const independence = async () => {
    const p = await open('independence'), year = new Date().getFullYear();
    await p.T("startGame('forest')"); await p.waitForSelector('#gift-ok', { timeout: 6000 }); await p.waitForTimeout(900); await p.shot('flag');
    const card = await p.$eval('.findbox', e => e.textContent), ink = await p.evaluate(() => { const c = document.getElementById('find-pic'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 2] > 130 && d[i] < 60) n++; return n; });
    ok(lang === 'he' ? /עַצְמָאוּת/.test(card) && /דֶּגֶל יִשְׂרָאֵל/.test(card) && !/[а-я]/i.test(card) : /С Днём независимости!/.test(card) && /Флаг Израиля/.test(card), 'the card: ' + card);
    ok(ink > 500, 'blue on the picture of the flag: ' + ink);
    ok(await p.T("Hero.Paint.rigEq().prop") === 'flag_il' && await p.T('P.gift.flag') === year, 'the flag is in the hand, the year is kept');
    const game = await p.T("S.flags.game ? S.flags.game.test : ''"); ok(!game || game === 'TROPINKA_STATION_P', 'the game of this day is the station: ' + game);
    await p.click('#gift-ok'); await p.waitForTimeout(700); ok(!await p.$('.findbox') && await p.$('#panel button'), 'the path goes on');
    await p.T("startGame('forest')"); await p.waitForTimeout(1200); ok(!await p.$('#gift-ok'), 'the flag comes once');
    const kept = await p.evaluate(() => Object.keys(localStorage).some(k => /"gift":\{"flag":\d{4}\}/.test(localStorage.getItem(k) || ''))); ok(kept, 'the gift is saved');
    for (const t of ['3:00', '7:40']) {
      await p.evaluate(() => { const o = Station.open; if (!window.__o) { window.__o = 1; Station.open = q => { window.__q = q.puzzle; return o(q); }; } });
      await p.T(`(runStation(Station.at('${t}')), 0)`); await p.waitForSelector('.st-clock', { timeout: 6000 });
      const q = await p.evaluate(() => __q), n = ((q.t - q.start) % 720 + 720) % 720; await p.focus('.st-clock');
      for (let i = 0; i < Math.floor(n / 60); i++) await p.keyboard.press('ArrowUp');
      for (let i = 0; i < n % 60 / q.snap; i++) await p.keyboard.press('ArrowRight');
      await p.click('.st-ready'); await p.waitForTimeout(2400);
      const parts = await p.$$eval('use', l => l.map(e => e.getAttribute('href')).filter(h => /engine|car\d/.test(h)));
      ok(parts.length > 2 && parts.every(h => /^#st-p-i-/.test(h)), t + ': the train of the day: ' + parts); await p.shot('train-' + t.replace(':', ''));
      await p.click('.sc-close'); await p.waitForTimeout(500);
    }
    await p.evaluate(() => { window.TROPINKA_HOLIDAY = 'none'; }); await p.T("(runStation(Station.at('3:00')), 0)"); await p.waitForSelector('.st-clock');
    ok(!await p.$$eval('defs image', l => l.some(e => /^st-p-i-/.test(e.id))), 'on another day the blue train stays at home');
    const mute = await p.T(`[${lang === 'he' ? "'יוֹם עַצְמָאוּת שָׂמֵחַ!'" : "'С Днём независимости!'"}, rigName('flag_il')].filter(function (w) { return !MyVoice.plan(LANG, w); })`);
    ok(!mute.length, 'no recording for: ' + mute.join(' | '));
  };
  const run = (n, f) => f().catch(e => bad.push(n + ': ' + String(e).slice(0, 300)));
  await Promise.all([run('days', days), run('hanukkah', hanukkah), run('newyear', newyear), run('purim', purim), run('independence', independence)]);
  await b.close(); fs.rmSync(dir, { recursive: true, force: true });
  errs.forEach(e => bad.push('error: ' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : `holidays ${lang}: all good`);
  process.exit(bad.length ? 1 : 0);
})();
