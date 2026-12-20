/* The recorder page (2.39): a parent reads every phrase of the narrator, as many takes as it takes,
   keeps the best take of each and saves them as one zip for the game. Takes stay in this browser between visits. */
(function () {
  'use strict';
  var LINES = JSON.parse(document.getElementById('voice-lines').textContent);
  var takes = MyVoice.store('tropinka-voice-rec');
  var Mic = MyVoice.mic, norm = MyVoice.norm;
  var UI = {
    ru: { title: 'Запись голоса', sub: 'Заколдованная тропинка', rec: '● Записать дубль', stop: '■ Стоп', prev: '← Назад', next: 'Дальше →',
      only: 'Только не записанные', auto: 'После записи сразу дальше', all: 'Все разделы', done: 'записано', of: 'из',
      take: 'Дубль', best: 'лучший', pick: 'Выбрать', del: 'Стереть', play: '▶', noTakes: 'Дублей пока нет. Нажмите «Записать дубль» или пробел.',
      save: 'Сохранить выбранные дубли в zip', load: 'Загрузить zip', loaded: 'Загружено дублей: ', saved: 'Сохранён файл: ',
      quiet: 'Почти ничего не слышно. Проверьте микрофон и запишите ещё раз.',
      nomic: 'Микрофон недоступен. Разрешите браузеру доступ к микрофону (значок в адресной строке) и попробуйте снова.',
      bad: 'Не получилось прочитать файл.', empty: 'Здесь всё записано!',
      keys: 'Пробел — записать дубль и остановить. Стрелки — назад и дальше. Enter — послушать выбранный дубль, цифры 1–9 — дубль с этим номером.',
      how: 'Записывайте фразу столько раз, сколько нужно, и отметьте лучший дубль. Кусочки заданий игра склеит сама: «сколько будет» + «3» + «плюс» + «4». ' +
        'Что не записано, в игре прочитает синтезатор. Дубли хранятся в этом браузере, страницу можно закрыть и вернуться. ' +
        'Когда готово, сохраните zip и пришлите его в чат: голос встроят в игру. Проверить сразу можно в игре: «Для родителей» → «Загрузить голос из файла».' },
    he: { title: 'הַקְלָטַת קוֹל', sub: 'הַשְּׁבִיל הַמְּכֻשָּׁף', rec: '● הַקְלָטָה', stop: '■ עֲצִירָה', prev: 'אָחוֹרָה →', next: '← הַבָּא',
      only: 'רַק מָה שֶׁעוֹד לֹא הֻקְלַט', auto: 'אַחֲרֵי הַקְלָטָה יְשִׁירוֹת לַבָּא', all: 'כָּל הַחֲלָקִים', done: 'הֻקְלְטוּ', of: 'מִתּוֹךְ',
      take: 'טֵייק', best: 'הַטּוֹב', pick: 'בְּחִירָה', del: 'מְחִיקָה', play: '▶', noTakes: 'עוֹד אֵין הַקְלָטוֹת. לַחֲצוּ "הַקְלָטָה" אוֹ רֶוַח.',
      save: 'שְׁמִירַת הַטֵּייקִים הַנִּבְחָרִים בְּ־zip', load: 'טְעִינַת zip', loaded: 'נִטְעֲנוּ: ', saved: 'נִשְׁמַר: ',
      quiet: 'כִּמְעַט לֹא שׁוֹמְעִים כְּלוּם. בִּדְקוּ אֶת הַמִּיקְרוֹפוֹן וְהַקְלִיטוּ שׁוּב.',
      nomic: 'הַמִּיקְרוֹפוֹן לֹא זָמִין. אַפְשְׁרוּ לַדַּפְדְּפָן גִּישָׁה לַמִּיקְרוֹפוֹן וְנַסּוּ שׁוּב.',
      bad: 'לֹא הִצְלַחְנוּ לִקְרֹא אֶת הַקֹּבֶץ.', empty: 'הַכֹּל הֻקְלַט כָּאן!',
      keys: 'רֶוַח – הַקְלָטָה וַעֲצִירָה. חִצִּים – אָחוֹרָה וָהַבָּא. Enter – הַאֲזָנָה לַטֵּייק הַנִּבְחָר, סִפְרוֹת 1–9 – לַטֵּייק בַּמִּסְפָּר הַזֶּה.',
      how: 'מַקְלִיטִים כָּל מִשְׁפָּט כַּמָּה פְּעָמִים שֶׁצָּרִיךְ וּבוֹחֲרִים אֶת הַטּוֹב. אֶת חֶלְקֵי הַמְּשִׂימוֹת הַמִּשְׂחָק יְחַבֵּר לְבַד. ' +
        'מָה שֶׁלֹּא הֻקְלַט יַקְרִיא הַקּוֹל הַמְּמֻחְשָׁב. הַהַקְלָטוֹת נִשְׁמָרוֹת בַּדַּפְדְּפָן הַזֶּה. ' +
        'בַּסּוֹף שׁוֹמְרִים zip וְשׁוֹלְחִים לַצַּ׳אט, וְהַקּוֹל יִכָּנֵס לַמִּשְׂחָק.' }
  };
  var lang = (function () { try { return localStorage.getItem('zl-rec-lang') || 'ru'; } catch (e) { return 'ru'; } })();
  var recs = {};   /* lang|key -> {id, lang, key, text, takes: [{blob, a, b, g, t}], pick} */
  var view = [], at = 0, busy = false;
  function $(s) { return document.querySelector(s); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function rid(l, key) { return l + '|' + key; }
  function recOf(it) { return recs[rid(lang, norm(it.text))]; }
  function has(it) { var r = recOf(it); return !!(r && r.takes.length); }
  function L() { return UI[lang]; }

  function build() {
    var u = L();
    document.documentElement.lang = lang; document.body.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.title = u.title + ' — ' + u.sub;
    $('#t-title').textContent = u.title; $('#t-sub').textContent = u.sub;
    $('#lang-ru').classList.toggle('is-on', lang === 'ru'); $('#lang-he').classList.toggle('is-on', lang === 'he');
    var sel = $('#sec'); sel.textContent = '';
    var o0 = el('option', '', u.all); o0.value = '-1'; sel.appendChild(o0);
    LINES[lang].forEach(function (s, i) { var o = el('option', '', s.sec + ' (' + s.items.length + ')'); o.value = String(i); sel.appendChild(o); });
    $('#only-t').textContent = u.only; $('#auto-t').textContent = u.auto;
    $('#prev').textContent = u.prev; $('#next').textContent = u.next; $('#rec').textContent = u.rec;
    $('#save').textContent = u.save; $('#load').textContent = u.load; $('#how').textContent = u.how; $('#keys').textContent = u.keys;
    rebuild();
  }
  function rebuild(keepText) {
    var si = +$('#sec').value, src = si < 0 ? LINES[lang] : [LINES[lang][si]], only = $('#only').checked;
    view = [];
    src.forEach(function (s) { s.items.forEach(function (it) { if (!only || !has(it) || it.text === keepText) view.push(it); }); });
    at = 0;
    if (keepText) for (var i = 0; i < view.length; i++) if (view[i].text === keepText) { at = i; break; }
    drawList(); show();
  }
  function tally() {
    var n = 0, t = 0;
    LINES[lang].forEach(function (s) { s.items.forEach(function (it) { t++; if (has(it)) n++; }); });
    $('#tally').textContent = L().done + ' ' + n + ' ' + L().of + ' ' + t;
  }
  function drawList() {
    var list = $('#list'); list.textContent = '';
    view.forEach(function (it, i) {
      var b = el('button', 'mv-item', it.text); b.type = 'button'; b.dir = 'auto';
      b.addEventListener('click', function () { if (!busy && !Mic.recording()) { at = i; show(); } });
      list.appendChild(b);
    });
  }
  function show() {
    tally();
    var it = view[at], u = L(), list = $('#list');
    Array.prototype.forEach.call(list.children, function (b, i) { b.classList.toggle('is-at', i === at); b.classList.toggle('is-done', has(view[i])); });
    var cur = list.children[at]; if (cur) try { cur.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    if (!it) { $('#pos').textContent = ''; $('#text').textContent = u.empty; $('#hint').textContent = ''; $('#takes').textContent = ''; $('#rec').disabled = true; return; }
    $('#pos').textContent = (at + 1) + ' / ' + view.length;
    $('#text').textContent = it.text; $('#hint').textContent = it.hint || '';
    var rec = Mic.recording();
    $('#rec').disabled = busy; $('#prev').disabled = busy || rec || at <= 0; $('#next').disabled = busy || rec || at >= view.length - 1;
    drawTakes();
  }
  function drawTakes() {
    var box = $('#takes'), r = recOf(view[at]), u = L();
    box.textContent = '';
    if (!r || !r.takes.length) { box.appendChild(el('p', 'hint', u.noTakes)); return; }
    r.takes.forEach(function (tk, i) {
      var row = el('div', 'take' + (i === r.pick ? ' is-pick' : ''));
      var play = el('button', 'tool take-play', u.play + ' ' + (i + 1)); play.type = 'button';
      var name = el('span', 'take-name', u.take + ' ' + (i + 1) + ' · ' + (Math.max(0, tk.b - tk.a)).toFixed(1) + ' s' + (i === r.pick ? ' · ★ ' + u.best : ''));
      var pick = el('button', 'tool take-pick', '★ ' + u.pick); pick.type = 'button'; pick.disabled = i === r.pick;
      var del = el('button', 'tool take-del', '✕ ' + u.del); del.type = 'button';
      play.addEventListener('click', function () { playTake(r, i); });
      pick.addEventListener('click', function () { r.pick = i; takes.put(r).then(show); });
      del.addEventListener('click', function () {
        r.takes.splice(i, 1);
        if (r.pick >= r.takes.length || r.pick === i) r.pick = r.takes.length - 1; else if (r.pick > i) r.pick--;
        (r.takes.length ? takes.put(r) : takes.del(r.id).then(function () { delete recs[r.id]; })).then(show);
      });
      [play, name, pick, del].forEach(function (x) { row.appendChild(x); });
      box.appendChild(row);
    });
  }
  function playTake(r, i) {
    var tk = r && r.takes[i]; if (!tk) return Promise.resolve(false);
    return MyVoice.play([{ lang: r.lang, key: r.key + '#' + i + ':' + tk.t, blob: tk.blob, a: tk.a, b: tk.b, g: tk.g }]);
  }
  /* a live bar while recording, so it is clear that the microphone hears */
  var raf = 0, an = null;
  function meterOn(stream) {
    var a = MyVoice.ctx(); if (!a) return;
    try { var s = a.createMediaStreamSource(stream); an = a.createAnalyser(); an.fftSize = 512; s.connect(an); } catch (e) { an = null; return; }
    var buf = new Uint8Array(an.fftSize), bar = $('#meter i');
    (function tick() {
      if (!an) return;
      an.getByteTimeDomainData(buf);
      var m = 0; for (var i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
      bar.style.width = Math.min(100, m / 128 * 160) + '%';
      raf = requestAnimationFrame(tick);
    })();
  }
  function meterOff() { an = null; cancelAnimationFrame(raf); $('#meter i').style.width = '0'; }
  function say(t) { $('#msg').textContent = t || ''; }
  function toggleRec() {
    var it = view[at]; if (!it || busy) return;
    if (Mic.recording()) {
      busy = true; show();
      var blob;
      Mic.stop().then(function (b) {
        blob = b; meterOff(); document.body.classList.remove('is-rec'); $('#rec').textContent = L().rec;
        if (!blob || !blob.size) throw new Error('empty');
        return MyVoice.decode(blob);
      }).then(function (buf) {
        var m = MyVoice.measure(buf);
        if (m.quiet) { busy = false; say(L().quiet); show(); return; }
        var k = norm(it.text), r = recs[rid(lang, k)] || { id: rid(lang, k), lang: lang, key: k, text: it.text, takes: [], pick: 0 };
        r.takes.push({ blob: blob, a: m.a, b: m.b, g: m.g, t: Date.now() });
        r.pick = r.takes.length - 1;
        recs[r.id] = r;
        return takes.put(r).then(function () {
          busy = false; say(''); show();
          return playTake(r, r.pick);
        }).then(function () {
          if ($('#auto').checked && view[at] === it && at < view.length - 1 && !Mic.recording()) { at++; show(); }
        });
      }).catch(function () { busy = false; meterOff(); document.body.classList.remove('is-rec'); say(L().quiet); show(); });
      return;
    }
    MyVoice.stop();
    Mic.start().then(function () {
      say(''); document.body.classList.add('is-rec'); $('#rec').textContent = L().stop; show(); meterOn(Mic.stream);
    }, function () { say(L().nomic); });
  }
  function go(d) { if (busy || Mic.recording()) return; var n = at + d; if (n >= 0 && n < view.length) { at = n; MyVoice.stop(); show(); } }

  function exportZip() {
    var clips = [];
    Object.keys(recs).forEach(function (k) {
      var r = recs[k], tk = r.takes[r.pick] || r.takes[r.takes.length - 1];
      if (tk) clips.push({ lang: r.lang, key: r.key, text: r.text, blob: tk.blob, a: tk.a, b: tk.b, g: tk.g });
    });
    return MyVoice.writePack(clips).then(function (blob) {
      var d = new Date(), name = 'tropinka-voice-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.zip';
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      say(L().saved + name + ' (' + clips.length + ')');
    }, function () { say(L().bad); });
  }
  /* a zip saved earlier comes back as takes, each one chosen as the best */
  function importZip(file) {
    return file.arrayBuffer().then(MyVoice.readPack).then(function (cl) {
      var changed = [];
      cl.forEach(function (c) {
        var r = recs[rid(c.lang, c.key)] || { id: rid(c.lang, c.key), lang: c.lang, key: c.key, text: c.text, takes: [], pick: 0 };
        r.takes.push({ blob: c.blob, a: c.a, b: c.b, g: c.g, t: Date.now() });
        r.pick = r.takes.length - 1; recs[r.id] = r; changed.push(r);
      });
      return takes.putAll(changed).then(function () { say(L().loaded + cl.length); drawList(); show(); });
    }, function () { say(L().bad); });
  }

  $('#rec').addEventListener('click', toggleRec);
  $('#prev').addEventListener('click', function () { go(-1); });
  $('#next').addEventListener('click', function () { go(1); });
  $('#sec').addEventListener('change', function () { rebuild(); });
  $('#only').addEventListener('change', function () { rebuild(view[at] && view[at].text); });
  $('#save').addEventListener('click', exportZip);
  $('#load').addEventListener('click', function () { $('#file').click(); });
  $('#file').addEventListener('change', function () { var f = this.files && this.files[0]; if (f) importZip(f).then(function () { $('#file').value = ''; }); });
  ['ru', 'he'].forEach(function (l) {
    $('#lang-' + l).addEventListener('click', function () {
      if (Mic.recording() || busy || l === lang) return;
      lang = l; try { localStorage.setItem('zl-rec-lang', l); } catch (e) {}
      MyVoice.stop(); build();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.target && /^(SELECT|INPUT)$/.test(e.target.tagName)) return;
    var r = view[at] && recOf(view[at]);
    if (e.key === ' ') { e.preventDefault(); toggleRec(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(lang === 'he' ? -1 : 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(lang === 'he' ? 1 : -1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (r) playTake(r, r.pick); }
    else if (/^[1-9]$/.test(e.key) && r) { e.preventDefault(); playTake(r, +e.key - 1); }
  });
  takes.all().then(function (all) { all.forEach(function (r) { recs[r.id] = r; }); }, function () {}).then(build);
})();
