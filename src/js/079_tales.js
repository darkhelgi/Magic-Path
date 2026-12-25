/* Tales about living digits (2.70), for ages 3–4. The narrator reads a short tale in which the digit itself is the hero:
   told the way folk tales for the smallest are: a sound for everything, the same trouble three times, a song that comes back;
   the number is named, then the things are counted one by one, every count seen on the picture at that moment, and the number is
   named again; the hero holds up as many fingers while it is named, and the child is asked to hold them up too.
   One step belongs to the child and cannot go wrong; after the tale the child draws the digit with a finger.
   A page is a list of phrases, and act tells what happens on the picture at each. In verse \n is a new line on the screen, and
   a phrase that begins with it opens a new verse: the screen shows one verse at a time. The picture is always the state S0 changed by the
   steps passed so far, so any page can be shown at once, read again or skipped. The painted parts are in art/tales.json. */
var Tales = (function () {
  /* the things of a tale: birds without shelter get wet, a mushroom goes from the hero's hand to a bird */
  var TEXT = {
    '3': {
      /* the Russian tale is Oleg's, in verse */
      ru: [
        ['В тихой роще, на лужочке,\nГде растут кругом грибочки,\nЦифра Три жила-была,\nКруглобока, весела!', '\nСверху — дужка, снизу — дужка,\nПела песенку подружка:\n', '«Раз, два, три — посмотри!\nЭто я, цифра Три!»'],
        ['Вдруг — кап! Кап! Кап-кап-кап!\n', 'Дождик хлынул на дорожки,\nМокрый-мокрый, ох и ах!', '\nТри летят по небу крошки —\nПтички:', 'раз,', 'два,', 'три!', 'В слезах:\n«Чик-чирик! Чик-чирик!\nПёрышки намокли вмиг!»'],
        ['Плачет первая пичужка:\n«Чик-чирик! Где домик мой?»\n', '«Не плачь, птичка-веселушка!» —\nЦифра Три бежит стрелой.', '\nТоп-топ-топ — несёт грибок!\n', 'Прыг! — и птичка в уголок,\nПод грибом сидит она:\nСухо! Тучка не страшна!'],
        ['Плачет птичка тут другая:\n«Чик-чирик! И мне! И мне!»\n', '«Не плачь, птичка дорогая!» —\nТри нашла грибок в траве.', '\nТоп-топ-топ — несёт она!\n', 'Прыг! — и тучка не страшна!\nПод грибом сидит вторая:\n', 'Два гриба!', 'Раз!', 'Два!', '— считаем!'],
        ['Вот осталось самой крошке\nМокнуть под дождём одной,\nВся дрожит она немножко:\n«Чик-чирик… А где же мой?»', '\nНужен нам ещё грибок!\n', 'Помоги, мой малышок,\nЦифре Три — не опоздай,\nТретий гриб скорей давай!'],
        ['Прыг! — и крошка под грибом,\nИ у крошки тёплый дом!\n', 'Три гриба!', 'Раз!', 'Два!', 'Три!\n', 'Все сухие, посмотри!', '\nТри гриба и три пичужки —\nНе промокнут, веселушки!\n', 'Ты на пальчики смотри:\nПокажи нам тоже три!', '\n«Спасибо! Спасибо! Чик-чирик!» —\nРадостный раздался крик!'],
        ['Дождик — кап… кап… — перестал,\nСолнца лучик заиграл!', '\nВышло солнышко, сияет,\nПтички звонко напевают:\n«Чик-чирик! Чик-чирик!\nЧик-чирик!»', '\nЦифра Три с ними поёт,\nВодит дружный хоровод:\n', '«Раз, два, три — посмотри!\nЭто я, цифра Три!»', '\nВот и сказочке конец!']
      ],
      he: [
        ['הָיֹה הָיְתָה בַּיַּעַר הַסִּפְרָה שָׁלוֹשׁ.', 'עֲגַלְגַּלָּה וַעֲלִיזָה: קֶשֶׁת לְמַעְלָה וְקֶשֶׁת לְמַטָּה!', 'הִיא טִיְּלָה לָהּ וְשָׁרָה: ״אַחַת, שְׁתַּיִם, שָׁלוֹשׁ! אֲנִי שָׁלוֹשׁ מִכַּף רֶגֶל וְעַד רֹאשׁ!״'],
        ['פִּתְאוֹם — טִיף! טִיף! טִיף־טִיף־טִיף!', 'יָרַד גֶּשֶׁם רָטֹב־רָטֹב!', 'הִגִּיעוּ שָׁלוֹשׁ צִפּוֹרִים.', 'אַחַת!', 'שְׁתַּיִם!', 'שָׁלוֹשׁ!', 'שָׁלוֹשׁ צִפּוֹרִים!', '״צִיף־צִיף! צִיף־צִיף! הַנּוֹצוֹת שֶׁלָּנוּ נִרְטְבוּ!״'],
        ['בָּכְתָה צִפּוֹר אַחַת: ״צִיף־צִיף! אֵיפֹה אֶתְחַבֵּא?״', '״אַל תִּבְכִּי, צִפּוֹר!״ אָמְרָה הַסִּפְרָה שָׁלוֹשׁ.', 'טוֹפּ, טוֹפּ, טוֹפּ — וְהֵבִיאָה פִּטְרִיָּה!', 'הוֹפּ! הַצִּפּוֹר מִתַּחַת לַפִּטְרִיָּה. יָבֵשׁ וְנָעִים!'],
        ['בָּכְתָה עוֹד צִפּוֹר: ״צִיף־צִיף! גַּם לִי! גַּם לִי!״', '״אַל תִּבְכִּי, צִפּוֹר!״ אָמְרָה הַסִּפְרָה שָׁלוֹשׁ.', 'טוֹפּ, טוֹפּ, טוֹפּ — וְהֵבִיאָה עוֹד פִּטְרִיָּה!', 'הוֹפּ! גַּם הַצִּפּוֹר הַזֹּאת מִתַּחַת לַפִּטְרִיָּה.', 'שְׁתֵּי פִּטְרִיּוֹת!', 'אַחַת!', 'שְׁתַּיִם!', 'שְׁתֵּי פִּטְרִיּוֹת — שְׁתֵּי צִפּוֹרִים יְבֵשׁוֹת!'],
        ['נִשְׁאֲרָה הַצִּפּוֹר הֲכִי קְטַנָּה. הִיא רוֹעֶדֶת מִקֹּר: ״צִיף־צִיף… וַאֲנִי?״', 'צָרִיךְ עוֹד פִּטְרִיָּה אַחַת.', 'בּוֹאוּ נַעֲזֹר לַסִּפְרָה שָׁלוֹשׁ!'],
        ['הוֹפּ! גַּם הַצִּפּוֹר הַקְּטַנָּה מִתַּחַת לַפִּטְרִיָּה!', 'שָׁלוֹשׁ פִּטְרִיּוֹת! בּוֹאוּ נִסְפֹּר יַחַד!', 'אַחַת!', 'שְׁתַּיִם!', 'שָׁלוֹשׁ!', 'שָׁלוֹשׁ פִּטְרִיּוֹת וְשָׁלוֹשׁ צִפּוֹרִים — אַף אַחַת לֹא נִרְטֶבֶת!', 'הַרְאוּ שָׁלוֹשׁ אֶצְבָּעוֹת, כְּמוֹ הַסִּפְרָה שָׁלוֹשׁ!', '״תּוֹדָה, תּוֹדָה, צִיף־צִיף!״'],
        ['הַגֶּשֶׁם — טִיף… טִיף… וְנִגְמַר. יָצְאָה הַשֶּׁמֶשׁ!', 'שָׁרוּ הַצִּפּוֹרִים: ״צִיף־צִיף! צִיף־צִיף! צִיף־צִיף!״', 'וְהַסִּפְרָה שָׁלוֹשׁ שָׁרָה אִתָּן: ״אַחַת, שְׁתַּיִם, שָׁלוֹשׁ! אֲנִי שָׁלוֹשׁ מִכַּף רֶגֶל וְעַד רֹאשׁ!״', 'וְזֶה סוֹף הַסִּפּוּר!']
      ],
      /* what happens at each of the phrases above: "do" words are explained in ACT */
      act: { ru: [
        ['hello', 'arcs', 'hello'],
        ['rain', '', 'call', 'fly 0', 'fly 1', 'fly 2', 'shiver'],
        ['cold 0', 'help', 'hand 0', 'over 0'],
        ['cold 1', 'help', 'hand 1', 'over 1', '', 'hop 0', 'hop 1', ''],
        ['cold 2', 'hand 2', 'ask 2'],
        ['cheer', 'call', 'hop 0', 'hop 1', 'hop 2', '', 'dance', 'fingers', 'sing'],
        ['sun', 'sing', '', 'sign', 'dance']
      ], he: [
        ['hello', 'arcs', 'hello'],
        ['rain', '', 'call', 'fly 0', 'fly 1', 'fly 2', 'call', 'shiver'],
        ['cold 0', 'help', 'hand 0', 'over 0'],
        ['cold 1', 'help', 'hand 1', 'over 1', '', 'hop 0', 'hop 1', ''],
        ['cold 2', 'hand 2', 'ask 2'],
        ['cheer', 'call', 'hop 0', 'hop 1', 'hop 2', 'dance', 'fingers', 'sing'],
        ['sun', 'sing', 'sign', 'dance']
      ] },
      /* the same tale sung: the second at which each phrase of the Russian text begins (null: the song does not have it) and where
         the page ends; the child's step waits for the child, so the song stops there and goes on from the next page */
      song: { lang: 'ru', ask: 'Споём или почитаем?', sing: 'Споём!', read: 'Почитаем!', intro: 8.65, said: { 'В тихой роще': 'В тихом лесе' },
        at: [[8.65, 17.75, 22.95], [27.35, 29.75, 34.25, 37.1, 37.4, 37.65, 38.1], [45.4, 49.82, 54.4, 56.45], [63.02, 67.48, 71.95, 74.05, 78.47, 79.5, 80.05, 80.6],
          [82.75, 93.4, 95.68], [111.55, 115.98, 117.05, 117.42, 117.65, 118.08, 120.3, null, 124.58], [130.8, 135.72, 144.5, 148.8, 155.42]],
        end: [27.3, 45.35, 62.98, 82.7, 111.2, 130.75, 165.6] },
      draw: { ru: ['Обведи цифру Три пальчиком.', 'Дужка и ещё дужка.', 'Получилось!', 'Вот она, цифра Три.'],
        he: ['צַיְּרוּ בָּאֶצְבַּע אֶת הַסִּפְרָה שָׁלוֹשׁ.', 'קֶשֶׁת וְעוֹד קֶשֶׁת.', 'הִצְלַחְנוּ!', 'הִנֵּה הִיא, הַסִּפְרָה שָׁלוֹשׁ.'] }
    }
  };
  /* where things stand: a lying screen and a standing one; hero, birds and mushrooms by the point they stand on */
  var WIDE = { w: 1600, h: 900, hero: [250, 868, 640], birds: [[735, 850], [1065, 850], [1395, 850]], bird: 178, mush: 372, hand: [500, 884, 0.62], sign: [1065, 330], sun: [1330, 150] };
  var TALL = { w: 900, h: 1300, hero: [410, 800, 620], birds: [[155, 1220], [450, 1220], [745, 1220]], bird: 158, mush: 326, hand: [735, 800, 0.72], sign: [745, 420], sun: [745, 130] };
  var NS = 'http://www.w3.org/2000/svg', parts = null;
  function art() {
    if (!parts) { var el = document.getElementById('art-tales'); parts = JSON.parse(el.textContent); el.parentNode.removeChild(el); }
    return parts;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  /* what the narrator is given: the phrase without its line breaks and without a dash at the edge */
  function spoken(q) { return q.replace(/\s*\n\s*/g, ' ').replace(/^\s*—\s*|\s*—\s*$/g, '').trim(); }
  function start() { return { hero: 'hero', rain: false, sun: false, sign: false, birds: ['', '', ''], mush: ['', '', ''] }; }
  /* the lasting part of a step: what stays on the picture after it */
  function change(st, act) {
    var a = act.split(' '), i = +a[1], k;
    if (a[0] === 'rain') { st.rain = true; st.hero = 'hero'; }
    else if (a[0] === 'fly') st.birds[i] = 'wet';
    else if (a[0] === 'hand') st.mush[i] = 'hand';
    else if (a[0] === 'over') { st.mush[i] = 'over'; st.birds[i] = 'dry'; }
    else if (a[0] === 'hello' || a[0] === 'help' || a[0] === 'cold') st.hero = 'hero';
    else if (a[0] === 'call' || a[0] === 'fingers') st.hero = 'hero3';
    else if (a[0] === 'cheer') { st.hero = 'hero3'; for (k = 0; k < 3; k++) { st.birds[k] = 'dry'; st.mush[k] = 'over'; } }
    else if (a[0] === 'sun') { st.rain = false; st.sun = true; st.hero = 'hero3'; }
    else if (a[0] === 'sign') st.sign = true;
    return st;
  }

  var NOTES = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M44 88V30l48-12v58" fill="none" stroke="#7a4fd0" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/><path d="M44 48l48-12" stroke="#7a4fd0" stroke-width="9"/><ellipse cx="32" cy="90" rx="17" ry="13" transform="rotate(-18 32 90)" fill="#ff8a1f"/><ellipse cx="80" cy="78" rx="17" ry="13" transform="rotate(-18 80 78)" fill="#ff8a1f"/></svg>';
  var BOOK = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 34C46 22 26 20 10 25v66c16-5 36-3 50 9 14-12 34-14 50-9V25C94 20 74 22 60 34z" fill="#c8452f"/><path d="M60 38C48 28 32 26 18 29v53c14-3 30-1 42 8 12-9 28-11 42-8V29C88 26 72 28 60 38z" fill="#fffaf0"/><path d="M60 38v52" stroke="#d9c9a4" stroke-width="4"/><path d="M27 42c8-1 16 0 23 4M27 55c8-1 16 0 23 4M27 68c8-1 16 0 23 4M93 42c-8-1-16 0-23 4M93 55c-8-1-16 0-23 4M93 68c-8-1-16 0-23 4" fill="none" stroke="#8fa7a0" stroke-width="4" stroke-linecap="round"/></svg>';

  /* o: digit, lang, voice(text) → promise of true when it was heard, stop(), sound(name), reduce, listenIcon and the labels;
     song: load(), play(second) → promise of true when it sounds, time() of the song in seconds, −1 before it sounds; with it the child chooses
     between the sung tale and the read one.
     → promise of { done: the tale was heard to the end, drawn: the digit was drawn, helped: the child placed the mushroom } */
  function open(o) {
    return new Promise(function (resolve) {
      var T = TEXT[o.digit], pages = T[o.lang], acts = T.act[o.lang], G = o.song && T.song && T.song.lang === o.lang ? T.song : null, S = null, when = null, A = art(), H = o.hero && A[o.hero] ? o.hero : 'hero', box = document.createElement('div'), L = null, els = {};
      var choice = null, begun = false, page = 0, turn = 0, gone = false, st = start(), asking = -1, drag = null, res = { done: false, drawn: false, helped: false }, timers = [];
      box.className = 'tl-box' + (/\n/.test(pages.join()) ? ' is-verse' : '');
      box.innerHTML = '<div class="tl-win' + (o.reduce ? ' is-still' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
        '<div class="tl-field"><img class="tl-back" alt="" draggable="false" src="' + A.bg.src + '"><div class="tl-gloom"></div><div class="tl-stage"></div>' +
        '<button type="button" class="tl-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<button type="button" class="tl-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="tl-foot"><p class="tl-text" aria-live="polite"></p>' +
        '<button type="button" class="tl-next" aria-label="' + esc(o.nextLabel) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg></button></div></div>';
      document.body.appendChild(box);
      var win = box.querySelector('.tl-win'), stage = box.querySelector('.tl-stage'), text = box.querySelector('.tl-text'), next = box.querySelector('.tl-next');
      function later(f, ms) { var id = setTimeout(function () { if (!gone) f(); }, ms); timers.push(id); return id; }
      function wait(ms) { return new Promise(function (r) { later(r, ms); }); }
      function sound(n) { if (o.sound && (!S || pad)) o.sound(n); }

      /* ---------- the picture ---------- */
      function pic(name, h, cls) {
        var a = A[name], w = a.w * h / a.h;
        return '<image class="' + (cls || '') + '" href="' + a.src + '" x="' + (-w / 2).toFixed(1) + '" y="' + -h + '" width="' + w.toFixed(1) + '" height="' + h + '"/>';
      }
      function build() {
        var r = stage.getBoundingClientRect(), i, s = '', want = r.width < r.height ? TALL : WIDE;
        if (want === L) return;
        L = want;
        for (i = 0; i < 70; i++) {
          var x = (i * 379) % L.w, y = (i * 613) % L.h, n = 26 + i % 4 * 9;
          s += '<path d="M' + x + ' ' + y + 'l-' + (n / 5).toFixed(1) + ' ' + n + '"/>';
        }
        var hh = L.hero[2], hw = A[H].w * hh / A[H].h, d = A[H].digit;
        stage.innerHTML = '<svg viewBox="0 0 ' + L.w + ' ' + L.h + '" preserveAspectRatio="xMidYMax meet">' +
          '<defs><radialGradient id="tl-sun"><stop offset="0" stop-color="#fff7c2"/><stop offset=".34" stop-color="#ffe46b"/><stop offset=".37" stop-color="#ffe680" stop-opacity=".55"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient></defs>' +
          '<circle class="tl-sun" cx="' + L.sun[0] + '" cy="' + L.sun[1] + '" r="190" fill="url(#tl-sun)"/>' +
          '<g class="tl-rain"><g><g>' + s + '</g><g transform="translate(0 ' + -L.h + ')">' + s + '</g></g></g>' +
          '<g class="tl-sign" transform="translate(' + L.sign[0] + ' ' + L.sign[1] + ')"><g><rect x="-120" y="-150" width="240" height="280" rx="46"/><text y="88" text-anchor="middle">' + o.digit + '</text></g></g>' +
          '<g class="tl-hero" transform="translate(' + L.hero[0] + ' ' + L.hero[1] + ')"><g class="tl-in">' + pic(H, hh, 'is-hero') + pic(H + '3', hh, 'is-hero3') +
          /* two arcs along the outer side of the digit, drawn in a frame of 387 × 595 laid over the digit itself */
          '<g class="tl-arcs" transform="translate(' + (hw * (d[0] - 0.5)).toFixed(1) + ' ' + (hh * (d[1] - 1)).toFixed(1) + ') scale(' + (hw * (d[2] - d[0]) / 387).toFixed(4) + ' ' + (hh * (d[3] - d[1]) / 595).toFixed(4) + ')"><path pathLength="1" d="M92 14C232-48 412-14 416 120C418 200 392 246 336 280"/><path pathLength="1" d="M336 292C452 330 442 520 352 590C262 654 112 648 32 590"/></g></g></g>' +
          [0, 1, 2].map(function (j) { return '<g class="tl-ghost" data-i="' + j + '" transform="translate(' + L.birds[j].join(' ') + ')">' + pic('mush', L.mush) + '</g>'; }).join('') +
          [0, 1, 2].map(function (j) { return '<g class="tl-mush" data-i="' + j + '"><g class="tl-in">' + pic('mush', L.mush) + '</g></g>'; }).join('') +
          [0, 1, 2].map(function (j) { return '<g class="tl-bird" data-i="' + j + '"><g class="tl-in">' + pic('wet', L.bird, 'is-wet') + pic('bird', L.bird, 'is-dry') + '</g></g>'; }).join('') + '</svg>';
        els = { svg: stage.firstChild, hero: stage.querySelector('.tl-hero'), birds: stage.querySelectorAll('.tl-bird'), mush: stage.querySelectorAll('.tl-mush'), ghosts: stage.querySelectorAll('.tl-ghost') };
        show(true);
      }
      function place(el, x, y, k, at) {
        el.style.transitionDuration = at ? '0s' : '';
        el.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')';
      }
      /* put everything where the state says; at — without the way there */
      function show(at) {
        var i, q;
        win.classList.toggle('is-rain', st.rain); win.classList.toggle('is-sun', st.sun); win.classList.toggle('is-sign', st.sign);
        els.hero.classList.toggle('is-three', st.hero === 'hero3');
        for (i = 0; i < 3; i++) {
          q = L.birds[i];
          els.birds[i].setAttribute('class', 'tl-bird ' + (st.birds[i] ? 'is-' + st.birds[i] : 'is-away'));
          if (st.birds[i]) place(els.birds[i], q[0] - 8, q[1] + 8, i === 2 ? 0.8 : 1, at); else place(els.birds[i], q[0] + 420, -260, 1, true);
          els.mush[i].setAttribute('class', 'tl-mush' + (st.mush[i] ? '' : ' is-away') + (asking === i ? ' is-ask' : ''));
          if (st.mush[i] === 'over') place(els.mush[i], q[0], q[1], 1, at);
          else place(els.mush[i], L.hand[0], L.hand[1], st.mush[i] ? L.hand[2] : 0.05, at || !st.mush[i]);
          els.ghosts[i].classList.toggle('is-on', asking === i);
        }
      }
      /* a short movement on top of where a thing stands */
      function move(el, name) {
        var g = el && el.querySelector('.tl-in'); if (!g || o.reduce) return;
        g.classList.remove('do-hop', 'do-shake', 'do-sway'); void g.getBoundingClientRect(); g.classList.add('do-' + name);
      }
      function each(list, name, gap) { Array.prototype.forEach.call(list, function (el, i) { later(function () { move(el, name); }, i * (gap || 0)); }); }
      function act(word) {
        if (!word) return;
        var a = word.split(' '), i = +a[1];
        change(st, word); show(false);
        if (a[0] === 'arcs') { win.classList.remove('is-arcs'); void win.offsetWidth; win.classList.add('is-arcs'); }
        else if (a[0] === 'hello' || a[0] === 'help' || a[0] === 'call' || a[0] === 'fingers') move(els.hero, a[0] === 'help' ? 'hop' : 'sway');
        else if (a[0] === 'fly') { sound('drop'); }
        else if (a[0] === 'shiver') each(els.birds, 'shake', 90);
        else if (a[0] === 'cold') move(els.birds[i], 'shake');
        else if (a[0] === 'hand') { sound('drop'); move(els.hero, 'hop'); }
        else if (a[0] === 'over') sound('drop');
        else if (a[0] === 'hop') { sound('drop'); move(els.mush[i], 'hop'); move(els.birds[i], 'hop'); }
        else if (a[0] === 'cheer') { move(els.hero, 'hop'); sound('good'); }
        else if (a[0] === 'dance') { each(els.birds, 'hop', 160); }
        else if (a[0] === 'sing') { each(els.birds, 'hop', 220); later(function () { each(els.birds, 'hop', 220); }, 1100); }
        else if (a[0] === 'sign') { move(els.hero, 'hop'); sound('magic'); }
      }

      /* ---------- reading ---------- */
      function words(list, i) {
        var from = 0, to = list.length, k;
        win.setAttribute('data-step', (i + 1) + '/' + list.length);
        for (k = 1; k < list.length; k++) if (list[k].charAt(0) === '\n') { if (k <= i) from = k; else { to = k; break; } }
        text.innerHTML = list.slice(from, to).map(function (q, j) {
          return '<span' + (from + j === i ? ' class="is-on"' : '') + '>' + esc(q.trim()).replace(/\n/g, '<br>') + '</span>' + (/\n$/.test(q) ? '<br>' : '');
        }).join(' ');
      }
      /* says a phrase; without a voice the words stay on the screen long enough to be read aloud by a grown-up */
      function tell(q, least) {
        var t0 = Date.now(), my = turn;
        return Promise.resolve(o.voice(spoken(q))).then(function (heard) {
          if (my !== turn || gone) return false;
          return wait(Math.max(0, Math.max(least || 0, heard ? 700 : 900 + q.length * 62) - (Date.now() - t0))).then(function () { return my === turn; });
        });
      }
      /* the state in which page n begins */
      function before(n) {
        var s = start(), i;
        for (i = 0; i < n; i++) acts[i].forEach(function (w) { change(s, w); });
        return s;
      }
      /* sung: the picture and the words go after the clock of the song */
      function follow(n, on) {
        var my = turn, i = -1;
        if (!on) S.play(n ? when[n][0] - 0.05 : begun ? G.intro - 0.05 : 0).then(function (heard) {
          /* no sound came: the same tale is read instead */
          if (!heard && my === turn && !gone) { S = null; pages = T[o.lang]; acts = T.act[o.lang]; read(n); }
        });
        begun = true;
        (function tick() {
          if (my !== turn || gone) return;
          var t = S.time();
          while (i + 1 < pages[n].length && t >= when[n][i + 1] - 0.05) {
            i++; words(pages[n], i);
            if (acts[n][i].indexOf('ask') === 0) ask(+acts[n][i].split(' ')[1]); else act(acts[n][i]);
          }
          if (t >= G.end[n]) { if (asking >= 0) o.stop(); else forward(true); return; }
          later(tick, 40);
        })();
      }
      function read(n, on) {
        var my = ++turn;
        if (!on) o.stop();
        page = n; asking = -1; drag = null; next.classList.remove('is-wait');
        win.classList.remove('is-arcs'); words(pages[n], -1);
        st = before(n); show(n === 0 || !els.ready); els.ready = true;
        win.setAttribute('data-page', n + 1);
        if (S) { follow(n, on); return; }
        pages[n].reduce(function (pr, q, i) {
          return pr.then(function (go) {
            if (!go) return false;
            words(pages[n], i);
            if (acts[n][i].indexOf('ask') === 0) { ask(+acts[n][i].split(' ')[1]); return tell(q).then(function () { return false; }); }
            act(acts[n][i]);
            return tell(q, acts[n][i] === 'arcs' ? 3700 : acts[n][i] === 'fingers' ? 5000 : 0).then(function (ok) { return ok && wait(i < pages[n].length - 1 ? 180 : 900).then(function () { return my === turn; }); });
          });
        }, wait(n ? 250 : 700).then(function () { return my === turn; })).then(function (go) { if (go && my === turn && !gone) forward(); });
      }
      function forward(on) { if (page < pages.length - 1) read(page + 1, on); else { res.done = true; draw(); } }

      /* ---------- the child's step: any tap or drag of the mushroom brings it to the bird ---------- */
      function ask(i) {
        asking = i; show(false); nudge(0);
      }
      function nudge(n) {
        var my = turn;
        later(function () {
          if (my !== turn || asking < 0) return;
          if (!drag) { move(els.mush[asking], 'hop'); if (n < 3 && !S) o.voice(spoken(pages[page][pages[page].length - 1])); }
          nudge(n + 1);
        }, 7000);
      }
      function given() {
        if (asking < 0) return;
        var i = asking; asking = -1; drag = null; res.helped = true;
        turn++; if (!S) o.stop(); act('over ' + i);
        var my = turn;
        wait(S ? 500 : 900).then(function () { if (my === turn && !gone) forward(); });
      }
      function at(e) { var p = els.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(els.svg.getScreenCTM().inverse()); }
      stage.addEventListener('pointerdown', function (e) {
        var g = e.target.closest('.tl-mush, .tl-ghost, .tl-bird, .tl-hero'); if (!g) return;
        e.preventDefault();
        var mine = asking >= 0 && +g.getAttribute('data-i') === asking && !g.classList.contains('tl-hero');
        if (!mine) { move(g, 'hop'); return; }
        if (!g.classList.contains('tl-mush')) { given(); return; }
        drag = { id: e.pointerId, p: at(e) };
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      });
      stage.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id || asking < 0) return;
        var p = at(e);
        place(els.mush[asking], L.hand[0] + p.x - drag.p.x, L.hand[1] + p.y - drag.p.y, 0.85, true);
      });
      function drop(e) { if (drag && e.pointerId === drag.id) given(); }
      stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);

      /* ---------- drawing the digit with a finger ---------- */
      var pad = null, strokes = [], cur = null, tries = 0;
      function paint() { if (pad) Write.paint(pad, o.digit, strokes, 1); }
      function draw() {
        var my = ++turn, D = T.draw[o.lang];
        o.stop(); asking = -1; st = before(pages.length); show(false);
        win.classList.add('is-draw'); win.setAttribute('data-page', 'draw'); next.classList.remove('is-wait');
        pad = document.createElement('canvas'); pad.className = 'tl-pad'; pad.setAttribute('role', 'img'); pad.setAttribute('aria-label', D[0]);
        stage.parentNode.appendChild(pad); fitPad();
        words(D.slice(0, 2), 0);
        tell(D[0]).then(function (go) { if (go) { words(D.slice(0, 2), 1); return tell(D[1]); } });
        function spot(e) { var r = pad.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; }
        pad.addEventListener('pointerdown', function (e) {
          if (res.drawn) return;
          e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) {}
          cur = [spot(e)]; strokes.push(cur); paint();
        });
        pad.addEventListener('pointermove', function (e) {
          if (!cur || res.drawn) return;
          e.preventDefault(); cur.push(spot(e)); paint();
          if (Write.traced(o.digit, strokes).cover >= 0.96) drawn();
        });
        function up() {
          if (!cur || res.drawn) return;
          cur = null; tries++;
          var c = Write.traced(o.digit, strokes).cover;
          /* small fingers: most of the dots are enough, and after many strokes any honest attempt is */
          if (c >= 0.8 || (tries >= 5 && c >= 0.45) || tries >= 9) drawn();
          else if (tries === 3) { turn++; o.stop(); words(D.slice(0, 2), 1); tell(D[1]); }
        }
        pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
        function drawn() {
          res.drawn = true; cur = null; turn++; o.stop(); sound('good'); move(els.hero, 'hop'); each(els.birds, 'hop', 160);
          pad.classList.add('is-done'); words(D.slice(2), 0);
          tell(D[2]).then(function (go) { if (go) { words(D.slice(2), 1); return tell(D[3]); } }).then(function (go) { if (go) return wait(700).then(close); });
        }
      }
      function fitPad() {
        if (!pad) return;
        var w = pad.getBoundingClientRect().width || 260;
        pad.width = pad.height = Math.round(w * Math.min(2, window.devicePixelRatio || 1)); paint();
      }

      /* ---------- sung or read: the child taps a picture ---------- */
      function pick() {
        var el = document.createElement('div');
        el.className = 'tl-pick'; win.classList.add('is-pick'); win.setAttribute('data-page', 'pick');
        el.innerHTML = '<button type="button" data-way="sing">' + NOTES + '<b>' + esc(G.sing) + '</b></button><button type="button" data-way="read">' + BOOK + '<b>' + esc(G.read) + '</b></button>';
        stage.parentNode.appendChild(el); choice = el;
        o.song.load(); ways();
        el.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return;
          turn++; o.stop(); sound('drop');
          el.parentNode.removeChild(el); choice = null; win.classList.remove('is-pick');
          if (b.getAttribute('data-way') === 'sing') sung();
          read(0);
        });
      }
      function ways() { turn++; o.stop(); words([G.ask], 0); move(els.hero, 'sway'); o.voice(spoken(G.ask)); }
      /* from the tale as it is read to the tale as it is sung */
      function sung() {
        function kept(p, n) { return p.filter(function (q, i) { return G.at[n][i] !== null; }); }
        S = o.song; when = G.at.map(kept); acts = acts.map(kept);
        pages = pages.map(kept).map(function (p) { return p.map(function (q) { for (var k in G.said) q = q.replace(k, G.said[k]); return q; }); });
      }

      /* ---------- buttons ---------- */
      function resized() { build(); fitPad(); }
      function close() {
        if (gone) return;
        gone = true; turn++; timers.forEach(clearTimeout); o.stop();
        window.removeEventListener('resize', resized);
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve(res);
      }
      next.addEventListener('click', function () { if (pad) close(); else if (asking >= 0) given(); else forward(); });
      box.querySelector('.tl-listen').addEventListener('click', function () {
        if (choice) { ways(); return; }
        if (!pad) { read(page); return; }
        if (res.drawn) return;
        var D = T.draw[o.lang]; turn++; o.stop(); words(D.slice(0, 2), 0);
        tell(D[0]).then(function (go) { if (go) { words(D.slice(0, 2), 1); return tell(D[1]); } });
      });
      box.querySelector('.tl-close').addEventListener('click', close);
      window.addEventListener('resize', resized);
      /* the shape of the digit comes with the font; without it the dots would follow another 3 */
      try { document.fonts.load('700 40px Rubik', o.digit).then(function () { Write.forget(); if (!gone) paint(); }, function () {}); } catch (e) {}
      build(); if (G) { show(true); pick(); } else read(0);
    });
  }
  /* every phrase of the tales, for the list of recordings */
  function lines(lang) {
    var out = [];
    Object.keys(TEXT).forEach(function (d) {
      TEXT[d][lang].concat([TEXT[d].draw[lang]], TEXT[d].song && TEXT[d].song.lang === lang ? [[TEXT[d].song.ask]] : []).forEach(function (p) { p.map(spoken).forEach(function (q) { if (out.indexOf(q) < 0) out.push(q); }); });
    });
    return out;
  }
  return { open: open, lines: lines, has: function (d) { return !!TEXT[d]; }, list: function () { return Object.keys(TEXT); } };
})();
if (typeof module !== 'undefined') module.exports = Tales;
