"""Картинки для мини-игры «Пазлы»: собирает их из живописи, которая уже есть в игре (сказки, лес, горы, пещера, монстрики).

    python tools/puzzle_art.py               -> src/art/puzzles.json
    python tools/puzzle_art.py <папка>       -> то же и картинки webp в папку, чтобы их посмотреть

Нужен Pillow. Каждая картинка 4:3. Виды: thing — один крупный предмет, scene — несколько героев, tale — сказка, map — сказочная карта.
Имя картинки хранится в записи ребёнка (чтобы не повторяться), поэтому имена не меняем, новые картинки только добавляем.
"""
import base64, io, json, math, os, random, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'src', 'art')
W, H = 1120, 840          # здесь рисуем
OUT = (880, 660)          # так сохраняем
CACHE, PACKS = {}, {}


def pack(name):
    if name not in PACKS:
        with open(os.path.join(ART, name + '.json'), encoding='utf-8') as f:
            PACKS[name] = json.load(f)
    return PACKS[name]


def art(name):
    """'tales/bear', 'forest/oak', 'monsters/m17s', 'lullaby/7'"""
    if name not in CACHE:
        p, k = name.split('/')
        d = pack(p)
        v = d[k] if p in ('tales', 'lullaby') else d['data'][k][0]
        src = v['src'] if isinstance(v, dict) else v
        im = Image.open(io.BytesIO(base64.b64decode(src.split(',')[1]))).convert('RGBA')
        CACHE[name] = im if p == 'lullaby' else im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())
    return CACHE[name]


def back(name, x=0.5, zoom=1.0, soft=0):
    """фон: кусок картины 4:3; x — откуда по ширине (0..1)"""
    im = art(name).convert('RGB')
    h = im.height / zoom
    w = h * W / H
    left, top = (im.width - w) * x, (im.height - h) * 0.7
    im = im.crop((round(left), round(top), round(left + w), round(top + h))).resize((W, H), Image.LANCZOS)
    return (im.filter(ImageFilter.GaussianBlur(soft)) if soft else im).convert('RGBA')


