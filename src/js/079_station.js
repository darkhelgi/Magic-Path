/* "The station" (mini-game for the older ones): the station clock is broken, and the train comes only when its hands show the
   right time. The child turns the hands with a finger; the short one follows the long one as in a real clock, and when the
   short one is dragged by itself it goes from hour to hour. Nothing is lost by a mistake: the narrator says which hand to mend,
   then where it belongs, then pale hands show the place.
   When the time is 7:40, passengers get off and dance (Oleg's surprise): it comes by chance, but never in the first three games.
   Station.make(stage, level, played, r) gives a task (played: how many games the child has had here), Station.open(o) shows it, Station.music(ac, out) plays the dance. */
var Station = (function () {
  'use strict';

  /* ---------- tasks ---------- */
  function int(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function pick(a, r) { return a[Math.floor(r() * a.length)]; }
  function mod(n, m) { return ((n % m) + m) % m; }
  function hour(t) { return Math.floor(mod(t, 720) / 60) || 12; }
  function digits(t) { var m = mod(t, 60); return hour(t) + ':' + (m < 10 ? '0' : '') + m; }
  var EGG = 7 * 60 + 40, EGG_P = 0.1, EGG_RARE = 0.05, EGG_AFTER = 3, recent = [];
  /* stage: 4 — 6–7 years, 5 — 8+; below them whole hours only.
     -> { t: the right time in minutes from 12, snap: the step of the long hand, from, late: "the train of `from` is `late` minutes late", start } */
  function puzzle(stage, level, played, r) {
    var five = stage >= 5 && level >= 2, q = { snap: five ? 5 : 15, from: null, late: 0 }, m, base;
    if (stage < 4 || (stage === 4 && level <= 1)) m = 0;
    else if (stage === 4) m = level >= 4 ? pick([0, 15, 30, 30, 45], r) : pick([0, 30, 30], r);
    else m = five ? int(r, 0, 11) * 5 : pick([15, 30, 45], r);
    q.t = int(r, 0, 11) * 60 + m;
    if (level >= 3 && stage >= 4 && r() < 0.5) {
      q.late = stage === 4 ? pick([30, 60], r) : level >= 4 ? pick([10, 15, 20, 30, 40], r) : pick([15, 30, 60], r);
      base = stage === 4 ? pick([0, 30], r) : level >= 4 ? int(r, 0, 11) * 5 : pick([0, 15, 30], r);
      q.from = int(r, 0, 11) * 60 + base;
      /* going over the hour is for the last levels */
      if (level < 4 && q.late < 60 && base + q.late > 60) q.from -= base;
      q.t = mod(q.from + q.late, 720);
    }
    if (stage >= 4 && played >= EGG_AFTER && r() < (five ? EGG_P : EGG_RARE)) { q.snap = 5; q.t = EGG; q.from = null; q.late = 0; }
    return q;
  }
  /* the broken clock stops where both hands are wrong */
  function begin(q, r) {
    for (var i = 0, s; i < 40; i++) {
      s = int(r, 0, 720 / q.snap - 1) * q.snap;
      if (s % 60 !== q.t % 60 && hour(s) !== hour(q.t)) break;
    }
    q.start = s;
    return q;
  }
  function make(stage, level, played, r) {
    r = r || Math.random;
    for (var i = 0, q; i < 30; i++) { q = puzzle(stage, level, played, r); if (recent.indexOf(q.t) < 0 && (q.t !== EGG || played >= EGG_AFTER)) break; }
    recent = recent.concat(q.t).slice(-4);
    return begin(q, r);
  }
  /* a task with the given time, "h:mm" */
  function at(v, snap) { var p = v.split(':'); return begin({ t: mod(+p[0] * 60 + +p[1], 720), snap: snap || 5, from: null, late: 0 }, Math.random); }

  /* ---------- words ----------
     n: { hour: 'три часа' by number, ord: 'третьего' by number } come from the game, which already has them */
  var RU_MIN = { 5: 'пять', 10: 'десять', 20: 'двадцать', 25: 'двадцать пять', 35: 'тридцать пять', 40: 'сорок', 50: 'пятьдесят', 55: 'пятьдесят пять' };
  var HE_MIN = { 5: 'וַחֲמִשָּׁה', 10: 'וַעֲשָׂרָה', 15: 'וָרֶבַע', 20: 'וְעֶשְׂרִים', 25: 'עֶשְׂרִים וְחָמֵשׁ', 30: 'וָחֵצִי', 35: 'שְׁלוֹשִׁים וְחָמֵשׁ', 40: 'אַרְבָּעִים', 45: 'אַרְבָּעִים וְחָמֵשׁ', 50: 'חֲמִשִּׁים', 55: 'חֲמִשִּׁים וְחָמֵשׁ' };
  function words(t, lang, n) {
    var h = hour(t), next = hour(t + 60), m = mod(t, 60);
    if (lang === 'he') return n.hour[h] + (m ? ' ' + HE_MIN[m] : '');
    if (!m) return 'ровно ' + n.hour[h];
    if (m === 15) return 'четверть ' + n.ord[next];
    if (m === 30) return 'половина ' + n.ord[next];
    if (m === 45) return 'без четверти ' + n.hour[next].replace(/ .*/, '');
    return n.hour[h] + ' ' + RU_MIN[m] + ' минут';
  }
  var RU_LATE = { 10: 'на десять минут', 15: 'на четверть часа', 20: 'на двадцать минут', 30: 'на полчаса', 40: 'на сорок минут', 60: 'на час' };
  var HE_LATE = { 10: 'בְּעֶשֶׂר דַּקּוֹת', 15: 'בְּרֶבַע שָׁעָה', 20: 'בְּעֶשְׂרִים דַּקּוֹת', 30: 'בַּחֲצִי שָׁעָה', 40: 'בְּאַרְבָּעִים דַּקּוֹת', 60: 'בְּשָׁעָה' };
  function texts(q, lang, n) {
    var he = lang === 'he', h = hour(q.t), next = hour(q.t + 60), m = mod(q.t, 60), now = words(q.t, lang, n), was = q.late ? words(q.from, lang, n) : '';
    var short = he ? 'הַמָּחוֹג הַקָּצָר ' + (m ? 'בֵּין ' + h + ' לְ־' + next : 'עַל ' + h) : 'Короткая стрелка ' + (m ? 'между ' + h + ' и ' + next : 'на ' + h);
    var long = he ? 'הַמָּחוֹג הָאָרֹךְ עַל ' + (m / 5 || 12) + (m ? ', אֵלֶּה ' + m + ' דַּקּוֹת' : '') : 'Длинная стрелка на ' + (m / 5 || 12) + (m ? ', это ' + m + ' минут' : '');
    return he ? {
      title: q.late ? 'הַשָּׁעוֹן הִתְקַלְקֵל, וְהָרַכֶּבֶת מְאַחֶרֶת. בְּאֵיזוֹ שָׁעָה הִיא תַּגִּיעַ?' : 'אוֹי, הַשָּׁעוֹן הִתְקַלְקֵל! כַּוְּנוּ אֶת הַמְּחוֹגִים לַשָּׁעָה ' + digits(q.t) + ', וְהָרַכֶּבֶת תַּגִּיעַ.',
      ask: q.late ? ['הַשָּׁעוֹן הִתְקַלְקֵל!', 'הָרַכֶּבֶת שֶׁל הַשָּׁעָה ' + was + ' מְאַחֶרֶת ' + HE_LATE[q.late] + '.', 'סוֹבְבוּ אֶת הַמְּחוֹגִים לַשָּׁעָה שֶׁבָּהּ הִיא תַּגִּיעַ.']
        : ['אוֹי, הַשָּׁעוֹן הִתְקַלְקֵל! סוֹבְבוּ אֶת הַמְּחוֹגִים, וְהָרַכֶּבֶת תַּגִּיעַ.', 'הַשָּׁעָה צְרִיכָה לִהְיוֹת ' + now + '.'],
      train: 'רַכֶּבֶת', late: 'אִחוּר', min: 'דַּקּוֹת', ready: 'מוּכָן!',
      fixShort: 'הַמָּחוֹג הָאָרֹךְ בִּמְקוֹמוֹ. תַּקְּנוּ אֶת הַקָּצָר.', fixLong: 'תַּקְּנוּ אֶת הַמָּחוֹג הָאָרֹךְ, הָאָדֹם.', fixBoth: 'עוֹד לֹא. הַתְחִילוּ מֵהַמָּחוֹג הָאָרֹךְ.',
      short: short + '.', long: long + '.', arrives: q.late ? 'הָרַכֶּבֶת תַּגִּיעַ בְּשָׁעָה ' + now + '.' : '',
      done: ['הַשָּׁעוֹן עוֹבֵד! הַשָּׁעָה ' + now + '.', 'הִנֵּה הָרַכֶּבֶת!'], dial: 'שָׁעוֹן'
    } : {
      title: q.late ? 'Часы сломались, а поезд опаздывает. Во сколько он придёт?' : 'Ой, у нас сломались часы! Поставь стрелки на ' + digits(q.t) + ', и поезд приедет.',
      ask: q.late ? ['Ой, у нас сломались часы!', 'Поезд должен был прийти, когда на часах ' + was + ', но он опаздывает ' + RU_LATE[q.late] + '.', 'Поверни стрелки на то время, когда он придёт.']
        : ['Ой, у нас сломались часы! Поверни стрелки, и к нам приедет поезд.', 'Нужное время: ' + now + '.'],
      train: 'Поезд', late: 'Опаздывает', min: 'мин', ready: 'Готово!',
      fixShort: 'Длинная стрелка на месте. Поправь короткую.', fixLong: 'Поправь длинную, красную стрелку.', fixBoth: 'Пока не то время. Начни с длинной стрелки.',
      short: short + '.', long: long + '.', arrives: q.late ? 'Когда придёт поезд, на часах будет ' + now + '.' : '',
      done: ['Часы идут! На них ' + now + '.', 'А вот и поезд!'], dial: 'Часы'
    };
  }

  /* ---------- the dance: our own tune in the manner of a freylekhs; "note length" in sixteenths, 2/4 ----------
     The tune "7:40" itself is an old folk one; its notes can take the place of TUNE as they are. */
  var TUNE = {
    notes: 'E4 2 G#4 2 B4 2 G#4 2|A4 2 G#4 1 F4 1 E4 4|E4 2 G#4 2 B4 2 C5 2|B4 6 - 2|D5 2 C5 2 B4 2 A4 2|C5 2 B4 2 A4 2 G#4 2|A4 1 G#4 1 F4 2 G#4 1 F4 1 E4 2|E4 4 - 4|' +
      'A4 2 C5 2 E5 2 C5 2|E5 4 E5 4|F5 2 E5 2 D5 2 C5 2|D5 6 - 2|D5 2 F5 2 D5 2 B4 2|C5 2 E5 2 C5 2 A4 2|B4 2 A4 1 G#4 1 F4 2 G#4 2|E4 4 - 4',
    chords: 'E E E E Dm Am Dm E Am Am Dm Dm Dm Am E E', bpm: [104, 126, 148], rounds: 3
  };
  var CHORD = { E: [40, 56, 59, 64], Am: [45, 57, 60, 64], Dm: [38, 57, 62, 65] }, STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(s) { return 12 * (+s.slice(-1) + 1) + STEP[s[0]] + (s[1] === '#' ? 1 : 0); }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  /* the length of the dance in beats and the moment (s) of a beat; every round is faster */
  function beats() { return TUNE.notes.split('|').length * 2; }
  function timeOf(b) { for (var i = 0, t = 0, n = beats(); i < TUNE.rounds; i++) { if (b <= n || i === TUNE.rounds - 1) return t + b * 60 / TUNE.bpm[i]; t += n * 60 / TUNE.bpm[i]; b -= n; } return t; }
  function beatOf(s) { for (var i = 0, b = 0, n = beats(), d; i < TUNE.rounds; i++) { d = n * 60 / TUNE.bpm[i]; if (s <= d) return b + s * TUNE.bpm[i] / 60; s -= d; b += n; } return b; }
  /* -> { beat(): where the dance is now, stop() } */
  function music(ac, out) {
    var g = ac.createGain(), t0 = ac.currentTime + 0.1, n = beats(), all = [];
    g.gain.value = 0.9; g.connect(out || ac.destination);
    function note(f, t, d, type, v) {
      var o = ac.createOscillator(), a = ac.createGain();
      o.type = type; o.frequency.value = f;
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.015); a.gain.setValueAtTime(v, t + d * 0.6); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(a); a.connect(g); o.start(t); o.stop(t + d + 0.02); all.push(o);
    }
    for (var k = 0; k < TUNE.rounds; k++) {
      var s = 60 / TUNE.bpm[k], b = k * n;
      TUNE.notes.split('|').forEach(function (bar, i) {
        var p = bar.split(' '), x = b + i * 2;
        for (var j = 0; j < p.length; j += 2) { if (p[j] !== '-') { note(hz(midi(p[j]) + 12), t0 + timeOf(x), p[j + 1] / 4 * s * 0.92, 'square', 0.05); note(hz(midi(p[j])), t0 + timeOf(x), p[j + 1] / 4 * s * 0.92, 'triangle', 0.12); } x += p[j + 1] / 4; }
        var c = CHORD[TUNE.chords.split(' ')[i]];
        [0, 1].forEach(function (q) {
          var y = b + i * 2 + q;
          note(hz(c[0] + (q ? 7 : 0)), t0 + timeOf(y), 0.42 * s, 'triangle', 0.22);
          c.slice(1).forEach(function (m) { note(hz(m), t0 + timeOf(y + 0.5), 0.26 * s, 'sawtooth', 0.02); });
        });
      });
    }
    return { beat: function () { return beatOf(Math.max(0, ac.currentTime - t0)); }, stop: function () { g.gain.value = 0; all.forEach(function (o) { try { o.stop(); } catch (e) {} }); } };
  }

  /* ---------- drawing ---------- */
  var WIDE = { w: 1000, h: 560, cx: 272, cy: 212, R: 192, board: [540, 14, 430], btn: [755, 262], rail: 492, dance: [500, 545] };
  var TALL = { w: 640, h: 1000, cx: 320, cy: 432, R: 226, board: [105, 10, 430], btn: [320, 716], rail: 912, dance: [320, 980] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function f(n) { return n.toFixed(1); }
  /* big numbers for the hours, and round them a ring of small ones for the minutes, ten by ten (Oleg, 27.12) */
  function dialSvg(R) {
    var s = '', i, a, r;
    for (i = 0; i < 60; i++) {
      a = i * Math.PI / 30; r = i % 5 ? 0.905 : 0.88;
      s += '<line x1="' + f(R * r * Math.sin(a)) + '" y1="' + f(-R * r * Math.cos(a)) + '" x2="' + f(R * 0.93 * Math.sin(a)) + '" y2="' + f(-R * 0.93 * Math.cos(a)) + '" stroke="#5a4636" stroke-width="' + (i % 5 ? 2 : 5) + '"/>';
    }
    for (i = 1; i <= 12; i++) { a = i * Math.PI / 6; s += '<text x="' + f(R * 0.575 * Math.sin(a)) + '" y="' + f(-R * 0.575 * Math.cos(a)) + '" font-size="' + f(R * 0.185) + '">' + i + '</text>'; }
    for (i = 0; i < 6; i++) { a = i * Math.PI / 3; s += '<text class="st-min" x="' + f(R * 0.795 * Math.sin(a)) + '" y="' + f(-R * 0.795 * Math.cos(a)) + '" font-size="' + f(R * 0.105) + '">' + (i ? i * 10 : '00') + '</text>'; }
    return '<circle r="' + (R + 6) + '" fill="#6e4422"/><circle r="' + R + '" fill="#b07a45"/><circle r="' + f(R * 0.94) + '" fill="#fffaf0"/><g class="st-num">' + s + '</g>';
  }
  function handSvg(R, long) {
    var l = R * (long ? 0.64 : 0.4), w = R * (long ? 0.032 : 0.05);
    var tail = long ? R * 0.14 : 0;
    return '<path d="M' + f(-w * 1.2) + ' ' + f(tail) + 'L' + f(-w) + ' ' + f(-l) + 'Q0 ' + f(-l - w * 2.4) + ' ' + f(w) + ' ' + f(-l) + 'L' + f(w * 1.2) + ' ' + f(tail) + 'Z"/>' +
      '<circle class="st-grip" cy="' + f(-R * (long ? 0.425 : 0.31)) + '" r="' + f(R * 0.062) + '"/>';
  }
  /* a pressed-out spring on the top of the broken clock */
  function springSvg(R) {
    var d = 'M0 0', i;
    for (i = 0; i < 5; i++) d += 'q' + (i % 2 ? -18 : 18) + ' -5 ' + (i % 2 ? -3 : 9) + ' -11';
    return '<g class="st-spring" transform="translate(' + f(R * 0.62) + ' ' + f(-R * 0.76) + ') rotate(38)"><path d="' + d + '" fill="none" stroke="#7b8790" stroke-width="5" stroke-linecap="round"/></g>';
  }
  function wheel(x, r) { return '<g transform="translate(' + x + ' ' + -r + ')"><g class="st-wheel"><circle r="' + r + '" fill="#3b2f2a"/><circle r="' + f(r * 0.68) + '" fill="#e9b949"/><path d="M' + f(-r * 0.68) + ' 0H' + f(r * 0.68) + 'M0 ' + f(-r * 0.68) + 'V' + f(r * 0.68) + '" stroke="#3b2f2a" stroke-width="4"/></g></g>'; }
  /* the train looks to the left; its engine starts at x = 0; two cars with riders */
  function trainSvg(riders) {
    var s = '<g class="st-steam">' + [0, 1, 2].map(function (i) { return '<circle cx="58" cy="-150" r="15" fill="#fff" style="animation-delay:' + i * -0.5 + 's"/>'; }).join('') + '</g>' +
      '<path d="M-14 -14L14 -46V-14Z" fill="#8a3a2b"/><rect x="10" y="-92" width="132" height="62" rx="26" fill="#2f8f6b"/><rect x="38" y="-92" width="9" height="62" fill="#ffd34d"/><rect x="92" y="-92" width="9" height="62" fill="#ffd34d"/>' +
      '<path d="M46 -92V-124H40L36 -138H80L76 -124H70V-92Z" fill="#3b2f2a"/><path d="M98 -92a13 13 0 0 1 26 0Z" fill="#ffd34d"/><circle cx="14" cy="-66" r="10" fill="#fff3b0" stroke="#b98a2b" stroke-width="3"/>' +
      '<rect x="134" y="-136" width="72" height="106" rx="8" fill="#d9483b"/><rect x="126" y="-146" width="88" height="14" rx="7" fill="#8a2f25"/><rect x="148" y="-122" width="44" height="40" rx="6" fill="#cfeaf0"/>' +
      '<rect x="4" y="-34" width="206" height="12" rx="4" fill="#3b2f2a"/>' + wheel(38, 17) + wheel(84, 17) + wheel(170, 24);
    ['#f0a63a', '#5b8fd6'].forEach(function (c, i) {
      var x = 232 + i * 236;
      s += '<rect x="' + (x - 24) + '" y="-32" width="26" height="8" fill="#3b2f2a"/><rect x="' + x + '" y="-126" width="212" height="98" rx="12" fill="' + c + '"/><rect x="' + (x - 6) + '" y="-138" width="224" height="16" rx="8" fill="#7a4a1e"/>';
      [0, 1].forEach(function (j) {
        var w = x + 18 + j * 68, r = riders && riders[i * 2 + j];
        s += '<rect x="' + w + '" y="-112" width="56" height="52" rx="8" fill="#e9f7fb"/>' + (r ? '<image href="' + r + '" x="' + (w + 5) + '" y="-108" width="46" height="46"/>' : '');
      });
      s += '<rect x="' + (x + 154) + '" y="-112" width="44" height="80" rx="6" fill="#fff" opacity=".5"/><circle cx="' + (x + 162) + '" cy="-70" r="4" fill="#7a4a1e"/><rect x="' + (x + 4) + '" y="-34" width="204" height="10" rx="4" fill="#3b2f2a"/>' + wheel(x + 44, 18) + wheel(x + 168, 18);
    });
    return s;
  }
  /* passengers; each stands on (0, 0) and is about 150 high; arms and legs turn around their joints */
  var PEOPLE = [
    { skin: '#f2c9a0', hair: '#5a3a22', top: '#fff', vest: '#2d4a73', legs: '#2b2b35', hat: 1, play: 'fiddle' },
    { skin: '#e8b48a', hair: '#7a3d1a', top: '#d9483b', skirt: '#d9483b', scarf: '#ffd34d' },
    { skin: '#c98d5f', hair: '#2a1c14', top: '#fff', vest: '#7a4a1e', legs: '#3d4a36', hat: 1 },
    { skin: '#f4d3b3', hair: '#c9852f', top: '#2f8f6b', skirt: '#2f8f6b', braids: 1, k: 0.82 },
    { skin: '#f2c9a0', hair: '#bdbdbd', top: '#fff', vest: '#6b2f4f', legs: '#2b2b35', hat: 1, beard: 1 }
  ];
  function personSvg(p) {
    function arm(s) { return '<g class="st-arm" data-s="' + s + '" transform="translate(' + s * 19 + ' -92)"><path d="M0 0V34" stroke="' + p.top + '" stroke-width="12" stroke-linecap="round"/><circle cy="40" r="7" fill="' + p.skin + '"/></g>'; }
    function leg(s) { return '<g class="st-leg" data-s="' + s + '" transform="translate(' + s * 9 + ' -44)"><path d="M0 0V34" stroke="' + (p.legs || '#f4e3cf') + '" stroke-width="12" stroke-linecap="round"/><path d="M-6 42Q-6 33 2 33Q12 35 12 42Z" fill="#3b2418"/></g>'; }
    return '<g class="st-man"><g class="st-k" transform="scale(' + (p.k || 1) + ')">' + leg(-1) + leg(1) + (p.braids ? '<path d="M-13 -122Q-24 -104 -20 -88M13 -122Q24 -104 20 -88" stroke="' + p.hair + '" stroke-width="8" fill="none" stroke-linecap="round"/>' : '') +
      (p.skirt ? '<path d="M-15 -98H15L32 -30Q0 -20 -32 -30Z" fill="' + p.skirt + '"/><path d="M-30 -38Q0 -28 30 -38" stroke="#ffd34d" stroke-width="4" fill="none"/>' : '<rect x="-18" y="-100" width="36" height="60" rx="12" fill="' + p.top + '"/><path d="M-18 -90Q-18 -100 -8 -100L-3 -44H-18ZM18 -90Q18 -100 8 -100L3 -44H18Z" fill="' + p.vest + '"/>') +
      arm(-1) + arm(1) + '<circle cy="-120" r="19" fill="' + p.skin + '"/>' +
      (p.scarf ? '<path d="M-20 -116Q-22 -142 0 -142Q22 -142 20 -116Q12 -132 0 -132Q-12 -132 -20 -116Z" fill="' + p.scarf + '"/>' : '<path d="M-19 -120Q-19 -141 0 -141Q19 -141 19 -120Q10 -130 0 -130Q-10 -130 -19 -120Z" fill="' + p.hair + '"/>') +
      (p.beard ? '<path d="M-15 -114Q0 -106 15 -114Q12 -94 0 -92Q-12 -94 -15 -114Z" fill="' + p.hair + '"/>' : '') +
      '<circle cx="-7" cy="-121" r="2.4" fill="#2e2a26"/><circle cx="7" cy="-121" r="2.4" fill="#2e2a26"/><path d="M-6 -112Q0 -106 6 -112" stroke="#a2412f" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      (p.hat ? '<path d="M-22 -133Q-18 -150 0 -150Q18 -150 22 -133Z" fill="#2b2b35"/><rect x="-22" y="-136" width="44" height="6" rx="3" fill="#15151c"/>' : '') +
      (p.play ? '<g transform="translate(16 -100) rotate(-28)"><ellipse cx="12" rx="15" ry="9" fill="#a4561f"/><rect x="25" y="-2" width="24" height="4" fill="#3b2418"/></g><path class="st-bow" d="M4 -128L52 -92" stroke="#e8d9b5" stroke-width="3"/>' : '') + '</g></g>';
  }

  /* ---------- the window ----------
     o: { puzzle, lang, names {hour, ord}, riders [pictures], backdrop(w, h) -> canvas, closeLabel, listenLabel, listenIcon, nextLabel, reduce,
          voice(text or list), sound(name: tick, drop, whistle, fanfare), dance() -> { beat(), stop() } or null, reward(res) -> { html, say, paint(card) } }
     -> a promise of { done, miss (how many times the time was wrong), closed } */
  function open(o) {
    return new Promise(function (resolve) {
      var q = o.puzzle, tx = texts(q, o.lang, o.names), box = document.createElement('div');
      box.className = 'sc-box st-box';
      box.innerHTML = '<div class="sc-win" role="dialog" aria-modal="true" aria-label="' + esc(tx.title) + '">' +
        '<div class="sc-head"><button type="button" class="sc-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button><p class="sc-title">' + tx.title + '</p>' +
        '<button type="button" class="sc-close" aria-label="' + esc(o.closeLabel) + '">×</button></div><div class="sc-field"></div></div>';
      document.body.appendChild(box);
      var field = box.querySelector('.sc-field'), L = null, svg = null, els = {}, side = null, now = q.start, turn = null, drag = null;
      var miss = 0, done = false, gone = false, ghost = false, idle = null, timers = [], raf = 0, dance = null;
      function later(fn, ms) { var t = setTimeout(function () { if (!gone) fn(); }, ms); timers.push(t); return t; }
      function say(t) { if (o.voice && t) o.voice(t); }
      function sound(n) { if (o.sound) o.sound(n); }
      /* a long pause: the task once more */
      function wake() { clearTimeout(idle); if (!done) idle = later(function () { say(tx.ask); }, 25000); }

      function scenery() {
        var win = box.querySelector('.sc-win'), r = win.getBoundingClientRect(), c = o.backdrop && o.backdrop(Math.round(r.width), Math.round(r.height)), old = win.querySelector('.sc-back');
        if (!c) return;
        c.className = 'sc-back'; c.setAttribute('aria-hidden', 'true');
        if (old) win.replaceChild(c, old); else win.insertBefore(c, win.firstChild);
        win.classList.add('has-back');
      }
      function boardSvg() {
        var rows = [[tx.train, digits(q.late ? q.from : q.t)]].concat(q.late ? [[tx.late, o.lang === 'he' ? tx.min + '\u200e +' + q.late : '+' + q.late + ' ' + tx.min]] : []), he = o.lang === 'he', w = L.board[2];
        return '<g transform="translate(' + L.board[0] + ' ' + L.board[1] + ')"><rect width="' + w + '" height="' + (rows.length * 74 + 14) + '" rx="16" fill="#20303a" stroke="#ffd34d" stroke-width="5"/>' +
          rows.map(function (r, i) {
            var y = 45 + i * 74, long = i && r[1].length > 6;
            return '<text class="st-row" x="' + (he ? w - 22 : 22) + '" y="' + y + '" text-anchor="' + (he ? 'end' : 'start') + '" font-size="34">' + r[0] + '</text>' +
              '<text class="st-time" x="' + (he ? 22 : w - 22) + '" y="' + y + '" text-anchor="' + (he ? 'start' : 'end') + '" font-size="' + (i ? (long ? 38 : 42) : 58) + '">' + r[1] + '</text>';
          }).join('') + '</g>';
      }
      function draw() {
        var r = field.getBoundingClientRect(), want = r.width < r.height * 0.95 ? TALL : WIDE;
        if (want === L) { placeSide(); return; }
        if (L) scenery();
        L = want; drag = turn = null;
        var foot = L.rail + 24, ties = '';
        for (var x = -1016; x < L.w + 1000; x += 44) ties += '<rect x="' + x + '" y="' + (L.rail + 1) + '" width="24" height="9" fill="#7a4a1e"/>';
        field.innerHTML = '<svg class="sc-svg st-svg" viewBox="0 0 ' + L.w + ' ' + L.h + '" direction="ltr">' +
          '<rect x="-2000" y="' + (L.rail - 4) + '" width="5000" height="40" fill="#b8a58a"/>' + ties + '<rect x="-2000" y="' + (L.rail - 3) + '" width="5000" height="6" fill="#59636b"/>' +
          '<g class="st-train" transform="translate(' + (L === WIDE ? 180 : 20) + ' ' + (L.rail - 3) + ')"><g class="st-go">' + trainSvg(o.riders) + '</g></g>' +
          '<rect x="-2000" y="' + foot + '" width="5000" height="600" fill="#d8c3a0"/><rect x="-2000" y="' + foot + '" width="5000" height="9" fill="#f6e7c8"/>' +
          boardSvg() +
          '<rect x="' + (L.cx - 13) + '" y="' + (L.cy + L.R) + '" width="26" height="' + (foot + 14 - L.cy - L.R) + '" fill="#6e4422"/><rect x="' + (L.cx - 42) + '" y="' + (foot + 6) + '" width="84" height="16" rx="6" fill="#4d2f17"/>' +
          '<g class="st-clock" transform="translate(' + L.cx + ' ' + L.cy + ')" tabindex="0" role="slider" aria-label="' + esc(tx.dial) + '">' + springSvg(L.R) + dialSvg(L.R) +
          '<g class="st-ghost"><g class="st-h">' + handSvg(L.R) + '</g><g class="st-m">' + handSvg(L.R, true) + '</g></g>' +
          '<g class="st-hand st-h">' + handSvg(L.R) + '</g><g class="st-hand st-m">' + handSvg(L.R, true) + '</g><circle r="' + f(L.R * 0.07) + '" fill="#2e2a26"/><circle r="' + f(L.R * 0.03) + '" fill="#d9483b"/></g>' +
          '<g class="st-people" transform="translate(' + L.dance.join(' ') + ')"></g></svg>';
        svg = field.firstChild;
        els = { clock: svg.querySelector('.st-clock'), h: svg.querySelector('.st-hand.st-h'), m: svg.querySelector('.st-hand.st-m'), people: svg.querySelector('.st-people') };
        svg.querySelector('.st-ghost .st-h').setAttribute('transform', 'rotate(' + q.t / 2 + ')');
        svg.querySelector('.st-ghost .st-m').setAttribute('transform', 'rotate(' + q.t % 60 * 6 + ')');
        svg.classList.toggle('is-ghost', ghost);
        if (done) svg.classList.add('is-done', 'is-there');
        if (side) field.appendChild(side); else button();
        placeSide(); pose();
        if (dance) people();
      }
      /* the button "ready", and later the prize, stand beside the clock */
      function placeSide() {
        if (!side) return;
        var m = svg.getScreenCTM(), r = field.getBoundingClientRect();
        side.classList.toggle('is-tall', L === TALL);
        side.style.left = (L.btn[0] * m.a + m.e - r.left) + 'px'; side.style.top = (L.btn[1] * m.d + m.f - r.top) + 'px';
      }
      function button() {
        side = document.createElement('div'); side.className = 'st-side';
        side.innerHTML = '<button type="button" class="go st-ready">' + tx.ready + '</button>';
        field.appendChild(side);
        side.firstChild.addEventListener('click', check);
      }
      function pose() {
        var h = turn && turn.short ? turn.a : now / 2;
        els.h.setAttribute('transform', 'rotate(' + f(h) + ')'); els.m.setAttribute('transform', 'rotate(' + f(mod(now, 60) * 6) + ')');
        els.clock.setAttribute('aria-valuetext', digits(Math.round(now)));
      }

      /* ---------- turning the hands ---------- */
      function polar(e) { var m = els.clock.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f; return { a: Math.atan2(x, -y) * 180 / Math.PI, r: Math.hypot(x, y) / L.R }; }
      function gap(a, b) { return Math.abs(mod(a - b + 180, 360) - 180); }
      /* near the rim it is always the long hand; closer to the middle the one the finger is nearer to */
      function isShort(p) { var h = gap(p.a, now / 2), m = gap(p.a, mod(now, 60) * 6); return p.r < 0.5 && (Math.abs(h - m) < 14 ? p.r < 0.37 : h < m); }
      field.addEventListener('pointerdown', function (e) {
        if (done || drag || !els.clock.contains(e.target)) return;
        var p = polar(e);
        if (p.r < 0.1 || p.r > 1.08) return;
        e.preventDefault(); wake();
        drag = { id: e.pointerId, last: p.a };
        turn = { short: isShort(p), a: now / 2, was: now };
        (turn.short ? els.h : els.m).classList.add('is-held');
        try { field.setPointerCapture(e.pointerId); } catch (x) {}
      });
      field.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var p = polar(e), d = mod(p.a - drag.last + 180, 360) - 180, old = now, oa = turn.a;
        if (p.r < 0.08) return; /* over the middle the angle jumps */
        drag.last = p.a;
        if (turn.short) { turn.a += d; if (Math.round(oa / 30) !== Math.round(turn.a / 30)) sound('tick'); }
        else { now += d / 6; if (Math.round(old / 5) !== Math.round(now / 5)) sound('tick'); }
        pose();
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var m = mod(now, 60);
        if (turn.short) now = mod(Math.round((turn.a * 2 - m) / 60) * 60 + m, 720);
        else now = mod(Math.round(now / q.snap) * q.snap, 720);
        els.h.classList.remove('is-held'); els.m.classList.remove('is-held');
        if (now !== turn.was) sound('drop');
        drag = turn = null; pose(); wake();
      }
      field.addEventListener('pointerup', up);
      field.addEventListener('pointercancel', up);
      field.addEventListener('keydown', function (e) {
        var d = { ArrowRight: q.snap, ArrowLeft: -q.snap, ArrowUp: 60, ArrowDown: -60 }[e.key];
        if (done || !d || e.target !== els.clock) return;
        e.preventDefault(); now = mod(now + d, 720); sound('tick'); pose(); wake();
      });

      function check() {
        if (done || drag) return;
        now = mod(Math.round(now), 720);
        if (now === q.t) { win(); return; }
        miss++; wake();
        var m = now % 60 === q.t % 60, h = hour(now) === hour(q.t), t;
        t = m ? [tx.fixShort] : h ? [tx.fixLong] : [tx.fixBoth];
        if (miss > 1) t = [t[0], tx.arrives, m ? '' : tx.long, h && !m ? '' : tx.short].filter(Boolean);
        if (miss > 2) { ghost = true; svg.classList.add('is-ghost'); }
        els.clock.classList.remove('is-no'); void els.clock.getBoundingClientRect(); els.clock.classList.add('is-no');
        sound('drop'); say(t);
      }
      function win() {
        done = true; clearTimeout(idle);
        svg.classList.remove('is-ghost'); svg.classList.add('is-done');
        els.clock.removeAttribute('tabindex');
        side.innerHTML = '';
        say(tx.done);
        later(function () { sound('whistle'); svg.classList.add('is-there'); }, o.reduce ? 200 : 900);
        later(finish, o.reduce ? 600 : 3900);
      }
      function finish() {
        var res = { done: true, miss: miss, egg: q.t === EGG }, rw = o.reward ? o.reward(res) : null;
        if (res.egg) party(); else sound('fanfare');
        side.classList.add('st-end');
        side.innerHTML = (rw ? rw.html : '') + '<button type="button" class="go sc-next">' + o.nextLabel + '</button>';
        if (rw && rw.paint) rw.paint(side);
        if (rw && rw.say && !res.egg) say(rw.say);
        side.querySelector('.sc-next').addEventListener('click', function () { close(res); });
      }

      /* ---------- 7:40: the passengers dance ---------- */
      function people() {
        var step = L === WIDE ? 150 : 118;
        els.people.innerHTML = PEOPLE.map(function (p, i) { return '<g class="st-place" data-i="' + i + '" transform="translate(' + (i - 2) * step + ' 0)">' + personSvg(p) + '</g>'; }).join('');
        els.men = [].map.call(els.people.querySelectorAll('.st-place'), function (g, i) {
          return { x: (i - 2) * step, g: g, man: g.firstChild, arms: g.querySelectorAll('.st-arm'), legs: g.querySelectorAll('.st-leg'), bow: g.querySelector('.st-bow'), p: PEOPLE[i] };
        });
      }
      function party() {
        dance = o.dance && !o.reduce ? o.dance() : null;
        var t0 = 0, len = beats() * TUNE.rounds, own = !dance;
        dance = dance || { stop: function () {} };
        people();
        svg.classList.add('is-party');
        function frame(n) {
          if (gone) return;
          t0 = t0 || n;
          var b = own ? beatOf((n - t0) / 1000) : dance.beat(), still = o.reduce || b >= len, come = Math.min(1, (n - t0) / 900);
          els.men.forEach(function (d, i) {
            var side = Math.sin(b * Math.PI / 8) * 34, hop = still ? 0 : Math.abs(Math.sin(b * Math.PI)) * 13, kick = still ? 0 : Math.sin(b * Math.PI), turnd = Math.floor(b / 8) % 2 && !d.p.play ? Math.cos(b * Math.PI / 2) : 1;
            if (still) { side = 0; turnd = 1; }
            d.g.setAttribute('transform', 'translate(' + f(d.x + side) + ' ' + f(-hop - (1 - come) * 40) + ')');
            d.g.setAttribute('opacity', f(come));
            d.man.setAttribute('transform', 'rotate(' + f(still ? 0 : Math.sin(b * Math.PI + i) * 4) + ') scale(' + (Math.abs(turnd) < 0.15 ? 0.15 : turnd).toFixed(2) + ' 1)');
            [].forEach.call(d.legs, function (l) { var s = +l.getAttribute('data-s'); l.setAttribute('transform', 'translate(' + s * 9 + ' -44) rotate(' + f(-s * Math.max(0, s * kick) * 42) + ')'); });
            [].forEach.call(d.arms, function (a) {
              var s = +a.getAttribute('data-s'), up = d.p.play ? (s > 0 ? -118 : -66 + kick * 14) : still ? -s * 150 : -s * (138 + kick * s * 14);
              a.setAttribute('transform', 'translate(' + s * 19 + ' -92) rotate(' + f(up) + ')');
            });
            if (d.bow) d.bow.setAttribute('transform', 'translate(' + f(still ? 0 : Math.sin(b * Math.PI * 2) * 9) + ' ' + f(still ? 0 : Math.sin(b * Math.PI * 2) * 7) + ')');
          });
          if (!still || come < 1) raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
      }
      function close(res) {
        gone = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        if (dance) dance.stop();
        window.removeEventListener('resize', draw);
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve(res);
      }
      box.querySelector('.sc-close').addEventListener('click', function () { close({ done: done, miss: miss, closed: true }); });
      box.querySelector('.sc-listen').addEventListener('click', function () { wake(); if (!done) say(tx.ask); });
      window.addEventListener('resize', draw);
      scenery(); draw(); say(tx.ask); wake();
    });
  }
  return { make: make, at: at, open: open, music: music, words: words, texts: texts, digits: digits };
})();
if (typeof module !== 'undefined') module.exports = Station;
