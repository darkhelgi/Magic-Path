/* The heavy parts of the game (pictures, songs, the narrator's voice) are packs: art-hero, song-3, voice-ru …
   In the one-file build (tablet file, Android) a pack lies in the page as <script id="art-hero">.
   On the site the page is small and a pack is a few files in m/, each named by its contents: TROPINKA_MODULES says which.
   A file once fetched is kept by the browser (CacheStorage), so after an update only the files that changed are fetched:
   tools/build.py cuts the packs so that a new picture or a new phrase changes one small file.
   The Windows program (3.8) has the page of the site inside. Its full installer brings m/ too; an update is a light installer
   without m/ (TROPINKA_LIGHT), and before it is put in, stock() gathers every file of the new version in the browser's store. */
var Pack = (function () {
  'use strict';
  var MODS = window.TROPINKA_MODULES || null, STORE = 'tropinka-modules', DIR = 'm/', AT_ONCE = 4;
  var got = {}, given = {}, asked = {}, jobs = {}, queue = [], busy = 0, held = false, stocking = false, stale = null, store = null;

  /* ---------- the one-file build: the packs stand in the page ---------- */
  function parsed() { return document.readyState !== 'loading'; }
  /* the page is still coming, but this pack is here whole: something stands after it */
  function standing(id) { var el = document.getElementById(id); return !!el && (parsed() || !!el.nextSibling); }
  function whenHere(id) { return standing(id) ? Promise.resolve() : whenParsed(); }
  function whenParsed() { return new Promise(function (ok) { if (parsed()) ok(); else document.addEventListener('DOMContentLoaded', function () { ok(); }); }); }
  function binary(txt) {
    var s = atob(txt.replace(/\s+/g, '')), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u.buffer;
  }

  /* ---------- the site: files from the browser's store or from the server ---------- */
  function cache() {
    if (!store) store = window.caches && window.isSecureContext ? caches.open(STORE).catch(function () { return null; }) : Promise.resolve(null);
    return store;
  }
  function pause(ms) {
    return new Promise(function (ok) {
      function end() { clearTimeout(t); window.removeEventListener('online', end); ok(); }
      var t = setTimeout(end, ms); window.addEventListener('online', end);
    });
  }
  function program() { return !!window.__TAURI__; }
  function full() { return program() && !window.TROPINKA_LIGHT; }
  function site() { return window.TROPINKA_SITE || 'https://darkhelgi.github.io/Magic-Path/'; }
  function from(place, f) {
    return fetch(place + f[0]).then(function (r) {
      /* the page is older than the site: this file is not there any more */
      if (r.status === 404 && stale && !program()) stale();
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).then(function (ab) {
      if (ab.byteLength !== f[1]) throw new Error('not the whole file'); /* a sign-in page of a public network, for example */
      return ab;
    });
  }
  function put(f, ab) { return cache().then(function (c) { if (!c) throw new Error('no store'); return c.put(DIR + f[0], new Response(ab.slice(0))); }); }
  function fromSite(f) {
    return from(program() ? site() + DIR : DIR, f).then(function (ab) {
      return put(f, ab).catch(function () { /* no room: it will be fetched again next time */ }).then(function () { return ab; });
    });
  }
  function download(f, tries) {
    /* what lies in the program itself is not stored a second time */
    return (full() ? from(DIR, f).catch(function () { return fromSite(f); }) : fromSite(f)).catch(function () { return pause(Math.min(60000, 2000 * Math.pow(2, tries))).then(function () { return download(f, tries + 1); }); });
  }
  function next() {
    /* the page itself comes first: until it is here whole, the packs would only take the line from it */
    if (!parsed()) { if (!held) { held = true; whenParsed().then(next); } return; }
    while (busy < AT_ONCE && queue.length) { busy++; queue.shift().go(); }
  }
  function stand(j) { for (var i = 0; i < queue.length && queue[i].rank >= j.rank; i++); queue.splice(i, 0, j); }
  /* one file; rank: 2 the child waits for it, 1 the path will need it soon, 0 in its turn */
  function file(f, rank) {
    var j = jobs[f[0]];
    if (j) {
      var i = rank > j.rank ? queue.indexOf(j) : -1;
      if (i >= 0) { queue.splice(i, 1); j.rank = rank; stand(j); }
      return j.done;
    }
    j = jobs[f[0]] = { rank: rank };
    j.done = new Promise(function (ok) {
      j.go = function () {
        cache().then(function (c) { return c && c.match(DIR + f[0]); }).then(function (r) { return r && r.arrayBuffer(); }).catch(function () { return null; })
          .then(function (ab) { return ab && ab.byteLength === f[1] ? ab : download(f, 0); })
          .then(function (ab) { busy--; delete jobs[f[0]]; ok(ab); next(); });
      };
    });
    stand(j);
    next();
    return j.done;
  }
  /* the pieces of a cut json: lists are joined, [key, value] and [key, key, value] go back to their places */
  function join(parts) {
    var out = parts[0].list ? [] : {};
    parts.forEach(function (p) {
      if (p.list) { out = out.concat(p.list); return; }
      p.keys.forEach(function (e) { if (e.length === 2) out[e[0]] = e[1]; else (out[e[0]] = out[e[0]] || {})[e[1]] = e[2]; });
    });
    return out;
  }

  /* ---------- what the game asks for ---------- */
  function has(id) { return MODS ? !!MODS[id] : !parsed() || !!document.getElementById(id) || !!got[id] || !!given[id]; }
  /* it can be taken at once */
  function ready(id) { return !!got[id] || !!given[id] || (!MODS && standing(id)); }
  /* a promise that the pack has come; without the internet it waits until there is one */
  function need(id, now) {
    if (ready(id)) return Promise.resolve();
    if (!MODS) return whenHere(id);
    if (!MODS[id]) return Promise.reject(new Error('no pack ' + id));
    if (asked[id]) { if (now) MODS[id].forEach(function (f) { if (jobs[f[0]]) file(f, 2); }); }
    else {
      asked[id] = Promise.all(MODS[id].map(function (f) {
        return file(f, now ? 2 : 1).then(function (ab) { return /\.json$/.test(f[0]) ? JSON.parse(new TextDecoder().decode(ab)) : ab; });
      })).then(function (parts) { got[id] = parts; delete asked[id]; });
    }
    return asked[id];
  }
  /* a json pack is taken once: whoever asked keeps it, so that it does not lie in memory twice */
  function json(id) {
    var p = got[id];
    given[id] = 1; delete got[id];
    if (p) return MODS ? join(p) : p;
    var el = document.getElementById(id), d = JSON.parse(el.textContent);
    el.parentNode.removeChild(el);
    return d;
  }
  /* unpack before it is asked for */
  function warm(id) { return need(id).then(function () { if (!MODS && !given[id] && !got[id]) { var d = json(id); delete given[id]; got[id] = d; } }).catch(function () {}); }
  function load(id) { return need(id).then(function () { return json(id); }); }
  /* a sound can be asked for again and again */
  function bytes(id) {
    if (!MODS) return whenHere(id).then(function () { return binary(document.getElementById(id).textContent); });
    return need(id).then(function () { var p = got[id]; delete got[id]; return p ? p[0] : bytes(id); });
  }
  /* the voice comes in several files, each is used as soon as it is here */
  function each(id, f) {
    if (!MODS) {
      return whenHere(id).then(function () { var el = document.getElementById(id), t = el ? el.textContent.trim() : ''; return t ? f(binary(t)) : null; });
    }
    return Promise.all((MODS[id] || []).map(function (q) { return file(q, 0).then(f); }));
  }
  /* quietly fetch what is not in the store yet, in this order, and then drop the files of older versions */
  function keep(ids) {
    if (!MODS) return Promise.resolve();
    return cache().then(function (c) {
      if (!c) return;
      return c.keys().then(function (l) {
        var here = {}, live = {};
        l.forEach(function (r) { here[r.url.slice(r.url.lastIndexOf('/') + 1)] = r; });
        Object.keys(MODS).forEach(function (id) { MODS[id].forEach(function (f) { live[f[0]] = 1; }); });
        var miss = []; if (!full()) (program() ? Object.keys(MODS) : ids).forEach(function (id) { (MODS[id] || []).forEach(function (f) { if (!here[f[0]]) miss.push(f); }); });
        function lane() { return miss.length ? file(miss.shift(), 0).then(lane) : null; }
        return Promise.all([lane(), lane(), lane()]).then(function () {
          /* not while the parts of the next version are being gathered: to this page they are strangers */
          if (!stocking) Object.keys(here).forEach(function (n) { if (!live[n]) c.delete(here[n]); });
        });
      });
    }).catch(function () {});
  }
  /* everything a new version needs (mods: its list of files) goes into the store; said(part done, 0..1). Fails if anything is missing */
  function stock(mods, said) {
    stocking = true;
    return cache().then(function (c) {
      if (!c || !MODS) throw new Error('no store');
      return c.keys().then(function (l) {
        var here = {}, own = {}, miss = [], all = 0, got = 0;
        l.forEach(function (r) { here[r.url.slice(r.url.lastIndexOf('/') + 1)] = 1; });
        if (full()) Object.keys(MODS).forEach(function (id) { MODS[id].forEach(function (f) { own[f[0]] = 1; }); });
        Object.keys(mods).forEach(function (id) { mods[id].forEach(function (f) { if (!here[f[0]]) { miss.push(f); all += f[1]; } }); });
        function one(f, tries) {
          return from(own[f[0]] ? DIR : site() + DIR, f).catch(function (e) {
            if (tries >= 3) throw e;
            return pause(1500 * tries).then(function () { return one(f, tries + 1); });
          });
        }
        function lane() {
          var f = miss.shift();
          return f ? one(f, 1).then(function (ab) { return put(f, ab); }).then(function () { got += f[1]; if (said) said(got / all); return lane(); }) : null;
        }
        return Promise.all([lane(), lane(), lane()]);
      });
    }).then(function () {});
  }
  /* the list of files of a version, from the site */
  function list(version) {
    if (!MODS) return Promise.reject(new Error('all in one file'));
    return fetch(site() + DIR + 'list-' + version + '.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  return { parts: !!MODS, stock: stock, list: list, has: has, ready: ready, need: need, warm: warm, json: json, load: load, bytes: bytes, each: each, keep: keep, onStale: function (f) { stale = f; } };
})();
