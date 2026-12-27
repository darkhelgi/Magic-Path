/* Tales about living digits (2.74), for ages 3–4. The narrator reads a short tale in which the digit itself is the hero:
   told the way folk tales for the smallest are: a sound for everything, the same trouble three times, a song that comes back;
   the number is named, then the things are counted one by one, every count seen on the picture at that moment, and the number is
   named again; the hero holds up as many fingers while it is named, and the child is asked to hold them up too.
   One step belongs to the child and cannot go wrong; after the tale the child draws the digit with a finger.
   A page is a list of phrases, and act tells what happens on the picture at each. In verse \n is a new line on the screen, and
   a phrase that begins with it opens a new verse: the screen shows one verse at a time. The picture is always the state S0 changed by the
   steps passed so far, so any page can be shown at once, read again or skipped. The painted parts are in art/tales.json.
   TEXT holds the words and what happens at each phrase, WORLD the picture of each tale and what its words of action do.
   The verses about 1, 2 and 4 are only in Russian so far; a tale without a text in the language of the game is not offered. */
var Tales = (function () {
  var SING = { ru: { ask: 'Споём или почитаем?', sing: 'Споём!', read: 'Почитаем!' } };
  var TEXT = {
    '1': {
      ru: [
        ['В тихой роще, на опушке,\nГде «ку-ку» поют кукушки,\nПроживала меж осин\nЦифра с именем Один.', '\nНосик вниз, спина пряма,\nПесню пела всем сама:\n', '«Раз! Динь-дин! Раз! Динь-дин!\nЭто я, цифра Один!»'],
        ['Вдруг — темно! Темным-темно!\nСолнце спать ушло давно.\nНи тропинки, ни дорожки,\n', 'Только топ-топ — чьи-то ножки.', '\n«Ой-ой-ой! Ой-ой-ой!\nКак же мы пойдём домой?»'],
        ['Плачет зайка у куста:\n«Ой, какая темнота!»\n', '«Не дрожи, иди за мной!» —\nМашет зайчику рукой.', '\nТоп-топ-топ — идут вперёд.\n', 'Шур-шур-шур… А кто идёт?'],
        ['Это ёжик, весь в слезах:\n«Ничего не видно! Ах!»\n', '«Не дрожи, иди за мной!» —\nМашет ёжику рукой.', '\nТоп-топ-топ,', 'и — бум! — пенёк!\n', 'Нужен, нужен огонёк!'],
        ['Вот фонарь. Всего один!\nОн не светит: динь-динь-дин!', '\nПомоги, мой малышок,\nЗасвети нам огонёк!\nРаз нажми — и посмотри,\nКак он светит изнутри!'],
        ['Вспых! — и стало всё светло!\nИ не страшно, и тепло!\n', 'Вон дорожка, вон мосток,\n', 'Вон и зайкин теремок!', '\nСколько фонарей?', 'Один!\n', 'А светло среди осин!\n', 'Пальчик вверх, один, скорей:\nВот он, всех других видней!', '\n«Вот спасибо! Вот так свет!»\n«Динь-динь-динь!» — звенит в ответ.'],
        ['Зайка дома, ёжик спит,\nА фонарик всё горит.\n', 'В небе — глянь! — одна луна,\nВсем-всем-всем она видна!', '\nИ поют среди осин\nВместе с цифрою Один:\n', '«Раз! Динь-дин! Раз! Динь-дин!\nЭто я, цифра Один!»', '\nВот и сказочке конец!']
      ],
      act: { ru: [
        ['hello', 'arcs', 'hello'],
        ['night', 'eyes 0', 'fear'],
        ['come 0', 'help', 'walk', 'eyes 1'],
        ['come 1', 'help', 'walk', 'bump', 'fear'],
        ['lamp', 'ask 0'],
        ['cheer', 'path', 'house', '', 'ring', '', 'fingers', 'sing'],
        ['sleep', 'moon', 'hello', 'sign', 'ring']
      ] },
      song: { lang: 'ru', intro: 8.45,
        at: [[8.45, 18.54, 23.77], [28.52, 35.69, 38.05], [44.92, 49.56, 54.34, 56.45], [58.71, 63.43, 68.15, 69.05, 70.37], [72.69, 77.26],
          [94.9, 104.41, 108.92, 112.7, 114.39, 115.19, 117.4, 121.85], [126.81, 131.36, 135.7, 140.17, 153.72]],
        end: [28.45, 44.85, 58.65, 72.6, 94.6, 126.7, 156.4] },
      draw: { ru: ['Обведи цифру Один пальчиком.', 'Сначала носик, потом прямая спинка.', 'Получилось!', 'Вот она, цифра Один.'] }
    },
    '2': {
      ru: [
        ['В тихой роще, у пруда,\nГде прозрачная вода,\nЦифра Два жила-была,\nПо утрам венки плела.', '\nСверху — шейка, снизу — хвостик,\nС песней звать любила в гости:\n', '«Раз и два! Ква-ква-ква!\nЭто я, цифра Два!»'],
        ['На пруду скрипят качели.\n', 'Скрип-скрип-скрип! А кто сидит?\nТам лягушка еле-еле\nЛапкой по доске стучит:', '\n«Ква-ква-ква! Одна беда:\nНе взлететь мне никуда!»'],
        ['Вот подпрыгнула — скок-скок!\nА доска — на тот же бок.\n', '«Не грусти! Сейчас! Постой!» —\nЦифра Два бежит стрелой.', '\nТоп-топ-топ — несёт цветок.\n', 'Лёгкий! Всё на тот же бок!'],
        ['И опять лягушка хнычет:\n«Ква-ква-ква! А где друзья?»\n', 'Цифра Два подружку кличет:\n«В одиночку здесь нельзя!»', '\nШлёп-шлёп-шлёп — из-под листа\nЧьи-то глазки у моста!'],
        ['Вот подружка. Ква! Она\nТоже целый день одна.', '\nПомоги, мой малышок:\nГде пустой качелей бок?\nЦифре Два — не опоздай, —\nНа доску её сажай!'],
        ['Прыг! — одна взлетит легко,\nПрыг! — другая высоко!\n', 'Две лягушки!', 'Раз!', 'И два!\n', 'Вверх и вниз — ква-ква! Ква-ква!', '\nДве подружки на доске —\nСкрип да скрип на ветерке!\n', 'Ты на пальчики взгляни:\nДва таких же подними!', '\n«Вот спасибо! Ква-ква-ква!»\nРада, рада цифра Два!'],
        ['Солнце село за кусты,\nСпят кувшинки, спят цветы,\nА лягушки на пруду\nВсё качаются в ладу', '\nИ поют едва-едва,\nВместе с ними — цифра Два:\n', '«Раз и два! Ква-ква-ква!\nЭто я, цифра Два!»', '\nВот и сказочке конец!']
      ],
      act: { ru: [
        ['hello', 'arcs', 'hello'],
        ['swing', 'frog', 'sad'],
        ['jump', 'help', 'flower', 'weigh'],
        ['sad', 'help', 'peek'],
        ['friend', 'ask 0'],
        ['cheer', 'call', 'hop 0', 'hop 1', '', '', 'fingers', 'sing'],
        ['dusk', 'sing', 'sign', 'sing']
      ] },
      song: { lang: 'ru', intro: 4.17,
        at: [[4.17, 13.66, 19.11], [23.91, 26.14, 33.3], [38.18, 42.9, 47.63, 49.94], [52.41, 56.86, 61.64], [66.4, 71.16],
          [89.62, 94.25, 95.36, 95.77, 96.33, 98.82, 103.5, 108.08], [114.23, 123.53, 130.07, 136.49]],
        end: [23.85, 38.1, 52.3, 66.3, 89.3, 114.1, 143.2] },
      draw: { ru: ['Обведи цифру Два пальчиком.', 'Сначала шейка, потом хвостик.', 'Получилось!', 'Вот она, цифра Два.'] }
    },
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
      song: { lang: 'ru', intro: 8.65, said: { 'В тихой роще': 'В тихом лесе' },
        at: [[8.65, 17.75, 22.95], [27.35, 29.75, 34.25, 37.1, 37.4, 37.65, 38.1], [45.4, 49.82, 54.4, 56.45], [63.02, 67.48, 71.95, 74.05, 78.47, 79.5, 80.05, 80.6],
          [82.75, 93.4, 95.68], [111.55, 115.98, 117.05, 117.42, 117.65, 118.08, 120.3, null, 124.58], [130.8, 135.72, 144.5, 148.8, 155.42]],
        end: [27.3, 45.35, 62.98, 82.7, 111.2, 130.75, 165.6] },
      draw: { ru: ['Обведи цифру Три пальчиком.', 'Дужка и ещё дужка.', 'Получилось!', 'Вот она, цифра Три.'],
        he: ['צַיְּרוּ בָּאֶצְבַּע אֶת הַסִּפְרָה שָׁלוֹשׁ.', 'קֶשֶׁת וְעוֹד קֶשֶׁת.', 'הִצְלַחְנוּ!', 'הִנֵּה הִיא, הַסִּפְרָה שָׁלוֹשׁ.'] }
    },
    '4': {
      ru: [
        ['Где ручей журчит: «Буль-буль!» —\nВ самый солнечный июль,\nВсех добрее в целом мире,\nПоживала там Четыре.', '\nКак на лодке парусок,\nСмотрит остренький носок.\n', 'По ручью она плывёт\nИ тихонечко поёт:', '\n«Парус выше! Парус шире!\nРаз, два, три — и я, Четыре!»'],
        ['Вдруг — ай-ай! — у бережка\nПлач! Слыхать издалека:\n', '«Муравьи домой спешили,\nВолны мостик утащили!»', '\nБуль-буль-буль — ручей бежит!\nКто на кочке там дрожит?\n', 'Их четыре:', 'раз,', 'два,', 'три\n', 'И четыре!', 'Посмотри!'],
        ['«Не горюйте, малыши!\nВ лодке лавки хороши:\n', 'Всем по лавочке найдём,\nВсех на берег отвезём!»', '\nПрыг! — и первый на скамье:\n', '«Ой, спасибо! Место — мне!»'],
        ['Прыг! — второй уселся в ряд:\n', '«Как я рад! Ох, как я рад!»', '\nПрыг! — и третий: «Вот так чудо!»\n', 'Раз,', 'два,', 'три', 'сидят покуда.'],
        ['Ждёт на кочке муравьишка,\nСамый маленький трусишка:\n', '«Тут вода! А как же я?\nНе бросайте муравья!»', '\nПомоги, мой малышок,\nСделать маленький прыжок!\nЛавка есть ещё одна —\nДля кого она нужна?'],
        ['Прыг! — и все теперь сидят,\nВсе четыре дружно в ряд!\n', 'Посчитаем:', 'раз,', 'два,', 'три\n', 'И четыре!', 'Посмотри!', '\nТы на пальчики взгляни:\nНам четыре подними!\n', 'Буль-буль-буль — ручей бежит,\nЛодка к берегу спешит.'],
        ['Вот и берег, вот и дом,\nМама-муравьиха в нём:\n', '«Все четыре тут как тут!\nЧай и пряники вас ждут!»', '\nА Четыре вновь плывёт\nИ тихонечко поёт:\n', '«Парус выше! Парус шире!\nРаз, два, три — и я, Четыре!»', '\nВот и сказочке конец!']
      ],
      act: { ru: [
        ['hello', 'arcs', 'sail', 'hello'],
        ['tuft', 'cry', 'sail', 'call', 'hop 0', 'hop 1', 'hop 2', 'hop 3', ''],
        ['help', 'seats', 'seat 0', 'hop 0'],
        ['seat 1', 'hop 1', 'seat 2', 'hop 0', 'hop 1', 'hop 2', ''],
        ['alone', 'alone', 'ask 3'],
        ['cheer', 'call', 'hop 0', 'hop 1', 'hop 2', 'hop 3', '', 'fingers', 'sail'],
        ['home', 'shore', 'sail', 'sign', 'dance']
      ] },
      song: { lang: 'ru', intro: 6.28,
        at: [[6.28, 19.08, 25.35, 31.6], [37.67, 43.78, 50.45, 56.22, 57.61, 58.05, 58.39, 59.25, 60.74], [65.29, 71.11, 77.39, 80.65], [83.4, 86.59, 89.48, 92.47, 92.93, 93.3, 93.87], [98.56, 104.88, 111],
          [141.38, 147.62, 149.07, 149.45, 149.78, 150.68, 152.15, 153.69, 159.76], [168.54, 175.01, 180.97, 187.34, 194.84]],
        end: [37.55, 65.15, 83.3, 98.4, 141.1, 168.4, 204] },
      draw: { ru: ['Обведи цифру Четыре пальчиком.', 'Сначала уголок, потом прямая палочка.', 'Получилось!', 'Вот она, цифра Четыре.'] }
    },
    '5': {
      ru: [
        ['На полянке у реки,\nГде жужжат в цветах жуки,\nЦифра Пять жила-была,\nВсех знакомых в дом звала.', '\nКозырёк, живот кружком,\nЛюбит бегать босиком:\n', '«Раз, два, три, четыре — глядь:\nЭто я, цифра Пять!»'],
        ['Вдруг — жу-жу! Жу-жу-жу-жу!\nКто-то плачет: «Я дрожу!»', '\nПять летят по ветру пчёлок:\nДомик сдуло с наших ёлок!\n', 'Раз,', 'два,', 'три,', 'четыре,', 'пять!\n', 'Негде пчёлкам ночевать!'],
        ['«Не жужжите, не беда!» —\nЦифра Пять бежит сюда.', '\nТоп-топ-топ — и под кустом\nВидит тёплый, мягкий дом:\n', 'Пальчиков в перчатке пять —\n', 'Каждой пчёлке есть где спать!'],
        ['Жу! — и первая в большой,\n', 'Жу! — вторая за стеной,\n', 'Третья — шмыг! — и в серединку,\n', 'Там четвёртой — на перинку.', '\nРаз,', 'два,', 'три,', 'четыре спят,\n', 'Носики одни торчат!'],
        ['А последней, самой крошке,\nЗябко, зябко на дорожке:', '\n«Жу-жу-жу… А где мой дом?\nКто поможет мне крылом?»', '\nПомоги, мой малышок,\nОтыщи ей уголок!\n', 'В пальчик маленький, пустой\nУложи её домой!'],
        ['Шмыг! — и крошке повезло:\nИ уютно, и тепло!\n', 'Будем пчёлок мы считать:\n', 'Раз,', 'два,', 'три,', 'четыре,', 'пять!', '\nВ каждом пальчике — одна.\n', 'Пять в перчатке! Тишина!', '\nПодними свою ладошку:\n', 'Пять! Погладь её немножко.'],
        ['Ветер стих, луна взошла,\nСпит за пчёлкою пчела.\n', 'Снится пчёлкам сладкий мёд,\nЦифра Пять для них поёт:', '\n«Раз, два, три, четыре — глядь:\nЭто я, цифра Пять!»', '\nВот и сказочке конец!']
      ],
      act: { ru: [
        ['hello', 'arcs', 'call'],
        ['hello', 'bees', 'bee 0', 'bee 1', 'bee 2', 'bee 3', 'five', 'cold'],
        ['help', 'glove', 'fingers', 'calm'],
        ['in 0', 'in 1', 'in 2', 'in 3', 'nap 0', 'nap 1', 'nap 2', 'nap 3', 'peek'],
        ['last', 'cry', 'help', 'ask 4'],
        ['cheer', 'peek', 'nap 0', 'nap 1', 'nap 2', 'nap 3', 'five', 'each', 'hush', 'fingers', 'hush'],
        ['moon', 'sing', 'sign', 'hush']
      ] },
      song: { lang: 'ru', intro: 9.83, said: { 'Снится пчёлкам сладкий мёд': 'Пчёлкам сладкий мёд приснится', 'Пять! Погладь её': 'Погладь её' },
        at: [[9.83, 19.86, 25.59], [30.53, 35.58, 40.57, 40.96, 41.25, 41.7, 42.38, 43.02], [47.48, 52.2, 57.51, 59.92], [64.9, 67.42, 69.72, 72.44, 74.96, 75.27, 75.54, 75.99, 77.98], [79.98, 84.8, 89.79, 94.45],
          [111.93, 116.91, 119.45, 119.77, 120.03, 120.32, 121.08, 121.69, 124.37, 126.77, 129.52], [134.1, 139.24, 146.65, 154.04]],
        end: [30.3, 47.2, 64.6, 79.7, 111.7, 133.9, 164] },
      draw: { ru: ['Обведи цифру Пять пальчиком.', 'Вниз, потом животик, а сверху козырёк.', 'Получилось!', 'Вот она, цифра Пять.'] }
    },
    '6': {
      ru: [
        ['Под калиной, в траве,\nС бантиком на голове,\nЦифра Шесть жила-была,\nШила, пела и пекла.', '\nХвостик кверху, снизу — круг,\nЗнают все её вокруг:\n', '«Раз, два, три — ещё три есть!\nЭто я, цифра Шесть!»'],
        ['Дождь прошёл, и на дорожке\nУ коровки божьей ножки —\nОй-ой-ой! — совсем босые,\nМокрые и ледяные!', '\nРаз,', 'два,', 'три,', 'четыре,', 'пять,\n', 'Шесть!', 'Их надо обувать!'],
        ['«Не дрожи, коровка! Есть\nБашмачки у цифры Шесть!»', '\nТоп-топ-топ — издалека\nДва несёт ей башмака.\n', 'Раз — на лапку,', 'два — на лапку:\n', 'Обуваем по порядку!'],
        ['«Ну а эти? Ай-ай-ай!\nТоже холодно!» — «Давай!»', '\nТоп-топ-топ — издалека\nВновь несёт два башмака.\n', 'Три! — на лапку.', 'И четыре!\n', 'Башмачки всех лучше в мире!'],
        ['Пять — на лапку…', 'А одна\nВсё босая, холодна!\n', '«Где же мой шестой башмак?\nБез него нельзя никак!»', '\nПомоги, мой малышок,\nДай последний башмачок!'],
        ['Скок! — обута вся она,\nИ дорожка не страшна!\n', 'Раз,', 'два,', 'три,', 'четыре,', 'пять,\n', 'Шесть!', 'И можно танцевать!', '\nШесть обутых ножек в ряд —\nТоп-топ-топ! — они стучат.\n', 'Вот ладошка. Пять в ней есть.\n', 'И ещё один — вот шесть!'],
        ['«Вот спасибо! Я бегу!\nПотанцую на лугу!»', '\nТоп да топ по всей опушке,\nПляшут с ней жуки и мушки.\n', 'Всем местечко в пляске есть,\nИ поёт им цифра Шесть:', '\n«Раз, два, три — ещё три есть!\nЭто я, цифра Шесть!»', '\nВот и сказочке конец!']
      ],
      act: { ru: [
        ['hello', 'arcs', 'hello'],
        ['bug', 'leg 0', 'leg 1', 'leg 2', 'leg 3', 'leg 4', 'six', 'cold'],
        ['help', 'bring 0', 'shoe 0', 'shoe 1', 'stamp'],
        ['cold', 'bring 2', 'shoe 2', 'shoe 3', 'stamp'],
        ['shoe 4', 'leg 5', 'lost 5', 'ask 5'],
        ['cheer', 'leg 0', 'leg 1', 'leg 2', 'leg 3', 'leg 4', 'six', 'stamp', 'stamp', 'palm', 'fingers'],
        ['run', 'party', 'sing', 'sign', 'dance']
      ] },
      song: { lang: 'ru', intro: 9,
        at: [[9, 17.68, 22.25], [29.02, 37.85, 38.32, 38.86, 39.11, 39.5, 39.95, 40.94], [42.26, 46.76, 51.08, 52.15, 53.46], [55.59, 60.08, 64.33, 65.83, 66.65], [73.29, 74.49, 77.6, 82.2],
          [90.87, 95.45, 95.8, 96.15, 96.5, 97, 97.53, 98.16, 99.8, 104.24, 106.59], [110.91, 115.42, 119.72, 124.16, 131.46]],
        end: [28.7, 42.1, 55.4, 72.9, 90.6, 110.7, 147] },
      draw: { ru: ['Обведи цифру Шесть пальчиком.', 'Сначала хвостик, потом кружок.', 'Получилось!', 'Вот она, цифра Шесть.'] }
    }
  };
  /* ---------- the pictures. Every tale has: wide and tall — where things stand on a lying and a standing screen (x, y of the point a thing
     stands on, then its height); who — the name of its hero in the art; arcs — strokes along the digit in a frame of 387 × 595 laid over it;
     start and change — the state and what each word of action leaves in it; behind and front — the painted things; show puts them where the
     state says; react — short movements; from — where the thing that the child moves waits, done — the word for the child's step.
     Things have the class tl-thing; the one for the child has data-i of its step, and tl-drag if it can be carried.
     k: L, win, svg, one(selector), all(selector), pic, place, move, each, later, sound. ---------- */
  var WORLD = {
    /* birds without shelter get wet, a mushroom goes from the hero's hand to a bird */
    '3': {
      wide: { w: 1600, h: 900, hero: [250, 868, 640], birds: [[735, 850], [1065, 850], [1395, 850]], bird: 178, mush: 372, hand: [500, 884, 0.62], sign: [1065, 330], sun: [1330, 150] },
      tall: { w: 900, h: 1300, hero: [410, 800, 620], birds: [[155, 1220], [450, 1220], [745, 1220]], bird: 158, mush: 326, hand: [735, 800, 0.72], sign: [745, 420], sun: [745, 130] },
      bg: 'bg', who: 'moss', done: 'over', arcs: ['M92 14C232-48 412-14 416 120C418 200 392 246 336 280', 'M336 292C452 330 442 520 352 590C262 654 112 648 32 590'],
      start: function () { return { rain: false, sun: false, birds: ['', '', ''], mush: ['', '', ''] }; },
      change: function (st, a, i) {
        var j;
        if (a === 'rain') { st.rain = true; st.hero = 'hero'; }
        else if (a === 'fly') st.birds[i] = 'wet';
        else if (a === 'hand') st.mush[i] = 'hand';
        else if (a === 'over') { st.mush[i] = 'over'; st.birds[i] = 'dry'; }
        else if (a === 'cold') st.hero = 'hero';
        else if (a === 'cheer') { st.hero = 'hero3'; for (j = 0; j < 3; j++) { st.birds[j] = 'dry'; st.mush[j] = 'over'; } }
        else if (a === 'sun') { st.rain = false; st.sun = true; st.hero = 'hero3'; }
      },
      behind: function (L) {
        var i, s = '';
        for (i = 0; i < 70; i++) {
          var x = (i * 379) % L.w, y = (i * 613) % L.h, n = 26 + i % 4 * 9;
          s += '<path d="M' + x + ' ' + y + 'l-' + (n / 5).toFixed(1) + ' ' + n + '"/>';
        }
        return '<defs><radialGradient id="tl-sun"><stop offset="0" stop-color="#fff7c2"/><stop offset=".34" stop-color="#ffe46b"/><stop offset=".37" stop-color="#ffe680" stop-opacity=".55"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient></defs>' +
          '<circle class="tl-sun" cx="' + L.sun[0] + '" cy="' + L.sun[1] + '" r="190" fill="url(#tl-sun)"/>' +
          '<g class="tl-rain"><g><g>' + s + '</g><g transform="translate(0 ' + -L.h + ')">' + s + '</g></g></g>';
      },
      front: function (L, pic) {
        return [0, 1, 2].map(function (j) { return '<g class="tl-ghost" data-i="' + j + '" transform="translate(' + L.birds[j].join(' ') + ')">' + pic('mush', L.mush) + '</g>'; }).join('') +
          [0, 1, 2].map(function (j) { return '<g class="tl-thing tl-drag tl-mush" data-i="' + j + '"><g class="tl-in">' + pic('mush', L.mush) + '</g></g>'; }).join('') +
          [0, 1, 2].map(function (j) { return '<g class="tl-thing tl-party tl-bird" data-i="' + j + '"><g class="tl-in">' + pic('wet', L.bird, 'is-wet') + pic('bird', L.bird, 'is-dry') + '</g></g>'; }).join('');
      },
      from: function (L) { return L.hand; },
      show: function (k, st, asking, at) {
        var i, q, L = k.L, birds = k.all('.tl-bird'), mush = k.all('.tl-mush');
        k.win.classList.toggle('is-rain', st.rain); k.win.classList.toggle('is-sun', st.sun);
        for (i = 0; i < 3; i++) {
          q = L.birds[i];
          birds[i].setAttribute('class', 'tl-thing tl-party tl-bird ' + (st.birds[i] ? 'is-' + st.birds[i] : 'is-away'));
          if (st.birds[i]) k.place(birds[i], q[0] - 8, q[1] + 8, i === 2 ? 0.8 : 1, at); else k.place(birds[i], q[0] + 420, -260, 1, true);
          mush[i].setAttribute('class', 'tl-thing tl-drag tl-mush' + (st.mush[i] ? '' : ' is-away') + (asking === i ? ' is-ask' : ''));
          if (st.mush[i] === 'over') k.place(mush[i], q[0], q[1], 1, at);
          else k.place(mush[i], L.hand[0], L.hand[1], st.mush[i] ? L.hand[2] : 0.05, at || !st.mush[i]);
        }
      },
      react: function (k, a, i) {
        var birds = k.all('.tl-bird'), mush = k.all('.tl-mush');
        if (a === 'fly' || a === 'over') k.sound('drop');
        else if (a === 'shiver') k.each(birds, 'shake', 90);
        else if (a === 'cold') k.move(birds[i], 'shake');
        else if (a === 'hand') { k.sound('drop'); k.move(k.hero, 'hop'); }
        else if (a === 'hop') { k.sound('drop'); k.move(mush[i], 'hop'); k.move(birds[i], 'hop'); }
        else if (a === 'dance') k.each(birds, 'hop', 160);
      }
    },
    /* night comes down on the clearing; a hare and a hedgehog cannot find the way until the child lights the only lantern */
    '1': {
      wide: { w: 1600, h: 900, hero: [215, 868, 640], beast: [[600, 868, 300], [860, 868, 285]], stump: [1010, 884, 150], lamp: [1150, 868, 610], house: [1405, 800, 370], home: [1300, 842, 215], sleep: [735, 872, 205], sign: [625, 250], moon: [850, 150], bridge: [725, 552, 118], way: 'M848 547C960 550 985 640 1030 730C1075 830 1200 885 1290 850C1340 830 1362 815 1362 794' },
      tall: { w: 900, h: 1300, hero: [265, 800, 620], beast: [[150, 1240, 270], [375, 1250, 255]], stump: [520, 1262, 130], lamp: [640, 1250, 620], house: [700, 560, 300], home: [600, 600, 170], sleep: [270, 1250, 205], sign: [470, 200], moon: [745, 130], bridge: [240, 950, 112], way: 'M362 945C470 945 520 1000 575 1010C640 1020 640 900 590 820C545 740 640 660 665 556' },
      bg: 'bg', who: 'one', done: 'light', arcs: ['M262 40C196 92 118 126 26 152', 'M262 40L262 572'],
      start: function () { return { night: false, beast: ['', ''], stump: false, lamp: '', path: false, house: false, moon: false }; },
      change: function (st, a, i) {
        if (a === 'night') { st.night = true; st.hero = 'hero'; }
        else if (a === 'eyes') st.beast[i] = 'eyes';
        else if (a === 'come') { st.beast[i] = 'sad'; st.hero = 'hero'; }
        else if (a === 'bump') st.stump = true;
        else if (a === 'lamp') { st.lamp = 'off'; st.hero = 'hero3'; }
        else if (a === 'light' || a === 'cheer') { st.lamp = 'on'; st.beast = ['glad', 'glad']; st.hero = 'hero3'; }
        else if (a === 'path') st.path = true;
        else if (a === 'house') st.house = true;
        else if (a === 'sleep') { st.beast = ['home', 'sleep']; st.hero = 'hero'; }
        else if (a === 'moon') { st.moon = true; st.hero = 'hero3'; }
      },
      behind: function (L, pic) {
        var i, s = '';
        for (i = 0; i < 34; i++) s += '<circle cx="' + (i * 347 + 60) % L.w + '" cy="' + ((i * 191) % Math.round(L.h * 0.36) + 14) + '" r="' + (2.2 + i % 3 * 1.3) + '"' + (i % 4 ? '' : ' class="tl-wink"') + '/>';
        var h = L.house, m = L.lamp, c = L.bridge, A = art().lamp, lx = m[0] + (0.776 - 0.5) * A.w * m[2] / A.h, ly = m[1] - m[2] * (1 - 0.396);
        return '<defs><radialGradient id="tl-moon"><stop offset="0" stop-color="#fffdf0"/><stop offset=".36" stop-color="#fff3c4"/><stop offset=".39" stop-color="#fff3c4" stop-opacity=".4"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>' +
          '<radialGradient id="tl-glow"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset=".12" stop-color="#ffdf80" stop-opacity=".62"/><stop offset=".5" stop-color="#ffc24d" stop-opacity=".2"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>' +
          '<g class="tl-stars" fill="#fff8dc">' + s + '</g><circle class="tl-moon" cx="' + L.moon[0] + '" cy="' + L.moon[1] + '" r="185" fill="url(#tl-moon)"/>' +
          '<circle class="tl-glow" cx="' + lx + '" cy="' + ly + '" r="' + Math.round(L.w * 0.6) + '" fill="url(#tl-glow)"/>' +
          '<g class="tl-path"><path d="' + L.way + '" fill="none" stroke="#c79f5e" stroke-width="54" stroke-linecap="round"/><path d="' + L.way + '" fill="none" stroke="#ecd09a" stroke-width="42" stroke-linecap="round"/><g transform="translate(' + c[0] + ' ' + c[1] + ')">' + pic('bridge', c[2]) + '</g></g>' +
          '<g class="tl-house" transform="translate(' + h[0] + ' ' + h[1] + ')">' + pic('house', h[2]) + '</g>';
      },
      front: function (L, pic) {
        var m = L.lamp, A = art().lamp, lx = (0.776 - 0.5) * A.w * m[2] / A.h, ly = -m[2] * (1 - 0.396), p = 'translate(' + m[0] + ' ' + m[1] + ')';
        function beast(i, sad, glad) {
          var q = L.beast[i], e = q[2];
          return '<g class="tl-thing tl-party tl-beast"><g class="tl-in">' + pic(sad, e, 'is-sad') + pic(glad, e, 'is-glad') + '</g></g>' +
            '<g class="tl-eyes" transform="translate(' + q[0] + ' ' + (q[1] - e * 0.55) + ')"><g><circle cx="-26" r="17"/><circle cx="26" r="17"/><circle class="is-dot" cx="-30" cy="2" r="9"/><circle class="is-dot" cx="22" cy="2" r="9"/></g></g>';
        }
        return '<g class="tl-thing tl-stump" transform="translate(' + L.stump[0] + ' ' + L.stump[1] + ')"><g class="tl-in">' + pic('stump', L.stump[2]) + '</g></g>' +
          '<g class="tl-thing tl-lamp" data-i="0" transform="' + p + '"><rect x="' + (lx - 130) + '" y="' + (ly - 150) + '" width="260" height="300" fill="transparent"/><g class="tl-in">' + pic('lamp', m[2]) +
          '<path class="tl-flame" d="M' + lx + ' ' + (ly - 26) + 'c17 24 19 38 0 46c-19-8-17-22 0-46z" fill="#fff6c4" stroke="#ffb52e" stroke-width="5"/></g><circle class="tl-hint" cx="' + lx + '" cy="' + ly + '" r="112"/></g>' +
          beast(0, 'hareS', 'hare') + beast(1, 'hogS', 'hog') +
          '<g class="tl-thing tl-hareZ" transform="translate(' + L.home[0] + ' ' + L.home[1] + ')"><g class="tl-in">' + pic('hareZ', L.home[2]) + '</g></g>' +
          '<g class="tl-thing tl-hogZ" transform="translate(' + L.sleep[0] + ' ' + L.sleep[1] + ')"><g class="tl-in">' + pic('hogZ', L.sleep[2]) + '</g></g>' +
          '<circle class="tl-glow is-near" cx="' + (m[0] + lx) + '" cy="' + (m[1] + ly) + '" r="150" fill="url(#tl-glow)"/>';
      },
      show: function (k, st, asking, at) {
        var L = k.L, b = k.all('.tl-beast'), e = k.all('.tl-eyes'), c = k.win.classList;
        c.toggle('is-night', st.night); c.toggle('is-lit', st.lamp === 'on'); c.toggle('is-moon', st.moon); c.toggle('is-path', st.path); c.toggle('is-house', st.house);
        c.toggle('is-sleep', st.beast[1] === 'sleep'); c.toggle('is-stump', st.stump && !st.lamp); c.toggle('is-lamp', !!st.lamp); c.toggle('is-asked', asking >= 0);
        [0, 1].forEach(function (i) {
          var s = st.beast[i], q = L.beast[i];
          b[i].setAttribute('class', 'tl-thing tl-party tl-beast ' + (s === 'sad' || s === 'glad' ? 'is-' + s : 'is-away'));
          k.place(b[i], q[0], q[1], 1, true); e[i].classList.toggle('is-on', s === 'eyes');
        });
      },
      react: function (k, a, i) {
        var b = k.all('.tl-beast');
        if (a === 'come') { k.sound('drop'); k.move(b[i], 'shake'); }
        else if (a === 'fear') { k.move(k.hero, 'shake'); k.each(b, 'shake', 90); }
        else if (a === 'walk') [0, 580, 1160].forEach(function (t) { k.later(function () { k.move(k.hero, 'hop'); k.each(b, 'hop', 90); }, t); });
        else if (a === 'bump') { k.sound('nope'); k.move(k.one('.tl-stump'), 'shake'); k.move(k.hero, 'shake'); }
        else if (a === 'lamp') { k.sound('drop'); k.move(k.one('.tl-lamp'), 'sway'); }
        else if (a === 'light') { k.sound('magic'); k.each(b, 'hop', 160); }
        else if (a === 'ring') { k.sound('drop'); k.move(k.one('.tl-lamp'), 'sway'); }
      }
    },
    /* a seesaw by the pond does not work for one frog; the flower is too light, so the child seats the second frog on the empty side */
    '2': {
      wide: { w: 1600, h: 900, hero: [255, 868, 640], see: [1125, 850, 165, 380], frog: 215, loose: [650, 880], flower: [520, 800, 150], ground: [905, 884, 110], peek: [1330, 535, 190], sign: [1125, 230], sun: [1330, 150] },
      tall: { w: 900, h: 1300, hero: [330, 780, 600], see: [450, 1235, 150, 340], frog: 195, loose: [705, 772], flower: [640, 760, 140], ground: [640, 1262, 100], peek: [735, 560, 165], sign: [725, 330], sun: [745, 130] },
      bg: 'pond', who: 'two', done: 'seat', tilt: 13, arcs: ['M20 178C28 40 118-6 214 6C330 22 372 118 330 226C280 340 130 440 40 560', 'M30 582L376 582'],
      start: function () { return { see: false, a: '', b: '', flower: '', rock: false, dusk: false }; },
      change: function (st, a) {
        if (a === 'swing') { st.see = true; st.hero = 'hero'; }
        else if (a === 'frog' || a === 'sad') { st.a = 'sad'; if (st.flower) st.flower = 'ground'; st.hero = 'hero'; }
        else if (a === 'flower') st.flower = 'hand';
        else if (a === 'weigh') st.flower = 'seat';
        else if (a === 'peek') st.b = 'peek';
        else if (a === 'friend') { st.b = 'loose'; st.hero = 'hero'; }
        else if (a === 'seat' || a === 'cheer') { st.b = 'seat'; st.a = 'glad'; st.rock = true; st.hero = 'hero3'; }
        else if (a === 'dusk') { st.dusk = true; st.hero = 'hero3'; }
      },
      /* where the seat on the right is while the left side is down */
      seat: function (L) {
        var t = this.tilt * Math.PI / 180, x = L.see[3] * 0.79, y = -L.see[3] * 0.045;
        return [L.see[0] + x * Math.cos(t) + y * Math.sin(t), L.see[1] - L.see[2] * 0.86 - x * Math.sin(t) + y * Math.cos(t)];
      },
      behind: function (L, pic) {
        var q = L.peek, w = q[2];
        return '<defs><clipPath id="tl-dive"><rect x="-200" y="-400" width="400" height="' + (400 - w * 0.42) + '"/></clipPath></defs>' +
          '<g class="tl-peek" transform="translate(' + q[0] + ' ' + q[1] + ')"><g clip-path="url(#tl-dive)"><g class="tl-up">' + pic('frogS', w) + '</g></g>' +
          '<ellipse cx="0" cy="' + -w * 0.38 + '" rx="' + w * 0.72 + '" ry="' + w * 0.17 + '" fill="#6fae4a" stroke="#4b7d33" stroke-width="4"/><path d="M0 ' + -w * 0.38 + 'L' + w * 0.5 + ' ' + -w * 0.3 + 'M0 ' + -w * 0.38 + 'L' + -w * 0.52 + ' ' + -w * 0.32 + 'M0 ' + -w * 0.38 + 'L' + w * 0.1 + ' ' + -w * 0.52 + '" stroke="#8cc763" stroke-width="4" stroke-linecap="round"/></g>';
      },
      front: function (L, pic) {
        var c = L.see, arm = c[3], A = art().plank, w = arm * 2, h = A.h * w / A.w, x = arm * 0.79, y = -arm * 0.045, f = L.frog;
        function at(x, body, cls, flip) { return '<g class="' + cls + '"' + (cls.indexOf('ghost') > 0 ? ' data-i="0"' : '') + ' transform="translate(' + x + ' ' + y + ')' + (flip ? ' scale(-1 1)' : '') + '">' + body + '</g>'; }
        return '<g class="tl-swing"><g transform="translate(' + c[0] + ' ' + c[1] + ')">' + pic('trestle', c[2]) + '</g><g transform="translate(' + c[0] + ' ' + (c[1] - c[2] * 0.86) + ')"><g class="tl-see">' +
          at(x, pic('frog', f), 'tl-ghost') + at(x, '<g class="tl-in">' + pic('lily', L.flower[2]) + '</g>', 'tl-seated tl-lily') +
          at(-x, '<g class="tl-in">' + pic('frogS', f, 'is-sad') + pic('frog', f, 'is-glad') + '</g>', 'tl-thing tl-party tl-frog', true) + at(x, '<g class="tl-in">' + pic('frog', f) + '</g>', 'tl-thing tl-party tl-frogB') +
          '<image href="' + A.src + '" x="' + -arm + '" y="' + (-h * 0.62).toFixed(1) + '" width="' + w + '" height="' + h.toFixed(1) + '"/></g></g></g>' +
          '<g class="tl-carry"><g class="tl-in">' + pic('lily', L.flower[2]) + '</g></g>' +
          '<g class="tl-thing tl-drag tl-loose" data-i="0"><g class="tl-in">' + pic('frogS', f) + '</g></g>';
      },
      from: function (L) { return [L.loose[0], L.loose[1], 1]; },
      show: function (k, st, asking, at) {
        var L = k.L, c = k.win.classList, f = k.one('.tl-carry'), b = k.one('.tl-loose'), s = this.seat(L), g = L.ground, h = L.flower, p = L.peek;
        c.toggle('is-swing', st.see); c.toggle('is-rock', st.rock); c.toggle('is-dusk', st.dusk); c.toggle('is-lily', st.flower === 'seat'); c.toggle('is-peek', st.b === 'peek'); c.toggle('is-pair', st.b === 'seat');
        k.one('.tl-frog').setAttribute('class', 'tl-thing tl-party tl-frog ' + (st.a ? 'is-' + st.a : 'is-away'));
        f.setAttribute('class', 'tl-carry' + (st.flower === 'hand' || st.flower === 'ground' ? '' : ' is-away'));
        if (st.flower === 'ground') k.place(f, g[0], g[1], g[2] / h[2], at); else if (st.flower === 'seat') k.place(f, s[0], s[1], 1, at); else k.place(f, h[0], h[1], 1, at || !st.flower);
        b.setAttribute('class', 'tl-thing tl-drag tl-loose' + (st.b === 'loose' ? '' : ' is-away') + (asking >= 0 ? ' is-ask' : ''));
        if (st.b === 'seat') k.place(b, s[0], s[1], 1, at); else if (st.b === 'loose') k.place(b, L.loose[0], L.loose[1], 1, at); else k.place(b, p[0], p[1], 0.6, true);
      },
      react: function (k, a, i) {
        var A = k.one('.tl-frog'), B = k.one('.tl-frogB');
        if (a === 'swing' || a === 'frog') { k.sound('drop'); if (a === 'frog') k.move(A, 'hop'); }
        else if (a === 'sad') k.move(A, 'shake');
        else if (a === 'jump') { k.sound('drop'); k.move(A, 'hop'); k.later(function () { k.sound('drop'); k.move(A, 'hop'); }, 900); }
        else if (a === 'flower') { k.sound('drop'); k.move(k.hero, 'hop'); }
        else if (a === 'weigh') { k.sound('nope'); k.later(function () { k.move(k.one('.tl-lily'), 'sway'); }, 700); }
        else if (a === 'peek' || a === 'friend') k.sound('drop');
        else if (a === 'seat') k.sound('magic');
        else if (a === 'hop') { k.sound('drop'); k.move(i ? B : A, 'hop'); }
      }
    },
    /* the hero sails in a long boat with four little benches; four ants cry on a tussock and take their seats one after another, the child
       seats the last. seats and shore: x of each ant on the bench, on the tussock and by the house; the hull is painted over their feet */
    '4': {
      wide: { w: 1600, h: 900, hero: [238, 826, 620], boat: [30, 880, 1060], bench: [800, 120], seats: [492, 642, 792, 942], sit: 792, ant: 186, small: 162, tuft: [1352, 812, 470], shore: [1198, 1298, 1398, 1500], stand: 702,
        bank: [1310, 892, 650], hill: [1392, 780, 300], mama: [1150, 806, 236], home: [1262, 1352, 1442, 1530], yard: 836, sign: [760, 330] },
      tall: { w: 900, h: 1300, hero: [190, 1232, 560], boat: [20, 1272, 860], bench: [1206, 104], seats: [408, 530, 652, 774], sit: 1200, ant: 160, small: 140, tuft: [612, 940, 510], shore: [446, 556, 666, 780], stand: 820,
        bank: [590, 985, 640], hill: [690, 870, 262], mama: [452, 900, 206], home: [548, 636, 724, 812], yard: 932, sign: [640, 380] },
      bg: 'brook', who: 'four', done: 'seat', arcs: ['M287 24L46 418L385 418', 'M311 30L311 590'],
      start: function () { return { land: '', ants: ['', '', '', ''] }; },
      change: function (st, a, i) {
        if (a === 'tuft') { st.land = 'tuft'; st.ants = ['wait', 'wait', 'wait', 'wait']; st.hero = 'hero'; }
        else if (a === 'seat') st.ants[i] = 'seat';
        else if (a === 'cheer') { st.ants = ['seat', 'seat', 'seat', 'seat']; st.hero = 'hero3'; }
        else if (a === 'home') { st.land = 'home'; st.hero = 'hero'; }
        else if (a === 'shore') st.ants = ['home', 'home', 'home', 'home'];
      },
      behind: function (L, pic) {
        var b = L.bench, t = L.tuft, n = L.bank, p = art().tuft;
        function at(q, body, cls) { return '<g class="' + cls + '" transform="translate(' + q[0] + ' ' + q[1] + ')">' + body + '</g>'; }
        return at(t, pic('tuft', p.h * t[2] / p.w), 'tl-tuft') +
          '<g class="tl-home">' + at(n, pic('tuft', p.h * n[2] / p.w), '') + at(L.hill, pic('hill', L.hill[2]), '') + at(L.mama, '<g class="tl-in">' + pic('mama', L.mama[2]) + '</g>', 'tl-thing tl-mama') + '</g>' +
          '<g class="tl-afloat tl-benches">' + L.seats.map(function (x) { return at([x, b[0]], '<g class="tl-in">' + pic('bench', b[1]) + '</g>', 'tl-bench'); }).join('') + '</g>';
      },
      front: function (L, pic) {
        var b = L.boat, w = b[2], h = art().boat.h * w / art().boat.w;
        return '<g class="tl-ghost" data-i="3" transform="translate(' + L.seats[3] + ' ' + L.sit + ')">' + pic('ant4', L.small) + '</g>' +
          [0, 1, 2, 3].map(function (j) {
            var n = j === 3 ? 'ant4' : 'ant', s = j === 3 ? L.small : L.ant;
            return '<g class="tl-thing tl-party tl-ant' + (j === 3 ? ' tl-drag' : '') + '" data-i="' + j + '"><g class="tl-in">' + pic(n + 'S', s, 'is-sad') + pic(n, s, 'is-glad') + '</g></g>';
          }).join('') +
          '<g class="tl-afloat tl-boat"><g transform="translate(' + (b[0] + w / 2) + ' ' + b[1] + ')">' + pic('boat', h) + '</g></g>' +
          '<g class="tl-waves" transform="translate(' + b[0] + ' ' + (b[1] - 4) + ')"><path d="M' + w * 0.02 + ' 0q' + w * 0.03 + ' -14 ' + w * 0.06 + ' 0t' + w * 0.06 + ' 0t' + w * 0.06 + ' 0t' + w * 0.06 + ' 0t' + w * 0.06 + ' 0"/><path d="M' + w * 0.5 + ' 6q' + w * 0.03 + ' -14 ' + w * 0.06 + ' 0t' + w * 0.06 + ' 0t' + w * 0.06 + ' 0t' + w * 0.06 + ' 0"/></g>';
      },
      from: function (L) { return [L.shore[3], L.stand, 1]; },
      show: function (k, st, asking, at) {
        var L = k.L, c = k.win.classList;
        c.toggle('is-tuft', st.land === 'tuft'); c.toggle('is-home', st.land === 'home');
        [0, 1, 2, 3].forEach(function (j) {
          var a = st.ants[j], el = k.one('.tl-ant[data-i="' + j + '"]');
          el.setAttribute('class', 'tl-thing tl-party tl-ant' + (j === 3 ? ' tl-drag' : '') + (!a ? ' is-away' : a === 'wait' ? ' is-sad' : ' is-glad') + (a === 'seat' ? ' tl-afloat' : '') + (asking === j ? ' is-ask' : ''));
          if (a === 'seat') k.place(el, L.seats[j], L.sit, 1, at); else if (a === 'home') k.place(el, L.home[j], L.yard, 0.86, at); else k.place(el, L.shore[j], L.stand, 1, at || !a);
        });
      },
      react: function (k, a, i) {
        var b = k.all('.tl-ant');
        if (a === 'tuft') { k.sound('drop'); k.each(b, 'shake', 90); }
        else if (a === 'cry') k.each(b, 'shake', 140);
        else if (a === 'sail') k.move(k.hero, 'sway');
        else if (a === 'seats') { k.sound('drop'); k.each(k.all('.tl-bench'), 'hop', 170); }
        else if (a === 'seat') { k.sound('drop'); k.move(b[i], 'hop'); }
        else if (a === 'hop') { k.sound('drop'); k.move(b[i], 'hop'); }
        else if (a === 'alone') k.move(b[3], 'shake');
        else if (a === 'home') { k.sound('magic'); k.later(function () { k.move(k.one('.tl-mama'), 'hop'); }, 500); }
        else if (a === 'shore') { k.sound('good'); k.each(b, 'hop', 170); }
      }
    },
    /* after the rain a ladybird stands barefoot on six cold feet; the hero brings little boots two by two, the child gives the last one.
       bug: the middle of the body, its lower edge, its height; feet: the ground, the height of a leg and of a boot; legs: x of each leg.
       The boots wait in the basket: its front is painted over them. A boot is put on for real: the leg goes up, the boot comes under it,
       the leg goes down between the back of the boot (painted under the leg) and its front (painted over it) */
    /* five bees whose home was blown away; every one sleeps in a finger of a glove, the smallest is brought by the child */
    '5': {
      wide: { w: 1600, h: 900, hero: [262, 868, 640], hive: [650, 884, 210], glove: [1150, 890, 500], air: [[620, 380], [835, 270], [1050, 340], [1265, 250], [1470, 370]], bee: 176, ground: [1500, 872], sign: [700, 330], moon: [1330, 150] },
      tall: { w: 900, h: 1300, hero: [262, 800, 620], hive: [700, 812, 190], glove: [400, 1275, 420], air: [[600, 250], [790, 180], [640, 440], [820, 400], [740, 610]], bee: 158, ground: [790, 1250], sign: [735, 400], moon: [470, 120] },
      bg: 'meadow', who: 'five', done: 'tuck', arcs: ['M99 40L94 268C190 190 326 262 320 406C312 572 124 612 58 462', 'M99 72L350 72'],
      /* where the fingers of the glove end (parts of its picture) and how they lean: from the thumb to the little one */
      tips: [[0.081, 0.335, -29], [0.268, 0.078, -16], [0.515, 0.021, 0], [0.732, 0.083, 9], [0.919, 0.2, 24]],
      start: function () { return { bees: ['', '', '', '', ''], hive: false, glove: false, moon: false }; },
      change: function (st, a, i) {
        if (a === 'bees') { st.bees = ['sad', 'sad', 'sad', 'sad', 'sad']; st.hive = true; st.hero = 'hero'; }
        else if (a === 'five') st.hero = 'hero3';
        else if (a === 'cold') st.hero = 'hero';
        else if (a === 'glove') st.glove = true;
        else if (a === 'calm') { st.bees = ['glad', 'glad', 'glad', 'glad', 'glad']; st.hero = 'hero'; }
        else if (a === 'in') st.bees[i] = 'in';
        else if (a === 'last') st.bees[4] = 'last';
        else if (a === 'tuck') st.bees[4] = 'in';
        else if (a === 'cheer') { st.bees = ['in', 'in', 'in', 'in', 'in']; st.hero = 'hero'; }
        else if (a === 'each') st.hero = 'hero';
        else if (a === 'moon') { st.moon = true; st.hero = 'hero'; }
      },
      tip: function (L, i) { var g = L.glove, a = art().glove, w = a.w * g[2] / a.h, t = this.tips[i]; return [g[0] + w * (t[0] - 0.5), g[1] - g[2] * (1 - t[1]) + 7, t[2]]; },
      behind: function (L, pic) {
        var i, s = '';
        for (i = 0; i < 34; i++) s += '<circle cx="' + (i * 347 + 60) % L.w + '" cy="' + ((i * 191) % Math.round(L.h * 0.3) + 14) + '" r="' + (2.2 + i % 3 * 1.3) + '"' + (i % 4 ? '' : ' class="tl-wink"') + '/>';
        return '<defs><radialGradient id="tl-moon"><stop offset="0" stop-color="#fffdf0"/><stop offset=".36" stop-color="#fff3c4"/><stop offset=".39" stop-color="#fff3c4" stop-opacity=".4"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient></defs>' +
          '<g class="tl-stars" fill="#fff8dc">' + s + '</g><circle class="tl-moon" cx="' + L.moon[0] + '" cy="' + L.moon[1] + '" r="185" fill="url(#tl-moon)"/>';
      },
      front: function (L, pic) {
        var W = this, h = L.bee, t = W.tip(L, 4), g = L.glove, z = g[2] * 0.235;
        return '<g class="tl-hive" transform="translate(' + L.hive[0] + ' ' + L.hive[1] + ')"><g class="tl-in">' + pic('hive', L.hive[2]) + '</g></g>' +
          '<g class="tl-thing tl-party tl-glove" transform="translate(' + g[0] + ' ' + g[1] + ')"><g class="tl-in">' + pic('glove', g[2]) + '</g></g>' +
          '<g class="tl-ghost" data-i="4" transform="translate(' + t[0].toFixed(1) + ' ' + t[1].toFixed(1) + ') rotate(' + t[2] + ')">' + pic('beeZ', z * 0.86) + '</g>' +
          [0, 1, 2, 3, 4].map(function (j) {
            var k = j === 4 ? 0.86 : 1;
            return '<g class="tl-thing tl-drag tl-party tl-bee" data-i="' + j + '"><g class="tl-in"><g class="tl-air" style="animation-delay:-' + (j * 0.7) + 's">' + pic('beeS', h * k, 'is-sad') + pic('bee', h * k, 'is-glad') + '</g>' +
              '<g class="tl-nap" transform="rotate(' + W.tips[j][2] + ')">' + pic('beeZ', z * k) + '</g></g></g>';
          }).join('');
      },
      from: function (L) { return [L.ground[0], L.ground[1], 1]; },
      show: function (k, st, asking, at) {
        var L = k.L, c = k.win.classList, W = this;
        c.toggle('is-hive', st.hive); c.toggle('is-glove', st.glove); c.toggle('is-night', st.moon); c.toggle('is-moon', st.moon);
        k.one('.tl-glove').classList.toggle('is-away', !st.glove);
        k.all('.tl-bee').forEach(function (el, j) {
          var s = st.bees[j], q = s === 'in' ? W.tip(L, j) : s === 'last' ? L.ground : L.air[j];
          el.setAttribute('class', 'tl-thing tl-drag tl-party tl-bee is-' + (s || 'away') + (asking === j ? ' is-ask' : ''));
          /* before they come the bees are beyond the edge, so the wind brings them in */
          if (s) k.place(el, q[0], q[1], 1, at); else k.place(el, L.w + 160 + j * 60, q[1] - 90, 1, true);
        });
      },
      react: function (k, a, i) {
        var b = k.all('.tl-bee');
        if (a === 'bees') { k.sound('drop'); k.move(k.one('.tl-hive'), 'shake'); }
        else if (a === 'bee') { k.sound('drop'); k.move(b[i], 'hop'); }
        else if (a === 'five') { k.sound('drop'); k.move(b[4], 'hop'); k.move(k.hero, 'sway'); }
        else if (a === 'cold') k.each(b, 'shake');
        else if (a === 'glove') { k.sound('magic'); k.move(k.hero, 'hop'); }
        else if (a === 'calm') k.each(b, 'hop', 120);
        else if (a === 'in') k.sound('drop');
        else if (a === 'nap') { k.sound('drop'); k.move(b[i], 'hop'); }
        else if (a === 'peek' || a === 'each') k.each(b, 'hop', 130);
        else if (a === 'last' || a === 'cry') k.move(b[4], 'shake');
        else if (a === 'tuck') k.sound('magic');
        else if (a === 'hush') k.move(k.one('.tl-glove'), 'sway');
      }
    },
    '6': {
      wide: { w: 1600, h: 900, hero: [222, 868, 640], stool: [600, 872, 215], basket: [578, 886, 236], bug: [1118, 752, 372], feet: [872, 196, 84], legs: [890, 994, 1098, 1202, 1306, 1410], sign: [625, 330],
        guests: [['beetle', 585, 884, 262], ['fly', 900, 345, 180], ['fly', 1465, 330, 170], ['beetle', 1540, 888, 170]], bow: [930, 700, 590] },
      tall: { w: 900, h: 1300, hero: [235, 800, 620], stool: [665, 800, 210], basket: [660, 806, 236], bug: [452, 1150, 340], feet: [1264, 180, 78], legs: [236, 333, 430, 527, 624, 721], sign: [745, 330],
        guests: [['beetle', 640, 806, 250], ['fly', 480, 215, 165], ['fly', 800, 745, 150], ['beetle', 842, 1272, 160]], bow: [560, 640, 480] },
      bg: 'wet6', who: 'six', done: 'shoe', arcs: ['M322 92C190 80 62 236 66 420', 'M66 420C66 595 328 595 328 420C328 245 66 245 66 420'],
      start: function () { return { bug: '', shoes: ['', '', '', '', '', ''], basket: false, bow: false, party: false }; },
      change: function (st, a, i) {
        if (a === 'bug') { st.bug = 'sad'; st.hero = 'hero'; }
        else if (a === 'six') st.hero = 'hero3';
        else if (a === 'bring') { st.basket = true; st.shoes[i] = st.shoes[i + 1] = 'hand'; }
        else if (a === 'lost') st.shoes[i] = 'hand';
        else if (a === 'shoe') { st.shoes[i] = 'on'; if (i === 5) st.bug = 'glad'; }
        else if (a === 'cheer') { st.bug = 'glad'; st.shoes = ['on', 'on', 'on', 'on', 'on', 'on']; st.hero = 'hero'; st.bow = true; }
        else if (a === 'palm') st.hero = 'hero';
        else if (a === 'run') { st.basket = false; st.hero = 'hero'; }
        else if (a === 'party') st.party = true;
      },
      /* a boot in the basket: left or right */
      slot: function (L, i) { return [L.basket[0] + L.basket[2] * (i % 2 ? 0.17 : -0.13), L.basket[1] - L.basket[2] * 0.36]; },
      behind: function (L, pic) {
        var b = L.bow, q = L.stool;
        return '<defs><linearGradient id="tl-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="tl-air" maskUnits="userSpaceOnUse" x="' + (b[0] - b[2] - 20) + '" y="' + (b[1] - b[2] - 20) + '" width="' + (b[2] * 2 + 40) + '" height="' + (b[2] + 20) + '"><rect x="' + (b[0] - b[2] - 20) + '" y="' + (b[1] - b[2] - 20) + '" width="' + (b[2] * 2 + 40) + '" height="' + (b[2] + 20) + '" fill="url(#tl-fade)"/></mask></defs>' +
          '<g class="tl-bow" fill="none" stroke-width="17" mask="url(#tl-air)">' + ['#f0605a', '#f7a23b', '#f7dc4a', '#6cc56a', '#4aa8e0', '#6a72d6', '#a867cf'].map(function (c, i) {
          var r = b[2] - i * 17; return '<path stroke="' + c + '" d="M' + (b[0] - r) + ' ' + b[1] + 'A' + r + ' ' + r + ' 0 0 1 ' + (b[0] + r) + ' ' + b[1] + '"/>';
        }).join('') + '</g><g class="tl-stool" transform="translate(' + q[0] + ' ' + q[1] + ')">' + pic('stool', q[2]) + '</g>';
      },
      front: function (L, pic) {
        var b = L.bug, f = L.feet, c = L.basket, h = c[2], w = art().basket.w * h / art().basket.h, lk = f[1] / art().leg.h, lw = art().leg.w * lk * 0.11;
        /* the leg itself is right of the middle of its picture, and so is the opening of the boot: they stand one over the other.
           In the picture of the boot (218 × 190) the opening is an ellipse 104 × 16 around 154, 15 */
        var q = f[2] / art().boot.h, bx = 45.5 * q - 8.2 * lk;
        function boot(cls) { return '<g' + (cls ? ' class="' + cls + '"' : '') + ' transform="translate(' + -bx.toFixed(1) + ' 0)">' + pic('boot', f[2]) + '</g>'; }
        function n(v) { return (v * q).toFixed(1); }
        var front = '<clipPath id="tl-cuff"><path d="M' + n(-112) + ' 4V' + n(-196) + 'H' + n(-7) + 'V' + n(-175) + 'A' + n(52.5) + ' ' + n(8.5) + ' 0 0 0 ' + n(98) + ' ' + n(-175) + 'V' + n(-196) + 'H' + n(112) + 'V4z"/></clipPath>';
        function at(x, y, body, cls, more) { return '<g class="' + cls + '"' + (more || '') + ' transform="translate(' + x + ' ' + y + ')">' + body + '</g>'; }
        return '<defs><clipPath id="tl-rim"><path d="M' + -w / 2 + ' ' + -h * 0.5 + 'A' + w / 2 + ' ' + h * 0.06 + ' 0 0 0 ' + w / 2 + ' ' + -h * 0.5 + 'V4H' + -w / 2 + 'z"/></clipPath>' + front + '</defs>' +
          at(c[0], c[1], pic('basket', h), 'tl-basket') +
          '<g class="tl-thing tl-party tl-bug"><g class="tl-in">' +
          L.legs.map(function (x, j) { return at(x, f[0], '<g class="tl-in"><g transform="translate(0 3)">' + boot('tl-heel') + '</g><g class="tl-lift" style="--up:' + -f[2] + 'px"><g transform="translate(' + -lw.toFixed(1) + ' 0)">' + pic('leg', f[1]) + '</g></g></g>', 'tl-leg'); }).join('') +
          at(b[0], b[1], pic('bugS', b[2], 'is-sad') + pic('bug', b[2], 'is-glad'), 'tl-shell') +
          at(L.legs[5], f[0] + 3, boot(), 'tl-ghost', ' data-i="5"') +
          [0, 1, 2, 3, 4, 5].map(function (j) { return '<g class="tl-thing tl-drag tl-boot" data-i="' + j + '"><g class="tl-in">' + boot('tl-whole') + '<g transform="translate(' + -bx.toFixed(1) + ' 0)"><g clip-path="url(#tl-cuff)">' + pic('boot', f[2]) + '</g></g></g></g>'; }).join('') + '</g></g>' +
          at(c[0], c[1], '<g clip-path="url(#tl-rim)">' + pic('basket', h) + '</g>', 'tl-basket is-front') +
          L.guests.map(function (g) { return at(g[1], g[2], '<g class="tl-in">' + pic(g[0], g[3]) + '</g>', 'tl-thing tl-party tl-guest is-' + g[0]); }).join('');
      },
      from: function (L) { var q = this.slot(L, 5); return [q[0], q[1], 1]; },
      show: function (k, st, asking, at) {
        var L = k.L, c = k.win.classList, W = this, legs = k.all('.tl-leg');
        c.toggle('is-stool', !st.bug); c.toggle('is-basket', st.basket); c.toggle('is-bow', st.bow); c.toggle('is-party', st.party);
        k.one('.tl-bug').setAttribute('class', 'tl-thing tl-party tl-bug ' + (st.bug ? 'is-' + st.bug : 'is-away'));
        k.all('.tl-boot').forEach(function (el, j) {
          var s = st.shoes[j], q = W.slot(L, j);
          el.setAttribute('class', 'tl-thing tl-drag tl-boot' + (s ? '' : ' is-away') + (s === 'on' ? ' is-worn' : '') + (asking === j ? ' is-ask' : ''));
          legs[j].setAttribute('class', 'tl-leg' + (s === 'on' ? ' is-worn' : ''));
          [el, legs[j]].forEach(function (g) { g.style.setProperty('--wait', at ? '0s' : '.86s'); });
          if (s === 'on') k.place(el, L.legs[j], L.feet[0] + 3, 1, at); else k.place(el, q[0], q[1], 1, at || !s);
        });
      },
      react: function (k, a, i) {
        var b = k.one('.tl-bug'), legs = k.all('.tl-leg'), boots = k.all('.tl-boot');
        function step(j) { k.sound('drop'); k.move(legs[j], 'hop'); k.move(boots[j], 'hop'); }
        if (a === 'bug') { k.sound('drop'); k.move(b, 'shake'); }
        else if (a === 'cold') k.move(b, 'shake');
        else if (a === 'leg') step(i);
        else if (a === 'six') { step(5); k.move(k.hero, 'sway'); }
        else if (a === 'bring') { k.sound('drop'); k.move(k.hero, 'hop'); }
        else if (a === 'lost') { k.sound('drop'); k.move(boots[i], 'hop'); }
        else if (a === 'shoe') {
          var up = legs[i].querySelector('.tl-lift'); up.classList.remove('do-lift'); void up.getBoundingClientRect(); up.classList.add('do-lift');
          if (i === 5) k.sound('magic'); else k.later(function () { k.sound('drop'); }, 1150);
        }
        else if (a === 'stamp') { k.each(legs, 'hop', 90); k.each(boots, 'hop', 90); }
        else if (a === 'palm') k.move(k.hero, 'sway');
        else if (a === 'run') k.move(b, 'hop');
        else if (a === 'party' || a === 'dance') { if (a === 'party') k.sound('good'); k.each(k.all('.tl-party'), 'hop', 150); }
      }
    }
  };
  var NS = 'http://www.w3.org/2000/svg', parts = null;
  function art() {
    if (!parts) { var el = document.getElementById('art-tales'); parts = JSON.parse(el.textContent); el.parentNode.removeChild(el); }
    return parts;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  /* what the narrator is given: the phrase without its line breaks and without a dash at the edge */
  function spoken(q) { return q.replace(/\s*\n\s*/g, ' ').replace(/^\s*—\s*|\s*—\s*$/g, '').trim(); }
  function start(W) { var s = W.start(); s.hero = 'hero'; s.sign = false; return s; }
  /* the lasting part of a step: what stays on the picture after it */
  function change(W, st, act) {
    var a = act.split(' ');
    if (a[0] === 'hello' || a[0] === 'help') st.hero = 'hero';
    else if (a[0] === 'call' || a[0] === 'fingers') st.hero = 'hero3';
    else if (a[0] === 'sign') { st.sign = true; st.hero = 'hero3'; }
    else W.change(st, a[0], +a[1]);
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
      var T = TEXT[o.digit], pages = T[o.lang], acts = T.act[o.lang], W = WORLD[o.digit], G = o.song && T.song && T.song.lang === o.lang ? T.song : null, Q = SING[o.lang], S = null, when = null, A = art(), H = W.who, box = document.createElement('div'), L = null, k = { hero: null, one: function (q) { return stage.querySelector(q); }, all: function (q) { return stage.querySelectorAll(q); }, pic: pic, place: place, move: move, each: each, later: later, sound: sound };
      var choice = null, begun = false, page = 0, turn = 0, gone = false, st = start(W), asking = -1, since = 0, drag = null, res = { done: false, drawn: false, helped: false }, timers = [];
      box.className = 'tl-box' + (/\n/.test(pages.join()) ? ' is-verse' : '');
      box.innerHTML = '<div class="tl-win is-d' + o.digit + (o.reduce ? ' is-still' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
        '<div class="tl-field"><img class="tl-back" alt="" draggable="false" src="' + A[W.bg].src + '"><div class="tl-gloom"></div><div class="tl-stage"></div>' +
        '<button type="button" class="tl-listen" aria-label="' + esc(o.listenLabel) + '">' + o.listenIcon + '</button>' +
        '<button type="button" class="tl-close" aria-label="' + esc(o.closeLabel) + '">×</button></div>' +
        '<div class="tl-foot"><p class="tl-text" aria-live="polite"></p>' +
        '<button type="button" class="tl-next" aria-label="' + esc(o.nextLabel) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg></button></div></div>';
      document.body.appendChild(box);
      var win = box.querySelector('.tl-win'), stage = box.querySelector('.tl-stage'), text = box.querySelector('.tl-text'), next = box.querySelector('.tl-next'), ready = false;
      k.win = win;
      function later(f, ms) { var id = setTimeout(function () { if (!gone) f(); }, ms); timers.push(id); return id; }
      function wait(ms) { return new Promise(function (r) { later(r, ms); }); }
      function sound(n) { if (o.sound && (!S || pad)) o.sound(n); }

      /* ---------- the picture ---------- */
      function pic(name, h, cls) {
        var a = A[name], w = a.w * h / a.h;
        return '<image class="' + (cls || '') + '" href="' + a.src + '" x="' + (-w / 2).toFixed(1) + '" y="' + -h + '" width="' + w.toFixed(1) + '" height="' + h + '"/>';
      }
      function build() {
        var r = stage.getBoundingClientRect(), want = r.width < r.height ? W.tall : W.wide;
        if (want === L) return;
        k.L = L = want;
        var hh = L.hero[2], hw = A[H].w * hh / A[H].h, d = A[H].digit;
        stage.innerHTML = '<svg viewBox="0 0 ' + L.w + ' ' + L.h + '" preserveAspectRatio="xMidYMax meet"><g class="tl-behind">' + W.behind(L, pic) + '</g>' +
          '<g class="tl-sign" transform="translate(' + L.sign[0] + ' ' + L.sign[1] + ')"><g><rect x="-120" y="-150" width="240" height="280" rx="46"/><text y="88" text-anchor="middle">' + o.digit + '</text></g></g>' +
          '<g class="tl-hero" transform="translate(' + L.hero[0] + ' ' + L.hero[1] + ')"><g class="tl-in">' + pic(H, hh, 'is-hero') + pic(H + '3', hh, 'is-hero3') +
          /* two strokes along the digit, drawn in a frame of 387 × 595 laid over the digit itself */
          '<g class="tl-arcs" transform="translate(' + (hw * (d[0] - 0.5)).toFixed(1) + ' ' + (hh * (d[1] - 1)).toFixed(1) + ') scale(' + (hw * (d[2] - d[0]) / 387).toFixed(4) + ' ' + (hh * (d[3] - d[1]) / 595).toFixed(4) + ')">' + W.arcs.map(function (p) { return '<path pathLength="1" d="' + p + '"/>'; }).join('') + '</g></g></g>' +
          '<g class="tl-front">' + W.front(L, pic) + '</g></svg>';
        k.svg = stage.firstChild; k.hero = k.one('.tl-hero');
        show(true);
      }
      function place(el, x, y, k, at) {
        el.style.transitionDuration = at ? '0s' : '';
        el.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')';
      }
      /* put everything where the state says; at — without the way there */
      function show(at) {
        win.classList.toggle('is-sign', st.sign); k.hero.classList.toggle('is-three', st.hero === 'hero3');
        W.show(k, st, asking, at);
        Array.prototype.forEach.call(k.all('.tl-ghost'), function (g) { g.classList.toggle('is-on', asking === +g.getAttribute('data-i')); });
        win.setAttribute('data-state', JSON.stringify(st));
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
        change(W, st, word); show(false);
        if (a[0] === 'arcs') { win.classList.remove('is-arcs'); void win.offsetWidth; win.classList.add('is-arcs'); }
        else if (a[0] === 'hello' || a[0] === 'help' || a[0] === 'call' || a[0] === 'fingers') move(k.hero, a[0] === 'help' ? 'hop' : 'sway');
        else if (a[0] === 'cheer') { move(k.hero, 'hop'); sound('good'); }
        else if (a[0] === 'sing') { party(220); later(function () { party(220); }, 1100); }
        else if (a[0] === 'sign') { move(k.hero, 'hop'); sound('magic'); }
        else W.react(k, a[0], i);
      }
      function party(gap) { each(k.all('.tl-party'), 'hop', gap); }
      /* the thing that waits for the child */
      function mine() { return k.one('.tl-thing[data-i="' + asking + '"]'); }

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
        var s = start(W), i;
        for (i = 0; i < n; i++) acts[i].forEach(function (w) { change(W, s, w); });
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
        st = before(n); show(n === 0 || !ready); ready = true;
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
        asking = i; since = Date.now(); show(false); nudge(0);
      }
      function nudge(n) {
        var my = turn;
        later(function () {
          if (my !== turn || asking < 0) return;
          if (!drag) { move(mine(), 'hop'); if (n < 3 && !S) o.voice(spoken(pages[page][pages[page].length - 1])); }
          nudge(n + 1);
        }, 7000);
      }
      function given() {
        if (asking < 0) return;
        var i = asking; asking = -1; drag = null; res.helped = true;
        turn++; if (!S) o.stop(); act(W.done + ' ' + i);
        var my = turn;
        wait(S ? 500 : 900).then(function () { if (my === turn && !gone) forward(); });
      }
      function at(e) { var p = k.svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(k.svg.getScreenCTM().inverse()); }
      stage.addEventListener('pointerdown', function (e) {
        var g = e.target.closest('.tl-thing, .tl-ghost, .tl-hero'); if (!g) return;
        e.preventDefault();
        var step = asking >= 0 && g.getAttribute('data-i') === String(asking);
        if (!step) { move(g, 'hop'); return; }
        if (!g.classList.contains('tl-drag')) { given(); return; }
        drag = { id: e.pointerId, p: at(e) };
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      });
      stage.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id || asking < 0) return;
        var p = at(e), f = W.from(L);
        place(k.one('.tl-drag[data-i="' + asking + '"]'), f[0] + p.x - drag.p.x, f[1] + p.y - drag.p.y, Math.max(0.85, f[2]), true);
      });
      function drop(e) { if (drag && e.pointerId === drag.id) given(); }
      stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);

      /* ---------- drawing the digit with a finger ---------- */
      var pad = null, strokes = [], cur = null, tries = 0;
      /* a dot counts when the line touches it; after several tries the dots that are left grow and forgive more */
      function near() { return tries < 4 ? 0.036 : 0.055; }
      function left() { return Write.traced(o.digit, strokes, near()).hit.filter(function (h) { return !h; }).length; }
      function paint() { if (pad) Write.paint(pad, o.digit, strokes, 1, near()); }
      function draw() {
        var my = ++turn, D = T.draw[o.lang];
        o.stop(); asking = -1; since = Date.now(); st = before(pages.length); show(false);
        win.classList.add('is-draw'); win.setAttribute('data-page', 'draw'); next.classList.remove('is-wait');
        pad = document.createElement('canvas'); pad.className = 'tl-pad'; pad.setAttribute('role', 'img'); pad.setAttribute('aria-label', D[0]);
        stage.parentNode.appendChild(pad); fitPad();
        words(D.slice(0, 2), 0);
        tell(D[0]).then(function (go) { if (go) { words(D.slice(0, 2), 1); return tell(D[1]); } });
        function spot(e) { var r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
        /* the line has to stay on the digit (Oleg, 26.12); a small hand gets some room around it, and more after several tries */
        function on(a, b) { return Write.onSign(o.digit, a, b, tries < 4 ? 4 : 7); }
        function wipe() {
          strokes = []; cur = null; last = null; tries++; paint(); sound('drop');
          if (!o.reduce) { pad.classList.remove('is-oops'); void pad.offsetWidth; pad.classList.add('is-oops'); }
          if (tries === 1 || tries % 4 === 3) { turn++; o.stop(); words(D.slice(0, 2), 1); tell(D[1]); }
        }
        pad.addEventListener('pointerdown', function (e) {
          if (res.drawn) return;
          e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) {}
          var p = spot(e); if (!on(p, p)) return;   /* a touch beside the digit draws nothing */
          cur = [p]; strokes.push(cur); paint();
        });
        pad.addEventListener('pointermove', function (e) {
          if (!cur || res.drawn) return;
          e.preventDefault(); var p = spot(e);
          /* the line has left the digit: it is wiped off, and the child starts anew */
          if (!on(cur[cur.length - 1], p)) { wipe(); return; }
          cur.push(p); paint();
          /* the last dot is lit: the digit is ready when the line has come to its middle or has gone past it */
          if (left()) { last = null; return; }
          var d = nearest(p);
          if (d < 0.014 || (last !== null && d > last)) drawn(); else last = d;
        });
        var last = null;
        function nearest(p) { return Math.min.apply(null, Write.trail(o.digit).dots.map(function (d) { return Math.hypot(d[0] - p[0], d[1] - p[1]); })); }
        function up() {
          if (!cur || res.drawn) return;
          cur = null; tries++;
          /* every dot is needed; the child may lift the finger and add lines as often as they like */
          if (!left()) drawn();
          else { paint(); if (tries % 4 === 3) { turn++; o.stop(); words(D.slice(0, 2), 1); tell(D[1]); } }
        }
        pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
        function drawn() {
          res.drawn = true; cur = null; turn++; o.stop(); sound('good'); move(k.hero, 'hop');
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
        el.innerHTML = '<button type="button" data-way="sing">' + NOTES + '<b>' + esc(Q.sing) + '</b></button><button type="button" data-way="read">' + BOOK + '<b>' + esc(Q.read) + '</b></button>';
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
      function ways() { turn++; o.stop(); words([Q.ask], 0); move(k.hero, 'sway'); o.voice(spoken(Q.ask)); }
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
      /* the child who goes on tapping «next» skips neither the step just asked for nor the drawing */
      next.addEventListener('click', function () { if ((pad || asking >= 0) && Date.now() - since < 700) since = Date.now(); else if (pad) close(); else if (asking >= 0) given(); else forward(); });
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
  /* the languages in which the child gets tales: the Hebrew one is written and recorded, but waits until there are more of them (2.77) */
  var SHOWN = { ru: true };
  function written(lang) { return Object.keys(TEXT).filter(function (d) { return !!TEXT[d][lang]; }); }
  function list(lang) { return SHOWN[lang] ? written(lang) : []; }
  /* the cover for the album: the place of the tale and its hero */
  function cover(d) {
    var A = art(), W = WORLD[d];
    return { bg: A[W.bg].src, hero: A[W.who].src };
  }
  /* every phrase of the tales, for the list of recordings */
  function lines(lang) {
    var out = [];
    written(lang).forEach(function (d) {
      TEXT[d][lang].concat([TEXT[d].draw[lang]], TEXT[d].song && TEXT[d].song.lang === lang ? [[SING[lang].ask]] : []).forEach(function (p) { p.map(spoken).forEach(function (q) { if (out.indexOf(q) < 0) out.push(q); }); });
    });
    return out;
  }
  return { open: open, lines: lines, has: function (d, lang) { return list(lang).indexOf(d) >= 0; }, list: list, drawing: function (d, lang) { return TEXT[d].draw[lang].map(spoken); }, cover: cover, BOOK: BOOK };
})();
if (typeof module !== 'undefined') module.exports = Tales;
