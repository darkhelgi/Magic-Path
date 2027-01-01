/* "The station" (mini-game for the older ones): the station clock is broken, and the train comes only when its hands show the
   right time. The child turns the hands with a finger; the short one follows the long one as in a real clock, and when the
   short one is dragged by itself it goes from hour to hour. Nothing is lost by a mistake: the narrator says which hand to mend,
   then where it belongs, then pale hands show the place.
   After three or four right answers about the time a special clock stands here, a little house: when its hands are right, a cuckoo looks out
   and calls the hour — or a frog, a cock, a smith, a hare with a horn (Oleg, 1.01.2027). At twelve it loses count and hides, ashamed.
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
  /* home: who lives in the clock, when it is the little house; it likes whole hours, which can be counted, and twelve most of all */
  function make(stage, level, played, r, home) {
    r = r || Math.random;
    if (home) {
      for (var j = 0, h; j < 12; j++) { h = puzzle(stage, level, 0, r); if (h.t !== EGG && (h.t % 60 === 0 || j > 5)) break; }
      if (h.t === EGG || r() < 0.12) { h.t = 0; h.from = null; h.late = 0; }
      h.home = home;
      return begin(h, r);
    }
    for (var i = 0, q; i < 30; i++) { q = puzzle(stage, level, played, r); if (recent.indexOf(q.t) < 0 && (q.t !== EGG || played >= EGG_AFTER)) break; }
    recent = recent.concat(q.t).slice(-4);
    return begin(q, r);
  }
  /* The child chooses nothing: the age comes from the profile, the level begins with the simplest and grows by itself (Oleg, 27.12).
     rec, kept in the profile: { g: games played, st: stage, l: level 1–4, s: run of easy (+) or hard (-) games }.
     Two trains in a row without a mistake — a level up; two games in a row with three mistakes or more — a level back. */
  var TOP = 4;
  function level(rec, stage) { return rec && rec.st === stage && rec.l >= 1 ? Math.min(TOP, rec.l | 0) : 1; }
  /* after a game; a surprise of 7:40 may be above the child's level, so it only counts as a game */
  function grow(rec, stage, res) {
    var l = level(rec, stage), s = rec.st === stage ? rec.s | 0 : 0;
    if (!res.egg) {
      if (!res.miss) s = Math.max(0, s) + 1; else if (res.miss >= 3) s = Math.min(0, s) - 1; else s = 0;
      if (s >= 2) { l = Math.min(TOP, l + 1); s = 0; } else if (s <= -2) { l = Math.max(1, l - 1); s = 0; }
    }
    rec.g = (rec.g | 0) + 1; rec.st = stage; rec.l = l; rec.s = s;
    if (res.home && res.done) { rec.k = 0; rec.w = (rec.w || []).filter(function (n) { return n !== res.home; }).concat(res.home); }
    else if (!res.egg && res.done && !res.miss) knows(rec);
    return rec;
  }
  /* rec.k: right answers about the time since the last little house, here and in the tasks of the path; rec.w: who has looked out, the last one at the end */
  var HOME = ['cuckoo', 'frog', 'rooster', 'smith', 'hare'];
  function knows(rec) { rec.k = Math.min(9, (rec.k | 0) + 1); }
  /* who lives in the clock this time, or '' for the usual clock: after three right answers, later after four; first the cuckoo, then those not seen yet, then anyone but the last */
  function home(rec, r) {
    var seen = rec && rec.w || [], fresh = HOME.filter(function (n) { return seen.indexOf(n) < 0; });
    if (!rec || (rec.k | 0) < (seen.length ? 4 : 3) || !art().hhouse) return '';
    return !seen.length ? HOME[0] : pick(fresh.length ? fresh : HOME.filter(function (n) { return n !== seen[seen.length - 1]; }), r || Math.random);
  }
  /* how many times the one in the clock calls: a whole hour — the hour itself, and it is counted aloud; any other time — three times */
  function calls(q) { return q.t % 60 ? 3 : hour(q.t); }
  function isEgg(q) { return q.t === EGG; }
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
  var HI = { ru: 'Ого, часы-домик! Интересно, кто в них живёт?', he: 'וָואוּ, שָׁעוֹן שֶׁהוּא בַּיִת! מְעַנְיֵן מִי גָּר בּוֹ?' };
  function texts(q, lang, n) {
    var he = lang === 'he', h = hour(q.t), next = hour(q.t + 60), m = mod(q.t, 60), now = words(q.t, lang, n), was = q.late ? words(q.from, lang, n) : '';
    var short = he ? 'הַמָּחוֹג הַקָּצָר ' + (m ? 'בֵּין ' + h + ' לְ־' + next : 'עַל ' + h) : 'Короткая стрелка ' + (m ? 'между ' + h + ' и ' + next : 'на ' + h);
    var long = he ? 'הַמָּחוֹג הָאָרֹךְ עַל ' + (m / 5 || 12) + (m ? ', אֵלֶּה ' + m + ' דַּקּוֹת' : '') : 'Длинная стрелка на ' + (m / 5 || 12) + (m ? ', это ' + m + ' минут' : '');
    var hi = q.home ? [HI[lang]] : [];
    return he ? {
      title: q.late ? 'הַשָּׁעוֹן הִתְקַלְקֵל, וְהָרַכֶּבֶת מְאַחֶרֶת. בְּאֵיזוֹ שָׁעָה הִיא תַּגִּיעַ?' : 'אוֹי, הַשָּׁעוֹן הִתְקַלְקֵל! כַּוְּנוּ אֶת הַמְּחוֹגִים לַשָּׁעָה ' + digits(q.t) + ', וְהָרַכֶּבֶת תַּגִּיעַ.',
      ask: hi.concat(q.late ? ['הַשָּׁעוֹן הִתְקַלְקֵל!', 'הָרַכֶּבֶת שֶׁל הַשָּׁעָה ' + was + ' מְאַחֶרֶת ' + HE_LATE[q.late] + '.', 'סוֹבְבוּ אֶת הַמְּחוֹגִים לַשָּׁעָה שֶׁבָּהּ הִיא תַּגִּיעַ.']
        : ['אוֹי, הַשָּׁעוֹן הִתְקַלְקֵל! סוֹבְבוּ אֶת הַמְּחוֹגִים, וְהָרַכֶּבֶת תַּגִּיעַ.', 'הַשָּׁעָה צְרִיכָה לִהְיוֹת ' + now + '.']),
      train: 'רַכֶּבֶת', late: 'אִחוּר', min: 'דַּקּוֹת', ready: 'מוּכָן!',
      fixShort: 'הַמָּחוֹג הָאָרֹךְ בִּמְקוֹמוֹ. תַּקְּנוּ אֶת הַקָּצָר.', fixLong: 'תַּקְּנוּ אֶת הַמָּחוֹג הָאָרֹךְ, הָאָדֹם.', fixBoth: 'עוֹד לֹא. הַתְחִילוּ מֵהַמָּחוֹג הָאָרֹךְ.',
      short: short + '.', long: long + '.', arrives: q.late ? 'הָרַכֶּבֶת תַּגִּיעַ בְּשָׁעָה ' + now + '.' : '',
      done: ['הַשָּׁעוֹן עוֹבֵד! הַשָּׁעָה ' + now + '.', 'הִנֵּה הָרַכֶּבֶת!'], dial: 'שָׁעוֹן'
    } : {
      title: q.late ? 'Часы сломались, а поезд опаздывает. Во сколько он придёт?' : 'Ой, у нас сломались часы! Поставь стрелки на ' + digits(q.t) + ', и поезд приедет.',
      ask: hi.concat(q.late ? ['Ой, у нас сломались часы!', 'Поезд должен был прийти, когда на часах ' + was + ', но он опаздывает ' + RU_LATE[q.late] + '.', 'Поверни стрелки на то время, когда он придёт.']
        : ['Ой, у нас сломались часы! Поверни стрелки, и к нам приедет поезд.', 'Нужное время: ' + now + '.']),
      train: 'Поезд', late: 'Опаздывает', min: 'мин', ready: 'Готово!',
      fixShort: 'Длинная стрелка на месте. Поправь короткую.', fixLong: 'Поправь длинную, красную стрелку.', fixBoth: 'Пока не то время. Начни с длинной стрелки.',
      short: short + '.', long: long + '.', arrives: q.late ? 'Когда придёт поезд, на часах будет ' + now + '.' : '',
      done: ['Часы идут! На них ' + now + '.', 'А вот и поезд!'], dial: 'Часы'
    };
  }

  /* everything the narrator says, for the list of phrases to record: whole — phrases that are said as they are;
     cut — [a phrase with a time in it, the pieces that are the time: "без четверти три" whole, "три часа" and "двадцать минут" apart] */
  function lines(lang, n) {
    var whole = {}, cut = [], late = lang === 'he' ? HE_LATE : RU_LATE;
    function take(q) {
      var tx = texts(q, lang, n), times = [q.t].concat(q.from == null ? [] : q.from), vals = [];
      times.forEach(function (t) { var w = words(t, lang, n), h = n.hour[hour(t)]; if (w.indexOf(h + ' ') === 0) vals.push(h, w.slice(h.length + 1)); else vals.push(w); });
      tx.ask.concat(tx.fixShort, tx.fixLong, tx.fixBoth, tx.short, tx.long, tx.arrives, tx.done).filter(Boolean).forEach(function (s) {
        if (times.some(function (t) { return s.indexOf(words(t, lang, n)) >= 0; })) cut.push([s, vals]); else whole[s] = 1;
      });
    }
    for (var t = 0; t < 720; t += 5) {
      take({ t: t, from: null, late: 0 });
      Object.keys(late).forEach(function (d) { take({ t: mod(t + +d, 720), from: t, late: +d }); });
    }
    whole[HI[lang]] = 1;
    return { whole: Object.keys(whole), cut: cut };
  }

  /* ---------- the dance: the old folk tune "7:40" (a klezmer dance known since the 19th century) in our own simple arrangement, without words ----------
     Only the melody was written down, by measuring the pitch in a recording that Oleg made; the chords and the way of playing are ours.
     The game plays it in a recording by live instruments (src/song/740.mp3: Lyria put instruments in the place of our own sketch of these notes and kept
     its time); without the recording the notes are played by a synthesizer, and the dance follows the same beats in both.
     notes: "note length" in sixteenths, a bar of 2/4 between the strokes; chords: one for a bar or "first/second beat"; bpm: for every eight bars, faster and faster */
  var TUNE = {
    notes: 'E4 2 A4 2 E4 2 A4 2|E4 2 A4 2 C5 4|G4 2 C5 2 G4 2 C5 2|G4 2 C5 2 E5 4|C5 2 E5 2 D5 4|B4 2 D5 2 C5 4|A4 2 C5 2 B4 4|E5 1 D5 1 C5 1 B4 1 A4 4|' +
      'E4 2 A4 2 E4 2 A4 2|E4 2 A4 2 C5 4|G4 2 C5 2 G4 2 C5 2|G4 2 C5 2 E5 4|C5 2 E5 2 D5 4|B4 2 D5 2 C5 4|B4 2 A#4 2 A4 4|G4 4 - 2 E5 2|' +
      'F5 2 G5 2 F5 2 E5 2|D5 2 C5 4 E5 2|F5 2 G5 2 F5 2 E5 2|D5 2 C5 4 E5 2|F5 2 G5 2 A5 2 G5 2|F5 2 E5 2 D5 2 A4 2|F5 2 E5 2 D5 4|- 6 E5 2|' +
      'F5 2 G5 2 F5 2 E5 2|D5 2 C5 2 G4 2 E5 2|D5 2 C5 6|- 2 G4 2 G4 2 C5 2|C5 2 A#4 2 C5 2 A#4 2|A4 8|- 4 E5 1 D5 1 C5 1 B4 1|A4 4 - 4',
    chords: 'Am Am C C/Am Am/Dm E/Am Am/E E/Am Am Am C C/Am Am/Dm E/Am E/Am G G C G C A A/Dm Dm Dm/G G G/C F C Gm Am Am/E Am',
    bpm: [76, 90, 104, 112, 120, 126, 132, 138], rounds: 2
  };
  var CHORD = { E: [40, 56, 59, 62], Am: [45, 57, 60, 64], Dm: [38, 57, 62, 65], C: [48, 55, 60, 64], G: [43, 55, 59, 65], F: [41, 57, 60, 65], A: [45, 55, 61, 64], Gm: [43, 55, 58, 62] }, STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(s) { return 12 * (+s.slice(-1) + 1) + STEP[s[0]] + (s[1] === '#' ? 1 : 0); }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  /* the length of the tune in beats and the moment (s) of a beat */
  function beats() { return TUNE.notes.split('|').length * 2; }
  var PART = 16; /* beats of one speed */
  function timeOf(b) { for (var i = 0, t = 0; ; i++) { var v = 60 / TUNE.bpm[i]; if (b <= PART || i === TUNE.bpm.length - 1) return t + b * v; t += PART * v; b -= PART; } }
  function beatOf(s) { for (var i = 0, b = 0; ; i++) { var d = PART * 60 / TUNE.bpm[i]; if (s <= d || i === TUNE.bpm.length - 1) return b + s * TUNE.bpm[i] / 60; s -= d; b += PART; } }
  /* the recording (the pack song-740, an mp3) -> a promise of an AudioBuffer or null */
  function song(ac) {
    if (!ac || !Pack.has('song-740')) return Promise.resolve(null);
    return Pack.bytes('song-740').then(function (b) { return new Promise(function (ok) { ac.decodeAudioData(b, ok, function () { ok(null); }); }); });
  }
  /* rec: the recording, if it is ready; -> { beat(): where the dance is now, stop() } */
  function music(ac, out, rec) {
    var g = ac.createGain(), t0 = ac.currentTime + 0.1, n = beats(), all = [];
    g.gain.value = 0.9; g.connect(out || ac.destination);
    if (rec) {
      var src = ac.createBufferSource();
      src.buffer = rec; src.connect(g); src.start(t0);
      return { beat: function () { return beatOf(Math.max(0, ac.currentTime - t0)); }, stop: function () { try { src.stop(); } catch (e) {} } };
    }
    function note(f, t, d, type, v) {
      var o = ac.createOscillator(), a = ac.createGain();
      o.type = type; o.frequency.value = f;
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.015); a.gain.setValueAtTime(v, t + d * 0.6); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(a); a.connect(g); o.start(t); o.stop(t + d + 0.02); all.push(o);
    }
    for (var k = 0; k < TUNE.rounds; k++) {
      var b = k * n;
      TUNE.notes.split('|').forEach(function (bar, i) {
        var p = bar.split(' '), x = b + i * 2, s = 60 / TUNE.bpm[Math.floor(x / PART)];
        for (var j = 0; j < p.length; j += 2) { if (p[j] !== '-') { note(hz(midi(p[j]) + 12), t0 + timeOf(x), p[j + 1] / 4 * s * 0.92, 'square', 0.05); note(hz(midi(p[j])), t0 + timeOf(x), p[j + 1] / 4 * s * 0.92, 'triangle', 0.12); } x += p[j + 1] / 4; }
        var two = TUNE.chords.split(' ')[i].split('/');
        [0, 1].forEach(function (q) {
          var y = b + i * 2 + q, c = CHORD[two[q] || two[0]];
          note(hz(c[0] + (q ? 7 : 0)), t0 + timeOf(y), 0.42 * s, 'triangle', 0.22);
          c.slice(1).forEach(function (m) { note(hz(m), t0 + timeOf(y + 0.5), 0.26 * s, 'sawtooth', 0.02); });
        });
      });
    }
    return { beat: function () { return beatOf(Math.max(0, ac.currentTime - t0)); }, stop: function () { g.gain.value = 0; all.forEach(function (o) { try { o.stop(); } catch (e) {} }); } };
  }

  /* ---------- the voices of those who live in the little house, made of simple waves ----------
     BEAT: ms from one call to the next; last: the call that ends the row is longer for the cock and the hare */
  var BEAT = { cuckoo: 680, frog: 560, rooster: 620, smith: 560, hare: 560 };
  function cry(ac, who, last, out) {
    if (!ac) return;
    var t0 = ac.currentTime + 0.02, end = out || ac.destination;
    /* pitch and volume go through the given points [s, value]; chain: filters on the way */
    function line(par, pts, soft) { pts.forEach(function (p, i) { if (!i) par.setValueAtTime(p[1], t0 + p[0]); else if (soft) par.exponentialRampToValueAtTime(p[1], t0 + p[0]); else par.linearRampToValueAtTime(p[1], t0 + p[0]); }); }
    function wave(type, hz, vol, chain) {
      var w = ac.createOscillator(), g = ac.createGain(), x = w;
      w.type = type; line(w.frequency, hz, true); line(g.gain, vol);
      (chain || []).forEach(function (n) { x.connect(n); x = n; });
      x.connect(g); g.connect(end); w.start(t0 + hz[0][0]); w.stop(t0 + vol[vol.length - 1][0] + 0.03);
      return g;
    }
    function filter(type, hz, q) { var n = ac.createBiquadFilter(); n.type = type; n.Q.value = q; if (hz.length) line(n.frequency, hz, true); else n.frequency.value = hz; return n; }
    function hiss(at, d, hz, vol) {
      var b = ac.createBuffer(1, Math.ceil(ac.sampleRate * d), ac.sampleRate), a = b.getChannelData(0), n = ac.createBufferSource(), g = ac.createGain(), q = filter('bandpass', hz, 1.2);
      for (var i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
      n.buffer = b; g.gain.value = vol; n.connect(q); q.connect(g); g.connect(end); n.start(t0 + at);
    }
    function env(at, d, v, a) { return [[at, 0], [at + (a || 0.02), v], [at + d * 0.65, v * 0.8], [at + d, 0]]; }
    if (who === 'cuckoo') [[0, 0.17, 740], [0.24, 0.3, 587]].forEach(function (p) {
      /* a little wooden pipe with breath in it */
      wave('sine', [[p[0], p[2] * 0.96], [p[0] + 0.03, p[2]], [p[0] + p[1], p[2] * 0.985]], env(p[0], p[1], 0.3));
      wave('sine', [[p[0], p[2] * 2]], env(p[0], p[1], 0.05)); wave('sine', [[p[0], p[2] * 3]], env(p[0], p[1], 0.025)); hiss(p[0], 0.07, p[2] * 2, 0.12);
    });
    if (who === 'frog') {
      /* "kva": a low rattle whose mouth opens */
      var rattle = ac.createGain(), lfo = ac.createOscillator(), deep = ac.createGain();
      rattle.gain.value = 0.55; deep.gain.value = 0.45; lfo.type = 'square'; lfo.frequency.value = 34; lfo.connect(deep); deep.connect(rattle.gain); lfo.start(t0); lfo.stop(t0 + 0.45);
      [[420, 1050, 3, 0.5], [900, 2100, 4, 0.3]].forEach(function (m) { wave('sawtooth', [[0, 120], [0.1, 190], [0.36, 110]], [[0, 0], [0.03, m[3]], [0.22, m[3]], [0.36, 0]], [rattle, filter('bandpass', [[0, m[0]], [0.14, m[1]], [0.36, m[0] * 1.3]], m[2])]); });
    }
    if (who === 'rooster') {
      /* "ku-ka", and at the end the whole "ku-ka-re-ku-u-u" */
      (last ? [[0, 0.13, 520, 600], [0.16, 0.13, 640, 720], [0.32, 0.2, 760, 860], [0.55, 0.75, 900, 520]] : [[0, 0.13, 520, 600], [0.17, 0.22, 700, 620]]).forEach(function (p) {
        var hz = [[p[0], p[2]], [p[0] + p[1] * 0.4, Math.max(p[2], p[3])], [p[0] + p[1], p[3]]];
        [[1150, 3, 0.52], [2300, 5, 0.3]].forEach(function (m) { wave('sawtooth', hz, env(p[0], p[1], m[2]), [filter('bandpass', m[0], m[1])]); });
        wave('triangle', hz, env(p[0], p[1], 0.15));
      });
    }
    if (who === 'smith') [[0, 1], [0.2, 0.3]].forEach(function (p) {
      /* the hammer falls and jumps once more */
      [[1, 0.5, 0.16], [2.76, 0.42, 0.13], [5.4, 0.25, 0.08], [8.93, 0.12, 0.05]].forEach(function (m) { wave('sine', [[p[0], 540 * m[0]]], [[p[0], 0], [p[0] + 0.003, m[2] * p[1]], [p[0] + m[1] * 0.3, m[2] * p[1] * 0.35], [p[0] + m[1], 0]]); });
      hiss(p[0], 0.03, 3200, 0.5 * p[1]);
    });
    if (who === 'hare') (last ? [[0, 0.12, 392], [0.15, 0.12, 392], [0.3, 0.16, 523], [0.5, 0.62, 659]] : [[0, 0.14, 392], [0.18, 0.24, 523]]).forEach(function (p) {
      /* a small brass horn: the sound grows brighter as it is blown */
      [-3, 3].forEach(function (c) { wave('sawtooth', [[p[0], p[2] * 0.97 + c], [p[0] + 0.04, p[2] + c]], env(p[0], p[1], 0.24, 0.035), [filter('lowpass', [[p[0], p[2] * 1.2], [p[0] + 0.07, p[2] * 5], [p[0] + p[1], p[2] * 2]], 1)]); });
    });
  }

  /* ---------- drawing ----------
     The pictures are Oleg's (Nano Banana sheets S-1 … S-4 cut by cut_station.py): src/art/station.json holds for every part
     src and box [x, y, w, h] in units of the game around its joint; for the cars "holes" (the windows), for the clock "face" (the radius of the pale face). */
  var ART = null;
  function art() { if (!ART) ART = Pack.json('art-station'); if (Holidays.is('independence') && !ART['i-engine']) ART = Object.assign({}, ART, Holidays.train()); return ART; }
  /* every picture stands once in <defs>, the scene only refers to it; of the later trains only the one that comes is needed */
  var LODGER = /^(hhouse|hdoor|(cuckoo|frog|rooster|smith|hare)[12])$/;
  function defs(train, home) { var a = art(); return '<defs>' + Object.keys(a).filter(function (n) { return a[n].box && (!/^\w-/.test(n) || n.slice(0, 2) === train) && (!LODGER.test(n) || home && (n[0] === 'h' && /^h(house|door)$/.test(n) || n.slice(0, -1) === home)) && !(home && n === 'clock'); }).map(function (n) { var b = a[n].box; return '<image id="st-p-' + n + '" href="' + a[n].src + '" x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" preserveAspectRatio="none"/>'; }).join('') + '</defs>'; }
  function pic(n, attr) { return '<use href="#st-p-' + n + '"' + (attr ? ' ' + attr : '') + '/>'; }
  /* cx, cy: the middle of the clock; R: its size (the hands and the numbers go by it); house: [middle, scale]; posts: [x, x, foot] hold the board; train: where the engine stops */
  var WIDE = { w: 1000, h: 560, cx: 272, cy: 212, R: 183, board: [540, 14, 430], btn: [755, 268], rail: 492, train: 385, dance: [560, 526], house: [755, 1], posts: [622, 832, 250] };
  var TALL = { w: 640, h: 1000, cx: 320, cy: 432, R: 218, board: [105, 10, 430], btn: [320, 736], rail: 912, train: 18, dance: [320, 946], house: [320, 1.25], posts: [190, 436, 330] };
  /* the little house in place of the round clock; on an upright screen its height goes by the lines of the board above it */
  function homeAt(L, late) { return L === WIDE ? { cx: 264, cy: 308, R: 142 } : late ? { cx: 320, cy: 514, R: 153 } : { cx: 320, cy: 489, R: 174 }; }
  function homeK(R) { return R * 0.945 / art().hhouse.face; }
  /* the doors of the hatch and the one who lives there, over the hands */
  function homeSvg(R, who) {
    return '<g class="st-home" transform="scale(' + homeK(R).toFixed(3) + ')">' + [-1, 1].map(function (i) { return '<g transform="translate(' + 48 * i + ' -168) scale(' + -i + ' 1)"><g class="st-door">' + pic('hdoor') + '</g></g>'; }).join('') +
      '<g transform="translate(0 -168)"><g class="st-doll"><g class="st-nod">' + pic(who + 1, 'class="st-a"') + pic(who + 2, 'class="st-b"') + '</g></g></g>' +
      '<g class="st-count" transform="translate(128 -262)"><circle r="34"/><text y="2"></text></g></g>';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function f(n) { return n.toFixed(1); }
  /* how much the painted clock is enlarged for its face to hold the numbers of size R */
  function clockK(R) { return R * 0.945 / art().clock.face; }
  /* big numbers for the hours, and round them a ring of small ones for the minutes, ten by ten (Oleg, 27.12) */
  function dialSvg(R, home) {
    var s = '', i, a, r, k = home ? homeK(R) : clockK(R);
    for (i = 0; i < 60; i++) {
      a = i * Math.PI / 30; r = i % 5 ? 0.895 : 0.87;
      s += '<line x1="' + f(R * r * Math.sin(a)) + '" y1="' + f(-R * r * Math.cos(a)) + '" x2="' + f(R * 0.92 * Math.sin(a)) + '" y2="' + f(-R * 0.92 * Math.cos(a)) + '" stroke="#5a4636" stroke-width="' + (i % 5 ? 2 : 5) + '"/>';
    }
    for (i = 1; i <= 12; i++) { a = i * Math.PI / 6; s += '<text x="' + f(R * 0.575 * Math.sin(a)) + '" y="' + f(-R * 0.575 * Math.cos(a)) + '" font-size="' + f(R * 0.185) + '">' + i + '</text>'; }
    for (i = 0; i < 6; i++) { a = i * Math.PI / 3; s += '<text class="st-min" x="' + f(R * 0.785 * Math.sin(a)) + '" y="' + f(-R * 0.785 * Math.cos(a)) + '" font-size="' + f(R * 0.105) + '">' + (i ? i * 10 : '00') + '</text>'; }
    return pic(home ? 'hhouse' : 'clock', 'transform="scale(' + k.toFixed(3) + ')"') + '<circle class="st-ring" r="' + f(k * (home ? 167 : 199)) + '"/><g class="st-num">' + s + '</g>';
  }
  function handSvg(R, long) {
    return pic(long ? 'minute' : 'hour', 'transform="scale(' + (R / 192).toFixed(3) + ')"') + '<circle class="st-grip" cy="' + f(-R * (long ? 0.425 : 0.31)) + '" r="' + f(R * 0.062) + '"/>';
  }
  /* a spring that has jumped out of the broken clock, behind its frame */
  function springSvg(R, home) { return '<g class="st-spring" transform="translate(' + (home ? f(R * 1.14) + ' ' + f(R * 0.66) + ') rotate(44)' : f(R * 0.7) + ' ' + f(-R * 0.82) + ') rotate(-8)') + '">' + pic('spring') + '</g>'; }
  function wheel(n, x, r) { return '<g transform="translate(' + x + ' ' + -r + ')"><g class="st-wheel">' + pic(n) + '</g></g>'; }
  /* the trains: the beginning of the names of their parts -> wheels of the engine [x, radius] and the top of the chimney; '' is the old red one, it always comes at 7:40 */
  var TRAINS = {
    '': { wheels: [[38, 18], [84, 18], [170, 24]], steam: [58, -152] },
    'x-': { wheels: [[34, 18], [74, 18], [140, 18], [180, 18]] },
    'f-': { wheels: [[38, 18], [84, 18], [170, 24]], steam: [60, -154] },
    'c-': { wheels: [[38, 18], [84, 18], [170, 24]], steam: [59, -152] },
    'i-': { wheels: [[34, 18], [74, 18], [140, 18], [180, 18]], steam: [132, -156] } /* white and blue with the star of David: only on Independence Day, and then only this one */
  }, lastTrain = null;
  /* any train that is drawn, but not the same twice running */
  function pickTrain(egg) {
    if (Holidays.is('independence') && art()['i-engine']) return lastTrain = 'i-';
    var all = Object.keys(TRAINS).filter(function (n) { return n !== 'i-' && art()[n + 'engine']; }), other = all.filter(function (n) { return n !== lastTrain; });
    return lastTrain = egg ? '' : pick(other.length ? other : all, Math.random);
  }
  /* the pictures in the windows: win1–9 travellers, 10–13 the dancers, 14–15 drivers, 16 an empty seat; four for the cars and the driver */
  function pickRiders(egg) {
    var a = art();
    if (!a.win1) return null;
    var who = egg ? [10, 11, 12, 13] : [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return [Math.random(), n]; }).sort(function (p, q) { return p[0] - q[0]; }).slice(0, 4).map(function (p) { return p[1]; });
    return who.concat(pick([14, 15], Math.random)).map(function (n) { return a['win' + n].src; });
  }
  /* the train looks to the left; its engine starts at x = 0; the first four riders sit in the two cars, the fifth one drives; full: the pictures fill the windows */
  function trainSvg(train, riders, full) {
    var a = art(), t = TRAINS[train];
    function car(n, x, who) {
      n = train + n;
      return '<g transform="translate(' + x + ' 0)">' + a[n].holes.map(function (h, i) {
        return '<rect x="' + (h[0] - 3) + '" y="' + (h[1] - 3) + '" width="' + (h[2] + 6) + '" height="' + (h[3] + 6) + '" rx="8" fill="#fdeec4"/>' +
          (who[i] && full ? '<image class="st-seat" href="' + who[i] + '" x="' + f(h[0] - 3) + '" y="' + f(h[1] - 3) + '" width="' + f(h[2] + 6) + '" height="' + f(h[3] + 6) + '" preserveAspectRatio="xMidYMid slice"/>' : who[i] ? '<image href="' + who[i] + '" x="' + f(h[0] + h[2] / 2 - 23) + '" y="' + f(h[1] + h[3] - 45) + '" width="46" height="46"/>' : '');
      }).join('') + pic(n) + '</g>';
    }
    riders = riders || [];
    return '<g class="st-steam">' + (t.steam ? [0, 1, 2] : []).map(function (i) { return '<g transform="translate(' + t.steam.join(' ') + ')"><g class="st-puff" style="animation-delay:' + i * -0.5 + 's">' + pic(train + 'steam') + '</g></g>'; }).join('') + '</g>' +
      car('car2', 468, riders.slice(2, 4)) + car('car1', 232, riders.slice(0, 2)) + car('engine', 0, riders.slice(4)) +
      t.wheels.concat([[276, 18], [400, 18], [512, 18], [636, 18]]).map(function (w) { return wheel(train + (w[1] > 20 ? 'bigwheel' : 'wheel'), w[0], w[1]); }).join('');
  }
  /* a strip 1000 wide laid along the whole scene, every second one mirrored */
  function strip(n, y) {
    for (var s = '', i = -2; i < 3; i++) s += pic(n, 'transform="translate(' + (1000 * i + (i % 2 ? 1000.5 : -0.5)) + ' ' + y + ') scale(' + (i % 2 ? -1.001 : 1.001) + ' 1)"');
    return s;
  }
  /* the frame of the board is painted for two lines; for one line its middle is left out */
  function frameSvg(rows) {
    function cut(y, h, from) { return '<svg x="-4" y="' + y + '" width="438" height="' + h + '" viewBox="-4 ' + from + ' 438 ' + h + '">' + pic('board') + '</svg>'; }
    return rows > 1 ? pic('board') : cut(-3, 48, -3) + cut(44, 48, 118);
  }
  /* passengers; each stands on (0, 0) and has two poses: 1 — a jump with a kick, 2 — the landing with open arms */
  var PEOPLE = ['fiddler', 'woman', 'man', 'girl', 'grandfather'];
  function personSvg(n) { return '<g class="st-man"><g transform="scale(.94)">' + pic(n + 1, 'class="st-a"') + pic(n + 2, 'class="st-b"') + '</g></g>'; }

  /* ---------- the window ----------
     o: { puzzle, lang, names {hour, ord}, riders [five pictures for the windows while art has none, the last one drives], backdrop(w, h) -> canvas, closeLabel, listenLabel, listenIcon, nextLabel, reduce,
          cry(who, last): the voice of the one who lives in the little house (puzzle.home), voice(text or list), sound(name: tick, drop, whistle, fanfare), dance() -> { beat(), stop() } or null, reward(res) -> { html, say, paint(card) } }
     -> a promise of { done, miss (how many times the time was wrong), egg, home, closed } */
  function open(o) {
    return new Promise(function (resolve) {
      var q = o.puzzle, tx = texts(q, o.lang, o.names), box = document.createElement('div');
      box.className = 'sc-box st-box';
      box.innerHTML = '<div class="sc-win" role="dialog" aria-modal="true" aria-label="' + esc(tx.title) + '">' +
        '<div class="sc-head"><button type="button" class="sc-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button><p class="sc-title">' + tx.title + '</p>' +
        '<button type="button" class="sc-close" aria-label="' + esc(o.closeLabel) + '">×</button></div><div class="sc-field"></div></div>';
      document.body.appendChild(box);
      var field = box.querySelector('.sc-field'), L = null, svg = null, els = {}, side = null, now = q.start, turn = null, drag = null;
      var train = pickTrain(q.t === EGG), riders = pickRiders(q.t === EGG);
      var miss = 0, done = false, gone = false, ghost = false, idle = null, timers = [], raf = 0, dance = null, there = false, act = {}, D = null; /* D: the place and the size of the clock */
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
        return '<g transform="translate(' + L.board[0] + ' ' + L.board[1] + ')">' + frameSvg(rows.length) +
          rows.map(function (r, i) {
            var y = 45 + i * 72, long = i && r[1].length > 6;
            return '<text class="st-row" x="' + (he ? w - 34 : 34) + '" y="' + y + '" text-anchor="' + (he ? 'end' : 'start') + '" font-size="32">' + r[0] + '</text>' +
              '<text class="st-time" x="' + (he ? 34 : w - 34) + '" y="' + y + '" text-anchor="' + (he ? 'start' : 'end') + '" font-size="' + (i ? (long ? 36 : 40) : 56) + '">' + r[1] + '</text>';
          }).join('') + '</g>';
      }
      function draw() {
        var r = field.getBoundingClientRect(), want = r.width < r.height * 0.95 ? TALL : WIDE;
        if (want === L) { placeSide(); return; }
        if (L) scenery();
        L = want; D = q.home ? homeAt(L, q.late) : L; drag = turn = null;
        var foot = L.rail + 24, boards = '<g fill="#8a5a30" stroke="#4d2f17" stroke-width="2.5">' + [0, 1].map(function (i) { return '<rect x="' + L.posts[i] + '" y="' + (L.board[1] + 60) + '" width="14" height="' + (L.posts[2] - L.board[1] - 60) + '"/>'; }).join('') + '</g>';
        field.innerHTML = '<svg class="sc-svg st-svg" viewBox="0 0 ' + L.w + ' ' + L.h + '" preserveAspectRatio="xMidYMax" direction="ltr">' + defs(train, q.home) + boards +
          '<g transform="translate(' + (L.house[0] - 235 * L.house[1]) + ' ' + (L.rail + 4) + ') scale(' + L.house[1] + ')">' + pic('house') + '</g>' +
          strip('rails', L.rail + 7) +
          '<g class="st-train" transform="translate(' + L.train + ' ' + (L.rail - 2) + ') scale(.88)"><g class="st-go">' + trainSvg(train, riders || o.riders, !!riders) + '</g></g>' +
          strip('platform', foot + 4) + boardSvg() +
          '<g transform="translate(' + D.cx + ' ' + (foot + 9) + ') scale(' + (L === WIDE ? 1 : 1.4) + ') translate(0 -207)">' + pic('post') + '</g>' +
          '<g class="st-clock" transform="translate(' + D.cx + ' ' + D.cy + ')" tabindex="0" role="slider" aria-label="' + esc(tx.dial) + '">' + springSvg(D.R, q.home) + dialSvg(D.R, q.home) +
          '<g class="st-ghost"><g class="st-h">' + handSvg(D.R) + '</g><g class="st-m">' + handSvg(D.R, true) + '</g></g>' +
          '<g class="st-hand st-h">' + handSvg(D.R) + '</g><g class="st-hand st-m">' + handSvg(D.R, true) + '</g>' + (q.home ? homeSvg(D.R, q.home) : '') + '</g>' +
          '<g class="st-people" transform="translate(' + L.dance.join(' ') + ')"></g></svg>';
        svg = field.firstChild;
        els = { clock: svg.querySelector('.st-clock'), h: svg.querySelector('.st-hand.st-h'), m: svg.querySelector('.st-hand.st-m'), people: svg.querySelector('.st-people'), home: svg.querySelector('.st-home') };
        svg.querySelector('.st-ghost .st-h').setAttribute('transform', 'rotate(' + q.t / 2 + ')');
        svg.querySelector('.st-ghost .st-m').setAttribute('transform', 'rotate(' + q.t % 60 * 6 + ')');
        svg.classList.toggle('is-ghost', ghost);
        if (done) svg.classList.add('is-done');
        if (there) svg.classList.add('is-there');
        lodger();
        if (side) field.appendChild(side); else button();
        placeSide(); pose();
        if (dance) people();
      }
      /* the button "ready", and later the prize, stand beside the clock */
      function placeSide() {
        if (!side) return;
        var m = svg.getScreenCTM(), r = field.getBoundingClientRect();
        side.classList.toggle('is-tall', L === TALL);
        /* on an upright screen the prize grows upwards over the clock, so that it never covers the passengers */
        var low = L === TALL && side.classList.contains('st-end') ? 54 : 0;
        side.style.left = (L.btn[0] * m.a + m.e - r.left) + 'px'; side.style.top = ((L.btn[1] + low) * m.d + m.f - r.top) + 'px';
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
      function polar(e) { var m = els.clock.getScreenCTM().inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f; return { a: Math.atan2(x, -y) * 180 / Math.PI, r: Math.hypot(x, y) / D.R }; }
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
        if (q.home) strike(arrive); else arrive();
      }
      function arrive() {
        say(tx.done);
        later(function () { sound('whistle'); there = true; svg.classList.add('is-there'); }, o.reduce ? 200 : 900);
        later(finish, o.reduce ? 600 : 3900);
      }

      /* ---------- the little house: its doors open, and the one who lives there calls the hour ----------
         act: { open, out (or 'shy': only peeping), cry, n: the number in the circle } */
      function lodger() {
        if (!els.home) return;
        els.home.setAttribute('class', 'st-home' + (act.open ? ' is-open' : '') + (act.out ? act.out === 'shy' ? ' is-shy' : ' is-out' : '') + (act.cry ? ' is-cry' : '') + (act.n ? ' is-count' : ''));
        if (act.n) els.home.querySelector('.st-count text').textContent = act.n;
      }
      function show(a) { Object.keys(a).forEach(function (k) { act[k] = a[k]; }); lodger(); }
      function strike(then) {
        var n = calls(q), whole = q.t % 60 === 0, lost = n === 12, i = 0, ms = BEAT[q.home], at = 950;
        function one(k) {
          var odd = lost && k > 6, last = k === n || lost && k === 8;
          later(function () { show({ cry: true, n: whole ? (odd ? '?' : String(k)) : '' }); if (o.cry) o.cry(q.home, last && !lost); }, at);
          later(function () { show({ cry: false }); }, at + ms * 0.6);
          at += odd ? ms * 1.9 : ms;
        }
        show({ open: true }); sound('drop');
        later(function () { show({ out: true }); }, 380);
        while (++i <= (lost ? 8 : n)) one(i);
        at += lost ? 300 : q.home === 'rooster' || q.home === 'hare' ? 1000 : 450;
        later(function () { show({ out: false, n: '' }); }, at);
        /* at twelve it has lost count: it hides, peeps out once more and is gone */
        if (lost) { later(function () { show({ out: 'shy' }); }, at += 700); later(function () { show({ out: false }); }, at += 1100); }
        later(function () { show({ open: false }); }, at += 420);
        later(then, at + 350);
      }
      function finish() {
        var res = { done: true, miss: miss, egg: q.t === EGG, home: q.home }, rw = o.reward ? o.reward(res) : null;
        if (res.egg) party(); else sound('fanfare');
        side.classList.add('st-end');
        side.innerHTML = (rw ? rw.html : '') + '<button type="button" class="go sc-next">' + o.nextLabel + '</button>';
        placeSide();
        if (rw && rw.paint) rw.paint(side);
        if (rw && rw.say && !res.egg) say(rw.say);
        side.querySelector('.sc-next').addEventListener('click', function () { close(res); });
      }

      /* ---------- 7:40: the passengers dance ---------- */
      function people() {
        /* they have got off: their seats are empty */
        if (riders) [].forEach.call(svg.querySelectorAll('.st-seat'), function (g, i) { if (i < 4) g.setAttribute('href', art().win16.src); });
        var step = L === WIDE ? 146 : 116;
        els.people.innerHTML = PEOPLE.map(function (p, i) { return '<g class="st-place" data-i="' + i + '" transform="translate(' + (i - 2) * step + ' 0)">' + personSvg(p) + '</g>'; }).join('');
        els.men = [].map.call(els.people.querySelectorAll('.st-place'), function (g, i) {
          return { x: (i - 2) * step, g: g, man: g.firstChild, play: PEOPLE[i] === 'fiddler' };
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
            /* a jump on every beat: up — the pose with the kick, now to the right, now to the left; down — the open arms; every other eight they also turn round */
            var beat = Math.floor(b), up = Math.sin((b - beat) * Math.PI), side = Math.sin(b * Math.PI / 8) * 34, face = d.play || beat % 2 === i % 2 ? 1 : -1;
            var turned = Math.floor(b / 8) % 2 && !d.play ? Math.cos(b * Math.PI / 2) : 1, kick = d.play ? beat % 2 : up > 0.45;
            if (still) { up = side = kick = 0; face = turned = 1; }
            turned = face * (Math.abs(turned) < 0.15 ? 0.15 : turned);
            d.g.setAttribute('transform', 'translate(' + f(d.x + side) + ' ' + f(-up * (d.play ? 6 : 15) - (1 - come) * 40) + ')');
            d.g.setAttribute('opacity', f(come));
            d.man.setAttribute('class', 'st-man' + (kick ? ' is-kick' : ''));
            d.man.setAttribute('transform', 'rotate(' + f(still ? 0 : Math.sin(b * Math.PI + i) * 3) + ') scale(' + turned.toFixed(2) + ' ' + (still ? 1 : 0.97 + up * 0.03).toFixed(3) + ')');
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
      box.querySelector('.sc-close').addEventListener('click', function () { close({ done: done, miss: miss, egg: isEgg(q), home: q.home, closed: true }); });
      box.querySelector('.sc-listen').addEventListener('click', function () { wake(); if (!done) say(tx.ask); });
      window.addEventListener('resize', draw);
      scenery(); draw(); say(tx.ask); wake();
    });
  }
  return { make: make, isEgg: isEgg, lines: lines, level: level, grow: grow, at: at, open: open, music: music, song: song, tune: TUNE, words: words, texts: texts, digits: digits, home: home, knows: knows, calls: calls, cry: cry, lodgers: HOME };
})();
if (typeof module !== 'undefined') module.exports = Station;
