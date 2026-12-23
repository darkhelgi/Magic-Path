const { chromium } = require('playwright');
const F = process.argv[2], OUT = 'out/c', MOCK = 'http://localhost:5577';
const log = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  async function dev(seed, lang, w = 1280, h = 800) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
    await p.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; }, MOCK);
    await p.goto(/^(https?|file):/.test(F) ? F : 'file://' + require('path').resolve(F)); await p.waitForTimeout(1500);
    await p.evaluate(s => ZLS.setItem('zl-players', JSON.stringify(s)), seed);
    await p.reload(); await p.waitForTimeout(2000);
    if (lang === 'he') { await p.click('#btn-lang'); await p.waitForTimeout(2000); }
    return p;
  }
  async function openParents(p) {
    const q = await p.$('#btn-parents'); const r = await q.boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(5600); await p.mouse.up(); await p.waitForTimeout(600);
    await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter'); await p.waitForTimeout(800); await p.click('#ptab-family');
  }
  const fam = (pid, cur) => ({ current: cur || '', parents: [{ id: pid, name: 'Олег', pin: '1234' }], parent: pid, players: [], data: {} });
  // device A: two kids
  const A0 = fam('f1', 'a');
  A0.players = [{ id: 'a', name: 'Мия', born: '2019-03', parent: 'f1' }, { id: 'b', name: 'Кфир', born: '2023-01', parent: 'f1' }];
  A0.data = { a: { lang: 'ru', stars: 25, days: { '2026-12-01': { n: 1, r: 300, w: 3, ms: 1 } }, rankSeen: 7 }, b: { lang: 'ru', stars: 2, days: { '2026-12-01': { n: 1, r: 12, w: 0, ms: 1 } }, rankSeen: 1 } };
  const A = await dev(A0);
  await openParents(A);
  await A.fill('#cloud-mail', 'parent@example.com'); await A.fill('#cloud-pass', 'secret77');
  await A.click('#cloud-new'); await A.waitForTimeout(1500);
  await A.$eval('#cloudbox', e => e.scrollIntoView());
  log('A after signup:', await A.textContent('#cloud-msg'));
  await A.check('[data-share="a"]'); await A.waitForTimeout(1200);
  await A.fill('[data-rname="b"]', 'Кфирчик'); await A.dispatchEvent('[data-rname="b"]', 'change'); await A.waitForTimeout(1200);
  await A.check('[data-share="b"]'); await A.waitForTimeout(1200);
  await A.$eval('#cloudbox', e => e.scrollIntoView());
  await A.screenshot({ path: OUT + '-A-parents.png' });
  log('A msg:', await A.textContent('#cloud-msg'));
  // device C: another family, a child with the same name
  const C0 = fam('f9', 'z'); C0.players = [{ id: 'z', name: 'мия', born: '2019-05', parent: 'f9' }]; C0.data = { z: { lang: 'ru', stars: 40, days: { d: { r: 900 } } } };
  const C = await dev(C0);
  await openParents(C);
  await C.fill('#cloud-mail', 'other@example.com'); await C.fill('#cloud-pass', 'secret88'); await C.click('#cloud-new'); await C.waitForTimeout(1500);
  await C.check('[data-share="z"]'); await C.waitForTimeout(1500);
  log('C name-taken msg:', await C.textContent('#cloud-msg'), 'checked:', await C.isChecked('[data-share="z"]'));
  await C.fill('[data-rname="z"]', 'Мия Ц'); await C.dispatchEvent('[data-rname="z"]', 'change'); await C.waitForTimeout(1200);
  await C.check('[data-share="z"]'); await C.waitForTimeout(1500);
  log('C after rename:', await C.textContent('#cloud-msg'));
  // device B: same family on a new tablet, no children yet
  const B = await dev(fam('f2'));
  await B.screenshot({ path: OUT + '-B-who.png' });
  await B.click('#btn-cloudkids'); await B.waitForTimeout(600);
  await B.fill('#make-name', 'Олег'); await B.fill('#make-pin', '4321'); await B.press('#make-pin', 'Enter'); await B.waitForTimeout(800);
  await B.fill('#cloud-mail', 'parent@example.com'); await B.fill('#cloud-pass', 'wrong-pass'); await B.click('#cloud-in'); await B.waitForTimeout(1200);
  log('B wrong pass:', await B.textContent('#cloud-msg'));
  await B.fill('#cloud-pass', 'secret77'); await B.click('#cloud-in'); await B.waitForTimeout(2000);
  log('B after sign-in:', await B.textContent('#cloud-msg'));
  await B.click('#btn-parents-close'); await B.waitForTimeout(800); await B.screenshot({ path: OUT + '-B-after.png' });
  log('B kids:', await B.evaluate(() => JSON.parse(ZLS.getItem('zl-players')).players.map(q => q.name + ':' + q.parent + ':' + (q.share ? 'share' : ''))));
  // the world tab on device A, stage 4 and stage 1, Russian; then Hebrew on B
  await A.click('#btn-parents-close'); await A.waitForTimeout(800);
  await A.click('#btn-rating'); await A.waitForTimeout(1200);
  await A.screenshot({ path: OUT + '-A-family.png' });
  await A.click('[data-btab="world"]'); await A.waitForTimeout(2000);
  await A.screenshot({ path: OUT + '-A-world4.png', fullPage: true });
  await A.click('[data-wstage="1"]'); await A.waitForTimeout(1500);
  await A.screenshot({ path: OUT + '-A-world1.png' });
  const H = await dev(A0, 'he', 800, 1280);
  await H.click('#btn-rating'); await H.waitForTimeout(1000); await H.click('[data-btab="world"]'); await H.waitForTimeout(2000);
  await H.screenshot({ path: OUT + '-H-world.png' });
  log('H cyrillic visible:', await H.evaluate(() => Array.from(document.querySelectorAll('#panel *')).filter(e => e.children.length === 0 && /[А-Яа-яЁё]/.test(e.textContent)).map(e => e.textContent.slice(0, 40)).slice(0, 10)));
  // offline: point at a dead port
  const O = await b.newContext(); const op = await O.newPage();
  await op.addInitScript(() => { window.TROPINKA_CLOUD_URL = 'http://localhost:1'; });
  await op.goto(/^(https?|file):/.test(F) ? F : 'file://' + require('path').resolve(F)); await op.waitForTimeout(1500);
  await op.evaluate(s => ZLS.setItem('zl-players', JSON.stringify(s)), A0); await op.reload(); await op.waitForTimeout(2000);
  await op.click('#btn-rating'); await op.waitForTimeout(800); await op.click('[data-btab="world"]'); await op.waitForTimeout(2500);
  log('offline:', await op.textContent('#world-list'));
  for (const [n, p] of [['A', A], ['B', B], ['C', C], ['H', H], ['O', op]]) log('errors', n, p.errs || []);
  await b.close();
})();
