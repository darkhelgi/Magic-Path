"""Where a Purim costume sits on every painted monster: finds the top of the head and the eyes in each of the three poses
and writes them into src/art/holidays.json as "fit".  python3 tools/holiday_fit.py [folder for preview sheets]   (numpy, Pillow, scipy)
fit[key + pose] = [x, y, width of the head, tilt in degrees, [[x, y, rx, ry] of every eye ...]], in pixels of the picture."""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'art')
mon = json.load(open(os.path.join(ART, 'monsters.json'), encoding='utf-8')); D = mon['data']
# set by hand where the picture is not read well: key + pose -> [x, y, width, tilt]
# by hand: the bosses, and two monsters whose round ears were taken for the head
HAND = {'m01s': [172, 52, 150, 0], 'm01b': [135, 62, 150, -4], 'm01c': [168, 54, 150, 3], 'm42s': [158, 55, 150, 0], 'm42b': [125, 75, 140, -8], 'm42c': [195, 58, 150, 5],
        'b_forests': [150, 84, 120, 8], 'b_forestb': [165, 112, 120, 6], 'b_forestc': [193, 78, 120, 10], 'b_caves': [140, 56, 92, 9], 'b_caveb': [134, 86, 92, 13], 'b_cavec': [226, 64, 92, 18],
        'b_mountains': [119, 64, 84, -4], 'b_mountainb': [90, 80, 84, -6], 'b_mountainc': [196, 48, 84, 4]}
MORE = {'b_mountains': [[244, 58, 84, 2], [375, 62, 84, 6]], 'b_mountainb': [[208, 76, 84, 0], [344, 78, 84, 6]], 'b_mountainc': [[322, 56, 84, 6], [450, 74, 84, 10]]}   # the other heads of the dragon
# the eyes are not read well in one of the poses: these wear only a hat
ONLY_HAT = ['m09', 'm12', 'm13', 'm16', 'm17', 'm20', 'm22', 'm26', 'm27', 'm32', 'm33', 'm36', 'm37', 'm39', 'm49']
COUNT = {}   # eyes of a monster, as in Monsters.def
for i in range(50): COUNT['m%02d' % i] = [1, 2, 3, 2, 1][i // 10]
def head(a, R=30):
    """horns, ears, sprouts and feelers are thin: an opening by a disc takes them off; what is left on top is the head"""
    core = nd.distance_transform_edt(np.pad(a, 40)) > R; o = (nd.distance_transform_edt(~core) < R)[40:-40, 40:-40]; ys, xs = np.where(o); top = ys.min()
    row = lambda d: np.where(o[min(top + d, o.shape[0] - 1)])[0]
    def run(d):
        r = row(d); cut = np.split(r, np.where(np.diff(r) > 1)[0] + 1); return max(cut, key=len)
    r = run(22); q = run(45)
    return [float(r.mean()), float(top + 12), float(min(len(q), 190)), 0.]
def eyes(p, n, tries=((222, 205, 175, 62, .2), (210, 190, 150, 75, .2), (200, 178, 140, 85, .14), (232, 218, 190, 52, .14))):
    """an eye is a white spot round a dark pupil: horns, teeth and bellies have nothing dark inside"""
    r, g, b, a = [p[..., k].astype(int) for k in range(4)]
    best = []
    for t in tries:
        q = spots(t, r, g, b, a)[:n]
        if len(q) == n: return sorted([[round(float(v), 1) for v in e[1:]] for e in q])
        for e in q:
            if all(np.hypot(e[1] - o[1], e[2] - o[2]) > .8 * max(o[3], e[3]) for o in best): best.append(e)
    return sorted([[round(float(v), 1) for v in e[1:]] for e in best[:n]])
def spots(t, r, g, b, a):
    white = (a > 200) & (r > t[0]) & (g > t[1]) & (b > t[2]) & (r - b < t[3]); dark = (a > 200) & (np.maximum(r, np.maximum(g, b)) < 130)
    lab, m = nd.label(nd.binary_opening(white, iterations=1)); out = []
    for i, s in enumerate(nd.find_objects(lab)):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if not (13 <= h <= 110 and 13 <= w <= 110 and .3 < h / w < 2.4): continue
        ry, rx = h / 2, w / 2; yy, xx = np.ogrid[:h, :w]; inside = ((yy - ry) / ry) ** 2 + ((xx - rx) / rx) ** 2 < .8
        part, hole = (lab[s] == i + 1)[inside].mean(), dark[s][inside].mean()
        if part < t[4] or hole < .08: continue
        out.append([w * h * (.3 + hole), s[1].start + rx, s[0].start + ry, rx, ry])
    out.sort(reverse=True)
    return out
fit, bad = {}, []
for k in COUNT:
    for s in 'sbc':
        p = np.array(Image.open(io.BytesIO(base64.b64decode(D[k + s][0].split(',')[1]))).convert('RGBA'))
        h = HAND.get(k + s) or head(p[..., 3] > 128, 46 if (int(k[2]) + int(k[1])) % 5 == 1 else 30); e = eyes(p, COUNT[k])
        if len(e) != COUNT[k] and k not in ONLY_HAT: bad.append((k + s, len(e), COUNT[k]))
        h = HAND.get(k + s, h)
        fit[k + s] = [round(v, 1) for v in h] + [[] if k in ONLY_HAT else e]
for k, v in HAND.items(): fit.setdefault(k, v + [[], MORE.get(k, [])])
print('eyes not found:', len(bad), bad)
f = os.path.join(ART, 'holidays.json'); H = json.load(open(f, encoding='utf-8')); H['fit'] = fit
json.dump(H, open(f, 'w', encoding='utf-8'), separators=(',', ':'))
if len(sys.argv) > 1:
    for s in 'sbc':
        S = Image.new('RGB', (2000, 1000), '#9db'); d = ImageDraw.Draw(S)
        for i, k in enumerate(COUNT):
            im = Image.open(io.BytesIO(base64.b64decode(D[k + s][0].split(',')[1]))).convert('RGBA'); z = 194 / max(im.size); im = im.resize((int(im.width * z), int(im.height * z)))
            x, y = i % 10 * 200, i // 10 * 200; S.paste(im, (x, y), im); q = fit[k + s]
            d.line([x + (q[0] - q[2] / 2) * z, y + q[1] * z, x + (q[0] + q[2] / 2) * z, y + q[1] * z], fill='red', width=3); d.line([x + q[0] * z, y + q[1] * z - 30, x + q[0] * z, y + q[1] * z], fill='red', width=2)
            for e in q[4]: d.ellipse([x + (e[0] - e[2]) * z, y + (e[1] - e[3]) * z, x + (e[0] + e[2]) * z, y + (e[1] + e[3]) * z], outline='magenta', width=2)
            d.text((x + 2, y + 2), k, fill='black')
        S.save(os.path.join(sys.argv[1], 'fit_%s.png' % s))
