
/* The diary of adventures (2.85): one book for everything the child has found on the trails. A tab for the monsters, a tab
   for the potions (only once window.Potion is in the game). One page shows a shelf of small pictures, the other page tells
   about the picked one. What is not found yet is a pencil shape.
   The diary keeps nothing of its own: monsters are P.met and P.album, potions P.potion.got and P.potion.rec. */
var Diary = (function () {
  var at = { tab: 'mon', page: {}, pick: {} }, whose = null; /* where the book was left open, until the game is closed */
  var BOX = 320; /* the side of the square a monster is drawn in */

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function range(a, b) { var r = []; for (; a < b; a++) r.push(a); return r; }
  function times(n, he) {
    if (he) return n === 1 ? 'פַּעַם אַחַת' : n === 2 ? 'פַּעֲמַיִם' : n + ' פְּעָמִים';
    var few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
    return n + (few ? ' раза' : ' раз');
  }
  /* strokes in fives, the way things are counted by hand; more than twenty is only a number */
  function tally(n) {
    if (n < 1 || n > 20) return '';
    var s = '', x = 4, k;
    for (k = 1; k <= n; k++) {
      if (k % 5) { s += 'M' + x + ' ' + (3 + k % 2) + 'l' + (k % 3 - 1) + ' 21'; x += 7; }
      else { s += 'M' + (x - 33) + ' 20L' + (x - 1) + ' 7'; x += 8; }
    }
    return '<svg class="dtally" viewBox="0 0 ' + x + ' 28" width="' + x + '" height="28" aria-hidden="true"><path d="' + s + '"/></svg>';
  }

  /* ---------- the two kinds of finds ---------- */
  var PLACES = ['forest', 'mountain', 'cave'];
  var PLACE = { ru: { forest: 'в лесу', mountain: 'в горах', cave: 'в пещере' }, he: { forest: 'בַּיַּעַר', mountain: 'בֶּהָרִים', cave: 'בַּמְּעָרָה' } };
  function monsters(P, he, little) {
    var where = PLACE[he ? 'he' : 'ru'], all = range(0, Monsters.COUNT);
    return {
      id: 'mon', label: he ? 'מִפְלַצּוֹנִים' : 'Монстрики', total: Monsters.COUNT,
      seen: function (i) { return !!P.met[i]; },
      pages: PLACES.map(function (h) {
        return { title: he ? where[h] : where[h].charAt(0).toUpperCase() + where[h].slice(1), items: all.filter(function (i) { return Monsters.def(i).home === h; }) };
      }),
      pic: function (i) { return '<canvas width="' + BOX + '" height="' + BOX + '" data-m="' + i + '"></canvas>'; },
      name: function (i) { return Monsters.name(i, he ? 'he' : 'ru'); },
      story: function (i) {
        var n = P.album[i] | 0, h = where[Monsters.def(i).home];
        return '<p>' + (he ? 'גָּר ' + h + '.' : 'Живёт ' + h + '.') + '</p>' +
          '<p>' + (n ? (he ? 'גֹּרַשׁ ' : 'Прогнан ') + times(n, he) + '.' : he ? 'עוֹד לֹא גֹּרַשׁ.' : 'Пока ни разу не прогнан.') + '</p>' + tally(n);
      },
      riddle: function (i) {
        var h = where[Monsters.def(i).home];
        return '<p>' + (he ? 'מִי זֶה? הוּא עוֹד מִסְתַּתֵּר ' + h + '.' : 'Кто это? Он ещё прячется ' + h + '.') + '</p>' +
          (little ? '<p class="dsmall">' + (he ? 'מִפְלַצּוֹנִים יוֹצְאִים אֶל הַשְּׁבִיל מִגִּיל 5.' : 'Монстрики выходят на тропу с 5 лет.') + '</p>' : '');
      }
    };
  }
  function potions(P, he) {
    var lang = he ? 'he' : 'ru', Po = window.Potion, own = P.potion || {}, got = own.got || {}, rec = own.rec || {}, SHELF = 15, pages = [], a;
    for (a = 0; a < Po.COUNT; a += SHELF) pages.push({ title: (he ? 'מַדָּף ' : 'Полка ') + (pages.length + 1), items: range(a, Math.min(a + SHELF, Po.COUNT)) });
    return {
      id: 'pot', label: he ? 'שִׁקּוּיִים' : 'Зелья', total: Po.COUNT, pages: pages,
      seen: function (i) { return got[i] > 0; },
      pic: function (i) { return '<img alt="" draggable="false" src="' + esc(Po.pic(i)) + '">'; },
      name: function (i) { return Po.name(i, lang); },
      story: function (i) {
        var how = rec[i] && Po.recipe ? Po.recipe(rec[i], lang) : '';
        return '<p>' + esc(Po.about(i, lang)) + '</p>' +
          (how ? '<p class="drecipe"><b>' + (he ? 'הַמַּתְכּוֹן' : 'Рецепт') + '</b>' + esc(how).replace(/(\d) /g, '$1&nbsp;') + '</p>' : '') +
          '<p>' + (he ? 'בֻּשַּׁל ' : 'Сварено ') + times(got[i] | 0, he) + '.</p>' + tally(got[i] | 0);
      },
      riddle: function () { return '<p>' + (he ? 'הַשִּׁקּוּי הַזֶּה עוֹד לֹא בֻּשַּׁל.' : 'Это зелье ещё не сварено.') + '</p>'; }
    };
  }

  /* ---------- drawing the monsters: the pictures may still be arriving or decoding, then look again shortly ---------- */
  function paint(box, P) {
    var left = Array.prototype.slice.call(box.querySelectorAll('canvas[data-m]')), tries = 0;
    (function again() {
      left = left.filter(function (c) {
        if (!c.isConnected) return false;
        var i = +c.getAttribute('data-m'), g = c.getContext('2d'), dark = !P.met[i], q = MonArt.reach(i) || [32, 32, 62, 2], k, r;
        g.clearRect(0, 0, c.width, c.height);
        /* as large as the square lets it be, in the middle, standing on its lower edge */
        k = BOX / Math.max(q[0] + q[1], q[2] + q[3]);
        g.save(); g.translate(BOX / 2 + (q[0] - q[1]) / 2 * k, BOX - q[3] * k); g.scale(k, k);
        r = MonArt.draw(g, MonArt.key(i), 's', { sil: dark });
        if (r === false) Monsters.draw(g, i, 'stay', 1.1, 0, { silhouette: dark });
        g.restore();
        return r === 'wait';
      });
      if (left.length && tries++ < 60) setTimeout(again, 150);
    })();
  }

  /* o: P the child's record, he Hebrew, who the child's name, little ages 3-4, key the child's id, back what the button does */
  function open(panel, o) {
    var P = o.P, he = o.he, tabs = [monsters(P, he, o.little)];
    if (window.Potion && window.Potion.COUNT) tabs.push(potions(P, he));
    if (whose !== o.key) { whose = o.key; at = { tab: 'mon', page: {}, pick: {} }; }
    function tab() { return tabs.filter(function (t) { return t.id === at.tab; })[0] || tabs[0]; }
    function count(t, list) { return list.filter(t.seen).length; }
    function every(t) { return t.pages.reduce(function (l, p) { return l.concat(p.items); }, []); }
    var arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';

    panel.innerHTML = '<section class="diary">' +
      '<header class="dhead"><button type="button" class="back-chip" id="btn-back">' + arrow.replace('<svg', '<svg fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"') + '<span>' + (he ? 'חֲזָרָה' : 'Назад') + '</span></button>' +
      '<h1 class="page-title">' + (he ? 'יוֹמַן <span>הַהַרְפַּתְקָאוֹת</span>' : 'Дневник <span>приключений</span>') + '</h1>' +
      '<div class="dtabs" role="tablist">' + tabs.map(function (t) {
        return '<button type="button" role="tab" class="dtab is-' + t.id + '" data-tab="' + t.id + '"><span>' + t.label + '</span> <b dir="ltr">' + count(t, every(t)) + '/' + t.total + '</b></button>';
      }).join('') + '</div></header>' +
      '<div class="dbook"><div class="dpage is-list"></div><div class="dpage is-entry" aria-live="polite"></div></div></section>';
    var list = panel.querySelector('.is-list'), entry = panel.querySelector('.is-entry');

    function drawEntry(turn) {
      var t = tab(), i = at.pick[t.id], seen = t.seen(i);
      entry.innerHTML = '<div class="dleaf' + (turn ? ' is-turn' : '') + '"><div class="dphoto' + (seen ? '' : ' is-dark') + '">' + t.pic(i) + '</div>' +
        '<div class="dtext"><h2>' + (seen ? esc(t.name(i)) : '?') + '</h2>' + (seen ? t.story(i) : t.riddle(i)) + '</div></div>';
      paint(entry, P);
      Array.prototype.forEach.call(list.querySelectorAll('.dcell'), function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-i') === i ? 'true' : 'false'); });
    }
    function drawList() {
      var t = tab(), n = at.page[t.id] || 0, page = t.pages[n], mine = page.items;
      if (mine.indexOf(at.pick[t.id]) < 0) at.pick[t.id] = mine.filter(t.seen).concat(mine)[0];
      Array.prototype.forEach.call(panel.querySelectorAll('.dtab'), function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === t.id ? 'true' : 'false'); });
      list.innerHTML = '<div class="dchap"><button type="button" class="dturn is-prev" aria-label="' + (he ? 'הָעַמּוּד הַקּוֹדֵם' : 'Предыдущая страница') + '"' + (n ? '' : ' disabled') + '>' + arrow + '</button>' +
        '<h2>' + page.title + ' <small dir="ltr">' + count(t, mine) + '/' + mine.length + '</small></h2>' +
        '<button type="button" class="dturn is-next" aria-label="' + (he ? 'הָעַמּוּד הַבָּא' : 'Следующая страница') + '"' + (n < t.pages.length - 1 ? '' : ' disabled') + '>' + arrow + '</button></div>' +
        '<div class="dshelf"><div class="dgrid' + (mine.length > 16 ? ' is-many' : '') + '">' + mine.map(function (i) {
          var seen = t.seen(i);
          return '<button type="button" class="dcell' + (seen ? '' : ' is-dark') + '" data-i="' + i + '" aria-label="' + (seen ? esc(t.name(i)) : he ? 'עוֹד לֹא נִמְצָא' : 'Ещё не найдено') + '">' + t.pic(i) + '</button>';
        }).join('') + '</div></div>';
      paint(list, P);
      drawEntry(true);
    }
    function turn(d) {
      var t = tab(), n = (at.page[t.id] || 0) + d;
      if (n < 0 || n >= t.pages.length) return;
      at.page[t.id] = n; drawList();
      var b = list.querySelector(d > 0 ? '.is-next' : '.is-prev');
      if (b.disabled) b = list.querySelector('.dturn:not(:disabled)');
      if (b) b.focus({ preventScroll: true });
    }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('dturn')) turn(b.classList.contains('is-next') ? 1 : -1);
      else { at.pick[tab().id] = +b.getAttribute('data-i'); drawEntry(true); }
    });
    /* the pages can be turned with a finger too */
    var from = null;
    list.addEventListener('touchstart', function (e) { from = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    list.addEventListener('touchend', function (e) {
      if (!from) return;
      var x = e.changedTouches[0].clientX - from[0], y = e.changedTouches[0].clientY - from[1];
      from = null;
      if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y)) turn((x < 0) === !he ? 1 : -1);
    }, { passive: true });
    Array.prototype.forEach.call(panel.querySelectorAll('.dtab'), function (b) {
      b.addEventListener('click', function () { at.tab = b.getAttribute('data-tab'); drawList(); });
    });
    panel.querySelector('#btn-back').addEventListener('click', o.back);
    drawList();
    panel.scrollTop = 0;
  }
  return { open: open };
})();
