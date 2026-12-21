# 写真風の画像（星空・月・山並み・星の軌跡など）を作る。素材はすべて自前で描画。
# 使い方: python make_photos.py → assets/img/*.jpg
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

here = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(here, 'assets', 'img'); os.makedirs(OUT, exist_ok=True)
MIN = 'C:/Windows/Fonts/BIZ-UDMinchoM.ttc'
KIN = (214, 178, 104)

def noise(w, h, seed, octaves=5, start=2):
    """なめらかなノイズ（雲や天の川のもや用）"""
    rng = np.random.default_rng(seed); acc = np.zeros((h, w)); amp = 1.0; tot = 0
    for o in range(octaves):
        s = 2 ** (start + octaves - 1 - o)
        g = rng.random((h // s + 2, w // s + 2))
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((w + s * 2, h + s * 2), Image.BICUBIC)
        acc += np.asarray(im, dtype=float)[:h, :w] / 255 * amp; tot += amp; amp *= 0.55
    return acc / tot

def sky(w, h, seed, top=(6, 10, 28), bot=(28, 44, 82), band=0.8, band_angle=-0.35, band_pos=0.45, glow=(60, 70, 120)):
    y = np.linspace(0, 1, h)[:, None]; x = np.linspace(0, 1, w)[None, :]
    img = np.zeros((h, w, 3))
    for c in range(3): img[..., c] = top[c] + (bot[c] - top[c]) * y ** 1.6
    # 天の川（斜めの帯＋もや）
    n = noise(w, h, seed, 5, 4); n2 = noise(w, h, seed + 7, 5, 3)
    d = (y - band_pos - (x - 0.5) * math.tan(band_angle)) * (h / w * 2.2)
    bandm = np.exp(-(d / 0.18) ** 2) * band
    milky = np.clip(bandm * (0.55 * n + 0.6 * n2 - 0.35), 0, 1)
    dust = np.clip(bandm * (n2 - 0.55) * 1.6, 0, 1)   # 暗い筋
    for c, col in enumerate((150, 160, 205)): img[..., c] += milky * col
    for c, col in enumerate((190, 150, 160)): img[..., c] += np.clip(bandm * (n - 0.5), 0, 1) * col * 0.5
    img *= (1 - dust[..., None] * 0.6)
    # 地平線の光
    for c in range(3): img[..., c] += glow[c] * np.clip((y - 0.55) / 0.45, 0, 1) ** 2
    rng = np.random.default_rng(seed + 1)
    # 星（明るさ分布はべき乗、天の川に多め）
    nstar = int(w * h / 260)
    sx = rng.random(nstar) * w; sy = rng.random(nstar) * h
    keep = rng.random(nstar) < 0.35 + 0.65 * bandm[np.clip(sy.astype(int), 0, h - 1), np.clip(sx.astype(int), 0, w - 1)] + 0.25
    sx, sy = sx[keep], sy[keep]
    br = rng.random(len(sx)) ** 6
    star = np.zeros((h, w)); ix = np.clip(sx.astype(int), 0, w - 1); iy = np.clip(sy.astype(int), 0, h - 1)
    np.add.at(star, (iy, ix), 0.25 + br * 2.5)
    st = Image.fromarray(np.clip(star * 255, 0, 255).astype(np.uint8))
    halo = np.asarray(st.filter(ImageFilter.GaussianBlur(1.6)), dtype=float) / 255 * 3
    core = np.asarray(st.filter(ImageFilter.GaussianBlur(0.5)), dtype=float) / 255
    tint = rng.random(3) * 0  # 色温度は星ごとに
    starimg = np.zeros((h, w, 3))
    tcol = np.where(rng.random(len(sx)) < 0.3, 1, 0)
    for c, (a, b) in enumerate(((255, 255), (245, 225), (255, 190))): starimg[..., c] = (core + halo) * a
    img += starimg
    # 明るい星に光芒
    bright = np.argsort(br)[-max(6, len(br) // 600):]
    return np.clip(img, 0, 255), [(sx[i], sy[i], br[i]) for i in bright]

def to_im(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def flare(im, pts, size=9):
    d = ImageDraw.Draw(im, 'RGBA')
    for x, y, b in pts:
        r = size * (0.5 + b)
        for k in range(int(r)):
            a = int(90 * (1 - k / r) ** 2)
            d.line([(x - k, y), (x + k, y)], fill=(255, 255, 255, a)); d.line([(x, y - k), (x, y + k)], fill=(255, 255, 255, a))
        d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(255, 255, 255, 230))

def ridge(w, h, seed, base, rough, color, im):
    rng = np.random.default_rng(seed); xs = np.arange(w)
    yy = np.full(w, base, dtype=float); amp = rough
    for f in (1.3, 3.1, 7.7, 19, 41):
        ph = rng.random() * 6.28; yy += np.sin(xs / w * f * 6.28 + ph) * amp; amp *= 0.5
        d = ImageDraw.Draw(im)
    d.polygon([(0, h)] + [(int(x), int(y)) for x, y in zip(xs, yy)] + [(w, h)], fill=color)
    return yy

def moon(im, cx, cy, r, phase=0.0, seed=3):
    """月（模様つき）。phase>0 で欠け"""
    w, h = im.size; glow = Image.new('L', (w, h), 0); dg = ImageDraw.Draw(glow)
    dg.ellipse([cx - r * 3, cy - r * 3, cx + r * 3, cy + r * 3], fill=70); glow = glow.filter(ImageFilter.GaussianBlur(r * 1.4))
    im.paste((235, 228, 205), (0, 0), glow)
    S = int(r * 2); n = noise(S, S, seed, 3, 2); n2 = noise(S, S, seed + 4, 3, 3)
    yy, xx = np.mgrid[0:S, 0:S]; dd = np.hypot(xx - r, yy - r) / r
    shade = 0.82 + 0.25 * (n - 0.5) - 0.28 * np.clip(n2 - 0.52, 0, 1) * 3
    limb = np.sqrt(np.clip(1 - dd ** 2, 0, 1)) ** 0.35
    a = np.zeros((S, S, 3))
    for c, col in enumerate((250, 244, 222)): a[..., c] = col * shade * (0.75 + 0.25 * limb)
    mask = (dd < 1).astype(float)
    if phase:
        tx = (xx - r) / r; ty = (yy - r) / r
        term = np.sqrt(np.clip(1 - ty ** 2, 0, 1)) * (1 - 2 * phase)
        mask *= np.clip((tx - term) * r * 0.8, 0, 1)
    mk = Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    im.paste(to_im(a), (int(cx - r), int(cy - r)), mk)

def save(im, name, q=84):
    im.convert('RGB').save(os.path.join(OUT, name), quality=q, optimize=True, progressive=True)
    print(name, os.path.getsize(os.path.join(OUT, name)) // 1024, 'KB')

def gold_text(im, xy, s, size, alpha=170, anchor='mm'):
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text(xy, s, font=ImageFont.truetype(MIN, size), fill=KIN + (alpha,), anchor=anchor)
    g = lay.filter(ImageFilter.GaussianBlur(size / 14))
    im.alpha_composite(g); im.alpha_composite(lay)

# ---------- トップ：山並みと月と天の川 ----------
W, H = 1800, 760
a, br = sky(W, H, 11, band=1.0, band_angle=-0.5, band_pos=0.42, glow=(80, 70, 110))
im = to_im(a).convert('RGBA'); flare(im, br[-14:], 10)
moon(im, 1420, 190, 58, phase=0.0, seed=5)
ridge(W, H, 21, 560, 70, (24, 30, 52), im)
ridge(W, H, 22, 620, 50, (14, 18, 34), im)
ridge(W, H, 23, 690, 30, (6, 8, 16), im)
# 湖面のもや
fog = Image.new('L', (W, H), 0); ImageDraw.Draw(fog).rectangle([0, 600, W, 700], fill=60); fog = fog.filter(ImageFilter.GaussianBlur(40))
im.paste((150, 160, 200), (0, 0), fog)
save(im, 'hero.jpg')

# ---------- 背景用の星空（暗め、繰り返し） ----------
a, br = sky(1400, 1400, 31, top=(7, 11, 26), bot=(10, 16, 36), band=0.45, band_angle=0.6, band_pos=0.5, glow=(0, 0, 0))
save(to_im(a * 0.85), 'bg.jpg', 78)

# ---------- 術ごとの見出し画像 1200x360 ----------
BW, BH = 1200, 360
def banner(seed, **kw):
    a, br = sky(BW, BH, seed, **kw); im = to_im(a).convert('RGBA'); flare(im, br[-6:], 7); return im

# 西洋占星術：黄道十二宮の輪
im = banner(41, band_angle=-0.2)
d = ImageDraw.Draw(im, 'RGBA'); cx, cy, R = 900, 180, 150
for rr, wd in ((R, 2), (R - 34, 1), (R - 38, 1)): d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=KIN + (170,), width=wd)
f = ImageFont.truetype('C:/Windows/Fonts/seguisym.ttf', 24)
for i in range(12):
    t = math.radians(i * 30); d.line([(cx + (R - 34) * math.cos(t), cy + (R - 34) * math.sin(t)), (cx + R * math.cos(t), cy + R * math.sin(t))], fill=KIN + (150,), width=1)
    t2 = math.radians(i * 30 + 15); d.text((cx + (R - 17) * math.cos(t2), cy + (R - 17) * math.sin(t2)), chr(0x2648 + i), font=f, fill=KIN + (220,), anchor='mm')
moon(im, 900, 180, 30, phase=0.0, seed=9)
save(im, 'west.jpg')

# 四柱推命：干支の文字が星空に浮かぶ
im = banner(42, band_angle=0.3, band_pos=0.5)
for i, s in enumerate('甲乙丙丁戊己庚辛壬癸'):
    gold_text(im, (560 + (i % 5) * 120, 110 + (i // 5) * 140), s, 64, 120 + (i * 37) % 90)
save(im, 'shichu.jpg')

# 算命学：人体星図の形の星座
im = banner(43, band_angle=-0.6, band_pos=0.6)
d = ImageDraw.Draw(im, 'RGBA'); P = {'n': (880, 60), 'w': (760, 180), 'c': (880, 180), 'e': (1000, 180), 's': (880, 300), 'a': (1000, 70), 'b': (760, 300), 'd': (1000, 300)}
for a1, b1 in (('n', 'c'), ('w', 'c'), ('c', 'e'), ('c', 's'), ('n', 'a'), ('s', 'b'), ('s', 'd')): d.line([P[a1], P[b1]], fill=KIN + (130,), width=2)
flare(im, [(x, y, 0.9) for x, y in P.values()], 12)
save(im, 'sanmei.jpg')

# 九星気学：魔方陣（洛書）
im = banner(44, band_angle=0.1, band_pos=0.35)
d = ImageDraw.Draw(im, 'RGBA'); g = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]; x0, y0, s = 760, 40, 94
for r in range(3):
    for c in range(3):
        d.rectangle([x0 + c * s, y0 + r * s, x0 + (c + 1) * s - 6, y0 + (r + 1) * s - 6], outline=KIN + (150,), width=2)
        gold_text(im, (x0 + c * s + s / 2 - 3, y0 + r * s + s / 2 - 3), '一二三四五六七八九'[g[r][c] - 1], 48, 200)
save(im, 'kyusei.jpg')

# 紫微斗数：北極星をめぐる星の軌跡
a, _ = sky(BW, BH, 45, band=0.3)
im = to_im(a * 0.7).convert('RGBA'); rng = np.random.default_rng(5); px, py = 880, 150
lay = Image.new('RGBA', (BW, BH), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
for k in range(900):
    rr = rng.random() ** 0.8 * 1100 + 4; t0 = rng.random() * 360; L = 38
    b = int(40 + rng.random() ** 3 * 215); col = rng.choice([(255, 255, 255), (255, 225, 190), (200, 215, 255)])
    d.arc([px - rr, py - rr, px + rr, py + rr], t0, t0 + L, fill=tuple(col) + (b,), width=1 if rng.random() < .8 else 2)
im.alpha_composite(lay); flare(im, [(px, py, 1.0)], 14)
ridge(BW, BH, 46, 320, 18, (5, 7, 14), im)
save(im, 'shibi.jpg')

# 宿曜：三日月と月の通り道（27の宿）
im = banner(47, band_angle=0.4, band_pos=0.3)
d = ImageDraw.Draw(im, 'RGBA')
pts = [(520 + i * 25, 250 - 110 * math.sin(i / 26 * math.pi)) for i in range(27)]
d.line(pts, fill=KIN + (90,), width=1)
for x, y in pts: d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=KIN + (230,))
moon(im, 860, 120, 46, phase=0.72, seed=12)
save(im, 'sukuyo.jpg')

# 数秘術：光る数字
im = banner(48, band_angle=-0.1, band_pos=0.55)
for i in range(9):
    gold_text(im, (560 + i * 70, 180 + 70 * math.sin(i * 0.9)), str(i + 1), 58, 110 + i * 15)
save(im, 'num.jpg')

# 今日の運勢：夜明けの空
a, br = sky(BW, BH, 49, top=(18, 24, 58), bot=(196, 120, 90), band=0.15, glow=(90, 40, 20))
im = to_im(a).convert('RGBA'); moon(im, 1010, 80, 20, phase=0.6, seed=2)
ridge(BW, BH, 50, 300, 22, (22, 18, 30), im); ridge(BW, BH, 51, 330, 14, (8, 6, 12), im)
save(im, 'today.jpg')

# まとめ：五つの星（五行）
im = banner(52, band_angle=0.25, band_pos=0.45)
cols = [(110, 190, 120), (230, 100, 80), (220, 180, 90), (225, 225, 235), (90, 140, 230)]
d = ImageDraw.Draw(im, 'RGBA'); cx, cy = 880, 180
P5 = [(cx + 120 * math.sin(math.radians(i * 72)), cy - 120 * math.cos(math.radians(i * 72))) for i in range(5)]
for i in range(5): d.line([P5[i], P5[(i + 2) % 5]], fill=KIN + (110,), width=2)
for i, (x, y) in enumerate(P5):
    for k in range(18, 0, -1): d.ellipse([x - k, y - k, x + k, y + k], fill=cols[i] + (int(14 * (18 - k) / 18 * 2),))
    gold_text(im, (x, y), '木火土金水'[i], 30, 255)
save(im, 'sum.jpg')

# 相性：ふたつの星を結ぶ金の糸
im = banner(53, band_angle=-0.3, band_pos=0.5)
d = ImageDraw.Draw(im, 'RGBA'); A, B = (760, 210), (1010, 120)
pts = [(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - 60 * math.sin(t * math.pi)) for t in np.linspace(0, 1, 60)]
d.line(pts, fill=(236, 170, 180, 170), width=2)
for (x, y), col in ((A, (255, 200, 210)), (B, (255, 235, 190))):
    for k in range(40, 0, -1): d.ellipse([x - k, y - k, x + k, y + k], fill=col + (int(5 + (40 - k) * 0.6),))
flare(im, [(A[0], A[1], 1.2), (B[0], B[1], 1.2)], 16)
save(im, 'aisho.jpg')
