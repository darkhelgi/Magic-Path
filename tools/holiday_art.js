// Drafts of the holiday pictures (Hanukkah, Purim, Independence Day), drawn in vectors and saved as webp:
// the spinning top, the costumes of the monsters and the festive train go to src/art/holidays.json, the flag for the hand to src/art/hero.json.
// Since 3.28 the game has the paintings of Oleg under the same names (Nano Banana, cut by project-files holidays/nano-banana/cut_holidays.py):
// what is already in the two files is kept, only missing pictures are drawn. DRAFTS=1 puts all the drafts back.
// [DRAFTS=1] node tools/holiday_art.js [folder for previews]   (needs playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ART = path.join(__dirname, '..', 'src', 'art'), prev = process.argv[2];
const INK = '#4a2f1c', BLUE = '#1f57b8', O = `stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const DEFS = `<defs>
<filter id="w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 .28  0 0 0 0 .18  0 0 0 0 .1  .9 0 0 0 -.38"/><feComposite in2="SourceAlpha" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter>
<filter id="v" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="9" result="n"/><feColorMatrix in="n" values="0 0 0 0 .45  0 0 0 0 .6  0 0 0 0 .8  .6 0 0 0 -.27"/><feComposite in2="SourceAlpha" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe79a"/><stop offset=".5" stop-color="#eeb83c"/><stop offset="1" stop-color="#b97a1c"/></linearGradient>
<linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef3fa"/><stop offset="1" stop-color="#c3d0e2"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa0b5"/><stop offset="1" stop-color="#3d4a5c"/></linearGradient>
<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8fbff"/><stop offset=".5" stop-color="#5fd6f5"/><stop offset="1" stop-color="#2c9fd6"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a72"/><stop offset=".55" stop-color="#e04a3e"/><stop offset="1" stop-color="#a82c2c"/></linearGradient>
<linearGradient id="vio" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a98cf0"/><stop offset="1" stop-color="#5a3aa8"/></linearGradient>
<linearGradient id="navy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f5d86"/><stop offset="1" stop-color="#232b47"/></linearGradient>
<linearGradient id="straw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#d9a042"/></linearGradient>
<linearGradient id="teal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#79e0c8"/><stop offset="1" stop-color="#1f8f86"/></linearGradient>
<radialGradient id="cloud" cx=".4" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#bfe3f7"/></radialGradient>
</defs>`;
/* the star of David: two triangles as a line, the middle open */
const david = (x, y, r, w, c) => [0, 180].map(a => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 ${-r}L${(r * .866).toFixed(2)} ${r / 2}L${(-r * .866).toFixed(2)} ${r / 2}Z" fill="none" stroke="${c || BLUE}" stroke-width="${w}" stroke-linejoin="miter"/>`).join('');
const star = (x, y, r, c) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; return (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('')}Z" fill="${c}"/>`;
const ball = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${O}/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .28}" fill="#fff" opacity=".7"/>`;

