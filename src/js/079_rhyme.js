/* "Find the rhyme" (3.18): pictures stand on the left and on the right, some of them make pairs whose names rhyme. A tap on a picture says its
   name; a line drawn from a picture to one on the other side ties the two with a rope when the names rhyme, and falls when they do not.
   The words of the two languages are sets of their own, nothing is translated.
   Rhyme.next(rec, lang, stage, has) chooses the pictures, Rhyme.open(o) shows them, Rhyme.note(rec, stage, res) writes the result down. */
var Rhyme = (function () {
  'use strict';

  /* ---------- the words ----------
     Every line is one rhyme: [vowel, sounds near, words]. All words of a line rhyme with each other, and with no word of another line.
     vowel — the stressed one: the first steps never show two rhymes with the same vowel, the last ones do it on purpose.
     sounds near — one mark or two; lines with the same mark are never on the screen together: their ends are so much alike ("кровать" and "самокат")
     that a child who joins them would be right in its own way.
     A word: "самок|ат 🛴" — the part after the line is what rhymes, then its picture: one of WORD_PIC or, a Latin name, of art/rhymes.json.
     A word whose picture is not there yet simply waits. */
  var WORDS = {
    ru: [
      ['а', 'ат', 'самок|ат 🛴, шокол|ад 🍫, виногр|ад 🍇'],
      ['а', 'ат', 'тетр|адь 📓, кров|ать 🛏️'],
      ['а', 'ан', 'бан|ан 🍌, бараб|ан 🥁, бар|ан 🐏, баклаж|ан 🍆, див|ан sofa, фонт|ан fountain'],
      ['а', 'ак', 'хом|як 🐹, фл|аг 🚩, рюкз|ак 🎒, ма|як lighthouse'],
      ['а', 'ач', 'м|яч ⚽, вр|ач 🩺'],
      ['а', 'ас', 'анан|ас 🍍, гл|аз 👁️'],
      ['а', 'ай', 'попуг|ай 🦜, ч|ай 🍵, трамв|ай tram'],
      ['а', 'аф', 'жир|аф 🦒, шк|аф wardrobe'],
      ['а', 'ач', 'каранд|аш ✏️, шал|аш hut'],
      ['а', 'а!', 'во|да 💧, звез|да ⭐'],
      ['а', 'а!', 'пче|ла 🐝, мет|ла broom, пи|ла saw, ю|ла top, стре|ла arrow'],
      ['а', 'а!', 'ко|за 🐐, стреко|за dragonfly'],
      ['а', 'а!', 'го|ра ⛰️, но|ра burrow'],
      ['а', 'ик', 'фон|арик 🔦, ш|арик 🎈'],
      ['а', 'тка', 'пал|атка ⛺, лош|адка 🐴, шокол|адка 🍫'],
      ['а', 'шка', 'ч|ашка ☕, ром|ашка 🌼, руб|ашка shirt'],
      ['а', 'апа', 'шл|япа 🎩, л|апа paw'],
      ['о', 'от', 'к|от 🐱, самол|ёт ✈️, вертол|ёт 🚁, бегем|от 🦛, л|ёд 🧊, м|ёд 🍯'],
      ['о', 'он', 'сл|он 🐘, лим|он 🍋, телеф|он 📱'],
      ['о', 'он', 'д|ом 🏠, гн|ом gnome'],
      ['о', 'от', 'осьмин|ог 🐙, пир|ог 🥧, цвет|ок 🌼, с|ок 🥤, носор|ог rhino'],
      ['о', 'ор', 'помид|ор 🍅, кост|ёр 🔥, мухом|ор 🍄, заб|ор fence, светоф|ор lights, ков|ёр rug'],
      ['о', 'ос', 'н|ос 👃, паров|оз 🚂, пылес|ос vacuum'],
      ['о', 'ос', '|ёж 🦔, н|ож 🔪'],
      ['о', 'ос', 'м|ост 🌉, хв|ост tail'],
      ['о', 'ол', 'ор|ёл 🦅, ст|ол table, ос|ёл donkey'],
      ['о', 'ол', 'кор|оль 🤴, с|оль salt'],
      ['о', 'о!', 'яй|цо 🥚, коль|цо 💍'],
      ['о', 'о!', 'ки|но 🎬, ок|но 🪟'],
      ['о', 'лка', '|ёлка 🎄, футб|олка 👕'],
      ['о', 'шка', 'л|ожка 🥄, матр|ёшка matryoshka, карт|ошка potato'],
      ['о', 'тка', 'л|одка ⛵, щ|ётка toothbrush'],
      ['о', 'от', 'цыпл|ёнок 🐥, порос|ёнок 🐷, тел|ёнок calf'],
      ['о', 'он', 'кор|она 👑, вор|она crow'],
      ['о', 'ова', 'кор|ова 🐄, подк|ова horseshoe'],
      ['о', 'ова', 'р|оза 🌹, бер|ёза birch'],
      ['и', 'ин', 'пингв|ин 🐧, апельс|ин 🍊, дельф|ин 🐬, павл|ин 🦚'],
      ['и', 'ин', 'маш|ина 🚗, корз|ина 🧺'],
      ['и', 'ит', 'к|ит 🐳, щ|ит shield, магн|ит magnet'],
      ['и', 'ица', 'п|ицца 🍕, пт|ица 🐦'],
      ['и', 'шка ыш', 'м|ишка 🧸, кн|ижка 📖, март|ышка 🐒, м|ышка 🐭, ш|ишка cone'],
      ['и', 'ыш', 'м|ышь 🐭, мал|ыш 👶'],
      ['и', 'ипка', 'скр|ипка 🎻, р|ыбка 🐟, ул|ыбка 👄'],
      ['и', 'лка', 'в|илка 🍴, коп|илка piggybank'],
      ['и', 'тка', 'ул|итка 🐌, кал|итка gate'],
      ['и', 'ы!', 'ве|сы ⚖️, ча|сы ⏰'],
      ['у', 'ук', 'па|ук 🕷️, л|ук 🧅, ж|ук beetle, сунд|ук chest'],
      ['у', 'уб ик', 'к|убик 🎲, з|убик 🦷'],
      ['у', 'уб', 'з|уб 🦷, д|уб oak'],
      ['у', 'уха', '|ухо 👂, м|уха 🪰'],
      ['у', 'шка', 'ляг|ушка 🐸, под|ушка pillow'],
      ['у', 'тка', '|утка 🦆, д|удка pipe, б|удка kennel'],
      ['е', 'ета', 'рак|ета 🚀, конф|ета 🍬, газ|ета 📰, ком|ета comet'],
      ['е', 'ета', 'велосип|ед 🚲, бук|ет 💐'],
      ['е', 'ечка', 'ов|ечка 🐑, св|ечка 🕯️, п|ечка stove'],
      ['е', 'лка', 'тар|елка 🍽️, б|елка squirrel'],
      ['е', 'ейка', 'лин|ейка 📏, л|ейка wateringcan, скам|ейка bench'],
      ['е', 'ейка', 'мурав|ей 🐜, вороб|ей sparrow'],
      ['е', 'ец', 'огур|ец 🥒, леден|ец lollipop']
    ],
    he: [
      ['A', 'al', 'שׁוּ|עָל 🦊, גָּ|מָל 🐫, בָּ|צָל 🧅, |סַל 🧺, מִגְ|דָּל tower, סַפְ|סָל bench'],
      ['A', 'as', 'אֲנָ|נָס 🍍, אַ|גָּס 🍐, פָּ|נָס 🔦, טַ|וָּס 🦚'],
      ['A', 'as', 'נָ|חָשׁ 🐍, |דְּבַשׁ 🍯'],
      ['A', 'av', 'כּוֹ|כָב ⭐, חָ|לָב 🥛, |צָב 🐢, אַרְ|נָב hare, זָ|נָב tail'],
      ['A', 'av', '|אַף 👃, |כַּף 🥄, קַרְ|נַף rhino'],
      ['A', 'an', 'עָ|נָן ☁️, לִוְיָ|תָן 🐳, לֵי|צָן 🤡, דֻּבְדְּ|בָן 🍒, שֻׁלְ|חָן table'],
      ['A', 'an', 'סֻ|לָּם 🪜, |יָם 🌊'],
      ['A', 'ar', '|הַר ⛰️, פַּרְ|פַּר 🦋, עַכְ|בָּר 🐭'],
      ['A', 'ak', 'מָ|רָק 🍲, מִזְ|רָק fountain'],
      ['A', 'ad', 'שׁוֹקוֹ|לָד 🍫, |יָד ✋'],
      ['A', 'ar', '|יַעַר 🌲, |שַׁעַר gate'],
      ['A', 'ay', '|בַּיִת 🏠, |זַיִת 🫒'],
      ['A', 'ay', '|מַיִם 💧, מִשְׁקָ|פַיִם 👓, מִסְפָּ|רַיִם ✂️, גַּרְ|בַּיִם 🧦, אוֹפַ|נַּיִם 🚲, מֹאזְ|נַיִם ⚖️'],
      ['A', 'aat', 'דְּ|לַעַת 🎃, טַ|בַּעַת 💍'],
      ['A', 'a!', '|אַבָּא 👨, |סַבָּא grandpa'],
      ['A', 'a!', 'מַתָּ|נָה 🎁, יוֹ|נָה 🕊️, גְּבִי|נָה 🧀'],
      ['A', 'a!', 'שִׂמְ|לָה 👗, נְמָ|לָה 🐜, עֲגָ|לָה cart'],
      ['A', 'a!', 'סִי|רָה ⛵, פָּ|רָה 🐄, דְּבוֹ|רָה 🐝'],
      ['A', 'a!', 'גְּלִי|דָה 🍦, יַלְ|דָּה 👧'],
      ['A', 'a!', 'חֻלְ|צָה 👕, בֵּי|צָה 🥚'],
      ['A', 'a!', 'מִטְרִ|יָּה ☂️, פִּטְרִ|יָּה 🍄, סֻכָּרִ|יָּה 🍬, קֻבִּ|יָּה 🎲, חֲנֻכִּ|יָּה 🕎, עוּגִ|יָּה 🍪, עַגְבָנִ|יָּה 🍅, אֳנִ|יָּה 🚢'],
      ['O', 'on', 'בַּ|לּוֹן 🎈, שָׁ|עוֹן ⏰, לִי|מוֹן 🍋, חַ|לּוֹן 🪟, עִפָּ|רוֹן ✏️, מְלָפְ|פוֹן 🥒, פַּעֲ|מוֹן 🔔, אַרְ|מוֹן 🏰, עִ|תּוֹן 📰, אָ|רוֹן wardrobe, סְבִי|בוֹן top, אַ|לּוֹן oak'],
      ['O', 'of', '|קוֹף 🐒, |תֹּף 🥁'],
      ['O', 'or', 'צִ|פּוֹר 🐦, כִּ|נּוֹר 🎻, חֲ|מוֹר donkey, רַמְ|זוֹר lights, מַ|סּוֹר saw, מִגְדַּ|לּוֹר lighthouse'],
      ['O', 'os', 'מָ|טוֹס ✈️, |כּוֹס 🥤'],
      ['O', 'ol', 'תַּרְנְ|גוֹל 🐓, מִכְ|חוֹל brush'],
      ['U', 'ul', 'חָ|תוּל 🐱, שַׁבְּ|לוּל 🐌'],
      ['U', 'ur', 'כַּ|דּוּר ⚽, תַּ|נּוּר stove'],
      ['U', 'ax', 'תַּ|פּוּחַ 🍎, |רוּחַ 💨'],
      ['I', 'il', '|פִּיל 🐘, |טִיל 🚀, חָ|צִיל 🍆, מְ|עִיל 🧥, חָ|לִיל pipe'],
      ['I', 'in', 'תַּ|נִּין 🐊, סַ|כִּין 🔪, פִּינְגְּ|וִין 🐧'],
      ['I', 'ir', '|שִׁיר 🎵, חֲ|זִיר 🐷, |סִיר pot'],
      ['I', 'ish', 'כָּ|רִישׁ 🦈, עַכָּ|בִישׁ 🕷️'],
      ['I', 'ish', 'מְכוֹ|נִית 🚗, חִפּוּ|שִׁית ladybug, כָּ|רִית pillow, מַשָּׂ|אִית truck'],
      ['I', 'ax', 'אֲבַ|טִּיחַ 🍉, שָׁ|טִיחַ rug'],
      ['E', 'er', '|נֵר 🕯️, |זֵר 💐, נָ|מֵר 🐆, גָּ|דֵר fence'],
      ['E', 'ev', '|לֵב ❤️, |זְאֵב 🐺'],
      ['E', 'e!', 'קָ|פֶה ☕, רוֹ|פֵא 🩺'],
      ['E', 'es', '|עֵץ 🌳, |חֵץ arrow'],
      ['E', 'en', '|שֵׁן 🦷, |קֵן nest'],
      ['E', 'er', '|גֶּשֶׁר 🌉, |נֶשֶׁר 🦅'],
      ['E', 'egel', '|דֶּגֶל 🚩, |רֶגֶל 🦵, |עֵגֶל calf'],
      ['E', 'egel', '|דֶּקֶל palm, |שֶׁקֶל shekel'],
      ['E', 'ax', '|פֶּרַח 🌸, |קֶרַח 🧊'],
      ['E', 'ax', 'יָ|רֵחַ 🌙, מַפְ|תֵּחַ 🔑'],
      ['E', 'eset', '|קֶשֶׁת 🌈, מִבְ|רֶשֶׁת toothbrush']
    ]
  };
  /* two pictures a child may take for the same thing are never on the screen together */
  var ALIKE = [['☕', '🍵', '🥤', '🥛'], ['🐻', '🧸'], ['🌼', '🌸', '💐', '🌹'], ['🍫', '🍬', 'lollipop'], ['🦅', '🐦', '🕊️', '🐥', 'crow', 'sparrow'], ['🐑', '🐏', '🐐'], ['🌲', '🌳', '🎄', 'oak', 'birch'], ['🐵', '🐒'], ['👦', '👧', '👨', '👩'],
    ['🐄', 'calf'], ['🐴', 'donkey'], ['🐷', 'piggybank'], ['🦊', 'tail', 'squirrel'], ['🐱', 'paw'], ['beetle', 'ladybug'], ['🏠', 'kennel'], ['⛺', 'hut', 'burrow'], ['🏰', 'tower', 'lighthouse'], ['fence', 'gate'], ['🚗', 'truck'], ['🚂', 'tram'], ['🍲', 'pot'], ['💧', 'fountain'], ['✏️', 'brush']];

  var sets = {};
  /* -> [{ v, near, words: [{ word, head, tail, pic }] }] */
  function lines(lang) {
    lang = lang === 'he' ? 'he' : 'ru';
    if (!sets[lang]) sets[lang] = WORDS[lang].map(function (l, i) {
      return { id: lang + i, v: l[0], near: l[1].split(' '), words: l[2].split(', ').map(function (w) {
        var m = /^(.*)\|(\S+) (\S+)$/.exec(w);
        return { word: m[1] + m[2], head: m[1], tail: m[2], pic: m[3] };
      }) };
    });
    return sets[lang];
  }

  /* ---------- how it gets harder ----------
     Nobody picks a level: the age gives the first step, after that the child's own games move it.
     [pictures on a side, pairs that rhyme]. rec (kept in the child's record): l — the step, run — good games in a row, bad — hard ones in a row,
     g — games finished, m — wrong lines, seen — the last words. */
  var STEPS = [[2, 2], [3, 3], [4, 4], [4, 3], [4, 2]], FIRST = { 1: 0, 2: 1 }, UP = 2, DOWN = 2, KEEP = 40;
  function first(stage) { return FIRST[stage] === undefined ? 2 : FIRST[stage]; }
  function fix(rec, stage) {
    rec = rec && typeof rec === 'object' ? rec : {};
    if (typeof rec.l !== 'number' || rec.l < 0 || rec.l >= STEPS.length) rec.l = first(stage);
    ['run', 'bad', 'g', 'm'].forEach(function (k) { rec[k] = rec[k] | 0; });
    if (!Array.isArray(rec.seen)) rec.seen = [];
    return rec;
  }
  /* res: { miss, hints } of a game played to the end -> 1 (harder from now on), -1 (easier) or 0 */
  function note(rec, stage, res) {
    fix(rec, stage);
    var pairs = STEPS[rec.l][1], good = res.miss <= 1 && !res.hints, hard = res.hints > 1 || res.miss > pairs + 1;
    rec.g++; rec.m += res.miss;
    rec.run = good ? rec.run + 1 : 0; rec.bad = hard ? rec.bad + 1 : 0;
    if (rec.run >= UP && rec.l < STEPS.length - 1) { rec.l++; rec.run = rec.bad = 0; return 1; }
    if (rec.bad >= DOWN && rec.l > 0) { rec.l--; rec.run = rec.bad = 0; return -1; }
    return 0;
  }

  /* ---------- which pictures ---------- */
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function alike(a, b) { return a === b || ALIKE.some(function (s) { return s.indexOf(a) >= 0 && s.indexOf(b) >= 0; }); }
  /* one try: pairs lines give two words each, the pictures left over come one from a line; null when it did not work out */
  function deal(all, side, pairs, seen, r) {
    var took = [], near = {}, L = [], R = [];
    function off(q) { return q.near.some(function (m) { return near[m]; }); }
    function use(q) { q.near.forEach(function (m) { near[m] = 1; }); }
    function free(w) { return !took.some(function (t) { return alike(t.pic, w.pic); }); }
    function fresh(ws) { return shuffle(ws, r).sort(function (a, b) { return (seen.indexOf(a.word) >= 0) - (seen.indexOf(b.word) >= 0); }); }
    var order = shuffle(all, r), i, q, ws;
    for (i = 0; i < order.length && L.length < pairs; i++) {
      q = order[i]; if (off(q)) continue;
      ws = fresh(q.words.filter(free)); if (ws.length < 2 || alike(ws[0].pic, ws[1].pic)) continue;
      ws = shuffle(ws.slice(0, 2), r); use(q); took.push(ws[0], ws[1]);
      L.push({ w: ws[0], k: q.id, v: q.v, pair: true }); R.push({ w: ws[1], k: q.id, v: q.v, pair: true });
    }
    if (L.length < pairs) return null;
    for (; i < order.length && R.length < side; i++) {
      q = order[i]; if (off(q)) continue;
      ws = fresh(q.words.filter(free)); if (!ws.length) continue;
      use(q); took.push(ws[0]); (L.length < side ? L : R).push({ w: ws[0], k: q.id, v: q.v });
    }
    return R.length < side ? null : { left: shuffle(L, r), right: shuffle(R, r), pairs: pairs };
  }
  /* has(pic) — is there such a picture */
  function next(rec, lang, stage, has, r) {
    fix(rec, stage); r = r || Math.random;
    var st = STEPS[rec.l], all = lines(lang).map(function (q) { return { id: q.id, v: q.v, near: q.near, words: q.words.filter(function (w) { return has(w.pic); }) }; }), best = null, score = 0;
    for (var i = 0; i < 160; i++) {
      var d = deal(all, st[0], st[1], rec.seen, r); if (!d) continue;
      var on = d.left.concat(d.right), v = {}, n = 0;
      on.forEach(function (x) { v[x.v] = v[x.v] || {}; v[x.v][x.k] = 1; if (rec.seen.indexOf(x.w.word) >= 0) n += 0.4; });
      /* rhymes with the same vowel: none if possible at first, a few on the last steps */
      Object.keys(v).forEach(function (k) { n += (Object.keys(v[k]).length - 1) * (rec.l <= 1 ? 6 : rec.l === 2 ? 1 : -0.3); });
      if (!best || n < score) { best = d; score = n; }
    }
    var now = best.left.concat(best.right).map(function (x) { return x.w.word; });
    rec.seen = rec.seen.filter(function (w) { return now.indexOf(w) < 0; }).concat(now).slice(-KEEP);
    return best;
  }

  /* ---------- words ---------- */
  var SAY = {
    ru: { title: 'Найди рифму!', ask: 'Нажми на картинку и послушай слово.', draw: 'Найди слова, которые рифмуются, и соедини их верёвочкой.',
      what: 'Слова рифмуются, когда у них похожи концы. Вот так:', some: 'Рифма есть не у всех картинок.',
      yes: ['Это рифма!', 'Рифмуется!', 'Да, звучит похоже!'], no: 'Не рифмуется. Послушай ещё раз.', hint: 'Послушай, эти слова рифмуются:',
      done: 'Все рифмы найдены!', up: 'Здорово! Дальше будет чуть труднее.' },
    he: { title: 'מִצְאוּ אֶת הֶחָרוּז!', ask: 'לַחֲצוּ עַל תְּמוּנָה וְהַקְשִׁיבוּ לַמִּלָּה.', draw: 'מִצְאוּ מִלִּים שֶׁמִּתְחָרְזוֹת וְחַבְּרוּ אוֹתָן בְּחֶבֶל.',
      what: 'מִלִּים מִתְחָרְזוֹת כְּשֶׁהַסּוֹף שֶׁלָּהֶן נִשְׁמָע דּוֹמֶה. כָּכָה:', some: 'לֹא לְכָל תְּמוּנָה יֵשׁ חָרוּז.',
      yes: ['זֶה חָרוּז!', 'זֶה מִתְחָרֵז!', 'נָכוֹן, זֶה נִשְׁמָע דּוֹמֶה!'], no: 'זֶה לֹא מִתְחָרֵז. הַקְשִׁיבוּ שׁוּב.', hint: 'הַקְשִׁיבוּ, הַמִּלִּים הָאֵלֶּה מִתְחָרְזוֹת:',
      done: 'מָצָאתֶם אֶת כָּל הַחֲרוּזִים!', up: 'יֹפִי! עַכְשָׁו יִהְיֶה קְצָת יוֹתֵר קָשֶׁה.' }
  };
  /* what the narrator has to read: the phrases and every word, those without a picture yet too */
  function phrases(lang) { var out = [], S = SAY[lang === 'he' ? 'he' : 'ru']; Object.keys(S).forEach(function (k) { out = out.concat(S[k]); }); return out; }
  function words(lang) { var out = []; lines(lang).forEach(function (q) { q.words.forEach(function (w) { if (out.indexOf(w.word) < 0) out.push(w.word); }); }); return out; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------- the window ----------
     o: { puzzle (from next), lang, first (explain what a rhyme is), names — when the words are written under the pictures: 'always', 'tied' or 'never',
          pic(name) -> the address of a picture, backdrop(w, h) -> a canvas, reduce, voice(text or list), sound(name), listenIcon, listenLabel, closeLabel,
          nextLabel, stopLabel (a second button at the end), finish(res) -> {html, say, paint(card), up} once every rhyme is tied }
     -> a promise of { done, miss, hints, touched, more } */
  var IDLE = 18, HARD = 3, NS = 'http://www.w3.org/2000/svg', ROPES = [['#d9483b', '#8e231a'], ['#2f7fd0', '#174a82'], ['#2f9e57', '#155c30'], ['#e08a1e', '#8a4d08']];
  function open(o) {
    return new Promise(function (resolve) {
      var q = o.puzzle, side = q.left.length, S = SAY[o.lang === 'he' ? 'he' : 'ru'], he = o.lang === 'he', box = document.createElement('div');
      box.className = 'sc-box ry-box' + (o.reduce ? ' is-calm' : '');
      function card(x, i, right) {
        return '<button type="button" class="ry-card" data-side="' + (right ? 1 : 0) + '" data-i="' + i + '" aria-label="' + esc(x.w.word) + '"><img alt="" draggable="false" src="' + o.pic(x.w.pic) + '">' +
          '<span class="ry-word" dir="' + (he ? 'rtl' : 'ltr') + '">' + esc(x.w.head) + '<b>' + esc(x.w.tail) + '</b></span><i class="ry-peg"></i></button>';
      }
      box.innerHTML = '<div class="sc-win ry-win" role="dialog" aria-modal="true" aria-label="' + esc(S.title) + '">' +
        '<div class="sc-head"><button type="button" class="sc-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<p class="sc-title"><span>' + esc(S.title) + '</span><span class="ry-count" aria-hidden="true">' + new Array(q.pairs + 1).join('<i></i>') + '</span></p>' +
        '<button type="button" class="sc-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="sc-field ry-field' + (o.names === 'always' ? ' has-names' : '') + '" dir="ltr">' + q.left.map(function (x, i) { return card(x, i); }).join('') + q.right.map(function (x, i) { return card(x, i, true); }).join('') +
        '<svg class="ry-ropes" aria-hidden="true"></svg></div></div>';
      document.body.appendChild(box);
      var win = box.querySelector('.ry-win'), field = box.querySelector('.ry-field'), svg = box.querySelector('.ry-ropes'), cards = [];
      Array.prototype.forEach.call(box.querySelectorAll('.ry-card'), function (e) {
        var d = +e.getAttribute('data-side'), x = (d ? q.right : q.left)[+e.getAttribute('data-i')];
        cards.push({ el: e, side: d, i: +e.getAttribute('data-i'), k: x.k, w: x.w, pair: x.pair, heard: false, mate: null });
      });
      var drag = null, done = false, gone = false, timers = [], tick = 0, idle = 0, touched = false, miss = 0, row = 0, hints = 0, tied = 0, ropes = [], size = 0, flat = false;
      function later(f, ms) { timers.push(setTimeout(function () { if (!gone) f(); }, ms)); }
      function voice(t) { if (o.voice && t) o.voice(t); }
      function sound(k) { if (o.sound) o.sound(k); }

      /* ---------- layout; again when the window turns ---------- */
      function scenery() {
        var r = win.getBoundingClientRect(), c = o.backdrop && o.backdrop(Math.round(r.width), Math.round(r.height)), old = win.querySelector('.sc-back');
        if (!c) return;
        c.className = 'sc-back'; c.setAttribute('aria-hidden', 'true');
        if (old) win.replaceChild(c, old); else win.insertBefore(c, win.firstChild);
        win.classList.add('has-back');
      }
      function layout() {
        var fw = field.clientWidth, fh = field.clientHeight, gap = Math.max(8, Math.min(18, fh * 0.022));
        if (!fw || !fh) return;
        /* a phone lying on its side: one row above, the other below, the pictures come out bigger */
        var low = Math.floor(Math.min((fh - gap * 2 - Math.max(44, fh * 0.2)) / 2, (fw - gap * (side + 1)) / side, 230));
        size = Math.floor(Math.min((fh - gap * (side + 1)) / side, (fw - 24) * 0.345, 230));
        /* on a wide screen the two sides do not run away from each other */
        var mid = Math.min(fw - 2 * size - 24, Math.max(240, size * 2.6)), x0 = (fw - mid) / 2 - size, room = (fh - side * size) / (side + 1);
        flat = size < 100 && low > size * 1.15; field.classList.toggle('is-flat', flat);
        if (flat) size = low;
        var step = Math.min(size * 1.5, fw / side);
        cards.forEach(function (c) {
          c.x = flat ? fw / 2 + (c.i - (side - 1) / 2) * step - size / 2 : c.side ? x0 + size + mid : x0; c.y = flat ? c.side ? fh - gap - size : gap : room + c.i * (size + room);
          c.el.style.left = c.x + 'px'; c.el.style.top = c.y + 'px'; c.el.style.width = c.el.style.height = size + 'px'; c.el.style.fontSize = Math.max(12, size * 0.125) + 'px';
          c.px = flat ? c.x + size / 2 : c.side ? c.x : c.x + size; c.py = flat ? c.side ? c.y : c.y + size : c.y + size / 2;
        });
        svg.setAttribute('width', fw); svg.setAttribute('height', fh);
        ropes.forEach(function (r) { hang(r.g, r.a.px, r.a.py, r.b.px, r.b.py, 1); });
      }

      /* ---------- ropes ---------- */
      /* twisted: a dark line, a coloured one over it and light strokes across; it sags a little in the middle */
      function rope(n) {
        var g = document.createElementNS(NS, 'g'), c = ROPES[n % ROPES.length];
        [['ry-r1', c[1]], ['ry-r2', c[0]], ['ry-r3', '#fff']].forEach(function (p) { var e = document.createElementNS(NS, 'path'); e.setAttribute('class', p[0]); e.setAttribute('stroke', p[1]); g.appendChild(e); });
        svg.appendChild(g); return g;
      }
      function hang(g, x1, y1, x2, y2, tight) {
        var sag = Math.min(46, Math.hypot(x2 - x1, y2 - y1) * (tight ? 0.09 : 0.16)) * (flat ? 0.3 : 1), d = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + ((y1 + y2) / 2 + sag * 2).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
        Array.prototype.forEach.call(g.childNodes, function (p) { p.setAttribute('d', d); });
      }
      function fall(g) { g.setAttribute('class', 'is-loose'); setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, o.reduce ? 0 : 420); }

      /* ---------- finger and mouse ---------- */
      function at(e) { var r = field.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      function under(x, y, more) { return cards.filter(function (c) { return x >= c.x - more && x <= c.x + size + more && y >= c.y - more && y <= c.y + size + more; })[0]; }
      /* the picture on the other side the rope would be tied to: a little beside it counts too */
      function aim(x, y) { var c = under(x, y, 0) || under(x, y, Math.min(22, size * 0.14)); return c && c.side !== drag.c.side && !c.mate ? c : null; }
      function tell(c) {
        c.heard = true; voice(c.w.word);
        c.el.classList.remove('is-said'); void c.el.offsetWidth; c.el.classList.add('is-said');
      }
      function mark(c) { cards.forEach(function (x) { x.el.classList.toggle('is-aim', x === c); }); }
      function drop() { var d = drag; drag = null; mark(null); if (d) { d.c.el.classList.remove('is-held'); if (d.g) fall(d.g); } }
      field.addEventListener('pointerdown', function (e) {
        if (done || drag || e.button) return;
        var m = at(e), c = under(m[0], m[1], 0) || cards.filter(function (c) { return Math.hypot(m[0] - c.px, m[1] - c.py) < 30; })[0];
        if (!c) return;
        e.preventDefault(); touched = true; idle = 0; calm();
        tell(c);
        if (c.mate) return;
        drag = { c: c, id: e.pointerId, from: m, g: null };
        c.el.classList.add('is-held');
        try { field.setPointerCapture(e.pointerId); } catch (x) {}
      });
      field.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var m = at(e);
        if (!drag.g) { if (Math.hypot(m[0] - drag.from[0], m[1] - drag.from[1]) < 10) return; drag.g = rope(tied); }
        idle = 0;
        var to = aim(m[0], m[1]); mark(to);
        if (to) hang(drag.g, drag.c.px, drag.c.py, to.px, to.py); else hang(drag.g, drag.c.px, drag.c.py, m[0], m[1]);
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var m = at(e), d = drag, to = e.type === 'pointerup' && d.g ? aim(m[0], m[1]) : null;
        if (!to) { drop(); return; }
        d.c.el.classList.remove('is-held'); mark(null); drag = null;
        if (to.k === d.c.k) { tie(d.c, to, d.g); return; }
        fall(d.g); sound('nope');
        [d.c, to].forEach(function (c) { c.el.classList.remove('is-no'); void c.el.offsetWidth; c.el.classList.add('is-no'); });
        /* a word the child has not heard before is only being tried */
        if (to.heard) { miss++; row++; }
        to.heard = true;
        if (row >= HARD) { row = 0; later(function () { if (!done && !drag) hint(); }, 700); }
        else voice([d.c.w.word, to.w.word, S.no]);
      }
      field.addEventListener('pointerup', up);
      field.addEventListener('pointercancel', up);
      /* from the keyboard: the name */
      cards.forEach(function (c) { c.el.addEventListener('click', function (e) { if (!e.detail && !done) { idle = 0; tell(c); } }); });

      function tie(a, b, g) {
        a.mate = b; b.mate = a; row = 0;
        var n = tied++; ropes.push({ a: a, b: b, g: g }); hang(g, a.px, a.py, b.px, b.py, 1); g.setAttribute('class', 'is-tied');
        [a, b].forEach(function (c) { c.heard = true; c.el.classList.add('is-tied'); c.el.style.setProperty('--rope', ROPES[n % ROPES.length][0]); if (o.names !== 'never') c.el.classList.add('has-name'); });
        var dot = box.querySelectorAll('.ry-count i')[n]; dot.classList.add('is-on'); dot.style.setProperty('--rope', ROPES[n % ROPES.length][0]);
        sound('drop');
        var last = tied === q.pairs, first = a.side ? b : a, second = a.side ? a : b;
        if (last) finish([first.w.word, second.w.word]); else voice([first.w.word, second.w.word, S.yes[n % S.yes.length]]);
      }
      /* two pictures that rhyme tremble and say their names; the child ties them */
      function calm() { cards.forEach(function (c) { c.el.classList.remove('is-hint'); }); }
      function pairLeft() { var a = cards.filter(function (c) { return c.pair && !c.mate && !c.side; }); a = a[Math.floor(Math.random() * a.length)]; return a && [a, cards.filter(function (c) { return c.side && c.k === a.k; })[0]]; }
      function hint() {
        var p = pairLeft(); if (!p) return;
        hints++; calm(); p.forEach(function (c) { c.heard = true; c.el.classList.add('is-hint'); });
        voice([S.hint, p[0].w.word, p[1].w.word]);
      }

      function finish(pair) {
        done = true;
        var res = { done: true, miss: miss, hints: hints }, rw = o.finish ? o.finish(res) || {} : {};
        voice(pair.concat(rw.up ? S.up : S.done, rw.say || '').filter(Boolean));
        /* the pictures left over turn pale and say in writing what they are, so nobody takes them for a pair that was missed */
        later(function () { sound('fanfare'); box.classList.add('is-whole'); if (o.names !== 'never') cards.forEach(function (c) { c.el.classList.add('has-name'); }); }, 500);
        later(function () {
          var end = document.createElement('div'); end.className = 'ry-end'; end.dir = he ? 'rtl' : 'ltr';
          end.innerHTML = '<p>' + esc(S.done) + (rw.up ? '<br><small>' + esc(S.up) + '</small>' : '') + '</p>' + (rw.html || '') + '<div class="ry-go"><button type="button" class="go ry-next">' + o.nextLabel + '</button>' +
            (o.stopLabel ? '<button type="button" class="tool ry-stop"><span>' + o.stopLabel + '</span></button>' : '') + '</div>';
          win.appendChild(end); layout();
          if (rw.paint) rw.paint(end);
          end.querySelector('.ry-next').addEventListener('click', function () { res.more = true; close(res); });
          if (o.stopLabel) end.querySelector('.ry-stop').addEventListener('click', function () { close(res); });
        }, o.reduce ? 600 : 1500);
      }
      function close(res) {
        if (gone) return;
        gone = true; clearInterval(tick); timers.forEach(clearTimeout); window.removeEventListener('resize', turn);
        if (box.parentNode) box.parentNode.removeChild(box);
        res.touched = touched; resolve(res);
      }
      function turn() { drop(); scenery(); layout(); }
      function intro() {
        idle = 0;
        /* the example is a pair that is not on the screen */
        var say = [S.title];
        if (o.first) { var ex = example(); say.push(S.what, ex[0], ex[1]); }
        voice(say.concat(S.ask, S.draw, q.pairs < side ? S.some : '').filter(Boolean));
      }
      function example() {
        var on = cards.map(function (c) { return c.k; });
        return (he ? [['פִּיל', 'טִיל'], ['גֶּשֶׁר', 'נֶשֶׁר'], ['קוֹף', 'תֹּף'], ['לֵב', 'זְאֵב'], ['חָתוּל', 'שַׁבְּלוּל']] : [['мишка', 'книжка'], ['ракета', 'конфета'], ['банан', 'барабан'], ['слон', 'лимон'], ['паук', 'лук']]).filter(function (p) {
          return !lines(o.lang).some(function (l) { return on.indexOf(l.id) >= 0 && l.words.some(function (w) { return w.word === p[0]; }); });
        })[0] || ['', ''];
      }
      box.querySelector('.sc-close').addEventListener('click', function () { close({ done: done, miss: miss, hints: hints, closed: true }); });
      box.querySelector('.sc-listen').addEventListener('click', function () { if (!done) intro(); });
      window.addEventListener('resize', turn);
      /* a long pause: first the task once more, then a hint */
      tick = setInterval(function () {
        if (done || drag || document.hidden || ++idle < IDLE) return;
        idle = 0;
        if (!touched) { if (!box.asked) { box.asked = true; voice([S.ask, S.draw]); } }
        else if (!box.querySelector('.is-hint')) hint();
      }, 1000);
      scenery(); layout(); intro();
    });
  }
  return { next: next, note: note, fix: fix, open: open, lines: lines, words: words, phrases: phrases, alike: alike, SAY: SAY, STEPS: STEPS };
})();
if (typeof module !== 'undefined') module.exports = Rhyme;
