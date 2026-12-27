/* The game inside the Android app (2.55). The app shows this same page and lends it what a page in an app does not have:
   window.TropinkaApp is made by android/app/src/main/java/com/magicpath/game/MainActivity.java. In a browser there is no
   such object and nothing here happens. window.AppCalls is what the app calls back. */
var App = (function () {
  var N = window.TropinkaApp;
  if (!N) return { on: false };

  /* ---------- the voice of the device, in the shape of the browser's own one, so the game does not see a difference ---------- */
  var said = {}, n = 0, onVoices = [];
  function Utterance(text) { this.text = String(text); this.lang = ''; this.voice = null; this.rate = 1; this.pitch = 1; this.onend = this.onerror = null; }
  function over(id, ok) {
    var u = said[id], f = u && (ok ? u.onend : u.onerror);
    delete said[id];
    if (f) f.call(u, { type: ok ? 'end' : 'error' });
  }
  function hush() { N.hush(); Object.keys(said).forEach(function (id) { over(id, false); }); }
  var synth = {
    getVoices: function () { try { return JSON.parse(N.voices()); } catch (e) { return []; } },
    speak: function (u) { var id = String(++n); said[id] = u; N.speak(id, u.text, u.lang || 'ru-RU', u.voice ? u.voice.name : '', +u.rate || 1, +u.pitch || 1); },
    cancel: hush,
    addEventListener: function (type, f) { if (type === 'voiceschanged') onVoices.push(f); }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true });

  /* ---------- a file: the app opens the system window "save as" ---------- */
  var files = {};
  function save(name, blob) { /* fails with {code: 'declined'} when the parent closed that window */
    return new Promise(function (ok, no) {
      var rd = new FileReader(), id = String(++n);
      rd.onerror = function () { no({ code: 'failed' }); };
      rd.onload = function () { files[id] = { ok: ok, no: no }; N.save(id, name, blob.type || 'application/octet-stream', String(rd.result).split(',')[1] || ''); };
      rd.readAsDataURL(blob);
    });
  }
  /* a picture made by the page itself opens in a new tab of a browser; here it would open instead of the game */
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a[href^="blob:"]')) e.preventDefault();
  }, true);

  /* ---------- sounds stop while the app is not on the screen ---------- */
  var players = [];
  ['AudioContext', 'webkitAudioContext'].forEach(function (k) {
    var Real = window[k];
    if (!Real) return;
    window[k] = function (o) { var c = new Real(o); players.push(c); return c; };
    window[k].prototype = Real.prototype;
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hush();
    players.forEach(function (c) { try { if (document.hidden) c.suspend(); else c.resume(); } catch (e) {} });
  });

  /* the keyboard makes the window lower: the field being filled must stay in sight */
  window.addEventListener('resize', function () {
    var f = document.activeElement;
    if (f && /^(INPUT|TEXTAREA)$/.test(f.tagName) && f.getBoundingClientRect().bottom > window.innerHeight) f.scrollIntoView({ block: 'center' });
  });

  window.close = function () { N.exit(); };

  /* ---------- "back": the window on top closes first; on the path itself the game asks whether to leave ---------- */
  function shown(sel) { var l = document.querySelectorAll(sel); return l.length ? l[l.length - 1] : null; }
  function back() {
    var box = shown('.exitbox .e-no');
    if (box) { box.click(); return; }
    if (shown('#bugbox, #method:not([hidden]), #parents:not([hidden])')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return;
    }
    box = shown('.bl-box .bl-close, .tl-box .tl-close, .pz-box .sc-close, .st-box .sc-close') || document.getElementById('btn-cancel') || document.getElementById('btn-back') || document.getElementById('btn-exit');
    if (box) box.click();
  }

  window.AppCalls = {
    back: back,
    spoke: over,
    voices: function () { onVoices.forEach(function (f) { f(); }); },
    saved: function (id, how) { var f = files[id]; delete files[id]; if (f) { if (how === 'ok') f.ok(); else f.no({ code: how }); } }
  };
  return { on: true, save: save };
})();