/* ---------- the train, in units of the station, see cut_station.py: 0,0 is the rail under the left end, it looks to the left ---------- */
const win = (x, y, w, h) => `M${x + 8} ${y}h${w - 16}q8 0 8 8v${h - 16}q0 8 -8 8h${16 - w}q-8 0 -8 -8v${16 - h}q0 -8 8 -8Z`;
const frame = (x, y, w, h) => `<path d="${win(x, y, w, h)}" fill="none" stroke="${INK}" stroke-width="7"/><path d="${win(x, y, w, h)}" fill="none" stroke="url(#glow)" stroke-width="4.4"/>`;
const neon = d => `<path d="${d}" fill="none" stroke="#2c9fd6" stroke-width="4.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#d8fbff" stroke-width="2" stroke-linecap="round"/>`;
const car = n => {
  const body = 'M4 -30L4 -104C4 -126 18 -138 40 -138L172 -138C194 -138 208 -126 208 -104L208 -30Z';
  return `<path d="M-24 -32h30v8h-30z" fill="url(#steel)" ${O}/><g filter="url(#v)"><path fill-rule="evenodd" d="${body}${win(22, -110, 50, 48)}${win(90, -110, 50, 48)}" fill="url(#white)"/>
  <clipPath id="cb"><path clip-rule="evenodd" d="${body}${win(22, -110, 50, 48)}${win(90, -110, 50, 48)}"/></clipPath><g clip-path="url(#cb)"><rect x="0" y="-127" width="212" height="9" fill="${BLUE}"/><rect x="0" y="-44" width="212" height="9" fill="${BLUE}"/></g></g>
  <path d="${body}" fill="none" ${O}/><path d="M40 -138Q106 -152 172 -138" fill="url(#glow)" ${O}/>${frame(22, -110, 50, 48)}${frame(90, -110, 50, 48)}
  ${n === 1 ? david(178, -80, 21, 4.6) : `<path d="M160 -42V-98q0 -10 10 -10h16q10 0 10 10V-42Z" fill="#dfe9f6" ${O}/><path d="M178 -106V-43" stroke="${INK}" stroke-width="1.6"/>${david(178, -80, 10, 2.6)}`}
  ${neon('M12 -51H148')}<path d="M0 -36H212V-27Q212 -22 206 -22H6Q0 -22 0 -27Z" fill="url(#steel)" ${O}/>`;
};
const nose = 'M-14 -30C-12 -62 20 -92 62 -108C88 -118 118 -138 150 -140L196 -140C206 -140 210 -134 210 -124L210 -30Z';
const TRAIN = {
  'i-engine': [`<g filter="url(#v)"><path d="M112 -118L122 -147Q134 -152 142 -147L150 -128Z" fill="url(#steel)" ${O}/><path fill-rule="evenodd" d="${nose}${win(149, -120, 44, 40)}" fill="url(#white)"/>
    <clipPath id="eb"><path clip-rule="evenodd" d="${nose}${win(149, -120, 44, 40)}"/></clipPath><g clip-path="url(#eb)"><path d="M-20 -58C24 -96 90 -112 146 -131H214V-122H150C96 -104 30 -84 -20 -44Z" fill="${BLUE}"/><path d="M-20 -46H214V-37H-20Z" fill="${BLUE}"/></g></g>
    <path d="${nose}" fill="none" ${O}/>${frame(149, -120, 44, 40)}${david(92, -72, 20, 4.6)}${neon('M26 -54H66')}${neon('M120 -54H202')}
    <path d="M-11 -46C-8 -57 0 -66 10 -73L18 -64C10 -58 4 -52 2 -46Z" fill="url(#glow)" ${O}/><path d="M118 -147Q132 -156 146 -147" fill="url(#glow)" ${O}/>
    <path d="M-18 -36H212V-27Q212 -22 206 -22H-10Q-18 -22 -20 -28Z" fill="url(#steel)" ${O}/>`, [-26, -160, 244, 146]],
  'i-car1': [car(1), [-30, -152, 246, 138]], 'i-car2': [car(2), [-30, -152, 246, 138]],
  'i-wheel': [`<circle r="17" fill="url(#steel)" ${O}/><circle r="12.4" fill="url(#white)" stroke="${INK}" stroke-width="1"/><circle r="9.8" fill="none" stroke="#5fd6f5" stroke-width="2.4"/>${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 -9V9" stroke="${BLUE}" stroke-width="1.8"/>`).join('')}<circle r="3.6" fill="url(#gold)" stroke="${INK}" stroke-width="1"/>`, [-19, -19, 38, 38]],
  'i-steam': [`<path d="M-16 10C-26 8 -24 -8 -14 -8C-12 -20 6 -20 8 -10C20 -12 24 6 14 10C8 18 -10 18 -16 10Z" fill="url(#cloud)" stroke="#7fb6d8" stroke-width="1.2"/>`, [-24, -20, 48, 38]]
};

/* ---------- hats: 0,0 is the middle of the edge that sits on the head, the edge is 100 wide ---------- */
const HATS = {
  clown: [`<g filter="url(#w)"><path d="M-42 4Q-10 -60 6 -124Q24 -60 42 4Q0 18 -42 4Z" fill="#ffd34d" ${O}/><clipPath id="c1"><path d="M-42 4Q-10 -60 6 -124Q24 -60 42 4Q0 18 -42 4Z"/></clipPath><g clip-path="url(#c1)" fill="url(#red)"><path d="M-60 -6L60 -40L60 -62L-60 -26Z"/><path d="M-60 -52L60 -88L60 -108L-60 -72Z"/></g><path d="M-42 4Q-10 -60 6 -124Q24 -60 42 4Q0 18 -42 4Z" fill="none" ${O}/></g>${ball(6, -126, 13, '#4f9be0')}${ball(-2, -62, 8, '#4f9be0')}${[-44, -27, -9, 9, 27, 44].map((x, i) => ball(x, 7 - Math.abs(Math.abs(x) - 44) * -.04 + (i % 2) * 3, 11, i % 2 ? '#fff6e0' : '#ff9a5c')).join('')}`, [-60, -144, 120, 168]],
  crown: [`<g filter="url(#w)"><path d="M-44 6L-52 -52L-28 -26L-18 -70L0 -34L18 -70L28 -26L52 -52L44 6Q0 18 -44 6Z" fill="url(#gold)" ${O}/><path d="M-45 -6Q0 8 45 -6" fill="none" stroke="#a86a14" stroke-width="2"/></g>${ball(-52, -54, 6, '#e04a3e')}${ball(-18, -72, 7, '#4f9be0')}${ball(18, -72, 7, '#4f9be0')}${ball(52, -54, 6, '#e04a3e')}${ball(0, -10, 8, '#d0368a')}${ball(-26, -12, 5, '#3fae74')}${ball(26, -12, 5, '#3fae74')}`, [-64, -84, 128, 106]],
  pirate: [`<g filter="url(#w)"><path d="M-62 2C-70 -22 -50 -36 -42 -48C-28 -74 28 -74 42 -48C50 -36 70 -22 62 2C34 -14 -34 -14 -62 2Z" fill="url(#navy)" ${O}/><path d="M-60 0C-34 -17 34 -17 60 0" fill="none" stroke="#e8b43c" stroke-width="4"/></g>
    <path d="M0 -50V-20M-9 -42H9M-15 -30Q-13 -18 0 -18Q13 -18 15 -30" fill="none" stroke="#fdf6e4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="-54" r="4.5" fill="none" stroke="#fdf6e4" stroke-width="3.6"/>`, [-72, -76, 144, 86]],
  wizard: [`<g filter="url(#w)"><path d="M-36 2C-20 -40 -14 -76 22 -120C34 -128 46 -112 36 -106C22 -96 26 -40 38 2Z" fill="url(#vio)" ${O}/><ellipse cx="0" cy="3" rx="60" ry="13" fill="url(#vio)" ${O}/><path d="M-35 -4Q0 8 36 -4L33 -16Q0 -5 -31 -16Z" fill="url(#gold)" ${O}/></g>${star(-4, -40, 11, '#ffe27a')}${star(16, -72, 8, '#ffe27a')}${star(12, -28, 5, '#ffe27a')}${ball(39, -113, 7, '#ffd34d')}`, [-66, -132, 132, 154]],
  jester: [`<g filter="url(#w)"><path d="M-40 4C-46 -40 -64 -58 -78 -40C-74 -84 -30 -92 -12 -54L0 4Z" fill="url(#red)" ${O}/><path d="M40 4C46 -40 64 -58 78 -40C74 -84 30 -92 12 -54L0 4Z" fill="url(#teal)" ${O}/><path d="M-22 4C-30 -50 -12 -90 4 -112C10 -84 32 -50 22 4Z" fill="#ffd34d" ${O}/><path d="M-44 8Q0 18 44 8L42 -7Q0 3 -42 -7Z" fill="url(#vio)" ${O}/></g>${ball(-78, -38, 8, '#ffcf3f')}${ball(78, -38, 8, '#ffcf3f')}${ball(4, -116, 9, '#ffcf3f')}`, [-90, -130, 180, 150]],
  cowboy: [`<g filter="url(#w)"><path d="M-34 0C-40 -40 -30 -66 -14 -62C-6 -60 6 -60 14 -62C30 -66 40 -40 34 0Z" fill="#b9793f" ${O}/><path d="M-72 -16C-60 6 -34 12 0 12C34 12 60 6 72 -16C56 -12 40 -6 0 -6C-40 -6 -56 -12 -72 -16Z" fill="#c98a4c" ${O}/><path d="M-36 -8Q0 2 36 -8L36 -20Q0 -10 -36 -20Z" fill="url(#red)" ${O}/></g>${star(0, -30, 11, '#ffe27a')}`, [-78, -72, 156, 90]],
  sombrero: [`<g filter="url(#w)"><path d="M-30 -2C-30 -44 -14 -66 0 -66C14 -66 30 -44 30 -2Z" fill="url(#straw)" ${O}/><path d="M-82 -16C-62 14 62 14 82 -16C60 -6 30 -10 0 -10C-30 -10 -60 -6 -82 -16Z" fill="url(#straw)" ${O}/><path d="M-30 -10Q0 0 30 -10L29 -22Q0 -12 -29 -22Z" fill="url(#teal)" ${O}/></g>${[-62, -40, -16, 10, 34, 58].map((x, i) => `<circle cx="${x}" cy="${Math.round(4 - x * x / 420)}" r="4.5" fill="${['#e04a3e', '#4f9be0', '#3fae74'][i % 3]}" stroke="${INK}" stroke-width="1"/>`).join('')}`, [-88, -72, 176, 84]],
  chef: [`<g filter="url(#v)"><path d="M-36 -18C-66 -26 -60 -74 -30 -70C-22 -98 22 -98 30 -70C60 -74 66 -26 36 -18Z" fill="url(#white)" ${O}/><path d="M-36 4L-37 -24Q0 -14 37 -24L36 4Q0 14 -36 4Z" fill="url(#white)" ${O}/><path d="M-16 -30V-52M0 -28V-58M16 -30V-52" stroke="#b9c4d4" stroke-width="2" stroke-linecap="round"/></g>`, [-64, -98, 128, 110]]
};

