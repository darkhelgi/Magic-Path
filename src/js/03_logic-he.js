
/* Hebrew reading tasks. Counting is shared with the Russian module.
   Reading goes from sound to sign: opening sound, then letter + vowel sign (tseruf), closing sound,
   missing letter, and choosing the vowel sign. Vowel signs come in by sound (A, I, E, O, U), the way
   the Ministry of Education stages them; letters with two sounds come first with a dagesh. */
var LogicHe = (function () {
  var DAGESH = 'ּ', SHIN = 'ׁ', SIN = 'ׂ', HOLAM = 'ֹ';
  var PATAH = 'ַ', HIRIQ = 'ִ', TSERE = 'ֵ', SEGOL = 'ֶ';
  var MARK = /[ְ-ׇֽֿׁׂׅׄ]/;
  var VSIGN = { 'ַ': 'A', 'ָ': 'A', 'ִ': 'I', 'ֵ': 'E', 'ֶ': 'E', 'ֹ': 'O', 'ֻ': 'U' };
  /* "with a patah", "with a qamats": how a teacher names letter + sign aloud */
  var SIGN_NAME = { '\u05B7': 'בְּפַתָּח', '\u05B8': 'בְּקָמָץ', '\u05B4': 'בְּחִירִיק', '\u05B5': 'בְּצֵירֵי', '\u05B6': 'בְּסֶגּוֹל',
    '\u05B9': 'בְּחוֹלָם', '\u05BB': 'בְּקֻבּוּץ', U: 'בְּשׁוּרוּק' };
  var CLASSES = ['A', 'I', 'E', 'O', 'U'];
  /* how a vowel sound is shown to parents and kept in the statistics */
  var SOUND = { A: 'אַ', I: 'אִ', E: 'אֶ', O: 'אוֹ', U: 'אוּ' };
  var SYL = CLASSES.map(function (c) { return SOUND[c]; });
  var BET = 'ב' + DAGESH, KAF = 'כ' + DAGESH, PE = 'פ' + DAGESH, SH = 'ש' + SHIN, SI = 'ש' + SIN;
  var LETTERS = [
    ['א', 'מ', 'ל', SH, BET, 'ת', 'ר', 'ג'],
    ['ד', 'ה', 'נ', 'י', KAF, PE],
    ['ח', 'ו', 'ז', 'ק', 'ס', 'ע'],
    ['ט', 'צ', 'ב', 'כ', 'פ', SI],
    ['ך', 'ם', 'ן', 'ף', 'ץ']
  ];
  var ORDER = [].concat.apply([], LETTERS);
  var FINALS = ['ך', 'ם', 'ן', 'ף', 'ץ'], SOFT = ['ב', 'כ', 'פ'];
  var FORM = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  /* letters that sound alike are never offered against each other: the ear cannot tell them apart */
  var ALIKE = [['א', 'ע'], ['א', 'ה'], ['ע', 'ה'], [KAF, 'ק'], ['ט', 'ת'], ['ס', SI], ['ב', 'ו'], ['ח', 'כ', 'ך']];
  /* letters that look alike are offered on purpose: the eye has to learn the difference */
  var LOOK = [['ד', 'ר', 'ך'], [BET, KAF, PE], ['ב', 'כ', 'פ'], ['ו', 'ז', 'ן', 'י'], ['ה', 'ח', 'ת'],
    ['ס', 'ם', 'ט'], ['ע', 'צ', 'ץ'], ['ג', 'נ'], [SH, SI]];
  var NAME = {};
  [['א', 'אָלֶף'], [BET, 'בֵּית'], ['ב', 'בֵית'], ['ג', 'גִּימֶל'], ['ד', 'דָּלֶת'], ['ה', 'הֵא'], ['ו', 'וָו'], ['ז', 'זַיִן'],
    ['ח', 'חֵית'], ['ט', 'טֵית'], ['י', 'יוֹד'], [KAF, 'כָּף'], ['כ', 'כָף'], ['ל', 'לָמֶד'], ['מ', 'מֵם'], ['נ', 'נוּן'],
    ['ס', 'סָמֶךְ'], ['ע', 'עַיִן'], [PE, 'פֵּא'], ['פ', 'פֵא'], ['צ', 'צָדִי'], ['ק', 'קוֹף'], ['ר', 'רֵישׁ'], [SH, 'שִׁין'],
    [SI, 'שִׂין'], ['ת', 'תָּו'], ['ך', 'כָף סוֹפִית'], ['ם', 'מֵם סוֹפִית'], ['ן', 'נוּן סוֹפִית'], ['ף', 'פֵא סוֹפִית'],
    ['ץ', 'צָדִי סוֹפִית']].forEach(function (q) { NAME[q[0]] = q[1]; });

  /* [word with vowel signs, picture] */
  var RAW = [
    ['אַבָּא', '👨'], ['אִמָּא', '👩'], ['אַרְיֵה', '🦁'], ['אֲבַטִּיחַ', '🍉'], ['אוֹטוֹבּוּס', '🚌'], ['אַף', '👃'],
    ['אֹזֶן', '👂'], ['אֵשׁ', '🔥'], ['אֲנָנָס', '🍍'], ['אַגָּס', '🍐'], ['אֶפְרוֹחַ', '🐥'], ['אֹהֶל', '⛺'],
    ['מַיִם', '💧'], ['מַתָּנָה', '🎁'], ['מִטָּה', '🛏️'], ['מַפְתֵּחַ', '🔑'], ['מְכוֹנִית', '🚗'], ['מָטוֹס', '✈️'],
    ['מֶלֶךְ', '🤴'], ['מִטְרִיָּה', '☂️'], ['מִשְׁקָפַיִם', '👓'], ['מִסְפָּרַיִם', '✂️'], ['מָרָק', '🍲'], ['מַזְלֵג', '🍴'],
    ['מְלָפְפוֹן', '🥒'],
    ['לֶחֶם', '🍞'], ['לֵב', '❤️'], ['לִימוֹן', '🍋'], ['לַיְלָה', '🌃'], ['לִוְיָתָן', '🐳'], ['לֵיצָן', '🤡'], ['לָמָה', '🦙'],
    ['שֶׁמֶשׁ', '☀️'], ['שָׁעוֹן', '⏰'], ['שׁוֹקוֹלָד', '🍫'], ['שׁוּעָל', '🦊'], ['שַׁבְּלוּל', '🐌'], ['שֵׁן', '🦷'],
    ['שִׁיר', '🎵'], ['שֶׁלֶג', '❄️'],
    ['בַּיִת', '🏠'], ['בָּנָנָה', '🍌'], ['בַּלּוֹן', '🎈'], ['בֵּיצָה', '🥚'], ['בַּקְבּוּק', '🍼'], ['בָּצָל', '🧅'], ['בַּרְוָז', '🦆'],
    ['תַּפּוּחַ', '🍎'], ['תַּפּוּז', '🍊'], ['תּוּת', '🍓'], ['תִּינוֹק', '👶'], ['תַּרְנְגוֹל', '🐓'], ['תֻּכִּי', '🦜'],
    ['תִּיק', '🎒'], ['תַּנִּין', '🐊'], ['תֵּה', '🍵'], ['תֹּף', '🥁'],
    ['רַכֶּבֶת', '🚂'], ['רֶגֶל', '🦵'], ['רוֹבּוֹט', '🤖'], ['רַדְיוֹ', '📻'], ['רוֹפֵא', '🩺'], ['רוּחַ', '💨'],
    ['גָּמָל', '🐫'], ['גֶּזֶר', '🥕'], ['גְּלִידָה', '🍦'], ['גִּיטָרָה', '🎸'], ['גֶּשֶׁם', '🌧️'], ['גְּבִינָה', '🧀'], ['גֶּשֶׁר', '🌉'],
    ['דָּג', '🐟'], ['דֹּב', '🐻'], ['דֶּלֶת', '🚪'], ['דְּבַשׁ', '🍯'], ['דְּבוֹרָה', '🐝'], ['דֶּגֶל', '🚩'],
    ['דִּינוֹזָאוּר', '🦖'], ['דּוֹלְפִין', '🐬'],
    ['הַר', '⛰️'], ['הִיפּוֹפּוֹטָם', '🦛'], ['הֶלִיקוֹפְּטֶר', '🚁'],
    ['נָחָשׁ', '🐍'], ['נֵר', '🕯️'], ['נַעַל', '👟'], ['נְמָלָה', '🐜'], ['נָמֵר', '🐆'], ['נֶשֶׁר', '🦅'],
    ['יָד', '✋'], ['יֶלֶד', '👦'], ['יַלְדָּה', '👧'], ['יָרֵחַ', '🌙'], ['יַעַר', '🌲'], ['יָם', '🌊'], ['יוֹנָה', '🕊️'],
    ['כֶּלֶב', '🐶'], ['כַּדּוּר', '⚽'], ['כּוֹכָב', '⭐'], ['כּוֹבַע', '🎩'], ['כִּסֵּא', '🪑'], ['כֶּתֶר', '👑'], ['כּוֹס', '🥤'],
    ['כַּף', '🥄'], ['כִּנּוֹר', '🎻'], ['כֶּבֶשׂ', '🐑'],
    ['פִּיל', '🐘'], ['פֶּרַח', '🌸'], ['פַּרְפַּר', '🦋'], ['פִּיצָה', '🍕'], ['פָּרָה', '🐄'], ['פַּעֲמוֹן', '🔔'], ['פֶּה', '👄'],
    ['פִּטְרִיָּה', '🍄'], ['פִּינְגְּוִין', '🐧'], ['פָּנָס', '🔦'],
    ['חָתוּל', '🐱'], ['חֲזִיר', '🐷'], ['חַלּוֹן', '🪟'], ['חָלָב', '🥛'], ['חֻלְצָה', '👕'], ['חֲנֻכִּיָּה', '🕎'],
    ['וֶרֶד', '🌹'], ['וָפֶל', '🧇'],
    ['זֶבְּרָה', '🦓'], ['זְאֵב', '🐺'], ['זְבוּב', '🪰'], ['זַיִת', '🫒'], ['זֵר', '💐'],
    ['קוֹף', '🐒'], ['קִפּוֹד', '🦔'], ['קֶשֶׁת', '🌈'], ['קֶנְגּוּרוּ', '🦘'], ['קָפֶה', '☕'], ['קֻבִּיָּה', '🎲'], ['קֶרַח', '🧊'],
    ['סוּס', '🐴'], ['סֵפֶר', '📖'], ['סִירָה', '⛵'], ['סֻלָּם', '🪜'], ['סֻכָּרִיָּה', '🍬'], ['סַל', '🧺'], ['סַכִּין', '🔪'],
    ['עֵץ', '🌳'], ['עוּגָה', '🎂'], ['עַיִן', '👁️'], ['עִפָּרוֹן', '✏️'], ['עַכְבָּר', '🐭'], ['עַכָּבִישׁ', '🕷️'], ['עָנָן', '☁️'],
    ['עֲנָבִים', '🍇'], ['עֵט', '🖊️'],
    ['טֶלֶפוֹן', '📱'], ['טַוָּס', '🦚'], ['טִיל', '🚀'], ['טְרַקְטוֹר', '🚜'], ['טַבַּעַת', '💍'], ['טֶלֶוִיזְיָה', '📺'],
    ['צָב', '🐢'], ['צְפַרְדֵּעַ', '🐸'], ['צִפּוֹר', '🐦'], ['צַלַּחַת', '🍽️'], ['צֶבַע', '🎨'], ['צַעֲצוּעַ', '🧸'],
    ['שִׂמְלָה', '👗'], ['עֶשֶׂר', '🔟']
  ];

  function shuffle(a, r) {
    for (var i = a.length - 1, j, x; i > 0; i--) { j = Math.floor(r() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function pickOne(a, r) { return a[Math.floor(r() * a.length)]; }
  function uniq(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
  function has(s, c) { return s.indexOf(c) >= 0; }

  /* a word is a row of clusters: a letter with the signs that sit on it */
  function parse(w) {
    var out = [], i, c;
    for (i = 0; i < w.length; i++) {
      c = w.charAt(i);
      if (MARK.test(c) && out.length) { out[out.length - 1].m += c; out[out.length - 1].s += c; }
      else out.push({ b: c, m: '', s: c });
    }
    /* one order of signs everywhere: letter, shin or sin dot, dagesh, vowel */
    out.forEach(function (q) {
      var rest = q.m.replace(SHIN, '').replace(SIN, '').replace(DAGESH, '');
      q.s = bare(q) + rest;
    });
    return out;
  }
  function unit(c) {
    if (has('בכפ', c.b)) return has(c.m, DAGESH) ? c.b + DAGESH : c.b;
    if (c.b === 'ש') return has(c.m, SIN) ? SI : SH;
    return c.b;
  }
  function vowelOf(c) {
    for (var i = 0; i < c.m.length; i++) if (VSIGN[c.m.charAt(i)]) return { cls: VSIGN[c.m.charAt(i)], sign: c.m.charAt(i) };
    return null;
  }
  function vavVowel(c) { return !!c && c.b === 'ו' && (c.m === HOLAM || c.m === DAGESH); }
  function yodVowel(cl, i) {
    var c = cl[i], p = cl[i - 1];
    return !!c && !!p && c.b === 'י' && c.m === '' && (has(p.m, HIRIQ) || has(p.m, TSERE) || has(p.m, SEGOL));
  }
  /* a letter that is heard as a consonant, so it can be asked about by ear */
  function sounded(cl, i) {
    var c = cl[i];
    if (vavVowel(c) || yodVowel(cl, i)) return false;
    if (c.m === '' && has('אהע', c.b) && !vavVowel(cl[i + 1])) return false;
    return true;
  }
  function join(cl, a, b) { var s = '', i; for (i = a; i < b; i++) s += cl[i].s; return s; }
  /* the consonant of a cluster with its dots, but without the vowel sign */
  function bare(c) {
    return c.b + (has(c.m, SHIN) ? SHIN : '') + (has(c.m, SIN) ? SIN : '') + (has(c.m, DAGESH) ? DAGESH : '');
  }

  var WORDS = RAW.map(function (q) {
    var cl = parse(q[0]), n = cl.length, v = vowelOf(cl[0]), w = { word: join(cl, 0, cl.length), emoji: q[1], cl: cl, first: unit(cl[0]) };
    w.syl = null;
    if (v) {
      var more = (v.cls === 'I' || v.cls === 'E') && yodVowel(cl, 1) ? 1 : 0;
      w.syl = { cls: v.cls, sign: v.sign, n: 1 + more, text: join(cl, 0, 1 + more), tail: v.sign + (more ? 'י' : '') };
    } else if (!v && vavVowel(cl[1]) && !has(cl[0].m, 'ְ')) {
      var u = cl[1].m === HOLAM ? 'O' : 'U';
      w.syl = { cls: u, sign: u === 'O' ? HOLAM : 'U', n: 2, text: join(cl, 0, 2), tail: cl[1].s };
    }
    w.lastOk = sounded(cl, n - 1) && !has('אהע', cl[n - 1].b);
    w.last = unit(cl[n - 1]);
    w.gaps = [];
    for (var i = 1; i < n - 1; i++) if (sounded(cl, i) && !has('אהע', cl[i].b)) w.gaps.push(i);
    /* the old tuple shape, for code that only wants the spelling and the picture */
    w[0] = w.word; w[1] = q[1];
    return w;
  });

  function levelPlan(level) {
    var i = Math.max(1, Math.min(5, level | 0)) - 1;
    return {
      level: i + 1, max: 10 + 5 * i,
      letters: [].concat.apply([], LETTERS.slice(0, i + 1)),
      /* from level 1: the same letter with different vowel signs (a, i, e, o, u); the child picks the one the word starts with */
      vowels: CLASSES.slice(),
      subs: [['first', 'nikud'], ['first', 'nikud', 'syllable'], ['first', 'syllable', 'last'],
        ['first', 'syllable', 'last', 'missing', 'nikud'], ['first', 'syllable', 'last', 'missing', 'nikud']][i],
      fresh: i > 0 && i < 4
    };
  }
  function known(plan, l) { return plan.letters.indexOf(l) >= 0; }
  function isSyl(stat) { return SYL.indexOf(stat) >= 0; }
  function clash(a, l) {
    for (var i = 0; i < ALIKE.length; i++) if (has(ALIKE[i], a) && has(ALIKE[i], l)) return true;
    return false;
  }
  function spots(plan, w) { return w.gaps.filter(function (i) { return known(plan, unit(w.cl[i])); }); }
  function wordsFor(plan, sub) {
    return WORDS.filter(function (w) {
      if (sub === 'first') return known(plan, w.first);
      /* no vav here: with holam or shuruk it reads as a vowel itself (וֹ, וּ), not as "vo", "vu" */
      if (sub === 'syllable' || sub === 'nikud') return !!w.syl && w.first !== 'ו' && known(plan, w.first) && has(plan.vowels, w.syl.cls);
      if (sub === 'last') return w.lastOk && known(plan, w.last);
      return spots(plan, w).length > 0;
    });
  }
  function letterOptions(answer, plan, sub, r) {
    var pool = plan.letters.filter(function (l) {
      if (l === answer || clash(answer, l)) return false;
      if (sub !== 'last' && has(FINALS, l)) return false;
      if (sub === 'first' && has(SOFT, l)) return false;
      return true;
    });
    var out = [], i;
    /* at the end of a word the final form is the answer and the ordinary form is the trap */
    if (FORM[answer] && known(plan, FORM[answer])) out.push(FORM[answer]);
    LOOK.forEach(function (g) {
      if (!has(g, answer)) return;
      var twins = shuffle(g.filter(function (l) { return has(pool, l) && out.indexOf(l) < 0; }), r);
      if (twins.length && out.length < 2) out.push(twins[0]);
    });
    shuffle(pool, r).forEach(function (l) { if (out.length < 3 && out.indexOf(l) < 0) out.push(l); });
    for (i = 0; out.length < 3 && i < ORDER.length; i++) {
      if (ORDER[i] !== answer && !clash(answer, ORDER[i]) && out.indexOf(ORDER[i]) < 0) out.push(ORDER[i]);
    }
    return shuffle([answer].concat(out.slice(0, 3)), r);
  }
  /* letter + vowel sign, written the way it stands at the start of a word */
  function make(c, cls, like) {
    if (cls === like.cls) return c + like.tail;
    if (cls === 'O') return c + 'ו' + HOLAM;
    if (cls === 'U') return c + 'ו' + DAGESH;
    return c + (cls === 'A' ? PATAH : cls === 'I' ? HIRIQ : SEGOL);
  }
  function opening(u) { return has('גדת', u) ? u + DAGESH : u; }
  function sylOptions(w, plan, sub, r) {
    var c = bare(w.cl[0]), y = w.syl, out = [y.text], i;
    var others = shuffle(plan.vowels.filter(function (v) { return v !== y.cls; }), r);
    if (sub === 'nikud') {
      others.forEach(function (v) { if (out.length < 4) out.push(make(c, v, y)); });
    } else {
      var cons = shuffle(plan.letters.filter(function (l) {
        return l !== w.first && l !== 'ו' && !clash(w.first, l) && !has(FINALS, l) && !has(SOFT, l);
      }), r).map(opening);
      /* one trap differs only in the sign, one only in the letter, one in both */
      if (others.length) out.push(make(c, others[0], y));
      if (cons.length) out.push(make(cons[0], y.cls, y));
      if (cons.length > 1 && others.length) out.push(make(cons[1], others[others.length - 1], y));
      for (i = 1; out.length < 4 && i < cons.length; i++) out.push(make(cons[i], y.cls, y));
    }
    out = uniq(out);
    /* fill up with signs the child already knows first */
    for (i = 0; cons && out.length < 4 && i < cons.length; i++) { var s0 = make(cons[i], others[0] || y.cls, y); if (out.indexOf(s0) < 0) out.push(s0); }
    for (i = 0; out.length < 4 && i < CLASSES.length; i++) {
      var s = make(c, CLASSES[i], y);
      if (CLASSES[i] !== y.cls && out.indexOf(s) < 0) out.push(s);
    }
    return shuffle(out.slice(0, 4), r);
  }
  function build(w, sub, plan, r, at) {
    var cl = w.cl, n = cl.length, t = { kind: 'letter', sub: sub, word: w.word, emoji: w.emoji, key: sub + ':' + w.word }, i;
    if (sub === 'syllable' || sub === 'nikud') {
      t.answer = w.syl.text; t.fill = w.syl.text; t.before = ''; t.after = join(cl, w.syl.n, n);
      t.options = sylOptions(w, plan, sub, r);
      t.stat = SOUND[w.syl.cls];
      t.combo = '@' + unit(cl[0]) + w.syl.cls; /* letter + vowel sound, for the parents' table */
      t.say = NAME[w.first] + ' ' + SIGN_NAME[w.syl.sign];
      return t;
    }
    i = sub === 'first' ? 0 : (sub === 'last' ? n - 1 : (at != null ? at : pickOne(spots(plan, w), r)));
    t.answer = unit(cl[i]); t.fill = cl[i].s; t.before = join(cl, 0, i); t.after = join(cl, i + 1, n);
    t.options = letterOptions(t.answer, plan, sub, r);
    t.stat = t.answer; t.say = NAME[t.answer];
    if (sub === 'missing') t.key += ':' + i;
    return t;
  }
  function letterTask(plan, recent, r) {
    var subs = plan.subs, sub = (plan.fresh && r() < 0.35) ? subs[subs.length - 1] : pickOne(subs, r);
    var list = wordsFor(plan, sub);
    if (!list.length) { sub = 'first'; list = wordsFor(plan, sub); }
    var unseen = list.filter(function (w) { return recent.indexOf(sub + ':' + w.word) < 0; });
    return build(pickOne(unseen.length ? unseen : list, r), sub, plan, r);
  }
  /* bring back a letter or a vowel sound the child got wrong */
  function letterFor(stat, plan, recent, r) {
    var syl = isSyl(stat), tries = shuffle(plan.subs.filter(function (s) {
      return (s === 'syllable' || s === 'nikud') === syl;
    }), r), k, sub, list;
    for (k = 0; k < tries.length; k++) {
      sub = tries[k];
      list = wordsFor(plan, sub).filter(function (w) {
        if (syl) return SOUND[w.syl.cls] === stat;
        if (sub === 'first') return w.first === stat;
        if (sub === 'last') return w.last === stat;
        return spots(plan, w).some(function (i) { return unit(w.cl[i]) === stat; });
      });
      if (list.length) break;
    }
    if (!list || !list.length) return null;
    var unseen = list.filter(function (w) { return recent.indexOf(sub + ':' + w.word) < 0; });
    var w = pickOne(unseen.length ? unseen : list, r);
    if (sub !== 'missing') return build(w, sub, plan, r);
    return build(w, sub, plan, r, pickOne(spots(plan, w).filter(function (i) { return unit(w.cl[i]) === stat; }), r));
  }
  function nextTask(plan, recent, kinds, r, trouble, lastStats) {
    var kind, n = kinds.length, t, i, M = LogicRu;
    if (n >= 2 && kinds[n - 1] === kinds[n - 2]) kind = kinds[n - 1] === 'math' ? 'letter' : 'math';
    else kind = r() < 0.5 ? 'math' : 'letter';
    var pool = (trouble || []).filter(function (s) {
      return (/\d/.test(s) ? 'math' : 'letter') === kind && (lastStats || []).indexOf(s) < 0;
    });
    if (pool.length && r() < 0.35) {
      t = kind === 'math' ? M.mathFromKey(pickOne(pool, r), plan.max, r) : letterFor(pickOne(pool, r), plan, recent, r);
      if (t) return t;
    }
    for (i = 0; i < 30; i++) {
      t = kind === 'math' ? M.mathTask(plan.max, r) : letterTask(plan, recent, r);
      if (recent.indexOf(t.key) < 0) break;
    }
    return t;
  }
  function anchor(letter) {
    var best = null;
    WORDS.forEach(function (w) { if (w.first === letter && (!best || w.word.length < best.length)) best = w.word; });
    return best;
  }
  return { WORDS: WORDS, ORDER: ORDER, SYL: SYL, NAME: NAME, SIGN_NAME: SIGN_NAME, isSyl: isSyl, levelPlan: levelPlan, anchor: anchor,
    letterTask: letterTask, letterFor: letterFor, wordsFor: wordsFor, nextTask: nextTask, clash: clash };
})();
