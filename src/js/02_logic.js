
/* Task generation: pure functions, no DOM.
   Reading follows the sound analytic-synthetic method: letters are introduced in Zhukova's
   order (by frequency and ease of pronunciation, not alphabetically), and the unit of reading
   is the open syllable. Counting follows the school sequence: number bonds within ten first,
   then completing to ten, then crossing the ten. */
var LogicRu = (function () {
  /* [word, picture, first syllable when it is a clean consonant+vowel] */
  var WORDS = [
    ['АРБУЗ', '🍉'], ['АВТОБУС', '🚌'], ['АНАНАС', '🍍'], ['АКУЛА', '🦈'],
    ['УТКА', '🦆'], ['УЛИТКА', '🐌'], ['УХО', '👂'],
    ['ОБЕЗЬЯНА', '🐵'], ['ОГУРЕЦ', '🥒'], ['ОЧКИ', '👓'], ['ОБЛАКО', '☁️'], ['ОСЬМИНОГ', '🐙'],
    ['МЯЧ', '⚽'], ['МАШИНА', '🚗', 'МА'], ['МЕДВЕДЬ', '🐻'], ['МОРКОВЬ', '🥕'], ['МЫШЬ', '🐭'],
    ['МОРЕ', '🌊', 'МО'], ['МОЛОКО', '🥛', 'МО'], ['МОРОЖЕНОЕ', '🍦', 'МО'],
    ['СОЛНЦЕ', '☀️'], ['СЛОН', '🐘'], ['СОВА', '🦉', 'СО'], ['СОБАКА', '🐶', 'СО'],
    ['САМОЛЁТ', '✈️', 'СА'], ['СЫР', '🧀'], ['САМОКАТ', '🛴', 'СА'],
    ['ХЛЕБ', '🍞'], ['ХОМЯК', '🐹', 'ХО'],
    ['РЫБА', '🐟', 'РЫ'], ['РАКЕТА', '🚀', 'РА'], ['РОЗА', '🌹', 'РО'], ['РАДУГА', '🌈', 'РА'],
    ['РОБОТ', '🤖', 'РО'], ['РУКА', '✋', 'РУ'],
    ['ШАР', '🎈'], ['ШОКОЛАД', '🍫', 'ШО'], ['ШУБА', '🧥', 'ШУ'],
    ['ЛИСА', '🦊', 'ЛИ'], ['ЛИМОН', '🍋', 'ЛИ'], ['ЛУНА', '🌙', 'ЛУ'], ['ЛЕВ', '🦁'],
    ['ЛЯГУШКА', '🐸', 'ЛЯ'], ['ЛОШАДЬ', '🐴', 'ЛО'], ['ЛОЖКА', '🥄'], ['ЛИНЕЙКА', '📏', 'ЛИ'],
    ['НОС', '👃'], ['НОСКИ', '🧦', 'НО'], ['НОЖНИЦЫ', '✂️'], ['НОГА', '🦵', 'НО'], ['НОТА', '🎵', 'НО'],
    ['КОТ', '🐱'], ['КЛЮЧ', '🔑'], ['КОРОВА', '🐄', 'КО'], ['КИТ', '🐳'], ['КНИГА', '📖'],
    ['КОНФЕТА', '🍬'], ['КОЗА', '🐐', 'КО'], ['КАША', '🍲', 'КА'], ['КИНО', '🎬', 'КИ'],
    ['КАРАНДАШ', '✏️', 'КА'], ['КОРАБЛЬ', '🚢', 'КО'],
    ['ТИГР', '🐯'], ['ТОРТ', '🎂'], ['ТЕЛЕФОН', '📱', 'ТЕ'], ['ТРАКТОР', '🚜'], ['ТЫКВА', '🎃'],
    ['ТЕТРАДЬ', '📓', 'ТЕ'],
    ['ПЧЕЛА', '🐝'], ['ПОМИДОР', '🍅', 'ПО'], ['ПИНГВИН', '🐧'], ['ПОЕЗД', '🚂', 'ПО'],
    ['ПИЦЦА', '🍕'], ['ПОДАРОК', '🎁', 'ПО'], ['ПАУК', '🕷️', 'ПА'], ['ПЕТУХ', '🐓', 'ПЕ'],
    ['ПИРОГ', '🥧', 'ПИ'], ['ПОПУГАЙ', '🦜', 'ПО'], ['ПЕЧЕНЬЕ', '🍪', 'ПЕ'],
    ['ЗОНТ', '☂️'], ['ЗЕБРА', '🦓', 'ЗЕ'], ['ЗВЕЗДА', '⭐'], ['ЗАМОК', '🏰', 'ЗА'],
    ['ГРИБ', '🍄'], ['ГИТАРА', '🎸', 'ГИ'], ['ГРУША', '🍐'], ['ГОРА', '⛰️', 'ГО'],
    ['ГАЗЕТА', '📰', 'ГА'], ['ГОЛУБЬ', '🕊️', 'ГО'],
    ['ВИНОГРАД', '🍇', 'ВИ'], ['ВОЛК', '🐺'], ['ВЕЛОСИПЕД', '🚲', 'ВЕ'], ['ВОДА', '💧', 'ВО'],
    ['ВЕСЫ', '⚖️', 'ВЕ'], ['ВИШНЯ', '🍒'],
    ['ДОМ', '🏠'], ['ДЕРЕВО', '🌳', 'ДЕ'], ['ДЕЛЬФИН', '🐬'], ['ДОРОГА', '🛣️', 'ДО'],
    ['БАНАН', '🍌', 'БА'], ['БАБОЧКА', '🦋', 'БА'], ['БАРАБАН', '🥁', 'БА'], ['БАРАН', '🐏', 'БА'],
    ['БАКЛАЖАН', '🍆', 'БА'],
    ['ЖИРАФ', '🦒', 'ЖИ'],
    ['ЯБЛОКО', '🍎'], ['ЯЙЦО', '🥚'], ['ЯКОРЬ', '⚓'], ['ЯЩЕРИЦА', '🦎'],
    ['ЁЖ', '🦔'], ['ЁЛКА', '🎄'],
    ['ЧЕРЕПАХА', '🐢', 'ЧЕ'], ['ЧАСЫ', '⏰', 'ЧА'], ['ЧАШКА', '☕'],
    ['ЦВЕТОК', '🌼'], ['ЦЫПЛЁНОК', '🐥'],
    ['ФЛАГ', '🚩'], ['ФОНАРИК', '🔦', 'ФО'], ['ФУТБОЛКА', '👕']
  ];
  /* Zhukova's order of letters, kept to those that start a word in the set above */
  var ORDER = 'АУОМСХРШЛНКТПЗГВДБЖЯЁЧЦФ'.split('');
  var VOWELS = 'АОУЫИЕЯЁЮЭ'.split('');
  var SOFT = { 'Ь': 1, 'Ъ': 1, 'Й': 1 };
  /* how many letters and which letter tasks each level uses */
  var LETTER_COUNT = [10, 14, 18, 21, 24];
  var SUBS = ['first', 'syllable', 'last', 'missing'];
  var SUB_COUNT = [1, 2, 3, 4, 4];

  function rnd(n, r) { return Math.floor(r() * n); }
  function pickOne(a, r) { return a[rnd(a.length, r)]; }
  function shuffle(a, r) {
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1, r), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function uniq(list) { return list.filter(function (v, i) { return list.indexOf(v) === i; }); }

  function levelPlan(level) {
    var i = Math.max(0, Math.min(LETTER_COUNT.length - 1, (level | 0) - 1));
    return { level: i + 1, max: 10 + 5 * i, letters: ORDER.slice(0, LETTER_COUNT[i]), subs: SUBS.slice(0, SUB_COUNT[i]),
      fresh: i > 0 && SUB_COUNT[i] > SUB_COUNT[i - 1] };
  }

  /* ---------- counting ---------- */
  function crosses(a, sum) { return Math.floor(a / 10) !== Math.floor(sum / 10); }
  /* every a+b with the sum in [lo,hi], and every a−b with the minuend in [lo,hi] */
  function addPairs(lo, hi) {
    var out = [], s, a;
    for (s = lo; s <= hi; s++) for (a = 1; a < s; a++) out.push([a, s - a]);
    return out;
  }
  function subPairs(lo, hi) {
    var out = [], m, b;
    for (m = lo; m <= hi; m++) for (b = 1; b <= m; b++) out.push([m, b]);
    return out;
  }
  function choosePairs(all, tests, r) {
    for (var i = 0; i < tests.length; i++) {
      var ok = all.filter(tests[i]);
      if (ok.length) return pickOne(ok, r);
    }
    return pickOne(all, r);
  }
  function mathTask(max, r) {
    var add = r() < 0.5, p;
    if (max <= 10) {
      /* number bonds within ten; a quarter of the sums make exactly ten */
      if (add) {
        p = choosePairs(addPairs(2, 10), r() < 0.25
          ? [function (q) { return q[0] + q[1] === 10; }]
          : [function (q) { return q[0] > 1 && q[1] > 1; }], r);
      } else {
        p = choosePairs(subPairs(2, 10), [function (q) { return q[1] > 1 && q[0] - q[1] > 0; }], r);
      }
    } else if (r() < 0.65) {
      /* the level's new band: prefer crossing the ten with single digits */
      var lo = max - 4;
      if (add) {
        p = choosePairs(addPairs(lo, max), [
          function (q) { return q[0] <= 9 && q[1] <= 9 && crosses(q[0], q[0] + q[1]); },
          function (q) { return crosses(q[0], q[0] + q[1]) && q[1] <= 9; },
          function (q) { return q[1] <= 9 && q[1] > 1; }
        ], r);
      } else {
        p = choosePairs(subPairs(lo, max), [
          function (q) { return q[1] <= 9 && q[0] % 10 < q[1]; },
          function (q) { return q[1] <= 9 && q[1] > 1; }
        ], r);
      }
    } else {
      return mathTask(10, r); /* keep the earlier range alive */
    }
    return add ? mathBuild(p[0], p[1], true, max, r) : mathBuild(p[0], p[1], false, max, r);
  }
  /* Rebuild a known example, e.g. "3+4", so a troublesome one can come back. */
  function mathFromKey(key, max, r) {
    var m = /^(\d+)([+−])(\d+)$/.exec(key);
    if (!m) return null;
    var a = +m[1], b = +m[3], add = m[2] === '+';
    if (a < 1 || b < 1 || (add ? a + b > max : (a > max || b > a))) return null;
    return mathBuild(a, b, add, max, r);
  }
  function mathBuild(a, b, add, max, r) {
    var ans = add ? a + b : a - b, slip = add ? Math.abs(a - b) : a + b;
    /* a sum is never 0, so 0 among the answers to an addition is no real choice; wrong answers stay close to the answer */
    function ok(v) { return v >= (add ? 1 : 0) && v <= max && v !== ans && Math.abs(v - ans) <= (crossTen ? 10 : 4); }
    var crossTen = add ? crosses(a, ans) : crosses(ans, a);
    /* the usual slips: one off from counting on fingers, ten off from the crossing, the other operation */
    var near = shuffle(uniq([ans - 1, ans + 1, ans - 2, ans + 2].filter(ok)), r);
    var far = shuffle(uniq((crossTen ? [ans - 10, ans + 10] : []).concat([ans - 3, ans + 3, slip]).filter(ok)), r)
      .filter(function (v) { return near.indexOf(v) < 0; });
    var wrong = near.slice(0, 2);
    if (far.length) wrong.push(far[0]);
    var rest = near.slice(2).concat(far.slice(1));
    while (wrong.length < 3 && rest.length) wrong.push(rest.shift());
    for (var d = 3; wrong.length < 3 && d <= max; d++) [ans + d, ans - d].forEach(function (n) {
      if (wrong.length < 3 && n >= (add ? 1 : 0) && n <= max && n !== ans && wrong.indexOf(n) < 0) wrong.push(n);
    });
    var op = add ? '+' : '−';
    return {
      kind: 'math', a: a, b: b, op: op, answer: String(ans),
      options: shuffle([ans].concat(wrong.slice(0, 3)), r).map(String),
      key: a + op + b, stat: a + op + b
    };
  }

  /* ---------- reading ---------- */
  function known(plan, l) { return plan.letters.indexOf(l) >= 0; }
  function wordsFor(plan, sub) {
    return WORDS.filter(function (w) {
      var s = w[0];
      if (sub === 'first') return known(plan, s.charAt(0));
      if (sub === 'syllable') return !!w[2] && known(plan, s.charAt(0));
      if (sub === 'last') return known(plan, s.charAt(s.length - 1));
      return gaps(plan, s).length > 0;
    });
  }
  /* positions inside a word that may be hidden: not the first or last letter, and a known letter */
  function gaps(plan, s) {
    var out = [], i;
    for (i = 1; i < s.length - 1; i++) if (!SOFT[s.charAt(i)] && known(plan, s.charAt(i))) out.push(i);
    return out;
  }
  function letterOptions(answer, plan, r) {
    var pool = plan.letters.filter(function (l) { return l !== answer; });
    var vowel = VOWELS.indexOf(answer) >= 0;
    /* mix in a letter of the same kind, so the choice is not vowel against consonants */
    var same = pool.filter(function (l) { return (VOWELS.indexOf(l) >= 0) === vowel; });
    var others = shuffle(same.slice(), r).slice(0, 3);
    shuffle(pool, r).forEach(function (l) { if (others.length < 3 && others.indexOf(l) < 0) others.push(l); });
    return shuffle([answer].concat(others), r);
  }
  function syllableOptions(syl, plan, r) {
    var c = syl.charAt(0), v = syl.charAt(1), out = [syl], i, s;
    var allSyl = uniq(WORDS.map(function (w) { return w[2]; }).filter(Boolean));
    var cons = plan.letters.filter(function (l) { return VOWELS.indexOf(l) < 0; });
    /* same consonant, other vowel — then same vowel, other consonant */
    var sameC = shuffle(allSyl.filter(function (x) { return x.charAt(0) === c && x !== syl; }), r);
    var sameV = shuffle(allSyl.filter(function (x) { return x.charAt(1) === v && x.charAt(0) !== c && cons.indexOf(x.charAt(0)) >= 0; }), r);
    if (sameC.length) out.push(sameC[0]);
    if (sameV.length) out.push(sameV[0]);
    for (i = 0; i < sameC.length && out.length < 3; i++) if (out.indexOf(sameC[i]) < 0) out.push(sameC[i]);
    for (i = 0; i < sameV.length && out.length < 4; i++) if (out.indexOf(sameV[i]) < 0) out.push(sameV[i]);
    var rest = shuffle(allSyl.filter(function (x) { return cons.indexOf(x.charAt(0)) >= 0; }), r);
    for (i = 0; i < rest.length && out.length < 4; i++) if (out.indexOf(rest[i]) < 0) out.push(rest[i]);
    for (i = 0; out.length < 4; i++) { s = c + VOWELS[i % VOWELS.length]; if (out.indexOf(s) < 0) out.push(s); }
    return shuffle(out.slice(0, 4), r);
  }
  function letterBuild(w, sub, plan, r) {
    var s = w[0], t = { kind: 'letter', sub: sub, word: s, emoji: w[1], key: sub + ':' + s };
    if (sub === 'syllable') {
      t.answer = w[2]; t.before = ''; t.after = s.slice(w[2].length);
      t.options = syllableOptions(w[2], plan, r);
    } else {
      var i = sub === 'first' ? 0 : (sub === 'last' ? s.length - 1 : pickOne(gaps(plan, s), r));
      t.answer = s.charAt(i); t.before = s.slice(0, i); t.after = s.slice(i + 1);
      t.options = letterOptions(t.answer, plan, r);
      if (sub === 'missing') t.key += ':' + i;
    }
    t.stat = t.answer;
    return t;
  }
  function letterTask(plan, recent, r) {
    /* the newest kind of task comes up about half the time */
    /* a level that brings in a new kind of task leans on it; the last level mixes them evenly */
    var subs = plan.subs, sub = (plan.fresh && r() < 0.35) ? subs[subs.length - 1] : pickOne(subs, r);
    var list = wordsFor(plan, sub);
    if (!list.length) { sub = 'first'; list = wordsFor(plan, sub); }
    var unseen = list.filter(function (w) { return recent.indexOf(sub + ':' + w[0]) < 0; });
    return letterBuild(pickOne(unseen.length ? unseen : list, r), sub, plan, r);
  }
  /* bring back a letter or a syllable the child got wrong */
  function letterFor(stat, plan, recent, r) {
    var syl = stat.length > 1;
    var subs = plan.subs.filter(function (s) { return (s === 'syllable') === syl; });
    if (!subs.length) return null;
    var sub = pickOne(subs, r);
    var list = wordsFor(plan, sub).filter(function (w) {
      var s = w[0];
      if (sub === 'syllable') return w[2] === stat;
      if (sub === 'first') return s.charAt(0) === stat;
      if (sub === 'last') return s.charAt(s.length - 1) === stat;
      return gaps(plan, s).some(function (i) { return s.charAt(i) === stat; });
    });
    if (!list.length) return null;
    var unseen = list.filter(function (w) { return recent.indexOf(sub + ':' + w[0]) < 0; });
    var w = pickOne(unseen.length ? unseen : list, r);
    if (sub !== 'missing') return letterBuild(w, sub, plan, r);
    var spots = gaps(plan, w[0]).filter(function (i) { return w[0].charAt(i) === stat; });
    var t = letterBuild(w, sub, plan, r), i = pickOne(spots, r);
    t.answer = stat; t.before = w[0].slice(0, i); t.after = w[0].slice(i + 1);
    t.options = letterOptions(stat, plan, r); t.stat = stat; t.key = 'missing:' + w[0] + ':' + i;
    return t;
  }

  /* Mixed stream: never three of one kind in a row, no recent repeats.
     About a third of the time a troublesome example, letter or syllable comes back. */
  function nextTask(plan, recent, kinds, r, trouble, lastStats) {
    var kind, n = kinds.length, t, i;
    if (n >= 2 && kinds[n - 1] === kinds[n - 2]) kind = kinds[n - 1] === 'math' ? 'letter' : 'math';
    else kind = r() < 0.5 ? 'math' : 'letter';
    var pool = (trouble || []).filter(function (s) {
      return (/\d/.test(s) ? 'math' : 'letter') === kind && (lastStats || []).indexOf(s) < 0;
    });
    if (pool.length && r() < 0.35) {
      t = kind === 'math' ? mathFromKey(pickOne(pool, r), plan.max, r) : letterFor(pickOne(pool, r), plan, recent, r);
      if (t) return t;
    }
    for (i = 0; i < 30; i++) {
      t = kind === 'math' ? mathTask(plan.max, r) : letterTask(plan, recent, r);
      if (recent.indexOf(t.key) < 0) break;
    }
    return t;
  }

  /* a short familiar word for a letter, so its sound is heard inside a word */
  function anchor(letter) {
    var best = null;
    WORDS.forEach(function (w) {
      if (w[0].charAt(0) === letter && (!best || w[0].length < best.length)) best = w[0];
    });
    return best;
  }

  return { WORDS: WORDS, ORDER: ORDER, VOWELS: VOWELS, levelPlan: levelPlan, anchor: anchor,
    SYL: uniq(WORDS.map(function (w) { return w[2]; }).filter(Boolean)).sort(),
    isSyl: function (stat) { return stat.length > 1; },
    mathTask: mathTask, mathFromKey: mathFromKey, letterTask: letterTask, letterFor: letterFor,
    wordsFor: wordsFor, nextTask: nextTask };
})();
if (typeof module !== 'undefined') module.exports = LogicRu;