/* ---------- the spinning top: a side is a square with a letter, the point under it is a triangle; in Israel the letters are nun, gimel, he, pe ---------- */
const side = (ch, c1, c2) => [`<g filter="url(#w)"><rect width="100" height="100" fill="${c1}"/><rect x="7" y="7" width="86" height="86" rx="9" fill="none" stroke="url(#gold)" stroke-width="5"/></g><rect x="1" y="1" width="98" height="98" fill="none" ${O}/><text x="50" y="76" font-size="76" font-weight="700" font-family="DejaVu Sans" text-anchor="middle" fill="#fff3c9" stroke="${c2}" stroke-width="5" paint-order="stroke">${ch}</text>`, [0, 0, 100, 100]];
const TOP = {
  'sev-0': side('נ', '#2f74d0', '#173f7c'), 'sev-1': side('ג', '#e0574a', '#87261f'), 'sev-2': side('ה', '#37a06a', '#175a38'), 'sev-3': side('פ', '#8a5fd0', '#472a80'),
  'sev-tip': [`<g filter="url(#w)"><path d="M0 0H100L50 70Z" fill="#c8702a"/><path d="M0 0H50L50 70Z" fill="#e0913f"/></g><path d="M0 0H100L50 70Z" fill="none" ${O}/>`, [-2, -2, 104, 74]],
  'sev-stem': [`<path d="M-7 2L-6 -34Q-9 -44 0 -45Q9 -44 6 -34L7 2Z" fill="url(#gold)" ${O}/><path d="M-2.500 -4L-2 -34" stroke="#fff6d0" stroke-width="2" stroke-linecap="round"/>`, [-11, -48, 22, 52]]
};

