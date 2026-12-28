/* My voice (2.39): the narrator speaks with a parent's recorded voice.
   The voice is recorded on a separate page (recorder.html, built next to the game) and saved as a zip:
   voice.json (what each file says) + one audio file per phrase. The zip is built into the game
   (src/voice/voice.zip → <script id="voice-pack">); a parent can also load a newer zip from the parents' menu.
   The narrator plays a sentence from clips when the whole sentence, or every piece of it, is recorded;
   otherwise the speech synthesizer reads it as before. This file is shared by the game and the recorder page. */
var MyVoice = (function () {
  'use strict';
  var DB_NAME = 'tropinka-voice', STORE = 'clips';
  var idx = {};            /* lang|key -> {lang, key, text, a, b, g, blob} */
  var bufs = {};           /* lang|key -> decoded AudioBuffer */
  var maxWords = { ru: 1, he: 1 }, packCount = 0, loadedCount = 0;
  var ready = null, ac = null, playing = null, listeners = [];

  /* ---------- the key of a phrase: what it says, without punctuation, stress marks and direction marks ---------- */
  function norm(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFC'); } catch (e) {}
    return s.replace(/[\u2066-\u2069\u200e\u200f\u0301]/g, '')
      .replace(/[.,!?:;«»"“”„()…\u05C3<>=]/g, ' ')
      .replace(/\s[—–-]\s/g, ' ').replace(/\u05BE(?=\d)/g, '\u05BE ')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function id(lang, key) { return lang + '|' + key; }
  function notify() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
  function remember(c) {
    idx[id(c.lang, c.key)] = c;
    delete bufs[id(c.lang, c.key)];
    var n = c.key.split(' ').length;
    if (n > (maxWords[c.lang] || 1)) maxWords[c.lang] = n;
  }

  /* ---------- a small IndexedDB wrapper (the recorder page keeps its takes in it too) ---------- */
  function store(name) {
    function open() {
      return new Promise(function (res, rej) {
        if (!window.indexedDB) return rej(new Error('no indexedDB'));
        var r = indexedDB.open(name, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
    }
    function tx(mode, fn) {
      return open().then(function (db) {
        return new Promise(function (res, rej) {
          var t = db.transaction(STORE, mode), out = fn(t.objectStore(STORE));
          t.oncomplete = function () { db.close(); res(out && 'result' in out ? out.result : out); };
          t.onerror = t.onabort = function () { db.close(); rej(t.error); };
        });
      });
    }
    return {
      all: function () { return tx('readonly', function (st) { return st.getAll(); }).then(function (a) { return a || []; }); },
      get: function (k) { return tx('readonly', function (st) { return st.get(k); }); },
      put: function (rec) { return tx('readwrite', function (st) { st.put(rec); }); },
      putAll: function (recs) { return tx('readwrite', function (st) { recs.forEach(function (r) { st.put(r); }); }); },
      del: function (k) { return tx('readwrite', function (st) { st.delete(k); }); },
      clear: function () { return tx('readwrite', function (st) { st.clear(); }); }
    };
  }
  var loaded = store(DB_NAME);   /* a zip the parent loaded in the parents' menu: it wins over the built-in voice */

  /* ---------- zip without compression (audio is already compressed) ---------- */
  var CRC = (function () {
    var t = [], c, n, k;
    for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {   /* files: [{name, data: Uint8Array}] -> Blob */
    var enc = new TextEncoder(), parts = [], cd = [], off = 0;
    function h16(v) { return [v & 255, (v >>> 8) & 255]; }
    function h32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      var lh = [].concat(h32(0x04034b50), h16(20), h16(0x0800), h16(0), h16(0), h16(0x21), h32(crc), h32(sz), h32(sz), h16(nm.length), h16(0));
      parts.push(new Uint8Array(lh), nm, f.data);
      cd.push(new Uint8Array([].concat(h32(0x02014b50), h16(20), h16(20), h16(0x0800), h16(0), h16(0), h16(0x21), h32(crc), h32(sz), h32(sz),
        h16(nm.length), h16(0), h16(0), h16(0), h16(0), h32(0), h32(off))), nm);
      off += lh.length + nm.length + sz;
    });
    var cdSize = cd.reduce(function (s, p) { return s + p.length; }, 0);
    var end = new Uint8Array([].concat(h32(0x06054b50), h16(0), h16(0), h16(files.length), h16(files.length), h32(cdSize), h32(off), h16(0)));
    return new Blob(parts.concat(cd, [end]), { type: 'application/zip' });
  }
  function unzip(ab) {   /* -> Promise of {name: Uint8Array} */
    var u = new Uint8Array(ab), dv = new DataView(ab), dec = new TextDecoder(), e = -1, i;
    for (i = u.length - 22; i >= Math.max(0, u.length - 65600); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) return Promise.reject(new Error('not a zip'));
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), jobs = [], out = {};
    for (i = 0; i < n; i++) {
      var method = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true),
        xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var name = dec.decode(u.subarray(p + 46, p + 46 + nl));
      var start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u.slice(start, start + csz);
      if (method === 0) out[name] = data;
      else if (method === 8 && window.DecompressionStream) {
        jobs.push((function (nm, d) {
          return new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()
            .then(function (x) { out[nm] = new Uint8Array(x); });
        })(name, data));
      }
      p += 46 + nl + xl + cl;
    }
    return Promise.all(jobs).then(function () { return out; });
  }
  /* a voice zip -> clips [{lang, key, text, a, b, g, blob}] */
  function readPack(ab) {
    return unzip(ab).then(function (files) {
      var j = files['voice.json'];
      if (!j) throw new Error('no voice.json');
      var m = JSON.parse(new TextDecoder().decode(j)), out = [];
      (m.clips || []).forEach(function (c) {
        var d = files[c.file];
        if (!d || !c.key || !c.lang) return;
        out.push({ lang: c.lang, key: c.key, text: c.text || c.key, a: +c.a || 0, b: +c.b || 0, g: +c.g || 1, fix: c.fix ? 1 : 0, blob: new Blob([d], { type: c.mime || '' }) });
      });
      return out;
    });
  }
  function extOf(mime) { return /ogg/.test(mime) ? 'ogg' : /mp4|aac|m4a/.test(mime) ? 'm4a' : /wav/.test(mime) ? 'wav' : /mpeg|mp3/.test(mime) ? 'mp3' : 'webm'; }
  /* clips -> a voice zip */
  function writePack(clips) {
    var n = {};
    return Promise.all(clips.map(function (c) { return c.blob.arrayBuffer(); })).then(function (abs) {
      var files = [], list = [];
      clips.forEach(function (c, i) {
        n[c.lang] = (n[c.lang] || 0) + 1;
        var slug = c.key.replace(/[^0-9a-zа-яё\u05D0-\u05EA]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'x';
        var name = c.lang + '/' + String(n[c.lang]).padStart(4, '0') + '_' + slug + '.' + extOf(c.blob.type || '');
        files.push({ name: name, data: new Uint8Array(abs[i]) });
        list.push({ lang: c.lang, key: c.key, text: c.text, file: name, mime: c.blob.type || '', a: +(+c.a).toFixed(3), b: +(+c.b).toFixed(3), g: +(+c.g).toFixed(3), fix: c.fix ? 1 : undefined });
      });
      files.unshift({ name: 'voice.json', data: new TextEncoder().encode(JSON.stringify({ game: 'tropinka', version: 1, clips: list }, null, 1)) });
      return zip(files);
    });
  }

  /* ---------- the voice the game has: built in ---------- */
  function take(pack) {
    return Pack.each(pack, function (ab) { return readPack(ab).then(function (cl) { cl.forEach(remember); packCount += cl.length; notify(); }); }).catch(function () {});
  }
  /* on the site the voice of the other language is fetched only when the game is switched to it */
  var spoken = {};
  function speak(lang) {
    if (!Pack.parts || spoken[lang]) return spoken[lang] || load();
    return (spoken[lang] = take('voice-' + lang));
  }
  function load() {
    if (ready) return ready;
    var built = Pack.parts ? speak(LANG) : take('voice-pack');
    /* 2.39: the game no longer loads a voice from a file (Oleg: the built-in voice is the one); anything loaded
       before is forgotten, or the old home recordings would keep speaking over the built-in voice */
    ready = built.then(function () { return loaded.clear(); }).then(function () { loadedCount = 0; notify(); }, function () { notify(); });
    return ready;
  }
  function importZip(file) {
    return file.arrayBuffer().then(readPack).then(function (cl) {
      return loaded.putAll(cl.map(function (c) { c.id = id(c.lang, c.key); return c; })).then(function () {
        cl.forEach(remember); loadedCount += cl.length; notify();
        return cl.length;
      });
    });
  }
  /* forget what the parent loaded and go back to the built-in voice */
  function dropLoaded() {
    return loaded.clear().then(function () { idx = {}; bufs = {}; ready = null; spoken = {}; packCount = 0; loadedCount = 0; return load(); });
  }

  /* ---------- sound ---------- */
  function ctx() {
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ac = new C(); } catch (e) { return null; }
    }
    if (ac.state === 'suspended') { try { ac.resume().catch(function () {}); } catch (e) {} }
    return ac;
  }
  function decode(blob) {
    var a = ctx();
    if (!a) return Promise.reject(new Error('no audio'));
    return blob.arrayBuffer().then(function (ab) {
      return new Promise(function (res, rej) {
        var p = a.decodeAudioData(ab, res, rej);
        if (p && p.then) p.then(res, rej);
      });
    });
  }
  /* where the voice starts and ends, and how loud it should be made */
  /* where the voice starts and ends: 10 ms frames in dB against the noise floor and the voice level,
     so a breath or a mouse click at the edges is left out and a soft last consonant is kept.
     The cut keeps the same 20 ms before the voice and 40 ms after it on every clip, so joins sound even. */
  var EDGE_IN = 0.02, EDGE_OUT = 0.04;
  function measure(buf) {
    var d = buf.getChannelData(0), n = d.length, sr = buf.sampleRate, peak = 0, i, k;
    for (i = 0; i < n; i++) { var v = Math.abs(d[i]); if (v > peak) peak = v; }
    if (peak < 0.003) return { a: 0, b: buf.duration, g: 1, quiet: true };
    var w = Math.round(sr * 0.01), f = Math.floor(n / w), db = [];
    for (k = 0; k < f; k++) { var q = 0; for (i = k * w; i < (k + 1) * w; i++) q += d[i] * d[i]; db.push(10 * Math.log(q / w + 1e-12) / Math.LN10); }
    var so = db.slice().sort(function (x, y) { return x - y; }), top = so[Math.min(f - 1, Math.floor(f * 0.95))];
    var thr = Math.max(so[Math.floor(f * 0.1)] + 12, top - 30), segs = [], core = [];
    function up(j) { return j < f && db[j] > thr; }
    for (k = 0; k < f;) {
      if (!up(k)) { k++; continue; }
      var j = k, mx = -999;
      while (j < f && (up(j) || up(j + 1) || up(j + 2))) { if (db[j] > mx) mx = db[j]; j++; }
      segs.push([k, j, mx]); k = j;
    }
    segs.forEach(function (x) { if (x[1] - x[0] >= 6 && x[2] > top - 20) core.push(x); });
    var a = 0, b = buf.duration;
    if (core.length) {
      var on = core[0][0], off = core[core.length - 1][1];
      for (k = segs.length - 1; k >= 0; k--) if (segs[k][1] <= on && on - segs[k][1] <= 6 && segs[k][1] - segs[k][0] >= 3) on = segs[k][0];
      for (k = 0; k < segs.length; k++) if (segs[k][0] >= off && segs[k][0] - off <= 12 && segs[k][1] - segs[k][0] >= 3) off = segs[k][1];
      a = Math.max(0, on * w / sr - EDGE_IN); b = Math.min(buf.duration, off * w / sr + EDGE_OUT);
    }
    /* every phrase about equally loud: by the average loudness of the voice, without letting the peaks clip */
    var sq = 0, m = 0;
    for (i = Math.floor(a * sr); i < Math.min(n, Math.ceil(b * sr)); i++) { sq += d[i] * d[i]; m++; }
    var rms = Math.sqrt(sq / Math.max(1, m)) || peak / 4;
    return { a: a, b: b, g: Math.min(12, 0.95 / peak, 0.14 / rms), quiet: false };
  }
  function buffer(c) {
    var k = id(c.lang, c.key);
    if (c.buf) return Promise.resolve(c.buf);
    if (bufs[k] && idx[k] === c) return Promise.resolve(bufs[k]);
    return decode(c.blob).then(function (b) { b.cut = measure(b); /* fix: a soft first or last sound that measure() would lose, the edges are kept as they are in the pack */ if (c.fix && c.b > c.a) { b.cut.a = c.a; b.cut.b = Math.min(b.duration, c.b); } if (idx[k] === c) bufs[k] = b; return b; });
  }
  function stop() {
    if (playing) {
      var p = playing; playing = null;
      (p.srcs || []).forEach(function (s) { try { s.onended = null; s.stop(); } catch (e) {} });
      if (p.done) p.done(false);
    }
  }
  /* pieces of one sentence on the audio clock: the same short pause at every join, no timer jitter */
  function gap() { var v = +window.TROPINKA_VOICE_GAP; return v >= 0 ? v : 0.06; }
  var FADE = 0.008;
  function playList(list) {
    stop();
    var a = ctx();
    if (!a || !list || !list.length) return Promise.resolve(false);
    var me = { srcs: [] };
    playing = me;
    return Promise.all(list.map(buffer)).then(function (bs) {
      if (playing !== me) return false;
      return new Promise(function (res) {
        me.done = res;
        var t = a.currentTime + 0.03, last = null;
        try {
          bs.forEach(function (b, i) {
            var c = list[i], cut = b.cut || {};
            var from = cut.b ? cut.a : (c.a || 0), to = cut.b ? cut.b : (c.b && c.b > from ? c.b : b.duration);
            var len = Math.max(0.05, to - from), vol = cut.b ? cut.g : (c.g || 1);
            var src = a.createBufferSource(), g = a.createGain();
            src.buffer = b; src.connect(g); g.connect(a.destination);
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + FADE);
            g.gain.setValueAtTime(vol, t + len - FADE); g.gain.linearRampToValueAtTime(0, t + len);
            src.start(t, from, len);
            me.srcs.push(src); last = src;
            t += len + gap();
          });
        } catch (e) { stop(); return res(false); }
        last.onended = function () { if (playing === me) { playing = null; res(true); } };
      });
    }, function () { if (playing === me) playing = null; return false; });
  }

  /* ---------- a sentence as recorded pieces: the fewest pieces that cover every word ---------- */
  function split(key, has, L) {
    var w = key.split(' '), n = w.length, best = [0], from = [0], i, j;
    for (i = 1; i <= n; i++) {
      best[i] = Infinity;
      for (j = Math.max(0, i - L); j < i; j++) {
        if (best[j] === Infinity || best[j] + 1 >= best[i]) continue;
        if (has(w.slice(j, i).join(' '))) { best[i] = best[j] + 1; from[i] = j; }
      }
    }
    if (best[n] === Infinity) return null;
    var out = [];
    for (i = n; i > 0; i = from[i]) out.unshift(w.slice(from[i], i).join(' '));
    return out;
  }
  function plan(lang, text) {
    var key = norm(text);
    if (!key) return null;
    var p = split(key, function (k) { return !!idx[id(lang, k)]; }, maxWords[lang] || 1);
    return p ? p.map(function (k) { return idx[id(lang, k)]; }) : null;
  }
  /* the same against any set of keys: what a list of phrases would cover */
  function covers(text, keys, L) { var k = norm(text); return !k || !!split(k, function (q) { return !!keys[q]; }, L); }
  function count(lang) { var c = 0; for (var k in idx) if (idx[k].lang === lang) c++; return c; }
  function isOn() { try { return localStorage.getItem('zl-myvoice') !== 'off'; } catch (e) { return true; } }
  function setOn(v) { try { localStorage.setItem('zl-myvoice', v ? 'on' : 'off'); } catch (e) {} }

  /* ---------- the microphone (recorder page) ---------- */
  var Mic = {
    stream: null, rec: null, chunks: [],
    start: function () {
      var self = this;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return Promise.reject(new Error('nomic'));
      var get = self.stream && self.stream.active ? Promise.resolve(self.stream)
        : navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      return get.then(function (s) {
        self.stream = s; self.chunks = [];
        var opt = {};
        ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'].some(function (t) {
          if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) { opt.mimeType = t; return true; }
          return false;
        });
        self.rec = new MediaRecorder(s, opt);
        self.rec.ondataavailable = function (e) { if (e.data && e.data.size) self.chunks.push(e.data); };
        self.rec.start();
      });
    },
    stop: function () {
      var self = this;
      return new Promise(function (res) {
        if (!self.rec || self.rec.state === 'inactive') return res(null);
        self.rec.onstop = function () { res(new Blob(self.chunks, { type: self.rec.mimeType || 'audio/webm' })); };
        self.rec.stop();
      });
    },
    recording: function () { return !!(this.rec && this.rec.state === 'recording'); },
    off: function () { if (this.stream) { this.stream.getTracks().forEach(function (t) { t.stop(); }); this.stream = null; } }
  };

  return {
    norm: norm, plan: plan, covers: covers, split: split, play: playList, stop: stop, ready: load, speak: speak, onChange: function (f) { listeners.push(f); },
    count: count, packCount: function () { return packCount; }, loadedCount: function () { return loadedCount; },
    on: isOn, setOn: setOn, importZip: importZip, dropLoaded: dropLoaded,
    /* for the recorder page */
    store: store, readPack: readPack, writePack: writePack, decode: decode, measure: measure, ctx: ctx, mic: Mic
  };
})();
