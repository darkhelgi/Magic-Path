/* one language at a time: from the address (#he), else from the browser; without scripts all three are shown */
(function () {
  var all = ['ru', 'he', 'en'];
  function show() {
    var l = location.hash.slice(1);
    if (all.indexOf(l) < 0) { l = String(navigator.language || '').slice(0, 2).replace('iw', 'he'); if (all.indexOf(l) < 0) l = 'en'; }
    all.forEach(function (x) {
      document.getElementById(x).hidden = x !== l;
      var a = document.querySelector('.langs a[href="#' + x + '"]');
      if (x === l) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.documentElement.lang = l; document.title = document.querySelector('#' + l + ' h1').textContent;
    scrollTo(0, 0);
  }
  addEventListener('hashchange', show); show();
})();
