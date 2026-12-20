/* My voice (2.39): a parent records the narrator's phrases in their own voice, right in the game.
   Clips live in this device's IndexedDB (shared by every copy of the game opened in this browser) and move
   between devices as a zip: voice.json (what each file says) + one audio file per phrase.
   The narrator plays a sentence from clips when the whole sentence, or every piece of it, is recorded;
   otherwise the speech synthesizer reads it as before. */
var MyVoice = (function () {
  'use strict';
  var DB_NAME = 'tropinka-voice', STORE = 'clips';
  var idx = {};            /* lang|key -> {lang, key, text, mime, a, b, g} (no audio: that is read when needed) */
  var bufs = {};           /* lang|key -> decoded AudioBuffer */
  var maxWords = { ru: 1, he: 1 };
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

  /* ---------- storage ---------- */
  function open() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no indexedDB'));
      var r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(STORE, mode), st = t.objectStore(STORE), out;
        out = fn(st);
        t.oncomplete = function () { db.close(); res(out && 'result' in out ? out.result : out); };
        t.onerror = t.onabort = function () { db.close(); rej(t.error); };
      });
    });
  }
  function meta(r) { return { lang: r.lang, key: r.key, text: r.text, mime: r.mime, a: r.a, b: r.b, g: r.g }; }
  function remember(r) {
    idx[id(r.lang, r.key)] = meta(r);
    var n = r.key.split(' ').length;
    if (n > (maxWords[r.lang] || 1)) maxWords[r.lang] = n;
  }
  function load() {
    if (ready) return ready;
    ready = tx('readonly', function (st) { return st.getAll(); }).then(function (all) {
      (all || []).forEach(remember);
      notify();
    }, function () {});
    return ready;
  }
  function notify() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
  function getRec(lang, key) { return tx('readonly', function (st) { return st.get(id(lang, key)); }); }
  function put(rec) {
    rec.id = id(rec.lang, rec.key);
    return tx('readwrite', function (st) { st.put(rec); }).then(function () { delete bufs[rec.id]; remember(rec); notify(); });
  }
  function del(lang, key) {
    return tx('readwrite', function (st) { st.delete(id(lang, key)); }).then(function () {
      delete idx[id(lang, key)]; delete bufs[id(lang, key)]; notify();
    });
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
  function measure(buf) {
    var d = buf.getChannelData(0), n = d.length, sr = buf.sampleRate, peak = 0, i;
    for (i = 0; i < n; i++) { var v = Math.abs(d[i]); if (v > peak) peak = v; }
    if (peak < 0.003) return { a: 0, b: buf.duration, g: 1, quiet: true };
    var thr = Math.max(0.012, peak * 0.08), win = Math.round(sr * 0.01), s = 0, e = n;
    function loud(from) { var c = 0; for (var k = from; k < Math.min(n, from + win); k++) if (Math.abs(d[k]) > thr) c++; return c > win * 0.05; }
    for (i = 0; i < n; i += win) if (loud(i)) { s = i; break; }
    for (i = n - win; i > s; i -= win) if (loud(i)) { e = i + win; break; }
    var pad = 0.07;
    return { a: Math.max(0, s / sr - pad), b: Math.min(buf.duration, e / sr + pad), g: Math.min(4, 0.85 / peak), quiet: false };
  }
  function buffer(m) {
    var k = id(m.lang, m.key);
    if (bufs[k]) return Promise.resolve(bufs[k]);
    return getRec(m.lang, m.key).then(function (r) {
      if (!r || !r.blob) throw new Error('missing');
      return decode(r.blob);
    }).then(function (b) { bufs[k] = b; return b; });
  }
  function stop() {
    if (playing) { var p = playing; playing = null; try { p.src.onended = null; p.src.stop(); } catch (e) {} p.done(false); }
  }
  /* clips one after another, with a short breath between the pieces of one sentence */
  function playList(list) {
    stop();
    var a = ctx();
    if (!a || !list || !list.length) return Promise.resolve(false);
    var me = {};
    playing = me;
    return Promise.all(list.map(buffer)).then(function (bs) {
      var i = 0;
      return new Promise(function (res) {
        me.done = res;
        function next() {
          if (playing !== me) return;
          if (i >= bs.length) { playing = null; return res(true); }
          var m = list[i], b = bs[i]; i++;
          var src = a.createBufferSource(), g = a.createGain();
          src.buffer = b; g.gain.value = m.g || 1;
          src.connect(g); g.connect(a.destination);
          me.src = src;
          src.onended = function () { setTimeout(next, i < bs.length ? 60 : 0); };
          var from = m.a || 0, to = m.b && m.b > from ? m.b : b.duration;
          try { src.start(0, from, Math.max(0.05, to - from)); } catch (e) { playing = null; res(false); }
        }
        next();
      });
    }, function () { if (playing === me) playing = null; return false; });
  }

  /* ---------- a sentence as recorded pieces: the fewest pieces that cover every word ---------- */
  function plan(lang, text) {
    var key = norm(text);
    if (!key) return null;
    if (idx[id(lang, key)]) return [idx[id(lang, key)]];
    var w = key.split(' '), n = w.length, best = [0], from = [0], i, j, L = maxWords[lang] || 1;
    for (i = 1; i <= n; i++) {
      best[i] = Infinity;
      for (j = Math.max(0, i - L); j < i; j++) {
        if (best[j] === Infinity || best[j] + 1 >= best[i]) continue;
        if (idx[id(lang, w.slice(j, i).join(' '))]) { best[i] = best[j] + 1; from[i] = j; }
      }
    }
    if (best[n] === Infinity) return null;
    var out = [];
    for (i = n; i > 0; i = from[i]) out.unshift(idx[id(lang, w.slice(from[i], i).join(' '))]);
    return out;
  }
  /* the same, against any set of keys: used to see what the full list of phrases would cover */
  function covers(text, keys, L) {
    var w = norm(text).split(' '), n = w.length, ok = [true], i, j;
    if (!w[0]) return true;
    for (i = 1; i <= n; i++) { ok[i] = false; for (j = Math.max(0, i - L); j < i && !ok[i]; j++) if (ok[j] && keys[w.slice(j, i).join(' ')]) ok[i] = true; }
    return ok[n];
  }
  /* sentences the game said with the synthesizer: they show up in the recorder under "heard in the game" */
  var HEARD = 'zl-voice-heard';
  function heardAll() { try { return JSON.parse(localStorage.getItem(HEARD) || '{}') || {}; } catch (e) { return {}; } }
  function heard(lang, text) {
    var h = heardAll(), l = h[lang] || (h[lang] = []), k = norm(text);
    if (!k || /^\d+$/.test(k)) return;
    for (var i = 0; i < l.length; i++) if (norm(l[i]) === k) return;
    l.push(String(text).replace(/[\u2066-\u2069]/g, '').trim());
    if (l.length > 400) l.splice(0, l.length - 400);
    try { localStorage.setItem(HEARD, JSON.stringify(h)); } catch (e) {}
  }
  function count(lang) { var c = 0; for (var k in idx) if (idx[k].lang === lang) c++; return c; }
  function isOn() { try { return localStorage.getItem('zl-myvoice') !== 'off'; } catch (e) { return true; } }
  function setOn(v) { try { localStorage.setItem('zl-myvoice', v ? 'on' : 'off'); } catch (e) {} }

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
  function extOf(mime) { return /ogg/.test(mime) ? 'ogg' : /mp4|aac|m4a/.test(mime) ? 'm4a' : /wav/.test(mime) ? 'wav' : /mpeg|mp3/.test(mime) ? 'mp3' : 'webm'; }
  function exportZip() {
    return tx('readonly', function (st) { return st.getAll(); }).then(function (all) {
      all = all || [];
      var files = [], list = [], n = { ru: 0, he: 0 };
      return Promise.all(all.map(function (r) { return r.blob.arrayBuffer(); })).then(function (abs) {
        all.forEach(function (r, i) {
          n[r.lang] = (n[r.lang] || 0) + 1;
          var slug = r.key.replace(/[^0-9a-zа-яё\u05D0-\u05EA]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'x';
          var name = r.lang + '/' + String(n[r.lang]).padStart(4, '0') + '_' + slug + '.' + extOf(r.mime || '');
          files.push({ name: name, data: new Uint8Array(abs[i]) });
          list.push({ lang: r.lang, key: r.key, text: r.text, file: name, mime: r.mime, a: r.a, b: r.b, g: r.g });
        });
        files.unshift({ name: 'voice.json', data: new TextEncoder().encode(JSON.stringify({ game: 'tropinka', version: 1, clips: list }, null, 1)) });
        return zip(files);
      });
    });
  }
  function importZip(file) {
    return file.arrayBuffer().then(unzip).then(function (files) {
      var j = files['voice.json'];
      if (!j) throw new Error('no voice.json');
      var m = JSON.parse(new TextDecoder().decode(j)), recs = [];
      (m.clips || []).forEach(function (c) {
        var d = files[c.file];
        if (!d || !c.key || !c.lang) return;
        recs.push({ id: id(c.lang, c.key), lang: c.lang, key: c.key, text: c.text || c.key, mime: c.mime || '', a: +c.a || 0, b: +c.b || 0, g: +c.g || 1,
          blob: new Blob([d], { type: c.mime || '' }), t: Date.now() });
      });
      return tx('readwrite', function (st) { recs.forEach(function (r) { st.put(r); }); }).then(function () {
        recs.forEach(function (r) { delete bufs[r.id]; remember(r); });
        notify();
        return recs.length;
      });
    });
  }

  /* ---------- the microphone ---------- */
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
    off: function () { if (this.stream) { this.stream.getTracks().forEach(function (t) { t.stop(); }); this.stream = null; } }
  };
  function recording() { return !!(Mic.rec && Mic.rec.state === 'recording'); }
  /* a fresh clip: decode it once to find where the voice is, then keep it */
  function keep(lang, text, blob) {
    return decode(blob).then(function (buf) {
      var m = measure(buf);
      return put({ lang: lang, key: norm(text), text: text, mime: blob.type, a: m.a, b: m.b, g: m.g, blob: blob, t: Date.now() }).then(function () { return m; });
    });
  }

  /* ---------- the recorder: one phrase at a time, Record / Listen / Again / Next ---------- */
  var UI = {
    ru: { title: 'Мой голос', close: 'Вернуться', rec: 'Записать', stop: 'Стоп', play: 'Послушать', del: 'Стереть', prev: 'Назад', next: 'Дальше',
      only: 'Только не записанные', auto: 'После записи сразу дальше', all: 'Все разделы', done: 'записано', of: 'из', heardSec: 'Звучало в игре',
      save: 'Сохранить голос в файл', load: 'Загрузить голос из файла', loaded: 'Загружено записей: ', saved: 'Файл сохранён: ',
      quiet: 'Почти ничего не слышно. Проверьте микрофон и запишите ещё раз.', nomic: 'Микрофон недоступен. Разрешите браузеру доступ к микрофону (значок в адресной строке) и попробуйте снова.',
      bad: 'Не получилось прочитать файл.', empty: 'Здесь всё записано!', keys: 'Пробел — запись и стоп, стрелки — назад и дальше, Enter — послушать.',
      how: 'Читайте спокойно и чуть медленнее обычного. Кусочки заданий игра склеит сама: «сколько будет» + «3» + «плюс» + «4». Если фраза не записана, её прочитает синтезатор, как раньше.',
      ready: 'Готово', none: 'Не записано' },
    he: { title: 'הַקּוֹל שֶׁלִּי', close: 'חֲזָרָה', rec: 'הַקְלָטָה', stop: 'עֲצִירָה', play: 'הַאֲזָנָה', del: 'מְחִיקָה', prev: 'אָחוֹרָה', next: 'הַבָּא',
      only: 'רַק מָה שֶׁעוֹד לֹא הֻקְלַט', auto: 'אַחֲרֵי הַקְלָטָה – יְשִׁירוֹת לַבָּא', all: 'כָּל הַחֲלָקִים', done: 'הֻקְלְטוּ', of: 'מִתּוֹךְ', heardSec: 'נִשְׁמַע בַּמִּשְׂחָק',
      save: 'שְׁמִירַת הַקּוֹל לְקֹבֶץ', load: 'טְעִינַת קוֹל מִקֹּבֶץ', loaded: 'נִטְעֲנוּ הַקְלָטוֹת: ', saved: 'הַקֹּבֶץ נִשְׁמַר: ',
      quiet: 'כִּמְעַט לֹא שׁוֹמְעִים כְּלוּם. בִּדְקוּ אֶת הַמִּיקְרוֹפוֹן וְהַקְלִיטוּ שׁוּב.', nomic: 'הַמִּיקְרוֹפוֹן לֹא זָמִין. אַפְשְׁרוּ לַדַּפְדְּפָן גִּישָׁה לַמִּיקְרוֹפוֹן וְנַסּוּ שׁוּב.',
      bad: 'לֹא הִצְלַחְנוּ לִקְרֹא אֶת הַקֹּבֶץ.', empty: 'הַכֹּל הֻקְלַט כָּאן!', keys: 'רֶוַח – הַקְלָטָה וַעֲצִירָה, חִצִּים – אָחוֹרָה וָהַבָּא, Enter – הַאֲזָנָה.',
      how: 'קִרְאוּ בְּרֹגַע וּקְצָת לְאַט. אֶת חֶלְקֵי הַמְּשִׂימוֹת הַמִּשְׂחָק יְחַבֵּר לְבַד. מָה שֶׁלֹּא הֻקְלַט – יַקְרִיא הַקּוֹל הַמְּמֻחְשָׁב, כְּמוֹ קֹדֶם.',
      ready: 'מוּכָן', none: 'לֹא הֻקְלַט' }
  };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text) { var b = el('button', 'tool ' + cls, null); b.type = 'button'; b.appendChild(el('span', '', text)); return b; }
  function openRecorder(o) {
    var lang = o.lang, L = UI[lang] || UI.ru, lines = o.lines.slice();
    /* phrases heard in the game that the list does not cover yet */
    var all = {}, maxL = 1;
    lines.forEach(function (s) { s.items.forEach(function (it) { var k = norm(it.text); all[k] = 1; maxL = Math.max(maxL, k.split(' ').length); }); });
    var extra = (heardAll()[lang] || []).filter(function (t) { return !covers(t, all, maxL); }).map(function (t) { return { text: t, hint: '' }; });
    if (extra.length) lines.push({ sec: L.heardSec, items: extra });
    var root = el('div', 'sheet mv'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.id = 'myvoice';
    root.dir = lang === 'he' ? 'rtl' : 'ltr';
    var inner = el('div', 'sheet-in'); root.appendChild(inner);
    var head = el('header', 'sheet-head'), h2 = el('h2', '', L.title), bClose = btn('mv-close', L.close);
    head.appendChild(h2); head.appendChild(bClose); inner.appendChild(head);
    var tally = el('p', 'mv-tally'); inner.appendChild(tally);
    var opts = el('div', 'row mv-opts'), sel = el('select', 'mv-sec');
    var o0 = el('option', '', L.all); o0.value = '-1'; sel.appendChild(o0);
    lines.forEach(function (s, i) { var op = el('option', '', s.sec + ' (' + s.items.length + ')'); op.value = String(i); sel.appendChild(op); });
    function check(text, on) { var lb = el('label', 'mv-chk'), c = el('input'); c.type = 'checkbox'; c.checked = on; lb.appendChild(c); lb.appendChild(document.createTextNode(' ' + text)); return [lb, c]; }
    var only = check(L.only, false), auto = check(L.auto, true);
    opts.appendChild(sel); opts.appendChild(only[0]); opts.appendChild(auto[0]); inner.appendChild(opts);
    var card = el('section', 'mv-card'), pos = el('p', 'mv-pos'), big = el('p', 'mv-text'), hint = el('p', 'mv-hint'), meter = el('div', 'mv-meter'), bar = el('i');
    big.dir = 'auto'; meter.appendChild(bar);
    var msg = el('p', 'mv-msg'); msg.setAttribute('role', 'status');
    var ctl = el('div', 'row mv-ctl'), bPrev = btn('mv-prev', L.prev), bRec = btn('mv-rec', L.rec), bPlay = btn('mv-play', L.play), bDel = btn('mv-del', L.del), bNext = btn('mv-next', L.next);
    [bPrev, bRec, bPlay, bDel, bNext].forEach(function (b) { ctl.appendChild(b); });
    [pos, big, hint, meter, ctl, msg].forEach(function (x) { card.appendChild(x); });
    inner.appendChild(card);
    var list = el('div', 'mv-list'); inner.appendChild(list);
    var io = el('section', 'mv-io'), howP = el('p', 'hint', L.how), keysP = el('p', 'hint', L.keys), ioRow = el('div', 'row'), bSave = btn('mv-save', L.save), bLoad = btn('mv-load', L.load);
    var file = el('input'); file.type = 'file'; file.accept = '.zip,application/zip'; file.hidden = true;
    ioRow.appendChild(bSave); ioRow.appendChild(bLoad); ioRow.appendChild(file);
    [howP, keysP, ioRow].forEach(function (x) { io.appendChild(x); });
    inner.appendChild(io);
    document.body.appendChild(root);

    var view = [], at = 0, busy = false;
    function has(it) { return !!idx[id(lang, norm(it.text))]; }
    function rebuild(keepText) {
      var si = +sel.value, src = si < 0 ? lines : [lines[si]];
      view = [];
      src.forEach(function (s) { s.items.forEach(function (it) { if (!only[1].checked || !has(it) || (keepText && it.text === keepText)) view.push(it); }); });
      at = 0;
      if (keepText) for (var i = 0; i < view.length; i++) if (view[i].text === keepText) { at = i; break; }
      drawList(); show();
    }
    function drawTally() {
      var n = 0, t = 0;
      lines.forEach(function (s) { s.items.forEach(function (it) { t++; if (has(it)) n++; }); });
      tally.textContent = L.done + ' ' + n + ' ' + L.of + ' ' + t;
    }
    function drawList() {
      list.textContent = '';
      view.forEach(function (it, i) {
        var b = el('button', 'mv-item' + (has(it) ? ' is-done' : '') + (i === at ? ' is-at' : ''), it.text);
        b.type = 'button'; b.dir = 'auto';
        b.addEventListener('click', function () { if (!busy) { at = i; show(); } });
        list.appendChild(b);
      });
    }
    function show() {
      drawTally();
      var it = view[at];
      Array.prototype.forEach.call(list.children, function (b, i) { b.classList.toggle('is-at', i === at); b.classList.toggle('is-done', !!view[i] && has(view[i])); });
      if (!it) { pos.textContent = ''; big.textContent = L.empty; hint.textContent = ''; [bRec, bPlay, bDel, bPrev, bNext].forEach(function (b) { b.disabled = true; }); return; }
      pos.textContent = (at + 1) + ' / ' + view.length + ' · ' + (has(it) ? '✓ ' + L.ready : L.none);
      big.textContent = it.text; hint.textContent = it.hint || '';
      bRec.disabled = false; bPlay.disabled = bDel.disabled = !has(it) || busy;
      bPrev.disabled = at <= 0 || busy; bNext.disabled = at >= view.length - 1 || busy;
      var cur = list.children[at]; if (cur && cur.scrollIntoView) try { cur.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    /* a live bar while recording, so it is clear that the microphone hears */
    var raf = 0, an = null;
    function meterOn(stream) {
      var a = ctx(); if (!a) return;
      try { var srcN = a.createMediaStreamSource(stream); an = a.createAnalyser(); an.fftSize = 512; srcN.connect(an); } catch (e) { an = null; return; }
      var buf = new Uint8Array(an.fftSize);
      (function tick() {
        if (!an) return;
        an.getByteTimeDomainData(buf);
        var m = 0; for (var i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
        bar.style.width = Math.min(100, m / 128 * 160) + '%';
        raf = requestAnimationFrame(tick);
      })();
    }
    function meterOff() { an = null; cancelAnimationFrame(raf); bar.style.width = '0'; }
    function toggleRec() {
      var it = view[at]; if (!it) return;
      if (recording()) {
        busy = true; bRec.disabled = true;
        Mic.stop().then(function (blob) {
          meterOff(); root.classList.remove('is-rec'); bRec.querySelector('span').textContent = L.rec;
          if (!blob || !blob.size) throw new Error('empty');
          return keep(lang, it.text, blob);
        }).then(function (m) {
          busy = false;
          if (m.quiet) { msg.textContent = L.quiet; show(); return; }
          msg.textContent = '';
          show();
          return playList([idx[id(lang, norm(it.text))]]).then(function () {
            if (auto[1].checked && view[at] === it && at < view.length - 1 && !recording()) { at++; show(); }
          });
        }).catch(function () { busy = false; meterOff(); root.classList.remove('is-rec'); msg.textContent = L.quiet; show(); });
        return;
      }
      stop();
      Mic.start().then(function () {
        msg.textContent = '';
        root.classList.add('is-rec'); bRec.querySelector('span').textContent = L.stop;
        [bPlay, bDel, bPrev, bNext].forEach(function (b) { b.disabled = true; });
        meterOn(Mic.stream);
      }, function () { msg.textContent = L.nomic; });
    }
    function go(d) { if (busy || recording()) return; var n = at + d; if (n >= 0 && n < view.length) { at = n; stop(); show(); } }
    bRec.addEventListener('click', toggleRec);
    bPlay.addEventListener('click', function () { var it = view[at]; if (it && has(it)) playList([idx[id(lang, norm(it.text))]]); });
    bDel.addEventListener('click', function () { var it = view[at]; if (it && has(it)) del(lang, norm(it.text)).then(show); });
    bPrev.addEventListener('click', function () { go(-1); });
    bNext.addEventListener('click', function () { go(1); });
    sel.addEventListener('change', function () { rebuild(); });
    only[1].addEventListener('change', function () { rebuild(view[at] && view[at].text); });
    bSave.addEventListener('click', function () {
      exportZip().then(function (blob) {
        var d = new Date(), name = 'tropinka-voice-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.zip';
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        msg.textContent = L.saved + name;
      }, function () { msg.textContent = L.bad; });
    });
    bLoad.addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      importZip(f).then(function (n) { msg.textContent = L.loaded + n; file.value = ''; drawList(); show(); }, function () { msg.textContent = L.bad; file.value = ''; });
    });
    function onKey(e) {
      if (e.target && /^(SELECT|INPUT)$/.test(e.target.tagName) && e.key !== ' ') return;
      if ([' ', 'ArrowRight', 'ArrowLeft', 'Enter', 'Escape'].indexOf(e.key) >= 0) e.stopPropagation();
      if (e.key === ' ') { e.preventDefault(); if (!busy) toggleRec(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(lang === 'he' ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(lang === 'he' ? 1 : -1); }
      else if (e.key === 'Enter') { e.preventDefault(); bPlay.click(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    }
    function close() {
      document.removeEventListener('keydown', onKey, true);
      if (recording()) Mic.stop();
      meterOff(); Mic.off(); stop(); root.remove();
      if (o.onClose) o.onClose();
    }
    document.addEventListener('keydown', onKey, true);
    bClose.addEventListener('click', close);
    rebuild();
    return { close: close };
  }

  load();
  return {
    norm: norm, plan: plan, play: playList, stop: stop, has: function (lang, text) { return !!idx[id(lang, norm(text))]; },
    count: count, on: isOn, setOn: setOn, ready: load, onChange: function (f) { listeners.push(f); },
    mic: Mic, recording: recording, keep: keep, remove: del, exportZip: exportZip, importZip: importZip,
    heard: heard, open: openRecorder, covers: covers,
    playOne: function (lang, text) { var m = idx[id(lang, norm(text))]; return m ? playList([m]) : Promise.resolve(false); }
  };
})();
