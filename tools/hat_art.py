"""Hats by themselves (2.96). In the game a hat is painted together with the head that wears it, one picture per hairstyle,
so a tile or a chest could only show it on a face. This cuts each hat off one of those heads and puts it into
src/art/hero.json as r2_<boy|girl>_item_<hat>.

python3 tools/hat_art.py [sheet.png]   (needs pillow, numpy; the result may be run over again)"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'art', 'hero.json')
# head: the hairstyle that covers the hat least; edge: its lower edge from left to right, in pixels of that picture;
# under: the parts of the brim's underside that show; hole: the far edge of the brim, hidden by the head (start, bend, end)
HATS = {
    ('boy', 'hat_01'): dict(head='short_crop', edge=[(-2, 69), (3, 69.5), (20, 61.5), (35, 54.5), (47, 48), (55, 43), (62, 41), (75, 39.5), (90, 39.5), (104, 39.5), (110, 41), (117, 44.5), (122, 48.5), (124, 53), (180, 53)]),
    ('boy', 'hat_04'): dict(head='slicked_back', edge=[(-2, 101), (3, 99), (28, 94), (45, 86), (60, 77), (73, 66), (80, 62.5), (88, 60.5), (100, 59.5), (120, 59), (127, 57.5), (140, 57), (155, 56), (180, 53)],
        under=[[(-2, 98), (28, 93), (29, 103), (20, 108), (-2, 108)], [(144, 55), (170, 50), (168, 58), (158, 66), (148, 70)]], hole=[(18, 106.5), (92, 99), (156, 65)]),
    ('boy', 'hat_05'): dict(head='short_crop', edge=[(-2, 106), (5, 113), (10, 115), (17, 112.5), (22, 109), (30, 102), (40, 93), (50, 83), (58, 76.5), (70, 72.5), (85, 70), (103, 70), (112, 72.5), (121, 75), (130, 74)]),
    ('boy', 'hat_06'): dict(head='slicked_back', edge=[(-2, 109), (5, 105), (25, 95.5), (45, 86), (62, 78.5), (76, 73), (90, 68.5), (105, 66), (120, 63), (135, 60.5), (150, 57), (180, 57)],
        under=[[(-2, 107), (26, 94), (27, 110), (24, 116), (-2, 117)], [(149, 56), (180, 55), (174, 64), (162, 73), (151, 76)]], hole=[(14, 116), (96, 110), (158, 73)]),
    ('girl', 'hat_01'): dict(head='two_braids', edge=[(-2, 125), (3, 138), (8, 147), (13, 148), (20, 138), (32, 127), (47, 116), (62, 106.5), (78, 98.5), (95, 92.5), (112, 90), (125, 90.5), (135, 93), (140, 97), (150, 94)]),
    ('girl', 'hat_02'): dict(head='two_braids', edge=[(-2, 100), (22, 104.5), (24, 105), (27, 111), (31, 113.5), (40, 105), (55, 92.5), (72, 81), (90, 72), (110, 64.5), (130, 60), (142, 60), (151, 63.5), (160, 62)]),
    ('girl', 'hat_03'): dict(head='two_braids', edge=[(-2, 131), (3, 129), (15, 121), (38, 115), (43, 120), (47, 117), (55, 109.5), (60, 104), (80, 91), (100, 79.5), (120, 67), (135, 60.5), (150, 55.5), (165, 51), (210, 50)],
        under=[[(-2, 128), (38, 114), (37, 126), (39, 132), (20, 136), (-2, 135)], [(162, 51), (180, 46), (206, 46), (203, 56), (190, 72), (178, 79), (171, 66)]], hole=[(22, 135), (112, 121), (187, 73)]),
    ('girl', 'hat_04'): dict(head='two_braids', edge=[(-2, 142), (5, 138), (20, 134.5), (35, 129), (55, 117), (75, 105), (95, 94.5), (115, 84.5), (130, 77), (145, 71), (165, 67), (185, 65), (210, 66)],
        under=[[(-2, 139), (33, 129), (32, 140), (30, 146), (10, 150), (-2, 149)], [(160, 67), (206, 64), (202, 78), (190, 88), (176, 94), (171, 86)]], hole=[(18, 148), (112, 135), (186, 89)]),
}
K = 4   # everything is cut at four times the size, so the edges stay soft
def decode(v): return Image.open(io.BytesIO(base64.b64decode(''.join(v).split(',')[1]))).convert('RGBA')
def bend(a, b, c, n=40):
    """a smooth line from a to c, pulled towards b"""
    return [tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r for p, q, r in zip(a, b, c)) for t in np.linspace(0, 1, n)]
def up(points): return [(x * K, y * K) for x, y in points]
def cut(im, edge, under=(), hole=None):
    W, H = im.width * K, im.height * K
    big = im.convert('RGBa').resize((W, H), Image.LANCZOS).convert('RGBA')
    keep = Image.new('L', (W, H)); d = ImageDraw.Draw(keep)
    d.polygon(up([(-2, -2)] + edge + [(edge[-1][0], -2)]), fill=255)
    side = Image.new('L', (W, H))
    for u in under: ImageDraw.Draw(side).polygon(up(u), fill=255)
    out = Image.new('RGBA', (W, H))
    if hole:
        # the inside, where the head was: dark by the near edge, lighter towards the far one, in the colour of the brim's own underside
        px = np.array(big).reshape(-1, 4); m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(up(under[-1]), fill=255)
        q = px[(np.array(m).ravel() > 0) & (px[:, 3] > 250)][:, :3]; tone = np.median(q, axis=0)
        far = bend(*hole); shape = [p for p in edge if hole[0][0] - 2 <= p[0] <= hole[2][0] + 2] + far[::-1]
        m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon(up(shape), fill=255)
        near = Image.new('L', (W, H)); ImageDraw.Draw(near).line(up(edge), fill=255, width=16 * K)
        near = np.array(near.resize((W // 8, H // 8)).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC), np.float32) / 255
        rgb = tone * (0.94 - 0.42 * near[..., None])
        out = Image.fromarray(np.dstack([rgb, np.array(m)]).clip(0, 255).astype(np.uint8), 'RGBA')
        # the painted underside runs into the new inside without a seam
        x = np.arange(W) / K; l0, l1, r0, r1 = hole[0][0], max(q[0] for q in under[0]), min(q[0] for q in under[1]), hole[2][0]
        soft = np.maximum(np.clip((l1 - x) / max(l1 - l0, 1), 0, 1), np.clip((x - r0) / max(r1 - r0, 1), 0, 1)) * 255
        side = Image.fromarray(np.where(np.array(m) > 0, np.minimum(soft[None], np.array(side)), np.array(side)).astype(np.uint8))
        ImageDraw.Draw(out).line(up(far), fill=(92, 62, 36, 255), width=5, joint='curve')
    keep = ImageChops.lighter(keep, side)
    alpha = np.minimum(np.array(big.getchannel('A')), np.array(keep.filter(ImageFilter.GaussianBlur(1.6)))); big.putalpha(Image.fromarray(alpha))
    out.alpha_composite(big)
    # the thin sepia line of the other pictures along the cut
    line = Image.new('RGBA', (W, H)); ImageDraw.Draw(line).line(up([p for p in edge if not hole or hole[0][0] <= p[0] <= hole[2][0]]), fill=(92, 62, 36, 210), width=4, joint='curve')
    line.putalpha(Image.fromarray(np.minimum(np.array(line.getchannel('A')), np.array(out.getchannel('A').filter(ImageFilter.MaxFilter(3))))))
    out.alpha_composite(line)
    return out.crop(out.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
def main():
    text = open(ART, encoding='utf-8').read(); art = json.loads(text); shown = []
    for (who, hat), o in HATS.items():
        im = cut(decode(art['data']['r2_%s_hat_%s_%s_f' % (who, o['head'], hat)]), o['edge'], o.get('under', ()), o.get('hole'))
        im = im.convert('RGBa').resize((round(im.width / 2), round(im.height / 2)), Image.LANCZOS).convert('RGBA')   # twice the size it has on the head: a tile shows it large
        f = io.BytesIO(); im.save(f, 'WEBP', quality=88, method=6); key = 'r2_%s_item_%s' % (who, hat)
        art['data'][key + '_f'] = ['data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()]
        art['meta'][key] = {'w': im.width, 'h': im.height, 'L': 'f'}; shown.append(im); print(key, im.size, len(f.getvalue()) // 1024, 'KB')
    with open(ART, 'w', encoding='utf-8') as f: f.write(json.dumps(art, ensure_ascii=False, separators=(',', ':')) + ('\n' if text.endswith('\n') else ''))
    if len(sys.argv) > 1:
        S = Image.new('RGB', (1680, 640), '#eadfc4')
        for i, im in enumerate(shown): S.paste(im, (i % 4 * 420 + 10, i // 4 * 320 + 5), im)
        S.save(sys.argv[1])
main()
