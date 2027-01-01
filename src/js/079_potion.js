/* "The potion recipe": a kind forest enchantress asks the child to brew a potion. The child reads a short recipe
   ("3 гриба", "5 ягод", "потом размешай 2 раза"), puts everything into the cauldron and presses "Сварить". The fire is lit,
   the enchantress tastes the brew: right — she is happy and the child gets one of thirty bottles; wrong — she turns green,
   runs out of the picture and comes back sad, and the recipe can be put right. If there is more in the cauldron than the recipe
   asks for, she turns into a frog for a moment, croaks and turns back (3.23). Nothing is lost by a mistake.
   Potion.make(stage, level, r) gives a recipe, Potion.open(o) shows the game. The pictures lie in art/potion.json. */
var Potion = (function () {
  'use strict';

  /* ---------- what can be put into the cauldron; f — feminine in Hebrew ---------- */
  var THINGS = [
    { id: 'mushroom', ru: ['гриб', 'гриба', 'грибов'], he: ['פִּטְרִיָּה', 'פִּטְרִיּוֹת'], f: 1, one: 'один' },
    { id: 'berry', ru: ['ягода', 'ягоды', 'ягод'], he: ['תּוּת', 'תּוּתִים'], one: 'одна' },
    { id: 'leaf', ru: ['лист', 'листа', 'листьев'], he: ['עָלֶה', 'עָלִים'], one: 'один' },
    { id: 'cone', ru: ['шишка', 'шишки', 'шишек'], he: ['אִצְטְרֻבָּל', 'אִצְטְרֻבָּלִים'], one: 'одна' },
    { id: 'acorn', ru: ['жёлудь', 'жёлудя', 'желудей'], he: ['בַּלּוּט', 'בַּלּוּטִים'], one: 'один' },
    { id: 'flower', ru: ['цветок', 'цветка', 'цветков'], he: ['פֶּרַח', 'פְּרָחִים'], one: 'один' },
    { id: 'feather', ru: ['перо', 'пера', 'перьев'], he: ['נוֹצָה', 'נוֹצוֹת'], f: 1, one: 'одно' },
    { id: 'stone', ru: ['камешек', 'камешка', 'камешков'], he: ['אֶבֶן', 'אֲבָנִים'], f: 1, one: 'один' }];
  /* "a berry more than mushrooms": only the mushroom is compared with, so that every phrase can be recorded whole */
  var BASE = 0, MOST = 9, FULL = 18;

  /* ---------- thirty potions, in the order of the pictures b0…b29: Russian, Hebrew, the colour of the brew.
     The number of a potion is kept in the child's record: new ones only at the end ---------- */
  var LIST = [
    ['Зелье смелости', 'Один глоток, и темнота совсем не страшная.', 'שִׁקּוּי הָאֹמֶץ', 'לְגִימָה אַחַת, וְהַחֹשֶׁךְ כְּבָר לֹא מַפְחִיד.', '#f29a1f'],
    ['Зелье смеха', 'Хохочет даже самый сердитый ёжик.', 'שִׁקּוּי הַצְּחוֹק', 'אֲפִלּוּ הַקִּפּוֹד הֲכִי רַגְזָן מַתְחִיל לִצְחֹק.', '#ffd21f'],
    ['Зелье невидимости', 'Лучшее средство для игры в прятки.', 'שִׁקּוּי הַהֵעָלְמוּת', 'הַשִּׁקּוּי הֲכִי טוֹב לְמַחֲבוֹאִים.', '#dfe9f2'],
    ['Зелье полёта', 'Подпрыгни, и полетишь, как воробышек.', 'שִׁקּוּי הַתְּעוּפָה', 'קְפִיצָה אַחַת, וְעָפִים כְּמוֹ דְּרוֹר.', '#4db4f0'],
    ['Зелье сладких снов', 'Ночью приснится что-то очень хорошее.', 'שִׁקּוּי הַחֲלוֹמוֹת הַמְּתוּקִים', 'בַּלַּיְלָה יָבוֹא חֲלוֹם טוֹב מְאוֹד.', '#2f5fbf'],
    ['Зелье дружбы', 'Помогает помириться после ссоры.', 'שִׁקּוּי הַחֲבֵרוּת', 'עוֹזֵר לְהַשְׁלִים אַחֲרֵי רִיב.', '#f583a8'],
    ['Зелье роста', 'Подрастёшь, пока никто не смотрит.', 'שִׁקּוּי הַגְּדִילָה', 'גְּדֵלִים קְצָת כְּשֶׁאַף אֶחָד לֹא מִסְתַּכֵּל.', '#6fbf3a'],
    ['Зелье быстроты', 'С ним обгонишь даже зайца.', 'שִׁקּוּי הַמְּהִירוּת', 'אֲפִלּוּ הָאַרְנָב נִשְׁאָר מֵאָחוֹר.', '#ffd21f'],
    ['Зелье смекалки', 'Помогает отгадывать хитрые загадки.', 'שִׁקּוּי הַפִּקְחוּת', 'עוֹזֵר לִפְתֹּר חִידוֹת קָשׁוֹת.', '#8a45cf'],
    ['Зелье песен', 'Запоёшь, как соловей.', 'שִׁקּוּי הַשִּׁירִים', 'שָׁרִים כְּמוֹ זָמִיר.', '#35c4c0'],
    ['Зелье радуги', 'После него даже лужи разноцветные.', 'שִׁקּוּי הַקֶּשֶׁת', 'אֲפִלּוּ הַשְּׁלוּלִיּוֹת נִהְיוֹת צִבְעוֹנִיּוֹת.', '#f0588f'],
    ['Зелье первого снега', 'Одна капля, и пойдёт снег.', 'שִׁקּוּי הַשֶּׁלֶג', 'טִפָּה אַחַת, וְיוֹרֵד שֶׁלֶג.', '#bfe6fb'],
    ['Зелье солнечного дня', 'Разгоняет любые тучи.', 'שִׁקּוּי הַשֶּׁמֶשׁ', 'מְגָרֵשׁ כָּל עָנָן.', '#ffc21a'],
    ['Зелье языка зверей', 'Поймёшь, о чём мурлычет кошка.', 'שִׁקּוּי שְׂפַת הַחַיּוֹת', 'מְבִינִים עַל מָה הֶחָתוּל מְגַרְגֵּר.', '#b0713a'],
    ['Зелье морской глубины', 'Дышишь под водой, как рыбка.', 'שִׁקּוּי מַעֲמַקֵּי הַיָּם', 'נוֹשְׁמִים מִתַּחַת לַמַּיִם כְּמוֹ דָּג.', '#23b09a'],
    ['Земляничное зелье', 'Любая каша становится земляничной.', 'שִׁקּוּי הַתּוּת', 'כָּל דַּיְסָה מְקַבֶּלֶת טַעַם שֶׁל תּוּת.', '#e8333a'],
    ['Зелье силы', 'С ним поднимешь даже медведя.', 'שִׁקּוּי הַכֹּחַ', 'אֶפְשָׁר לְהָרִים אֲפִלּוּ דֹּב.', '#e2502b'],
    ['Зелье-уменьшалка', 'Можно прокатиться на божьей коровке.', 'שִׁקּוּי הַהִתְכַּוְּצוּת', 'אֶפְשָׁר לִרְכֹּב עַל פָּרַת מֹשֶׁה רַבֵּנוּ.', '#b98af0'],
    ['Зелье светлячка', 'Светит в темноте вместо фонарика.', 'שִׁקּוּי הַגַּחֲלִילִית', 'מֵאִיר בַּחֹשֶׁךְ בִּמְקוֹם פָּנָס.', '#b7e33c'],
    ['Зелье тепла', 'Греет, как шарф и горячее какао.', 'שִׁקּוּי הַחֹם', 'מְחַמֵּם כְּמוֹ צָעִיף וְשׁוֹקוֹ חַם.', '#d9343a'],
    ['Зелье красок', 'Рисунки оживают прямо на бумаге.', 'שִׁקּוּי הַצְּבָעִים', 'הַצִּיּוּרִים מִתְעוֹרְרִים לַחַיִּים.', '#f07b2c'],
    ['Зелье терпения', 'С ним легко дождаться дня рождения.', 'שִׁקּוּי הַסַּבְלָנוּת', 'עוֹזֵר לְחַכּוֹת לְיוֹם הַהֻלֶּדֶת.', '#8fcf9f'],
    ['Зелье высоких прыжков', 'Скачешь выше всех лягушек.', 'שִׁקּוּי הַקְּפִיצוֹת הַגְּבוֹהוֹת', 'קוֹפְצִים גָּבוֹהַּ מִכָּל הַצְּפַרְדְּעִים.', '#86d422'],
    ['Зелье добрых слов', 'Сердитые слова превращаются в ласковые.', 'שִׁקּוּי הַמִּלִּים הַטּוֹבוֹת', 'מִלִּים כּוֹעֲסוֹת נִהְיוֹת נְעִימוֹת.', '#f2a31d'],
    ['Зелье остановки времени', 'Можно поиграть ещё чуть-чуть перед сном.', 'שִׁקּוּי עֲצִירַת הַזְּמַן', 'אֶפְשָׁר לְשַׂחֵק עוֹד קְצָת לִפְנֵי הַשֵּׁנָה.', '#9a6be0'],
    ['Зелье цветения', 'Где капнешь, там вырастет цветок.', 'שִׁקּוּי הַפְּרִיחָה', 'בְּכָל מָקוֹם שֶׁנּוֹפֶלֶת טִפָּה צוֹמֵחַ פֶּרַח.', '#f7a8bd'],
    ['Зелье потерянных вещей', 'Сразу находится второй носок.', 'שִׁקּוּי הַדְּבָרִים הָאֲבוּדִים', 'מִיָּד נִמְצֵאת הַגֶּרֶב הַשְּׁנִיָּה.', '#1fa3a8'],
    ['Зелье мыльных пузырей', 'Пузыри летят до самых облаков.', 'שִׁקּוּי בּוּעוֹת הַסַּבּוֹן', 'הַבּוּעוֹת עָפוֹת עַד הָעֲנָנִים.', '#cdb9f5'],
    ['Зелье сюрприза', 'Никто не знает, что сейчас будет.', 'שִׁקּוּי הַהַפְתָּעָה', 'אַף אֶחָד לֹא יוֹדֵעַ מָה יִקְרֶה עַכְשָׁו.', '#cf2338'],
    ['Зелье исполнения желаний', 'Загадай желание, только тихонько.', 'שִׁקּוּי הַמִּשְׁאָלוֹת', 'הַבִּיעוּ מִשְׁאָלָה, אֲבָל בְּשֶׁקֶט.', '#7a3fc4']];

  /* ---------- what the enchantress says ---------- */
  var SAY = {
    ru: { hello: 'Здравствуй! Помоги мне сварить волшебное зелье!', read: 'Прочитай рецепт и положи всё в казан.', listen: 'Послушай рецепт и положи всё в казан.',
      empty: 'Казан пока пустой.', taste: 'Ну-ка, попробуем!',
      good: ['Ммм! Отличное волшебное зелье получилось!', 'Какая вкуснота! Всё точно по рецепту!', 'Вот это зелье! Настоящее волшебство!'],
      sick: 'Ой-ой-ой, что-то мне нехорошо!', sad: ['Что-то мы напутали.', 'Загляни в рецепт ещё раз.'], fresh: 'Это новая бутылочка!' },
    he: { hello: 'שָׁלוֹם! עִזְרוּ לִי לְבַשֵּׁל שִׁקּוּי קְסָמִים!', read: 'קִרְאוּ אֶת הַמַּתְכּוֹן וְשִׂימוּ הַכֹּל בַּקְּדֵרָה.', listen: 'הַקְשִׁיבוּ לַמַּתְכּוֹן וְשִׂימוּ הַכֹּל בַּקְּדֵרָה.',
      empty: 'הַקְּדֵרָה עֲדַיִן רֵיקָה.', taste: 'בּוֹאוּ נִטְעַם!',
      good: ['מממ! יָצָא שִׁקּוּי קְסָמִים מְצֻיָּן!', 'אֵיזֶה טָעִים! הַכֹּל בְּדִיּוּק לְפִי הַמַּתְכּוֹן!', 'אֵיזֶה שִׁקּוּי! קֶסֶם אֲמִתִּי!'],
      sick: 'אוֹי אוֹי אוֹי, אֲנִי לֹא מַרְגִּישָׁה טוֹב!', sad: ['מַשֶּׁהוּ הִתְבַּלְבֵּל לָנוּ.', 'הִסְתַּכְּלוּ שׁוּב בַּמַּתְכּוֹן.'], fresh: 'זֶה בַּקְבּוּק חָדָשׁ!' }
  };
  var WORDS = {
    ru: { cook: 'Сварить!', stir: 'Размешать', now: 'в казане ', less: 'Убрать: ', title: 'Рецепт зелья' },
    he: { cook: 'לְבַשֵּׁל!', stir: 'לְעַרְבֵּב', now: 'בַּקְּדֵרָה ', less: 'לְהוֹרִיד: ', title: 'מַתְכּוֹן לְשִׁקּוּי' }
  };

  /* ---------- a recipe ----------
     { rows: [[thing, how many, more]], stir }: more — how many more than mushrooms (0 — as many), absent for a plain number;
     how many = 0 — this thing must not be put in; stir: 0 — nothing about stirring, -1 — "stir", 2…4 — so many times */
  function int(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function make(stage, level, r) {
    r = r || Math.random;
    var ids = shuffle(THINGS.map(function (t, i) { return i; }), r), rows = [], stir = 0, bank;
    function plain(n, top) {
      var last = 0;
      for (var i = 0; i < n; i++) { var v; do { v = int(r, 1, top); } while (v === last); last = v; rows.push([ids[i], v]); }
    }
    if (stage <= 3) { plain(level >= 3 ? 3 : 2, Math.min(5, level + 2)); stir = level >= 2 ? -1 : 0; }
    else if (stage === 4 || level <= 1) { plain(stage > 4 || level >= 2 ? 3 : 2, 5); stir = stage > 4 || level >= 2 ? int(r, 2, 4) : -1; }
    else {
      /* from the second level the older ones work out one of the numbers themselves, from the third something is forbidden */
      ids = [BASE].concat(ids.filter(function (i) { return i !== BASE; }));
      var m = int(r, 2, 4), more = int(r, 0, 2);
      rows = [[BASE, m], [ids[1], m + more, more], [ids[2], int(r, 1, 5)]];
      if (r() < 0.5) rows = [rows[0], rows[2], rows[1]];
      if (level >= 3) rows.push([ids[3], 0]);
      stir = int(r, 2, 4);
    }
    bank = rows.map(function (w) { return w[0]; });
    ids.forEach(function (i) { if (bank.length < (stage <= 3 ? Math.max(4, rows.length + 1) : 6) && bank.indexOf(i) < 0) bank.push(i); });
    return { rows: rows, stir: stir, bank: shuffle(bank, r) };
  }
  function needs(q, i) { var w = q.rows.filter(function (x) { return x[0] === i; })[0]; return w ? w[1] : 0; }
  function stirOk(q, n) { return q.stir < 0 ? n > 0 : n === q.stir; }

  /* ---------- the words of a recipe ---------- */
  var F_NUM = ['', 'אַחַת', 'שְׁתֵּי', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ'], M_NUM = ['', 'אֶחָד', 'שְׁנֵי', 'שְׁלוֹשָׁה', 'אַרְבָּעָה', 'חֲמִשָּׁה', 'שִׁשָּׁה'];
  function form(n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 1 : 2; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* said: for the voice. In Hebrew the number is written out, because its form depends on the noun */
  function count(i, n, lang, said) {
    var t = THINGS[i];
    if (lang !== 'he') return n + ' ' + t.ru[form(n)];
    if (n === 1) return t.he[0] + ' ' + (t.f ? 'אַחַת' : 'אֶחָד');
    return (said ? (t.f ? F_NUM : M_NUM)[n] : n) + ' ' + t.he[1];
  }
  function rowText(w, lang, said) {
    var t = THINGS[w[0]], b = THINGS[BASE];
    if (lang !== 'he') {
      if (!w[1]) return 'Без ' + t.ru[2] + '!';
      if (w.length < 3) return count(w[0], w[1], lang, said);
      return cap(t.ru[2]) + (w[2] ? ' на ' + w[2] + ' больше, чем ' : ' столько же, сколько ') + b.ru[2];
    }
    if (!w[1]) return 'בְּלִי ' + t.he[1] + '!';
    if (w.length < 3) return count(w[0], w[1], lang, said);
    if (!w[2]) return 'מִסְפַּר הַ' + heDef(w[0]) + ' כְּמִסְפַּר הַפִּטְרִיּוֹת';
    return t.he[1] + ' – ' + (w[2] === 1 ? (t.f ? 'אַחַת' : 'אֶחָד') : (t.f ? 'שְׁתַּיִם' : 'שְׁנַיִם')) + ' יוֹתֵר מִפִּטְרִיּוֹת';
  }
  /* with "the" in front the first letter gets a dagesh, a guttural lengthens the vowel before it */
  var HE_DEF = { berry: 'תּוּתִים', leaf: 'עָלִים', cone: 'אִצְטְרֻבָּלִים', acorn: 'בַּלּוּטִים', flower: 'פְּרָחִים', feather: 'נּוֹצוֹת', stone: 'אֲבָנִים' };
  function heDef(i) { return HE_DEF[THINGS[i].id]; }
  function stirText(n, lang, said) {
    if (lang !== 'he') return 'Потом размешай' + (n > 0 ? ' ' + n + ' ' + ['раз', 'раза', 'раз'][form(n)] : '');
    return 'אַחַר כָּךְ לְעַרְבֵּב' + (n < 0 ? '' : said ? ' ' + ['', '', 'פַּעֲמַיִם', 'שָׁלוֹשׁ פְּעָמִים', 'אַרְבַּע פְּעָמִים'][n] : ' ' + n + ' פְּעָמִים');
  }
  /* for the adventure diary: the short form kept in the child's record, and one line of text from it */
  function pack(q) { return { r: q.rows.filter(function (w) { return w[1]; }).map(function (w) { return [w[0], w[1]]; }), s: q.stir }; }
  function recipe(rec, lang) {
    if (!rec || !Array.isArray(rec.r)) return '';
    var out = rec.r.filter(function (w) { return THINGS[w[0]] && w[1] > 0; }).map(function (w) { return count(w[0], w[1], lang); });
    if (rec.s) out.push(lang === 'he' ? 'לְעַרְבֵּב' + (rec.s > 0 ? ' ' + rec.s + ' פְּעָמִים' : '') : 'размешать' + (rec.s > 0 ? ' ' + rec.s + ' ' + ['раз', 'раза', 'раз'][form(rec.s)] : ''));
    return out.join(', ');
  }
  /* every phrase of the game, for the recording of the voice */
  function lines(lang) {
    var out = [], s = SAY[lang], i, n;
    Object.keys(s).forEach(function (k) { out = out.concat(s[k]); });
    THINGS.forEach(function (t, i) { for (n = 1; n <= 5; n++) out.push(count(i, n, lang, true)); });
    THINGS.forEach(function (t, i) { if (i !== BASE) for (n = 0; n <= 2; n++) out.push(rowText([i, 3, n], lang, true)); });
    THINGS.forEach(function (t, i) { if (i !== BASE) out.push(rowText([i, 0], lang, true)); });
    [-1, 2, 3, 4].forEach(function (k) { out.push(stirText(k, lang, true)); });
    for (i = 0; i < LIST.length; i++) out.push(name(i, lang) + '!', about(i, lang));
    return out;
  }
  function name(i, lang) { return LIST[i][lang === 'he' ? 2 : 0]; }
  function about(i, lang) { return LIST[i][lang === 'he' ? 3 : 1]; }

  /* ---------- pictures ---------- */
  var parts = null;
  function art(n) {
    if (!parts) parts = Pack.json('art-potion');
    return parts[n];
  }
  function pic(i) { return art('b' + i).src; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------- the window ----------
     Two layouts in their own units: lying (tablet, computer) and upright (phone). pot — middle and foot of the cauldron, its width;
     witch — where her boots stand and how much of the painted size she gets; hearth — how wide the painted hearth is under the cauldron. */
  var WIDE = { w: 1000, h: 560, pot: [462, 424, 268], witch: [170, 436, 0.66], near: 78, hearth: 330, top: 452 };
  var TALL = { w: 640, h: 1000, pot: [430, 690, 296], witch: [140, 706, 0.68], near: 70, hearth: 370, top: 730 };
  var ROOM = { w: 1536, h: 864, x: 768, y: 636, hearth: 388 }; /* the hearth in the painted room */
  var SURF = { x: 0.502, y: 0.168, rx: 0.338, ry: 0.066 }; /* the liquid in the picture of the cauldron */
  var POSES = ['hello', 'scoop', 'taste', 'happy', 'sick', 'sad', 'frog', 'croak'];

  /* o: { recipe, potion (its number), fresh (the child does not have it yet), lang, pictures (the recipe is drawn too and read aloud at once),
          reduce, voice(text) -> a promise, stop(), sound(name), listenIcon, listenLabel, closeLabel, nextLabel }
     -> a promise of { cooked, errs, closed } */
  function open(o) {
    return new Promise(function (resolve) {
      var q = o.recipe, he = o.lang === 'he', say = SAY[he ? 'he' : 'ru'], W = WORDS[he ? 'he' : 'ru'], ask = o.pictures ? say.listen : say.read;
      var put = {}, stirs = 0, errs = 0, busy = false, done = false, gone = false, asked = 0, turn = 0, L = null, k = 1, drag = null, timers = [], idle = 0, order = [];
      var box = document.createElement('div');
      box.className = 'sc-box po-box' + (o.reduce ? ' is-calm' : '');
      box.innerHTML = '<div class="sc-win po-win" role="dialog" aria-modal="true" aria-label="' + esc(W.title) + '"><img class="po-room" src="' + art('room').src + '" alt="" draggable="false">' +
        '<div class="sc-head"><button type="button" class="sc-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<p class="sc-title">' + ask + '</p><button type="button" class="sc-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="sc-field po-field"><div class="po-stage" dir="ltr">' +
        '<div class="po-witch" data-pose="hello">' + POSES.map(function (p) { var a = art('w_' + p); return '<img class="is-' + p + '" src="' + a.src + '" alt="" draggable="false" style="left:' + -a.x + 'px;top:' + -a.h + 'px">'; }).join('') + '</div>' +
        '<div class="po-pot"><div class="po-back"></div><img class="po-iron" src="' + art('pot').src + '" alt="" draggable="false"><div class="po-brew"></div><div class="po-in"></div>' +
        '<i class="po-spoon"></i><img class="po-logs" src="' + art('logs').src + '" alt="" draggable="false"><div class="po-front"></div><div class="po-air"></div></div>' +
        '<div class="po-paper" role="button" tabindex="0" dir="' + (he ? 'rtl' : 'ltr') + '"><i></i><i></i><img class="po-seal" src="' + art('seal').src + '" alt="" draggable="false"><div class="po-text"><b class="po-name">' + esc(name(o.potion, o.lang)) + '<span class="po-hear">' + o.listenIcon + '</span></b><ol></ol></div></div>' +
        '<div class="po-counter" dir="' + (he ? 'rtl' : 'ltr') + '"></div><div class="po-fly"></div></div></div></div>';
      document.body.appendChild(box);
      var win = box.querySelector('.po-win'), field = box.querySelector('.po-field'), stage = box.querySelector('.po-stage'), witch = box.querySelector('.po-witch'), pot = box.querySelector('.po-pot'),
        inside = box.querySelector('.po-in'), brew = box.querySelector('.po-brew'), air = box.querySelector('.po-air'), list = box.querySelector('ol'), counter = box.querySelector('.po-counter'), fly = box.querySelector('.po-fly');
      [].forEach.call(box.querySelectorAll('.po-paper > i'), function (e) { e.style.backgroundImage = 'url(' + art('paper').src + ')'; });
      box.querySelector('.po-back').innerHTML = box.querySelector('.po-front').innerHTML = '<img src="' + art('fire1').src + '" alt="" draggable="false"><img src="' + art('fire2').src + '" alt="" draggable="false">';
      box.style.setProperty('--ladle', 'url(' + art('ladle').src + ')');

      function later(f, ms) { timers.push(setTimeout(function () { if (!gone) f(); }, ms)); }
      function wait(ms) { return new Promise(function (r) { later(r, o.reduce ? Math.min(ms, 500) : ms); }); }
      function voice(t) { return Promise.resolve(o.voice ? o.voice(t) : false); }
      function sound(n) { if (o.sound) o.sound(n); }
      function pose(p) { witch.setAttribute('data-pose', p); }

      /* ---------- the recipe on the parchment ---------- */
      function rowsHtml() {
        return q.rows.map(function (w, i) {
          var t = THINGS[w[0]], img = '<img src="' + art('i_' + t.id).src + '" alt="" draggable="false">', pics = '';
          if (o.pictures) for (var n = 0; n < w[1]; n++) pics += img; else if (errs) pics = img;
          var off = (put[w[0]] | 0) !== w[1];
          return line(rowText(w, o.lang), pics, errs && off, errs > 1 && off ? put[w[0]] | 0 : null, i);
        }).join('') + (q.stir ? line(stirText(q.stir, o.lang), o.pictures || errs ? '<i class="po-ladle"></i>' : '', errs && !stirOk(q, stirs), errs > 1 && !stirOk(q, stirs) ? stirs : null, q.rows.length) : '');
      }
      function line(text, pics, bad, now, i) {
        return '<li data-i="' + i + '"' + (bad ? ' class="is-bad"' : '') + '><span>' + esc(text.replace(/(\d) /g, '$1\u00a0')) + '</span>' + (pics ? '<span class="po-pics">' + pics + '</span>' : '') + (now == null ? '' : '<small>' + W.now + now + '</small>') + '</li>';
      }
      function paper() {
        list.innerHTML = rowsHtml();
        /* the letters are as large as the sheet allows */
        var text = box.querySelector('.po-text'), title = box.querySelector('.po-name');
        for (var s = L === TALL ? 36 : 30; s > 15; s--) { text.style.fontSize = s + 'px'; oneLine(title); if (text.scrollHeight <= text.clientHeight + 1 && text.scrollWidth <= text.clientWidth + 1) break; }
        /* the wax seal is there only while it covers no words */
        var seal = box.querySelector('.po-seal'), s0 = seal.getBoundingClientRect();
        seal.style.visibility = [].some.call(list.querySelectorAll('li > *'), function (e) {
          var part = document.createRange(); part.selectNodeContents(e);
          return [].some.call(part.getClientRects(), function (c) { return c.right > s0.left && c.left < s0.right && c.bottom > s0.top && c.top < s0.bottom; });
        }) ? 'hidden' : '';
      }
      /* the name and its little loudspeaker on one line; a long name keeps its size and takes two */
      function oneLine(title) {
        for (var e = 92; e > 68; e -= 4) { title.style.fontSize = e / 100 + 'em'; if (title.querySelector('.po-hear').offsetTop - title.offsetTop < title.clientHeight * 0.4) return; }
        title.style.fontSize = '';
      }
      /* the recipe is read line by line, and the line being read is lit */
      function read() {
        var my = ++turn, all = q.rows.map(function (w) { return rowText(w, o.lang, true); });
        if (q.stir) all.push(stirText(q.stir, o.lang, true));
        return all.reduce(function (p, t, i) {
          return p.then(function () {
            if (gone || my !== turn || busy) return;
            light(i);
            return voice(t).then(function () { return wait(260); });
          });
        }, Promise.resolve()).then(function () { if (my === turn) light(-1); });
      }
      function light(i) { [].forEach.call(list.children, function (li, n) { li.classList.toggle('is-read', n === i); }); }
      function hush() { turn++; light(-1); }

      /* ---------- the counter: things to put in, the ladle and the button ---------- */
      function tileHtml(id, img, label) {
        return '<div class="po-tile" data-t="' + id + '"><button type="button" class="po-add" aria-label="' + esc(label) + '">' + img + '</button>' +
          '<button type="button" class="po-less" aria-label="' + esc(W.less + label) + '" hidden><b></b><span aria-hidden="true">−</span></button></div>';
      }
      counter.innerHTML = q.bank.map(function (i) { return tileHtml(i, '<img src="' + art('i_' + THINGS[i].id).src + '" alt="" draggable="false">', THINGS[i][he ? 'he' : 'ru'][0]); }).join('') +
        (q.stir ? tileHtml('stir', '<i class="po-ladle"></i>', W.stir) : '') + '<button type="button" class="go po-cook">' + W.cook + '</button>';
      function tile(id) { return counter.querySelector('[data-t="' + id + '"]'); }
      function marks() {
        q.bank.concat(q.stir ? ['stir'] : []).forEach(function (id) {
          var n = id === 'stir' ? stirs : put[id] | 0, b = tile(id).querySelector('.po-less');
          b.hidden = !n; b.querySelector('b').textContent = n;
          tile(id).classList.toggle('is-extra', errs > 0 && id !== 'stir' && !needs(q, id) && n > 0);
        });
        if (errs) paper();
      }
      function total() { return q.bank.reduce(function (s, i) { return s + (put[i] | 0); }, 0); }
      function add(id, from) {
        if (busy || done) return;
        idle = 0; hush();
        if (id === 'stir') { if (stirs < MOST) { stirs++; marks(); stirIt(); } return; }
        if ((put[id] | 0) >= MOST || total() >= FULL) { sound('nope'); return; }
        put[id] = (put[id] | 0) + 1; order.push(id); marks();
        toss(id, from);
      }
      function less(id) {
        if (busy || done) return;
        idle = 0; hush();
        if (id === 'stir') { if (stirs) stirs--; marks(); return; }
        if (!put[id]) return;
        put[id]--; order.splice(order.lastIndexOf(id), 1); marks(); floats();
      }
      /* in the units of the stage */
      function at(el) { var a = el.getBoundingClientRect(), b = stage.getBoundingClientRect(); return [(a.left + a.width / 2 - b.left) / k, (a.top + a.height / 2 - b.top) / k]; }
      function mouth() { var w = L.pot[2], h = w * art('pot').h / art('pot').w; return [L.pot[0], L.pot[1] - h * (1 - SURF.y), w, h]; }
      function toss(id, from) {
        var m = mouth(), a = from || at(tile(id)), img = document.createElement('img');
        img.src = art('i_' + THINGS[id].id).src; img.alt = ''; fly.appendChild(img);
        function land() { if (img.parentNode) img.parentNode.removeChild(img); if (gone) return; sound('plop'); floats(true); }
        if (o.reduce || !img.animate) { land(); return; }
        var x = m[0] + (Math.random() - 0.5) * m[2] * 0.4, up = Math.min(a[1], m[1]) - 90;
        img.animate([{ transform: 'translate(' + a[0] + 'px,' + a[1] + 'px) scale(1)' }, { transform: 'translate(' + (a[0] + x) / 2 + 'px,' + up + 'px) scale(.85) rotate(140deg)', offset: 0.5 }, { transform: 'translate(' + x + 'px,' + m[1] + 'px) scale(.5) rotate(260deg)' }],
          { duration: 420, easing: 'ease-in' });
        later(land, 410);
      }
      /* what is in the cauldron looks out of the brew, up to three rows, the nearest one in front */
      function floats(splash) {
        var flying = fly.children.length, show = order.slice(0, order.length - flying), per = 5;
        inside.innerHTML = show.map(function (id, i) {
          var row = Math.floor(i / per), x = ((i % per) - (per - 1) / 2) * 0.95 + (row % 2 ? 0.35 : -0.1), t = art('i_' + THINGS[id].id);
          return '<span style="left:' + (50 + x * 17.5).toFixed(1) + '%;top:' + (20 + row * 27) + '%;--r:' + ((i * 47) % 50 - 25) + 'deg;--d:' + (-(i * 0.37) % 2).toFixed(2) + 's;z-index:' + row + '"><img src="' + t.src + '" alt="" draggable="false"></span>';
        }).join('');
        if (splash && inside.lastChild) inside.lastChild.classList.add('is-in');
      }
      function stirIt() {
        sound('plop'); pot.classList.remove('is-stir'); void pot.offsetWidth; pot.classList.add('is-stir');
      }

      /* ---------- finger and mouse: a tap throws a thing in, dragging it to the cauldron works too ---------- */
      function where(e) { var b = stage.getBoundingClientRect(); return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; }
      function idOf(e) { var t = e.target.closest && e.target.closest('.po-add'); if (!t) return null; var v = t.parentNode.getAttribute('data-t'); return v === 'stir' ? v : +v; }
      counter.addEventListener('pointerdown', function (e) {
        var id = idOf(e);
        if (id == null || busy || done || drag) return;
        drag = { id: id, p: where(e), n: e.pointerId, img: null };
        try { counter.setPointerCapture(e.pointerId); } catch (x) {}
      });
      counter.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.n) return;
        var p = where(e);
        if (!drag.img) {
          if (drag.id === 'stir' || Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) < 14) return;
          drag.img = document.createElement('img'); drag.img.src = art('i_' + THINGS[drag.id].id).src; drag.img.className = 'is-held'; stage.appendChild(drag.img);
        }
        drag.img.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      });
      function up(e) {
        if (!drag || e.pointerId !== drag.n) return;
        var d = drag, p = where(e), m = mouth(); drag = null;
        if (d.img) stage.removeChild(d.img);
        if (e.type !== 'pointerup') return;
        if (!d.img) { add(d.id); return; }
        /* anywhere over the cauldron or a little above it */
        if (Math.abs(p[0] - m[0]) < m[2] * 0.62 && p[1] > m[1] - 130 && p[1] < L.pot[1] + 10) add(d.id, p);
      }
      counter.addEventListener('pointerup', up);
      counter.addEventListener('pointercancel', up);
      counter.addEventListener('click', function (e) {
        var b = e.target.closest('.po-less');
        if (b) { var v = b.parentNode.getAttribute('data-t'); less(v === 'stir' ? v : +v); return; }
        if (e.target.closest('.po-cook')) { cook(); return; }
        /* the keyboard: a click without a pointer */
        if (e.detail === 0 && idOf(e) != null) add(idOf(e));
      });

      /* ---------- the brewing ---------- */
      function right() { return q.bank.every(function (i) { return (put[i] | 0) === needs(q, i); }) && (!q.stir || stirOk(q, stirs)); }
      function cook() {
        if (busy || done) return;
        idle = 0; hush();
        if (!total()) { sound('nope'); voice(say.empty); return; }
        busy = true; box.classList.add('is-busy');
        var ok = right();
        if (o.stop) o.stop();
        pot.classList.add('is-fire'); sound('boil'); steam(ok ? LIST[o.potion][4] : '#e9f3f5');
        wait(1700).then(function () {
          pose('scoop'); witch.classList.add('is-near');
          return wait(1300);
        }).then(function () {
          pose('taste');
          return Promise.all([voice(say.taste), wait(1500)]);
        }).then(function () { return wait(250); }).then(function () { return ok ? good() : bad(); });
      }
      function steam(col) {
        air.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<i style="left:' + (24 + (i * 37) % 52) + '%;--d:' + (i * 0.31).toFixed(2) + 's;--z:' + (14 + (i * 7) % 16) + 'px;background:' + col + '"></i>'; }).join('');
      }
      /* more in the cauldron than the recipe asks for: not just wrong things, but too many of them */
      function tooMuch() { return total() > q.rows.reduce(function (s, w) { return s + w[1]; }, 0); }
      function bad() {
        errs++;
        brew.style.background = '#8fae3a'; brew.classList.add('is-on');
        pose('sick'); sound('nope');
        return (tooMuch() ? frog() : runOut()).then(function () {
          if (gone) return;
          witch.classList.remove('is-back'); brew.classList.remove('is-on');
          marks(); busy = false; box.classList.remove('is-busy');
          var my = ++turn;
          return voice(say.sad).then(function () { if (!gone && my === turn && !busy) return read(); });
        });
      }
      /* a cloud of smoke, and she is a frog in the same hat; two croaks, one more with a jump, a cloud again, and she is back */
      function puff() {
        var c = document.createElement('div');
        c.className = 'po-puff'; c.style.left = L.witch[0] + L.near + 'px'; c.style.top = L.witch[1] - 120 + 'px';
        c.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { var a = i * 0.7; return '<i style="--x:' + Math.round(Math.cos(a) * (i ? 78 : 0)) + 'px;--y:' + Math.round(Math.sin(a) * (i ? 105 : 0)) + 'px;--z:' + (i ? 165 + (i * 23) % 60 : 260) + 'px"></i>'; }).join('');
        stage.appendChild(c); sound('magic');
        later(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1000);
        return wait(300);
      }
      function croak(jump) {
        pose('croak'); sound('croak'); witch.classList.toggle('is-jump', !!jump);
        return wait(jump ? 620 : 420).then(function () { pose('frog'); witch.classList.remove('is-jump'); return wait(380); });
      }
      function frog() {
        return Promise.all([voice(say.sick), wait(1100)]).then(puff).then(function () {
          pose('frog'); pot.classList.remove('is-fire'); air.innerHTML = '';
          return wait(800);
        }).then(function () { return croak(); }).then(function () { return croak(); }).then(function () { return croak(true); }).then(puff).then(function () {
          pose('sad'); witch.classList.add('is-back'); witch.classList.remove('is-near');
          return wait(900);
        });
      }
      function runOut() {
        return wait(650).then(function () {
          witch.classList.remove('is-near'); witch.classList.add('is-out');
          /* she is heard after she has run out of the picture */
          return wait(500);
        }).then(function () { return Promise.all([voice(say.sick), wait(1500)]); }).then(function () {
          pot.classList.remove('is-fire'); air.innerHTML = '';
          pose('sad'); witch.classList.add('is-back'); witch.classList.remove('is-out');
          return wait(900);
        });
      }
      function good() {
        done = true;
        brew.style.background = LIST[o.potion][4]; brew.classList.add('is-on'); inside.innerHTML = '';
        pose('happy'); witch.classList.remove('is-near'); sound('magic');
        return Promise.all([voice(say.good[Math.floor(Math.random() * say.good.length)]), wait(1200)]).then(function () {
          if (gone) return;
          sound('fanfare');
          var m = mouth(), b = document.createElement('div');
          b.className = 'po-prize'; b.style.left = L.pot[0] + 'px'; b.style.top = m[1] + 'px';
          b.innerHTML = '<i></i><img src="' + pic(o.potion) + '" alt="">'; stage.appendChild(b);
          var card = document.createElement('div');
          card.className = 'sc-end po-end';
          card.innerHTML = '<p><b>' + esc(name(o.potion, o.lang)) + '</b>' + esc(about(o.potion, o.lang)) + '</p><button type="button" class="go sc-next">' + o.nextLabel + '</button>';
          win.appendChild(card); pot.classList.remove('is-fire'); air.innerHTML = '';
          card.querySelector('.sc-next').addEventListener('click', function () { close(); });
          return voice([name(o.potion, o.lang) + '!', about(o.potion, o.lang)].concat(o.fresh ? [say.fresh] : []));
        });
      }

      /* ---------- the size of the window ---------- */
      function layout() {
        var r = field.getBoundingClientRect(), b = win.getBoundingClientRect(), want = r.width < r.height * 0.95 ? TALL : WIDE;
        L = want; k = Math.min(r.width / L.w, r.height / L.h);
        stage.className = 'po-stage ' + (L === TALL ? 'is-tall' : 'is-wide');
        win.classList.toggle('is-standing', L === TALL);
        stage.style.width = L.w + 'px'; stage.style.height = L.h + 'px';
        var x = (r.width - L.w * k) / 2, y = r.height - L.h * k;
        if (L === TALL) y = Math.max(0, y / 2);
        stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')';
        var p = art('pot'), w = L.pot[2], h = w * p.h / p.w;
        pot.style.cssText = 'left:' + (L.pot[0] - w / 2) + 'px;top:' + (L.pot[1] - h) + 'px;width:' + w + 'px;height:' + h + 'px';
        [inside, brew].forEach(function (e) { e.style.left = (SURF.x - SURF.rx) * w + 'px'; e.style.top = (SURF.y - SURF.ry) * h + 'px'; e.style.width = 2 * SURF.rx * w + 'px'; e.style.height = 2 * SURF.ry * h + 'px'; });
        witch.style.left = L.witch[0] + 'px'; witch.style.top = L.witch[1] + 'px'; witch.style.setProperty('--k', L.witch[2]); witch.style.setProperty('--near', L.near + 'px');
        counter.style.top = L.top + 'px';
        /* the painted room lies so that its hearth is under the cauldron, and it reaches the edges of the window */
        var hx = r.left - b.left + x + L.pot[0] * k, hy = r.top - b.top + y + (L.pot[1] - 4) * k, s = L.hearth * k / ROOM.hearth;
        s = Math.max(s, hx / ROOM.x, (b.width - hx) / (ROOM.w - ROOM.x), L === WIDE ? hy / ROOM.y : 0);
        var room = box.querySelector('.po-room');
        room.style.width = ROOM.w * s + 'px'; room.style.left = hx - ROOM.x * s + 'px'; room.style.top = hy - ROOM.y * s + 'px';
        floats(); paper();
      }
      function close() {
        if (gone) return;
        gone = true; turn++; timers.forEach(clearTimeout); clearInterval(clock);
        window.removeEventListener('resize', layout);
        if (box.parentNode) box.parentNode.removeChild(box);
        resolve({ cooked: done, errs: errs, closed: !done });
      }
      box.querySelector('.sc-close').addEventListener('click', close);
      /* the child reads: the first tap only repeats the request, the next ones read the recipe aloud */
      box.querySelector('.sc-listen').addEventListener('click', function () {
        if (busy || done) return;
        idle = 0; hush(); asked++;
        if (o.pictures || errs || asked > 1) read(); else voice(ask);
      });
      /* a tap on the recipe itself reads it aloud from the first line (3.21) */
      var sheet = box.querySelector('.po-paper');
      function hear() { if (busy || done) return; idle = 0; hush(); read(); }
      sheet.addEventListener('click', hear);
      sheet.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hear(); } });
      window.addEventListener('resize', layout);
      layout(); marks();
      /* the letters may come later than the window */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!gone) paper(); });
      var clock = setInterval(function () { if (busy || done || document.hidden) return; idle++; if (idle === 30 || idle === 75) { hush(); if (o.pictures || errs) read(); else voice(ask); } }, 1000);
      var my = ++turn;
      voice([say.hello, ask]).then(function () { if (!gone && my === turn && o.pictures && !busy) read(); });
    });
  }
  return { COUNT: LIST.length, name: name, about: about, pic: pic, recipe: recipe, pack: pack, make: make, open: open, lines: lines, THINGS: THINGS };
})();
if (typeof module !== 'undefined') module.exports = Potion;
