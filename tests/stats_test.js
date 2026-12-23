// Anonymous statistics end to end against a local PostgreSQL (16 is enough), no Supabase needed.
//   createdb tropinka_test   (a fresh, empty database; the test fills it)
//   python tools/build.py && node tests/stats_test.js dist/index.html dist/admin.html
// Run as a user that is superuser in that database (e.g. postgres). Screenshots go to out/s-*.png.
const { chromium } = require('playwright'); const { execFileSync, spawn } = require('child_process'); const path = require('path');
const GAME = process.argv[2] || 'dist/index.html', ADMIN = process.argv[3] || 'dist/admin.html', DB = process.env.STATS_DB || 'tropinka_test', PORT = 5578, URL = 'http://localhost:' + PORT;
const psql = (...a) => execFileSync('psql', ['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', DB, ...a], { encoding: 'utf8' });
const STUB = `
do $$ begin create role anon; exception when others then null; end $$;
do $$ begin create role authenticated; exception when others then null; end $$;
grant usage on schema public to anon, authenticated;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('t.uid', true), '')::uuid $f$;
grant usage on schema auth to anon, authenticated;
insert into auth.users values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin@Example.com'), ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'parent@example.com') on conflict do nothing;`;
const day = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  psql('-c', STUB);
  psql('-f', path.join(__dirname, '..', 'supabase', 'schema.sql')); psql('-f', path.join(__dirname, '..', 'supabase', 'schema.sql')); // twice: must be re-runnable
  ok(psql('-At', '-c', 'select count(*) from public.tropinka_stats').trim() === '0', 'starts from an empty stats table (use a fresh database)');
  psql('-c', "insert into public.tropinka_admins values ('admin@example.com') on conflict do nothing");
  // deleting (2.49): a child's numbers go by their id, an account takes its children and its copy along, others stay
  const U = 'cccccccc-cccc-cccc-cccc-cccccccccccc', V = 'dddddddd-dddd-dddd-dddd-dddddddddddd', as = (role, q) => psql('-At', '-c', 'set role ' + role + "; set t.uid = '" + U + "'; " + q).trim().split('\n').pop();
  psql('-c', "insert into auth.users values ('" + U + "', 'c@example.com'), ('" + V + "', 'd@example.com')");
  [U, V].forEach(u => psql('-c', "insert into public.tropinka_saves (family) values ('" + u + "'); insert into public.tropinka_kids (family, local_id, name) values ('" + u + "', 'p1', 'Kid')"));
  psql('-c', "insert into public.tropinka_stats (kid, day, stage, lang) values ('" + U + "', current_date, 4, 'ru'), ('" + V + "', current_date, 4, 'ru')");
  ok(as('anon', "select public.tropinka_forget(array['" + U + "']::uuid[])") === '1' && psql('-At', '-c', 'select kid from public.tropinka_stats').trim() === V, 'tropinka_forget erases only the number it was given');
  psql('-c', 'delete from public.tropinka_stats');
  let refused = false; try { as('anon', 'select public.tropinka_delete_me()'); } catch (e) { refused = true; } ok(refused, 'tropinka_delete_me is closed without signing in');
  as('authenticated', 'select public.tropinka_delete_me()');
  ok(psql('-At', '-c', "select (select string_agg(family::text, ',') from public.tropinka_saves) || (select string_agg(family::text, ',') from public.tropinka_kids) || (select count(*) from auth.users where id = '" + U + "')").trim() === V + V + '0', 'tropinka_delete_me erases one family and nobody else');
  psql('-c', "delete from auth.users where id = '" + V + "'");
  const srv = spawn(process.execPath, [path.join(__dirname, 'stats_pg.js'), PORT, DB], { stdio: 'inherit' });
  await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  try {
    // a tablet with two kids who played on earlier days, and a third who never played
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; }, URL);
    await p.goto('file://' + path.resolve(GAME)); await p.waitForTimeout(1500);
    const seed = { current: '', parents: [{ id: 'f1', name: 'Олег', pin: '1234' }], parent: 'f1',
      players: [{ id: 'a', name: 'Мия', born: '2019-03', parent: 'f1' }, { id: 'b', name: 'Кфир', born: '2023-01', parent: 'f1' }, { id: 'c', name: 'Новый', parent: 'f1' }],
      data: { a: { lang: 'ru', stars: 9, days: { [day(0)]: { n: 3, r: 40, w: 5, ms: 1200000 }, [day(2)]: { n: 2, r: 30, w: 2, ms: 600000 }, [day(90)]: { n: 1, r: 9, w: 0, ms: 1 } } },
              b: { lang: 'he', stars: 2, days: { [day(1)]: { n: 1, r: 12, w: 0, ms: 300000 } } }, c: { lang: 'ru', days: {} } } };
    await p.evaluate(s => { ZLS.setItem('zl-players', JSON.stringify(s)); ZLS.removeItem('zl-stats-at'); }, seed);
    await p.reload(); await p.waitForTimeout(7000);
    const rows = psql('-At', '-c', 'select stage, lang, day, paths, answers, rights, secs from public.tropinka_stats order by day').trim().split('\n');
    console.log(rows.join('\n'));
    ok(rows.length === 3, 'boot sends 3 kid-days (a 90-day-old day and a kid with no play are skipped): ' + rows.length);
    ok(rows.indexOf('4|ru|' + day(0) + '|3|45|40|1200') >= 0, 'today of Мия: stage 4, 3 paths, 45 answers, 20 min');
    ok(rows.indexOf('1|he|' + day(1) + '|1|12|12|300') >= 0, 'Кфир: stage 1, Hebrew');
    const sids = await p.evaluate(() => JSON.parse(ZLS.getItem('zl-players')).players.map(q => q.sid || ''));
    ok(sids[0] && sids[1] && !sids[2] && sids[0] !== sids[1], 'random ids kept for kids who played only');
    ok(psql('-At', '-c', "select count(*) from public.tropinka_stats where kid::text not in ('" + sids[0] + "','" + sids[1] + "')").trim() === '0', 'server rows use those random ids');
    const stamp = psql('-At', '-c', 'select max(updated_at) from public.tropinka_stats').trim();
    await p.reload(); await p.waitForTimeout(6500);
    ok(psql('-At', '-c', 'select max(updated_at) from public.tropinka_stats').trim() === stamp, 'no second start-up send the same day');
    ok(errs.length === 0, 'no page errors ' + errs.join(' | '));

    // admin page: a parent account is refused, the admin sees the numbers
    const a = await ctx.newPage(); const aerrs = []; a.on('pageerror', e => aerrs.push(String(e)));
    await a.addInitScript(u => { window.TROPINKA_CLOUD_URL = u; window.TROPINKA_CLOUD_KEY = 'test'; }, URL);
    await a.goto('file://' + path.resolve(ADMIN)); await a.waitForTimeout(500);
    await a.fill('#email', 'parent@example.com'); await a.fill('#pass', 'secret77'); await a.click('button[type=submit]'); await a.waitForTimeout(1200);
    ok(/нет доступа/.test(await a.textContent('#login-err')), 'a parent account gets no access');
    await a.fill('#email', 'admin@example.com'); await a.fill('#pass', 'secret77'); await a.click('button[type=submit]'); await a.waitForTimeout(1500);
    const tiles = await a.$$eval('.tile', t => t.map(x => x.innerText.replace(/\s+/g, ' ')));
    console.log(tiles.join('\n'));
    ok(/^2 игроков всего/.test(tiles[0]), 'two players in total');
    ok(/^2 троп в день/.test(tiles[4]), 'paths per kid per play day: (3+2+1)/3 = 2');
    ok(/^11,7 минут/.test(tiles[3]), 'minutes per kid per play day: (20+10+5)/3 = 11.7');
    await a.screenshot({ path: 'out/s-admin.png', fullPage: true });
    await a.click('[data-days="7"]'); await a.waitForTimeout(1200);
    ok((await a.$$('#c-players g[data-i]')).length === 7, 'the 7-day chart has 7 bars');
    await a.hover('#c-players g[data-i="6"]'); await a.waitForTimeout(200);
    ok(/игрок/.test(await a.textContent('#tip')), 'tooltip on hover: ' + await a.textContent('#tip'));
    await a.screenshot({ path: 'out/s-admin-7.png', fullPage: true });
    await a.reload(); await a.waitForTimeout(1500);
    ok(!(await a.isHidden('#dash')), 'the admin stays signed in after a reload');
    ok(aerrs.length === 0, 'no admin page errors ' + aerrs.join(' | '));

    // parents can switch sending off: then a finished path sends nothing
    await p.evaluate(() => ZLS.setItem('zl-stats', '0'));
    const sent = []; p.on('request', r => { if (/tropinka_stat/.test(r.url())) sent.push(r.url()); });
    await p.evaluate(() => ZLS.removeItem('zl-stats-at')); await p.reload(); await p.waitForTimeout(6500);
    ok(sent.length === 0, 'switched off: nothing is sent');
  } finally { await b.close(); srv.kill(); }
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
