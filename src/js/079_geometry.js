/* Geometry (2.47): four tasks about plane shapes, for every age stage.
     geo     — find the shape that is named (older ones also the other way round: name the shape that is shown);
     corners — how many corners the shape has;  sides — how many sides: tapping a corner or a side marks and counts it;
     build   — put a shape together from 2, 3 or 4 parts: the sample stands in one frame, the parts go into another.
   Which shapes and how many parts an age gets is set in PLAN below. Geo.make(sub, o) gives a task of the 'look' kind,
   so the game shows, voices and counts it like the other picture tasks; Geo.setup() runs the counting marks and the
   building frame after the task is on the screen. */
var Geo = (function () {
  'use strict';
  var SUBS = ['geo', 'corners', 'sides', 'build'];

  /* ---------- names ----------
     ru: name, genitive ("у ромба"), feminine?   he: name, "the" form, "to the" form, feminine?   n — corners and sides */
  var S = {
    circle: { n: 0, ru: ['круг', 'круга'], he: ['עִגּוּל', 'הָעִגּוּל', 'לָעִגּוּל'],
      fact: ['Круг катится, как колесо. У него нет углов.', 'הָעִגּוּל מִתְגַּלְגֵּל כְּמוֹ גַּלְגַּל. אֵין לוֹ פִּנּוֹת.'] },
    oval: { n: 0, ru: ['овал', 'овала'], he: ['אֶלִיפְּסָה', 'הָאֶלִיפְּסָה', 'לָאֶלִיפְּסָה', 1],
      fact: ['Овал похож на вытянутый круг. Его ещё называют эллипс.', 'הָאֶלִיפְּסָה דּוֹמָה לְעִגּוּל מָתוּחַ. אֵין לָהּ פִּנּוֹת.'] },
    triangle: { n: 3, ru: ['треугольник', 'треугольника'], he: ['מְשֻׁלָּשׁ', 'הַמְּשֻׁלָּשׁ', 'לַמְּשֻׁלָּשׁ'],
      fact: ['У треугольника 3 угла и 3 стороны.', 'לַמְּשֻׁלָּשׁ שָׁלוֹשׁ צְלָעוֹת.'] },
    square: { n: 4, ru: ['квадрат', 'квадрата'], he: ['רִבּוּעַ', 'הָרִבּוּעַ', 'לָרִבּוּעַ'],
      fact: ['У квадрата 4 стороны, и все одинаковые. Углы у него прямые, как у книжки.', 'לָרִבּוּעַ אַרְבַּע צְלָעוֹת שָׁווֹת. הַפִּנּוֹת שֶׁלּוֹ יְשָׁרוֹת, כְּמוֹ בְּסֵפֶר.'] },
    rect: { n: 4, ru: ['прямоугольник', 'прямоугольника'], he: ['מַלְבֵּן', 'הַמַּלְבֵּן', 'לַמַּלְבֵּן'],
      fact: ['У прямоугольника 4 прямых угла, как у двери. Стороны напротив друг друга одинаковые.', 'לַמַּלְבֵּן אַרְבַּע פִּנּוֹת יְשָׁרוֹת, כְּמוֹ בְּדֶלֶת. הַצְּלָעוֹת זוֹ מוּל זוֹ שָׁווֹת.'] },
    rhomb: { n: 4, ru: ['ромб', 'ромба'], he: ['מְעֻיָּן', 'הַמְּעֻיָּן', 'לַמְּעֻיָּן'],
      fact: ['Ромб похож на квадрат, который наклонился. Все 4 стороны у него одинаковые.', 'הַמְּעֻיָּן דּוֹמֶה לְרִבּוּעַ שֶׁנָּטָה הַצִּדָּה. כָּל אַרְבַּע הַצְּלָעוֹת שֶׁלּוֹ שָׁווֹת.'] },
    para: { n: 4, ru: ['параллелограмм', 'параллелограмма'], he: ['מַקְבִּילִית', 'הַמַּקְבִּילִית', 'לַמַּקְבִּילִית', 1],
      fact: ['Параллелограмм похож на прямоугольник, который наклонился. Стороны напротив друг друга одинаковые.', 'הַמַּקְבִּילִית דּוֹמָה לְמַלְבֵּן שֶׁנָּטָה הַצִּדָּה. הַצְּלָעוֹת זוֹ מוּל זוֹ שָׁווֹת.'] },
    trap: { n: 4, ru: ['трапеция', 'трапеции', 1], he: ['טְרַפֵּז', 'הַטְּרַפֵּז', 'לַטְּרַפֵּז'],
      fact: ['У трапеции две стороны идут ровно, как рельсы. А две другие сближаются.', 'לַטְּרַפֵּז יֵשׁ שְׁתֵּי צְלָעוֹת כְּמוֹ פַּסֵּי רַכֶּבֶת. שְׁתֵּי הַצְּלָעוֹת הָאֲחֵרוֹת מִתְקָרְבוֹת זוֹ לָזוֹ.'] },
    pent: { n: 5, ru: ['пятиугольник', 'пятиугольника'], he: ['מְחֻמָּשׁ', 'הַמְּחֻמָּשׁ', 'לַמְּחֻמָּשׁ'],
      fact: ['У пятиугольника 5 углов и 5 сторон.', 'לַמְּחֻמָּשׁ חָמֵשׁ צְלָעוֹת.'] },
    hex: { n: 6, ru: ['шестиугольник', 'шестиугольника'], he: ['מְשֻׁשֶּׁה', 'הַמְּשֻׁשֶּׁה', 'לַמְּשֻׁשֶּׁה'],
      fact: ['У шестиугольника 6 углов и 6 сторон. Такие соты строят пчёлы.', 'לַמְּשֻׁשֶּׁה שֵׁשׁ צְלָעוֹת. כָּאֵלֶּה הֵם הַתָּאִים בַּכַּוֶּרֶת.'] },
    hept: { n: 7, ru: ['семиугольник', 'семиугольника'], he: ['מְשֻׁבָּע', 'הַמְּשֻׁבָּע', 'לַמְּשֻׁבָּע'],
      fact: ['У семиугольника 7 углов и 7 сторон.', 'לַמְּשֻׁבָּע שֶׁבַע צְלָעוֹת.'] },
    oct: { n: 8, ru: ['восьмиугольник', 'восьмиугольника'], he: ['מְתֻמָּן', 'הַמְּתֻמָּן', 'לַמְּתֻמָּן'],
      fact: ['У восьмиугольника 8 углов и 8 сторон.', 'לַמְּתֻמָּן שְׁמוֹנֶה צְלָעוֹת.'] },
    star: { n: -1, ru: ['звезда', 'звезды', 1], he: ['כּוֹכָב', 'הַכּוֹכָב', 'לַכּוֹכָב'],
      fact: ['У звезды 5 острых лучей.', 'לַכּוֹכָב חֲמִשָּׁה חֻדִּים.'] },
    /* any four-sided shape: only counted, never asked by name next to its own kinds */
    quad: { n: 4, ru: ['четырёхугольник', 'четырёхугольника'], he: ['מְרֻבָּע', 'הַמְּרֻבָּע', 'לַמְּרֻבָּע'], fact: ['', ''] },
    /* pictures made of shapes, only for building */
    house: { ru: ['домик'], he: ['בַּיִת'] }, fish: { ru: ['рыбка', '', 1], he: ['דָּג'] }, tree: { ru: ['ёлочка', '', 1], he: ['עֵץ אַשּׁוּחַ'] },
    boat: { ru: ['кораблик'], he: ['סִירָה', '', '', 1] }, rocket: { ru: ['ракета', '', 1], he: ['חֲלָלִית', '', '', 1] }
  };
  /* A square is also a rectangle, a rhombus and a parallelogram, so shapes that would be a second right answer
     are never offered beside the one that is asked. */
  var KIN = { rect: ['square'], rhomb: ['square'], para: ['rect', 'square', 'rhomb'], oval: ['circle'] };

  /* ---------- what each age gets ----------
     names — shapes to know by name; count — shapes whose corners and sides are counted; parts — parts to build from;
     hint: 2 — the sample shows the parts in their colours and the frame shows their places, 1 — the frame shows the
     places, 0 — only the outline; spare — one part too many. A level without a row takes the last one. */
  var FIRST = ['circle', 'square', 'triangle', 'rect', 'oval'];
  var KINDER = FIRST.concat('rhomb', 'star', 'pent', 'hex'), SCHOOL = KINDER.concat('trap', 'para'), ALL = SCHOOL.concat('hept', 'oct');
  var PLAN = {
    1: [{ names: FIRST, count: ['triangle', 'square'], parts: [2], hint: 2 },
      { names: FIRST, count: ['triangle', 'square'], parts: [2, 3], hint: 2 },
      { names: FIRST, count: ['triangle', 'square'], parts: [3], hint: 1 }],
    2: [{ names: FIRST, count: ['triangle', 'square', 'rect'], parts: [3], hint: 1 },
      { names: FIRST.concat('rhomb', 'star'), count: ['triangle', 'square', 'rect', 'rhomb'], parts: [3, 4], hint: 1 },
      { names: KINDER, count: ['triangle', 'square', 'rect', 'rhomb', 'pent'], parts: [4], hint: 1 }],
    3: [{ names: KINDER, count: ['triangle', 'rect', 'rhomb', 'quad', 'pent', 'hex'], parts: [3, 4], hint: 1 },
      { names: KINDER.concat('trap'), count: ['circle', 'triangle', 'rect', 'rhomb', 'quad', 'pent', 'hex'], parts: [4], hint: 1 }],
    4: [{ names: KINDER.concat('trap'), count: ['circle', 'triangle', 'rhomb', 'quad', 'pent', 'hex'], parts: [3, 4], hint: 0 },
      { names: SCHOOL, count: ['circle', 'triangle', 'quad', 'trap', 'pent', 'hex'], parts: [4], hint: 0, spare: 1 },
      { names: ALL, count: ['circle', 'triangle', 'quad', 'para', 'pent', 'hex', 'hept', 'oct'], parts: [4], hint: 0, spare: 1 }],
    5: [{ names: ALL, count: ['circle', 'triangle', 'quad', 'para', 'pent', 'hex', 'hept', 'oct'], parts: [4], hint: 0, spare: 1 },
      { names: ALL, count: ['quad', 'trap', 'pent', 'hex', 'hept', 'oct'], parts: [4], hint: 0, spare: 1 }]
  };
  function planOf(st, level) { var a = PLAN[st] || PLAN[4]; return a[Math.max(0, Math.min(a.length, level | 0) - 1)]; }

  /* ---------- small geometry ---------- */
  function reg(n) { var p = [], i, a; for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n - Math.PI / 2; p.push([Math.cos(a), Math.sin(a)]); } return p; }
  function star() { return reg(10).map(function (q, i) { var k = i % 2 ? 0.45 : 1; return [q[0] * k, q[1] * k]; }); }
  function turn(p, deg) { var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return p.map(function (q) { return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; }); }
  function box(p) {
    var b = [1e9, 1e9, -1e9, -1e9];
    p.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); });
    return { x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] };
  }
  function move(p, dx, dy, k) { k = k || 1; return p.map(function (q) { return [q[0] * k + dx, q[1] * k + dy]; }); }
  /* scaled and centred in a size × size square */
  function fit(p, size, pad) { var b = box(p), k = (size - 2 * pad) / Math.max(b.w, b.h); return move(p, size / 2 - (b.x + b.w / 2) * k, size / 2 - (b.y + b.h / 2) * k, k); }
  function mid(p) { var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; }
  function inside(p, x, y) {
    for (var i = 0, j = p.length - 1, c = false; i < p.length; j = i++) {
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    }
    return c;
  }
  function area(p) { for (var i = 0, j = p.length - 1, s = 0; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return Math.abs(s / 2); }
  function d(p) { return 'M' + p.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z'; }
  function one(a, r) { return a[Math.floor(r() * a.length)]; }
  function mix(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  /* ---------- drawing a shape ----------
     Older children meet the same shape turned and stretched, so they look at its corners and sides,
     not at one familiar picture; the little ones get the usual look, turned only a little. */
  function points(k, st, r) {
    var old = st >= 3, tilt = old ? one([0, 0, 12, -15, 25, -30], r) : one([0, 0, 8, -8], r);
    switch (k) {
      case 'circle': case 'oval': return null;
      case 'triangle': return turn(one(old ? [reg(3), [[0, 0], [0, 2], [2.4, 2]], [[1, 0], [2, 3], [0, 3]], [[0.4, 0], [3, 1.8], [0, 1.8]]] : [reg(3), [[1, 0], [2, 2.2], [0, 2.2]]], r), tilt);
      case 'square': return turn([[0, 0], [1, 0], [1, 1], [0, 1]], st >= 4 ? one([0, 12, -20, 45], r) : one([0, 0, 8, -8], r));
      case 'rect': var w = 1.5 + r() * 0.7; return turn([[0, 0], [w, 0], [w, 1], [0, 1]], one([0, 0, 90, old ? 25 : 0], r));
      case 'rhomb': return turn([[0, -1.6], [1, 0], [0, 1.6], [-1, 0]], old ? one([0, 0, 90, 30], r) : one([0, 90], r));
      case 'para': var sk = one([0.8, -0.8], r); return turn([[sk, 0], [2.2 + sk, 0], [2.2, 1.2], [0, 1.2]], one([0, 0, 10, -10], r));
      case 'trap': return turn(one([[[0.6, 0], [1.6, 0], [2.2, 1.1], [0, 1.1]], [[0, 0], [1.2, 0], [2.2, 1.2], [0, 1.2]]], r), one([0, 0, 0, 180, 12], r));
      /* clearly no rhombus, square or trapezium, however it is turned: the child hears "a four-sided shape" and must not see a known one */
      case 'quad': return turn(one([[[0, 0.5], [1.8, 0.6], [1.8, 1.4], [0.7, 2.1]], [[0.5, 0.5], [1.7, 0.9], [1.9, 1.6], [0.3, 1.7]], [[0.7, 0.7], [1.4, 0.4], [1.9, 2.1], [0.4, 2.1]]], r), tilt);
      case 'star': return turn(star(), one([0, 0, 10, -10], r));
      case 'pent': return old && r() < 0.35 ? turn([[0, 0.8], [1, 0], [2, 0.8], [2, 2], [0, 2]], tilt) : turn(reg(5), tilt);
      default: return turn(reg({ hex: 6, hept: 7, oct: 8 }[k]), k === 'oct' ? 22.5 : one([0, 30, tilt], r));
    }
  }
  var INK = 'rgba(0,0,0,.45)';
  function curve(k, r) {
    return k === 'circle' ? '<circle cx="50" cy="50" r="43"/>'
      : '<ellipse cx="50" cy="50" rx="45" ry="27"' + (r() < 0.3 ? ' transform="rotate(90 50 50)"' : '') + '/>';
  }
  function picture(k, color, st, r) {
    var p = points(k, st, r);
    return '<svg class="lshape gshape" data-shape="' + k + '" viewBox="0 0 100 100" aria-hidden="true"><g fill="' + color + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round">' +
      (p ? '<path d="' + d(fit(p, 100, 6)) + '"/>' : curve(k, r)) + '</g>' + (p ? tell(k, fit(p, 100, 6)) : '') + '</svg>';
  }
  /* what the explanation after the answer talks about, drawn on the shape and shown only then: equal sides in one colour,
     sides facing each other in pairs, the two "rails" of a trapezium, the corners of the other shapes */
  function tell(k, p) {
    var h = '', sides = { square: 'aaaa', rhomb: 'aaaa', rect: 'abab', para: 'abab', trap: 'a-a-' }[k];
    p.forEach(function (q, i) {
      var n = p[(i + 1) % p.length], line = 'd="M' + q.map(num).join(' ') + 'L' + n.map(num).join(' ') + '"';
      if (sides) { if (sides[i] !== '-') h += '<g style="--i:' + (sides === 'abab' ? i % 2 * 2 : i) + '"><path class="gcase" ' + line + '/><path class="gpair is-' + sides[i] + '" ' + line + '/></g>'; }
      else if (k !== 'star' || i % 2 === 0) h += '<circle style="--i:' + i + '" cx="' + num(q[0]) + '" cy="' + num(q[1]) + '" r="5"/>';
    });
    return '<g class="gtell">' + h + '</g>';
  }
  /* the big shape of the counting tasks: every corner or side can be tapped, and then it carries its number */
  function countPicture(k, sub, color, st, r) {
    var p = points(k, st, r), h = '';
    if (p) {
      p = fit(p, 100, 14);
      var c = mid(p);
      p.forEach(function (q, i) {
        var n = p[(i + 1) % p.length], at = sub === 'corners' ? q : [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2];
        var dx = at[0] - c[0], dy = at[1] - c[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
        h += '<g class="gmark" data-i="' + i + '">' + (sub === 'corners'
          ? '<circle class="ghit" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="11"/><circle class="gdot" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.6"/>'
          : '<path class="ghit" d="M' + q.map(num).join(' ') + 'L' + n.map(num).join(' ') + '"/><path class="gline" d="M' + q.map(num).join(' ') + 'L' + n.map(num).join(' ') + '"/>') +
          '<text x="' + num(at[0] + dx / l * 9) + '" y="' + num(at[1] + dy / l * 9) + '"></text></g>';
      });
    }
    return '<svg class="gfig is-' + sub + '" id="gfig" data-shape="' + k + '" viewBox="0 0 100 100" dir="ltr" aria-hidden="true"><g fill="' + color + '" stroke="' + INK +
      '" stroke-width="2" stroke-linejoin="round">' + (p ? '<path d="' + d(p) + '"/>' : curve(k, r).replace('r="43"', 'r="38"')) + '</g>' + h + '</svg>';
  }
  function num(v) { return v.toFixed(1); }

  /* ---------- words ---------- */
  var HE_F = ['', '', '', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה'];
  var HE_M = ['', '', '', 'שְׁלוֹשָׁה', 'אַרְבָּעָה', 'חֲמִשָּׁה', 'שִׁשָּׁה', 'שִׁבְעָה', 'שְׁמוֹנָה'];
  function few(n, a) { return n % 10 >= 2 && n % 10 <= 4 ? a[0] : a[1]; }
  /* the ministry's word for a corner of a polygon, קדקוד, comes with the first grade; before that it is פינה */
  function countWords(k, sub, st, he) {
    var s = S[k], n = s.n, v = he && sub === 'corners' && st >= 4;
    if (he) {
      if (!n) return 'אֵין ' + s.he[2] + (sub === 'sides' ? ' צְלָעוֹת.' : v ? ' קָדְקוֹדִים.' : ' פִּנּוֹת.');
      return s.he[2] + ' ' + (v ? HE_M[n] + ' קָדְקוֹדִים.' : HE_F[n] + (sub === 'sides' ? ' צְלָעוֹת.' : ' פִּנּוֹת.'));
    }
    if (!n) return 'У ' + s.ru[1] + ' нет ' + (sub === 'sides' ? 'сторон.' : 'углов.');
    return 'У ' + s.ru[1] + ' ' + n + ' ' + (sub === 'sides' ? few(n, ['стороны', 'сторон']) : few(n, ['угла', 'углов'])) + '.';
  }
  function countAsk(sub, st, he) {
    if (he) return sub === 'sides' ? 'כַּמָּה צְלָעוֹת יֵשׁ לַצּוּרָה?' : st >= 4 ? 'כַּמָּה קָדְקוֹדִים יֵשׁ לַצּוּרָה?' : 'כַּמָּה פִּנּוֹת יֵשׁ לַצּוּרָה?';
    return sub === 'sides' ? 'Сколько сторон у фигуры?' : 'Сколько углов у фигуры?';
  }
  function where(k, he) { return he ? 'אֵיפֹה ' + S[k].he[1] + '?' : 'Где ' + S[k].ru[0] + '?'; }
  function thisIs(k, he) { return he ? (S[k].he[3] ? 'זֹאת ' : 'זֶה ') + S[k].he[1] + '!' : 'Это ' + S[k].ru[0] + '!'; }
  function hereIs(k, he) { return (he ? 'הִנֵּה ' + S[k].he[1] : 'Вот ' + S[k].ru[0]) + '. ' + S[k].fact[he ? 1 : 0]; }
  function made(k, he) { return he ? (S[k].he[3] ? 'יָצְאָה ' : 'יָצָא ') + S[k].he[0] + '!' : (S[k].ru[2] ? 'Получилась ' : 'Получился ') + S[k].ru[0] + '!'; }
  var SAY = {
    name: ['Как называется эта фигура?', 'אֵיךְ קוֹרְאִים לַצּוּרָה הַזֹּאת?'],
    build: ['Собери такую же фигуру', 'הַרְכִּיבוּ אֶת אוֹתָהּ צוּרָה'],
    slow: ['Фигура собрана! В следующий раз смотри на форму частей.', 'הַצּוּרָה מוּכָנָה! בַּפַּעַם הַבָּאָה שִׂימוּ לֵב לְצוּרַת הַחֲלָקִים.'],
    nope: ['Сюда не подходит, попробуй другое место.', 'לֹא מַתְאִים לְכָאן, נַסּוּ מָקוֹם אַחֵר.'],
    spare: ['Эта часть лишняя, она не нужна.', 'הַחֵלֶק הַזֶּה מְיֻתָּר, לֹא צָרִיךְ אוֹתוֹ.']
  };
  function say(k, he) { return SAY[k][he ? 1 : 0]; }

  /* ---------- building: the figures and their parts ----------
     n — the name, out — the outline, p — the parts, all in the same units, y goes down. T puts points of a net of
     equal triangles on the plane, so hexagons and rhombuses come out exact. */
  function T(p) { return p.map(function (q) { return [q[0] + q[1] / 2, -q[1] * Math.sqrt(3) / 2]; }); }
  /* a piece of an ellipse from angle a to b (in quarters of a turn), with the centre for a quarter */
  function arc(a, b, ry, withCentre) {
    var p = [], n = 10 * (b - a), i, t;
    for (i = 0; i <= n; i++) { t = (a + (b - a) * i / n) * Math.PI / 2; p.push([Math.cos(t), Math.sin(t) * ry]); }
    if (withCentre) p.push([0, 0]);
    return p;
  }
  var Q = Math.SQRT1_2, W = 1 + 2 * Q;
  var C = [0, 0], V = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; /* the hexagon on the triangle net */
  var FIG = [
    /* two parts */
    { id: 'sq-2r', n: 'square', p: [[[0, 0], [1, 0], [1, 2], [0, 2]], [[1, 0], [2, 0], [2, 2], [1, 2]]], out: [[0, 0], [2, 0], [2, 2], [0, 2]] },
    { id: 'sq-2t', n: 'square', p: [[[0, 0], [2, 0], [0, 2]], [[2, 0], [2, 2], [0, 2]]], out: [[0, 0], [2, 0], [2, 2], [0, 2]] },
    { id: 'rect-2s', n: 'rect', p: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[1, 0], [2, 0], [2, 1], [1, 1]]], out: [[0, 0], [2, 0], [2, 1], [0, 1]] },
    { id: 'rect-2t', n: 'rect', p: [[[0, 0], [3, 0], [0, 2]], [[3, 0], [3, 2], [0, 2]]], out: [[0, 0], [3, 0], [3, 2], [0, 2]] },
    { id: 'tri-2', n: 'triangle', p: [[[1.5, 0], [1.5, 2.4], [0, 2.4]], [[1.5, 0], [3, 2.4], [1.5, 2.4]]], out: [[1.5, 0], [3, 2.4], [0, 2.4]] },
    { id: 'tri-tt', n: 'triangle', p: [T([[0, 1], [1, 1], [0, 2]]), T([[0, 0], [2, 0], [1, 1], [0, 1]])], out: T([[0, 0], [2, 0], [0, 2]]) },
    { id: 'rhomb-2', n: 'rhomb', p: [T([[0, 0], [1, 0], [0, 1]]), T([[1, 0], [1, 1], [0, 1]])], out: T([[0, 0], [1, 0], [1, 1], [0, 1]]) },
    { id: 'circle-2', n: 'circle', p: [arc(1, 3, 1), arc(3, 5, 1)], out: arc(0, 4, 1), ends: 1 },
    { id: 'oval-2', n: 'oval', p: [arc(1, 3, 0.62), arc(3, 5, 0.62)], out: arc(0, 4, 0.62), ends: 1 },
    { id: 'house-2', n: 'house', p: [[[0, 1.1], [1, 0], [2, 1.1]], [[0, 1.1], [2, 1.1], [2, 3.1], [0, 3.1]]], out: [[1, 0], [2, 1.1], [2, 3.1], [0, 3.1], [0, 1.1]] },
    { id: 'fish-2', n: 'fish', p: [[[0, 1], [1.5, 0], [3, 1], [1.5, 2]], [[3, 1], [4.1, 0.1], [4.1, 1.9]]], out: [[0, 1], [1.5, 0], [3, 1], [4.1, 0.1], [4.1, 1.9], [3, 1], [1.5, 2]] },
    { id: 'para-2', n: 'para', p: [[[1, 0], [4, 0], [0, 2]], [[4, 0], [3, 2], [0, 2]]], out: [[1, 0], [4, 0], [3, 2], [0, 2]] },
    { id: 'hex-2', n: 'hex', p: [T([V[0], V[1], V[2], V[3]]), T([V[3], V[4], V[5], V[0]])], out: T(V) },
    /* three parts */
    { id: 'rect-3t', n: 'rect', p: [[[0, 2], [1.5, 0], [3, 2]], [[0, 0], [1.5, 0], [0, 2]], [[1.5, 0], [3, 0], [3, 2]]], out: [[0, 0], [3, 0], [3, 2], [0, 2]] },
    { id: 'sq-3t', n: 'square', p: [[[2, 0], [2, 2], [0, 2]], [[0, 0], [2, 0], [1, 1]], [[0, 0], [1, 1], [0, 2]]], out: [[0, 0], [2, 0], [2, 2], [0, 2]] },
    { id: 'sq-3r', n: 'square', p: [[[0, 0], [2, 0], [2, 1], [0, 1]], [[0, 1], [1, 1], [1, 2], [0, 2]], [[1, 1], [2, 1], [2, 2], [1, 2]]], out: [[0, 0], [2, 0], [2, 2], [0, 2]] },
    { id: 'trap-3t', n: 'trap', p: [T([[0, 0], [1, 0], [0, 1]]), T([[1, 0], [1, 1], [0, 1]]), T([[1, 0], [2, 0], [1, 1]])], out: T([[0, 0], [2, 0], [1, 1], [0, 1]]) },
    { id: 'trap-3s', n: 'trap', p: [[[1, 0], [1, 2], [0, 2]], [[1, 0], [3, 0], [3, 2], [1, 2]], [[3, 0], [4, 2], [3, 2]]], out: [[1, 0], [3, 0], [4, 2], [0, 2]] },
    { id: 'para-3', n: 'para', p: [[[1, 0], [1, 2], [0, 2]], [[1, 0], [3, 0], [3, 2], [1, 2]], [[3, 0], [4, 0], [3, 2]]], out: [[1, 0], [4, 0], [3, 2], [0, 2]] },
    { id: 'hex-3', n: 'hex', p: [T([C, V[0], V[1], V[2]]), T([C, V[2], V[3], V[4]]), T([C, V[4], V[5], V[0]])], out: T(V) },
    { id: 'oct-3', n: 'oct', p: [[[Q, 0], [Q + 1, 0], [W, Q], [0, Q]], [[0, Q], [W, Q], [W, Q + 1], [0, Q + 1]], [[0, Q + 1], [W, Q + 1], [Q + 1, W], [Q, W]]],
      out: [[Q, 0], [Q + 1, 0], [W, Q], [W, Q + 1], [Q + 1, W], [Q, W], [0, Q + 1], [0, Q]] },
    { id: 'house-3', n: 'house', p: [[[0, 1.1], [1, 0], [2, 1.1]], [[0, 1.1], [1, 1.1], [1, 3.1], [0, 3.1]], [[1, 1.1], [2, 1.1], [2, 3.1], [1, 3.1]]], out: [[1, 0], [2, 1.1], [2, 3.1], [0, 3.1], [0, 1.1]] },
    { id: 'tree-3', n: 'tree', p: [[[2, 0], [2.9, 1.1], [1.1, 1.1]], [[2, 1.1], [3.4, 2.4], [0.6, 2.4]], [[2, 2.4], [4, 3.9], [0, 3.9]]],
      out: [[2, 0], [2.9, 1.1], [2, 1.1], [3.4, 2.4], [2, 2.4], [4, 3.9], [0, 3.9], [2, 2.4], [0.6, 2.4], [2, 1.1], [1.1, 1.1]] },
    { id: 'boat-3', n: 'boat', p: [[[0, 3], [5, 3], [4, 4.2], [1, 4.2]], [[2.5, 0], [2.5, 3], [0.7, 3]], [[2.5, 0.9], [4.2, 3], [2.5, 3]]],
      out: [[2.5, 0], [2.5, 0.9], [4.2, 3], [5, 3], [4, 4.2], [1, 4.2], [0, 3], [0.7, 3]] },
    /* four parts */
    { id: 'sq-4s', n: 'square', p: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[1, 0], [2, 0], [2, 1], [1, 1]], [[0, 1], [1, 1], [1, 2], [0, 2]], [[1, 1], [2, 1], [2, 2], [1, 2]]], out: [[0, 0], [2, 0], [2, 2], [0, 2]] },
    { id: 'sq-4t', n: 'square', p: [[[0, 0], [2, 0], [1, 1]], [[2, 0], [2, 2], [1, 1]], [[2, 2], [0, 2], [1, 1]], [[0, 2], [0, 0], [1, 1]]], out: [[0, 0], [2, 0], [2, 2], [0, 2]] },
    { id: 'tri-4', n: 'triangle', p: [T([[0, 0], [1, 0], [0, 1]]), T([[1, 0], [2, 0], [1, 1]]), T([[0, 1], [1, 1], [0, 2]]), T([[1, 0], [1, 1], [0, 1]])], out: T([[0, 0], [2, 0], [0, 2]]) },
    { id: 'rhomb-4', n: 'rhomb', p: [[[1.5, 0], [1.5, 2], [0, 2]], [[1.5, 0], [3, 2], [1.5, 2]], [[0, 2], [1.5, 2], [1.5, 4]], [[1.5, 2], [3, 2], [1.5, 4]]], out: [[1.5, 0], [3, 2], [1.5, 4], [0, 2]] },
    { id: 'para-4', n: 'para', p: [T([[0, 0], [1, 0], [0, 1]]), T([[1, 0], [1, 1], [0, 1]]), T([[1, 0], [2, 0], [1, 1]]), T([[2, 0], [2, 1], [1, 1]])], out: T([[0, 0], [2, 0], [2, 1], [0, 1]]) },
    { id: 'hex-4', n: 'hex', p: [T([C, V[0], V[1], V[2]]), T([C, V[2], V[3]]), T([C, V[3], V[4], V[5]]), T([C, V[5], V[0]])], out: T(V) },
    { id: 'hex-4t', n: 'hex', p: [T([V[0], V[1], V[2], V[3]]), T([C, V[3], V[4]]), T([C, V[4], V[5]]), T([C, V[5], V[0]])], out: T(V) },
    { id: 'circle-4', n: 'circle', p: [arc(0, 1, 1, 1), arc(1, 2, 1, 1), arc(2, 3, 1, 1), arc(3, 4, 1, 1)], out: arc(0, 4, 1), ends: 1 },
    { id: 'rocket-4', n: 'rocket', p: [[[1, 1.3], [2, 0], [3, 1.3]], [[1, 1.3], [3, 1.3], [3, 4], [1, 4]], [[1, 2.6], [1, 4], [0, 4]], [[3, 2.6], [4, 4], [3, 4]]],
      out: [[2, 0], [3, 1.3], [3, 2.6], [4, 4], [0, 4], [1, 2.6], [1, 1.3]] }
  ];
  var SPARE = [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 0], [1.6, 0], [1.6, 0.8], [0, 0.8]], [[0, 0], [1.2, 1.2], [0, 1.2]], T([[0, 0], [1, 0], [0, 1]]), arc(0, 4, 1)];

  /* Every way to fill the outline with the parts, only by sliding them. A figure can often be laid in more than one way
     (two equal squares change places, a triangle fits another corner), and each of them has to be taken as right.
     Returns lists of { i: part, x, y: how far it is moved from its place in the figure }. */
  function solve(out, parts, ends) {
    var N = 26, b = box(out), pts = [], i, j;
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
      var x = b.x + (i + 0.437) * b.w / N, y = b.y + (j + 0.561) * b.h / N;
      if (inside(out, x, y)) pts.push([x, y]);
    }
    /* corners the parts can meet at; a curved edge gives only its ends and its middle */
    function knots(p) { return ends && p.length > 9 ? [p[0], p[10], p[p.length - 1]] : p; }
    var spots = [], eps = b.w / 500;
    parts.forEach(function (p) { knots(p).forEach(function (q) { spots.push(q); }); });
    if (out.length < 13) out.forEach(function (q) { spots.push(q); });
    var cand = [];
    parts.forEach(function (p, pi) {
      var seen = {}, c = mid(p), small = p.map(function (q) { return [q[0] + (c[0] - q[0]) * 0.03, q[1] + (c[1] - q[1]) * 0.03]; });
      knots(p).forEach(function (q) {
        spots.forEach(function (s) {
          var dx = s[0] - q[0], dy = s[1] - q[1], key = Math.round(dx / eps / 2) + ':' + Math.round(dy / eps / 2);
          if (seen[key]) return;
          seen[key] = 1;
          if (!small.every(function (v) { return inside(out, v[0] + dx, v[1] + dy); })) return;
          var hit = [];
          pts.forEach(function (v, vi) { if (inside(p, v[0] - dx, v[1] - dy)) hit.push(vi); });
          if (hit.length) cand.push({ i: pi, x: dx, y: dy, hit: hit });
        });
      });
    });
    var whole = area(out), sizes = parts.map(area), found = [], used = [], cover = pts.map(function () { return 0; });
    (function next(list) {
      if (found.length >= 150) return;
      var free = cover.indexOf(0);
      if (free < 0) {
        /* a part sticking out through a dent of the outline would make the sum of the areas too big */
        if (Math.abs(list.reduce(function (s, m) { return s + sizes[m.i]; }, 0) - whole) < whole * 0.01) found.push(list.slice());
        return;
      }
      cand.forEach(function (c) {
        if (used[c.i] || c.hit.indexOf(free) < 0 || c.hit.some(function (h) { return cover[h]; })) return;
        used[c.i] = 1; c.hit.forEach(function (h) { cover[h] = 1; });
        list.push({ i: c.i, x: c.x, y: c.y }); next(list); list.pop();
        used[c.i] = 0; c.hit.forEach(function (h) { cover[h] = 0; });
      });
    })([]);
    return found;
  }

  /* ---------- the tasks ---------- */
  var COLORS = ['#e8524a', '#3d7be0', '#f4c430', '#3fae5a', '#f28c28', '#9b59d0'];
  function isNew(recent, key) { return (recent || []).indexOf(key) < 0; }
  function pickNew(list, sub, o) { var a = list.filter(function (k) { return isNew(o.recent, sub + ':' + k); }); return one(a.length ? a : list, o.r); }
  /* o: st — age stage, level, lang, recent — keys of the last tasks, n — how many answers, r — the random source */
  function make(sub, o) {
    o.r = o.r || Math.random;
    var r = o.r, he = o.lang === 'he', pl = planOf(o.st, o.level), n = o.n || 4, k, t = { kind: 'look', sub: sub, stat: 'look:' + sub, geo: 1, labels: {} };
    if (sub === 'build') return build(t, pl, o, he);
    if (sub === 'geo') {
      /* the circle, the square and the triangle are known from the start, so the other shapes come more often */
      var easy = ['circle', 'square', 'triangle', 'star'];
      k = pickNew(pl.names.filter(function (x) { return easy.indexOf(x) < 0 || r() < 0.35; }), sub, o);
      /* with reading words at hand (school level 3), now and then the name is picked for the shape; a square is a rectangle
         too, so there no name that also fits is offered */
      t.back = o.st >= 4 && o.level >= 3 && r() < 0.35;
      var others = pl.names.filter(function (x) { return x !== k && (KIN[k] || []).indexOf(x) < 0 && !(t.back && (KIN[x] || []).indexOf(k) >= 0); });
      /* the closest look-alikes come first: four-sided beside four-sided, many-sided beside many-sided */
      var near = mix(others.filter(function (x) { return Math.abs(S[x].n - S[k].n) <= (S[k].n > 4 ? 1 : 0); }), r).slice(0, 2);
      var opts = near.concat(mix(others.filter(function (x) { return near.indexOf(x) < 0; }), r)).slice(0, n - 1), color = one(COLORS, r);
      t.key = 'geo:' + k; t.answer = k; t.options = mix([k].concat(opts), r);
      if (t.back) {
        t.options.forEach(function (x) { t.labels[x] = '<span class="gname">' + S[x][he ? 'he' : 'ru'][0] + '</span>'; });
        t.prompt = '<span class="pic is-big is-geo" aria-hidden="true">' + picture(k, color, o.st, r) + '</span>';
        t.q = say('name', he);
      } else {
        t.options.forEach(function (x) { t.labels[x] = picture(x, color, o.st, r); });
        t.q = where(k, he);
      }
      /* what the shape is gets explained after every answer, right or wrong */
      t.ok = thisIs(k, he) + ' ' + S[k].fact[he ? 1 : 0]; t.no = hereIs(k, he);
      return t;
    }
    k = pickNew(pl.count, sub, o);
    var a = S[k].n, w = [];
    [a - 1, a + 1, a + 2, a - 2, a + 3, a + 4].forEach(function (v) { if (w.length < n - 1 && (v >= 3 || (v === 0 && pl.count.indexOf('circle') >= 0))) w.push(v); });
    if (a === 0) w = [3, 4, 5].slice(0, n - 1);
    t.key = sub + ':' + k; t.answer = String(a);
    t.options = [a].concat(w).sort(function (x, y) { return x - y; }).map(String);
    t.options.forEach(function (v) { t.labels[v] = '<span class="gnum">' + v + '</span>'; });
    t.prompt = countPicture(k, sub, one(COLORS, r), o.st, r);
    t.q = countAsk(sub, o.st, he);
    t.ok = t.no = countWords(k, sub, o.st, he);
    return t;
  }
  function figures(parts, names) {
    var plain = ['house', 'fish', 'tree', 'boat', 'rocket'];
    return FIG.filter(function (f) { return parts.indexOf(f.p.length) >= 0 && (names.indexOf(f.n) >= 0 || plain.indexOf(f.n) >= 0); });
  }
  function build(t, pl, o, he) {
    var r = o.r, id = pickNew(figures(pl.parts, pl.names).map(function (f) { return f.id; }), 'build', o);
    var f = FIG.filter(function (x) { return x.id === id; })[0], cs = mix(COLORS, r), parts = f.p.map(function (p, i) { return { p: p, c: cs[i] }; });
    if (pl.spare && r() < 0.6) {
      /* the odd part is about as big as the others and of a shape that is not among them */
      var b = box(f.out), size = Math.sqrt(area(f.out) / f.p.length), sp = one(SPARE, r), k = size / Math.sqrt(area(sp));
      sp = move(sp, 0, 0, k); parts.push({ p: move(sp, b.x - box(sp).x, b.y - box(sp).y), c: cs[f.p.length], spare: 1 });
    }
    t.key = 'build:' + id; t.answer = 'done'; t.options = ['done']; t.labels = { done: '✓' }; t.fill = null; t.hide = 1;
    t.build = { fig: f, parts: mix(parts, r), hint: pl.hint, he: he };
    t.prompt = '<div class="gbox" id="gbox"></div>';
    t.q = say('build', he); t.ok = made(f.n, he); t.no = say('slow', he);
    return t;
  }

  /* ---------- on the screen ---------- */
  /* counting: a tap on a corner or a side marks it with the next number, a second tap takes the marks off from there */
  function setupCount(open) {
    var svg = document.getElementById('gfig'), order = [];
    if (!svg) return;
    svg.addEventListener('click', function (e) {
      var g = e.target.closest('.gmark');
      if (!g || !open()) return;
      var at = order.indexOf(g);
      if (at >= 0) order.splice(at).forEach(function (x) { x.classList.remove('is-on'); x.querySelector('text').textContent = ''; });
      else { order.push(g); g.classList.add('is-on'); g.querySelector('text').textContent = order.length; }
    });
  }
  /* after the answer the named shape shows what makes it that shape, and in the counting tasks
     all corners or sides are numbered in turn, so the child sees the count */
  function reveal() {
    var named = document.querySelector('.pic.is-geo .gshape') || document.querySelector('.answer.is-right .gshape, .answer.is-answer .gshape');
    if (named) named.classList.add('is-told');
    var svg = document.getElementById('gfig');
    if (!svg) return;
    svg.classList.add('is-shown');
    Array.prototype.forEach.call(svg.querySelectorAll('.gmark'), function (g, i) {
      g.classList.add('is-on'); g.style.setProperty('--i', i); g.querySelector('text').textContent = i + 1;
    });
  }

  /* building. o: open() — may the child move parts now, done(miss) — all is in place, miss(text) — a wrong place, drop() — a part is in */
  function setupBuild(task, o) {
    var el = document.getElementById('gbox');
    if (!el) return;
    var B = task.build, f = B.fig, tall = el.clientWidth < 560, he = B.he;
    /* frames in the units of the drawing; in Hebrew the order goes from right to left */
    var L = tall ? { w: 350, h: 440, s: [0, 0, 140, 200], b: [150, 0, 200, 200], t: [0, 210, 350, 230] }
      : { w: 690, h: 210, s: [0, 0, 140, 210], b: [150, 0, 210, 210], t: [370, 0, 320, 210] };
    if (he) ['s', 'b', 't'].forEach(function (k) { L[k][0] = L.w - L[k][0] - L[k][2]; });
    var fb = box(f.out), scale = Math.min(150 / fb.w, 150 / fb.h), lay = null;
    /* the parts lie in rows, in the same size as in the frame; if they do not fit, everything gets a little smaller */
    function shelves(k) {
      var x = 0, y = 0, row = 0, rows = [[]], pos = [], gap = 12;
      /* the tall ones first: the rows come out even and need less room */
      B.parts.map(function (q, i) { return i; }).sort(function (a, c) { return Math.round((box(B.parts[c].p).h - box(B.parts[a].p).h) * 100); }).forEach(function (i) {
        var b = box(B.parts[i].p), w = b.w * k, h = b.h * k;
        if (x && x + w > L.t[2] - 16) { y += row + gap; x = 0; row = 0; rows.push([]); }
        pos[i] = { x: x, y: y, w: w, h: h }; rows[rows.length - 1].push(i);
        x += w + gap; row = Math.max(row, h);
      });
      var all = y + row;
      if (all > L.t[3] - 14) return null;
      rows.forEach(function (ids) {
        var end = pos[ids[ids.length - 1]], free = (L.t[2] - end.x - end.w) / 2, tallest = Math.max.apply(null, ids.map(function (i) { return pos[i].h; }));
        ids.forEach(function (i) { pos[i].x += free; pos[i].y += (L.t[3] - all) / 2 + (tallest - pos[i].h) / 2; });
      });
      return pos;
    }
    while (!(lay = shelves(scale)) && scale > 1) scale *= 0.97;
    var ox = L.b[0] + L.b[2] / 2 - (fb.x + fb.w / 2) * scale, oy = L.b[1] + L.b[3] / 2 - (fb.y + fb.h / 2) * scale;
    var ss = Math.min(116 / fb.w, 116 / fb.h), sx = L.s[0] + L.s[2] / 2 - (fb.x + fb.w / 2) * ss, sy = L.s[1] + L.s[3] / 2 - (fb.y + fb.h / 2) * ss;
    function frame(r, c) { return '<rect class="gframe ' + c + '" x="' + (r[0] + 2) + '" y="' + (r[1] + 2) + '" width="' + (r[2] - 4) + '" height="' + (r[3] - 4) + '" rx="14"/>'; }
    var own = B.parts.filter(function (q) { return !q.spare; });
    var sample = B.hint === 2 ? own.map(function (q) { return '<path d="' + d(move(q.p, sx, sy, ss)) + '" fill="' + q.c + '"/>'; }).join('')
      : '<path d="' + d(move(f.out, sx, sy, ss)) + '" fill="#f7e3b0"/>';
    var places = B.hint ? own.map(function (q) { return '<path class="gslot" d="' + d(move(q.p, ox, oy, scale)) + '"/>'; }).join('') : '';
    el.innerHTML = '<svg viewBox="0 0 ' + L.w + ' ' + L.h + '" dir="ltr" class="' + (tall ? 'is-tall' : '') + '">' + frame(L.s, 'is-sample') + frame(L.b, 'is-board') +
      '<g class="gsample">' + sample + '</g><path class="gout" d="' + d(move(f.out, ox, oy, scale)) + '"/>' + places + '<path class="ghelp" d=""/>' +
      B.parts.map(function (q, i) {
        var b = box(q.p), zero = move(q.p, -b.x * scale, -b.y * scale, scale);
        return '<g class="gpiece" data-i="' + i + '"><path d="' + d(zero) + '" fill="' + q.c + '"/></g>';
      }).join('') + '</svg>';
    var svg = el.firstChild, els = svg.querySelectorAll('.gpiece'), help = svg.querySelector('.ghelp');
    /* a small part gets a wider edge to hold it by */
    var items = B.parts.map(function (q, i) {
      var b = box(q.p);
      return { i: i, el: els[i], b: b, home: { x: L.t[0] + lay[i].x, y: L.t[1] + lay[i].y }, spare: q.spare, put: null };
    });
    function set(it, x, y) { it.at = { x: x, y: y }; it.el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')'); }
    items.forEach(function (it) { set(it, it.home.x, it.home.y); });
    var ways = solve(f.out, B.parts.map(function (q) { return q.p; }), f.ends);
    /* where the places are drawn, a part goes only into a drawn place of its own shape */
    if (B.hint) {
      var name = function (p) { return p.map(function (q) { return Math.round(q[0] * 50) + ',' + Math.round(q[1] * 50); }).sort().join(' '); };
      var drawn = own.map(function (q) { return name(q.p); });
      ways = ways.filter(function (way) { return way.every(function (m) { return drawn.indexOf(name(move(B.parts[m.i].p, m.x, m.y))) >= 0; }); });
    }
    var miss = 0, drag = null, over = false;
    /* places still open for a part, given what already lies in the frame, as positions on the drawing */
    function openFor(it) {
      var got = {}, res = [];
      ways.forEach(function (way) {
        var fits = items.every(function (z) { return !z.put || way.some(function (m) { return m.i === z.i && Math.abs(m.x - z.put.x) < 1e-3 && Math.abs(m.y - z.put.y) < 1e-3; }); });
        if (!fits) return;
        way.forEach(function (m) {
          var key = m.x.toFixed(3) + ':' + m.y.toFixed(3);
          if (m.i !== it.i || got[key]) return;
          got[key] = 1;
          res.push({ m: m, x: ox + (it.b.x + m.x) * scale, y: oy + (it.b.y + m.y) * scale });
        });
      });
      return res;
    }
    function place(p) { var q = svg.createSVGPoint(); q.x = p.clientX; q.y = p.clientY; return q.matrixTransform(svg.getScreenCTM().inverse()); }
    function onBoard(q) { return q.x >= L.b[0] && q.x <= L.b[0] + L.b[2] && q.y >= L.b[1] && q.y <= L.b[1] + L.b[3]; }
    function back(it) { it.el.classList.add('is-back'); set(it, it.home.x, it.home.y); setTimeout(function () { it.el.classList.remove('is-back'); }, 260); }
    /* x, y — where the part's top left corner was let go; reach — how far from its place it may be */
    function put(it, x, y, reach) {
      var best = null, far = 1e9;
      openFor(it).forEach(function (c) { var l = Math.sqrt((c.x - x) * (c.x - x) + (c.y - y) * (c.y - y)); if (l < far) { far = l; best = c; } });
      if (best && (far <= reach || miss >= 4)) {
        it.put = best.m; it.el.classList.add('is-in'); set(it, best.x, best.y);
        svg.insertBefore(it.el, help); help.setAttribute('d', '');
        o.drop();
        if (ways.some(function (w) { return w.every(function (m) { return items[m.i].put; }); })) {
          over = true; svg.classList.add('is-done');
          setTimeout(function () { o.done(miss); }, 450);
        }
        return;
      }
      miss++; back(it);
      o.miss(miss, say(it.spare && !best ? 'spare' : 'nope', he), !!(it.spare && !best));
      if (it.spare && !best) it.el.classList.add('is-off');
      /* from the second slip on the right place lights up */
      if (best && miss >= 2) {
        var p = move(B.parts[it.i].p, best.x - it.b.x * scale, best.y - it.b.y * scale, scale);
        help.setAttribute('d', d(p)); help.classList.remove('is-lit'); void help.getBoundingClientRect(); help.classList.add('is-lit');
      }
    }
    svg.addEventListener('pointerdown', function (e) {
      if (over || drag || !o.open()) return;
      var g = e.target.closest('.gpiece'), q = place(e);
      /* a finger that lands beside a slanted edge still takes the part */
      var it = g ? items[+g.getAttribute('data-i')] : items.filter(function (z) {
        return !z.put && q.x > z.at.x - 6 && q.x < z.at.x + z.b.w * scale + 6 && q.y > z.at.y - 6 && q.y < z.at.y + z.b.h * scale + 6;
      })[0];
      if (!it || it.put) return;
      e.preventDefault();
      drag = { it: it, id: e.pointerId, x: q.x, y: q.y, px: e.clientX, py: e.clientY, moved: false };
      try { svg.setPointerCapture(e.pointerId); } catch (er) {}
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.px) + Math.abs(e.clientY - drag.py) < 9) return;
      if (!drag.moved) { drag.moved = true; drag.it.el.classList.add('is-drag'); svg.appendChild(drag.it.el); }
      var q = place(e);
      set(drag.it, drag.it.home.x + q.x - drag.x, drag.it.home.y + q.y - drag.y);
    });
    /* a tap does not put the part in: the child has to carry it. The part only stirs, to show that it can be moved */
    function stir(it) {
      it.el.classList.remove('is-stir'); void it.el.getBoundingClientRect(); it.el.classList.add('is-stir');
      setTimeout(function () { it.el.classList.remove('is-stir'); }, 600);
    }
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var g = drag, it = g.it; drag = null; it.el.classList.remove('is-drag');
      if (!g.moved) { stir(it); return; }
      if (!o.open()) { back(it); return; }
      var c = { x: it.at.x + it.b.w * scale / 2, y: it.at.y + it.b.h * scale / 2 };
      /* small hands let go near the place, not exactly on it: up to about half of the part's size is close enough */
      if (onBoard(c)) put(it, it.at.x, it.at.y, Math.max(36, Math.sqrt(it.b.w * it.b.h) * scale * 0.5)); else back(it);
    }
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', function (e) { if (drag && e.pointerId === drag.id) { drag.it.el.classList.remove('is-drag'); back(drag.it); drag = null; } });
    /* A finger on a part moves the part, anywhere else it still scrolls the page. CSS touch-action does not work on
       the inside of an svg: the browser took the finger for scrolling and the part jumped back. */
    svg.addEventListener('touchstart', function (e) { if (drag && e.cancelable) e.preventDefault(); }, { passive: false });
  }

  /* everything the narrator can say in these tasks, for the recording list */
  function lines(lang) {
    var he = lang === 'he', out = {}, st, l;
    function add(x) { if (x) out[x] = 1; }
    ALL.forEach(function (k) { add(where(k, he)); add(thisIs(k, he)); hereIs(k, he).match(/[^.]+\./g).forEach(function (x) { add(x.trim()); }); });
    Object.keys(SAY).forEach(function (k) { add(say(k, he)); });
    ['corners', 'sides'].forEach(function (sub) {
      for (st = 1; st <= 5; st++) for (l = 1; l <= 5; l++) { add(countAsk(sub, st, he)); planOf(st, l).count.forEach(function (k) { add(countWords(k, sub, st, he)); }); }
    });
    FIG.forEach(function (f) { add(made(f.n, he)); });
    return Object.keys(out);
  }

  return { SUBS: SUBS, make: make, setupCount: setupCount, setupBuild: setupBuild, reveal: reveal, lines: lines, solve: solve, FIG: FIG, PLAN: PLAN, KIN: KIN, SHAPES: S, area: area };
})();
if (typeof module !== 'undefined') module.exports = Geo;
