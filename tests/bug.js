// «Сообщить об ошибке» end to end against a local PostgreSQL with the real schema.sql: the button in the game, the picture,
// what the report holds and does not hold, the list in admin.html, and the way out without a connection.
//   createdb tropinka_bugs_test   (fresh, empty)
//   python tools/build.py && node tests/bug.js dist/index.html dist/admin.html ru shots/bug      (or he)
const { chromium } = require('playwright'); const { execFileSync, spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const [GAME = 'dist/index.html', ADMIN = 'dist/admin.html', LANG = 'ru', OUT = 'shots/bug'] = process.argv.slice(2);
const DB = process.env.BUG_DB || 'tropinka_bugs_test', PORT = +process.env.PORT || 5579, URL = 'http://localhost:' + PORT;
const psql = (...a) => execFileSync('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', DB, ...a], { encoding: 'utf8' }).trim();
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const KID = LANG === 'he' ? 'נועה' : 'Златослава', MAIL = 'secret.parent@example.com';
(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  psql('-c', require('./pg_stub')); const schema = path.join(__dirname, '..', 'supabase', 'schema.sql'); psql('-f', schema); psql('-f', schema);
  psql('-c', "insert into public.tropinka_admins values ('admin@example.com') on conflict do nothing; delete from public.tropinka_bugs; delete from storage.objects");
  const srv = spawn(process.execPath, [path.join(__dirname, 'stats_pg.js'), PORT, DB], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  try {
    const ctx = await b.newContext({ locale: 'ru-RU', viewport: { width: 1280, height: 800 }, acceptDownloads: true });
    await ctx.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; window.TROPINKA_BALLOONS_P = window.TROPINKA_SCALES_P = window.TROPINKA_POTION_P = 0; }, URL);
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + path.resolve(GAME)); await p.waitForTimeout(1500);
    await p.evaluate(([n, m]) => { ZLS.setItem('zl-players', JSON.stringify({ current: 'a', parents: [{ id: 'f1', name: 'Папа', pin: '1234' }, { id: 'f2', name: m, email: m, h: 'x' }], parent: 'f1', players: [{ id: 'a', name: n, born: '2019-03', parent: 'f1' }], data: { a: { lang: 'ru' } } })); }, [KID, MAIL]);
    await p.evaluate(l => ZLS.setItem('zl-lang', l), LANG); await p.waitForTimeout(800); /* a fresh write is lost when a file page reloads at once */
    await p.reload(); await p.waitForTimeout(2000);
    const parents = async () => { await p.hover('#btn-parents'); await p.mouse.down(); await p.waitForSelector('#parents', { state: 'visible' }); await p.mouse.up(); };
    const enter = async () => { await p.fill('#lock-pin', '1234'); await p.press('#lock-pin', 'Enter'); await p.waitForSelector('.ptab'); };
    const report = async () => { if (await p.$('#lock-pin')) await enter(); await p.click('#btn-bug'); await p.waitForSelector('#bugbox', { timeout: 15000 }); };
    const shotOf = async name => { const d = await p.evaluate(async () => { const r = await fetch(document.querySelector('.bug-shot img').src); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; u.forEach(c => s += String.fromCharCode(c)); return btoa(s); }); fs.writeFileSync(OUT + '-' + name + '.jpg', Buffer.from(d, 'base64')); return d.length; };

    // the words html2canvas draws from, to see what a picture could give away
    await p.evaluate(() => { const real = html2canvas; window.html2canvas = (el, o) => { const f = o.onclone; o.onclone = d => { f(d); window.__drawn = d.body.innerText + ' ' + Array.from(d.querySelectorAll('input')).map(i => i.value).join(' '); }; return real(el, o); }; });

    await p.screenshot({ path: OUT + '-start.png' });
    if (await p.$('#btn-go')) { await p.click('#btn-go'); await p.waitForTimeout(2500); }
    await p.screenshot({ path: OUT + '-play.png' });
    const asked = (await p.innerText('#panel')).replace(/\s+/g, ' ').trim();
    ok(!await p.isVisible('#btn-bug'), 'a child does not see the button in the game');
    await parents(); ok(!await p.isVisible('#btn-bug'), 'nor before the parent signs in');
    await enter();
    for (const t of ['progress', 'settings', 'family', 'about']) { await p.click('#ptab-' + t); ok(await p.isVisible('#btn-bug'), 'the button is on the tab ' + t); }
    await p.click('#ptab-main'); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '-parents.png' });
    const t0 = Date.now(); await report(); console.log('  window after', Date.now() - t0, 'ms');
    ok((await p.evaluate(() => window.__drawn)).indexOf(await p.textContent('#parents-title')) < 0, 'the picture shows the game under the parents page');
    ok(!!await p.$('.bug-shot img'), 'the picture is there'); console.log('  picture, base64 length', await shotOf('picture'));
    await p.waitForTimeout(300); await p.screenshot({ path: OUT + '-window.png' });
    await p.click('.bug-send'); ok(!!(await p.textContent('#bug-status')).trim() && psql('-c', 'select count(*) from public.tropinka_bugs') === '0', 'an empty report is not sent');
    await p.fill('#bug-text', LANG === 'he' ? 'בדיקה <b>1</b>' : 'Проверка <b>1</b>'); await p.click('.bug-send');
    await p.waitForSelector('.bug-done'); await p.screenshot({ path: OUT + '-thanks.png' });
    const row = JSON.parse(psql('-c', 'select to_jsonb(b) from public.tropinka_bugs b'));
    console.log('  ', JSON.stringify(row));
    ok(row.image_path === row.id + '.jpg' && psql('-c', 'select count(*) from storage.objects') === '1', 'the picture is in the closed folder');
    ok(row.meta.version && row.meta.lang === LANG && row.meta.task && asked.indexOf(row.meta.text.slice(0, 20)) >= 0, 'the report says which task was on the screen');
    const all = JSON.stringify(row); ok(all.indexOf(KID) < 0 && all.indexOf(MAIL) < 0 && row.contact === null && all.indexOf(path.dirname(path.resolve(GAME))) < 0, 'no child name, e-mail or file path in it');
    await p.click('.bugcard .bug-send'); ok(!await p.$('#bugbox') && !await p.isVisible('#parents') && await p.isVisible('#panel'), 'back to the game, not to the parents page');

    // names on other screens are painted over
    const painted = async s => {
      const seen = await p.innerText('body'); await parents(); await report(); await shotOf(s);
      const drawn = await p.evaluate(() => window.__drawn);
      ok(seen.indexOf(KID) >= 0 && drawn.indexOf(KID) < 0 && drawn.indexOf(MAIL) < 0, s + ': the name is on the screen and not in the picture');
      await p.keyboard.press('Escape'); ok(!await p.$('#bugbox') && await p.isVisible('#parents'), s + ': Escape closes the window, not the page'); await p.click('#btn-parents-close');
    };
    await p.click('#btn-restart'); await p.click('#btn-restart'); await p.waitForSelector('#btn-rating');
    await p.click('#btn-rating'); await p.waitForTimeout(600); await painted('rating'); await p.click('#btn-back');

    // no server: the picture is saved and a letter is offered
    await ctx.route(URL + '/**', r => r.abort());
    await parents(); await report(); await p.fill('#bug-text', 'offline'); await p.click('.bug-send'); await p.waitForSelector('.bug-letter');
    await p.screenshot({ path: OUT + '-offline.png' });
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.bug-letter')]);
    ok(/^tropinka-.*\.jpg$/.test(dl.suggestedFilename()), 'offline: the picture is saved as ' + dl.suggestedFilename());
    ok(psql('-c', 'select count(*) from public.tropinka_bugs') === '1', 'nothing more on the server'); await ctx.unroute(URL + '/**');
    await p.keyboard.press('Escape'); await p.evaluate(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('off')); return document.fullscreenElement && document.exitFullscreen(); }); await p.waitForTimeout(600); await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '-phone.png' });
    await report(); await p.waitForTimeout(300); await p.screenshot({ path: OUT + '-phone-window.png' });
    ok(errs.length === 0, 'no page errors ' + errs.join(' | '));

    // the server's own rules
    const no = (q, m) => { let r = ''; try { psql('-c', q); } catch (e) { r = String(e.stderr); } ok(/denied|security|violates|too many/.test(r), m + ' (' + r.split('\n')[0].slice(0, 90) + ')'); };
    no('set role anon; select * from public.tropinka_bugs', 'a stranger cannot read reports');
    no("set role anon; insert into public.tropinka_bugs (comment, status) values ('x', 'done')", 'a stranger cannot set the status');
    no("set role anon; insert into storage.objects values ('tropinka-bugs', '../x.html')", 'nor put another kind of file');
    ok(psql('-c', "set role authenticated; set t.uid = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'; select count(*) from public.tropinka_bugs") === '0', 'a parent account sees none');
    // the daily look at new reports (tools/bugs.py) with its own key
    const inbox = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bugs-')), key = psql('-c', 'select public.tropinka_new_reader_key()');
    const look = k => { try { return JSON.parse(execFileSync('python3', [path.join(__dirname, '..', 'tools', 'bugs.py'), inbox], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { TROPINKA_URL: URL, TROPINKA_READER: k, NO_PROXY: 'localhost' }) })); } catch (e) { return { error: e.status + ' ' + e.stderr }; } };
    psql('-c', "update public.tropinka_bugs set contact = 'answer@example.com'");
    let got = look(key); const r0 = got.new && got.new[0] || {}; console.log('  ', JSON.stringify(got).slice(0, 300));
    ok(got.new.length === 1 && r0.comment === row.comment && fs.readFileSync(r0.picture).length > 5000, 'the reader gets the report and its picture');
    ok(r0.has_contact === true && JSON.stringify(got).indexOf('answer@') < 0, 'but not the e-mail for the answer');
    got = look(key); ok(got.new.length === 0 && got.open === 1, 'the second look brings nothing twice');
    ok(/^3 /.test(look('0'.repeat(64)).error), 'a wrong key is refused'); ok(/^3 /.test(look('').error), 'and no key too');
    got = look('Bearer "' + key.toUpperCase() + '"'); ok(got.open === 1, 'the key is known with Bearer, quotes and capitals around it' + (got.error || ''));
    got = look(key.slice(0, 40)); ok(/^3 .*not reader: 40 characters came, not like a key; .* made \d{4}-/.test(got.error || ''), 'half a key is refused, with the reason');
    no('set role anon; select public.tropinka_new_reader_key()', 'a stranger cannot make a key'); no('set role anon; select * from public.tropinka_reader', 'nor see its print');
    psql('-c', 'select public.tropinka_new_reader_key()'); ok(/^3 /.test(look(key).error), 'a new key turns the old one off');
    no("set role anon; insert into public.tropinka_bugs (comment) select 'flood' from generate_series(1, 40)", 'a flood is stopped');

    // the authors' page
    const a = await ctx.newPage(); const aerrs = []; a.on('pageerror', e => aerrs.push(String(e))); a.on('dialog', d => d.dismiss());
    await a.goto('file://' + path.resolve(ADMIN)); await a.waitForTimeout(500);
    await a.fill('#email', 'admin@example.com'); await a.fill('#pass', 'secret77'); await a.click('button[type=submit]');
    await a.waitForSelector('#views:not([hidden])'); await a.waitForTimeout(800);
    ok(/\(1\)/.test(await a.textContent('#bug-n')), 'one new report is counted on the tab'); await a.click('[data-view=bugs]');
    await a.waitForSelector('.bug img'); ok(/<b>1<\/b>/.test(await a.textContent('.bug .text')), 'the text is shown as text, not as markup');
    await a.click('.bug summary'); await a.waitForTimeout(300); await a.screenshot({ path: OUT + '-admin.png', fullPage: true });
    await a.click('[data-do=done]'); await a.waitForSelector('.bug', { state: 'detached' }); await a.click('[data-bugs=done]'); await a.waitForSelector('.bug');
    ok(psql('-c', 'select status, resolved_at is not null from public.tropinka_bugs') === 'done|t', '«Решено» is kept');
    got = look(psql('-c', 'select public.tropinka_new_reader_key()')); ok(got.open === 0 && got.removed === 1 && !fs.existsSync(r0.picture), 'the copy of a solved report is deleted');
    await a.click('[data-do=del]'); ok(psql('-c', 'select count(*) from public.tropinka_bugs') === '1', 'one press on «Удалить» only asks');
    await a.click('[data-do=del]'); await a.waitForSelector('.bug', { state: 'detached' });
    ok(psql('-c', 'select (select count(*) from public.tropinka_bugs) + (select count(*) from storage.objects)') === '0', 'deleted with its picture');
    ok(aerrs.length === 0, 'no admin page errors ' + aerrs.join(' | '));
  } finally { await b.close(); srv.kill(); }
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
