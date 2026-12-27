"""Things for the hero's hand from Nano Banana sheets (2.96): cuts five things off each sheet and puts them into src/art/hero.json.
The sheets have a magenta background, a numbered yellow circle in each cell and blue crosses in the corners;
the blueprints and prompts are made by project-files chest-2.93/make_templates.py.

python3 tools/thing_art.py <folder with P7.jpeg ... P10.jpeg> [preview.png]   (needs pillow, numpy, scipy; may be run over again)"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'art', 'hero.json')
KEY = np.array([255, 0, 255], np.float32)
SHARP = 3   # the picture has three times the pixels it takes on the hero: a tile shows the thing large
# id, name, the size on the hero it must not outgrow (w, h), the held point (0..1 of the picture, from the left and from the top)
SHEETS = {
    'P7': [('drum', 'Барабан', 74, 100, .5, .02), ('guitar', 'Гитара', 58, 128, .5, .15), ('kite', 'Воздушный змей', 84, 150, .01, .985), ('top', 'Юла', 62, 74, .5, .09), ('flag', 'Флаг', 82, 104, .07, .84)],
    'P8': [('bucket', 'Ведро', 60, 84, .5, .02), ('shovel', 'Лопата', 40, 118, .5, .08), ('brush', 'Кисть', 30, 118, .5, .8), ('broom', 'Метла', 50, 160, .5, .42), ('hammer', 'Молоток', 56, 88, .5, .85)],
    'P9': [('mushroom', 'Гриб', 60, 74, .5, .82), ('rose', 'Роза', 54, 116, .5, .88), ('leaf', 'Кленовый лист', 76, 92, .46, .96), ('shell', 'Ракушка', 60, 92, .52, .05), ('pumpkin', 'Тыква', 74, 80, .5, .08)],
    'P10': [('cup', 'Кубок', 72, 92, .05, .2), ('mirror', 'Зеркало', 52, 106, .5, .88), ('clock', 'Часы', 64, 92, .5, .02), ('gift', 'Подарок', 64, 90, .5, .04), ('icecream', 'Мороженое', 46, 108, .5, .88)],
}
def load(path):
    """the sheet with the magenta taken out; the numbers and the corner crosses are wiped"""
    c = np.array(Image.open(path).convert('RGB'), np.float32); H, W = c.shape[:2]
    m = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]                 # 255 on the background, small or below 0 on a thing
    core = m > 170
    core[:round(H * .12)] = True                                     # nothing is painted beside the numbers
    for x in (0, W - 75): core[H - 75:, x:x + 75] = True
    zone = nd.binary_dilation(core | nd.binary_opening(m > 90, iterations=1), iterations=6) & ~core   # the edge: a mix of the thing and the background
    solid = ~core & ~zone; big = nd.binary_opening(solid, iterations=1)
    idx = nd.distance_transform_edt(~big, return_distances=False, return_indices=True)
    F = c[idx[0], idx[1]]; d = F - KEY; a = ((c - KEY) * d).sum(-1) / np.maximum((d * d).sum(-1), 1)
    a = np.clip((a - .06) / .86, 0, 1); a[core] = 0; a[solid] = 1
    f = np.where(a[..., None] > .02, (c - (1 - a[..., None]) * KEY) / np.maximum(a[..., None], .02), F)
    g = (f[..., 1] - (f[..., 0] + f[..., 2]) / 2) - (F[..., 1] - (F[..., 0] + F[..., 2]) / 2)
    f = f + g[..., None] * np.array([1 / 3, -2 / 3, 1 / 3], np.float32); f = np.where(zone[..., None], f, c)
    f[..., 1] = np.maximum(f[..., 1], np.minimum(f[..., 0], f[..., 2]) - 14)   # no thing is purple, so what is left of it is background
    return Image.fromarray(np.dstack([np.clip(f, 0, 255), a * 255]).astype(np.uint8))
def cells(im, n=5):
    """one picture per cell; a spot belongs to the cell its middle lies in"""
    px = np.array(im); a = px[..., 3] > 20; lab, top = nd.label(nd.binary_dilation(a, iterations=5)); own = [[] for _ in range(n)]
    for i, b in enumerate(nd.find_objects(lab)):
        if (a[b] & (lab[b] == i + 1)).sum() >= 60: own[int((b[1].start + b[1].stop) / 2 * n / im.width)].append(i + 1)
    out = []
    for o in own:
        lut = np.zeros(top + 1, bool); lut[o] = True; m = lut[lab]; ys, xs = np.where(m & a); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        q = px[b[1]:b[3], b[0]:b[2]].copy(); q[~m[b[1]:b[3], b[0]:b[2]]] = 0; out.append(Image.fromarray(q))
    return out
def main():
    text = open(ART, encoding='utf-8').read(); art = json.loads(text); M = art['meta']; props = M['rg_rig']['props']; grip = M['rg_rig']['joints']['hand_grip_far']; shown = []
    for sheet, things in SHEETS.items():
        for (id_, name, w, h, gx, gy), im in zip(things, cells(load(os.path.join(sys.argv[1], sheet + '.jpeg')))):
            if id_ == 'kite':   # the thread is thinner than the edge the magenta mixes into: it gets its own colour back
                q = np.array(im); q[round(im.height * .42):, :round(im.width * .44), :3] = (176, 150, 112); im = Image.fromarray(q)
            k = min(w / im.width, h / im.height); W, H = round(im.width * k), round(im.height * k)
            im = im.convert('RGBa').resize((W * SHARP, H * SHARP), Image.LANCZOS).convert('RGBA')
            f = io.BytesIO(); im.save(f, 'WEBP', quality=86, method=6); key = 'rg_p_' + id_
            art['data'][key + '_f'] = ['data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()]
            M[key] = {'w': W, 'h': H, 'ox': round(grip[0] - gx * W), 'oy': round(grip[1] - gy * H), 'L': 'f'}
            old = [p for p in props if p['id'] == id_]
            if old: old[0]['name'] = name
            else: props.append({'id': id_, 'name': name})
            shown.append(im); print(key, (W, H), len(f.getvalue()) // 1024, 'KB')
    with open(ART, 'w', encoding='utf-8') as f: f.write(json.dumps(art, ensure_ascii=False, separators=(',', ':')) + ('\n' if text.endswith('\n') else ''))
    if len(sys.argv) > 2:
        S = Image.new('RGB', (2700, 1000), '#cfe3d6')
        for i, im in enumerate(shown): S.paste(im, (i % 10 * 270 + 5, i // 10 * 500 + 5), im)
        S.save(sys.argv[2])
main()
