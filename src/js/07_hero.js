
/* The traveller, drawn from parts: body, face, clothes, fifty things from the chest and a mount.
   The same function draws him in the forest and on the builder's tiles. */
var Hero = (function () {
  var BARE = false; /* a tile that shows only the shape of the head, without hair */
  var SKIN = ['#f7d3b2', '#eec49a', '#cf9663', '#9a6239', '#6b4226'];
  var HAIRC = ['#2f2118', '#6b4423', '#b9762f', '#e4d08a', '#a33b2b', '#8a8f98', '#4a3b9b', '#3d8a6a'];
  var CLOTHC = ['#f6b93b', '#d9483b', '#3d8a6a', '#4668c4', '#9b59b6', '#e67fa8', '#f2efe1', '#4c3d30'];

  function shade(hex, k) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return 'rgb(' + [r, g, b].map(function (v) { return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); }).join(',') + ')';
  }

  /* ---------- the shape of the face ---------- */
  var FACES = [
    { name: 'круглое', rx: 10, ry: 10, draw: function (g) { g.ell(g.hx, g.y(-48), 10, 10); } },
    { name: 'овальное', rx: 9, ry: 10.8, draw: function (g) { g.ell(g.hx, g.y(-48), 9, 10.8); } },
    { name: 'длинное', rx: 8.4, ry: 11.6, draw: function (g) { g.ell(g.hx, g.y(-47.6), 8.4, 11.6); } },
    { name: 'сердечком', rx: 10.4, ry: 10.4, draw: function (g) {
      var c = g.cx, x = g.hx, y = g.y(-48);
      c.beginPath();
      c.moveTo(x - 10.4, y - 2);
      c.quadraticCurveTo(x - 10.4, y - 11, x, y - 11);
      c.quadraticCurveTo(x + 10.4, y - 11, x + 10.4, y - 2);
      c.quadraticCurveTo(x + 9, y + 7, x, y + 11);
      c.quadraticCurveTo(x - 9, y + 7, x - 10.4, y - 2);
      c.closePath(); c.fill();
    } },
    { name: 'квадратное', rx: 9.8, ry: 10, draw: function (g) { g.rrect(g.hx - 9.8, g.y(-58), 19.6, 20, 5); } },
    { name: 'с ямочками', rx: 10, ry: 9.6, draw: function (g) {
      g.ell(g.hx, g.y(-48), 10, 9.6);
      g.cx.fillStyle = g.shade(g.skin, -0.12);
      g.ell(g.hx - 2, g.y(-42.6), 1, 0.9); g.ell(g.hx + 9, g.y(-42.6), 1, 0.9);
    } }
  ];
  /* the modular painted head (2026-11): drawn only as a picture; its vector stand-in is the round face */
  FACES.push({ name: 'новое', rx: 10, ry: 10, v2: true, draw: function (g) { g.ell(g.hx, g.y(-48), 10, 10); } });


  /* ---------- hair: some styles suit anyone, some a girl, some a boy ---------- */
  function HR(name, who, draw, back) { return { name: name, who: who, draw: draw, back: back }; }
  function dome(g, r, a0, a1) {
    g.cx.beginPath(); g.cx.arc(g.hx, g.y(-50), r, a0 === undefined ? Math.PI : a0, a1 === undefined ? 0 : a1);
    g.cx.closePath(); g.cx.fill();
  }
  var HAIR = [
    HR('короткие', 'any', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.fill(g.hairLo);
      g.cx.beginPath(); g.cx.moveTo(g.hx - g.fr - 1, g.y(-50));
      g.cx.quadraticCurveTo(g.hx - 4, g.y(-46), g.hx + 3, g.y(-50));
      g.cx.closePath(); g.cx.fill();
    }),
    HR('чёлка', 'any', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1.2);
      g.rrect(g.hx - g.fr - 1, g.y(-51), (g.fr + 1) * 2, 4.4, 2);
    }),
    HR('взъерошенные', 'any', function (g) {
      g.fill(g.hair); dome(g, g.fr + 0.6);
      for (var i = -3; i <= 3; i++) {
        var a = Math.PI + (i + 3.5) / 7 * Math.PI;
        g.tri(Math.cos(a) * (g.fr + 1) - g.hx, -50 + Math.sin(a) * (g.fr + 1),
          Math.cos(a) * (g.fr + 6) - g.hx + 2, -50 + Math.sin(a) * (g.fr + 6) - 1,
          Math.cos(a) * (g.fr + 1.5) - g.hx + 3.4, -50 + Math.sin(a) * (g.fr + 1.5));
      }
    }),
    HR('кудри', 'any', function (g) {
      g.fill(g.hair);
      for (var c = -2; c <= 2; c++) g.ell(g.hx + c * 4.6, g.y(-55) + Math.abs(c) * 1.6, 3.8, 3.6);
      dome(g, g.fr + 0.6);
    }),
    HR('волнистые', 'any', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      for (var i = 0; i < 4; i++) {
        g.ell(g.hx - g.fr - 1 + i * 1.2, g.y(-56 + i * 1.4), 3.2, 2.6);
        g.ell(g.hx + g.fr + 1 - i * 1.2, g.y(-56 + i * 1.4), 3.2, 2.6);
      }
    }, function (g) {
      g.fill(g.hair);
      g.rrect(g.hx - g.fr - 3, g.y(-52), 6.5, 14, 3); g.rrect(g.hx + g.fr - 3.5, g.y(-52), 6.5, 14, 3);
    }),
    HR('набок', 'any', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.cx.beginPath(); g.cx.moveTo(g.hx - g.fr - 1, g.y(-50));
      g.cx.quadraticCurveTo(g.hx - 2, g.y(-62), g.hx + g.fr + 3, g.y(-54));
      g.cx.quadraticCurveTo(g.hx + 2, g.y(-50), g.hx - g.fr - 1, g.y(-50));
      g.cx.closePath(); g.cx.fill();
    }),
    HR('длинные', 'any', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.fill(g.hairLo);
      g.cx.beginPath(); g.cx.moveTo(g.hx - g.fr - 1, g.y(-50));
      g.cx.quadraticCurveTo(g.hx - 4, g.y(-46), g.hx + 3, g.y(-50));
      g.cx.closePath(); g.cx.fill();
    }, function (g) {
      g.fill(g.hair);
      g.rrect(g.hx - g.fr - 3.4, g.y(-52), 7.4, 21, 3.6); g.rrect(g.hx + g.fr - 4, g.y(-52), 7.4, 21, 3.6);
    }),
    HR('хвостик', 'any', function (g) { g.fill(g.hair); dome(g, g.fr + 1); },
      function (g) {
        g.fill(g.hair); g.ell(g.hx - g.fr - 3.5, g.y(-46), 5.2, 7);
        g.ell(g.hx - g.fr - 5, g.y(-38), 3.4, 4.4);
      }),
    HR('афро', 'any', function (g) {
      g.fill(g.hair);
      g.cx.beginPath(); g.cx.arc(g.hx, g.y(-49.5), g.fr + 5, Math.PI * 0.97, Math.PI * 0.03);
      g.cx.closePath(); g.cx.fill();
      g.fill(g.hairLo); g.ell(g.hx - 5, g.y(-57), 3.2, 2.6);
    }),
    HR('два хвостика', 'girl', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.rrect(g.hx - g.fr - 1, g.y(-51), (g.fr + 1) * 2, 3.6, 1.8);
    }, function (g) {
      g.fill(g.hair);
      g.ell(g.hx - g.fr - 4, g.y(-48), 5, 7); g.ell(g.hx + g.fr + 4, g.y(-48), 5, 7);
      g.fill('#e67fa8');
      g.ell(g.hx - g.fr - 1.5, g.y(-52), 2.2, 2); g.ell(g.hx + g.fr + 1.5, g.y(-52), 2.2, 2);
    }),
    HR('косички', 'girl', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.rrect(g.hx - g.fr - 1, g.y(-51), (g.fr + 1) * 2, 3.4, 1.7);
    }, function (g) {
      g.fill(g.hair);
      g.rrect(g.hx - g.fr - 3.5, g.y(-50), 5.8, 17, 2.9); g.rrect(g.hx + g.fr - 2.3, g.y(-50), 5.8, 17, 2.9);
      g.fill(g.hairLo);
      for (var i = 0; i < 3; i++) {
        g.rrect(g.hx - g.fr - 3.5, g.y(-45 + i * 5), 5.8, 1.6, 0.8);
        g.rrect(g.hx + g.fr - 2.3, g.y(-45 + i * 5), 5.8, 1.6, 0.8);
      }
      g.fill('#e67fa8');
      g.ell(g.hx - g.fr - 0.6, g.y(-32), 2.6, 2.2); g.ell(g.hx + g.fr + 0.6, g.y(-32), 2.6, 2.2);
    }),
    HR('высокий пучок', 'girl', function (g) {
      g.fill(g.hair); g.ell(g.hx, g.y(-63), 5.4, 5); dome(g, g.fr + 1);
      g.fill(g.hairLo); g.ell(g.hx - 1.6, g.y(-64.4), 2, 1.8);
    }),
    HR('два пучка', 'girl', function (g) {
      g.fill(g.hair);
      g.ell(g.hx - g.fr + 1, g.y(-60), 4.4, 4.2); g.ell(g.hx + g.fr - 1, g.y(-60), 4.4, 4.2);
      dome(g, g.fr + 1);
    }),
    HR('коса через плечо', 'girl', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.rrect(g.hx - g.fr - 1, g.y(-51), (g.fr + 1) * 2, 3.4, 1.7);
    }, function (g) {
      g.fill(g.hair);
      g.cx.beginPath(); g.cx.moveTo(g.hx + g.fr - 1, g.y(-52));
      g.cx.quadraticCurveTo(g.hx + g.fr + 6, g.y(-40), g.hx + g.fr + 1, g.y(-28));
      g.cx.lineTo(g.hx + g.fr - 4, g.y(-28));
      g.cx.quadraticCurveTo(g.hx + g.fr + 1, g.y(-40), g.hx + g.fr - 5, g.y(-52));
      g.cx.closePath(); g.cx.fill();
      g.fill('#e67fa8'); g.ell(g.hx + g.fr - 1.5, g.y(-27), 2.4, 2);
    }),
    HR('каре с ободком', 'girl', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.fill('#f6b93b'); g.rrect(g.hx - g.fr - 1.4, g.y(-52.6), (g.fr + 1.4) * 2, 2.6, 1.3);
    }, function (g) {
      g.fill(g.hair);
      g.rrect(g.hx - g.fr - 2.6, g.y(-52), 6, 15, 3); g.rrect(g.hx + g.fr - 3.4, g.y(-52), 6, 15, 3);
    }),
    HR('ёжик', 'boy', function (g) {
      g.fill(g.hair);
      g.cx.beginPath(); g.cx.arc(g.hx, g.y(-50), g.fr + 0.4, Math.PI, 0); g.cx.closePath(); g.cx.fill();
      for (var i = -4; i <= 4; i++) {
        var a = Math.PI + (i + 4.5) / 9 * Math.PI;
        g.tri(Math.cos(a) * g.fr - g.hx, -50 + Math.sin(a) * g.fr,
          Math.cos(a) * (g.fr + 4) - g.hx, -50 + Math.sin(a) * (g.fr + 4),
          Math.cos(a) * g.fr - g.hx + 2.2, -50 + Math.sin(a) * g.fr + 0.6);
      }
    }),
    HR('ирокез', 'boy', function (g) {
      g.fill(g.shade(g.hair, -0.35));
      g.cx.beginPath(); g.cx.arc(g.hx, g.y(-50), g.fr + 0.3, Math.PI, 0); g.cx.closePath(); g.cx.fill();
      g.fill(g.hair);
      g.cx.beginPath(); g.cx.moveTo(g.hx - 6, g.y(-57));
      g.cx.quadraticCurveTo(g.hx, g.y(-70), g.hx + 5, g.y(-55));
      g.cx.quadraticCurveTo(g.hx, g.y(-59), g.hx - 6, g.y(-57));
      g.cx.closePath(); g.cx.fill();
    }),
    HR('пробор', 'boy', function (g) {
      g.fill(g.hair); dome(g, g.fr + 1);
      g.fill(g.hairLo);
      g.cx.beginPath(); g.cx.moveTo(g.hx + 1, g.y(-61)); g.cx.lineTo(g.hx + 2.4, g.y(-50));
      g.cx.lineTo(g.hx - 0.4, g.y(-50)); g.cx.closePath(); g.cx.fill();
    }),
    HR('бритый', 'boy', function (g) {
      g.fill(g.shade(g.hair, 0.25));
      g.cx.save(); g.cx.globalAlpha = 0.55; dome(g, g.fr * 0.98); g.cx.restore();
    }),
    HR('хохолок', 'boy', function (g) {
      var c = g.cx, x = g.hx, r = g.fr;
      g.fill(g.hair); dome(g, r + 0.7);
      c.beginPath(); c.moveTo(x - 4, g.y(-58)); c.quadraticCurveTo(x + 2, g.y(-67), x + r + 3, g.y(-61));
      c.quadraticCurveTo(x + r - 1, g.y(-58), x + r + 0.7, g.y(-51)); c.lineTo(x - 2, g.y(-52)); c.closePath(); c.fill();
      g.stroke(g.hairLo, 1);
      c.beginPath(); c.moveTo(x - 1, g.y(-59)); c.quadraticCurveTo(x + 4, g.y(-63.5), x + r, g.y(-60)); c.stroke();
    }),
    HR('под горшок', 'boy', function (g) {
      var x = g.hx, r = g.fr + 1.4;
      g.fill(g.hair); dome(g, r);
      g.rrect(x - r, g.y(-51), r * 2, 4, 1.6);
      g.rrect(x - r, g.y(-51), 4.2, 8, 1.6);
      g.fill(g.hairLo); g.rect(x - r + 4.2, g.y(-47.7), r * 2 - 4.2, 0.7);
    }),
    HR('зачёс назад', 'boy', function (g) {
      var c = g.cx, x = g.hx, r = g.fr, i;
      g.fill(g.hair); dome(g, r + 0.6);
      g.ell(x - r + 2.2, g.y(-52.5), 2.6, 3.4);
      g.stroke(g.hairLo, 0.9);
      for (i = 0; i < 3; i++) {
        c.beginPath(); c.moveTo(x + r - 2 - i * 3, g.y(-52.5 - i * 2.2));
        c.quadraticCurveTo(x - 1 - i * 2, g.y(-60 + i), x - r + 1, g.y(-53 + i * 1.5)); c.stroke();
      }
    }),
    HR('кудрявый верх', 'boy', function (g) {
      var x = g.hx, r = g.fr, i;
      g.fill(g.hairLo); dome(g, r + 0.3);
      g.fill(g.hair);
      for (i = 0; i < 5; i++) g.ell(x - r + 2 + i * (r * 2 - 4) / 4, g.y(-57.5 - (i % 2) * 1.6 - (i === 2 ? 1 : 0)), 3.5, 3.5);
      for (i = 0; i < 4; i++) g.ell(x - r + 4.5 + i * (r * 2 - 9) / 3, g.y(-54.5), 3.2, 3);
    }),
    HR('до плеч', 'boy', function (g) {
      var c = g.cx, x = g.hx, r = g.fr;
      g.fill(g.hair); dome(g, r + 1);
      c.beginPath(); c.moveTo(x - r - 1, g.y(-50)); c.quadraticCurveTo(x - 3, g.y(-45.5), x + 2.5, g.y(-51));
      c.lineTo(x + 2.5, g.y(-58)); c.lineTo(x - r - 1, g.y(-58)); c.closePath(); c.fill();
    }, function (g) {
      g.fill(g.hairLo); g.rrect(g.hx - g.fr - 2, g.y(-52), g.fr * 2 - 1, 15.5, 5);
    }),
    HR('пучок самурая', 'boy', function (g) {
      var x = g.hx, r = g.fr;
      g.fill(g.hair); dome(g, r + 0.5);
      g.ell(x - 2.5, g.y(-61.5), 3.3, 3);
      g.fill(g.hairLo); g.rect(x - 4.4, g.y(-59.4), 3.8, 1.3);
    }),
    HR('дреды', 'boy', function (g) {
      var x = g.hx, r = g.fr, i;
      g.fill(g.hair); dome(g, r + 1);
      g.stroke(g.hairLo, 0.8);
      for (i = 0; i < 4; i++) g.line(x - r + 2 + i * 4.4, g.y(-59 + Math.abs(i - 1.5) * 1.2), x - r + 1 + i * 4.6, g.y(-51));
    }, function (g) {
      g.stroke(g.hair, 2.6);
      for (var i = 0; i < 5; i++) g.line(g.hx - g.fr - 1 + i * 2.6, g.y(-52), g.hx - g.fr - 2.2 + i * 2.5, g.y(-37 - (i % 2) * 2));
    })
  ];

  var EYES = [
    { name: 'точки', draw: function (g) { g.fill('#23302c'); g.ell(g.e1, g.ey, 1.4, 1.6); g.ell(g.e2, g.ey, 1.4, 1.6); } },
    { name: 'круглые', draw: function (g) {
      g.fill('#fff'); g.ell(g.e1, g.ey, 2.4, 2.6); g.ell(g.e2, g.ey, 2.4, 2.6);
      g.fill('#23302c'); g.ell(g.e1 + 0.4, g.ey, 1.3, 1.5); g.ell(g.e2 + 0.4, g.ey, 1.3, 1.5);
      g.fill('#fff'); g.ell(g.e1 - 0.5, g.ey - 0.8, 0.6, 0.6); g.ell(g.e2 - 0.5, g.ey - 0.8, 0.6, 0.6);
    } },
    { name: 'с ресницами', draw: function (g) {
      g.fill('#23302c'); g.ell(g.e1, g.ey, 1.5, 1.8); g.ell(g.e2, g.ey, 1.5, 1.8);
      g.stroke('#23302c', 1);
      g.line(g.e1 - 2.6, g.ey - 2, g.e1 - 1.4, g.ey - 1); g.line(g.e2 + 1.4, g.ey - 1, g.e2 + 2.6, g.ey - 2);
      g.line(g.e1 - 0.3, g.ey - 2.6, g.e1 - 0.1, g.ey - 1.5); g.line(g.e2 + 0.3, g.ey - 2.6, g.e2 + 0.1, g.ey - 1.5);
    } },
    { name: 'прищур', draw: function (g) {
      g.stroke('#23302c', 1.4);
      g.line(g.e1 - 1.8, g.ey, g.e1 + 1.8, g.ey); g.line(g.e2 - 1.8, g.ey, g.e2 + 1.8, g.ey);
    } },
    { name: 'большие', draw: function (g) {
      g.fill('#fff'); g.ell(g.e1, g.ey, 3, 3.3); g.ell(g.e2, g.ey, 3, 3.3);
      g.fill('#4668c4'); g.ell(g.e1 + 0.4, g.ey + 0.2, 2, 2.2); g.ell(g.e2 + 0.4, g.ey + 0.2, 2, 2.2);
      g.fill('#23302c'); g.ell(g.e1 + 0.4, g.ey + 0.2, 1, 1.2); g.ell(g.e2 + 0.4, g.ey + 0.2, 1, 1.2);
      g.fill('#fff'); g.ell(g.e1 - 0.7, g.ey - 1.2, 0.8, 0.8); g.ell(g.e2 - 0.7, g.ey - 1.2, 0.8, 0.8);
    } },
    { name: 'удивлённые', draw: function (g) {
      g.fill('#fff'); g.ell(g.e1, g.ey, 2.2, 2.8); g.ell(g.e2, g.ey, 2.2, 2.8);
      g.fill('#23302c'); g.ell(g.e1 + 0.3, g.ey, 1.1, 1.4); g.ell(g.e2 + 0.3, g.ey, 1.1, 1.4);
      g.stroke('#23302c', 1);
      g.arc(g.e1, g.ey - 4.4, 2.4, Math.PI * 1.15, Math.PI * 1.85);
      g.arc(g.e2, g.ey - 4.4, 2.4, Math.PI * 1.15, Math.PI * 1.85);
    } },
    { name: 'весёлые', draw: function (g) {
      g.stroke('#23302c', 1.4);
      g.arc(g.e1, g.ey + 0.8, 1.8, Math.PI, 0); g.arc(g.e2, g.ey + 0.8, 1.8, Math.PI, 0);
    } },
    { name: 'звёздочки', draw: function (g) {
      g.fill('#fff'); g.ell(g.e1, g.ey, 2.6, 2.8); g.ell(g.e2, g.ey, 2.6, 2.8);
      g.fill('#4668c4'); g.ell(g.e1 + 0.3, g.ey, 1.8, 2); g.ell(g.e2 + 0.3, g.ey, 1.8, 2);
      g.fill('#ffe680'); g.star(g.e1 + 0.3, g.ey, 1.5); g.star(g.e2 + 0.3, g.ey, 1.5);
    } },
    { name: 'сонные', draw: function (g) {
      g.fill('#23302c'); g.ell(g.e1, g.ey + 0.4, 1.5, 1.2); g.ell(g.e2, g.ey + 0.4, 1.5, 1.2);
      g.stroke(g.shade(g.skin, -0.3), 1.2);
      g.line(g.e1 - 2.2, g.ey - 1.4, g.e1 + 2.2, g.ey - 1.2); g.line(g.e2 - 2.2, g.ey - 1.2, g.e2 + 2.2, g.ey - 1.4);
    } },
    { name: 'живые', v2: true, draw: function (g) {
      g.fill('#fff'); g.ell(g.e1, g.ey, 2.4, 2.6); g.ell(g.e2, g.ey, 2.4, 2.6);
      g.fill('#6b3b1a'); g.ell(g.e1 + 0.4, g.ey, 1.3, 1.5); g.ell(g.e2 + 0.4, g.ey, 1.3, 1.5);
    } }
  ];

  var MOUTH = [
    { name: 'улыбка', draw: function (g) { g.stroke('#23302c', 1.3); g.arc(g.mx, g.my, 2.6, 0.2 * Math.PI, 0.8 * Math.PI); } },
    { name: 'широкая', draw: function (g) {
      g.fill('#7a2e2a'); g.cx.beginPath(); g.cx.arc(g.mx, g.my - 0.4, 3, 0, Math.PI); g.cx.closePath(); g.cx.fill();
      g.fill('#fff'); g.rect(g.mx - 2.8, g.my - 0.4, 5.6, 1.1);
    } },
    { name: 'маленький', draw: function (g) { g.stroke('#23302c', 1.3); g.line(g.mx - 1.4, g.my - 0.2, g.mx + 1.4, g.my - 0.2); } },
    { name: 'ухмылка', draw: function (g) { g.stroke('#23302c', 1.3); g.arc(g.mx + 0.4, g.my - 0.3, 2.8, 0.1 * Math.PI, 0.62 * Math.PI); } },
    { name: 'с зубками', draw: function (g) {
      g.fill('#7a2e2a'); g.cx.beginPath(); g.cx.arc(g.mx, g.my - 0.6, 3.2, 0, Math.PI); g.cx.closePath(); g.cx.fill();
      g.fill('#fff'); g.rect(g.mx - 3, g.my - 0.6, 6, 1.4);
      g.fill('#7a2e2a'); g.rect(g.mx - 0.3, g.my - 0.6, 0.6, 1.4);
    } },
    { name: 'язычок', draw: function (g) {
      g.fill('#7a2e2a'); g.cx.beginPath(); g.cx.arc(g.mx, g.my - 0.4, 2.8, 0, Math.PI); g.cx.closePath(); g.cx.fill();
      g.fill('#e67fa8'); g.ell(g.mx + 0.6, g.my + 2, 1.8, 1.4);
    } },
    { name: 'трубочка', draw: function (g) { g.fill('#b8565a'); g.ell(g.mx, g.my, 1.5, 1.8); } },
    { name: 'задумчивый', draw: function (g) {
      g.stroke('#23302c', 1.3);
      g.cx.beginPath(); g.cx.moveTo(g.mx - 2.4, g.my); g.cx.quadraticCurveTo(g.mx, g.my - 1.6, g.mx + 2.4, g.my + 0.4); g.cx.stroke();
    } },
    { name: 'весёлый', v2: true, draw: function (g) { g.stroke('#6b3b1a', 1.3); g.arc(g.mx, g.my, 2.6, 0.2 * Math.PI, 0.8 * Math.PI); } }
  ];

  /* ---------- clothes; some are a girl's, some a boy's, most are for anyone ---------- */
  function CL(id, name, who, base, draw) { return { id: id, name: name, who: who, base: base, draw: draw }; }
  function torso(g, col) {
    g.fill(col);
    g.cx.beginPath(); g.cx.moveTo(-8, -40); g.cx.lineTo(8, -40);
    g.cx.quadraticCurveTo(13, -28, 13, -14); g.cx.lineTo(-13, -14);
    g.cx.quadraticCurveTo(-13, -28, -8, -40); g.cx.closePath(); g.cx.fill();
  }
  function trousers(g, col) {
    g.fill(col);
    g.rrect(-11, -22, 22, 10, 3);
  }
  /* what the arms and legs wear with each outfit: trouser colour or bare legs, sleeve colour, short sleeves */
  var RIG = {
    tee: { leg: '#3b4a63', short: 1 }, overall: { leg: 'cloth', arm: '#f2efe1' }, sweater: { leg: '#3b4a63' },
    jacket: { leg: '#3b4a63' }, hoodie: { leg: '#44506b' }, kamzol: { leg: '#2f3b52' }, vest: { leg: '#3b4a63', arm: '#f2efe1' },
    track: { leg: 'cloth' }, sailor: { leg: 'skin', arm: '#f2efe1', short: 1 }, robe: { leg: 'dark' },
    pirate: { leg: '#2f3b52', arm: '#f2efe1' }, football: { leg: 'skin', short: 1 }, dress: { leg: 'skin', short: 1 },
    skirt: { leg: 'skin', arm: '#f2efe1', short: 1 }, sarafan: { leg: 'skin', arm: '#f2efe1', short: 1 },
    princess: { leg: 'skin', short: 1 }, ball: { leg: 'skin', short: 1 }, armor: { leg: '#9aa7b6', arm: '#9aa7b6' }
  };
  var SWING = { dress: 1, skirt: 1, sarafan: 1, princess: 1, ball: 1, robe: 1 };
  var CLOTH = [
    CL('tee', 'футболка и штаны', 'any', 'any', function (g) {
      trousers(g, '#3b4a63');
      g.fill(g.cloth); g.rrect(-11.5, -40, 23, 20, 4);
      g.fill(g.light); g.rrect(-11.5, -40, 23, 3.4, 1.7);
      g.fill(g.dark); g.rrect(2, -40, 7, 2.4, 1.2);
    }),
    CL('overall', 'комбинезон', 'any', 'any', function (g) {
      g.fill('#f2efe1'); g.rrect(-11, -40, 22, 16, 5);
      g.fill(g.cloth); g.rrect(-12, -30, 24, 17, 4);
      g.rrect(0, -36, 11.5, 8, 2);
      g.rect(-2.5, -41, 3.6, 7);
      g.fill(g.light); g.ell(-0.7, -33.6, 1.5, 1.5);
      g.fill(g.dark); g.rrect(3, -34.5, 5, 3.4, 1);
    }),
    CL('sweater', 'свитер', 'any', 'boy', function (g) {
      trousers(g, '#3b4a63');
      g.fill(g.cloth); g.rrect(-12, -41, 24, 23, 5);
      g.fill(g.light);
      for (var st = 0; st < 3; st++) g.rect(-12, -37 + st * 7, 24, 3.2);
      g.fill(g.dark); g.rrect(-12, -21, 24, 3.4, 1.6);
    }),
    CL('jacket', 'куртка', 'any', null, function (g) {
      trousers(g, '#3b4a63');
      torso(g, g.cloth);
      /* the zip runs down the front edge; a pocket on the side */
      g.fill(g.dark); g.cx.beginPath(); g.cx.moveTo(6.6, -40); g.cx.lineTo(8.2, -40); g.cx.quadraticCurveTo(11.6, -28, 11.4, -14);
      g.cx.lineTo(9.8, -14); g.cx.quadraticCurveTo(10, -28, 6.6, -40); g.cx.closePath(); g.cx.fill();
      g.rrect(-1, -25.5, 6.5, 1.6, 0.8);
      g.fill(g.light); g.rrect(-3, -41, 12, 3.2, 1.6);
    }),
    CL('hoodie', 'худи', 'any', null, function (g) {
      trousers(g, '#44506b');
      torso(g, g.cloth);
      /* the hood lies on the back, the cords hang at the front, the pocket sits in front */
      g.fill(g.dark);
      g.cx.beginPath(); g.cx.moveTo(-10, -40); g.cx.quadraticCurveTo(-12, -46, -6, -45); g.cx.quadraticCurveTo(-2, -43, -1, -40); g.cx.closePath(); g.cx.fill();
      g.rrect(2, -27, 9.5, 5.5, 2);
      g.stroke('#f2efe1', 1.1); g.line(6, -39, 6.4, -32); g.line(8.2, -39, 8.8, -32.6);
      g.fill('#f2efe1'); g.ell(6.4, -31.6, 0.9, 0.9); g.ell(8.8, -32.2, 0.9, 0.9);
    }),
    CL('kamzol', 'камзол', 'any', null, function (g) {
      trousers(g, '#2f3b52');
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-8, -40); g.cx.lineTo(8, -40);
      g.cx.quadraticCurveTo(14, -26, 14, -8); g.cx.lineTo(-14, -8);
      g.cx.quadraticCurveTo(-14, -26, -8, -40); g.cx.closePath(); g.cx.fill();
      /* the gold edging and the buttons follow the front edge */
      g.fill('#f6b93b');
      g.cx.beginPath(); g.cx.moveTo(6.4, -40); g.cx.lineTo(8.8, -40); g.cx.quadraticCurveTo(13.6, -26, 13.6, -8);
      g.cx.lineTo(11.2, -8); g.cx.quadraticCurveTo(11.2, -26, 6.4, -40); g.cx.closePath(); g.cx.fill();
      for (var b = 0; b < 4; b++) g.ell(7.2 + b * 1.15, -36 + b * 7, 1.2, 1.2);
      g.fill('#f2efe1'); g.rrect(1, -41, 8.5, 3.4, 1.6);
    }),
    CL('vest', 'рубашка и жилет', 'any', null, function (g) {
      trousers(g, '#3b4a63');
      g.fill('#f2efe1'); g.rrect(-11.5, -41, 23, 24, 4);
      /* the waistcoat covers the back and side; the shirt shows at the front, a bow at the collar */
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-11.5, -40); g.cx.lineTo(1.5, -40); g.cx.lineTo(5.5, -30);
      g.cx.lineTo(6.2, -17); g.cx.lineTo(-11.5, -17); g.cx.closePath(); g.cx.fill();
      g.fill(g.dark); g.ell(4.4, -27, 0.8, 0.8); g.ell(5, -22, 0.8, 0.8);
      g.fill('#23302c'); g.tri(7.5, -39.5, 5, -41.4, 5, -37.6); g.tri(7.5, -39.5, 10, -41.4, 10, -37.6);
    }),
    CL('track', 'спортивный костюм', 'any', null, function (g) {
      g.fill(g.cloth); g.rrect(-11, -23, 22, 11, 3);
      g.fill('#f2efe1'); g.rect(-0.8, -23, 1.8, 11);
      g.fill(g.cloth); g.rrect(-12, -41, 24, 21, 4);
      g.fill('#f2efe1'); g.rect(-12, -34, 24, 2.2);
      g.fill(g.dark); g.rrect(-12, -41, 24, 3, 1.5);
      g.fill('#f2efe1'); g.rect(8.6, -38, 1.2, 17);
    }),
    CL('sailor', 'тельняшка и шорты', 'any', null, function (g) {
      g.fill('#2f3b52'); g.rrect(-11, -24, 22, 11, 3);
      g.fill('#f2efe1'); g.rrect(-11.5, -41, 23, 19, 4);
      g.fill('#4668c4');
      for (var st = 0; st < 5; st++) g.rect(-11.5, -39 + st * 4, 23, 2);
    }),
    CL('robe', 'мантия волшебника', 'any', null, function (g) {
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-8, -41); g.cx.lineTo(8, -41);
      g.cx.quadraticCurveTo(16, -26, 18, -12); g.cx.lineTo(-18, -12);
      g.cx.quadraticCurveTo(-16, -26, -8, -41); g.cx.closePath(); g.cx.fill();
      g.fill('#ffe680');
      g.star(-7, -30, 2.2); g.star(6, -24, 1.8); g.star(0, -18, 2); g.star(10, -34, 1.6);
      g.fill(g.dark); g.rrect(-18, -15, 36, 3.4, 1.6);
    }),
    CL('pirate', 'пиратский костюм', 'any', null, function (g) {
      trousers(g, '#2f3b52');
      g.fill('#f2efe1'); g.rrect(-11.5, -41, 23, 21, 4);
      g.fill('#d9483b');
      for (var st = 0; st < 4; st++) g.rect(-11.5, -39 + st * 5, 23, 2.4);
      g.fill('#f6b93b'); g.rrect(-12, -25, 24, 5, 2);
      g.fill('#8a5a3b'); g.rrect(5.5, -24.4, 5, 3.8, 1.2);
    }),
    CL('football', 'форма футболиста', 'any', null, function (g) {
      g.fill('#f2efe1'); g.rrect(-10, -24, 20, 10, 3);
      g.fill(g.cloth); g.rrect(-11.5, -41, 23, 20, 4);
      g.fill('#f2efe1'); g.rrect(-11.5, -41, 23, 3.2, 1.6);
      /* the number is on the back */
      g.fill(g.dark); g.rrect(-10.5, -35, 8, 9, 1.4);
      g.fill('#f2efe1'); g.rrect(-9, -33.2, 5, 5.4, 1);
    }),
    CL('dress', 'платье', 'girl', 'girl', function (g) {
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-8, -40); g.cx.lineTo(8, -40);
      g.cx.quadraticCurveTo(13, -26, 16, -13); g.cx.lineTo(-16, -13);
      g.cx.quadraticCurveTo(-13, -26, -8, -40); g.cx.closePath(); g.cx.fill();
      g.fill(g.light); g.rrect(-16, -16, 32, 3.4, 1.6);
    }),
    CL('skirt', 'юбка и блузка', 'girl', null, function (g) {
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-10, -26); g.cx.lineTo(10, -26);
      g.cx.lineTo(15, -12); g.cx.lineTo(-15, -12); g.cx.closePath(); g.cx.fill();
      g.fill(g.dark);
      for (var i = -2; i <= 2; i++) g.line2(i * 4.4, -26, i * 6.6, -12, 'rgba(0,0,0,.14)', 1);
      g.fill('#f2efe1'); g.rrect(-11, -41, 22, 17, 4);
      g.fill(g.shade('#f2efe1', -0.12)); g.rrect(-11, -41, 22, 3, 1.5);
    }),
    CL('sarafan', 'сарафан', 'girl', null, function (g) {
      g.fill('#f2efe1'); g.rrect(-11, -41, 22, 12, 4);
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-9, -35); g.cx.lineTo(9, -35);
      g.cx.quadraticCurveTo(14, -24, 16, -12); g.cx.lineTo(-16, -12);
      g.cx.quadraticCurveTo(-14, -24, -9, -35); g.cx.closePath(); g.cx.fill();
      g.rect(-2.5, -42, 3.6, 8);
      g.fill(g.light); g.ell(9.4, -29, 1.8, 1.8);
    }),
    CL('princess', 'платье принцессы', 'girl', null, function (g) {
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-8, -40); g.cx.lineTo(8, -40);
      g.cx.quadraticCurveTo(10, -32, 9, -26);
      g.cx.quadraticCurveTo(20, -22, 20, -12); g.cx.lineTo(-20, -12);
      g.cx.quadraticCurveTo(-20, -22, -9, -26);
      g.cx.quadraticCurveTo(-10, -32, -8, -40); g.cx.closePath(); g.cx.fill();
      g.fill(g.light);
      for (var i = -2; i <= 2; i++) g.ell(i * 7.4, -13.4, 3.8, 2.4);
      g.fill('#f6b93b'); g.rrect(-9.5, -27, 19, 2.6, 1.3); g.ell(8, -25.7, 1.8, 1.8);
      g.fill('#f2efe1'); g.ell(0.5, -38.6, 4, 2.8);
    }),
    CL('ball', 'бальное платье', 'girl', null, function (g) {
      g.fill(g.cloth);
      g.cx.beginPath(); g.cx.moveTo(-7, -41); g.cx.lineTo(7, -41);
      g.cx.lineTo(8, -28);
      g.cx.quadraticCurveTo(22, -24, 22, -11); g.cx.lineTo(-22, -11);
      g.cx.quadraticCurveTo(-22, -24, -8, -28); g.cx.closePath(); g.cx.fill();
      g.fill('rgba(255,255,255,.3)');
      g.cx.beginPath(); g.cx.moveTo(1, -28); g.cx.quadraticCurveTo(8, -18, 14, -26);
      g.cx.quadraticCurveTo(8, -23, 1, -28); g.cx.closePath(); g.cx.fill();
      g.fill('#f6b93b'); g.rrect(-8.5, -29, 17, 2.4, 1.2);
      g.fill(g.light); g.rrect(-22, -13.4, 44, 2.6, 1.3);
    }),
    CL('armor', 'рыцарские доспехи', 'boy', null, function (g) {
      g.fill('#9aa7b6'); g.rrect(-11, -22, 22, 10, 3);
      g.fill('#c3ccd6'); g.rrect(-11.5, -41, 23, 22, 4);
      g.fill('#9aa7b6');
      g.rect(-11.5, -35, 23, 2); g.rect(-11.5, -29, 23, 2); g.rect(-11.5, -23, 23, 2);
      /* one shoulder plate shows from the side; the crest is on the chest, at the front */
      g.ell(-0.5, -38.6, 7, 4.6);
      g.fill('#7d8a99'); g.rect(-6, -38.8, 11, 0.8);
      g.fill(g.cloth); g.tri(8, -36, 4.6, -29.5, 11, -29.5);
      g.fill('#f6b93b'); g.ell(7.8, -32.2, 1.3, 1.3);
    })
  ];

  var SLOTS = [['head', 'на голову'], ['face', 'на лицо'], ['neck', 'на шею'], ['hand', 'в руку'], ['back', 'за спину'],
    ['feet', 'на ноги'], ['lamp', 'для света']];
  var PARTS = [
    { key: 'face', name: 'Лицо', list: FACES, focus: 'face' },
    { key: 'skin', name: 'Кожа', colors: SKIN, focus: 'face' },
    { key: 'hair', name: 'Причёска', list: HAIR, gendered: true, focus: 'face' },
    { key: 'hairColor', name: 'Цвет волос', colors: HAIRC, focus: 'face' },
    { key: 'eyes', name: 'Глаза', list: EYES, focus: 'face' },
    { key: 'nose', name: 'Нос', list: [{ name: 'точка' }, { name: 'кружок' }, { name: 'уголок' }], focus: 'face' },
    { key: 'mouth', name: 'Рот', list: MOUTH, focus: 'face' },
    { key: 'cloth', name: 'Одежда', list: CLOTH, gendered: true, focus: 'full' },
    { key: 'clothColor', name: 'Цвет одежды', colors: CLOTHC, focus: 'full' }
  ];
  function clothOk(cl, gender, owned) {
    if (cl.who && cl.who !== 'any' && cl.who !== gender) return false;
    return cl.base === 'any' || cl.base === gender || (owned || []).indexOf(cl.id) >= 0;
  }
  function clothIndex(id) {
    for (var i = 0; i < CLOTH.length; i++) if (CLOTH[i].id === id) return i;
    return -1;
  }
  function clothesFor(gender) {
    return CLOTH.filter(function (c) { return !c.who || c.who === 'any' || c.who === gender; });
  }
  function allowed(list, gender) {
    return list.map(function (v, i) { return { i: i, v: v }; })
      .filter(function (o) { return !o.v.who || o.v.who === 'any' || o.v.who === gender; });
  }

  /* ---------- fifty things to find in the chest ---------- */
  function I(id, slot, name, who, draw, held) { return { id: id, slot: slot, name: name, who: who, draw: draw, held: !!held }; }
  /* a shoe in a frame at the ankle, toe forward; o.top sends a boot shaft up the shin towards the knee */
  function footwear(g, q, lift, o) {
    var c = g.cx, top = o.top || 0, w = o.w || 5.9, L = o.longer || 0, k = o.low ? 0.5 : 1;
    if (top) {
      g.stroke(o.shaft || o.col, w);
      g.line(q.tx, q.ty + 0.8, q.tx + (q.jx - q.tx) * top, q.ty + (q.jy - q.ty) * top);
      if (o.cuff) {
        g.stroke(o.cuff, w + 0.5);
        g.line(q.tx + (q.jx - q.tx) * (top - 0.16), q.ty + (q.jy - q.ty) * (top - 0.16), q.tx + (q.jx - q.tx) * top, q.ty + (q.jy - q.ty) * top);
      }
    }
    c.save(); c.translate(q.tx, q.ty + 1.6); c.rotate(-lift * 0.14);
    if (o.sole) { g.fill(o.sole); g.rrect(-3.7, 0.4, 9.9 + L, o.soleH || 2.2, 1.1); }
    g.fill(o.col);
    c.beginPath(); c.moveTo(-3.5, 1.1); c.lineTo(-3.5, -1.9 * k); c.quadraticCurveTo(-1, -3.4 * k, 1.6, -2 * k);
    c.quadraticCurveTo(5.8 + L, -1.8 * k, 6 + L, 1.1); c.closePath(); c.fill();
    if (o.deco) o.deco(g);
    c.restore();
  }
  /* a soft cone of light from a torch */
  function beam(g, x0, y0, x1, h0, h1, a) {
    var c = g.cx, gr = c.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, g.lit(a)); gr.addColorStop(1, g.lit(0));
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(x0, y0 - h0); c.lineTo(x1, y0 - h1); c.lineTo(x1, y0 + h1); c.lineTo(x0, y0 + h0); c.closePath(); c.fill();
  }
  /* a hurricane lamp: wire bail, cap, glass globe with a flame, guard wires, oil tank */
  function hurricane(g, col, trim) {
    var c = g.cx;
    g.stroke('#4c3d30', 0.9);
    c.beginPath(); c.moveTo(-4.3, 8); c.quadraticCurveTo(-4.6, 0, 0, 0); c.quadraticCurveTo(4.6, 0, 4.3, 8); c.stroke();
    g.fill(col); g.ell(0, 3.6, 1.6, 1.2); g.rrect(-3.3, 3.4, 6.6, 2.2, 1);
    g.fill(g.lit(0.95)); g.ell(0, 9.3, 3.4, 4);
    g.fill('rgba(255,255,255,.4)'); g.ell(-1.4, 8.2, 0.7, 2);
    g.fill('rgba(255,140,40,' + (0.4 + 0.6 * g.flame).toFixed(3) + ')'); g.ell(0, 9.8, 0.6 + 0.5 * g.flame, 1.2 + 0.9 * g.flame);
    g.stroke(trim, 0.8); g.line(-2.7, 5.6, -2.7, 12.8); g.line(2.7, 5.6, 2.7, 12.8);
    g.fill(col); g.rrect(-4.3, 12.6, 8.6, 3.3, 1.4);
    g.fill(trim); g.rect(-4.3, 13.6, 8.6, 0.7);
  }
  var ITEMS = [
    /* --- on the head --- */
    I('hat', 'head', 'шляпа', 'any', function (g) {
      g.cap('#d9483b', 9); g.fill('#b8362b'); g.rrect(g.hx - 14, g.y(-54), 28, 3.6, 1.8);
      g.fill('#f6b93b'); g.rrect(g.hx - 9, g.y(-56.4), 18, 2.4, 1.2);
    }),
    I('cap', 'head', 'кепка', 'boy', function (g) {
      g.cap('#4668c4', 10.4); g.fill('#35509c'); g.rrect(g.hx + 2, g.y(-53.4), 16, 3.2, 1.6);
      g.fill('#f2efe1'); g.ell(g.hx, g.y(-58), 1.8, 1.8);
    }),
    I('crown', 'head', 'корона', 'girl', function (g) {
      g.fill('#f6b93b');
      g.poly([[-9, -54], [-9, -62], [-4.5, -57], [0, -63], [4.5, -57], [9, -62], [9, -54]]);
      g.fill('#d9483b'); g.ell(g.hx, g.y(-57.5), 1.5, 1.5);
      g.fill('#4668c4'); g.ell(g.hx - 5.5, g.y(-55.5), 1.2, 1.2); g.ell(g.hx + 5.5, g.y(-55.5), 1.2, 1.2);
    }),
    I('bow', 'head', 'бантик', 'girl', function (g) {
      g.fill('#e67fa8');
      g.tri(-7, -56, -14, -60, -14, -52); g.tri(-7, -56, 0, -60, 0, -52);
      g.fill('#c75d87'); g.ell(g.hx - 7, g.y(-56), 2.2, 2.4);
    }),
    I('wreath', 'head', 'венок', 'girl', function (g) {
      g.stroke('#3d8a6a', 2.6); g.arc(g.hx, g.y(-51), 11, Math.PI * 1.08, Math.PI * 1.92);
      var fc = ['#e67fa8', '#f6b93b', '#f2efe1', '#9b59b6', '#d9483b'], i;
      for (i = 0; i < 5; i++) {
        var a = Math.PI * (1.12 + i * 0.19);
        g.fill(fc[i]); g.ell(g.hx + Math.cos(a) * 11, g.y(-51) + Math.sin(a) * 11, 2.3, 2.3);
      }
    }),
    I('ears', 'head', 'ушки', 'any', function (g) {
      g.fill(g.hair); g.tri(-9, -56, -3, -56, -6.5, -64); g.tri(9, -56, 3, -56, 6.5, -64);
      g.fill('#e67fa8'); g.tri(-7.8, -56.5, -4.4, -56.5, -6.4, -61.4); g.tri(7.8, -56.5, 4.4, -56.5, 6.4, -61.4);
    }),
    I('helmet', 'head', 'каска', 'boy', function (g) {
      g.cap('#f6b93b', 10.6); g.fill('#d99a1f');
      g.rrect(g.hx - 14, g.y(-53.6), 28, 3.6, 1.8); g.rrect(g.hx - 1.6, g.y(-62), 3.2, 9, 1.4);
    }),
    I('tophat', 'head', 'цилиндр', 'any', function (g) {
      g.fill('#23302c'); g.rrect(g.hx - 15, g.y(-55), 30, 3.4, 1.7); g.rrect(g.hx - 7.5, g.y(-68), 15, 14, 1.5);
      g.fill('#d9483b'); g.rrect(g.hx - 7.5, g.y(-58), 15, 3.4, 1);
    }),
    I('cowboy', 'head', 'ковбойская', 'boy', function (g) {
      var c = g.cx, x = g.hx, y0 = g.y(-55);
      /* crown with a crease down the middle */
      g.fill('#c08a4c');
      c.beginPath();
      c.moveTo(x - 8.5, y0 + 1);
      c.quadraticCurveTo(x - 9.5, g.y(-66), x - 3.5, g.y(-67));
      c.quadraticCurveTo(x, g.y(-62.5), x + 3.5, g.y(-67));
      c.quadraticCurveTo(x + 9.5, g.y(-66), x + 8.5, y0 + 1);
      c.closePath(); c.fill();
      g.fill('#a9763f');
      c.beginPath();
      c.moveTo(x - 1.4, g.y(-66.6)); c.quadraticCurveTo(x, g.y(-62), x + 1.4, g.y(-66.6));
      c.lineTo(x + 1.4, g.y(-59)); c.lineTo(x - 1.4, g.y(-59)); c.closePath(); c.fill();
      /* band */
      g.fill('#5f3f22'); g.rrect(x - 8.8, g.y(-58.6), 17.6, 3.2, 1.4);
      g.fill('#f6b93b'); g.ell(x + 5.5, g.y(-57), 1.5, 1.5);
      /* brim, turned up at the sides */
      g.fill('#a9763f');
      c.beginPath();
      c.moveTo(x - 17, y0 - 2);
      c.quadraticCurveTo(x - 13, y0 + 4, x, y0 + 5);
      c.quadraticCurveTo(x + 13, y0 + 4, x + 17, y0 - 2);
      c.quadraticCurveTo(x + 10, y0 + 1, x, y0 + 1.5);
      c.quadraticCurveTo(x - 10, y0 + 1, x - 17, y0 - 2);
      c.closePath(); c.fill();
    }),
    I('ushanka', 'head', 'шапка-ушанка', 'any', function (g) {
      g.cap('#6b4423', 11); g.fill('#8a5a3b');
      g.rrect(g.hx - 13.5, g.y(-50), 5.5, 12, 2.6); g.rrect(g.hx + 8, g.y(-50), 5.5, 12, 2.6);
      g.fill('#c9a06a'); g.rrect(g.hx - 11.5, g.y(-55), 23, 4, 2);
    }),
    I('pirate', 'head', 'пиратская', 'boy', function (g) {
      g.fill('#23302c');
      g.cx.beginPath(); g.cx.moveTo(g.hx - 14, g.y(-54)); g.cx.quadraticCurveTo(g.hx, g.y(-68), g.hx + 14, g.y(-54));
      g.cx.quadraticCurveTo(g.hx, g.y(-58), g.hx - 14, g.y(-54)); g.cx.closePath(); g.cx.fill();
      g.fill('#f2efe1'); g.ell(g.hx + 1, g.y(-59), 2.2, 2.4);
      g.fill('#23302c'); g.ell(g.hx + 0.2, g.y(-59.4), 0.6, 0.7); g.ell(g.hx + 1.8, g.y(-59.4), 0.6, 0.7);
    }),
    I('wizard', 'head', 'колпак', 'any', function (g) {
      g.fill('#4a3b9b'); g.tri(0, -76, -11, -54, 11, -54);
      g.fill('#f6b93b'); g.star(g.hx + 1, g.y(-66), 2.6); g.star(g.hx - 3, g.y(-59), 1.8);
      g.fill('#3a2d7a'); g.rrect(g.hx - 12, g.y(-55.5), 24, 3.4, 1.7);
    }),
    I('starband', 'head', 'обруч со звездой', 'any', function (g) {
      g.stroke('#f6b93b', 2.2); g.arc(g.hx, g.y(-50), 11, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke('#f6b93b', 1.4); g.line(g.hx + 4, g.y(-59), g.hx + 6, g.y(-64));
      g.fill('#ffe680'); g.star(g.hx + 6.5, g.y(-66), 3.4);
    }),
    I('kokoshnik', 'head', 'кокошник', 'girl', function (g) {
      g.fill('#d9483b');
      g.cx.beginPath(); g.cx.moveTo(g.hx - 11, g.y(-52)); g.cx.quadraticCurveTo(g.hx, g.y(-72), g.hx + 11, g.y(-52));
      g.cx.closePath(); g.cx.fill();
      g.fill('#f6b93b'); g.ell(g.hx, g.y(-60), 2, 2); g.ell(g.hx - 5, g.y(-55), 1.4, 1.4); g.ell(g.hx + 5, g.y(-55), 1.4, 1.4);
      g.fill('#f2efe1'); g.ell(g.hx, g.y(-65), 1.4, 1.4);
    }),
    I('beanie', 'head', 'шапочка', 'any', function (g) {
      g.cap('#3d8a6a', 11); g.fill('#2d6b50'); g.rrect(g.hx - 11.5, g.y(-53.5), 23, 4, 2);
      g.fill('#f2efe1'); g.ell(g.hx, g.y(-63), 3.4, 3.4);
    }),
    I('panama', 'head', 'панама', 'any', function (g) {
      g.fill('#e4d08a');
      g.cx.beginPath(); g.cx.ellipse(g.hx, g.y(-53), 15, 3.6, 0, 0, 6.2832); g.cx.fill();
      g.cap('#f0e0a8', 9.5);
    }),
    I('headphones', 'head', 'наушники', 'any', function (g) {
      g.stroke('#4668c4', 2.6); g.arc(g.hx, g.y(-50), 12, Math.PI * 1.07, Math.PI * 1.93);
      g.fill('#35509c'); g.rrect(g.hx - 14.4, g.y(-52), 5, 9, 2.4); g.rrect(g.hx + 9.4, g.y(-52), 5, 9, 2.4);
    }),
    I('space', 'head', 'шлем космонавта', 'any', function (g) {
      g.fill('rgba(200,235,255,.45)'); g.ell(g.hx, g.y(-49), 14, 14);
      g.stroke('#f2efe1', 2.4); g.cx.beginPath(); g.cx.arc(g.hx, g.y(-49), 14, 0, 6.2832); g.cx.stroke();
      g.fill('#f2efe1'); g.rrect(g.hx - 9, g.y(-37), 18, 4, 2);
    }),
    /* --- on the face --- */
    I('glasses', 'face', 'очки', 'any', function (g) {
      g.stroke('#4c3d30', 1.1);
      g.cx.beginPath(); g.cx.arc(g.e1, g.ey, 3.1, 0, 6.2832); g.cx.stroke();
      g.cx.beginPath(); g.cx.arc(g.e2, g.ey, 3.1, 0, 6.2832); g.cx.stroke();
      g.line(g.e1 + 3.1, g.ey, g.e2 - 3.1, g.ey); g.line(g.e1 - 3.1, g.ey, g.hx - 9, g.ey - 1);
    }),
    I('round', 'face', 'круглые очки', 'any', function (g) {
      g.stroke('#23302c', 1.4);
      g.cx.beginPath(); g.cx.arc(g.e1, g.ey, 3.6, 0, 6.2832); g.cx.stroke();
      g.cx.beginPath(); g.cx.arc(g.e2, g.ey, 3.6, 0, 6.2832); g.cx.stroke();
      g.line(g.e1 + 3.6, g.ey, g.e2 - 3.6, g.ey);
    }),
    I('sun', 'face', 'тёмные очки', 'any', function (g) {
      g.fill('#23302c'); g.rrect(g.e1 - 3.6, g.ey - 2.6, 7.2, 5.2, 2); g.rrect(g.e2 - 3.6, g.ey - 2.6, 7.2, 5.2, 2);
      g.stroke('#23302c', 1.2); g.line(g.e1 + 3.6, g.ey, g.e2 - 3.6, g.ey);
      g.fill('rgba(255,255,255,.35)'); g.rrect(g.e2 - 2.6, g.ey - 1.8, 2.4, 1.6, 0.8);
    }),
    I('mask', 'face', 'маска героя', 'boy', function (g) {
      g.fill('#4668c4');
      g.cx.beginPath(); g.cx.moveTo(g.hx - 9.6, g.ey - 3.4); g.cx.lineTo(g.hx + 9.6, g.ey - 3.4);
      g.cx.lineTo(g.hx + 8.4, g.ey + 2.6); g.cx.lineTo(g.hx + 2, g.ey + 1); g.cx.lineTo(g.hx - 4, g.ey + 2.6);
      g.cx.closePath(); g.cx.fill();
      g.fill('#f7d3b2'); g.ell(g.e1, g.ey, 2, 1.7); g.ell(g.e2, g.ey, 2, 1.7);
    }),
    I('eyepatch', 'face', 'повязка', 'boy', function (g) {
      g.stroke('#23302c', 1.2); g.line(g.hx - 9.6, g.ey - 2.6, g.hx + 9.6, g.ey - 3.6);
      g.fill('#23302c'); g.ell(g.e1, g.ey, 2.8, 3);
    }),
    I('freckles', 'face', 'веснушки', 'any', function (g) {
      g.fill('rgba(180,110,70,.65)');
      [[-1, -1], [1.6, 0.4], [-0.4, 1.8], [8.6, -1], [9.6, 0.8], [7.8, 1.8]].forEach(function (d) {
        g.ell(g.hx + d[0], g.y(-45) + d[1], 0.7, 0.7);
      });
    }),
    /* --- round the neck --- */
    I('scarf', 'neck', 'шарф', 'any', function (g) {
      g.fill('#d9483b'); g.rrect(g.hx * 0.5 - 10, g.y(-41), 20, 6, 3); g.rect(g.hx * 0.5 + 2, g.y(-38), 5, 12);
    }),
    I('stripescarf', 'neck', 'полосатый шарф', 'any', function (g) {
      g.fill('#4668c4'); g.rrect(g.hx * 0.5 - 10, g.y(-41), 20, 6, 3); g.rect(g.hx * 0.5 + 2, g.y(-38), 5, 13);
      g.fill('#f2efe1');
      g.rect(g.hx * 0.5 - 5, g.y(-41), 3, 6); g.rect(g.hx * 0.5 + 4, g.y(-41), 3, 6);
      g.rect(g.hx * 0.5 + 2, g.y(-33), 5, 2.6);
    }),
    I('tie', 'neck', 'бабочка', 'boy', function (g) {
      g.fill('#d9483b'); g.tri(0, -39, -7, -42, -7, -36); g.tri(0, -39, 7, -42, 7, -36);
      g.fill('#8e2f2a'); g.ell(g.hx, g.y(-39), 1.8, 2.2);
    }),
    I('beads', 'neck', 'бусы', 'girl', function (g) {
      g.fill('#f6b93b');
      for (var b = -3; b <= 3; b++) g.ell(g.hx + b * 3, g.y(-39) + Math.abs(b) * 0.7, 1.7, 1.7);
    }),
    I('medal', 'neck', 'медаль', 'any', function (g) {
      g.stroke('#4668c4', 1.6); g.line(g.hx - 4, g.y(-41), g.hx, g.y(-34)); g.line(g.hx + 4, g.y(-41), g.hx, g.y(-34));
      g.fill('#f6b93b'); g.ell(g.hx, g.y(-32), 3.4, 3.4);
      g.fill('#d99a1f'); g.star(g.hx, g.y(-32), 2);
    }),
    I('collar', 'neck', 'воротничок', 'girl', function (g) {
      g.fill('#f2efe1');
      g.cx.beginPath(); g.cx.moveTo(g.hx - 9, g.y(-40)); g.cx.quadraticCurveTo(g.hx, g.y(-31), g.hx + 9, g.y(-40));
      g.cx.quadraticCurveTo(g.hx, g.y(-37), g.hx - 9, g.y(-40)); g.cx.closePath(); g.cx.fill();
    }),
    I('kerchief', 'neck', 'косынка', 'girl', function (g) {
      g.fill('#d9483b'); g.tri(0, -40, -8, -41, 0, -29); g.tri(0, -40, 8, -41, 0, -29);
    }),
    /* --- in the hand --- */
    I('umbrella', 'hand', 'зонтик', 'any', function (g) {
      var x = g.bx, y = g.by, cy = y - 9, R = 13, cols = ['#d9483b', '#f6b93b', '#3d8a6a', '#4668c4'], q, a0, a1;
      /* shaft from the top of the dome down past the hand, with a crook */
      g.stroke('#6b4a2e', 1.7); g.line(x, cy - 2, x, y + 15);
      g.cx.beginPath(); g.cx.arc(x - 2.8, y + 15, 2.8, 0, Math.PI); g.cx.stroke();
      /* four panels of the dome */
      for (q = 0; q < 4; q++) {
        a0 = Math.PI + q * Math.PI / 4; a1 = Math.PI + (q + 1) * Math.PI / 4;
        g.fill(cols[q]);
        g.cx.beginPath(); g.cx.moveTo(x, cy);
        g.cx.arc(x, cy, R, a0, a1); g.cx.closePath(); g.cx.fill();
      }
      /* scalloped hem, so the dome reads as an umbrella and not a disc */
      for (q = 0; q < 4; q++) {
        a0 = Math.PI + q * Math.PI / 4; a1 = Math.PI + (q + 1) * Math.PI / 4;
        g.fill(cols[q]);
        g.cx.beginPath();
        g.cx.moveTo(x + Math.cos(a0) * R, cy + Math.sin(a0) * R);
        g.cx.quadraticCurveTo(x + Math.cos((a0 + a1) / 2) * (R + 5), cy + Math.sin((a0 + a1) / 2) * (R + 5),
          x + Math.cos(a1) * R, cy + Math.sin(a1) * R);
        g.cx.closePath(); g.cx.fill();
      }
      /* ribs and the knob on top */
      g.stroke('rgba(60,40,25,.45)', 0.9);
      for (q = 1; q < 4; q++) {
        a0 = Math.PI + q * Math.PI / 4;
        g.line(x, cy, x + Math.cos(a0) * R, cy + Math.sin(a0) * R);
      }
      g.fill('#6b4a2e'); g.ell(x, cy - 3, 1.5, 2.4);
    }),
    I('balloon', 'hand', 'шарик', 'any', function (g) {
      g.stroke('#f2efe1', 1); g.line(g.bx, g.by, g.bx - 2, g.by - 14);
      g.fill('#d9483b'); g.ell(g.bx - 3, g.by - 22, 7.5, 9);
      g.fill('rgba(255,255,255,.5)'); g.ell(g.bx - 5.5, g.by - 25, 2, 2.6);
    }),
    I('flowers', 'hand', 'букет', 'girl', function (g) {
      g.stroke('#3d8a6a', 1.6);
      g.line(g.bx, g.by, g.bx - 1, g.by - 9); g.line(g.bx - 0.5, g.by - 4, g.bx - 4, g.by - 8);
      g.line(g.bx - 0.5, g.by - 4, g.bx + 3, g.by - 8);
      g.fill('#e67fa8'); g.ell(g.bx - 1, g.by - 12, 3.4, 3.4);
      g.fill('#f6b93b'); g.ell(g.bx - 5, g.by - 9, 3, 3);
      g.fill('#9b59b6'); g.ell(g.bx + 3, g.by - 9.5, 2.8, 2.8);
    }),
    I('sword', 'hand', 'меч', 'boy', function (g) {
      g.fill('#8a8f98'); g.rrect(g.bx - 1.6, g.by - 24, 3.2, 22, 1.2);
      g.fill('#c9ccd2'); g.rect(g.bx - 0.6, g.by - 23, 1, 20);
      g.fill('#a9763f'); g.rrect(g.bx - 5, g.by - 3, 10, 2.6, 1.2); g.rrect(g.bx - 1.4, g.by - 1, 2.8, 6, 1.2);
    }),
    I('wand', 'hand', 'палочка', 'any', function (g) {
      g.stroke('#4c3d30', 1.6); g.line(g.bx + 2, g.by + 4, g.bx - 4, g.by - 12);
      g.fill('#ffe680'); g.star(g.bx - 5, g.by - 15, 4);
      g.fill('rgba(255,230,128,.5)'); g.ell(g.bx - 5, g.by - 15, 6, 6);
    }),
    I('fishing', 'hand', 'удочка', 'any', function (g) {
      g.stroke('#a9763f', 1.6); g.line(g.bx + 3, g.by + 6, g.bx - 9, g.by - 18);
      g.stroke('rgba(240,245,250,.8)', 0.8); g.line(g.bx - 9, g.by - 18, g.bx - 13, g.by - 2);
      g.fill('#d9483b'); g.ell(g.bx - 13, g.by - 1, 1.6, 2.2);
    }),
    I('flag', 'hand', 'флажок', 'any', function (g) {
      g.stroke('#a9763f', 1.4); g.line(g.bx, g.by + 4, g.bx, g.by - 18);
      g.fill('#d9483b'); g.poly([[0, -18], [-11, -14], [0, -10]], g.bx, g.by, 1);
    }),
    I('net', 'hand', 'сачок', 'any', function (g) {
      g.stroke('#a9763f', 1.5); g.line(g.bx + 2, g.by + 5, g.bx - 5, g.by - 11);
      g.stroke('#f2efe1', 1.3); g.cx.beginPath(); g.cx.arc(g.bx - 7, g.by - 15, 5, 0, 6.2832); g.cx.stroke();
      g.fill('rgba(242,239,225,.35)'); g.ell(g.bx - 7, g.by - 15, 5, 5);
    }),
    I('book', 'hand', 'книга', 'any', function (g) {
      g.fill('#8e2f4a'); g.rrect(g.bx - 6, g.by - 4, 12, 9, 1.2);
      g.fill('#f2efe1'); g.rect(g.bx - 5, g.by - 3, 10, 7);
      g.stroke('#c9c3ae', 0.8); g.line(g.bx, g.by - 3, g.bx, g.by + 4);
    }),
    I('basket', 'hand', 'корзинка', 'girl', function (g) {
      g.stroke('#a9763f', 1.4); g.cx.beginPath(); g.cx.arc(g.bx, g.by, 5, Math.PI, 0); g.cx.stroke();
      g.fill('#c08a4c');
      g.cx.beginPath(); g.cx.moveTo(g.bx - 6, g.by); g.cx.lineTo(g.bx + 6, g.by);
      g.cx.lineTo(g.bx + 4.4, g.by + 8); g.cx.lineTo(g.bx - 4.4, g.by + 8); g.cx.closePath(); g.cx.fill();
      g.fill('#d9483b'); g.ell(g.bx - 2, g.by + 0.5, 1.6, 1.6); g.ell(g.bx + 2, g.by + 0.5, 1.6, 1.6);
    }),
    I('icecream', 'hand', 'мороженое', 'any', function (g) {
      g.fill('#c08a4c'); g.tri(0, 8, -3.6, -1, 3.6, -1, g.bx, g.by);
      g.fill('#f2efe1'); g.ell(g.bx, g.by - 3, 4, 3.6);
      g.fill('#e67fa8'); g.ell(g.bx - 0.5, g.by - 6.5, 3.4, 3.2);
    }),
    /* --- on the back --- */
    I('wings', 'back', 'крылышки', 'any', function (g) {
      g.fill('rgba(255,250,220,.9)'); g.ell(-13, g.y(-30), 9, 13, 1); g.ell(13, g.y(-30), 9, 13, 1);
      g.fill('rgba(255,224,150,.55)'); g.ell(-13, g.y(-30), 5, 8, 1); g.ell(13, g.y(-30), 5, 8, 1);
    }),
    I('fairy', 'back', 'крылья феи', 'girl', function (g) {
      g.fill('rgba(214,180,255,.72)');
      g.ell(-14, g.y(-34), 7, 10, 1); g.ell(-11, g.y(-22), 5.5, 7.5, 1);
      g.ell(14, g.y(-34), 7, 10, 1); g.ell(11, g.y(-22), 5.5, 7.5, 1);
      g.fill('rgba(255,255,255,.45)'); g.ell(-14, g.y(-34), 3, 5, 1); g.ell(14, g.y(-34), 3, 5, 1);
    }),
    I('cape', 'back', 'плащ', 'any', function (g) {
      g.fill('#8e2f4a');
      g.cx.beginPath(); g.cx.moveTo(-10, g.y(-40)); g.cx.lineTo(10, g.y(-40));
      g.cx.quadraticCurveTo(17, g.y(-24), 14, g.y(-10)); g.cx.lineTo(-14, g.y(-10));
      g.cx.quadraticCurveTo(-17, g.y(-24), -10, g.y(-40)); g.cx.closePath(); g.cx.fill();
    }),
    I('backpack', 'back', 'рюкзак', 'any', function (g) {
      var c = g.cx; c.save(); c.lineJoin = 'round'; c.lineWidth = 0.6; c.strokeStyle = '#4a2c17';
      g.fill('#9a6440'); g.rrect(-18.6, g.y(-39.5), 11.8, 20, 4.2); c.stroke();
      g.fill('#7a4d2f'); g.rrect(-18.6, g.y(-39.5), 11.8, 8, 4.2); c.stroke();
      g.fill('#8a5a3b'); g.rrect(-17.4, g.y(-29), 9.4, 7.4, 2.2); c.stroke();
      g.fill('#e0b24a'); g.rrect(-14.4, g.y(-32.6), 3.4, 2, 0.8);
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-16.6, g.y(-36.6)); c.lineTo(-16.6, g.y(-31.4)); c.stroke();
      c.restore();
    }),
    I('guitar', 'back', 'гитара', 'any', function (g) {
      g.fill('#a9763f'); g.ell(-14, g.y(-24), 7.5, 9, 1); g.ell(-13, g.y(-34), 5.5, 6.5, 1);
      g.fill('#4c3d30'); g.ell(-14, g.y(-26), 2.2, 2.2, 1);
      g.fill('#6b4423'); g.rrect(-13.5, g.y(-48), 3, 13, 1.2);
    }),
    I('bowarrows', 'back', 'лук и стрелы', 'boy', function (g) {
      g.stroke('#a9763f', 1.8);
      g.cx.beginPath(); g.cx.arc(-12, g.y(-30), 12, Math.PI * 0.55, Math.PI * 1.45); g.cx.stroke();
      g.stroke('rgba(240,240,225,.8)', 0.8); g.line(-5, g.y(-40), -5, g.y(-20));
      g.fill('#8a5a3b'); g.rrect(-19, g.y(-34), 6, 12, 2);
      g.stroke('#c9ccd2', 1); g.line(-17, g.y(-34), -16, g.y(-44)); g.line(-14.5, g.y(-34), -13.5, g.y(-43));
    }),
    I('shell', 'back', 'панцирь', 'any', function (g) {
      g.fill('#3d8a6a');
      g.cx.beginPath(); g.cx.arc(-10, g.y(-27), 12, Math.PI * 0.4, Math.PI * 1.6); g.cx.closePath(); g.cx.fill();
      g.fill('#2d6b50'); g.ell(-13, g.y(-27), 3.4, 3.4, 1); g.ell(-9, g.y(-34), 2.8, 2.8, 1); g.ell(-9, g.y(-20), 2.8, 2.8, 1);
    }),
    I('kite', 'back', 'воздушный змей', 'any', function (g) {
      g.stroke('#f2efe1', 0.8); g.line(-8, g.y(-36), -18, g.y(-54));
      g.fill('#e67fa8'); g.poly([[-18, -62], [-24, -54], [-18, -46], [-12, -54]]);
      g.fill('#f6b93b'); g.tri(-18, -62, -21, -54, -18, -46);
      g.stroke('#d9483b', 0.8); g.line(-18, g.y(-46), -20, g.y(-40)); g.line(-20, g.y(-40), -17, g.y(-36));
    }),
    /* ---------- things that help find other things ---------- */
    I('magnifier', 'hand', 'лупа', 'any', function (g) {
      var c = g.cx;
      g.stroke('#6b4a2e', 2.2); g.line(g.bx, g.by + 2, g.bx + 1.6, g.by - 3.5);
      g.fill('rgba(190,230,255,.55)'); g.ell(g.bx + 2.6, g.by - 8, 4.4, 4.4);
      g.stroke('#c98a3a', 1.5); c.beginPath(); c.arc(g.bx + 2.6, g.by - 8, 4.4, 0, 6.2832); c.stroke();
      g.fill('rgba(255,255,255,.7)'); g.ell(g.bx + 1.2, g.by - 9.5, 1.1, 0.7);
    }),
    I('treasuremap', 'hand', 'карта сокровищ', 'any', function (g) {
      var c = g.cx;
      g.fill('#ead2a0'); g.rrect(g.bx - 6, g.by - 5, 12, 9, 1);
      g.fill('#c9a46a'); g.rect(g.bx - 6.6, g.by - 5.3, 1.6, 9.6); g.rect(g.bx + 5, g.by - 5.3, 1.6, 9.6);
      g.stroke('#8a5a3b', 0.6); c.setLineDash([1, 1]); g.line(g.bx - 4, g.by - 2.5, g.bx + 2, g.by + 0.5); c.setLineDash([]);
      g.stroke('#d9483b', 0.9); g.line(g.bx + 1.6, g.by - 0.4, g.bx + 3.8, g.by + 1.8); g.line(g.bx + 3.8, g.by - 0.4, g.bx + 1.6, g.by + 1.8);
    }),
    I('compass', 'neck', 'компас', 'any', function (g) {
      g.stroke('#6b4a2e', 1.1); g.line(g.hx - 4, g.y(-41), g.hx, g.y(-35)); g.line(g.hx + 4, g.y(-41), g.hx, g.y(-35));
      g.fill('#c98a3a'); g.ell(g.hx, g.y(-32), 3.8, 3.8);
      g.fill('#f2efe1'); g.ell(g.hx, g.y(-32), 2.9, 2.9);
      g.stroke('#d9483b', 0.9); g.line(g.hx, g.y(-32), g.hx + 1, g.y(-34.4));
      g.stroke('#4668c4', 0.9); g.line(g.hx, g.y(-32), g.hx - 1, g.y(-29.6));
    }),
    /* ---------- shoes: drawn on each foot, from the ankle; tall ones climb the shin ---------- */
    I('sneakers', 'feet', 'кроссовки с полосками', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: '#f2efe1', sole: '#4668c4', deco: function (g) {
        g.stroke('#d9483b', 0.8); g.line(0, -2.5, 1.6, 0.6); g.line(1.7, -2.1, 3.3, 0.6);
      } });
    }),
    I('boots', 'feet', 'сапоги', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: '#6b4a2e', sole: '#3a2a1e', top: 0.62, w: 5.6, cuff: '#8a5a3b' });
    }),
    I('rainboots', 'feet', 'резиновые сапоги', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: '#f6b93b', sole: '#b9762f', top: 0.55, deco: function (g) {
        g.fill('rgba(255,255,255,.5)'); g.ell(-1.6, -1.2, 0.6, 1);
      } });
    }),
    I('ankleboots', 'feet', 'ботинки', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: '#8a5a3b', sole: '#2f241b', soleH: 2.7, top: 0.22, deco: function (g) {
        g.stroke('#f2efe1', 0.55); g.line(-1.4, -2.6, 0.6, -1.4); g.line(-1.4, -1.4, 0.6, -2.6); g.line(0, -1, 1.8, -2.2);
      } });
    }),
    I('maryjanes', 'feet', 'туфли', 'girl', function (g, q, lift) {
      footwear(g, q, lift, { col: '#d9483b', sole: '#8f2f28', low: 1, deco: function (g) {
        g.stroke('#d9483b', 0.8); g.line(-1.4, -1.1, 0.6, -3); g.line(0.6, -3, 2.2, -1);
        g.fill('#ffd34d'); g.ell(0.6, -3, 0.6, 0.6);
      } });
    }),
    I('bunnies', 'feet', 'тапочки-зайчики', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: '#ffffff', sole: '#ffd1dc', longer: 1.2, soleH: 2.4, deco: function (g) {
        var c = g.cx;
        [[2.2, -2.6, -0.25], [3.8, -2.2, 0.35]].forEach(function (e) {
          c.save(); c.translate(e[0], e[1]); c.rotate(e[2]);
          g.fill('#ffffff'); g.ell(0, -2.4, 1, 2.6); g.fill('#ffb3c7'); g.ell(0, -2.4, 0.45, 1.7);
          c.restore();
        });
        g.fill('#23302c'); g.ell(5, -0.8, 0.45, 0.55);
        g.fill('#ff8fb1'); g.ell(6.9, -0.1, 0.55, 0.45);
      } });
    }),
    I('greaves', 'feet', 'латные поножи', 'boy', function (g, q, lift) {
      footwear(g, q, lift, { col: '#c3ccd6', sole: '#7d8a99', top: 1, shaft: '#aab5c3', w: 6.4, deco: function (g) {
        g.stroke('#7d8a99', 0.6); g.line(-0.8, -2.6, -0.5, 1); g.line(1.6, -2.2, 1.9, 1); g.line(3.8, -1.7, 4, 1);
      } });
      g.fill('#c3ccd6'); g.ell(q.jx, q.jy, 3.7, 3.3);
      g.fill('#7d8a99'); g.ell(q.jx + 0.6, q.jy, 1.3, 1.3);
    }),
    I('sandals', 'feet', 'сандалии', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: g.skin, sole: '#8a5a3b', deco: function (g) {
        g.stroke('#6b4a2e', 1); g.line(-2, -2.3, 0.4, 1); g.line(1.8, -1.9, 3.6, 1);
      } });
    }),
    I('glass', 'feet', 'хрустальные туфельки', 'girl', function (g, q, lift) {
      footwear(g, q, lift, { col: 'rgba(196,232,255,.9)', sole: 'rgba(140,200,240,.95)', low: 1, deco: function (g) {
        g.fill('#ffffff'); g.star(2.8, -1.4, 1.2);
      } });
    }),
    I('valenki', 'feet', 'валенки', 'any', function (g, q, lift) {
      footwear(g, q, lift, { col: '#8f8c99', sole: '#77748a', top: 0.62, w: 6.7, deco: function (g) {
        g.fill('#d9483b'); g.ell(1, -1.8, 0.55, 0.55); g.ell(2.6, -1.6, 0.55, 0.55);
      } });
    }),
    /* ---------- lights: they take the lantern's place in the front hand; the origin is the hand ---------- */
    I('flashlight', 'lamp', 'фонарик', 'any', function (g) {
      var c = g.cx;
      c.save(); c.rotate(0.35);
      beam(g, 9, 0, 30, 1.6, 7, 0.5);
      g.fill('#d9483b'); g.rrect(-3, -1.6, 10, 3.2, 1.2);
      g.fill('#c3ccd6'); g.rrect(6.5, -2.4, 3, 4.8, 1);
      g.fill(g.lit(1)); g.rrect(9, -1.8, 0.9, 3.6, 0.4);
      g.fill('#23302c'); g.rect(1.2, -1.6, 1.4, 0.8);
      c.restore();
    }, true),
    I('searchlight', 'lamp', 'ручной прожектор', 'any', function (g) {
      var c = g.cx;
      beam(g, 7, 8, 36, 3.2, 11, 0.45);
      g.stroke('#3a3f4a', 1.5); c.beginPath(); c.moveTo(-4, 4.4); c.quadraticCurveTo(0, -1.4, 4, 4.4); c.stroke();
      g.fill('#4668c4'); g.rrect(-6, 4, 12, 8, 2.5);
      g.fill('#2f3b52'); g.rect(-6, 10.4, 12, 1.4);
      g.fill('#c3ccd6'); g.ell(6.3, 8, 2.2, 4.3);
      g.fill(g.lit(1)); g.ell(6.6, 8, 1.4, 3.4);
    }, true),
    I('lamp-red', 'lamp', 'лампа-летучка красная', 'any', function (g) { hurricane(g, '#c8392f', '#6b2420'); }),
    I('lamp-green', 'lamp', 'лампа-летучка зелёная', 'any', function (g) { hurricane(g, '#3d8a6a', '#1f4a38'); }),
    I('lamp-brass', 'lamp', 'лампа-летучка медная', 'any', function (g) { hurricane(g, '#c98a3a', '#7a4f1d'); }),
    I('fireflies', 'lamp', 'светлячки в банке', 'any', function (g) {
      var c = g.cx, i;
      g.stroke('#6b4a2e', 0.8); g.line(0, 0, 0, 3);
      g.fill('#8a5a3b'); g.rrect(-3.4, 2.8, 6.8, 1.9, 0.8);
      g.fill(g.lit(0.3)); g.ell(0, 9.2, 3.4, 4);
      g.fill('rgba(200,235,255,.32)'); g.rrect(-3.8, 4.5, 7.6, 9.4, 2.6);
      for (i = 0; i < 5; i++) {
        g.fill('rgba(214,255,120,' + ((0.55 + 0.45 * Math.sin(g.time * 5 + i * 1.7)) * g.flame).toFixed(3) + ')');
        g.ell(Math.sin(g.time * 1.7 + i * 2.1) * 2.2, 9.2 + Math.cos(g.time * 1.3 + i * 1.4) * 3, 0.75, 0.75);
      }
      g.stroke('rgba(255,255,255,.6)', 0.6); g.line(-2.6, 6, -2.6, 12);
    }),
    I('crystal', 'lamp', 'волшебный кристалл', 'any', function (g) {
      var c = g.cx, gr = c.createRadialGradient(0, 9.5, 0, 0, 9.5, 10);
      g.stroke('#c3ccd6', 0.8); g.line(0, 0, 0, 4.4);
      gr.addColorStop(0, 'rgba(199,155,255,' + (0.5 * g.flame).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(199,155,255,0)');
      c.fillStyle = gr; c.fillRect(-10, -0.5, 20, 20);
      g.fill('#9b6bff');
      c.beginPath(); c.moveTo(0, 4); c.lineTo(3.2, 8.2); c.lineTo(1.6, 15); c.lineTo(-1.6, 15); c.lineTo(-3.2, 8.2); c.closePath(); c.fill();
      g.fill('#e2cfff');
      c.beginPath(); c.moveTo(0, 4); c.lineTo(3.2, 8.2); c.lineTo(0.4, 9.2); c.closePath(); c.fill();
    }),
    I('paperlamp', 'lamp', 'бумажный фонарик', 'any', function (g) {
      var c = g.cx;
      g.stroke('#23302c', 0.8); g.line(0, 0, 0, 3.4);
      g.fill('#e2574a'); g.ell(0, 9.1, 4.9, 5.2);
      g.fill(g.lit(0.6)); g.ell(0, 9.1, 3.1, 3.9);
      g.stroke('rgba(120,20,20,.45)', 0.5);
      c.beginPath(); c.ellipse(0, 9.1, 2.4, 5.2, 0, 0, 6.2832); c.stroke(); g.line(0, 3.9, 0, 14.3);
      g.fill('#23302c'); g.rrect(-2.2, 3.2, 4.4, 1.2, 0.5); g.rrect(-2.2, 13.8, 4.4, 1.2, 0.5);
      g.stroke('#f6b93b', 0.9); g.line(0, 15, 0, 18.5); g.line(-0.6, 16.5, -0.8, 18.5); g.line(0.6, 16.5, 0.8, 18.5);
    }),
    I('pumpkin', 'lamp', 'тыква-фонарь', 'any', function (g) {
      var c = g.cx;
      g.stroke('#4c3d30', 0.9); c.beginPath(); c.moveTo(-3.6, 7); c.quadraticCurveTo(0, -1, 3.6, 7); c.stroke();
      g.fill('#e8862b'); g.ell(-2.3, 9.6, 3.2, 4); g.ell(2.3, 9.6, 3.2, 4);
      g.fill('#f39c3d'); g.ell(0, 9.6, 3.4, 4.3);
      g.fill('#3d8a6a'); g.rect(-0.6, 4.4, 1.2, 1.6);
      g.fill(g.lit(1));
      c.beginPath(); c.moveTo(-2.6, 8.6); c.lineTo(-0.8, 8.6); c.lineTo(-1.7, 7); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0.8, 8.6); c.lineTo(2.6, 8.6); c.lineTo(1.7, 7); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-2.6, 10.6); c.lineTo(-1.6, 11.6); c.lineTo(-0.6, 10.9); c.lineTo(0.4, 11.6); c.lineTo(1.4, 10.9);
      c.lineTo(2.6, 10.6); c.lineTo(1.6, 12.6); c.lineTo(-1.6, 12.6); c.closePath(); c.fill();
    })
  ];
  /* ---------- mounts, found in the chest after a run of good paths ---------- */
  function M(id, name, need, seat, foot, wide, draw) {
    return { id: id, name: name, need: need, seat: seat, foot: foot, wide: wide, draw: draw };
  }
  var MOUNTS = [
    M('horse', 'конь', 3, 40, 1.5, 98, function (g, w) {
      quad(g, w, { body: '#a9763f', belly: '#d9b681', back: -40, len: 27, girth: 13, leg: 24, neck: 1,
        mane: '#5a3a1c', tail: 'hair', ear: 'horse', muzzle: '#8a5a3b', hoof: 'hoof', saddle: '#8e2f4a' });
    }),
    M('wolf', 'волк', 3, 32, -1, 98, function (g, w) {
      quad(g, w, { body: '#7c838f', belly: '#c3c8cf', back: -32, len: 29, girth: 11.5, leg: 17, neck: 0.45,
        mane: '', tail: 'bush', ear: 'sharp', muzzle: '#5f656f', eye: '#ffe680', hoof: 'paw', ruff: 1, saddle: '#4c3d30' });
    }),
    M('bear', 'медведь', 3, 36, 4, 98, function (g, w) {
      quad(g, w, { body: '#7a4a22', belly: '#a9763f', back: -36, len: 30, girth: 15.5, leg: 16, neck: 0.35,
        mane: '', tail: 'stub', ear: 'round', muzzle: '#c9a06a', hoof: 'paw', hump: 1, saddle: '#4c3d30' });
    }),
    M('unicorn', 'единорог', 5, 40, 1.5, 98, function (g, w) {
      quad(g, w, { body: '#fbf7ff', belly: '#ffffff', back: -40, len: 27, girth: 13, leg: 24, neck: 1,
        mane: 'rainbow', tail: 'rainbow', ear: 'horse', muzzle: '#f0e6fb', horn: 1, hoof: 'gold',
        saddle: '#9b59b6', sparkle: 1 });
    }),
    M('dragon', 'дракон', 5, 38, 3, 98, function (g, w) {
      quad(g, w, { body: '#3d8a6a', belly: '#9fe0b8', back: -38, len: 30, girth: 14, leg: 19, neck: 1.1,
        mane: '', tail: 'spade', ear: 'horn', muzzle: '#2d6b50', spikes: 1, wings: 1, eye: '#f6b93b',
        hoof: 'claw', scales: 1, saddle: '#8e2f4a' });
    }),
    M('coach', 'карета', 7, 34, 2, 118, function (g, w) { coach(g, w); })
  ];
  function byMount(id) {
    for (var i = 0; i < MOUNTS.length; i++) if (MOUNTS[i].id === id) return MOUNTS[i];
    return null;
  }
  var RAIN = ['#d9483b', '#f6b93b', '#57c785', '#4668c4', '#9b59b6'];

  /* one four-legged body plan, dressed differently for each animal */
  function quad(g, walk, o) {
    var cx = g.cx, b = o.back, L = o.len, G = o.girth, i;
    var hip = b + G * 0.3, dk = g.shade(o.body, -0.3), lt = g.shade(o.body, 0.18);
    function hoofAt(x, y, far) {
      cx.fillStyle = far ? g.shade(o.body, -0.55) : '#3a3028';
      if (o.hoof === 'gold') cx.fillStyle = far ? '#b98f1c' : '#f6b93b';
      if (o.hoof === 'paw') {
        cx.beginPath(); cx.ellipse(x + 1, y - 0.6, G * 0.3, G * 0.19, 0, 0, 6.2832); cx.fill();
      } else if (o.hoof === 'claw') {
        cx.beginPath(); cx.ellipse(x + 1, y - 0.6, G * 0.28, G * 0.18, 0, 0, 6.2832); cx.fill();
        cx.fillStyle = '#f2efe1';
        for (i = 0; i < 3; i++) {
          cx.beginPath(); cx.moveTo(x + 1 + i * 1.8, y - 1.6); cx.lineTo(x + 3.4 + i * 1.8, y - 0.2);
          cx.lineTo(x + 1 + i * 1.8, y + 0.4); cx.closePath(); cx.fill();
        }
      } else {
        cx.beginPath(); cx.ellipse(x, y - 1, G * 0.21, G * 0.17, 0, 0, 6.2832); cx.fill();
      }
    }
    function leg(x, phase, far) {
      var sw = Math.sin(walk + phase);
      var kx = x + sw * 3.6, ky = hip + o.leg * 0.52, fx = x + sw * 7;
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.strokeStyle = far ? g.shade(o.body, -0.32) : o.body;
      cx.lineWidth = G * 0.46;
      cx.beginPath(); cx.moveTo(x, hip); cx.lineTo(kx, ky); cx.stroke();
      cx.lineWidth = G * 0.3;
      cx.beginPath(); cx.moveTo(kx, ky); cx.lineTo(fx, -2); cx.stroke();
      hoofAt(fx, -1, far);
    }
    /* shadow */
    cx.fillStyle = 'rgba(0,0,0,.22)';
    cx.beginPath(); cx.ellipse(0, 0.5, L * 1.05, G * 0.28, 0, 0, 6.2832); cx.fill();
    /* the two far legs */
    leg(-L * 0.62, 0.9, true); leg(L * 0.66, 0, true);
    /* a dragon's wing sweeps behind the body */
    if (o.wings) {
      var fl = Math.sin(walk * 0.75) * 6;
      cx.fillStyle = '#2f6e54';
      cx.beginPath(); cx.moveTo(-2, b + 4);
      cx.quadraticCurveTo(-18, b - 30 - fl, -34, b - 10 - fl);
      cx.quadraticCurveTo(-30, b - 2, -18, b + 1); cx.quadraticCurveTo(-10, b + 4, -2, b + 4);
      cx.closePath(); cx.fill();
      cx.strokeStyle = 'rgba(20,60,45,.6)'; cx.lineWidth = 1.2;
      for (i = 1; i <= 3; i++) {
        cx.beginPath(); cx.moveTo(-2, b + 4);
        cx.lineTo(-10 - i * 7, b - 24 - fl + i * 6); cx.stroke();
      }
    }
    /* body */
    cx.fillStyle = o.body;
    cx.beginPath(); cx.ellipse(0, b + G * 0.35, L, G, 0, 0, 6.2832); cx.fill();
    if (o.hump) {
      cx.beginPath(); cx.ellipse(L * 0.42, b - G * 0.18, L * 0.4, G * 0.72, -0.12, 0, 6.2832); cx.fill();
    }
    cx.fillStyle = lt;
    cx.beginPath(); cx.ellipse(-L * 0.1, b + G * 0.08, L * 0.72, G * 0.44, 0, 0, 6.2832); cx.fill();
    cx.fillStyle = o.belly;
    cx.beginPath(); cx.ellipse(0, b + G * 0.85, L * 0.74, G * 0.46, 0, 0, 6.2832); cx.fill();
    if (o.scales) {
      cx.fillStyle = 'rgba(255,255,255,.12)';
      for (i = -3; i <= 3; i++) {
        cx.beginPath(); cx.arc(i * L * 0.22, b + G * 0.3, G * 0.2, Math.PI, 0); cx.fill();
      }
    }
    /* tail */
    var tx = -L * 0.97, ty = b + G * 0.25, sw2 = Math.sin(walk * 0.7) * 3;
    if (o.tail === 'hair' || o.tail === 'rainbow') {
      for (i = 0; i < 6; i++) {
        cx.strokeStyle = o.tail === 'rainbow' ? RAIN[i % 5] : (i % 2 ? o.mane : g.shade(o.mane || dk, -0.2));
        cx.lineWidth = 2.6; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(tx, ty - 5 + i * 0.7);
        cx.quadraticCurveTo(tx - 8, ty + 5 + sw2, tx - 3 - i * 1.5, ty + 18 + sw2);
        cx.stroke();
      }
    } else if (o.tail === 'bush') {
      cx.save(); cx.translate(tx, ty - 3); cx.rotate(-0.45 + sw2 * 0.05);
      cx.fillStyle = dk;
      cx.beginPath(); cx.ellipse(-10, 0, 11, 5, 0, 0, 6.2832); cx.fill();
      cx.fillStyle = g.shade(o.body, 0.32);
      cx.beginPath(); cx.ellipse(-18, 0, 4.4, 3.6, 0, 0, 6.2832); cx.fill();
      cx.restore();
    } else if (o.tail === 'spade') {
      cx.strokeStyle = o.body; cx.lineWidth = 5.5; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(tx, ty); cx.quadraticCurveTo(tx - 15, ty + 5 + sw2, tx - 22, ty - 7 + sw2); cx.stroke();
      cx.fillStyle = '#f6b93b';
      cx.beginPath(); cx.moveTo(tx - 22, ty - 15 + sw2); cx.lineTo(tx - 28, ty - 4 + sw2);
      cx.lineTo(tx - 16, ty - 4 + sw2); cx.closePath(); cx.fill();
    } else {
      cx.fillStyle = dk;
      cx.beginPath(); cx.ellipse(tx - 2, ty, 4.4, 3.8, 0, 0, 6.2832); cx.fill();
    }
    if (o.spikes) {
      cx.fillStyle = '#f6b93b';
      for (i = -2; i <= 3; i++) {
        var sx = i * L * 0.25;
        cx.beginPath(); cx.moveTo(sx - 3.4, b - G * 0.6); cx.lineTo(sx, b - G * 0.6 - 6);
        cx.lineTo(sx + 3.4, b - G * 0.6); cx.closePath(); cx.fill();
      }
    }
    /* neck and head */
    var nx = L * 0.78, ny = b + 2, hxx = nx + 11 * o.neck, hyy = b - 13 * o.neck - 3;
    cx.strokeStyle = o.body; cx.lineWidth = G * 0.86; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(nx - 4, ny + 2); cx.lineTo(hxx - 1, hyy + 3); cx.stroke();
    if (o.ruff) {
      cx.fillStyle = g.shade(o.body, 0.26);
      cx.beginPath(); cx.ellipse(nx + 1, ny - 1, G * 0.66, G * 0.78, -0.3, 0, 6.2832); cx.fill();
    }
    if (o.mane) {
      for (i = 0; i < 7; i++) {
        cx.strokeStyle = o.mane === 'rainbow' ? RAIN[i % 5] : o.mane;
        cx.lineWidth = 3; cx.lineCap = 'round';
        var tt = i / 6;
        var mx = nx - 7 + (hxx - nx + 5) * tt, my = ny - G * 0.45 - (ny - hyy) * tt;
        cx.beginPath(); cx.moveTo(mx, my); cx.lineTo(mx - 6, my - 5.5); cx.stroke();
      }
    }
    cx.fillStyle = o.body;
    cx.beginPath(); cx.ellipse(hxx, hyy, 10, 7.4, -0.22, 0, 6.2832); cx.fill();
    cx.fillStyle = o.muzzle;
    cx.beginPath(); cx.ellipse(hxx + 8, hyy + 2.6, 5.4, 3.8, -0.12, 0, 6.2832); cx.fill();
    cx.fillStyle = g.shade(o.body, -0.55);
    cx.beginPath(); cx.ellipse(hxx + 11.6, hyy + 1.8, 1.1, 1.3, 0, 0, 6.2832); cx.fill();
    if (o.hoof === 'claw') {
      cx.fillStyle = '#f2efe1';
      cx.beginPath(); cx.moveTo(hxx + 6, hyy + 5.6); cx.lineTo(hxx + 7.6, hyy + 8.6);
      cx.lineTo(hxx + 8.8, hyy + 5.4); cx.closePath(); cx.fill();
    }
    cx.fillStyle = o.body;
    if (o.ear === 'sharp') {
      cx.beginPath(); cx.moveTo(hxx - 4, hyy - 5); cx.lineTo(hxx - 2, hyy - 15); cx.lineTo(hxx + 4, hyy - 6); cx.closePath(); cx.fill();
      cx.fillStyle = g.shade(o.body, 0.3);
      cx.beginPath(); cx.moveTo(hxx - 2.6, hyy - 6); cx.lineTo(hxx - 1.8, hyy - 12); cx.lineTo(hxx + 1.8, hyy - 6.6); cx.closePath(); cx.fill();
    } else if (o.ear === 'round') {
      cx.beginPath(); cx.ellipse(hxx - 5, hyy - 7, 3.8, 3.8, 0, 0, 6.2832); cx.fill();
      cx.fillStyle = g.shade(o.body, 0.3);
      cx.beginPath(); cx.ellipse(hxx - 5, hyy - 7, 2, 2, 0, 0, 6.2832); cx.fill();
    } else if (o.ear === 'horn') {
      cx.fillStyle = '#f6b93b';
      cx.beginPath(); cx.moveTo(hxx - 5, hyy - 4); cx.lineTo(hxx - 11, hyy - 12); cx.lineTo(hxx - 2, hyy - 7); cx.closePath(); cx.fill();
      cx.beginPath(); cx.moveTo(hxx + 1, hyy - 5); cx.lineTo(hxx - 3, hyy - 14); cx.lineTo(hxx + 4, hyy - 6); cx.closePath(); cx.fill();
    } else {
      cx.beginPath(); cx.moveTo(hxx - 3, hyy - 4); cx.lineTo(hxx - 2, hyy - 12); cx.lineTo(hxx + 3, hyy - 5); cx.closePath(); cx.fill();
      cx.fillStyle = g.shade(o.body, 0.3);
      cx.beginPath(); cx.moveTo(hxx - 1.8, hyy - 5.4); cx.lineTo(hxx - 1.4, hyy - 10); cx.lineTo(hxx + 1.2, hyy - 6); cx.closePath(); cx.fill();
    }
    if (o.horn) {
      cx.fillStyle = '#f6b93b';
      cx.beginPath(); cx.moveTo(hxx + 2, hyy - 6); cx.lineTo(hxx + 7, hyy - 23); cx.lineTo(hxx + 7.5, hyy - 5); cx.closePath(); cx.fill();
      cx.strokeStyle = '#d99a1f'; cx.lineWidth = 0.9;
      for (i = 1; i <= 3; i++) {
        cx.beginPath(); cx.moveTo(hxx + 2.6 + i * 0.7, hyy - 6 - i * 4); cx.lineTo(hxx + 7.3, hyy - 7 - i * 4); cx.stroke();
      }
    }
    cx.fillStyle = o.eye || '#23302c';
    cx.beginPath(); cx.ellipse(hxx + 3.8, hyy - 1.6, 1.7, 1.9, 0, 0, 6.2832); cx.fill();
    if (o.eye) {
      cx.fillStyle = '#23302c';
      cx.beginPath(); cx.ellipse(hxx + 4.1, hyy - 1.6, 0.6, 1.6, 0, 0, 6.2832); cx.fill();
    }
    cx.fillStyle = 'rgba(255,255,255,.75)';
    cx.beginPath(); cx.ellipse(hxx + 3.1, hyy - 2.6, 0.6, 0.6, 0, 0, 6.2832); cx.fill();
    /* bridle and reins */
    cx.strokeStyle = o.saddle || '#4c3d30'; cx.lineWidth = 1.3;
    cx.beginPath(); cx.arc(hxx + 5, hyy + 1.4, 5.2, -0.6, 2.1); cx.stroke();
    cx.beginPath(); cx.moveTo(hxx + 1, hyy + 4); cx.quadraticCurveTo(nx * 0.6, b - 6, 8, b - 2); cx.stroke();
    /* saddle and blanket */
    cx.fillStyle = g.shade(o.saddle || '#8e2f4a', -0.2);
    cx.beginPath(); cx.ellipse(1, b + G * 0.5, L * 0.4, G * 0.5, 0, Math.PI, 0); cx.fill();
    cx.fillStyle = o.saddle || '#8e2f4a';
    cx.beginPath(); cx.ellipse(2, b + 1, L * 0.33, G * 0.42, 0, Math.PI, 0); cx.fill();
    cx.fillStyle = '#f6b93b';
    cx.fillRect(2 - L * 0.33, b + 0.2, L * 0.66, 1.8);
    cx.beginPath(); cx.ellipse(2 - L * 0.3, b - 1.5, 1.8, 2.4, 0, 0, 6.2832); cx.fill();
    /* the two near legs */
    leg(-L * 0.46, 0, false); leg(L * 0.5, 0.9, false);
    if (o.sparkle) {
      for (i = 0; i < 5; i++) {
        var a = (g.time * 1.3 + i * 1.25) % 1;
        cx.fillStyle = 'rgba(255,240,170,' + (0.7 * (1 - a)).toFixed(2) + ')';
        g.star(-L * 0.8 - a * 16, b + 6 - a * 12 + Math.sin(i) * 5, 2.2 * (1 - a) + 0.6);
      }
    }
  }

  /* a carriage drawn by two white horses: the rarest find of all */
  function coach(g, walk) {
    var cx = g.cx, i;
    function wheel(x, y, r, spokes) {
      cx.strokeStyle = '#4c3d30'; cx.lineWidth = 2.4;
      cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.stroke();
      cx.strokeStyle = '#8a5a3b'; cx.lineWidth = 1.2;
      for (i = 0; i < spokes; i++) {
        var a = walk * 0.5 + i * Math.PI * 2 / spokes;
        cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); cx.stroke();
      }
      cx.fillStyle = '#f6b93b';
      cx.beginPath(); cx.arc(x, y, r * 0.2, 0, 6.2832); cx.fill();
    }
    function horse(dx, dy, far) {
      cx.save(); cx.translate(dx, dy);
      var body = far ? '#ddd8e4' : '#fbf8ff', belly = far ? '#e8e4ee' : '#ffffff';
      var b = -30, L = 19, G = 9, hip = b + G * 0.3;
      function leg(x, phase) {
        var sw = Math.sin(walk + phase), kx = x + sw * 2.6, ky = hip + 16 * 0.52, fx = x + sw * 5.4;
        cx.strokeStyle = far ? g.shade(body, -0.16) : body; cx.lineWidth = G * 0.44; cx.lineCap = 'round';
        cx.beginPath(); cx.moveTo(x, hip); cx.lineTo(kx, ky); cx.stroke();
        cx.lineWidth = G * 0.28;
        cx.beginPath(); cx.moveTo(kx, ky); cx.lineTo(fx, -2); cx.stroke();
        cx.fillStyle = '#4c3d30';
        cx.beginPath(); cx.ellipse(fx, -1, G * 0.2, G * 0.16, 0, 0, 6.2832); cx.fill();
      }
      cx.fillStyle = 'rgba(0,0,0,.18)';
      cx.beginPath(); cx.ellipse(0, 0.5, L, G * 0.26, 0, 0, 6.2832); cx.fill();
      leg(-L * 0.6, 0.9); leg(L * 0.62, 0);
      cx.fillStyle = body;
      cx.beginPath(); cx.ellipse(0, b + G * 0.35, L, G, 0, 0, 6.2832); cx.fill();
      cx.fillStyle = belly;
      cx.beginPath(); cx.ellipse(0, b + G * 0.85, L * 0.72, G * 0.44, 0, 0, 6.2832); cx.fill();
      for (i = 0; i < 5; i++) {
        cx.strokeStyle = i % 2 ? '#e4d08a' : '#f3e9c6'; cx.lineWidth = 2;
        cx.beginPath(); cx.moveTo(-L * 0.96, b + 2 + i * 0.5);
        cx.quadraticCurveTo(-L - 6, b + 10, -L - 2 - i, b + 16); cx.stroke();
      }
      var nx = L * 0.78, hxx = nx + 10, hyy = b - 15;
      cx.strokeStyle = body; cx.lineWidth = G * 0.8; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(nx - 3, b + 3); cx.lineTo(hxx - 1, hyy + 3); cx.stroke();
      for (i = 0; i < 6; i++) {
        cx.strokeStyle = '#f3e9c6'; cx.lineWidth = 2.4;
        var tt = i / 5, mx = nx - 6 + (hxx - nx + 4) * tt, my = b - 2 - (b - 2 - hyy) * tt;
        cx.beginPath(); cx.moveTo(mx, my); cx.lineTo(mx - 5, my - 4.6); cx.stroke();
      }
      cx.fillStyle = body;
      cx.beginPath(); cx.ellipse(hxx, hyy, 8, 6, -0.22, 0, 6.2832); cx.fill();
      cx.beginPath(); cx.moveTo(hxx - 3, hyy - 4); cx.lineTo(hxx - 2, hyy - 10); cx.lineTo(hxx + 2, hyy - 5); cx.closePath(); cx.fill();
      cx.fillStyle = '#e8e0ef';
      cx.beginPath(); cx.ellipse(hxx + 6.4, hyy + 2.2, 4.4, 3.2, -0.12, 0, 6.2832); cx.fill();
      cx.fillStyle = '#23302c';
      cx.beginPath(); cx.ellipse(hxx + 3, hyy - 1.4, 1.4, 1.6, 0, 0, 6.2832); cx.fill();
      cx.fillStyle = 'rgba(80,70,70,.8)';
      cx.beginPath(); cx.ellipse(hxx + 9.4, hyy + 1.6, 0.9, 1.1, 0, 0, 6.2832); cx.fill();
      cx.strokeStyle = '#8e2f4a'; cx.lineWidth = 1.2;
      cx.beginPath(); cx.arc(hxx + 4, hyy + 1.4, 4.6, -0.6, 2.1); cx.stroke();
      cx.fillStyle = '#d9483b';
      cx.beginPath(); cx.moveTo(hxx - 1, hyy - 8); cx.lineTo(hxx - 4, hyy - 14); cx.lineTo(hxx + 2, hyy - 13); cx.closePath(); cx.fill();
      cx.restore();
    }
    /* the far horse, then the carriage, then the near horse */
    horse(30, -5, true);
    /* shafts and reins */
    cx.strokeStyle = '#6b4423'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(6, -20); cx.lineTo(34, -26); cx.stroke();
    /* body of the carriage */
    cx.fillStyle = 'rgba(0,0,0,.2)';
    cx.beginPath(); cx.ellipse(-20, 0.5, 30, 3, 0, 0, 6.2832); cx.fill();
    wheel(-34, -10, 10, 8); wheel(-4, -8, 7.5, 7);
    cx.fillStyle = '#6b2f49';
    cx.beginPath();
    cx.moveTo(-46, -18); cx.quadraticCurveTo(-48, -40, -32, -44);
    cx.lineTo(-14, -44); cx.quadraticCurveTo(-4, -42, -2, -26);
    cx.lineTo(-2, -16); cx.lineTo(-46, -16); cx.closePath(); cx.fill();
    cx.fillStyle = '#8e3d5f';
    cx.beginPath(); cx.ellipse(-28, -33, 9.5, 8.5, 0, 0, 6.2832); cx.fill();
    cx.fillStyle = '#bfe3f0';
    cx.beginPath(); cx.ellipse(-28, -33, 7, 6.2, 0, 0, 6.2832); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.5)';
    cx.beginPath(); cx.ellipse(-30.5, -35.5, 2.6, 2.2, 0, 0, 6.2832); cx.fill();
    cx.strokeStyle = '#f6b93b'; cx.lineWidth = 1.6;
    cx.beginPath(); cx.ellipse(-28, -33, 9.5, 8.5, 0, 0, 6.2832); cx.stroke();
    cx.fillStyle = '#f6b93b';
    cx.fillRect(-46, -18, 44, 2.4);
    cx.beginPath(); cx.moveTo(-32, -44); cx.lineTo(-28, -52); cx.lineTo(-24, -44); cx.closePath(); cx.fill();
    g.star(-28, -53, 3);
    /* the coach box the rider sits on */
    cx.fillStyle = '#4e2236';
    cx.beginPath(); cx.moveTo(-10, -40); cx.lineTo(8, -36); cx.lineTo(8, -20); cx.lineTo(-10, -20); cx.closePath(); cx.fill();
    cx.fillStyle = '#f6b93b'; cx.fillRect(-10, -37, 18, 1.8);
    /* a lantern on the corner */
    cx.fillStyle = '#4c3d30'; cx.fillRect(7, -44, 2, 6);
    cx.fillStyle = 'rgba(255,230,128,.3)';
    cx.beginPath(); cx.ellipse(8, -46, 5.5, 6, 0, 0, 6.2832); cx.fill();
    cx.fillStyle = '#ffe680';
    cx.beginPath(); cx.ellipse(8, -46, 2.6, 3, 0, 0, 6.2832); cx.fill();
    horse(38, 1, false);
  }

  function nameIndex(list, name) {
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return i;
    return 0;
  }
  function firstAllowed(list, gender) {
    for (var i = 0; i < list.length; i++) if (!list[i].who || list[i].who === 'any' || list[i].who === gender) return i;
    return 0;
  }
  function okFor(list, i, gender) {
    var v = list[i];
    return !!v && (!v.who || v.who === 'any' || v.who === gender);
  }
  function fresh(gender) {
    var gg = gender === 'boy' ? 'boy' : 'girl';
    return { gender: gg, face: FACES.length - 1, skin: 0,
      hair: gg === 'boy' ? nameIndex(HAIR, 'короткие') : nameIndex(HAIR, 'длинные'), hairColor: 1,
      eyes: EYES.length - 1, nose: 0, mouth: MOUTH.length - 1,
      cloth: gg === 'boy' ? nameIndex(CLOTH, 'свитер') : nameIndex(CLOTH, 'платье'), clothColor: gg === 'boy' ? 3 : 5,
      worn: { back: 'backpack' }, mount: '', wardrobe: [] };
  }
  function fix(h) {
    var o = fresh(h && h.gender === 'boy' ? 'boy' : 'girl'), k;
    if (!h || typeof h !== 'object') return o;
    function n(v, max, d) { v = v | 0; return v >= 0 && v < max ? v : d; }
    o.face = FACES.length - 1; /* one head shape for everybody (22.11.2026) */
    o.skin = n(h.skin, SKIN.length, o.skin);
    o.hairColor = n(h.hairColor, HAIRC.length, o.hairColor);
    o.eyes = n(h.eyes, EYES.length, o.eyes);
    o.nose = n(h.nose, 3, o.nose);
    o.mouth = n(h.mouth, MOUTH.length, o.mouth);
    o.clothColor = n(h.clothColor, CLOTHC.length, o.clothColor);
    var hi = n(h.hair, HAIR.length, -1);
    o.hair = (hi >= 0 && okFor(HAIR, hi, o.gender)) ? hi : firstAllowed(HAIR, o.gender);
    var ci = n(h.cloth, CLOTH.length, -1);
    h = h || {};
    o.cloth = (ci >= 0 && clothOk(CLOTH[ci], o.gender, h.wardrobe)) ? ci : clothIndex(o.gender === 'boy' ? 'sweater' : 'dress');
    if (o.cloth < 0) o.cloth = 0;
    o.worn = {};
    if (h.worn && typeof h.worn === 'object') for (k in h.worn) if (byId(h.worn[k])) o.worn[k] = h.worn[k];
    o.mount = byMount(h.mount) ? h.mount : '';
    if (h.rigEq && typeof h.rigEq === 'object') o.rigEq = h.rigEq;
    o.wardrobe = Array.isArray(h.wardrobe) ? h.wardrobe.filter(function (q) { return clothIndex(q) >= 0; }) : [];
    return o;
  }

  function byId(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return null;
  }
  function forGender(g) { return ITEMS.filter(function (it) { return it.who === 'any' || it.who === g; }); }


  /* ---------- the painted traveller (preview): parts cut from watercolour sheets, hung on the same skeleton ---------- */
  var Paint = (function () {
    var state = 'idle', D = null, M = null, imgs = {}, tints = {}, tn = [], on = false;
    on = true; try { on = ZLS.getItem('zl-paint2') !== '0'; } catch (e) {}
    var rigOn = true;
    var rigBig = false; try { rigBig = ZLS.getItem('zl-rigbig') === '1'; } catch (e) {}
    /* what the test skeleton wears (test mode only, kept apart from the hero's own wardrobe) */
    var eqRef = null;
    var rigEq = { top: 'top_01', bottom: 'bottom_02', shoes: 'shoe_01', hat: '', outerwear: '', prop: 'lantern', backpack: true };
    try { var re = JSON.parse(ZLS.getItem('zl-rigeq') || 'null'); if (re && typeof re === 'object') for (var rk in re) rigEq[rk] = re[rk]; } catch (e) {}
    function warm() {
      if (state !== 'idle' || !Pack.has('art-hero')) return;
      state = 'loading';
      Pack.load('art-hero')
        .then(function (j) { D = j.data; M = j.meta; state = 'ok'; })
        .catch(function () { state = 'fail'; });
    }
    function pic(name) {
      var im = imgs[name];
      if (!im) { if (!D || !D[name]) return null; im = imgs[name] = new Image(); im.onload = function () { document.dispatchEvent(new Event('hero-pic')); }; im.src = D[name][0]; }
      return im.complete && im.naturalWidth ? im : null;
    }
    function rgb(c) {
      if (c.charAt(0) === '#') return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
      var m = c.match(/\d+/g); return [+m[0], +m[1], +m[2]];
    }
    /* skin tint: every pixel is multiplied by target/base, so the painted shading survives */
    function tintSkin(name, col, base) {
      var t = rgb(col), key = name + '|s|' + t.join(','), c = tints[key];
      if (c) return c;
      var im = pic(name); if (!im) return null;
      var b = (M[name] && M[name].base) || base || t, k = [t[0] / b[0], t[1] / b[1], t[2] / b[2]];
      c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      var g = c.getContext('2d'); g.drawImage(im, 0, 0);
      var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        p[i] = Math.min(255, p[i] * k[0]); p[i + 1] = Math.min(255, p[i + 1] * k[1]); p[i + 2] = Math.min(255, p[i + 2] * k[2]);
      }
      g.putImageData(d, 0, 0); return keep(key, c);
    }
    /* grey sheets (wigs, torso, brows): the colour follows the luminance, sepia lines stay as they are */
    var lm = {};
    function tintGrey(name, col, dim) {
      var t = rgb(col), key = name + '|g|' + t.join(',') + '|' + (dim || 0), c = tints[key];
      if (c) return c;
      var im = pic(name); if (!im) return null;
      c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      var g = c.getContext('2d'); g.drawImage(im, 0, 0);
      var d = g.getImageData(0, 0, c.width, c.height), p = d.data, i;
      if (!lm[name]) {
        var sum = 0, n = 0;
        for (i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { sum += (p[i] + p[i + 1] + p[i + 2]) / 3; n++; }
        lm[name] = Math.max(40, n ? sum / n : 140);
      }
      var L0 = lm[name];
      for (i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        var l = (p[i] + p[i + 1] + p[i + 2]) / 3 / L0, sat = Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]);
        var w = Math.max(0, Math.min(1, 1 - sat / 40)), ch;
        for (var j = 0; j < 3; j++) {
          ch = l <= 1 ? t[j] * l : t[j] + (255 - t[j]) * (l - 1) * 0.7;
          p[i + j] = p[i + j] * (1 - w) + Math.max(0, Math.min(255, ch)) * w;
        }
      }
      g.putImageData(d, 0, 0); return keep(key, c);
    }
    /* a piece of an outfit: the fixed colours underneath, the recolourable cloth tinted on top, optionally darkened */
    function clothPart(base, col, dim) {
      var m = M && M[base]; if (!m) return null;
      var t = rgb(col), key = base + '|c|' + t.join(',') + '|' + (dim || 0), c = tints[key];
      if (c) return c;
      var f = m.f ? pic(base + '_f') : null, g = m.t ? tintGrey(base + '_t', col) : null;
      if ((m.f && !f) || (m.t && !g)) return null;
      c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
      var x = c.getContext('2d');
      if (f) x.drawImage(f, 0, 0);
      if (g) x.drawImage(g, 0, 0);
      if (dim) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(20,10,0,' + dim + ')'; x.fillRect(0, 0, c.width, c.height); }
      return keep(key, c);
    }
    function keep(key, c) { tints[key] = c; tn.push(key); if (tn.length > 420) delete tints[tn.shift()]; return c; }
    /* a rig sprite: skin, hair and cloth layers are recoloured separately, the fixed lines and colours stay on top */
    function compose(key, skin, hair, cloth) {
      var m = M && M[key]; if (!m) return null;
      var L = m.L || '', ck = key + '|k|' + skin + '|' + hair + '|' + cloth, c = tints[ck];
      if (c) return c;
      var parts = [], i, im;
      for (i = 0; i < L.length; i++) {
        var l = L.charAt(i), n = key + '_' + l;
        im = l === 's' ? tintSkin(n, skin, M.rg_rig.skin) : l === 'h' ? tintGrey(n, hair) : l === 't' ? tintGrey(n, cloth) : pic(n);
        if (!im) return null; parts.push(im);
      }
      c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
      var x = c.getContext('2d'); for (i = 0; i < parts.length; i++) x.drawImage(parts[i], 0, 0);
      return keep(ck, c);
    }
    function ready() { if (state === 'ok') return true; warm(); return false; }
    setTimeout(warm, 0);
    return {
      get on() { return on; },
      set: function (v) { on = !!v; try { ZLS.setItem('zl-paint2', on ? '1' : '0'); } catch (e) {} if (on) warm(); },
      get rigOn() { return rigOn; },
      get rigBig() { return rigBig; },
      rigEq: function () { return eqRef || rigEq; },
      useEq: function (o) { eqRef = o || null; },
      setRigEq: function (k, v) { if (eqRef) { eqRef[k] = v; return; } rigEq[k] = v; try { ZLS.setItem('zl-rigeq', JSON.stringify(rigEq)); } catch (e) {} },
      setRigBig: function (v) { rigBig = !!v; try { ZLS.setItem('zl-rigbig', rigBig ? '1' : '0'); } catch (e) {} },
      setRig: function (v) { rigOn = !!v; try { ZLS.setItem('zl-rig', rigOn ? '1' : '0'); } catch (e) {} warm(); },
      ready: ready, pic: pic, tintSkin: tintSkin, tintGrey: tintGrey, clothPart: clothPart, compose: compose, meta: function (n) { return M && M[n]; }
    };
  })();
  /* the painted sheets are not all drawn at one scale: each part is set to the length of its bone */
  /* the jointed rig: its parts, its scale (figure units per rig pixel) and its four walking key poses */
  var RIG_S = 0.115;
  /* the rig's hats drawn as the fitted watercolor hats on the boy heads */
  var RIG_HATG = { hat_01: 'knit', hat_02: 'beret', hat_03: 'straw', hat_04: 'safari', hat_05: 'knit', hat_06: 'beret', hat_07: 'safari', hat_08: 'knit' };
  var RIG_HAT8 = { hat_01: 'baseball', hat_02: 'baseball_backwards', hat_03: 'straw_feather', hat_04: 'safari', hat_05: 'winter_beanie', hat_06: 'straw_blue', hat_07: 'explorer_goggles', hat_08: 'trapper_fur' };
  var RIG_BODY = ['torso', 'pelvis', 'near_upper_arm', 'near_forearm', 'far_upper_arm', 'far_forearm',
    'near_upper_leg', 'near_lower_leg', 'near_foot', 'far_upper_leg', 'far_lower_leg', 'far_foot'];
  var RIG_WALK = [
    { near_thigh: -14, near_shin: 8, far_thigh: 14, far_shin: -6, near_arm: 15, far_arm: -12 },
    { near_thigh: -4, near_shin: 18, far_thigh: 3, far_shin: -1, near_arm: 6, far_arm: -4 },
    { near_thigh: 13, near_shin: -8, far_thigh: -15, far_shin: 8, near_arm: -13, far_arm: 15 },
    { near_thigh: 2, near_shin: -1, far_thigh: -5, far_shin: 17, near_arm: -2, far_arm: 6 }];
  var PK = { head: 0.064, torsoH: 21, upArm: 8.6, loArm: 8.2, upLeg: 8.2, loLeg: 7.9, hand: 5.0, shoeW: 10.2 };
  /* painted outfits (trial batch): which game outfit has pictures, where its torso sits (x0, y0, x1, y1 in figure units),
     and which fractions of a sleeve or trouser cell are its two joints */
  var CLOTHART = { tee: 1, overall: 2, hoodie: 5, robe: 10, dress: 13, armor: 18 };
  var TFIT = { 1: [-8.2, -39.8, 9.4, -18.0], 2: [-8.2, -39.8, 9.4, -18.0], 5: [-8.2, -39.8, 9.4, -18.0],
    18: [-8.2, -39.8, 9.4, -18.0], 13: [-9.2, -39.8, 10.4, -12.5], 10: [-10.3, -39.8, 11.5, -3.0] };
  /* where the near sleeve opening sits on each torso picture, as fractions of the picture */
  var HOLE = { 0: [0.16, 0.47], 1: [0.17, 0.44], 2: [0.15, 0.51], 5: [0.17, 0.46], 18: [0.15, 0.47], 13: [0.15, 0.40], 10: [0.15, 0.36] };
  var JF = { us: [0.2, 0.87], ls: [0.14, 0.94], ul: [0.27, 0.88], ll: [0.13, 0.84] };
  var HAIR_NEUTRAL = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  function wigFor(i) { return i < 9 ? i : [0, 5, 2, 1, 7, 6][i % 6]; }

  function draw(cx, h, o) {
    h = fix(h); o = o || {};
    var mood = o.mood || '', time = o.time || 0, walk = o.walk || 0, moving = !!o.moving, running = moving && !!o.run;
    var six7 = mood === '67', up = mood === 'happy' || mood === 'cheer' || six7, sad = mood === 'sad';
    var hop = o.hop || 0, worn = h.worn || {}, mount = byMount(h.mount);
    var PAINT = !!(Paint.on && !mount && Paint.ready());
    var skin = SKIN[h.skin], hair = HAIRC[h.hairColor], cloth = CLOTHC[h.clothColor];
    var dark = shade(cloth, -0.25), light = shade(cloth, 0.3), hairLo = shade(hair, -0.3);
    var hx = sad ? 1.5 : 0, hy = sad ? 2 : 0, face = FACES[h.face];
    /* what the face shows: joy, sorrow, wonder near the chest, fright deep in the dark */
    var expr = up ? 'happy' : (sad ? 'sad' : (o.wonder ? 'wonder' : (o.scared ? 'scared' : '')));
    /* the body leans into the step, droops when sad, straightens with joy; the head nods on its own */
    var lean = mount ? 0 : (up ? -0.05 : (sad ? 0.13 : (moving ? 0.07 : 0) + (expr === 'scared' ? 0.03 : 0)));
    var nod = up ? Math.sin(time * 9) * 0.07 : (sad ? 0.1 : (expr === 'scared' ? -0.05 + Math.sin(time * 31) * 0.012
      : (expr === 'wonder' ? -0.08 : (moving ? Math.sin(walk * 2) * 0.025 : Math.sin(time * 0.9) * 0.035))));
    var flame = o.flicker ? (0.45 + 0.55 * Math.abs(Math.sin(time * 7.5) * Math.sin(time * 2.3))) : 1;

    function ell(x, y, rx, ry) { cx.beginPath(); cx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 6.2832); cx.fill(); }
    function line(x1, y1, x2, y2) { cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); }
    function rrect(x, y, w, hh, rad) {
      cx.beginPath();
      cx.moveTo(x + rad, y); cx.lineTo(x + w - rad, y); cx.quadraticCurveTo(x + w, y, x + w, y + rad);
      cx.lineTo(x + w, y + hh - rad); cx.quadraticCurveTo(x + w, y + hh, x + w - rad, y + hh);
      cx.lineTo(x + rad, y + hh); cx.quadraticCurveTo(x, y + hh, x, y + hh - rad);
      cx.lineTo(x, y + rad); cx.quadraticCurveTo(x, y, x + rad, y);
      cx.closePath(); cx.fill();
    }
    /* the toolkit every part's drawing uses */
    var G = {
      cx: cx, hx: hx, hy: hy, skin: skin, hair: hair, hairLo: hairLo, cloth: cloth,
      dark: dark, light: light, time: time, shade: shade, flame: flame,
      lit: function (a) { return 'rgba(255,230,128,' + (a * flame).toFixed(3) + ')'; },
      fr: face.rx, fb: face.ry,
      e1: hx + 1.5, e2: hx + 6.5, ey: -46.5 + hy, mx: hx + 4, my: -42.8 + hy, bx: 0, by: 0,
      y: function (v) { return v + hy; },
      fill: function (c) { cx.fillStyle = c; },
      stroke: function (c, w) { cx.strokeStyle = c; cx.lineWidth = w; cx.lineCap = 'round'; },
      ell: ell, line: line, rrect: rrect,
      line2: function (x1, y1, x2, y2, c, w) { cx.strokeStyle = c; cx.lineWidth = w; line(x1, y1, x2, y2); },
      rect: function (x, y, w, hh) { cx.fillRect(x, y, w, hh); },
      arc: function (x, y, r, a, b) { cx.beginPath(); cx.arc(x, y, r, a, b); cx.stroke(); },
      tri: function (a, b, c, d, e, f, ox, oy) {
        ox = ox || 0; oy = oy || 0;
        cx.beginPath(); cx.moveTo(ox + a, oy + b + (ox ? 0 : hy)); cx.lineTo(ox + c, oy + d + (ox ? 0 : hy));
        cx.lineTo(ox + e, oy + f + (ox ? 0 : hy)); cx.closePath(); cx.fill();
      },
      poly: function (pts, ox, oy, raw) {
        ox = ox || 0; oy = oy || 0;
        cx.beginPath();
        pts.forEach(function (p, i) {
          var X = ox + p[0] + (raw ? 0 : hx), Y = oy + p[1] + (raw ? 0 : hy);
          if (i) cx.lineTo(X, Y); else cx.moveTo(X, Y);
        });
        cx.closePath(); cx.fill();
      },
      cap: function (c, r) { cx.fillStyle = c; cx.beginPath(); cx.arc(hx, -50 + hy, r, Math.PI, 0); cx.closePath(); cx.fill(); },
      star: function (x, y, r) {
        cx.beginPath();
        for (var i = 0; i < 10; i++) {
          var a = Math.PI * i / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
          if (i) cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else cx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        cx.closePath(); cx.fill();
      }
    };
    function item(slot) { var w = worn[slot]; return w ? byId(w) : null; }
    /* "six seven" (3.29): after 6 + 7 or 60 + 7 the hero weighs the two digits on his palms, up and down in turn.
       The arms of the outfits are cut for walking: bent this far, their elbows come apart. So the forearms here are the clean bare
       ones, painted with no sleeve over them; an outfit with long sleeves colours them down to the wrist */
    var BARE67 = { boy: 'o01_', girl: 'o20_' };
    var SLEEVE67 = { o03: '#f3efe6', o04: '#2f4a80', o05: '#cf3b35', o06: '#f2c419', o07: '#3f6fb0', o09: '#eceef0', o11: '#a9d3ec', o12: '#f3f0ea',
      o17: '#ef9db4', o18: '#f2c419', o19: '#ee86a0', o21: '#eceaec', o23: '#cdb4e0' };
    /* n — the near hand, f — the far one, t — the hand goes on over the picture of the thigh, c — it lies on a long coat */
    var HANDS67 = { o01: 'n', o03: 'nft', o04: 'nfc', o05: 'n', o06: 'nfc', o09: 'n', o10: 'n', o14: 'n', o16: 'nfc', o17: 'n', o18: 'nfc', o21: 'n' };
    function sway67() { return o.calm ? 0 : Math.sin(time * 7.5); }
    /* in Hebrew the whole path is mirrored: the digits are turned back, and the 6 still stands on the left */
    function digit67(near, x, y) {
      var back = !!o.mirror, d = near === !back ? '6' : '7';
      cx.save(); cx.translate(x, y); if (back) cx.scale(-1, 1); x = y = 0;
      cx.font = '700 160px Rubik, Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.direction = 'ltr';
      cx.lineJoin = 'round'; cx.lineWidth = 28; cx.strokeStyle = '#5a2d0c'; cx.strokeText(d, x, y);
      cx.fillStyle = d === '6' ? '#ffd23f' : '#7fe0ff'; cx.fillText(d, x, y); cx.restore();
    }
    /* on some bodies the lowered hands are painted too: for the dance they are wiped off, and on a long coat they take
       the colours of the cloth next to them, or the hero would have four hands */
    function handless67(key, p, JJ, hands, coat) {
      var C = Paint.body67 || (Paint.body67 = {});
      if (C[key]) return C[key];
      try {
        var c = document.createElement('canvas'), w = p.im.naturalWidth || p.im.width, ht = p.im.naturalHeight || p.im.height, q = c.getContext('2d');
        if (!w || !ht) return p;
        c.width = w; c.height = ht; q.drawImage(p.im, 0, 0);
        var D = q.getImageData(0, 0, w, ht), d = D.data, kx = w / p.m.w, ky = ht / p.m.h;
        ['n', 'f'].forEach(function (side) {
          if (hands.indexOf(side) < 0) return;
          var hd = JJ['hd_' + side], x0 = Math.max(0, Math.round((hd[0] - 42 - p.m.ox) * kx)), x1 = Math.min(w - 1, Math.round((hd[0] + 42 - p.m.ox) * kx));
          var y0 = Math.max(0, Math.round((hd[1] - 62 - p.m.oy) * ky)), y1 = Math.min(ht - 1, Math.round((hd[1] + 32 - p.m.oy) * ky)), dir = side === 'n' ? -1 : 1, x, y, i;
          function skinAt(i) { var R0 = d[i], G0 = d[i + 1], B0 = d[i + 2], t = R0 - B0; if (t < (coat ? 28 : 50) || R0 < G0 || G0 < B0) return false; var hue = 60 * (G0 - B0) / t; return hue > 9 && hue < (coat ? 38 : 42); }
          var gone = [], reach = Math.round(30 * kx), a0 = x0, a1 = x1;
          if (side === 'n') a1 = Math.min(w - 1, x1 + reach); else a0 = Math.max(0, x0 - reach);
          for (y = y0; y <= y1; y++) {
            var last = -1, row = [], deep = Math.round(7 * kx);
            /* from the body outwards */
            for (x = side === 'n' ? a1 : a0; side === 'n' ? x >= x0 : x <= x1; x += dir) {
              i = (y * w + x) * 4;
              if (d[i + 3] < 40) continue;
              if (!skinAt(i)) { row.push(i); last = row[Math.max(0, row.length - deep)]; continue; }
              if (coat) { if (last >= 0) { d[i] = d[last]; d[i + 1] = d[last + 1]; d[i + 2] = d[last + 2]; } } else if (x >= x0 && x <= x1) gone.push(x, y);
            }
          }
          /* with the dark outline round the hand */
          var rim = Math.round(5 * kx), u, v2;
          for (i = 0; i < gone.length; i += 2) for (v2 = Math.max(0, gone[i + 1] - rim); v2 <= Math.min(ht - 1, gone[i + 1] + rim); v2++)
            for (u = Math.max(0, gone[i] - rim); u <= Math.min(w - 1, gone[i] + rim); u++) d[(v2 * w + u) * 4 + 3] = 0;
        });
        q.putImageData(D, 0, 0);
        return (C[key] = { im: c, m: p.m });
      } catch (e) { return p; }
    }
    /* a forearm for the dance: the bare one, or the same one in a sleeve; null while the picture is still decoding */
    function fore67(g, side, JJ, outfit) {
      var key = 'r2_' + g + '_' + BARE67[g] + side + '_forearm', m = Paint.meta(key), im = m && Paint.pic(key + '_f'), col = SLEEVE67[outfit];
      if (!im) return null;
      if (!col) return { im: im, m: m };
      var C = Paint.sleeve67 || (Paint.sleeve67 = {}), id = key + col;
      if (C[id]) return C[id];
      var pad = 12, c = document.createElement('canvas'); c.width = m.w + 2 * pad; c.height = m.h + 2 * pad;
      var q = c.getContext('2d'), el = JJ['el_' + side], wr = JJ['wr_' + side], dx = pad - m.ox, dy = pad - m.oy;
      q.drawImage(im, pad, pad, m.w, m.h);
      q.translate(dx, dy);
      q.lineCap = 'round'; q.lineJoin = 'round';
      var ux = wr[0] - el[0], uy = wr[1] - el[1], n = Math.sqrt(ux * ux + uy * uy); ux /= n; uy /= n;
      function band(from, to, w1, w2, fill) {
        q.beginPath(); q.moveTo(el[0] + ux * from - uy * w1, el[1] + uy * from + ux * w1); q.lineTo(el[0] + ux * to - uy * w2, el[1] + uy * to + ux * w2);
        q.lineTo(el[0] + ux * to + uy * w2, el[1] + uy * to - ux * w2); q.lineTo(el[0] + ux * from + uy * w1, el[1] + uy * from - ux * w1); q.closePath(); q.fillStyle = fill; q.fill();
        q.strokeStyle = shade(col, -0.45); q.lineWidth = 2; q.stroke();
      }
      var gr = q.createLinearGradient(el[0] - 24, 0, el[0] + 24, 0);
      gr.addColorStop(0, shade(col, -0.07)); gr.addColorStop(0.45, shade(col, 0.15)); gr.addColorStop(1, shade(col, -0.03));
      band(-20, n - 4, 20, 16, gr); band(n - 9, n + 1, 18, 18, shade(col, -0.05));
      return (C[id] = { im: c, m: { ox: m.ox - pad, oy: m.oy - pad, w: c.width, h: c.height } });
    }
    /* ---- rig 2.0: the true three-quarter watercolour hero, cut at the joints (one painted pose; clothes are part of it) ---- */
    /* riding: the animal is one of its 5 painted frames, the saddle sits at that frame's seat, the rider's body was painted
       seated (one picture per outfit), the head with its mood and hat is the walking hero's own */
    function rideRig2(g, hair, headKey, eyeK, mouthK, EQ) {
      var id = mount.id, MM = Paint.meta('r2_mount_' + id), n = MM.frames, q;
      for (q = 0; q < n; q++) Paint.pic('r2_mount_' + id + '_f' + q + '_f');
      var ph = moving ? ((((walk / (2 * Math.PI)) % 1) + 1) % 1) * n : 0, fi = Math.floor(ph) % n, fu = ph - Math.floor(ph);
      var tag = EQ.outfit && Paint.meta('r2_' + g + '_ride_' + EQ.outfit) ? EQ.outfit : 'base';
      var K = { anim: 'r2_mount_' + id + '_f' + fi, ride: 'r2_' + g + '_ride_' + tag, head: 'r2_' + g + '_' + headKey };
      /* an animal has a saddle; the coach has a driver's bench in its picture, and a front layer (the near side of the box,
         the dashboard and the near front wheel) that covers the driver's legs */
      if (MM.saddle) K.sad = 'r2_mount_' + id + '_saddle';
      if (MM.front) K.front = 'r2_mount_' + id + '_front' + fi;
      if (eyeK) { K.eye = 'r2_' + g + '_' + eyeK; K.mouth = 'r2_' + g + '_' + mouthK; }
      var L = {};
      for (var kk in K) {
        var m = Paint.meta(K[kk]), im = m && Paint.pic(K[kk] + '_f');
        if ((!m || !im) && kk === 'head') { K.head = 'r2_' + g + '_clean_' + hair; m = Paint.meta(K.head); im = m && Paint.pic(K.head + '_f'); }
        if (!m || !im) return 'wait';
        L[kk] = { m: m, im: im };
      }
      /* the seat glides along the back between this frame and the next, so the rider rides the back line, never jumps */
      var sa = MM.seat[fi], sb = MM.seat[(fi + 1) % n], st = [sa[0] + (sb[0] - sa[0]) * fu, sa[1] + (sb[1] - sa[1]) * fu, (sa[2] || 0) + ((sb[2] || 0) - (sa[2] || 0)) * fu];
      var S2 = 0.088, GROUND = 625, k = MM.k, s0 = MM.seat[0], PV = Paint.meta('r2_ride_pelvis')[g], JJ = Paint.meta('r2_' + g + '_joints');
      var headA = sad ? 0.045 : (up || mood === 'cheer' ? -0.03 : (expr === 'scared' ? 0.025 : 0));
      cx.save(); cx.translate(0.6, 0.2); cx.scale(S2, S2); cx.translate(-256, -GROUND); cx.imageSmoothingQuality = 'high';
      cx.fillStyle = 'rgba(0,0,0,.22)'; cx.beginPath();
      cx.ellipse(PV[0] + (L.anim.m.ox + L.anim.m.w / 2 - s0[0]) / k, GROUND - 6, L.anim.m.w * 0.42 / k, 34, 0, 0, Math.PI * 2); cx.fill();
      function mountSpace() { cx.save(); cx.translate(PV[0], GROUND); cx.scale(1 / k, 1 / k); cx.translate(-s0[0], -MM.ground); }
      mountSpace();
      cx.drawImage(L.anim.im, L.anim.m.ox, L.anim.m.oy);
      if (L.sad) { cx.save(); cx.translate(st[0], st[1]); cx.rotate(st[2]); cx.drawImage(L.sad.im, MM.saddle[0] + L.sad.m.ox, MM.saddle[1] + L.sad.m.oy); cx.restore(); }
      cx.restore();
      cx.save();
      var dx = (st[0] - s0[0]) / k, dy = GROUND + (st[1] - MM.ground + MM.sit) / k - PV[1] + (moving ? 0 : Math.sin(time * 2) * 1.2);
      cx.translate(dx, dy);
      cx.translate(PV[0], PV[1]); cx.rotate(st[2]); cx.translate(-PV[0], -PV[1]);
      cx.drawImage(L.ride.im, L.ride.m.ox, L.ride.m.oy);
      var thr = [JJ.neck[0] + 22, JJ.neck[1] + 4];
      ['head', 'eye', 'mouth'].forEach(function (z) {
        if (!L[z]) return; cx.save(); cx.translate(thr[0], thr[1]); if (headA) cx.rotate(headA); cx.translate(-thr[0], -thr[1]);
        cx.drawImage(L[z].im, L[z].m.ox, L[z].m.oy); cx.restore();
      });
      /* in the saddle the hands hold the reins: only the digits swing */
      if (six7) { var w7 = sway67() * 34; digit67(true, PV[0] - 170, JJ.neck[1] - 40 + w7); digit67(false, PV[0] + 190, JJ.neck[1] - 40 - w7); }
      cx.restore();
      if (L.front) { mountSpace(); cx.drawImage(L.front.im, L.front.m.ox, L.front.m.oy); cx.restore(); }
      cx.restore();
      return true;
    }
    function drawRig2() {
      function solid(key, im) {
        var C = Paint.solid || (Paint.solid = {});
        if (C[key] !== undefined) return C[key];
        C[key] = null;
        try {
          var w = im.naturalWidth || im.width, ht = im.naturalHeight || im.height, cv = document.createElement('canvas');
          if (!w || !ht) { delete C[key]; return null; }
          cv.width = w; cv.height = ht; var c2 = cv.getContext('2d'); c2.drawImage(im, 0, 0);
          var D = c2.getImageData(0, 0, w, ht), d = D.data, N = w * ht, A = new Uint8Array(N), i, x, y, k;
          for (i = 0; i < N; i++) A[i] = d[i * 4 + 3] > 200 ? 1 : 0;
          /* transparent pixels reachable from the border are outside; the rest are holes */
          var out = new Uint8Array(N), st = [];
          for (x = 0; x < w; x++) { st.push(x, (ht - 1) * w + x); }
          for (y = 0; y < ht; y++) { st.push(y * w, y * w + w - 1); }
          while (st.length) { i = st.pop(); if (out[i] || A[i]) continue; out[i] = 1; x = i % w; if (x > 0) st.push(i - 1); if (x < w - 1) st.push(i + 1); if (i >= w) st.push(i - w); if (i < N - w) st.push(i + w); }
          /* closing (grow, then shrink) by a few pixels shuts narrow notches that open to the outside */
          var r = Math.max(2, Math.round(w / 110)), T = new Uint8Array(N), U = new Uint8Array(N);
          function pass(src, dst, horiz, grow) {
            for (y = 0; y < ht; y++) for (x = 0; x < w; x++) {
              var v = grow ? 0 : 1;
              for (k = -r; k <= r; k++) {
                var xx = horiz ? x + k : x, yy = horiz ? y : y + k;
                var q = (xx < 0 || yy < 0 || xx >= w || yy >= ht) ? 0 : src[yy * w + xx];
                if (grow ? q : !q) { v = grow ? 1 : 0; break; }
              }
              dst[y * w + x] = v;
            }
          }
          pass(A, T, true, true); pass(T, U, false, true); pass(U, T, true, false); pass(T, U, false, false);
          var fill = new Uint8Array(N), any = 0;
          for (i = 0; i < N; i++) if (!A[i] && (!out[i] || U[i])) { fill[i] = 1; any = 1; }
          if (!any) return (C[key] = null);
          /* colour the filled pixels from their neighbours, ring by ring */
          for (var round = 0; round < 40 && any; round++) {
            any = 0; var nxt = [];
            for (i = 0; i < N; i++) if (fill[i]) {
              var rr = 0, gg = 0, bb = 0, n = 0; x = i % w;
              [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].forEach(function (j) {
                if (j < 0 || j >= N || fill[j] || d[j * 4 + 3] <= 200) return;
                rr += d[j * 4]; gg += d[j * 4 + 1]; bb += d[j * 4 + 2]; n++;
              });
              if (n) nxt.push(i, rr / n, gg / n, bb / n); else any = 1;
            }
            for (k = 0; k < nxt.length; k += 4) { i = nxt[k]; d[i * 4] = nxt[k + 1]; d[i * 4 + 1] = nxt[k + 2]; d[i * 4 + 2] = nxt[k + 3]; d[i * 4 + 3] = 255; fill[i] = 0; }
            if (!nxt.length) break;
          }
          c2.putImageData(D, 0, 0);
          return (C[key] = cv);
        } catch (e) { return (C[key] = null); }
      }
      var g = h.gender === 'girl' ? 'girl' : 'boy', JJ = Paint.meta('r2_' + g + '_joints'), HL = Paint.meta('r2_' + g + '_heads');
      if (!JJ || !HL) return false;
      var EQ = h.rigEq || Paint.rigEq(), want = g === 'girl' ? EQ.gstyle8 : EQ.hstyle8;
      var ALIAS = { side_swept: 'side_part', short: 'short_crop', slicked: 'slicked_back', wavy: 'wavy_sweep' };
      want = ALIAS[want] || want;
      var hair = HL.indexOf(want) >= 0 ? want : (g === 'boy' && HL.indexOf('tousled') >= 0 ? 'tousled' : HL[0]);
      /* the face: a head without eyes and mouth plus the eyes and the mouth of the mood; blinks now and then */
      var FC = Paint.meta('r2_' + g + '_faces'), headKey = 'head_' + hair, eyeK = '', mouthK = '';
      if (FC && Paint.meta('r2_' + g + '_clean_' + hair)) {
        headKey = 'clean_' + hair;
        var ex = mood === 'cheer' ? ['happy', 'laugh'] : up ? ['happy', 'smile'] : sad ? ['sad', 'sad'] : expr === 'scared' ? ['wide', 'scared'] :
          expr === 'wonder' ? ['wide', 'o'] : ['open', 'smile'];
        var bl = (time + (g === 'girl' ? 1.3 : 0)) % 4.2;
        if (bl < 0.13 && ex[0] !== 'happy') ex[0] = 'closed';
        eyeK = 'eyes_' + ex[0]; mouthK = 'mouth_' + ex[1];
        /* faces painted for this very head win over the shared set */
        if (Paint.meta('r2_' + g + '_' + hair + '_' + eyeK)) { eyeK = hair + '_' + eyeK; mouthK = hair + '_' + mouthK; }
        /* a hat: the same clean head painted with the hat on (hair under it pressed down), the mood layers go on top as usual */
        if (EQ.hat && Paint.meta('r2_' + g + '_hat_' + hair + '_' + EQ.hat)) headKey = 'hat_' + hair + '_' + EQ.hat;
      }
      var names = ['torso', 'n_upper', 'n_forearm', 'f_upper', 'f_forearm', 'n_thigh', 'n_shin', 'f_thigh', 'f_shin', 'near_boot', 'far_boot', headKey].concat(eyeK ? [eyeK, mouthK] : []);
      /* a whole outfit: the same parts painted in other clothes; a dress or a coat adds its skirt, drawn over the near leg */
      var OF = EQ.outfit && Paint.meta('r2_' + g + '_' + EQ.outfit + '_torso') ? EQ.outfit + '_' : '';
      if (OF && Paint.meta('r2_' + g + '_' + OF + 'skirt')) names.push('skirt');
      if (PM) return rideRig2(g, hair, headKey, eyeK, mouthK, EQ);
      var BODY = { torso: 1, n_upper: 1, n_forearm: 1, f_upper: 1, f_forearm: 1, n_thigh: 1, n_shin: 1, f_thigh: 1, f_shin: 1, near_boot: 1, far_boot: 1, skirt: 1 };
      /* everything this hero may show (all moods, the blink) starts decoding at once, so a new face or outfit never waits */
      var warmed = Paint.r2warm || (Paint.r2warm = {}), warmKey = g + hair + OF + headKey;
      if (warmed[warmKey] !== 1) {
        warmed[warmKey] = 1;
        ['open', 'happy', 'wide', 'sad', 'closed'].forEach(function (e) { var k = 'r2_' + g + '_' + (eyeK.indexOf(hair) === 0 ? hair + '_' : '') + 'eyes_' + e; if (Paint.meta(k)) Paint.pic(k + '_f'); });
        ['smile', 'laugh', 'o', 'sad', 'neutral', 'scared'].forEach(function (e) { var k = 'r2_' + g + '_' + (eyeK.indexOf(hair) === 0 ? hair + '_' : '') + 'mouth_' + e; if (Paint.meta(k)) Paint.pic(k + '_f'); });
      }
      /* a part still decoding: the plain one stands in for it (the usual suit, the head without the hat, the open eyes);
         if even that is not ready, nothing is drawn this frame rather than the old hero */
      var P2 = {};
      for (var i = 0; i < names.length; i++) {
        var nm = names[i], tries = [(BODY[nm] ? OF : '') + nm];
        if (BODY[nm] && OF) tries.push(nm);
        if (nm === headKey && headKey !== 'clean_' + hair && Paint.meta('r2_' + g + '_clean_' + hair)) tries.push('clean_' + hair);
        if (nm === eyeK) tries.push(eyeK.replace(/eyes_\w+$/, 'eyes_open'));
        if (nm === mouthK) tries.push(mouthK.replace(/mouth_\w+$/, 'mouth_smile'));
        var got = null;
        for (var q = 0; q < tries.length && !got; q++) {
          if (nm === 'skirt' && q > 0) break;
          var key = 'r2_' + g + '_' + tries[q], m = Paint.meta(key), im = m && Paint.pic(key + '_f');
          if (m && im) got = { im: im, m: m };
        }
        if (!got) { if (nm === 'skirt') continue; return 'wait'; }
        P2[nm] = got;
      }
      /* the body and the skirt were cut from whole pictures where an arm lay over them: small holes and notches are left
         there, and the background showed through them as the arms swung. They are closed once, with the colours round them (2.26) */
      ['torso', 'skirt', 'f_upper', 'f_forearm', 'n_upper', 'n_forearm'].forEach(function (nm) {
        if (!P2[nm]) return;
        var key = 'r2_' + g + '_' + (P2[nm].m === Paint.meta('r2_' + g + '_' + OF + nm) ? OF : '') + nm, sc = solid(key, P2[nm].im);
        if (sc) P2[nm] = { im: sc, m: P2[nm].m };
      });
      var S2 = 0.088, GX = 0.6, GY = 0.2, GROUND = 625;
      /* the sole of this outfit's near shoe stands on the ground: slippers and dancing shoes end higher than boots */
      if (P2.near_boot && P2.near_boot.m) GROUND = P2.near_boot.m.oy + P2.near_boot.m.h - 1;
      function R(p, c, a) { var s = Math.sin(a), co = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; }
      /* legs: the thigh swings about the hip, the knee bends only while the foot is in the air; arms swing against the legs */
      function leg2(p) {
        var th = -(running ? 0.36 : 0.25) * Math.cos(p), swg = Math.sin(p) < 0;
        var kn = swg ? (running ? 0.62 : 0.42) * Math.pow(Math.max(0, -Math.sin(p)), 0.8) : 0.06 * Math.max(0, Math.sin(p));
        return [th, kn];
      }
      var still = !moving;
      function limb(side, phase) {
        var hip = JJ['hip_' + side], kn = JJ['kn_' + side], an = JJ['an_' + side];
        var L = still ? [0, 0] : leg2(walk + phase), th = -L[0], ks = th + L[1];
        var kn2 = R(kn, hip, th), an2 = R(an, kn, ks); an2 = [an2[0] - kn[0] + kn2[0], an2[1] - kn[1] + kn2[1]];
        return { hip: hip, kn: kn, an: an, th: th, ks: ks, kn2: kn2, an2: an2 };
      }
      var LN = limb('n', 0), LF = limb('f', Math.PI);
      var armA = function (phase) { return still ? (up ? 0.12 : 0) : (running ? 0.33 : 0.22) * Math.cos(walk + phase); };
      var foreA = function (phase) { return still ? (up ? 0.35 : 0.05) : (0.15 + 0.1 * Math.max(0, Math.cos(walk + phase))) * (running ? 2.2 : 1); };
      /* a swinging leg lifts its foot: the body comes down until the lower foot stands on the ground again */
      var drop = -Math.max(0, Math.min(JJ.an_n[1] - LN.an2[1], JJ.an_f[1] - LF.an2[1]));
      if (running) drop -= 9 * Math.pow(Math.abs(Math.cos(walk)), 2);
      if (still) drop += Math.sin(time * 2) * 1.2;   /* breathing */
      var tilt = running ? 0.09 : 0, headA = sad ? 0.045 : (up || mood === 'cheer' ? -0.03 : (expr === 'scared' ? 0.025 : 0));
      cx.save(); cx.translate(GX, GY - drop * S2); if (tilt) cx.rotate(tilt); cx.scale(S2, S2); cx.translate(-256, -GROUND); cx.imageSmoothingQuality = 'high';
      function put(n, piv0, piv1, ang) {
        var p = P2[n]; cx.save(); cx.translate(piv1[0], piv1[1]); if (ang) cx.rotate(ang); cx.translate(-piv0[0], -piv0[1]);
        cx.drawImage(p.im, p.m.ox, p.m.oy); cx.restore();
      }
      /* the elbow: when the forearm bends, a little wedge opens between it and the upper arm. The forearm is drawn
         once more at the half-way and the straight angle, cut to a small circle round the elbow, to close it (2.26) */
      function elbow(side, el, el2, a, f) {
        if (Math.abs(f) < 0.04) return;
        cx.save(); cx.beginPath(); cx.arc(el2[0], el2[1], 30, 0, 6.2832); cx.clip();
        put(side + '_forearm', el, el2, a); put(side + '_forearm', el, el2, a - f * 0.5);
        cx.restore();
      }
      /* a skirt swings a little after the legs: each band is pushed and widened more the lower it hangs, the waist stays.
         It only ever grows outward, so the skirt painted on the body under it never peeks out (2.26) */
      function skirt() {
        var p = P2.skirt, m = p.m, im = p.im;
        if (still) { put('skirt', [0, 0], [0, 0], 0); return; }
        var sw = Math.sin(walk - 0.6) * (running ? 1.5 : 1), open = 0.035 * Math.abs(Math.sin(walk)) * (running ? 1.5 : 1);
        var n = 32, bh = m.h / n, mid = m.ox + m.w / 2, sy = im.height / m.h;
        for (var i = 0; i < n; i++) {
          var t = (i + 0.5) / n, t2 = t * t, shift = 0.045 * m.w * sw * t2, grow = 1 + t2 * (open + 0.09 * Math.abs(sw));
          cx.save(); cx.translate(mid + shift, 0); cx.scale(grow, 1); cx.translate(-mid, 0);
          cx.drawImage(im, 0, i * bh * sy, im.width, Math.min(im.height - i * bh * sy, (bh + 1) * sy), m.ox, m.oy + i * bh, m.w, Math.min(m.h - i * bh, bh + 1));
          cx.restore();
        }
      }
      /* the far arm is half hidden behind the body, whose picture has the far sleeve painted in place: it swings half as
         much, so the hand does not leave its sleeve and the shoulder does not open a gap (2.26) */
      function arm(side, phase) {
        var amp = side === 'f' && !still ? 0.5 : 1;
        var sh = JJ['sh_' + side], el = JJ['el_' + side], a = -armA(phase) * amp, el2 = R(el, sh, a), fa = foreA(phase) * (side === 'f' ? Math.min(1, amp + 0.2) : 1);
        return { up: function () { put(side + '_upper', sh, sh, a); },
          fore: function () { elbow(side, el, el2, a, fa); put(side + '_forearm', el, el2, a - fa); },
          hand: R(R(JJ['hd_' + side], el, 0), sh, 0), a: a, fa: fa, el2: el2, el: el };
      }
      var NA = arm('n', Math.PI), FA = arm('f', 0), A67 = null;
      if (six7 && still) {
        var bn = fore67(g, 'n', JJ, EQ.outfit), bf = fore67(g, 'f', JJ, EQ.outfit);
        if (bn && bf) { P2.n_67 = bn; P2.f_67 = bf; if (HANDS67[EQ.outfit]) { (HANDS67[EQ.outfit].indexOf('t') > 0 ? ['torso', 'n_thigh'] : ['torso']).forEach(function (z) { P2[z] = handless67(g + OF + z, P2[z], JJ, HANDS67[EQ.outfit]); }); if (P2.skirt) P2.skirt = handless67(g + OF + 'skirt', P2.skirt, JJ, HANDS67[EQ.outfit], HANDS67[EQ.outfit].indexOf('c') > 0); } A67 = function (side) {
          var n = side === 'n', w = sway67() * (n ? 1 : -1), sh = JJ['sh_' + side], el = JJ['el_' + side], a = n ? 0 : -0.12, t = n ? 1.5 - 0.42 * w : -1.35 + 0.42 * w;
          var el2 = R(el, sh, a), hd = R(JJ['hd_' + side], el, t), x = hd[0] - el[0] + el2[0], y = hd[1] - el[1] + el2[1];
          return { up: function () { put(side + '_upper', sh, sh, a); }, fore: function () { put(side + '_67', el, el2, t); },
            digit: function () { digit67(n, x + (n ? -14 : 14), y - 100); } };
        }; }
        headA = sway67() * 0.05;
      }
      var prop = EQ.prop || '', pm = prop && Paint.meta('rg_p_' + prop), pim = pm && Paint.pic('rg_p_' + prop + '_f'), RMJ = Paint.meta('rg_rig');
      /* far arm, the thing it holds, far leg, body, near leg, near arm, head */
      if (A67) { A67('f').fore(); A67('f').up(); } else { FA.fore(); FA.up(); }
      if (pim && !A67 && RMJ && RMJ.joints.hand_grip_far) {
        /* the old rig's props keep their size: rig 1 drew at 0.115, this rig at 0.088 */
        var gj = RMJ.joints.hand_grip_far, k1 = 0.115 * 1.4 / S2, wr = JJ.wr_f, hd = JJ.hd_f;
        var hand0 = [wr[0] * 0.35 + hd[0] * 0.65, wr[1] * 0.35 + hd[1] * 0.65], aF = FA.a - FA.fa;
        var hand1 = R(hand0, FA.el, aF); hand1 = [hand1[0] - FA.el[0] + FA.el2[0], hand1[1] - FA.el[1] + FA.el2[1]];
        cx.save(); cx.translate(hand1[0], hand1[1]); cx.scale(k1, k1); cx.translate(-gj[0], -gj[1]); cx.drawImage(pim, pm.ox, pm.oy, pm.w, pm.h); cx.restore();
      }
      put('f_thigh', LF.hip, LF.hip, LF.th); put('f_shin', LF.kn, LF.kn2, LF.ks); put('far_boot', LF.an, LF.an2, LF.ks * 0.4);
      /* the girl's usual suit has half of its backpack painted on the arms: behind it stands the whole one of another suit */
      if (A67 && g === 'girl' && !OF) {
        var bag = Paint.meta('r2_girl_o20_torso'), bim = bag && Paint.pic('r2_girl_o20_torso_f');
        if (bim) { cx.save(); cx.beginPath(); cx.rect(0, 0, JJ.sh_n[0] + 6, 322); cx.clip(); cx.drawImage(bim, bag.ox, bag.oy); cx.restore(); }
      }
      put('torso', [0, 0], [0, 0], 0);
      put('n_thigh', LN.hip, LN.hip, LN.th); put('n_shin', LN.kn, LN.kn2, LN.ks); put('near_boot', LN.an, LN.an2, LN.ks * 0.4);
      if (P2.skirt) skirt();
      if (A67) { A67('n').up(); A67('n').fore(); } else { NA.up(); NA.fore(); }
      /* the head nods about the throat, where the chin meets the collar, so the neck never opens a gap */
      var thr = [JJ.neck[0] + 22, JJ.neck[1] + 4];
      put(headKey, thr, thr, headA);
      if (eyeK) { put(eyeK, thr, thr, headA); put(mouthK, thr, thr, headA); }
      if (A67) { A67('n').digit(); A67('f').digit(); }
      cx.restore();
      return true;
    }
    function drawRig() {
      var RM = Paint.meta('rg_rig'), J = RM.joints, S = RIG_S, GX = 0.6, GY = 0.2, D = Math.PI / 180;
      var EQ = h.rigEq || Paint.rigEq(), g = h.gender === 'girl' ? 'girl' : 'boy';
      var skinC = SKIN[h.skin], hairC = HAIRC[h.hairColor];
      var emo = mood === 'cheer' || up ? 'happy' : (sad ? 'sad' : ((expr === 'scared' || expr === 'wonder') ? 'surprised' : (mood === 'think' ? 'thinking' : 'neutral')));
      var byId = {}; RM.items.forEach(function (it) { byId[it.id] = it; });
      var worn = ['top', 'bottom', 'outerwear', 'shoes', 'hat'].map(function (sl) { return byId[EQ[sl]]; }).filter(Boolean);
      var prop = EQ.prop || '';
      /* without a top or a bottom the hero still wears the white vest and shorts of the base figure */
      if (!byId[EQ.top]) worn.unshift({ id: 'base', slot: 'top', parts: ['torso'] });
      if (!byId[EQ.bottom]) worn.splice(1, 0, { id: 'base', slot: 'bottom', parts: ['pelvis'] });
      /* every sprite is composed before drawing: if one is still decoding, the older drawing is used for this frame */
      var spr = {}, ok = true;
      function need(name, key) { if (!Paint.meta(key)) return; var c = Paint.compose(key, skinC, hairC, '#888888'); if (!c) ok = false; spr[name] = { c: c, m: Paint.meta(key) }; }
      RIG_BODY.forEach(function (p) { need('b_' + p, 'rg_b_' + p); });
      worn.forEach(function (it) { it.parts.forEach(function (p) { need(it.id + ':' + p, 'rg_w_' + it.id + '_' + p); }); });
      var blinkNow = (time + 0.7) % 3.6 < 0.13;
      /* swappable eyes, brows, nose and mouth on the approved heads; feelings pick their own eyes, brows and mouth */
      function faceLayers(gg, hn) {
        var FI = Paint.meta('rg_fp_info'); if (!FI) return;
        var pick = function (list, v, d) { return list.indexOf(v) >= 0 ? v : d; };
        var eyes = 'open', mouth = 'open_smile', nose = 'natural', brows = 'natural';
        if (mood === 'cheer') { eyes = 'narrow'; mouth = 'laugh'; brows = 'raised'; }
        else if (emo === 'happy') { mouth = 'grin'; brows = 'raised'; }
        else if (emo === 'sad') { mouth = 'sad'; brows = 'worried'; }
        else if (emo === 'surprised') { eyes = 'wide'; mouth = 'surprised'; brows = 'raised'; }
        else if (emo === 'thinking') { eyes = 'look_left'; mouth = 'determined'; }
        if (blinkNow && eyes !== 'narrow') eyes = 'narrow';
        var b = 'rg_fp_' + gg + '_' + hn + '_';
        [['fb', b + 'brows_' + brows], ['fe', b + 'eyes_' + eyes], ['fn', b + 'nose_' + nose], ['fm', b + 'mouth_' + mouth]].forEach(function (q) { if (Paint.meta(q[1])) HD.push(q); });
      }
      var HI = Paint.meta('rg_h_info'), HD = null, W8 = g === 'boy' ? Paint.meta('rg_w8_info') : null, W8hat = false, G8 = g === 'girl' ? Paint.meta('rg_g8_info') : null;
      if (G8) {
        /* the eight approved watercolor girl heads; each hat is a whole fitted head */
        var gn = G8.hairs.indexOf(EQ.gstyle8) >= 0 ? EQ.gstyle8 : G8.hairs[0], gh = RIG_HATG[EQ.hat];
        HI = { scale: 0.586, pivot: [198, 203.5] }; W8hat = true;
        HD = [['w', gh ? 'rg_g8_hat_' + gn + '_' + gh : 'rg_g8_head_' + gn]];
        if (!gh) W8hat = !EQ.hat;
        faceLayers('girl', gn);
        HD.forEach(function (q) { need('h_' + q[0], q[1]); });
      } else if (W8) {
        /* the eight approved watercolor boy heads; a hat comes with its own fitted head (hair under the brim) */
        var hn = W8.hairs.indexOf(EQ.hstyle8) >= 0 ? EQ.hstyle8 : W8.hairs[0], hs8 = RIG_HAT8[EQ.hat];
        HI = { scale: W8.scale, pivot: W8.pivot };
        if (hs8) { W8hat = true; HD = [['w', 'rg_w8_wear_' + hn + '_' + hs8]]; }
        else HD = [['w', 'rg_w8_head_' + hn]];
        faceLayers('boy', hn);
        if (hs8) HD.push(['hat', 'rg_w8_hat_' + hn + '_' + hs8]);
        HD.forEach(function (q) { need('h_' + q[0], q[1]); });
      } else if (HI) {
        /* the watercolor head v1.1: one neck pivot, layers from the back hair to the front hair */
        var sts = HI.styles[g], st = sts.indexOf(EQ.hstyle) >= 0 ? EQ.hstyle : sts[0];
        var X = { neutral: ['open', 'neutral', 'smile'], happy: ['open', 'happy', 'open_smile'], cheer: ['happy_closed', 'happy', 'laugh'],
          sad: ['half_lidded', 'sad', 'sad'], surprised: ['wide', 'raised', 'surprised'], thinking: ['up', 'thinking', 'o_small'] }[mood === 'cheer' ? 'cheer' : emo] || ['open', 'neutral', 'smile'];
        var hk = 'rg_h_' + g + '_';
        HD = [['hb', hk + 'hb_' + st], ['neck', hk + 'neck'], ['skin', hk + 'skin_' + (EQ.hshape === 'soft_oval' ? 'soft_oval' : 'rounded')], ['ear', hk + 'ear'], ['blush', hk + 'blush'],
          ['eyes', hk + 'eyes_' + (blinkNow && X[0] !== 'happy_closed' ? 'blink' : X[0])], ['brows', hk + 'brows_' + X[1]],
          ['nose', hk + 'nose_' + (['small_round', 'soft_button', 'petite', 'profile_tip'].indexOf(EQ.hnose) >= 0 ? EQ.hnose : 'small_round')], ['mouth', hk + 'mouth_' + X[2]], ['hf', hk + 'hf_' + st]];
        HD.forEach(function (q) { need('h_' + q[0], q[1]); });
      } else {
        ['skin', 'nose', 'hairf', 'hairb'].forEach(function (l) { need('f_' + l, 'rg_f_' + g + '_' + l); });
        ['eyes', 'brows', 'mouth'].forEach(function (l) { need('f_' + l, 'rg_f_' + g + '_' + emo + '_' + l); });
      }
      if (EQ.backpack) { need('pack', 'rg_acc_backpack_body'); need('strapN', 'rg_acc_backpack_strap_near'); need('strapF', 'rg_acc_backpack_strap_far'); }
      need('handN', 'rg_hand_near_open');
      if (prop) { need('prop', 'rg_p_' + prop); need('handFB', 'rg_hand_far_back'); need('handF', 'rg_hand_far_front'); }
      else need('handF', 'rg_hand_far_open');
      if (!ok) return false;

      /* the pose: the 8-frame walk with a planted foot from the pack, or a still stance */
      var P = {}, rootY = 0;
      if (moving) {
        /* a walk drawn for this figure seen from the side: both knees always bend forward, the leg in front lands
           on the heel, the stance foot stays flat, the swinging leg lifts its knee and its toes; the arm swings against its leg */
        var leg = function (p) {
          var th = -24 * Math.cos(p), sw = Math.sin(p) < 0;            /* p 0: front, heel down; p PI: back, toe off */
          var kn = sw ? 6 + 52 * Math.pow(-Math.sin(p), 0.8) : 4 + 10 * Math.sin(p) * Math.max(0, Math.cos(p));
          var fa = sw ? (Math.cos(p) > 0 ? 18 : -6) * Math.min(1, -Math.sin(p) * 1.6) : (Math.sin(p) < 0.25 && Math.cos(p) > 0 ? -10 * (1 - Math.sin(p) * 4) : 0);
          return [th, kn, -(th + kn) + fa];
        };
        /* the run: longer strides, the swinging knee comes up high, the push-off foot points its toes, arms bent at the elbow */
        var runLeg = function (p) {
          var th = -30 * Math.cos(p) - 8, sw = Math.sin(p) < 0.3;
          var kn = sw ? 14 + 92 * Math.pow(Math.max(0, (0.3 - Math.sin(p)) / 1.3), 0.7) : 14 + 20 * (Math.sin(p) - 0.3) / 0.7;
          var fa = sw ? (Math.cos(p) > 0 ? 10 : -22) * Math.min(1, Math.max(0, 0.3 - Math.sin(p)) * 1.6) : (Math.cos(p) < -0.3 ? -26 * (-Math.cos(p) - 0.3) : 0);
          return [th, kn, -(th + kn) + fa];
        };
        if (running) leg = runLeg;
        var ln = leg(walk), lf = leg(walk + Math.PI);
        if (running) P = { near_thigh: ln[0], near_shin: ln[1], near_foot: ln[2], far_thigh: lf[0], far_shin: lf[1], far_foot: lf[2],
          near_arm: 42 * Math.cos(walk) + 6, near_forearm: -78 - 10 * Math.cos(walk), far_arm: -40 * Math.cos(walk) };
        else P = { near_thigh: ln[0], near_shin: ln[1], near_foot: ln[2], far_thigh: lf[0], far_shin: lf[1], far_foot: lf[2],
          near_arm: 20 * Math.cos(walk), near_forearm: -10 - 12 * Math.max(0, -Math.cos(walk)), far_arm: -14 * Math.cos(walk) };
      } else P = { near_arm: Math.sin(time * 1.1) * 2, far_arm: 0 };
      var farA = (P.far_arm || 0) * (running && !prop ? 1 : 0.5) - (prop ? 22 : 8), farF = prop ? -16 : (running ? -70 : -6);
      if (up) { P.near_arm = 125 + Math.sin(time * 9) * 6; P.near_forearm = 5; farA = prop ? -95 : -120; farF = -25; }
      else if (sad) { P.near_arm = (P.near_arm || 0) * 0.4; farA = prop ? -6 : 0; farF = -4; }
      var headA = nod * 57.3 + (sad ? 8 : 0);
      function rot(p, c, a) { var co = Math.cos(a * D), si = Math.sin(a * D), dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * co - dy * si, c[1] + dx * si + dy * co]; }
      function add(p, q, c) { return [p[0] + q[0] - c[0], p[1] + q[1] - c[1]]; }
      function chain(a, b, c, A1, A2, A3) {
        var pb = rot(J[b], J[a], A1), pc = add(rot(J[c], J[b], A1 + A2), pb, J[b]);
        return { a: J[a], b: pb, c: pc, A1: A1, A2: A1 + A2, A3: A1 + A2 + (A3 || 0) };
      }
      var LN = chain('hip_near', 'knee_near', 'ankle_near', P.near_thigh || 0, P.near_shin || 0, P.near_foot || 0);
      var LF = chain('hip_far', 'knee_far', 'ankle_far', P.far_thigh || 0, P.far_shin || 0, P.far_foot || 0);
      var AN = chain('shoulder_near', 'elbow_near', 'wrist_near', P.near_arm || 0, P.near_forearm || 0);
      var AF = chain('shoulder_far', 'elbow_far', 'wrist_far', farA, farF);
      /* standing: the lower foot rests on the ground; walking: the pack's own root height keeps the planted foot down */
      /* the lower foot stands on the ground: the body drops by what the legs lose in height (its heel or its sole, whichever is lower) */
      var tiltR = running ? 0.1 : 0, tS = Math.sin(tiltR), tC = Math.cos(tiltR);
      function ty(p) { return 577 + (p[0] - 256) * tS + (p[1] - 577) * tC; }   /* height after the forward lean of a run */
      function low(L, side) { var hp = add(rot([J['ankle_' + side][0] - 6, J['ankle_' + side][1] + 26], J['ankle_' + side], L.A3), L.c, J['ankle_' + side]);
        var tp = add(rot([J['ankle_' + side][0] + 34, J['ankle_' + side][1] + 26], J['ankle_' + side], L.A3), L.c, J['ankle_' + side]); return Math.max(ty(hp), ty(tp)); }
      var drop = (J.ankle_near[1] + 26) - Math.max(low(LN, 'near'), low(LF, 'far'));
      /* running has a moment in the air between strides */
      if (running) drop -= 10 * Math.pow(Math.abs(Math.cos(walk)), 2);
      function G2(p) { return [GX + (p[0] - 256) * S, GY + (p[1] + drop - 577) * S]; }
      function begin() { cx.save(); cx.translate(GX, GY + drop * S); if (tiltR) cx.rotate(tiltR); cx.scale(S, S); cx.translate(-256, -577); cx.imageSmoothingQuality = 'high'; }
      function put(name, piv0, piv1, ang) {
        var sp = spr[name]; if (!sp || !sp.c) return;
        cx.save();
        if (piv0) { cx.translate(piv1[0], piv1[1]); cx.rotate(ang * D); cx.translate(-piv0[0], -piv0[1]); }
        cx.drawImage(sp.c, sp.m.ox, sp.m.oy, sp.m.w, sp.m.h); cx.restore();
      }
      /* a body part and everything worn on it, in slot order: top, bottom, outerwear, shoes */
      function part(p, piv0, piv1, ang) {
        put('b_' + p, piv0, piv1, ang);
        worn.forEach(function (it) { if (it.slot !== 'hat') put(it.id + ':' + p, piv0, piv1, ang); });
      }
      function patch(p, piv0, piv1, ang) { worn.forEach(function (it) { put(it.id + ':' + p, piv0, piv1, ang); }); }
      begin();
      if (EQ.backpack) put('pack');
      part('far_upper_arm', J.shoulder_far, AF.a, AF.A1);
      part('far_forearm', J.elbow_far, AF.b, AF.A2);
      patch('far_elbow_patch', J.elbow_far, AF.b, AF.A1);
      part('far_upper_leg', J.hip_far, LF.a, LF.A1);
      part('far_lower_leg', J.knee_far, LF.b, LF.A2);
      patch('far_knee_patch', J.knee_far, LF.b, LF.A1);
      part('far_foot', J.ankle_far, LF.c, LF.A3);
      part('torso');
      part('near_upper_leg', J.hip_near, LN.a, LN.A1);
      part('pelvis');
      part('near_lower_leg', J.knee_near, LN.b, LN.A2);
      patch('near_knee_patch', J.knee_near, LN.b, LN.A1);
      part('near_foot', J.ankle_near, LN.c, LN.A3);
      if (EQ.backpack) { put('strapF'); put('strapN'); }
      part('near_upper_arm', J.shoulder_near, AN.a, AN.A1);
      part('near_forearm', J.elbow_near, AN.b, AN.A2);
      patch('near_elbow_patch', J.elbow_near, AN.b, AN.A1);
      /* held thing: palm, the thing hanging upright from the grip point, then the fingers over the handle */
      var grip = add(rot(J.hand_grip_far, J.wrist_far, AF.A2), AF.c, J.wrist_far);
      if (prop) {
        put('handFB', J.wrist_far, AF.c, AF.A2);
        cx.save(); cx.translate(grip[0] - J.hand_grip_far[0], grip[1] - J.hand_grip_far[1]); put('prop');
        if (prop === 'lantern' && o.flicker) { cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,214,110,' + (0.35 * flame).toFixed(3) + ')';
          cx.beginPath(); cx.arc(J.hand_grip_far[0] + 1, J.hand_grip_far[1] + 46, 15, 0, 6.2832); cx.fill(); }
        cx.restore();
      }
      put('handF', J.wrist_far, AF.c, AF.A2);
      put('handN', J.wrist_near, AN.c, AN.A2);
      /* the head: back hair, skin, eyes, brows, nose, mouth, front hair, then the hat, all turning about the neck */
      cx.save(); cx.translate(J.neck[0], J.neck[1]); cx.rotate(headA * D); cx.translate(-J.neck[0], -J.neck[1]);
      if (HD) {
        cx.save(); cx.translate(J.neck[0], J.neck[1]); cx.scale(HI.scale, HI.scale); cx.translate(-HI.pivot[0], -HI.pivot[1]);
        HD.forEach(function (q) { put('h_' + q[0]); });
        cx.restore();
      } else {
        put('f_hairb'); put('f_skin');
        if (blinkNow && emo !== 'happy') { var em = spr.f_eyes.m; cx.save(); cx.beginPath(); cx.rect(em.ox, em.oy + em.h * 0.55, em.w, em.h); cx.clip(); put('f_eyes'); cx.restore(); }
        else put('f_eyes');
        put('f_brows'); put('f_nose'); put('f_mouth'); put('f_hairf');
      }
      /* hats were cut for the smaller test head: on the watercolor head they grow about the neck to sit on the hair */
      if (!W8hat) {
        if (HD) { cx.save(); cx.translate(J.neck[0] + 2, J.neck[1] - 4); cx.scale(1.24, 1.24); cx.translate(-J.neck[0], -J.neck[1]); }
        worn.forEach(function (it) { if (it.slot === 'hat') put(it.id + ':head'); });
        if (HD) cx.restore();
      }
      cx.restore();
      cx.restore();
      return true;
    }

    /* painted helpers: image names are checked first, so a part still decoding sends the frame to the vector drawing */
    var PT = null;
    if (PAINT) {
      PT = {};
      var okAll = true;
      (FACES[h.face].v2 ? ['fv_head', 'fv_hair', 'fv_e_neutral', 'fv_e_happy', 'fv_e_laughing', 'fv_e_sad', 'fv_e_surprised', 'fv_e_determined', 'fv_m_neutral', 'fv_m_happy', 'fv_m_laughing', 'fv_m_sad', 'fv_m_surprised', 'fv_m_determined', 'brow0', 'mood4', 'eye' + Math.min(h.eyes, 8), 'mouth' + Math.min(h.mouth, 7), 'torso'] : ['head' + h.face, 'torso'])
        .concat(['torso', 'arm_up', 'arm_lo', 'hand_open', 'hand_fist', 'hand_grip', 'leg_up', 'leg_lo', 'shoe',
        'eye' + Math.min(h.eyes, 8), 'mood0', 'mood1', 'mood2', 'mood3', 'mood4', 'brow0', 'brow1', 'brow2', 'brow3', 'brow4',
        'mouth' + Math.min(h.mouth, 7), 'mouth8', 'mouth9', 'mouth10', 'mouth11', 'mouth' + (12 + (h.nose || 0)), 'hair' + wigFor(h.hair)]).forEach(function (n) {
        if (!Paint.pic(n)) okAll = false;
      });
      if (!okAll) { PAINT = false; PT = null; }
    }
    /* the painted outfit, when this one has pictures and they have all arrived */
    var cart = 0;
    if (PAINT) {
      var cn = CLOTHART[CLOTH[h.cloth].id], cOk = !!cn;
      if (cn) ['torso', 'us', 'ls', 'ul', 'll', 'x'].forEach(function (r) {
        var m = Paint.meta('c' + cn + '_' + r), nm = 'c' + cn + '_' + r;
        if (!m) { if (r === 'torso') cOk = false; return; }
        if ((m.f && !Paint.pic(nm + '_f')) || (m.t && !Paint.pic(nm + '_t'))) cOk = false;
      });
      if (cn && cOk) cart = cn;
      else if (cn && Paint.meta('c' + cn + '_torso')) { PAINT = false; PT = null; } /* pictures still arriving: vector for now */
    }
    /* a part hung from (x,y) with its top there, its length pointing along (dx,dy); len stretches it to the bone */
    function hang(img, x, y, tx, ty, len, wid) {
      if (!img) return;
      var ang = Math.atan2(ty - y, tx - x) - Math.PI / 2;
      cx.save(); cx.translate(x, y); cx.rotate(ang);
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(img, -wid / 2, -0.6, wid, len + 1.2);
      cx.restore();
    }
    /* the part starts a little before its joint and ends a little past the next, so the rounded ends overlap like a doll's */
    function hang2(img, x, y, tx, ty, back, fwd, wid) {
      var d = Math.hypot(tx - x, ty - y) || 0.01, ux = (tx - x) / d, uy = (ty - y) / d;
      hang(img, x - ux * back, y - uy * back, tx + ux * fwd, ty + uy * fwd, d + back + fwd - 1.2, wid);
    }
    function pLimb(q, nameUp, nameLo, tuck, endExt, col, wUp, wLo) {
      var a = Paint.tintSkin(nameLo, col), b = Paint.tintSkin(nameUp, col);
      hang2(a, q.jx, q.jy, q.tx, q.ty, 1.3, endExt || 0.2, wLo);
      hang2(b, q.sx, q.sy, q.jx, q.jy, tuck, 1.4, wUp);
    }
    function pHand(q, name, col) {
      var im = Paint.tintSkin(name, col); if (!im) return;
      var hh = PK.hand, ww = hh * im.width / im.height;
      var ang = Math.atan2(q.ty - q.jy, q.tx - q.jx) - Math.PI / 2;
      cx.save(); cx.translate(q.tx, q.ty); cx.rotate(ang); cx.imageSmoothingQuality = 'high';
      cx.drawImage(im, -ww / 2, -hh * 0.18, ww, hh); cx.restore();
    }
    function cLimb(role, x1, y1, x2, y2, dim) {
      var im = cart ? Paint.clothPart('c' + cart + '_' + role, cloth, dim) : null; if (!im) return;
      var m = Paint.meta('c' + cart + '_' + role), f = JF[role];
      var d = Math.hypot(x2 - x1, y2 - y1) || 0.01, sc = d / ((f[1] - f[0]) * m.ch);
      cx.save(); cx.translate(x1, y1); cx.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2); cx.scale(sc, sc);
      cx.imageSmoothingQuality = 'high'; cx.drawImage(im, m.ox - m.cw / 2, m.oy - f[0] * m.ch); cx.restore();
    }
    function cArm(q, dim) { cLimb('ls', q.jx, q.jy, q.tx, q.ty, dim); cLimb('us', q.sx, q.sy, q.jx, q.jy, dim); }
    function cLeg(q, dim) { cLimb('ll', q.jx, q.jy, q.tx, q.ty, dim); cLimb('ul', q.sx, q.sy, q.jx, q.jy, dim); }
    function cBox(role, x0, y0, x1, y1) {
      var im = cart ? Paint.clothPart('c' + cart + '_' + role, cloth, 0) : null; if (!im) return;
      cx.imageSmoothingQuality = 'high'; cx.drawImage(im, x0, y0, x1 - x0, y1 - y0);
    }
    /* the modular painted head: one picture set in one coordinate system, expressions swap eyes and mouth */
    function pHeadV2() {
      var hm = Paint.meta('fv_head'), k = 0.0445, skinC = SKIN[h.skin], img = Paint.tintSkin('fv_head', skinC);
      if (!img) return;
      var W = hm.w * k, H = hm.h * k;
      var x0 = hx - hm.neckx * k + 0.6, y0 = -38.9 + hy - hm.chin * k;
      function lay(name, im) {
        var m = Paint.meta(name); if (!im || !m) return;
        cx.drawImage(im, (m.ox - hm.ox) * k, (m.oy - hm.oy) * k, m.w * k, m.h * k);
      }
      cx.save(); cx.translate(x0, y0); cx.imageSmoothingQuality = 'high';
      /* a short neck behind the jaw, so the head does not sit straight on the collar */
      var nx = hm.neckx * k, ny = hm.chin * k;
      cx.fillStyle = shade(skinC, -0.1); cx.strokeStyle = 'rgba(90,50,25,.75)'; cx.lineWidth = 0.32;
      cx.beginPath(); cx.moveTo(nx - 2.1, ny - 3); cx.lineTo(nx - 2.3, ny + 1.4); cx.quadraticCurveTo(nx, ny + 2.2, nx + 2.3, ny + 1.4); cx.lineTo(nx + 2.1, ny - 3); cx.closePath(); cx.fill(); cx.stroke();
      cx.drawImage(img, 0, 0, W, H);
      var blinkNow = (time + 0.7) % 3.6 < 0.13;
      var ex = mood === 'cheer' ? 'laughing' : (up ? 'happy' : (sad ? 'sad' : ((expr === 'scared' || expr === 'wonder') ? 'surprised' : (mood === 'think' ? 'determined' : 'neutral'))));
      var em = Paint.meta('fv_e_neutral'), mm = Paint.meta('fv_m_neutral');
      function at(name, im, cxp, cyp, w) { /* a sprite centred on a point of the head picture, width w (head pixels) */
        var m = Paint.meta(name); if (!im || !m) return;
        var hh = w * m.h / m.w; cx.drawImage(im, (cxp - w / 2) * k, (cyp - hh / 2) * k, w * k, hh * k);
      }
      var exL = em.ox - hm.ox, eyL = em.oy - hm.oy;
      /* eyes: the chosen eyes when calm, the drawn expressions for feelings */
      var ownEyes = (EYES[h.eyes] || {}).v2;
      if (ex !== 'neutral' || ownEyes) {
        var eyesEx = (blinkNow && ex !== 'laughing') ? 'laughing' : ex;
        lay('fv_e_' + eyesEx, Paint.pic('fv_e_' + eyesEx));
      } else {
        var bim = Paint.tintGrey('brow0', shade2(HAIRC[h.hairColor], 0.55));
        at('brow0', bim, exL + em.w * 0.5, eyL + em.h * 0.12, em.w * 0.88);
        var en = blinkNow ? 'mood4' : 'eye' + h.eyes;
        at(en, Paint.pic(en), exL + em.w * 0.5, eyL + em.h * 0.62, em.w * 1.05);
      }
      /* mouth: likewise */
      if (ex !== 'neutral' || (MOUTH[h.mouth] || {}).v2) lay('fv_m_' + ex, Paint.pic('fv_m_' + ex));
      else at('mouth' + h.mouth, Paint.pic('mouth' + h.mouth), mm.ox - hm.ox + mm.w * 0.5, mm.oy - hm.oy + mm.h * 0.5, mm.w * 1.05);
      /* hair: the head's own fringe, or one of the wigs fitted onto this head; a crown cap goes under every wig */
      if (!window.__noHair && !BARE) {
        var hcol = HAIRC[h.hairColor], own = Paint.tintGrey('fv_hair', hcol);
        if (h.hair === 1) lay('fv_hair', own);
        else {
          var wi = wigFor(h.hair), fits = Paint.meta('fv_fits'), ft = fits && fits[wi], wg = Paint.tintGrey('hair' + wi, hcol), wmm = Paint.meta('hair' + wi);
          if (own) { var fm = Paint.meta('fv_hair'), top = hm.h * 0.2 - (fm.oy - hm.oy);
            if (top > 0) cx.drawImage(own, 0, 0, fm.w, top, (fm.ox - hm.ox) * k, (fm.oy - hm.oy) * k, fm.w * k, top * k); }
          if (wg && ft) cx.drawImage(wg, ft.dx * W, ft.dy * H, wmm.w * ft.s * k, wmm.h * ft.s * k);
        }
      }
      cx.restore();
    }
    function pHead() {
      if (FACES[h.face] && FACES[h.face].v2) { pHeadV2(); return; }
      var hm = Paint.meta('head' + h.face), k = PK.head, W = hm.w * k, H = hm.h * k;
      var skinC = SKIN[h.skin], img = Paint.tintSkin('head' + h.face, skinC);
      if (!img) return;
      var x0 = hx - hm.neckx * k + 0.4, y0 = -38.6 + hy - H;
      cx.save(); cx.translate(x0, y0); cx.imageSmoothingQuality = 'high';
      cx.drawImage(img, 0, 0, W, H);
      /* the wig, fitted to the head sheet */
      var wi = wigFor(h.hair), wm = Paint.meta('hair' + wi), wg = Paint.tintGrey('hair' + wi, HAIRC[h.hairColor]);
      if (wg && !window.__noHair && !BARE) cx.drawImage(wg, wm.fit.dx * W, wm.fit.dy * H, wm.w * k * wm.fit.scale * (wm.fit.sx || 1), wm.h * k * wm.fit.scale);
      /* face: eyes, brows, nose, mouth, set by where the head faces */
      function put(name, u, v, sc, tintSk) {
        var m = Paint.meta(name), im = tintSk ? Paint.tintSkin(name, skinC) : Paint.pic(name);
        if (!im) return;
        var w = m.w * k * sc, hh = m.h * k * sc;
        cx.drawImage(im, u * W - w / 2, v * H - hh / 2, w, hh);
      }
      var blinkNow = (time + 0.7) % 3.6 < 0.13;
      var eyeName = up ? 'mood2' : (sad ? 'mood3' : (expr === 'scared' ? 'mood0' : (expr === 'wonder' ? 'mood1' : (blinkNow ? 'mood4' : 'eye' + h.eyes))));
      put(eyeName, 0.615, 0.51, 0.7);
      var browIx = up ? 1 : (sad ? 2 : (expr === 'scared' ? 3 : (expr === 'wonder' ? 4 : 0)));
      var bn = 'brow' + browIx, bim = Paint.tintGrey(bn, shade2(HAIRC[h.hairColor], 0.5));
      if (bim) { var bm = Paint.meta(bn), bw = bm.w * k * 0.7, bh = bm.h * k * 0.7; cx.drawImage(bim, 0.615 * W - bw / 2, 0.365 * H - bh / 2, bw, bh); }
      put('mouth' + (12 + (h.nose || 0)), 0.745, 0.645, 0.5, true);
      var mouthName = up ? 'mouth11' : (sad ? 'mouth8' : (expr === 'scared' ? 'mouth9' : (expr === 'wonder' ? 'mouth10' : 'mouth' + h.mouth)));
      put(mouthName, 0.70, 0.795, up ? 0.42 : 0.5, false);
      cx.restore();
    }
    function shade2(hex, k) {
      var t = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
      return 'rgb(' + t.map(function (v) { return Math.round(v * k); }).join(',') + ')';
    }

    var bob = moving ? Math.sin(walk * 2) * 1.2 : Math.sin(time * 2) * 0.5;
    var sw = moving ? Math.sin(walk) * 6 : 0;
    var hand = item('hand');

    cx.save();
    /* a painted mount (5 whole walking frames) with the painted rider seated on it */
    var PM = !!(mount && Paint.rigOn && Paint.ready() && Paint.meta('r2_mount_' + mount.id) && Paint.meta('r2_boy_joints'));
    if (mount && !PM) {
      /* the mount carries the shadow and the walking; the rider sits still on its back */
      mount.draw(G, walk);
      cx.translate(0, -mount.seat + 16);
      bob = Math.sin(walk * 2) * 1.6;
      sw = 0;
    } else if (o.shadow != null) {
      cx.fillStyle = 'rgba(0,0,0,.25)';
      /* the painted hero stands in three-quarter view: the near sole is the front of the shadow, the far sole its back */
      if (Paint.rigOn && Paint.meta('r2_boy_joints')) ell(0.6 + o.shadow * 0.5, -0.5 + Math.abs(o.shadow) * 0.06, 11 + Math.abs(o.shadow) * 0.4 - hop * 0.3, 2.9 - hop * 0.08);
      else ell(o.shadow, 1 + Math.abs(o.shadow) * 0.12, 13 + Math.abs(o.shadow) * 0.5 - hop * 0.3, 3.5 - hop * 0.08);
    }
    cx.translate(0, -hop);
    /* ---- the jointed rig (2026-11, alpha): one skeleton, parts turn about their joints, clothes are cut on the same lines ---- */
    if (Paint.rigOn && (!mount || PM) && Paint.ready() && Paint.meta('r2_boy_joints') && drawRig2()) { cx.restore(); return; }
    if (PM) { cx.restore(); return; }   /* 'wait' counts too: no flash of the old hero */
    if (Paint.rigOn && !mount && Paint.ready() && Paint.meta('rg_rig') && drawRig()) { cx.restore(); return; }
    /* A limb is two bones with a joint between them: shoulder, elbow, hand; hip, knee, ankle.
       The joint is found from where the limb starts and where the hand or the foot has to be. */
    function bend(sx, sy, tx, ty, l1, l2, dir) {
      var dx = tx - sx, dy = ty - sy, d = Math.sqrt(dx * dx + dy * dy) || 0.01, most = l1 + l2 - 0.05;
      if (d > most) { tx = sx + dx / d * most; ty = sy + dy / d * most; d = most; }
      var along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
      var ux = (tx - sx) / d, uy = (ty - sy) / d;
      return { sx: sx, sy: sy, jx: sx + ux * along - uy * out * dir, jy: sy + uy * along + ux * out * dir, tx: tx, ty: ty };
    }
    function limb(q, w1, w2, c1, c2) {
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.strokeStyle = c2; cx.lineWidth = w2; line(q.jx, q.jy, q.tx, q.ty);
      cx.strokeStyle = c1; cx.lineWidth = w1; line(q.sx, q.sy, q.jx, q.jy);
    }
    var rig = RIG[CLOTH[h.cloth].id] || {}, bareLegs = rig.leg === 'skin';
    var legBase = bareLegs ? skin : (rig.leg === 'cloth' || rig.leg === 'dark') ? cloth : (rig.leg || '#3b4a63');
    var legTone = rig.leg === 'dark' ? -0.25 : 0, legCol = shade(legBase, legTone), legFar = shade(legBase, legTone - 0.14);
    var armCol = rig.arm || cloth, skinLo = shade(skin, -0.08);
    function shoe(x, y, lift) {
      cx.save(); cx.translate(x, y); cx.rotate(-lift * 0.14);
      cx.fillStyle = '#f2efe1'; rrect(-3.6, 0.4, 9.6, 2.2, 1.1);
      cx.fillStyle = '#d9483b';
      cx.beginPath(); cx.moveTo(-3.4, 1.1); cx.lineTo(-3.4, -1.7); cx.quadraticCurveTo(-1, -3.3, 1.6, -1.9);
      cx.quadraticCurveTo(5.6, -1.7, 5.9, 1.1); cx.closePath(); cx.fill();
      cx.restore();
    }
    var shoes = item('feet');
    function foot(q, c, lift) {
      if (PAINT) {
        if (!shoes) {
          var si = Paint.pic('shoe');
          cx.save(); cx.translate(q.tx, q.ty); cx.rotate(-lift * 0.14);
          cx.drawImage(si, -3.9, -3.4, PK.shoeW, PK.shoeW * si.naturalHeight / si.naturalWidth); cx.restore();
        }
        pLimb(q, 'leg_up', 'leg_lo', 3.2, 1.6, bareLegs ? SKIN[h.skin] : c, 4.9, 4.4);
        if (cart) cLeg(q, c === legFar ? 0.16 : 0);
        /* painted footwear: the sole goes on the ground line, the ankle sits at about 38 % of its length */
        var sm = shoes ? Paint.meta('sh_' + shoes.id) : null, sp = sm ? Paint.pic('sh_' + shoes.id) : null;
        if (sp) {
          var ssc = 0.0267;
          cx.save(); cx.translate(q.tx, q.ty); cx.rotate(-lift * 0.14); cx.imageSmoothingQuality = 'high';
          cx.drawImage(sp, -sm.ax * ssc, 2.9 - sm.h * ssc, sm.w * ssc, sm.h * ssc); cx.restore();
          return;
        }
        if (shoes) shoes.draw(G, q, lift);
        return;
      }
      limb(q, 5.4, 4.8, c, c);
      if (shoes) { shoes.draw(G, q, lift); return; }
      if (bareLegs) { cx.strokeStyle = '#f2efe1'; cx.lineWidth = 4.8; line(q.tx, q.ty - 2.4, q.tx, q.ty); }
      shoe(q.tx, q.ty + 1.6, lift);
    }
    /* legs: a step lifts the foot and bends the knee; astride the mount the knee points forward */
    if (mount) {
      var ft = mount.foot, far = Math.sqrt(64 + (ft + 15) * (ft + 15)), bone = Math.max(7.2, far / 2 + 0.7);
      foot(bend(-1, -17 + bob, 7, ft - 2, bone, bone, -1), legCol, 0);
    } else {
      [[-3.5, walk, legFar], [3.5, walk + Math.PI, legCol]].forEach(function (L) {
        var swing = moving ? Math.sin(L[1]) : 0, lift = moving ? Math.max(0, Math.cos(L[1])) : 0;
        foot(bend(L[0], -17 + bob, L[0] + swing * 6, -3.4 - lift * 3.4, 7.15, 7.15, -1), L[2], lift);
      });
    }
    cx.translate(0, bob);
    /* everything above the hips turns about the hips */
    cx.translate(0, -17); cx.rotate(lean); cx.translate(0, 17);
    /* things worn on the back go behind everything */
    var back = item('back');
    if (back) back.draw(G);
    if (cart === 18) cBox('x', -16.5, -40.5, 0.5, -25.2);
    /* the back arm carries whatever is in the hand; a free arm swings with the step */
    var bx, by;
    if (hand) { bx = -14; by = -42; }
    else if (up) { bx = -13; by = -47; }
    else if (sad) { bx = -9; by = -21; }
    else { bx = -8.5 - sw * 0.7; by = -23.5; }
    var sleeveLo = shade(armCol, -0.12);
    /* painted: the near arm grows out of the sleeve opening on the torso picture, drawn after the torso */
    var qb, paintBack = null;
    if (PAINT) {
      var hlb = cart ? TFIT[cart] : [-9.4, -39.5, 10.6, -18.5], hlf = HOLE[cart] || HOLE[0];
      var hlx = hlb[0] + (hlb[2] - hlb[0]) * hlf[0], hly = hlb[1] + (hlb[3] - hlb[1]) * hlf[1];
      if (!hand && !up) { bx = (sad ? 0.5 : 2.6) - sw * 2.2; by = sad ? -17.5 : -18.6; }
      qb = bend(hlx, hly, bx, by, 7.4, 7.4, by < -37 ? -1 : 1);
      paintBack = function () {
        pLimb(qb, 'arm_up', 'arm_lo', 1.6, 0.6, skinLo, 4.2, 3.7);
        if (cart) { cLimb('ls', qb.jx, qb.jy, qb.tx, qb.ty, 0.12); if (cart !== 1 && cart !== 13) cLimb('us', qb.sx, qb.sy, qb.jx, qb.jy, 0.12); }
        if (hand) { G.bx = qb.tx; G.by = qb.ty; hand.draw(G); }
        pHand(qb, hand ? 'hand_grip' : 'hand_open', skinLo);
      };
    } else {
      qb = bend(-6, -35.5, bx, by, 7.4, 7.4, by < -37 ? -1 : 1);
      limb(qb, 5, 4.4, sleeveLo, rig.short ? skinLo : sleeveLo);
      if (hand) { G.bx = qb.tx; G.by = qb.ty; hand.draw(G); }
      cx.fillStyle = skinLo; ell(qb.tx, qb.ty, 2.5, 2.5);
    }
    /* clothes, lit from the front and shaded at the back; skirts and robes swing with the step */
    var cl = CLOTH[h.cloth], flat = G.fill;
    G.fill = function (c) {
      if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) {
        var lg = cx.createLinearGradient(-11, 0, 12, 0);
        lg.addColorStop(0, shade(c, -0.18)); lg.addColorStop(0.5, c); lg.addColorStop(1, shade(c, 0.12));
        cx.fillStyle = lg;
      } else cx.fillStyle = c;
    };
    var swing = SWING[cl.id] ? (moving ? Math.sin(walk * 2) * 0.1 : Math.sin(time * 1.3) * 0.025) : 0;
    if (PAINT) {
      /* the near arm goes under the sleeve, so its top is hidden */
      var pax = up ? 13 : (sad ? 10 : 14 + sw * 0.25), pay = up ? -46 : (sad ? -22 : -27);
      var qf0 = bend(6.4, -33.0, pax, pay, 7.4, 7.4, 1);
      pLimb(qf0, 'arm_up', 'arm_lo', 2.4, 0.6, skin, 4.5, 4.0);
      if (cart) {
        cArm(qf0, 0);
        var tf = TFIT[cart];
        if (swing) {
          cx.save(); cx.beginPath(); cx.rect(-40, -90, 80, 66); cx.clip(); cBox('torso', tf[0], tf[1], tf[2], tf[3]); cx.restore();
          cx.save(); cx.beginPath(); cx.rect(-40, -24, 80, 44); cx.clip();
          cx.translate(0, -24); cx.transform(1, 0, swing, 1, 0, 0); cx.translate(0, 24); cBox('torso', tf[0], tf[1], tf[2], tf[3]); cx.restore();
        } else cBox('torso', tf[0], tf[1], tf[2], tf[3]);
      } else {
        var ti = Paint.tintGrey('torso', cloth), tH = PK.torsoH, tW = tH * ti.width / ti.height;
        cx.imageSmoothingQuality = 'high'; cx.drawImage(ti, -tW / 2 + 0.6, -39.5, tW, tH);
      }
    } else if (swing) {
      cx.save(); cx.beginPath(); cx.rect(-40, -90, 80, 66); cx.clip(); cl.draw(G); cx.restore();
      cx.save(); cx.beginPath(); cx.rect(-40, -24, 80, 44); cx.clip();
      cx.translate(0, -24); cx.transform(1, 0, swing, 1, 0, 0); cx.translate(0, 24); cl.draw(G); cx.restore();
    } else cl.draw(G);
    G.fill = flat;
    if (back && back.id === 'backpack') { /* the shoulder strap lies over the chest, in front of the torso and behind the near arm */
      cx.save(); cx.lineCap = 'round';
      cx.strokeStyle = '#4a2c17'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(-3.4, -38.9); cx.quadraticCurveTo(-4.8, -31, -7.6, -22.6); cx.stroke();
      cx.strokeStyle = '#8a5a3b'; cx.lineWidth = 1.7; cx.beginPath(); cx.moveTo(-3.4, -38.9); cx.quadraticCurveTo(-4.8, -31, -7.6, -22.6); cx.stroke();
      cx.restore();
    }
    if (paintBack) paintBack();
    /* a shadow under the chin and soft folds at the waist and under the arm */
    if (!PAINT) { cx.fillStyle = 'rgba(0,0,0,.16)'; ell(1.5, -38.6, 5.2, 1.5); }
    if (PAINT) { /* the painted torso carries its own folds */ }
    else if (cl.id !== 'armor') {
      cx.strokeStyle = 'rgba(0,0,0,.14)'; cx.lineWidth = 0.7; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(-5.5, -34); cx.quadraticCurveTo(-4.2, -31, -5, -27.5); cx.stroke();
      cx.beginPath(); cx.moveTo(-2.5, -23.2); cx.quadraticCurveTo(0, -22.2, 2.5, -23.4); cx.stroke();
      cx.beginPath(); cx.moveTo(3.4, -30); cx.quadraticCurveTo(4.4, -28, 3.8, -25.8); cx.stroke();
      cx.strokeStyle = 'rgba(255,255,255,.16)';
      cx.beginPath(); cx.moveTo(5.8, -35.5); cx.quadraticCurveTo(7, -31, 6.4, -26); cx.stroke();
    } else {
      cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 0.9;
      cx.beginPath(); cx.moveTo(4.5, -36); cx.quadraticCurveTo(6.4, -31, 5.6, -24); cx.stroke();
    }
    /* the front arm always holds the lantern, which lights the dark path */
    var ax = up ? 13 : (sad ? 10 : 14 + sw * 0.25), ay = up ? -46 : (sad ? -22 : -27);
    var qf = bend(6.4, -33.0, ax, ay, 7.4, 7.4, 1);
    if (!PAINT) limb(qf, 5, 4.4, armCol, rig.short ? skin : armCol);
    ax = qf.tx; ay = qf.ty;
    /* a hanging light keeps upright and swings with the step; a torch is held level */
    var light = item('lamp');
    cx.save(); cx.translate(ax, ay);
    cx.rotate(-lean + (light && light.held ? 0 : (moving ? Math.sin(walk) * 0.12 : Math.sin(time * 1.3) * 0.03)));
    if (light) light.draw(G);
    else {
      cx.strokeStyle = '#4c3d30'; cx.lineWidth = 1.5; line(0, 0, 0, 5);
      cx.fillStyle = '#4c3d30'; rrect(-4, 4.5, 8, 9.5, 2);
      cx.fillStyle = o.flicker ? 'rgba(255,230,128,' + flame.toFixed(2) + ')' : '#ffe680';
      rrect(-2.5, 6, 5, 6.5, 1.5);
    }
    cx.restore();
    if (PAINT) pHand(qf, 'hand_fist', skin);
    else { cx.fillStyle = skin; ell(ax, ay, 2.5, 2.5); }
    /* round the neck */
    var neck = item('neck');
    if (neck) neck.draw(G);
    /* the head turns about the neck */
    cx.translate(hx, -40); cx.rotate(nod); cx.translate(-hx, 40);
    /* hair that falls behind the head */
    var hs = HAIR[h.hair];
    if (!PAINT && hs.back && !BARE) hs.back(G);
    if (cart === 5) cBox('x', hx - 11.5, -49.5, hx + 4.5, -32.5);
    if (PAINT) pHead(); else {
    /* head */
    cx.fillStyle = skin; face.draw(G);
    cx.fillStyle = shade(skin, -0.1);
    ell(hx - face.rx + 0.5, -47 + hy, 1.6, 2.2); ell(hx + face.rx - 0.5, -47 + hy, 1.6, 2.2);
    if (!BARE) hs.draw(G);
    /* face */
    cx.fillStyle = '#23302c'; cx.strokeStyle = '#23302c'; cx.lineWidth = 1.3;
    var blink = (time + 0.7) % 3.6 < 0.13;
    if (up) {
      cx.beginPath(); cx.arc(G.e1, G.ey + 0.8, 1.7, Math.PI, 0); cx.stroke();
      cx.beginPath(); cx.arc(G.e2, G.ey + 0.8, 1.7, Math.PI, 0); cx.stroke();
    } else if (blink) {
      line(G.e1 - 1.6, G.ey, G.e1 + 1.6, G.ey); line(G.e2 - 1.6, G.ey, G.e2 + 1.6, G.ey);
    } else if (expr === 'scared' || expr === 'wonder') {
      /* wide eyes; in fright the pupils shrink and dart about */
      var dart = expr === 'scared' ? Math.sin(time * 2.6) * 0.8 : 0.5, pr = expr === 'scared' ? 0.95 : 1.45;
      cx.fillStyle = '#fff'; ell(G.e1, G.ey, 2.3, 2.8); ell(G.e2, G.ey, 2.3, 2.8);
      cx.fillStyle = '#23302c'; ell(G.e1 + dart, G.ey + 0.2, pr, pr * 1.1); ell(G.e2 + dart, G.ey + 0.2, pr, pr * 1.1);
      if (expr === 'wonder') { cx.fillStyle = '#fff'; ell(G.e1 + 1, G.ey - 0.5, 0.5, 0.5); ell(G.e2 + 1, G.ey - 0.5, 0.5, 0.5); }
    } else EYES[h.eyes].draw(G);
    /* eyebrows tell the feeling: raised in joy and wonder, inner ends up in sorrow and fright */
    cx.strokeStyle = expr ? shade(hair, -0.45) : shade(skin, -0.42); cx.lineWidth = expr ? 1.15 : 0.95; cx.lineCap = 'round';
    [[G.e1, 1], [G.e2, -1]].forEach(function (E) {
      var e = E[0], inn = E[1], worry = (expr === 'sad' || expr === 'scared') ? 1.2 : 0;
      var y = G.ey - (expr === 'happy' || expr === 'wonder' ? 4.2 : (expr === 'scared' ? 4.4 : (expr === 'sad' ? 2.3 : 2.9)));
      cx.beginPath(); cx.moveTo(e - 1.8 * inn, y + 0.3 + (worry ? 0.5 : 0));
      cx.quadraticCurveTo(e, y - 0.7 - worry * 0.4, e + 1.7 * inn, y + 0.3 - worry); cx.stroke();
    });
    cx.fillStyle = shade(skin, -0.25); cx.strokeStyle = shade(skin, -0.35); cx.lineWidth = 1.1;
    if (h.nose === 1) ell(hx + 4, -45 + hy, 1.5, 1.3);
    else if (h.nose === 2) { cx.beginPath(); cx.moveTo(hx + 3.2, -46.4 + hy); cx.lineTo(hx + 5, -44.6 + hy); cx.lineTo(hx + 3.2, -44.2 + hy); cx.stroke(); }
    else ell(hx + 4, -45 + hy, 1, 1);
    cx.strokeStyle = '#23302c'; cx.lineWidth = 1.3;
    if (sad) { cx.beginPath(); cx.arc(G.mx, G.my + 2.4, 2.6, 1.2 * Math.PI, 1.8 * Math.PI); cx.stroke(); }
    else if (up) {
      cx.fillStyle = '#7a2e2a'; cx.beginPath(); cx.arc(G.mx, G.my - 0.4, 3.2, 0, Math.PI); cx.closePath(); cx.fill();
      cx.fillStyle = '#fff'; cx.fillRect(G.mx - 3, G.my - 0.4, 6, 1.2);
    } else if (expr === 'scared') {
      cx.fillStyle = '#7a2e2a'; ell(G.mx, G.my + 0.4, 1.3, 1.7);
    } else if (expr === 'wonder') {
      cx.fillStyle = '#7a2e2a'; ell(G.mx, G.my + 0.2, 1.9, 2.1);
      cx.fillStyle = '#e8838b'; ell(G.mx, G.my + 1.2, 1.2, 0.8);
    } else MOUTH[h.mouth].draw(G);
    }
    var fc = item('face');
    if (fc) fc.draw(G);
    var hd = item('head');
    if (hd) hd.draw(G);
    cx.restore();
  }

  /* draw on a canvas: the whole figure, the head up close, the head with its hat, or head and shoulders */
  function paint(canvas, h, focus) {
    var cx = canvas.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || 64, ht = canvas.clientHeight || 64;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(ht * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, ht);
    var s, ox, oy, m = h && h.mount ? byMount(h.mount) : null;
    var mounted = !!(m && focus === 'full');
    var paintedCoach = mounted && m.id === 'coach' && Paint.rigOn && Paint.meta('r2_mount_coach');
    var tall = mounted ? 92 : 78, wide = mounted ? (paintedCoach ? 166 : m.wide) : 54;
    /* close-ups for the builder: a crop centre (x, y in figure units) and how many units tall it is */
    var CROP = { bare: [0.6, -46.5, 27], hair: [0, -45, 33], eyes: [2.6, -47.6, 10], nose: [3.2, -44.7, 8.2], mouth: [2.2, -42.2, 10],
      rg_top: [1.2, -31.5, 22], rg_outerwear: [1.2, -30, 27], rg_bottom: [1.2, -15.5, 30], rg_shoes: [4, -3.2, 21], rg_hat: [0, -50, 17], rg_head: [3, -48, 19], rg_face: [2.6, -46, 12.5], rg_prop: [15, -21, 25], rg_backpack: [-2.5, -28, 34], rg_outfit: [1.2, -29, 40] };
    if (CROP[focus]) {
      s = Math.min(ht, w) / CROP[focus][2]; ox = w / 2 - CROP[focus][0] * s; oy = ht / 2 - CROP[focus][1] * s;
    } else if (focus === 'face') { s = ht / 30; ox = w / 2; oy = ht * 0.52 + 48 * s; }
    else if (focus === 'head') { s = ht / 44; ox = w / 2; oy = ht * 0.66 + 48 * s; }
    else if (focus === 'bust') { s = ht / 34; ox = w / 2; oy = ht * 0.38 + 48 * s; }
    else {
      s = Math.min((ht - 10) / tall, (w - 8) / wide);
      oy = ht - 5 - 4.5 * s; ox = w / 2 - (mounted ? (paintedCoach ? 17 : m.id === 'coach' ? 6 : 3) * s : 0);
    }
    cx.save(); cx.translate(ox, oy); cx.scale(s, s);
    BARE = focus === 'bare';
    try { draw(cx, h, { time: 0.9, walk: 0.6 }); } finally { BARE = false; }
    cx.restore();
  }

  return { SKIN: SKIN, HAIRC: HAIRC, CLOTHC: CLOTHC, FACES: FACES, HAIR: HAIR, EYES: EYES, MOUTH: MOUTH,
    CLOTH: CLOTH, ITEMS: ITEMS, MOUNTS: MOUNTS, SLOTS: SLOTS, PARTS: PARTS, allowed: allowed,
    clothOk: clothOk, clothIndex: clothIndex, clothesFor: clothesFor,
    fresh: fresh, fix: fix, byId: byId, byMount: byMount, forGender: forGender, draw: draw, paint: paint, Paint: Paint };
})();