def put(c, name, x, foot, h, flip=False, shadow=True, turn=0):
    """x — середина, foot — где стоит, h — высота"""
    im = art(name)
    im = im.resize((max(1, round(im.width * h / im.height)), round(h)), Image.LANCZOS)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if turn:
        im = im.rotate(turn, Image.BICUBIC, expand=True)
    if shadow:
        s = Image.new('L', (W // 4, H // 4), 0)
        rw = im.width * 0.42
        ImageDraw.Draw(s).ellipse([(x - rw) / 4, (foot - h * 0.045) / 4, (x + rw) / 4, (foot + h * 0.03) / 4], fill=95)
        s = s.filter(ImageFilter.GaussianBlur(3)).resize((W, H))
        c.paste(Image.new('RGBA', (W, H), (30, 45, 20, 255)), (0, 0), s)
    c.paste(im, (round(x - im.width / 2), round(foot - im.height)), im)


def compose(bg, items, **kw):
    c = back(*bg) if isinstance(bg, tuple) else back(bg)
    for it in items:
        put(c, *it[:4], **(it[4] if len(it) > 4 else {}))
    return c


def tale(name, x):
    im = art('lullaby/' + name).convert('RGB')
    w = im.height * W / H
    left = (im.width - w) * x
    return im.crop((round(left), 0, round(left + w), im.height)).resize((W, H), Image.LANCZOS).convert('RGBA')


# ---------- сказочная карта: старая бумага, земли, дорога точками и сундук ----------
def cloud_noise(seed, cell):
    r = random.Random(seed)
    s = Image.new('L', (W // cell + 2, H // cell + 2))
    s.putdata([r.randrange(256) for _ in range(s.width * s.height)])
    return s.resize((W, H), Image.BICUBIC)


def paper(seed):
    c = Image.new('RGB', (W, H), (240, 218, 170))
    for cell, dark, k in ((160, (222, 190, 132), 0.55), (40, (228, 200, 146), 0.35), (6, (206, 172, 116), 0.16)):
        c = Image.composite(Image.new('RGB', (W, H), dark), c, cloud_noise(seed + cell, cell).point(lambda v, k=k: int(v * k)))
    edge = Image.new('L', (W, H), 255)
    ImageDraw.Draw(edge).rounded_rectangle([46, 46, W - 46, H - 46], 60, fill=0)
    edge = edge.filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * 0.62))
    c = Image.composite(Image.new('RGB', (W, H), (160, 108, 52)), c, edge)
    return c.convert('RGBA')


def land(c, pts, fill, seed, texture=None, ink=(120, 84, 40)):
    """пятно земли или воды с неровным берегом; pts — углы"""
    r = random.Random(seed)
    m = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(m)
    n, out = len(pts), []
    for i in range(n):                      # сглаживание Катмулла — Рома
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        for s in range(14):
            t = s / 14
            out.append(tuple(0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t +
                                    (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) + r.uniform(-2.5, 2.5) for a in (0, 1)))
    d.polygon(out, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(1.6))
    body = Image.new('RGB', (W, H), fill)
    if texture:
        tex = art(texture).convert('RGB').resize((280, 280), Image.LANCZOS)
        tile = Image.new('RGB', (W, H))
        for x in range(0, W, 280):
            for y in range(0, H, 280):
                tile.paste(tex, (x, y))
        body = Image.blend(body, tile, 0.5)
    rim = ImageChops.subtract(m, m.filter(ImageFilter.GaussianBlur(16)))
    body = Image.composite(Image.new('RGB', (W, H), tuple(int(v * 0.72) for v in fill)), body, rim)
    c.paste(body, (0, 0), m.point(lambda v: int(v * 0.86)))
    ImageDraw.Draw(c).line(out + out[:1], fill=ink + (255,), width=5, joint='curve')


def road(c, pts):
    """дорога красными чёрточками по гладкой линии"""
    line = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for s in range(60):
            t = s / 60
            line.append(tuple(0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t +
                                     (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    d, run, dash = ImageDraw.Draw(c), 0, []
    for a, b in zip(line, line[1:]):
        run += math.dist(a, b)
        if run % 46 < 27:
            dash.append(b)
        elif dash:
            stroke(d, dash)
            dash = []
    if dash:
        stroke(d, dash)


def stroke(d, pts):
    for w, col in ((17, (255, 244, 214, 255)), (11, (196, 48, 36, 255))):
        if len(pts) > 1:
            d.line(pts, fill=col, width=w, joint='curve')
        for p in (pts[0], pts[-1]):
            d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=col)


def compass(c, x, y, r):
    s = Image.new('RGBA', (r * 8, r * 8))
    d, m = ImageDraw.Draw(s), r * 4
    ink = (112, 70, 28, 255)
    d.ellipse([m - r * 2.9, m - r * 2.9, m + r * 2.9, m + r * 2.9], fill=(250, 232, 190, 255), outline=ink, width=r // 5)
    for k in range(8):
        a, ln = math.pi * k / 4, r * (3.7 if k % 2 == 0 else 2.3)
        tip = (m + ln * math.sin(a), m - ln * math.cos(a))
        for sgn, col in ((-1, (196, 48, 36, 255) if k == 0 else (212, 150, 58, 255)), (1, (150, 32, 26, 255) if k == 0 else (150, 98, 36, 255))):
            b = a + sgn * math.pi / 4
            d.polygon([(m, m), (m + r * 0.8 * math.sin(b), m - r * 0.8 * math.cos(b)), tip], fill=col, outline=ink)
    s = s.resize((r * 2, r * 2), Image.LANCZOS)
    c.paste(s, (x - r, y - r), s)


def cross(c, x, y, r):
    d = ImageDraw.Draw(c)
    for w, col in ((r * 0.75, (255, 244, 214, 255)), (r * 0.48, (196, 48, 36, 255))):
        for sg in (-1, 1):
            d.line([(x - r, y - sg * r * 0.8), (x + r, y + sg * r * 0.8)], fill=col, width=round(w))


def items(c, *a):
    for it in sorted(a, key=lambda q: q[2]):
        put(c, *it[:4], **(it[4] if len(it) > 4 else {}))


def map_forest():
    c = paper(1)
    land(c, [(90, 130), (330, 80), (600, 110), (690, 260), (560, 400), (300, 420), (110, 330)], (150, 188, 92), 1, 'mountain/m_tex_meadow')
    land(c, [(700, 480), (860, 420), (1030, 470), (1050, 620), (930, 740), (740, 720), (650, 600)], (112, 184, 214), 2)
    land(c, [(100, 520), (300, 480), (500, 540), (560, 680), (420, 780), (180, 760), (80, 650)], (226, 196, 112), 3)
    road(c, [(200, 690), (380, 600), (560, 480), (400, 300), (620, 210), (840, 250), (930, 330)])
    items(c, ('mountain/hut', 190, 720, 170), ('forest/oak', 180, 300, 190), ('forest/fir', 300, 230, 150), ('forest/maple_1', 330, 400, 150), ('forest/fir_wide', 500, 210, 120),
          ('forest/cherry', 560, 390, 130), ('tales/boat', 850, 590, 42, dict(shadow=False)), ('tales/lily', 960, 680, 70, dict(shadow=False)), ('forest/mush', 430, 740, 100), ('forest/chest', 940, 350, 150), ('forest/bird', 790, 170, 110, dict(shadow=False)))
    compass(c, 590, 745, 62)
    return c


def map_mountain():
    c = paper(2)
    land(c, [(380, 90), (640, 60), (960, 90), (1040, 260), (900, 400), (620, 380), (400, 280)], (232, 240, 248), 4, 'mountain/m_tex_snow')
    land(c, [(80, 420), (300, 360), (500, 450), (540, 640), (400, 770), (150, 760), (70, 600)], (156, 190, 96), 5, 'mountain/m_tex_meadow')
    land(c, [(660, 520), (880, 470), (1050, 540), (1050, 720), (880, 780), (680, 740)], (190, 170, 146), 6, 'mountain/m_tex_rock')
    road(c, [(230, 560), (420, 640), (600, 570), (560, 400), (740, 300), (900, 420), (860, 640)])
    items(c, ('tales/house', 210, 560, 190), ('mountain/snowfir_1', 480, 250, 160), ('mountain/snowfir_2', 940, 250, 140), ('mountain/yeti_stand', 800, 270, 190), ('mountain/ibex_stand', 980, 640, 150),
          ('mountain/bridge', 560, 520, 90), ('mountain/flagpole', 630, 230, 150), ('forest/fir', 150, 740, 150), ('mountain/marmot_stand', 370, 760, 120), ('cave/chest', 850, 740, 140), ('mountain/cairn_1', 720, 690, 110))
    compass(c, 190, 200, 78)
    return c


def map_island():
    c = paper(3)
    land(c, [(60, 100), (400, 60), (800, 70), (1060, 120), (1070, 460), (1040, 740), (700, 790), (300, 780), (70, 720), (50, 400)], (122, 192, 220), 7)
    land(c, [(180, 260), (360, 170), (540, 230), (560, 400), (420, 500), (230, 460)], (160, 194, 98), 8, 'mountain/m_tex_meadow')
    land(c, [(690, 470), (860, 400), (1000, 490), (970, 660), (800, 710), (670, 620)], (228, 198, 118), 9)
    land(c, [(720, 150), (880, 120), (990, 200), (930, 310), (770, 300)], (188, 168, 196), 10)
    land(c, [(180, 600), (320, 560), (450, 620), (400, 720), (230, 720)], (160, 194, 98), 11, 'mountain/m_tex_meadow')
    road(c, [(330, 650), (260, 480), (420, 330), (640, 300), (830, 250), (900, 420), (840, 590)])
    items(c, ('tales/hill', 330, 420, 170), ('forest/apple_1', 480, 330, 130), ('cave/crystal_violet', 800, 260, 130), ('cave/crystal_teal', 920, 270, 100), ('forest/willow_1', 740, 590, 140), ('tales/frog', 290, 690, 110),
          ('tales/boat', 570, 560, 50, dict(shadow=False, turn=4)), ('tales/lily', 590, 700, 80, dict(shadow=False)), ('forest/chest', 860, 660, 130), ('forest/cloud', 600, 170, 80, dict(shadow=False)))
    compass(c, 150, 170, 66)
    return c


def map_cave():
    c = paper(4)
    land(c, [(90, 110), (380, 80), (560, 170), (540, 370), (330, 430), (110, 360)], (160, 194, 98), 12, 'mountain/m_tex_meadow')
    land(c, [(640, 130), (880, 80), (1050, 190), (1040, 420), (840, 470), (650, 370)], (170, 140, 186), 13)
    land(c, [(130, 560), (420, 510), (720, 560), (1010, 560), (1030, 720), (760, 780), (380, 780), (120, 730)], (222, 188, 112), 14)
    road(c, [(260, 300), (440, 400), (600, 300), (800, 400), (940, 520), (740, 640), (480, 660)])
    items(c, ('forest/hollow', 240, 320, 200), ('forest/fir_wide', 430, 260, 130), ('forest/bush_berry', 440, 370, 80), ('cave/crystal_pink', 760, 250, 140), ('cave/gmush_teal', 930, 260, 130),
          ('cave/crystal_blue', 880, 400, 130), ('cave/fossil', 980, 700, 100), ('mountain/cairn_2', 240, 720, 150), ('tales/lamp', 640, 760, 190), ('forest/stump_1', 830, 740, 110), ('cave/chest', 420, 740, 150))
    compass(c, 590, 480, 58)
    return c


FLAT = dict(shadow=False)
FL = dict(flip=True)
PICTURES = [
    # один крупный предмет или герой: первые пазлы, 3–5 частей
    ('ladybug', 'thing', lambda: compose(('tales/bg', .5, 1.5, 3), [('forest/flower', 120, 480, 330), ('mountain/aflower_lilac', 1010, 470, 260), ('tales/bug', 560, 720, 500)])),
    ('house', 'thing', lambda: compose(('tales/hill7', .3, 1, 2), [('forest/fir', 130, 640, 520), ('forest/birch_double', 1010, 650, 520), ('tales/house', 560, 760, 600)])),
    ('hedgehog', 'thing', lambda: compose(('tales/grove8', .5, 1.2, 3), [('tales/maple', 150, 260, 190, dict(shadow=False, turn=20)), ('tales/maple', 960, 230, 160, dict(shadow=False, turn=-30)), ('tales/hogZ', 560, 750, 510)])),
    ('mushroom', 'thing', lambda: compose(('tales/bg', .1, 1.3, 3), [('forest/fern_1', 180, 760, 270), ('forest/blueberry', 950, 770, 250), ('tales/mush', 560, 790, 740)])),
    ('owl', 'thing', lambda: compose(('tales/oak9', .1, 1.2, 3), [('tales/owl', 560, 770, 700)])),
    ('squirrel', 'thing', lambda: compose(('tales/grove8', .2, 1.2, 3), [('tales/squir', 530, 780, 700), ('forest/hazel', 980, 790, 240)])),
    ('boot', 'thing', lambda: compose(('tales/wet6', .6, 1.2, 3), [('tales/boot', 560, 760, 620)])),
    ('basket', 'thing', lambda: compose(('tales/bg', .8, 1.3, 3), [('forest/mush', 455, 500, 270), ('forest/mush', 665, 490, 300, FL), ('tales/basket', 560, 790, 740), ('forest/mush', 140, 790, 220), ('mountain/aflower_yellow', 990, 790, 230)])),
    ('chest', 'thing', lambda: compose(('tales/oak9', .7, 1.2, 3), [('forest/fern_1', 170, 640, 280), ('forest/fern_1', 960, 640, 280, FL), ('forest/chest', 560, 770, 640)])),
    ('butterfly', 'thing', lambda: compose(('tales/meadow', .8, 1.4, 3), [('forest/flower', 180, 800, 480), ('forest/butterfly', 640, 760, 700, FLAT)])),
    ('bird', 'thing', lambda: compose(('tales/hill7', .9, 1.2, 3), [('forest/bird', 560, 740, 680, FLAT)])),
    ('frog', 'thing', lambda: compose(('tales/reeds0', .4, 1.2, 3), [('tales/lily', 150, 800, 260), ('tales/lily', 990, 760, 220), ('tales/frog', 560, 790, 700)])),
    ('monster-star', 'thing', lambda: compose(('tales/meadow', .3, 1.3, 3), [('monsters/m17s', 560, 780, 710)])),
    ('stove', 'thing', lambda: compose(('tales/bg', .6, 1.3, 3), [('forest/bush_flower', 130, 740, 230), ('forest/bush_flower', 1000, 740, 230), ('tales/oven', 560, 780, 730)])),
    # несколько героев: 5–8 частей
    ('tea', 'scene', lambda: compose(('tales/bg', .5), [('tales/gran', 230, 720, 430), ('tales/hare', 900, 720, 460), ('tales/tea', 570, 790, 330)])),
    ('friends', 'scene', lambda: compose(('tales/oak9', .3), [('tales/bear', 220, 740, 560), ('tales/squir', 900, 740, 420, FL), ('tales/mouse', 560, 790, 380)])),
    ('concert', 'scene', lambda: compose(('tales/grove8', .5), [('tales/stump', 260, 790, 230), ('tales/hopper', 260, 640, 470), ('tales/beetle', 620, 780, 400), ('tales/fly', 910, 560, 330, FLAT)])),
    ('bees', 'scene', lambda: compose(('tales/meadow', .6), [('forest/oak', 200, 740, 720), ('tales/hive', 330, 440, 260, FLAT), ('tales/bee', 640, 460, 300, FLAT), ('tales/bee', 920, 330, 220, dict(shadow=False, flip=True)), ('forest/wildrose', 800, 780, 300)])),
    ('ants', 'scene', lambda: compose(('tales/bg', .2), [('tales/hill', 330, 640, 420), ('tales/mama', 720, 740, 450), ('tales/ant', 960, 790, 370), ('tales/ant4', 480, 800, 300)])),
    ('monsters', 'scene', lambda: compose(('tales/hill7', .6), [('monsters/m10s', 230, 720, 400), ('monsters/m31s', 880, 710, 400), ('monsters/m27s', 560, 800, 420)])),
    ('mountain-friends', 'scene', lambda: compose(('tales/pond', .5), [('mountain/rock_big_3', 250, 620, 320), ('mountain/ibex_jump', 330, 400, 330, FLAT), ('mountain/yeti_stand', 860, 740, 520), ('mountain/marmot_stand', 560, 790, 270)])),
    ('digits', 'scene', lambda: compose(('tales/reeds0', .7), [('tales/one3', 210, 760, 620), ('tales/two3', 560, 780, 620), ('tales/moss3', 900, 760, 620)])),
    ('mice', 'scene', lambda: compose(('tales/oak9', .9), [('forest/mush', 190, 640, 470), ('tales/mouse8', 470, 740, 440), ('tales/mouse', 760, 780, 420), ('tales/basket', 1000, 800, 260)])),
    # сказки и карты: 7–10 частей
    ('tale-kittens', 'tale', lambda: tale('4', .22)),
    ('tale-glove', 'tale', lambda: compose(('tales/grove8', .8), [('tales/glove', 560, 700, 620), ('tales/mouse', 270, 780, 330), ('tales/frog', 880, 780, 330), ('forest/fir_wide', 60, 560, 330), ('tales/owl', 960, 330, 250, FLAT)])),
    ('tale-boat', 'tale', lambda: compose(('tales/brook', .4), [('tales/hare', 330, 640, 330, FLAT), ('tales/hog', 560, 640, 320, FLAT), ('tales/frog', 790, 640, 270, FLAT), ('tales/boat', 560, 720, 165, FLAT), ('forest/bird', 900, 260, 190, FLAT), ('tales/lily', 170, 810, 170, FLAT)])),
    ('tale-cave', 'tale', lambda: compose(('cave/c_l1_violet', .3), [('cave/crystal_blue', 180, 620, 380), ('cave/crystal_pink', 960, 560, 330), ('cave/gmush_yellow', 330, 790, 270), ('cave/gmush_teal', 1000, 800, 300), ('mountain/wolf_howl', 740, 740, 400), ('monsters/m31s', 520, 700, 340), ('cave/stalact_3', 300, 250, 250, FLAT), ('cave/stalact_1', 820, 190, 190, FLAT)])),
    ('map-forest', 'map', map_forest),
    ('map-mountain', 'map', map_mountain),
    ('map-island', 'map', map_island),
    ('map-cave', 'map', map_cave),
]


def main():
    show = sys.argv[1] if len(sys.argv) > 1 else ''
    if show:
        os.makedirs(show, exist_ok=True)
    out = []
    for name, kind, draw in PICTURES:
        im = draw().convert('RGB').resize(OUT, Image.LANCZOS)
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=80, method=5)
        if show:
            with open(os.path.join(show, name + '.webp'), 'wb') as f:
                f.write(b.getvalue())
        out.append({'id': name, 'kind': kind, 'src': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode('ascii')})
    text = json.dumps(out, separators=(',', ':'))
    with open(os.path.join(ART, 'puzzles.json'), 'w', encoding='utf-8', newline='') as f:
        f.write(text)
    print('%d картинок, %.1f МБ' % (len(out), len(text) / 1e6))


if __name__ == '__main__':
    main()
