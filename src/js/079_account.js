/* The parent's password on this device (2.46): only a salted, repeated SHA-256 is kept, so the parents' page opens
   without the internet too. Written out in plain JavaScript, because crypto.subtle is missing where the game is opened
   as a file on some tablets. */
var PassHash = (function () {
  var ROUNDS = 20000, K = [], H0 = [];
  (function () {
    function frac(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    for (var n = 2; K.length < 64; n++) {
      var prime = true;
      for (var d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (!prime) continue;
      if (H0.length < 8) H0.push(frac(Math.sqrt(n)));
      K.push(frac(Math.cbrt(n)));
    }
  })();
  function sha(bytes) {
    var n = bytes.length, len = ((n + 8) >> 6) + 1, w = new Int32Array(len * 16), h = H0.slice(), m = new Int32Array(64), i, j;
    for (i = 0; i < n; i++) w[i >> 2] |= bytes[i] << (24 - (i & 3) * 8);
    w[n >> 2] |= 128 << (24 - (n & 3) * 8);
    w[len * 16 - 1] = n * 8;
    for (j = 0; j < w.length; j += 16) {
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], q = h[7];
      for (i = 0; i < 64; i++) {
        if (i < 16) m[i] = w[j + i];
        else {
          var x = m[i - 15], y = m[i - 2];
          m[i] = (m[i - 16] + m[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10))) | 0;
        }
        var t1 = (q + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[i] + m[i]) | 0;
        var t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        q = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + q) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 32; i++) out[i] = h[i >> 2] >>> (24 - (i & 3) * 8);
    return out;
  }
  function utf8(s) { s = unescape(encodeURIComponent(s)); var b = []; for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i)); return b; }
  function hex(b) { return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function run(pass, salt, rounds) {
    var p = utf8(pass), d = sha(utf8(salt).concat(p));
    for (var i = 1; i < rounds; i++) d = sha(d);
    return hex(d);
  }
  return {
    sha: function (s) { return hex(sha(utf8(s))); },
    make: function (pass) {
      var r = new Uint8Array(12);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(r); else for (var i = 0; i < 12; i++) r[i] = Math.random() * 256 | 0;
      var salt = hex(r);
      return ROUNDS + ':' + salt + ':' + run(pass, salt, ROUNDS);
    },
    check: function (pass, kept) { var k = String(kept || '').split(':'); return k.length === 3 && run(pass, k[1], +k[0]) === k[2]; }
  };
})();
