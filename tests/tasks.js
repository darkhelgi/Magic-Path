// Task-generation check: loads the game's own logic code in a sandbox and generates tasks.
const fs = require('fs'), vm = require('vm');
const dir = process.argv[2];
const f = n => fs.readFileSync(dir + '/' + fs.readdirSync(dir).find(x => x.endsWith('_' + n + '.js')), 'utf8');
const main = fs.readFileSync(dir + '/' + fs.readdirSync(dir).find(x => x.includes('_main')), 'utf8');
const ctx = { console, Math, String, Object, Array, JSON, navigator: { language: 'ru-RU' }, ZLS: { getItem: () => null, setItem() {} } };
vm.createContext(ctx);
vm.runInContext(f('lang') + '\n;this.tr=tr;', ctx);
vm.runInContext(f('logic') + '\n;this.LogicRu=LogicRu;', ctx);
vm.runInContext(f('logic-he') + '\n;this.LogicHe=LogicHe;', ctx);
// pieces of the main script: hearing tasks, reading tasks, number options, word pictures
function cut(a, b) { const i = main.indexOf(a), j = main.indexOf(b, i); if (i < 0 || j < 0) throw new Error('cut ' + a); return main.slice(i, j); }
const hear = cut('  var POS = {', '  function hearQuestion');
const read = cut('  function readable(pl)', '  /* ---------- hearing the word');
const readT = cut('  function readTask(pl)', '  /* ---------- harder kinds');
const numO = cut('  function numOptions(', '  function reshape(');
const picLine = main.split('\n').find(l => l.trim().startsWith('var WORD_PIC ='));
const pics = Object.keys(JSON.parse(picLine.slice(picLine.indexOf('{'), picLine.lastIndexOf('}') + 1)));
vm.runInContext('var LANG="ru", Logic=LogicRu, S={recent:[]};' + read + readT + hear + numO +
  ';this.api={setLang:function(l){LANG=l;Logic=l==="he"?LogicHe:LogicRu;tr.girl=null;},soundTask:soundTask,syllTask:syllTask,readTask:readTask,numOptions:numOptions,hearSay:hearSay,syllablesOf:syllablesOf,ruClear:typeof ruClear==="function"?ruClear:null,soundsOf:soundsOf};', ctx);
const A = ctx.api, R = Math.random;
const bad = [], cnt = {}; let total = 0;
function err(t, m) { if (bad.length < 60) bad.push(m + ' :: ' + JSON.stringify(t).slice(0, 220)); }
function check(t, lang, lvl) {
  total++; cnt[t.kind + ':' + (t.sub || t.op)] = (cnt[t.kind + ':' + (t.sub || t.op)] || 0) + 1;
  if (!t.options || t.options.indexOf(t.answer) < 0) err(t, 'answer missing');
  if (new Set(t.options).size !== t.options.length) err(t, 'duplicate options');
  if (t.kind === 'math') {
    const a = +t.a, b = +t.b, ans = t.op === '+' ? a + b : a - b;
    if (String(ans) !== t.answer) err(t, 'wrong sum');
    if (ans < 0) err(t, 'negative');
    t.options.forEach(o => { if (+o < 0) err(t, 'negative option'); });
    if (t.op === '+' && t.options.indexOf('0') >= 0) err(t, '0 offered for a sum');
  } else {
    if (t.emoji && pics.indexOf(t.emoji) < 0 && ['sound', 'syll', 'read'].indexOf(t.sub) < 0) err(t, 'no picture ' + t.emoji);
    if (lang === 'he' && (t.sub === 'first' || t.sub === 'last' || t.sub === 'missing')) {
      t.options.forEach(o => { if (/ּ/.test(o) && !/^[בכפ]ּ$/.test(o)) err(t, 'dagesh on ' + o); });
    }
    if (lang === 'ru' && t.sub === 'first' && t.word.charAt(0) !== t.answer) err(t, 'first letter wrong');
    if (lang === 'ru' && t.sub === 'last') { const w = t.word.replace(/[ЬЪ]$/, ''); if (w.slice(-1) !== t.answer) err(t, 'last letter wrong'); }
  }
}
const stats = { sound: {}, voicedBad: [], vowelBad: [] };
for (const lang of ['ru', 'he']) {
  A.setLang(lang);
  const L = lang === 'he' ? ctx.LogicHe : ctx.LogicRu;
  for (let lvl = 1; lvl <= 6; lvl++) {
    const plan = L.levelPlan(lvl);
    for (let i = 0; i < 4000; i++) {
      const t = lang === 'he' ? L.nextTask(plan, [], i % 3 ? ['math'] : ['letter', 'letter'], R, [], []) : L.nextTask(plan, [], i % 3 ? ['math'] : ['letter', 'letter'], R, [], []);
      if (t) check(t, lang, lvl);
    }
    for (let i = 0; i < 500; i++) {
      const s = A.soundTask(plan); if (s) { check(s, lang, lvl); const k = s.word + ' / ' + s.target + ' / ' + s.answer; stats.sound[k] = 1; if (s.word.indexOf(s.hit) < 0) err(s, 'sound not in word'); }
      const y = A.syllTask(plan); if (y) check(y, lang, lvl);
      const r = A.readTask(plan); if (r) { check(r, lang, lvl); if (pics.indexOf(r.answer) < 0) err(r, 'read: no picture'); }
    }
  }
  // number options for the missing-number forms
  for (let i = 0; i < 3000; i++) {
    const max = 10 + 5 * (i % 5), a = 1 + Math.floor(R() * (max - 1)), b = 1 + Math.floor(R() * (max - a)), o = A.numOptions(b, [b + 1, b - 1, a + b, b + 2, a], max);
    if (o.indexOf('0') >= 0) bad.push('numOptions 0 ' + o); if (new Set(o).size !== 4) bad.push('numOptions dup ' + o);
  }
}
// Russian sound list for review
const ru = Object.keys(stats.sound).filter(k => /[А-Я]/.test(k));
const vowelT = ru.filter(k => /\/ [АОУЫИЭЕЁЮЯ] \//.test(k));
const devoiced = ru.filter(k => { const [w, l, pos] = k.split(' / '); const i = w.indexOf(l); return /[БВГДЖЗ]/.test(l) && (pos === 'end' || /[ПФКТШСХЦЧЩ]/.test(w.charAt(w.indexOf(l) + 1))); });
console.log(JSON.stringify({ total, cnt, nbad: bad.length, bad: bad.slice(0, 30), ruSoundPairs: ru.length, vowelTargets: vowelT, devoiced }, null, 1));
fs.writeFileSync('/tmp/ru-sound-pairs.txt', ru.sort().join('\n'));
const he = Object.keys(stats.sound).filter(k => !/[А-Я]/.test(k));
fs.writeFileSync('/tmp/he-sound-pairs.txt', he.sort().join('\n'));
