/* Shekel coins (2.38): a handful of Israeli coins — 10, 5, 2 and 1 shekel — lies on the path, the child counts how
   many shekels there are in all and picks the sum. The total stays inside the age stage's number range (max).
   Coins.make(max, lang, r) gives a task of the 'look' kind, so the game shows and voices it like the other picture
   tasks: prompt, q (question), ok / no (said after a right or a wrong answer), labels for the answer buttons. */
var Coins = (function () {
  'use strict';
  /* the real coins: 10 ₪ gold centre in a silver ring, 5 ₪ silver with twelve sides, 2 ₪ and 1 ₪ round silver;
     sizes follow the real diameters (23, 24, 21.6 and 18 mm) */
  var SIZE = { 10: 1.0, 5: 1.04, 2: 0.94, 1: 0.8 };
  function poly(n, r) {
    var p = [], i, a;
    for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n - Math.PI / 2; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); }
    return p.join(' ');
  }
  function svg(d) {
    var body;
    if (d === 10) {
      body = '<circle cx="50" cy="50" r="47" fill="url(#cs-silver)" stroke="#7d8790" stroke-width="2.5"/>' +
        '<circle cx="50" cy="50" r="33" fill="url(#cs-gold)" stroke="#a37a1c" stroke-width="2"/>';
    } else if (d === 5) {
      body = '<polygon points="' + poly(12, 47) + '" fill="url(#cs-silver)" stroke="#7d8790" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="50" r="38" fill="none" stroke="#9aa4ad" stroke-width="1.5"/>';
    } else {
      body = '<circle cx="50" cy="50" r="47" fill="url(#cs-silver)" stroke="#7d8790" stroke-width="2.5"/>' +
        '<circle cx="50" cy="50" r="39" fill="none" stroke="#9aa4ad" stroke-width="1.5"' + (d === 2 ? ' stroke-dasharray="3 3"' : '') + '/>';
    }
    var ink = d === 10 ? '#5a3d00' : '#2f3a44';
    return '<svg class="coin" data-d="' + d + '" viewBox="0 0 100 100" style="--k:' + SIZE[d] + '" aria-hidden="true">' +
      '<defs><radialGradient id="cs-silver" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#cfd6dc"/><stop offset="1" stop-color="#97a2ab"/></radialGradient>' +
      '<radialGradient id="cs-gold" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#e9bf45"/><stop offset="1" stop-color="#b8861b"/></radialGradient></defs>' +
      body + '<text x="50" y="' + (d === 10 ? 52 : 50) + '" text-anchor="middle" dominant-baseline="central" font-family="Arial, sans-serif" font-weight="700" font-size="' +
      (d === 10 ? 34 : 44) + '" fill="' + ink + '">' + d + '</text>' +
      '<text x="50" y="' + (d === 10 ? 75 : 80) + '" text-anchor="middle" dominant-baseline="central" font-family="Arial, sans-serif" font-weight="700" font-size="13" fill="' + ink + '">₪</text></svg>';
  }
  function ruNoun(n) {
    var a = n % 10, b = n % 100;
    return (a === 1 && b !== 11) ? 'шекель' : (a >= 2 && a <= 4 && (b < 10 || b >= 20)) ? 'шекеля' : 'шекелей';
  }
  function heSum(n) { return n === 1 ? 'שֶׁקֶל אֶחָד' : n + ' שְׁקָלִים'; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  /* which coins fit the range: 10 only from 11 up, 5 only from 7 up, so a single coin is never the whole range */
  function kinds(max) { return [10, 5, 2, 1].filter(function (d) { return d === 1 || d === 2 || (d === 5 && max >= 7) || (d === 10 && max >= 11); }); }
  /* a set of 2 to 6 coins (2 to 4 when the range is small) with a total from 3 to max; bigger coins come first */
  function pickCoins(max, r) {
    var ds = kinds(max), most = max <= 5 ? 4 : 6, i, k;
    for (i = 0; i < 60; i++) {
      var want = 3 + Math.floor(r() * (max - 2)), left = want, set = [];
      while (left > 0 && set.length < most) {
        var fit = ds.filter(function (d) { return d <= left; });
        /* lean to the bigger coins, so a large sum is not twenty ones */
        k = fit[Math.min(fit.length - 1, Math.floor(r() * r() * fit.length))];
        set.push(k); left -= k;
      }
      if (left || set.length < 2) continue;
      /* at least two different coins once the range allows more than ones and twos */
      if (ds.length > 2 && set.every(function (d) { return d === set[0]; })) continue;
      return set.sort(function (a, b) { return b - a; });
    }
    return [2, 1];
  }
  function sumOf(set) { return set.reduce(function (s, d) { return s + d; }, 0); }
  /* wrong answers: one or two off, the number of coins (counting coins, not shekels), a coin too many or too few */
  function options(set, max, r) {
    var ans = sumOf(set), n = set.length, top = Math.max(max, ans); /* no answer above the range */
    function ok(v) { return v >= 1 && v <= top && v !== ans; }
    var tempting = [n, ans - set[set.length - 1] /* the last coin forgotten */, ans + set[set.length - 1] /* one coin counted twice */]
      .filter(ok);
    var near = shuffle([ans - 1, ans + 1, ans - 2, ans + 2].filter(ok), r), wrong = [];
    if (tempting.length) wrong.push(tempting[0]);
    near.concat(shuffle(tempting.slice(1), r)).forEach(function (v) { if (wrong.length < 3 && wrong.indexOf(v) < 0) wrong.push(v); });
    for (var d = 3; wrong.length < 3 && d < 40; d++) [ans + d, ans - d].forEach(function (v) { if (wrong.length < 3 && ok(v) && wrong.indexOf(v) < 0) wrong.push(v); });
    return shuffle([ans].concat(wrong), r);
  }
  function make(max, lang, r) {
    r = r || Math.random;
    var set = pickCoins(Math.max(4, max), r), ans = sumOf(set), he = lang === 'he';
    /* older children sometimes get the coins mixed up, not sorted from big to small */
    var shown = max > 10 && r() < 0.4 ? shuffle(set, r) : set;
    var t = { kind: 'look', sub: 'coins', stat: 'look:coins', coins: set.slice(), labels: {}, answer: String(ans), key: 'coins:' + set.join('+') };
    t.options = options(set, max, r).map(String);
    t.options.forEach(function (o) { t.labels[o] = '<span class="coin-ans">' + o + '<small> ₪</small></span>'; });
    t.prompt = '<div class="coins" dir="ltr" role="img" aria-label="' + set.join(' + ') + ' ₪">' + shown.map(svg).join('') + '</div>';
    var sum = '⁦' + shown.join(' + ') + ' = ' + ans + '⁩';
    if (he) {
      t.q = 'כַּמָּה שְׁקָלִים יֵשׁ כָּאן בְּסַךְ הַכֹּל?';
      t.ok = 'בְּסַךְ הַכֹּל ' + heSum(ans) + '. ' + sum;
      t.no = 'נִסְפֹּר יַחַד: ' + sum + '. בְּסַךְ הַכֹּל ' + heSum(ans) + '.';
    } else {
      t.q = 'Сколько здесь всего шекелей?';
      t.ok = 'Всего ' + ans + ' ' + ruNoun(ans) + '. ' + sum;
      t.no = 'Посчитаем вместе: ' + sum + '. Всего ' + ans + ' ' + ruNoun(ans) + '.';
    }
    return t;
  }
  return { make: make, svg: svg, pickCoins: pickCoins, kinds: kinds };
})();
if (typeof module !== 'undefined') module.exports = Coins;