/* ---------- the flag of Israel for the hand, 82 x 104 like the other flag, held at the lower part of the stick ---------- */
const cloth = 'M7 7C24 0 36 14 52 9C64 5 72 8 79 6L79 58C70 61 62 57 50 62C36 67 24 54 7 60Z';
const wave = (y, h) => `M7 ${y}C24 ${y - 7} 36 ${y + 7} 52 ${y + 2}C64 ${y - 2} 72 ${y + 1} 79 ${y - 1}V${y - 1 + h}C72 ${y + 1 + h} 64 ${y - 2 + h} 52 ${y + 2 + h}C36 ${y + 7 + h} 24 ${y - 7 + h} 7 ${y + h}Z`;
const FLAG = [`<g filter="url(#v)"><path d="${cloth}" fill="#fdfdfb"/><path d="${wave(13, 7.500)}" fill="#0038b8"/><path d="${wave(46, 7.500)}" fill="#0038b8"/></g>${david(43, 34.500, 9.400, 2.300, '#0038b8')}<path d="${cloth}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M5 3V101" stroke="${INK}" stroke-width="5.600" stroke-linecap="round"/><path d="M5 3V101" stroke="#b98248" stroke-width="3" stroke-linecap="round"/><circle cx="5" cy="3.800" r="3.200" fill="url(#gold)" stroke="${INK}" stroke-width="1"/>`, [0, 0, 82, 104]];

