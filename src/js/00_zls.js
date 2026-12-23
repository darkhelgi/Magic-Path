
/* the game is one file: its pictures sit in the JSON blocks at the end of the page */
var ZLS = (function () {
  /* saves belong to the folder the game file sits in (2.26): a game unpacked into a new folder starts with no players,
     a new version put into the same folder keeps them. Files opened from disk share one browser storage, so the folder
     is part of the key. Up to 2.25 the key had no folder: those players can be brought over from the start screen. */
  var OLD = 'tropinka-v1.0:', where = '';
  try {
    where = decodeURIComponent(String(location.href).split(/[?#]/)[0]);
    where = where.slice(0, where.lastIndexOf('/') + 1);
  } catch (e) { where = ''; }
  var P = OLD + '@' + where + ':';
  function st() { try { return window.localStorage; } catch (e) { return null; } }
  return {
    getItem: function (k) { var s = st(); return s ? s.getItem(P + k) : null; },
    setItem: function (k, v) { var s = st(); if (!s) throw new Error('no storage'); s.setItem(P + k, v); },
    removeItem: function (k) { var s = st(); if (s) s.removeItem(P + k); },
    /* players saved by 2.25 and earlier, before saves had a folder */
    oldPlayers: function () {
      var s = st(); if (!s) return 0;
      try { var d = JSON.parse(s.getItem(OLD + 'zl-players') || 'null'); return d && d.players ? d.players.length : 0; } catch (e) { return 0; }
    },
    /* a deleted child leaves that older copy too */
    dropOld: function (id) {
      var s = st(); if (!s) return;
      try {
        var d = JSON.parse(s.getItem(OLD + 'zl-players') || 'null');
        if (!d || !Array.isArray(d.players) || !d.players.some(function (q) { return q && q.id === id; })) return;
        d.players = d.players.filter(function (q) { return q && q.id !== id; });
        if (d.data) delete d.data[id];
        s.setItem(OLD + 'zl-players', JSON.stringify(d));
      } catch (e) {}
    },
    takeOld: function () {
      var s = st(); if (!s) return false;
      var keys = [], i, k;
      for (i = 0; i < s.length; i++) { k = s.key(i); if (k && k.indexOf(OLD + 'zl-') === 0) keys.push(k); }
      keys.forEach(function (k2) { s.setItem(P + k2.slice(OLD.length), s.getItem(k2)); });
      return keys.length > 0;
    }
  };
})();
(function () {
  var ids = {"art/cave.json": "art-cave", "art/forest.json": "art-forest", "art/hero.json": "art-hero", "art/monsters.json": "art-monsters", "art/mountain.json": "art-mountain"}, cache = {}, real = window.fetch ? window.fetch.bind(window) : null;
  /* a pack is read once; its text is then dropped from the page so it does not sit in memory twice */
  function read(id) {
    if (cache[id]) return cache[id];
    var el = document.getElementById(id); if (!el) return null;
    cache[id] = JSON.parse(el.textContent); el.parentNode.removeChild(el);
    return cache[id];
  }
  /* while the child types a name, the packs are read one by one in quiet moments, so the path opens without a pause */
  function ahead() {
    var order = ['art-hero', 'art-forest', 'art-monsters', 'art-mountain', 'art-cave'], i = 0;
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
    function next() { if (i >= order.length) return; read(order[i++]); setTimeout(function () { idle(next, { timeout: 2000 }); }, 300); }
    setTimeout(function () { idle(next, { timeout: 2000 }); }, 800);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ahead); else ahead();
  window.fetch = function (u) {
    var id = typeof u === 'string' && ids[u];
    if (!id) return real ? real.apply(null, arguments) : Promise.reject(new Error('offline'));
    return new Promise(function (ok, no) {
      function go() {
        if (!read(id)) { no(new Error('missing ' + id)); return; }
        ok({ ok: true, status: 200, json: function () { return Promise.resolve(cache[id]); } });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 0);
    });
  };
})();
