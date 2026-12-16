// Stand-in for Supabase in front of a real local PostgreSQL, to test the anonymous statistics end to end:
// the game sends rows through rpc tropinka_stat, the admin page reads rpc tropinka_admin_stats.
// Started by tests/stats_test.js:  node tests/stats_pg.js <port> <db>
const http = require('http'); const { execFileSync } = require('child_process');
const port = +process.argv[2] || 5578, db = process.argv[3] || 'tropinka_test';
const users = { 'admin@example.com': 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'parent@example.com': 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' };
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
function sql(role, uid, q) {
  const pre = 'set role ' + role + '; ' + (uid ? "set t.uid = '" + uid + "'; " : '');
  return execFileSync('psql', ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-d', db, '-c', pre + q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
function send(res, code, body) { res.writeHead(code, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); }
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    const path = req.url.split('?')[0], body = b ? JSON.parse(b) : null;
    const uid = (req.headers.authorization || '').replace('Bearer ', '') || null;
    const role = uid ? 'authenticated' : 'anon';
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
      send(res, 404, { code: 'PGRST202', message: 'not found' });
    } catch (e) {
      const m = String(e.stderr || e.message), no = /not admin/.test(m);
      send(res, no ? 403 : 400, { code: no ? '42501' : 'P0001', message: m.split('\n')[0] });
    }
  });
}).listen(port, () => console.log('stats bridge on', port));
