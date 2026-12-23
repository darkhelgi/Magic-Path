
/* the children's record and its spare copy (2.50).
   The record is one JSON text under zl-players. The browser may refuse to write it (no room, a private window) and the
   text may come back damaged (the tablet went off in the middle of writing). So a second copy lies beside it, a minute
   behind at most, and the game is told about both troubles through Saves.failed and Saves.news. */
var Saves = (function () {
  var MAIN = 'zl-players', SPARE = 'zl-players-2', BAD = 'zl-players-bad', EVERY = 60000;
  var known = '', ids = [], at = 0, asked = [];
  var api = { failed: false, news: '' };
  function get(k) { try { return ZLS.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { ZLS.setItem(k, v); return true; } catch (e) { return false; } }
  function drop(k) { try { ZLS.removeItem(k); } catch (e) {} }
  function parse(t) {
    try { var d = JSON.parse(t); return d && Array.isArray(d.players) ? d : null; } catch (e) { return null; }
  }
  /* who is in the record: when this changes, the spare copy follows at once, so a deleted child or an old password
     does not stay in it */
  function people(d) {
    var kids = d.players.filter(Boolean), fams = (Array.isArray(d.parents) ? d.parents : []).filter(Boolean);
    return { ids: kids.concat(fams).map(function (q) { return q.id; }), key: JSON.stringify([kids.map(function (q) { return q.id; }), fams]) };
  }
  /* an old spare copy that cannot be replaced is worse than none, and it takes the room the record needs */
  function seen(who) { known = who.key; ids = who.ids; }
  function spare(text) { if (put(SPARE, text)) at = Date.now(); else drop(SPARE); }
  function tell(bad) {
    if (api.failed === bad) return;
    api.failed = bad;
    asked.forEach(function (f) { f(bad); });
  }
  api.onchange = function (f) { asked.push(f); };
  /* the record as it was saved, or null on a new device; news: 'spare' = taken from the spare copy, 'lost' = there was none */
  api.read = function () {
    var text = get(MAIN), copy = get(SPARE), d = parse(text), s;
    if (d) {
      seen(people(d));
      if (copy === text) at = Date.now(); else spare(text);
      return d;
    }
    s = parse(copy);
    if (s) { seen(people(s)); api.news = 'spare'; put(MAIN, copy); return s; }
    if (text && text !== 'null') { api.news = 'lost'; put(BAD, text); }
    return null;
  };
  api.write = function (d) {
    var text = JSON.stringify(d), who = people(d), ok = put(MAIN, text);
    if (!ok && get(SPARE)) { drop(SPARE); at = 0; ok = put(MAIN, text); }
    if (ok) {
      if (who.key !== known || Date.now() - at > EVERY) spare(text);
      if (ids.some(function (id) { return who.ids.indexOf(id) < 0; })) drop(BAD);
      seen(who);
    }
    tell(!ok);
    return ok;
  };
  return api;
})();
