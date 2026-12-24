/* "Report a mistake" (2.48), as in Geo: a picture of the game and a few words go to the authors.
   In Geo the button is always in sight. Here small children play, so it is on the parents' page, behind the parent's password,
   and the picture shows the game that is waiting under that page.
   What leaves the device: the words, the e-mail for an answer if the parent types one, the picture, and meta (08_main.js):
   version, language, stage, screen, level, task, answer, words on the screen, errors of the program, window size, site, browser, time.
   No child's name and no account e-mail: names are painted over in the picture (hide()).
   Server: table tropinka_bugs and the closed folder tropinka-bugs (supabase/schema.sql); read in admin.html.
   No connection: the picture is saved to the device and a letter opens. */
var BugReport = (function () {
  'use strict';
  var SHOT_MS = 12000, MAX_W = 1600, FOLDER = 'tropinka-bugs';
  var TEXT = {
    ru: { btn: 'Сообщить об ошибке',
      what: 'Что случилось?', eg: 'Например: нажали верный ответ, а игра сказала «неверно»', shot: 'Приложить снимок экрана',
      noshot: 'Снимок экрана не получился. Опишите, пожалуйста, что вы видите.',
      mail: 'Почта для ответа (необязательно)', note: 'Отправляются текст, снимок, задание на экране, версия и язык игры, ступень по возрасту, уровень, сбои программы, размер экрана и вид браузера. Имя ребёнка и почта аккаунта не отправляются.',
      send: 'Отправить', cancel: 'Отмена', empty: 'Напишите хотя бы несколько слов.', sending: 'Отправляю…',
      thanks: 'Спасибо!', done: 'Сообщение отправлено авторам игры.', back: 'Вернуться к игре',
      fail: 'Не получилось отправить через интернет.', letter: 'Отправить письмом', attach: 'Снимок экрана сохранён в загрузках, приложите его к письму: ', subj: 'Ошибка в игре «Заколдованная тропинка» ', big: 'Открыть снимок крупно', reply: 'Почта для ответа: ' },
    he: { btn: 'דיווח על תקלה',
      what: 'מה קרה?', eg: 'לדוגמה: לחצנו על התשובה הנכונה והמשחק אמר שהיא שגויה', shot: 'לצרף צילום מסך',
      noshot: 'צילום המסך לא הצליח. נא לתאר מה רואים על המסך.',
      mail: 'מייל לתשובה (לא חובה)', note: 'נשלחים הטקסט, צילום המסך, המשימה שעל המסך, גרסת המשחק והשפה, השלב לפי גיל, הרמה, תקלות בתוכנה, גודל המסך וסוג הדפדפן. שם הילד והמייל של החשבון לא נשלחים.',
      send: 'שליחה', cancel: 'ביטול', empty: 'נא לכתוב לפחות כמה מילים.', sending: 'שולח…',
      thanks: 'תודה!', done: 'הדיווח נשלח ליוצרי המשחק.', back: 'חזרה למשחק',
      fail: 'השליחה דרך האינטרנט לא הצליחה.', letter: 'שליחה במייל', attach: 'צילום המסך נשמר בהורדות, נא לצרף אותו למייל: ', subj: 'תקלה במשחק «השביל המכושף» ', big: 'פתיחת הצילום בגדול', reply: 'מייל לתשובה: ' }
  };
  var ctx = null, busy = false, errors = [];
  function T() { return TEXT[ctx && ctx.lang() === 'he' ? 'he' : 'ru']; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* the last failures of the program itself go with the report */
  function keepError(m) { errors.push(String(m).slice(0, 300)); if (errors.length > 3) errors.shift(); }
  window.addEventListener('error', function (e) { if (e.message) keepError(e.message + (e.lineno ? ' @' + e.lineno + ':' + e.colno : '')); });
  window.addEventListener('unhandledrejection', function (e) { keepError(e.reason && e.reason.message || e.reason); });

  /* ---------- the picture ---------- */
  /* works on the copy html2canvas draws from, never on the game itself */
  function hide(doc, secrets) {
    var DOTS = '•••';
    Array.prototype.forEach.call(doc.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea'), function (i) {
      i.value = ''; i.setAttribute('value', ''); i.setAttribute('placeholder', '');
    });
    /* other families' children on the common board too */
    Array.prototype.forEach.call(doc.querySelectorAll('.player b, .card > b, .fam-mail'), function (b) { b.textContent = DOTS; });
    /* during a task no name is on the screen, and a child called «Ум» must not cost the task its word */
    if (secrets.task) return;
    var words = secrets.words.filter(Boolean).sort(function (a, b) { return b.length - a.length; })
      .map(function (w) { return w.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&'); });
    if (!words.length) return;
    var re = new RegExp('(^|[^\\p{L}\\p{N}])(?:' + words.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
    var walk = doc.createTreeWalker(doc.body, 4), n;
    while ((n = walk.nextNode())) if (n.nodeValue.trim() && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.nodeValue = n.nodeValue.replace(re, '$1' + DOTS);
  }
  function blobOf(canvas) {
    return new Promise(function (res) {
      var k = Math.min(1, MAX_W / canvas.width), c = canvas;
      if (k < 1) {
        c = document.createElement('canvas'); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
        c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
      }
      c.toBlob(res, 'image/jpeg', 0.85);
    });
  }
  /* -> a JPEG blob, or null when the browser could not do it */
  function capture() {
    if (typeof html2canvas === 'undefined' || typeof Promise !== 'function') return Promise.resolve(null);
    var shot, secrets;
    try {
      secrets = ctx.secrets();
      shot = html2canvas(document.body, {
        scale: Math.min(window.devicePixelRatio || 1, 1.5), logging: false, backgroundColor: '#0e2a24',
        width: window.innerWidth, height: window.innerHeight, windowWidth: window.innerWidth, windowHeight: window.innerHeight,
        ignoreElements: function (el) { return !!el.classList && el.classList.contains('sheet'); },
        onclone: function (doc) { hide(doc, secrets); }
      }).then(blobOf);
    } catch (e) { return Promise.resolve(null); }
    return Promise.race([shot, new Promise(function (res) { setTimeout(function () { res(null); }, SHOT_MS); })])
      .catch(function (e) { if (window.console) console.warn('screenshot failed', e); return null; });
  }

  /* ---------- sending ---------- */
  function post(path, type, body) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 30000) : 0;
    var c = ctx.cloud, h = { apikey: c.key, 'Content-Type': type };
    if (type === 'application/json') h.Prefer = 'return=minimal';
    return fetch(c.url + path, { method: 'POST', headers: h, body: body, signal: ctl ? ctl.signal : undefined }).then(function (r) {
      clearTimeout(timer);
      if (r.ok) return true;
      return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 200)); });
    }, function (e) { clearTimeout(timer); throw e; });
  }
  function send(rep) {
    if (typeof fetch !== 'function' || !ctx.cloud.url) return Promise.reject(new Error('offline'));
    var id = ctx.id(), name = id + '.jpg';
    /* without the picture the words are still worth having */
    return (rep.shot ? post('/storage/v1/object/' + FOLDER + '/' + name, 'image/jpeg', rep.shot).catch(function () { return false; }) : Promise.resolve(false))
      .then(function (ok) {
        return post('/rest/v1/tropinka_bugs', 'application/json', JSON.stringify({ id: id, comment: rep.comment, contact: rep.contact || null, meta: rep.meta, image_path: ok ? name : null }));
      });
  }
  function letter(rep) {
    var t = T(), name = 'tropinka-' + rep.meta.time.replace(/[:.]/g, '-') + '.jpg', url = '';
    /* in the Android app the picture is saved in a window of the system, and the letter opens after it */
    if (rep.shot && App.on) {
      App.save(name, rep.shot).then(function () { write(rep, name); }, function () { write(rep, ''); });
      return;
    }
    if (rep.shot) {
      url = URL.createObjectURL(rep.shot);
      var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }
    write(rep, rep.shot ? name : '');
  }
  function write(rep, picture) {
    var t = T();
    var body = rep.comment + '\n\n' + (rep.contact ? t.reply + rep.contact + '\n' : '') + (picture ? t.attach + picture + '\n' : '') + '---\n' +
      Object.keys(rep.meta).map(function (k) { return k + ': ' + (typeof rep.meta[k] === 'string' ? rep.meta[k] : JSON.stringify(rep.meta[k])); }).join('\n');
    location.href = 'mailto:' + ctx.mail + '?subject=' + encodeURIComponent(t.subj + rep.meta.version) + '&body=' + encodeURIComponent(body.slice(0, 1800));
  }

  /* ---------- the window ---------- */
  function show(shot, meta, from) {
    var t = T(), url = shot ? URL.createObjectURL(shot) : '', box = document.createElement('div');
    box.className = 'bugbox'; box.id = 'bugbox';
    box.innerHTML = '<form class="bugcard" role="dialog" aria-modal="true" aria-labelledby="bug-title" novalidate>' +
      '<h2 id="bug-title">🐞 ' + t.btn + '</h2>' +
      (url ? '<div class="bug-shot"><a href="' + url + '" target="_blank" rel="noopener" title="' + t.big + '"><img src="' + url + '" alt="' + t.big + '"></a>' +
        '<label class="bug-tick"><input type="checkbox" id="bug-with" checked> ' + t.shot + '</label></div>' : '<p class="bug-note">' + t.noshot + '</p>') +
      '<label for="bug-text">' + t.what + '</label><textarea id="bug-text" rows="4" maxlength="3000" placeholder="' + esc(t.eg) + '"></textarea>' +
      '<label for="bug-mail">' + t.mail + '</label><input id="bug-mail" type="email" maxlength="120" dir="ltr" autocomplete="off">' +
      '<p class="bug-note">' + t.note + '</p>' +
      '<p class="bug-status" id="bug-status" role="status"></p>' +
      '<div class="bug-btns"><button type="submit" class="bug-send">' + t.send + '</button><button type="button" class="tool bug-close"><span>' + t.cancel + '</span></button></div></form>';
    document.body.appendChild(box);
    var form = box.firstChild, status = box.querySelector('#bug-status'), go = box.querySelector('.bug-send'), text = box.querySelector('#bug-text'), sending = false, sent = false;
    function close() {
      document.removeEventListener('keydown', esc27, true);
      if (url) URL.revokeObjectURL(url);
      box.remove();
      if (from && from.focus) from.focus();
      if (sent) ctx.leave(); /* the button says "back to the game", so the parents' page closes too (2.58) */
    }
    /* before the parents' page hears it and closes as well */
    function esc27(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
    document.addEventListener('keydown', esc27, true);
    box.querySelector('.bug-close').addEventListener('click', close);
    function submit(e) {
      if (e) e.preventDefault();
      if (sending) return;
      var tick = box.querySelector('#bug-with');
      var rep = { comment: text.value.trim(), contact: box.querySelector('#bug-mail').value.trim(), meta: meta, shot: tick && tick.checked ? shot : null };
      if (!rep.comment) { status.textContent = t.empty; text.focus(); return; }
      sending = true; go.disabled = true; status.textContent = t.sending;
      send(rep).then(function () {
        sent = true;
        form.innerHTML = '<h2 id="bug-title">' + t.thanks + '</h2><p class="bug-done" role="status">' + t.done + '</p><div class="bug-btns"><button type="button" class="bug-send">' + t.back + '</button></div>';
        var b = form.querySelector('.bug-send'); b.addEventListener('click', close); b.focus();
      }, function (er) {
        sending = false; go.disabled = false;
        status.innerHTML = t.fail + ' <button type="button" class="tool bug-letter"><span>' + t.letter + '</span></button><small dir="ltr">' + esc(er && er.message || er) + '</small>';
        status.querySelector('.bug-letter').addEventListener('click', function () { letter(rep); });
      });
    }
    form.addEventListener('submit', submit);
    text.focus();
  }
  function open() {
    if (busy || document.getElementById('bugbox')) return;
    busy = true;
    var from = document.activeElement, meta = ctx.meta();
    if (errors.length) meta.errors = errors.slice();
    capture().then(function (shot) { busy = false; show(shot, meta, from); });
  }
  return { init: function (o) { ctx = o; }, open: open, title: function () { return T().btn; } };
})();
