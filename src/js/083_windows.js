/* The game inside the Windows program (2.72, windows/src/main.rs): the same page, plus the way out, the full screen
   of the window and the offer of a new version. window.__TAURI__ is made by the program; in a browser there is
   no such object and nothing here happens. */
var Desktop = (function () {
  var T = window.__TAURI__ && window.__TAURI__.core;
  if (!T) return { on: false, words: function () {} };
  function call(cmd, args) { return T.invoke(cmd, args); }

  window.close = function () { call('quit'); };

  /* ---------- full screen: of the window itself, so the game (Full in 08_main.js) sees a browser that allows it ----------
     F11 takes the window out of it, and then a tap does not bring it back until F11 or the next start. */
  var full = true, held = false, root = document.documentElement;
  function screenTo(on) { full = on; return call('full_screen', { on: on }).catch(function () {}); }
  root.requestFullscreen = function () { return held ? Promise.resolve() : screenTo(true); };
  document.exitFullscreen = function () { return screenTo(false); };
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: function () { return full ? root : null; } });

  /* a small child presses every key and both buttons of the mouse: reloading, printing and the browser's own menu are not for a game */
  document.addEventListener('keydown', function (e) {
    var k = e.code;
    if (k === 'F11') { e.preventDefault(); if (!e.repeat) { held = full; screenTo(!full); } return; }
    if (k === 'F5' || k === 'F7' || k === 'F3' || k === 'BrowserRefresh' || k === 'BrowserBack' || k === 'BrowserForward' ||
      (e.altKey && (k === 'ArrowLeft' || k === 'ArrowRight')) ||
      (e.ctrlKey && /^Key[RPFGJSU]$/.test(k))) e.preventDefault();
  }, true);
  document.addEventListener('contextmenu', function (e) {
    if (!(e.target.closest && e.target.closest('input, textarea'))) e.preventDefault();
  });

  /* ---------- a new version ----------
     The strip is seen on the title screens only (96_windows.css). The game goes on while the new version is being
     downloaded, and closes for it only on a title screen, never in the middle of a path. */
  var STILL = 6000; /* so long on the title screen: the save of the path just ended is on the disk by then */
  var bar = null, version = '', state = '', done = 0;
  function he() { return LANG === 'he'; }
  function words() {
    if (!bar) return;
    var v = '\u2068' + version + '\u2069';
    bar.querySelector('span').textContent =
      state === 'load' ? (he() ? 'הגרסה החדשה יורדת: ' : 'Скачиваю новую версию: ') + done + '%' :
      state === 'ready' ? (he() ? 'המשחק ייסגר וייפתח מחדש בגרסה ' + v : 'Игра закроется и откроется снова, уже ' + v) :
      state === 'fail' ? (he() ? 'העדכון לא הצליח. בדקו את החיבור לאינטרנט ונסו שוב' : 'Не получилось обновить. Проверьте интернет и попробуйте ещё раз') :
      (he() ? 'יצאה גרסה חדשה של המשחק: ' : 'Вышла новая версия игры: ') + v;
    var go = bar.querySelector('.u-go'), later = bar.querySelector('.u-later');
    go.textContent = he() ? 'עדכון' : 'Обновить'; later.textContent = he() ? 'אחר כך' : 'Позже';
    go.hidden = later.hidden = state === 'load' || state === 'ready';
  }
  function set(s) { state = s; words(); }
  function title() { return /^(start|who)$/.test(document.getElementById('app').getAttribute('data-phase')) && document.getElementById('parents').hidden; }
  function calm() { /* resolves after STILL ms in a row on a title screen */
    return new Promise(function (ok) {
      var since = 0, t = setInterval(function () {
        if (!title()) { since = 0; return; }
        since = since || Date.now();
        if (Date.now() - since >= STILL) { clearInterval(t); ok(); }
      }, 300);
    });
  }
  /* 3.7: first the pictures, songs and phrases that have changed, then a small installer without them. If anything
     goes wrong on the way, the whole installer is downloaded, as before */
  function load(light) {
    var ch = new T.Channel();
    ch.onmessage = function (pc) { done = light ? 50 + Math.round(pc / 2) : pc; words(); };
    return call('update_download', { progress: ch, light: light });
  }
  function update() {
    done = 0; set('load');
    Pack.list(version).then(function (mods) { return Pack.stock(mods, function (k) { done = Math.round(k * 50); words(); }); })
      .then(function () { return load(true); })
      .catch(function (e) { console.info('[update]', e); done = 0; words(); return load(false); }).then(function () { set('ready'); return calm(); })
      .then(function () { return call('update_install'); })
      .catch(function (e) { console.warn('[update]', e); bar.title = String(e); set('fail'); });
  }
  function offer(v) {
    version = String(v).replace(/\.0$/, '');
    bar = document.createElement('div'); bar.className = 'newver'; bar.setAttribute('role', 'status');
    bar.innerHTML = '<span></span><button type="button" class="u-go"></button><button type="button" class="u-later"></button>';
    bar.querySelector('.u-go').addEventListener('click', update);
    bar.querySelector('.u-later').addEventListener('click', function () { bar.remove(); bar = null; });
    document.body.appendChild(bar);
    set('new');
  }
  /* no internet: the question waits for the next start */
  window.addEventListener('load', function () {
    call('update_check').then(function (v) { if (v) offer(v); }, function (e) { console.info('[update]', e); });
  });
  return { on: true, words: words };
})();
