// tiny stand-in for the Supabase endpoints the game uses
const http = require('http'); const url = require('url');
const users = {}, tokens = {}, saves = {}, kids = [], stats = {}, off = {};
let n = 0;
const port = +process.argv[2] || 5577;
function send(res, code, body) { res.writeHead(code, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); }
function sess(u) { const at = 'at' + (++n), rt = 'rt' + n; tokens[at] = u.id; tokens[rt] = u.id; return { access_token: at, refresh_token: rt, expires_in: 3600, user: { id: u.id, email: u.email } }; }
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    const u = url.parse(req.url, true), q = u.query, body = b ? JSON.parse(b) : null;
    const uid = tokens[(req.headers.authorization || '').replace('Bearer ', '')];
    if (!req.headers.apikey) return send(res, 401, { message: 'no apikey' });
    console.log(req.method, req.url, b.slice(0, 120));
    if (u.pathname === '/auth/v1/signup') { if (users[body.email]) return send(res, 422, { code: 'user_already_exists', msg: 'User already registered' }); const x = users[body.email] = { id: 'u' + (++n), email: body.email, pass: body.password }; return send(res, 200, sess(x)); }
    if (u.pathname === '/auth/v1/token' && q.grant_type === 'password') { const x = users[body.email]; if (!x || x.pass !== body.password) return send(res, 400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' }); return send(res, 200, sess(x)); }
    if (u.pathname === '/auth/v1/user' && req.method === 'PUT') { if (!uid) return send(res, 401, { message: 'jwt' }); const x = Object.values(users).find(y => y.id === uid); if (x.pass === body.password) return send(res, 422, { code: 'same_password', msg: 'New password should be different from the old password.' }); x.pass = body.password; return send(res, 200, { id: x.id, email: x.email }); }
    if (u.pathname === '/auth/v1/logout') return send(res, 204);
    if (u.pathname === '/rest/v1/tropinka_saves') {
      if (!uid) return send(res, 401, { message: 'jwt' });
      if (req.method === 'POST') { if (body.family !== uid) return send(res, 403, { code: '42501' }); saves[uid] = body; return send(res, 201); }
      return send(res, 200, saves[uid] ? [{ data: saves[uid].data }] : []);
    }
    if (u.pathname === '/rest/v1/tropinka_kids') {
      if (!uid) return send(res, 401, { message: 'jwt' });
      if (req.method === 'POST') {
        if (body.family !== uid) return send(res, 403, { code: '42501' });
        if (body.public && kids.some(k => k.public && k.name.toLowerCase() === body.name.toLowerCase() && !(k.family === uid && k.local_id === body.local_id))) return send(res, 409, { code: '23505', message: 'duplicate key' });
        const i = kids.findIndex(k => k.family === uid && k.local_id === body.local_id);
        const row = Object.assign({ id: 'k' + (++n) }, i >= 0 ? kids[i] : {}, body, { updated_at: Date.now() });
        if (i >= 0) kids[i] = row; else kids.push(row); return send(res, 201);
      }
      if (req.method === 'DELETE') { const m = /^not\.in\.\((.*)\)$/.exec(q.local_id || ''); const keep = m ? m[1].split(',').map(s => s.replace(/"/g, '')) : null; for (let i = kids.length - 1; i >= 0; i--) if (kids[i].family === uid && (!keep || keep.indexOf(kids[i].local_id) < 0)) kids.splice(i, 1); return send(res, 204); }
    }
    if (u.pathname === '/rest/v1/tropinka_board') {
      const st = q.stage.startsWith('in.') ? q.stage.slice(4, -1).split(',').map(Number) : [+q.stage.slice(3)];
      return send(res, 200, kids.filter(k => k.public && st.indexOf(k.stage) >= 0).sort((a, b) => b.xp - a.xp).map(k => ({ id: k.id, name: k.name, face: k.face, stage: k.stage, xp: k.xp, rank: k.rank, stars: k.stars })));
    }
    if (off[u.pathname]) return send(res, 404, { code: 'PGRST202', message: 'not found' });
    if (u.pathname === '/__off') { off[q.path] = q.on !== '0'; if (q.on === '0') delete off[q.path]; return send(res, 200, off); }
    if (u.pathname === '/rest/v1/rpc/tropinka_stat') { body.p.forEach(r => { stats[r.kid] = r.days; }); return send(res, 200, body.p.length); }
    if (u.pathname === '/rest/v1/rpc/tropinka_forget') { body.p.forEach(k => delete stats[k]); return send(res, 200, body.p.length); }
    if (u.pathname === '/rest/v1/rpc/tropinka_delete_me') {
      if (!uid) return send(res, 401, { message: 'jwt' });
      Object.keys(users).forEach(m => { if (users[m].id === uid) delete users[m]; }); delete saves[uid];
      for (let i = kids.length - 1; i >= 0; i--) if (kids[i].family === uid) kids.splice(i, 1);
      Object.keys(tokens).forEach(t => { if (tokens[t] === uid) delete tokens[t]; });
      return send(res, 204);
    }
    if (u.pathname === '/__dump') return send(res, 200, { users, saves, stats, kids: kids.map(k => Object.assign({}, k, { face: Object.keys(k.face || {}).length + ' keys, ' + JSON.stringify(k.face).length + 'b' })) });
    send(res, 404, { code: 'PGRST205', message: 'not found' });
  });
}).listen(port, () => console.log('mock on', port));