(async () => {
  const b = await chromium.launch(), out = {};
  const shot = async (body, box, px, q) => {
    const p = await b.newPage({ viewport: { width: Math.ceil(box[2] * px), height: Math.ceil(box[3] * px) } });
    await p.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${box[2] * px}" height="${box[3] * px}" viewBox="${box.join(' ')}">${DEFS}${body}</svg>`);
    const png = await p.screenshot({ omitBackground: true });
    const src = await p.evaluate(async ([d, q]) => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q); }, ['data:image/png;base64,' + png.toString('base64'), q || .88]);
    await p.close(); return { png, src };
  };
  for (const [set, px] of [[TRAIN, 2.1], [HATS, 2], [TOP, 2]]) for (const n in set) {
    const r = await shot(set[n][0], set[n][1], n === 'i-wheel' ? 3 : px);
    out[set === HATS ? 'hat-' + n : n] = Object.assign({ src: r.src, box: set[n][1] }, /engine/.test(n) ? { holes: [[149, -120, 44, 40]] } : /car/.test(n) ? { holes: [[22, -110, 50, 48], [90, -110, 50, 48]] } : {});
    if (prev) fs.writeFileSync(path.join(prev, n + '.png'), r.png);
  }
  const file = path.join(ART, 'holidays.json'), had = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  if (!process.env.DRAFTS) Object.keys(had).forEach(n => { out[n] = had[n]; });
  if (had.fit) out.fit = had.fit;   /* where the costumes sit: tools/holiday_fit.py */
  fs.writeFileSync(file, JSON.stringify(out));
  const f = await shot(FLAG[0], FLAG[1], 3), hp = path.join(ART, 'hero.json'), text = fs.readFileSync(hp, 'utf8'), art = JSON.parse(text), M = art.meta, g = M.rg_rig.joints.hand_grip_far;
  if (process.env.DRAFTS || !art.data.rg_p_flag_il_f) art.data.rg_p_flag_il_f = [f.src];
  M.rg_p_flag_il = { w: 82, h: 104, ox: Math.round(g[0] - 5), oy: Math.round(g[1] - .84 * 104), L: 'f' };
  if (!M.rg_rig.props.some(p => p.id === 'flag_il')) M.rg_rig.props.push({ id: 'flag_il', name: 'Флаг Израиля', day: 1 });   /* day: comes only as a present, never out of a chest */
  fs.writeFileSync(hp, JSON.stringify(art) + (text.endsWith('\n') ? '\n' : ''));
  if (prev) fs.writeFileSync(path.join(prev, 'flag_il.png'), f.png);
  await b.close(); console.log(Object.keys(out).length, 'pictures,', Math.round(fs.statSync(file).size / 1024), 'KB');
})();
