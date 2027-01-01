// Картинки кнопок страницы-карты и мини-игр (2.90) → src/art/start.json. Всё собрано из живописи, которая уже есть
// в игре: пазлы, монстрики, весы, паровоз. Дневник, шарики и кубок нарисованы здесь же.
// node tools/start_art.js [папка для просмотра PNG]      (нужен Playwright); ONLY=potion рисует одну картинку, остальные не трогает
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ART = path.join(__dirname, '..', 'src', 'art'), OUT = path.join(ART, 'start.json'), SIZE = 224;
const read = n => { const f = process.env['ART_' + n.toUpperCase()] || path.join(ART, n + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
const url = v => { v = Array.isArray(v) ? v[0] : v.src || v; return v.startsWith('data:') ? v : 'data:image/webp;base64,' + v; };
const puz = Object.fromEntries(read('puzzles').map(p => [p.id, url(p.src)])), mon = read('monsters').data, sc = read('scales'), st = read('station'), po = read('potion');

/* the pictures of the words stand in 08_main.js */
const word = JSON.parse(/^  var WORD_PIC = (\{.*\});?\s*$/m.exec(fs.readFileSync(path.join(ART, '..', 'js', '08_main.js'), 'utf8'))[1]);
/* a part of a picture 880 × 660: x, y — its corner, s — its side */
const crop = (id, x, y, s, more) => `<svg x="0" y="0" width="240" height="240" viewBox="${x} ${y} ${s} ${s}" ${more || ''}><image href="${puz[id]}" width="880" height="660"/></svg>`;
const img = (src, x, y, w, h, more) => `<image href="${url(src)}" x="${x}" y="${y}" width="${w}" height="${h}" ${more || ''}/>`;
const soft = '<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#2a1a08" flood-opacity=".45"/></filter><filter id="bl"><feGaussianBlur stdDeviation="5"/></filter>';
/* the seams of four parts of a puzzle */
const SEAM = 'M120 0v46c-22-12-32 22-10 27 7 2 10-3 10-3v100c22-12 32 22 10 27-7 2-10-3-10-3v46M0 120h46c-12-22 22-32 27-10 2 7-3 10-3 10h100c-12 22 22 32 27 10 2-7-3-10-3-10h46';
const seams = `<path d="${SEAM}" fill="none" stroke="#3c2410" stroke-opacity=".6" stroke-width="8" stroke-linecap="round"/><path d="${SEAM}" fill="none" stroke="#fff6dc" stroke-width="3.6" stroke-linecap="round"/>`;
const PIECE = 'M0 26h34c-13-26 37-26 24 0h36v36c26-13 26 37 0 24v34H60c13-26-37-26-24 0H0V88c26 13 26-37 0-24z';
const balloon = (x, y, k, a, b, sign) => `<g transform="translate(${x} ${y}) scale(${k})" filter="url(#sh)"><path d="M0 62c-10 22 9 34-2 60" fill="none" stroke="#6d4a2a" stroke-width="3"/><path d="M-9 64h18L0 50z" fill="${b}" stroke="#5a2410" stroke-width="2"/>
  <radialGradient id="g${x}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".2" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>
  <ellipse rx="45" ry="54" fill="url(#g${x})" stroke="#5a2410" stroke-opacity=".55" stroke-width="2.4"/>${sign ? `<text y="19" text-anchor="middle" font-family="Rubik, DejaVu Sans, sans-serif" font-weight="700" font-size="54" fill="#fff" stroke="#5a2410" stroke-width="6" paint-order="stroke" stroke-linejoin="round">${sign}</text>` : ''}</g>`;

const PICS = {
  tales: crop('digits', 130, 60, 600),
  /* a leather diary with a monster on the cover, a strap with a clasp and a ribbon */
  diary: `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)">${crop('monsters', 40, 20, 420)}</g><rect width="240" height="240" fill="#fff4cf" opacity=".28"/>
    <linearGradient id="lea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c0713a"/><stop offset=".5" stop-color="#9a4f24"/><stop offset="1" stop-color="#6f3314"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#eab83a"/><stop offset="1" stop-color="#a8700f"/></linearGradient>
    <g transform="rotate(-7 120 120)" filter="url(#sh)">
      <path d="M150 200l0 34 11-10 11 10 0-34z" fill="#c8323a" stroke="#7a1820" stroke-width="2"/>
      <rect x="48" y="26" width="158" height="190" rx="12" fill="#5c2a10"/>
      <path d="M58 32h138a6 6 0 0 1 6 6v166a6 6 0 0 1-6 6H58z" fill="#f7e9c4"/><path d="M196 36v170M191 34v174M186 34v174" stroke="#c9ab74" stroke-width="2"/>
      <rect x="38" y="20" width="150" height="190" rx="13" fill="url(#lea)" stroke="#4d210b" stroke-width="4"/>
      <path d="M62 22v186" stroke="#4d210b" stroke-width="4" opacity=".7"/><path d="M67 22v186" stroke="#e39a5e" stroke-width="2" opacity=".6"/>
      <rect x="76" y="31" width="102" height="168" rx="8" fill="none" stroke="#efc48a" stroke-width="2.6" stroke-dasharray="7 6"/>
      <path d="M38 48V33a13 13 0 0 1 13-13h15zM38 182v15a13 13 0 0 0 13 13h15z" fill="url(#gold)" stroke="#6b4408" stroke-width="2"/>
      <ellipse cx="127" cy="112" rx="50" ry="54" fill="#fbeec6" stroke="url(#gold)" stroke-width="7"/><ellipse cx="127" cy="112" rx="54" ry="58" fill="none" stroke="#6b4408" stroke-width="1.6"/>
      ${img(mon.m30b, 82, 66, 90, 92)}
      <path d="M176 104h32a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-32z" fill="#7c3b17" stroke="#4d210b" stroke-width="3"/><circle cx="185" cy="118" r="8.500" fill="url(#gold)" stroke="#6b4408" stroke-width="2"/>
    </g>`,
  /* the mini-games together: a balloon, a part of a puzzle, the engine */
  games: `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)">${crop('butterfly', 420, 0, 440)}</g>
    ${balloon(74, 72, 1.12, '#ff7a6b', '#c9302c')}${balloon(164, 58, .92, '#6fb7f5', '#2b66b5')}
    <g transform="translate(116 104) rotate(9)" filter="url(#sh)"><clipPath id="pc"><path d="${PIECE}"/></clipPath><g clip-path="url(#pc)"><svg x="-6" y="0" width="124" height="124" viewBox="150 60 520 520"><image href="${puz.ladybug}" width="880" height="660"/></svg></g><path d="${PIECE}" fill="none" stroke="#fff6dc" stroke-width="6" stroke-linejoin="round"/><path d="${PIECE}" fill="none" stroke="#6d4a2a" stroke-width="2" stroke-linejoin="round"/></g>
    ${img(sc.brass, 18, 148, 74, 80, 'filter="url(#sh)"')}`,
  cup: `<radialGradient id="cb" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#d7eebf"/><stop offset="1" stop-color="#5f9a6d"/></radialGradient><rect width="240" height="240" fill="url(#cb)"/>
    <g stroke="#fff7d0" stroke-width="10" opacity=".4"><path d="M120 100L20 20M120 100L220 20M120 100L120 0M120 100L0 110M120 100L240 110"/></g>
    <linearGradient id="gc" x1="0" x2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="#f7c335"/><stop offset="1" stop-color="#b9780e"/></linearGradient>
    <g filter="url(#sh)" stroke="#7a4c0c" stroke-width="5" stroke-linejoin="round"><path d="M76 62H42c0 40 16 58 46 62M164 62h34c0 40-16 58-46 62" fill="none" stroke="#7a4c0c" stroke-width="19" stroke-linecap="round"/><path d="M76 62H42c0 40 16 58 46 62M164 62h34c0 40-16 58-46 62" fill="none" stroke="#e9b02c" stroke-width="10" stroke-linecap="round"/>
      <path d="M68 42h104c0 62-12 100-52 110-40-10-52-48-52-110z" fill="url(#gc)"/><path d="M109 150h22l6 34h-34z" fill="url(#gc)"/><rect x="74" y="182" width="92" height="28" rx="7" fill="#9a5426"/></g>
    <path d="M120 64l10 20 22 3-16 15 4 22-20-10-20 10 4-22-16-15 22-3z" fill="#fff8dc" stroke="#b9780e" stroke-width="3" stroke-linejoin="round"/>`,
  balloons: `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)">${crop('bird', 0, 0, 640)}</g>${balloon(66, 92, 1.04, '#ff7a6b', '#c9302c', 'А')}${balloon(172, 78, 1.04, '#6fb7f5', '#2b66b5', '3')}${balloon(122, 160, .96, '#ffd75e', '#d98f10', 'א')}`,
  scales: `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)">${crop('chest', 0, 0, 640)}</g><g filter="url(#sh)">${img(sc.stand, 73, 40, 94, 183)}<g transform="rotate(-8 120 52)">${img(sc.beam, 14, 43, 212, 18)}</g>
    ${img(sc.pan, 0, 66, 92, 110)}${img(sc.pan, 148, 37, 92, 110)}${img(sc.shut, 14, 105, 64, 51)}${img(sc.brass, 171, 86, 45, 49)}</g>`,
  puzzle: crop('ladybug', 130, 20, 620) + seams,
  /* two pictures tied with a rope */
  rhyme: `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)">${crop('bees', 200, 60, 560)}</g>
    ${[[14, 16, -5, '🚀'], [122, 120, 5, '🍬']].map(([x, y, a, e]) => `<g transform="rotate(${a} ${x + 52} ${y + 52})" filter="url(#sh)"><rect x="${x}" y="${y}" width="104" height="104" rx="18" fill="#fffaf0" stroke="#d9483b" stroke-width="6"/>${img(word[e], x + 14, y + 14, 76, 76)}</g>`).join('')}
    <g fill="none" stroke-linecap="round" filter="url(#sh)"><path id="rp" d="M116 60C232 40 150 110 196 122" stroke="#8e231a" stroke-width="17"/><path d="M116 60C232 40 150 110 196 122" stroke="#d9483b" stroke-width="11"/><path d="M116 60C232 40 150 110 196 122" stroke="#fff" stroke-opacity=".55" stroke-width="8" stroke-dasharray="4 11" stroke-linecap="butt"/></g>
    <g stroke="#7b4d1c" stroke-width="4" fill="#d9a05a"><circle cx="116" cy="62" r="10"/><circle cx="196" cy="122" r="10"/></g>`,
  train: st && `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)">${crop('bees', 200, 60, 560)}</g><g filter="url(#sh)">${img(st.steam, 58, 22, 62, 48)}${img(st.steam, 98, 8, 46, 35)}
    <rect x="0" y="196" width="240" height="9" fill="#5b5f68"/><path d="M8 208h22M48 208h22M88 208h22M128 208h22M168 208h22M208 208h22" stroke="#7b4a22" stroke-width="10"/>
    ${img(st.engine, 8, 58, 224, 136)}${img(st.bigwheel, 162, 146, 52, 52)}${img(st.bigwheel, 108, 146, 52, 52)}${img(st.wheel, 66, 160, 38, 38)}</g>`,
  /* the cauldron over the fire in the cottage, two bottles rise from it */
  potion: `<g filter="url(#bl)" transform="translate(-16 -16) scale(1.134)"><svg x="0" y="0" width="240" height="240" viewBox="300 100 760 760"><image href="${url(po.room)}" width="1920" height="1080"/></svg></g>
    <g filter="url(#sh)">${img(po.fire1, 40, 158, 160, 80)}${img(po.pot, 24, 84, 192, 130)}</g><g filter="url(#sh)">${img(po.b4, 34, 8, 78, 100, 'transform="rotate(-12 73 58)"')}${img(po.b14, 128, 8, 78, 100, 'transform="rotate(12 167 58)"')}</g>`
};
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), p = await b.newPage({ locale: 'ru-RU' }), old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}, res = {};
  for (const [k, v] of Object.entries(PICS)) {
    if (!v || process.env.ONLY && process.env.ONLY !== k) { if (old[k]) res[k] = old[k]; continue; } /* без станции паровоз остаётся прежним */
    await p.setContent(`<body style="margin:0"><svg id="a" xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 240 240"><defs>${soft}</defs>${v}</svg>`);
    await p.waitForTimeout(250);
    const png = await (await p.$('#a')).screenshot({ type: 'png' });
    if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], k + '.png'), png);
    res[k] = await p.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.86); }, 'data:image/png;base64,' + png.toString('base64'));
  }
  await b.close();
  fs.writeFileSync(OUT, JSON.stringify(res));
  console.log(Object.entries(res).map(([k, v]) => k + ' ' + Math.round(v.length / 1024) + ' КБ').join(', '));
})();
