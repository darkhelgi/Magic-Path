/* The lullaby about sleepy digits (2.74): a picture for every verse and the words along with the song. It stands first in the
   album of tales and is open from the start. The window is the one of the tales (82_tales.css); the pictures lie packed
   in the page (art/lullaby.json), the song is song-sleep. In Russian only: it is sung in Russian. */
var Lullaby = (function () {
  'use strict';
  var TITLE = 'Цифры засыпают', LANGS = ['ru'], END = 217.5, DARK = 212, W = 1536, H = 864;
  /* the picture of a verse, then its lines with the second each one begins at */
  var VERSES = [
    ['in', [13.3, 'Ночь пришла на мягких лапках,'], [16.5, 'Тихо в сказочном лесу.'], [19.8, 'Топ-топ-топ! Шагают цифры,'], [22.9, 'Каждая поёт: «Несу!»']],
    ['1', [26, 'Вот Один пыхтит: «Ух-ух!'], [29.2, 'Я несу подушку-пух!»'], [32.4, 'Повернулась, разбежалась —'], [35.4, 'Раз! Одна подушка! Плюх!']],
    ['2', [40.4, 'Что за горка к нам шагает?'], [43.7, 'Это цифра Два идёт!'], [46.7, 'Два пушистых одеяльца,'], [49.9, 'Из-под них чуть слышно: «Вот!»']],
    ['3', [53.1, 'Прыг! Прыг! Прыг! Три зайки в ряд —'], [57, 'Цифра Три ведёт зайчат.'], [60, '«Ушки — спать, и лапки — спать,'], [63.2, 'И хвостам пора в кровать!»']],
    ['R', [67.1, 'Баю-баю, баю-бай,'], [70, 'Глазки, глазки закрывай.']],
    ['4', [79.5, 'А Четыре на дорожке'], [82.5, 'Позвала: «Кис-кис! Кис-кис!»'], [85.7, 'И пришли четыре кошки,'], [88.6, 'И клубочком улеглись.']],
    ['5', [91.65, 'Цифра Пять ладошкой тёплой'], [94.5, 'Гладит: пальчиков-то пять!'], [97.8, '«Раз, два, три, четыре… Сбилась!'], [101.2, 'Надо заново считать!»']],
    ['6', [103.9, 'Цифра Шесть тихонько дует:'], [106.9, 'Фу-у! Шесть пёрышек летят.'], [110.1, 'Тише, пёрышки, не надо'], [113, 'Щекотать у нас зайчат!']],
    ['R', [116.2, 'Баю-баю, баю-бай,'], [119.1, 'Глазки, глазки закрывай.']],
    ['7', [128.5, 'Цифра Семь ведёт овечек,'], [131.4, 'Семь кудрявых: «Бе-бе-бе!»'], [134.5, 'Все зевают по дороге,'], [137.7, 'А идут, идут — к тебе!']],
    ['8', [140.7, 'Цифра Восемь из кармашка'], [143.7, 'Выпускает светлячков:'], [146.7, 'Восемь маленьких, зелёных,'], [149.8, 'Сонных-сонных огоньков.']],
    ['9', [152.8, 'Цифра Девять — прыг на крышу!'], [155.9, 'Дзинь! — и звёздочка зажглась.'], [159, 'Дзинь! Ещё! И вот их девять'], [162.2, 'В небе светится для нас.']],
    ['0', [167.1, 'Цифра Ноль пришла последней,'], [170.6, 'Ничего не принесла.'], [173.9, 'Тсс… Ни шороха, ни звука.'], [177.1, 'Всех кружочком обняла.']],
    ['end', [180.3, 'Спят зайчата, спят овечки,'], [183.7, 'Кошки спят и светлячки.'], [186.9, 'Цифры тоже засыпают,'], [190, 'Сняли на ночь башмачки.']],
    ['R', [195.3, 'Баю-баю, баю-бай,'], [198.3, 'Глазки, глазки закрывай.']],
    ['R', [201.7, 'Баю-баю, баю-бай,'], [204.8, 'Глазки, глазки закрывай.']]
  ];
  /* the fireflies leave the pocket one after another; every star lights up with its sound */
  var FLIES = [[520, 330], [610, 190], [700, 390], [745, 110], [830, 270], [930, 170], [560, 90], [880, 410]], POCKET = [375, 475];
  var STARS = [[650, 150], [790, 300], [860, 90], [980, 230], [1080, 390], [1140, 110], [1270, 270], [1370, 120], [1430, 380]];
  var FLY = FLIES.map(function (p, i) { return 143.9 + i * 0.62; }), LIT = [155.9, 159, 159.45, 159.75, 160.05, 160.35, 160.65, 160.95, 161.25];
  var art = null;
  function pictures() {
    if (!art) { var el = document.getElementById('art-lullaby'); art = JSON.parse(el.textContent); el.parentNode.removeChild(el); }
    return art;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function begins(v) { return v ? VERSES[v][1][0] - 0.35 : 0; }
  function verseAt(t) { var v = 0; while (v + 1 < VERSES.length && begins(v + 1) <= t) v++; return v; }
  function star(r) {
    var i, q, a, out = [];
    for (i = 0; i < 10; i++) { q = i % 2 ? r * 0.52 : r; a = i * Math.PI / 5 - Math.PI / 2; out.push((q * Math.cos(a)).toFixed(1) + ',' + (q * Math.sin(a)).toFixed(1)); }
    return out.join(' ');
  }

  /* o: song { load(), play(second) → promise of true when it sounds, time() } or null with the sound off, stop(), reduce,
     listenIcon and the labels → promise of { done: it was heard to the end } */
  function open(o) {
    return new Promise(function (resolve) {
      var A = pictures(), box = document.createElement('div'), gone = false, turn = 0, tick = null, clock = null, verse = -1, line = -2, layer = 0;
      box.className = 'tl-box is-verse';
      box.innerHTML = '<div class="tl-win is-lull' + (o.reduce ? ' is-still' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(TITLE) + '">' +
        '<div class="tl-field"><img class="ll-far" alt="" draggable="false"><svg class="ll-near" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
        '<defs><radialGradient id="ll-fly"><stop offset="0" stop-color="#e1ffa0"/><stop offset=".3" stop-color="#aaff6e" stop-opacity=".7"/><stop offset="1" stop-color="#aaff6e" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="ll-star"><stop offset="0" stop-color="#ffe182" stop-opacity=".6"/><stop offset="1" stop-color="#ffe182" stop-opacity="0"/></radialGradient>' +
        '<clipPath id="ll-clip"><rect width="' + W + '" height="' + H + '"/></clipPath></defs><g clip-path="url(#ll-clip)">' +
        [0, 1].map(function () { return '<g class="ll-scene"><g class="ll-zoom"><image width="' + W + '" height="' + H + '"/><g class="ll-more"></g></g></g>'; }).join('') + '</g></svg><div class="ll-dark"></div>' +
        '<button type="button" class="tl-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<button type="button" class="tl-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="tl-foot"><p class="tl-text"></p>' +
        '<button type="button" class="tl-next" aria-label="' + esc(o.nextLabel) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg></button></div></div>';
      document.body.appendChild(box);
      var win = box.querySelector('.tl-win'), text = box.querySelector('.tl-text'), far = box.querySelector('.ll-far'), scenes = box.querySelectorAll('.ll-scene');

      function picture(v) {
        var k = VERSES[v][0], g, span = (v + 1 < VERSES.length ? begins(v + 1) : END) - begins(v);
        if (win.getAttribute('data-scene') === k) return;
        win.setAttribute('data-scene', k);
        layer = 1 - layer; g = scenes[layer]; far.src = A[k];
        g.querySelector('image').setAttribute('href', A[k]);
        g.querySelector('.ll-more').innerHTML = k === '8' ? FLIES.map(function (p) {
          return '<g class="ll-fly" style="transform:translate(' + POCKET[0] + 'px,' + POCKET[1] + 'px)" data-to="' + p.join(' ') + '"><g><circle r="62" fill="url(#ll-fly)"/><circle r="6.5" fill="#f6ffd0"/></g></g>';
        }).join('') : k === '9' ? STARS.map(function (p) {
          return '<g transform="translate(' + p.join(' ') + ')"><g class="ll-star"><circle r="85" fill="url(#ll-star)"/><polygon points="' + star(26) + '"/></g></g>';
        }).join('') : '';
        /* the picture slowly comes nearer or goes away while its verse is sung */
        var z = g.querySelector('.ll-zoom'); z.style.animation = 'none'; z.getBoundingClientRect();
        z.style.animation = 'll-zoom ' + (span + 1.5).toFixed(1) + 's linear ' + (v % 2 ? 'reverse ' : '') + 'both';
        g.parentNode.appendChild(g); g.classList.remove('is-on'); g.getBoundingClientRect(); g.classList.add('is-on');
      }
      function words() {
        text.innerHTML = verse < 0 ? '<span class="is-on">' + esc(TITLE) + '</span>' : VERSES[verse].slice(1).map(function (q, i) { return '<span' + (i === line ? ' class="is-on"' : '') + '>' + esc(q[1]) + '</span>'; }).join('<br>');
      }
      function lights(sel, times, t) {
        Array.prototype.forEach.call(scenes[layer].querySelectorAll(sel), function (el, i) {
          if (t < times[i] || el.classList.contains('is-on')) return;
          el.classList.add('is-on');
          if (el.getAttribute('data-to')) el.style.transform = 'translate(' + el.getAttribute('data-to').split(' ').join('px,') + 'px)';
        });
      }
      function show(t) {
        var v = verseAt(t), i = -1, first = v === 0 && t < VERSES[0][1][0] - 0.35, now;
        picture(v);
        VERSES[v].slice(1).forEach(function (q, j) { if (t >= q[0] - 0.1) i = j; });
        now = first ? -1 : v;
        if (now !== verse || i !== line) { verse = now; line = i; win.setAttribute('data-verse', first ? 'title' : String(v)); words(); }
        lights('.ll-fly', FLY, t); lights('.ll-star', LIT, t);
        win.classList.toggle('is-over', t >= DARK);
        if (t >= END) close(true);
      }
      /* from a second of the song; with the sound off, or if the song does not sound, a clock goes on instead of it */
      function play(from) {
        var my = ++turn; clearInterval(tick); clock = null; show(from);
        function silent() { var t0 = Date.now(); clock = function () { return from + (Date.now() - t0) / 1000; }; }
        if (!o.song) silent();
        else o.song.play(from).then(function (heard) { if (my !== turn || gone) return; if (heard) clock = o.song.time; else silent(); });
        tick = setInterval(function () { var t = clock ? clock() : -1; if (t >= from) show(t); }, 80);
      }
      function close(done) {
        if (gone) return;
        gone = true; turn++; clearInterval(tick); o.stop();
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve({ done: done === true });
      }
      box.querySelector('.tl-listen').addEventListener('click', function () { play(0); });
      box.querySelector('.tl-next').addEventListener('click', function () { var v = verse + 1; if (v < VERSES.length) play(VERSES[v][1][0] - 0.3); else close(true); });
      box.querySelector('.tl-close').addEventListener('click', function () { close(); });
      play(0);
    });
  }
  return { open: open, title: TITLE, cover: function () { return pictures().in; }, has: function (lang) { return LANGS.indexOf(lang) >= 0; } };
})();
