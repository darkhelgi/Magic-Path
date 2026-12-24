// Stand-in for Supabase in front of a real local PostgreSQL, to test the anonymous statistics end to end:
// the game sends rows through rpc tropinka_stat, the admin page reads rpc tropinka_admin_stats.
// Also the reports of tests/bug.js: table tropinka_bugs and the pictures (rights from storage.objects, bytes in memory).
// Started by the tests:  node tests/stats_pg.js <port> <db>
const http = require('http'); const { execFileSync } = require('child_process');
const port = +process.argv[2] || 5578, db = process.argv[3] || 'tropinka_test';
const users = { 'admin@example.com': 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'parent@example.com': 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' };
const files = {}; let headers = {}; /* as Supabase gives them to the rules: request.headers */
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
function sql(role, uid, q) {
  const pre = 'set role ' + role + '; set request.headers = ' + lit(JSON.stringify(headers)) + '; ' + (uid ? "set t.uid = '" + uid + "'; " : '');
  return execFileSync('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db, '-c', pre + q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
function send(res, code, body) { res.writeHead(code, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); }
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  const parts = []; req.on('data', c => parts.push(c)); req.on('end', () => {
    const raw = Buffer.concat(parts), file = /^\/storage\//.test(req.url), b = file ? '<' + raw.length + ' bytes>' : raw.toString('utf8');
    const path = req.url.split('?')[0], q = new URL(req.url, 'http://x').searchParams, body = b && !file ? JSON.parse(b) : null;
    const uid = (req.headers.authorization || '').replace('Bearer ', '') || null;
    const role = uid ? 'authenticated' : 'anon'; headers = req.headers;
    console.log('  ', req.method, req.url, b.slice(0, 140));
    try {
      if (path === '/auth/v1/token') {
        const id = users[body.email];
        if (!id || body.password !== 'secret77') return send(res, 400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
        return send(res, 200, { access_token: id, refresh_token: id, expires_in: 3600, user: { id, email: body.email } });
      }
      if (path === '/auth/v1/logout') return send(res, 204);
      if (path === '/rest/v1/rpc/tropinka_stat') return send(res, 200, +sql(role, uid, 'select public.tropinka_stat(' + lit(JSON.stringify(body.p)) + '::jsonb)'));
      if (path === '/rest/v1/rpc/tropinka_admin_stats') {
        if (!uid) return send(res, 401, { message: 'jwt' });
        return send(res, 200, JSON.parse(sql(role, uid, 'select public.tropinka_admin_stats(' + lit(body.d_from) + ', ' + lit(body.d_to) + ')')));
      }
      if (path === '/rest/v1/rpc/tropinka_bug_feed') return send(res, 200, JSON.parse(sql(role, uid, 'select public.tropinka_bug_feed()')));
      if (path === '/rest/v1/tropinka_bugs') {
        const eq = ['id', 'status'].filter(k => q.get(k)).map(k => k + '::text = ' + lit(q.get(k).replace(/^eq\./, ''))).join(' and ') || 'true';
        const vals = o => Object.keys(o).map(k => k === 'meta' ? lit(JSON.stringify(o[k])) + '::jsonb' : o[k] === null ? 'null' : lit(o[k])).join(', ');
        if (req.method === 'POST') { sql(role, uid, 'insert into public.tropinka_bugs (' + Object.keys(body).join(', ') + ') values (' + vals(body) + ')'); return send(res, 201); }
        if (req.method === 'PATCH') { sql(role, uid, 'update public.tropinka_bugs set (' + Object.keys(body).join(', ') + ') = row(' + vals(body) + ') where ' + eq); return send(res, 204); }
        if (req.method === 'DELETE') { sql(role, uid, 'delete from public.tropinka_bugs where ' + eq); return send(res, 204); }
        return send(res, 200, JSON.parse(sql(role, uid, "select coalesce(jsonb_agg(to_jsonb(b) order by created_at desc), '[]') from public.tropinka_bugs b where " + eq)));
      }
      const f = /^\/storage\/v1\/object\/(?:authenticated\/)?(tropinka-bugs)\/([^/]+)$/.exec(path);
      if (f) {
        const at = ' from storage.objects where bucket_id = ' + lit(f[1]) + ' and name = ' + lit(f[2]);
        if (req.method === 'POST') { sql(role, uid, 'insert into storage.objects values (' + lit(f[1]) + ', ' + lit(f[2]) + ')'); files[f[2]] = raw; return send(res, 200, { Key: f[2] }); }
        if (sql(role, uid, 'select count(*)' + at) !== '1') return send(res, 400, { error: 'not_found', message: 'Object not found' });
        if (req.method === 'DELETE') { sql(role, uid, 'delete' + at); delete files[f[2]]; return send(res, 200, {}); }
        res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'image/jpeg' }); return res.end(files[f[2]]);
      }
      send(res, 404, { code: 'PGRST202', message: 'not found' });
    } catch (e) {
      const m = String(e.stderr || e.message), no = /not admin|not reader|row-level security|permission denied/.test(m);
      send(res, no ? 403 : 400, { code: no ? '42501' : 'P0001', message: m.split('\n')[0] });
    }
  });
}).listen(port, () => console.log('stats bridge on', port));
