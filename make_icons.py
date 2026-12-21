# アイコンと OGP 画像を作る（1回だけ）。python make_icons.py → assets/
import os, math, random
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'assets'); os.makedirs(out, exist_ok=True)
MIN = 'C:/Windows/Fonts/BIZ-UDMinchoM.ttc'; GO = 'C:/Windows/Fonts/YuGothB.ttc'
AI, AI_D, KIN, PAPER = (31, 58, 95), (20, 37, 61), (201, 164, 92), (243, 236, 220)

def seven_stars(d, cx, cy, r, size):
    # 7つの小さな星を円く並べる（7つの命術）
    for i in range(7):
        a = -math.pi / 2 + i * 2 * math.pi / 7
        x, y = cx + r * math.cos(a), cy + r * math.sin(a); s = size
        pts = []
        for k in range(10):
            rr = s if k % 2 == 0 else s * 0.42; aa = -math.pi / 2 + k * math.pi / 5
            pts.append((x + rr * math.cos(aa), y + rr * math.sin(aa)))
        d.polygon(pts, fill=KIN)

def icon(n):
    im = Image.new('RGB', (n * 4, n * 4), AI); d = ImageDraw.Draw(im); N = n * 4
    seven_stars(d, N / 2, N / 2, N * 0.38, N * 0.07)
    f = ImageFont.truetype(MIN, int(N * 0.46))
    d.text((N / 2, N / 2 + N * 0.02), '命', font=f, fill=PAPER, anchor='mm')
    return im.resize((n, n), Image.LANCZOS)

for n, fn in [(48, 'favicon-48.png'), (180, 'icon-180.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    icon(n).save(os.path.join(out, fn))
pts = []
for i in range(7):
    a = -math.pi / 2 + i * 2 * math.pi / 7; x, y = 32 + 24.3 * math.cos(a), 32 + 24.3 * math.sin(a)
    pts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.6" fill="#c9a45c"/>')
open(os.path.join(out, 'favicon.svg'), 'w', encoding='utf-8').write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#1f3a5f"/>' + ''.join(pts) +
    '<text x="32" y="43" font-size="30" text-anchor="middle" fill="#f3ecdc" font-family="Hiragino Mincho ProN,Yu Mincho,serif" font-weight="700">命</text></svg>')

# OGP 1200x630
W, Hh = 1200, 630
im = Image.new('RGB', (W, Hh), AI_D); d = ImageDraw.Draw(im)
for y in range(Hh):
    t = y / Hh; c = tuple(int(AI[i] * (1 - t) + AI_D[i] * t) for i in range(3)); d.line([(0, y), (W, y)], fill=c)
random.seed(7)
for _ in range(160):
    x, y, r = random.randint(0, W), random.randint(0, Hh), random.choice([1, 1, 1, 2]); d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255))
seven_stars(d, 960, 315, 175, 26)
d.text((960, 318), '命', font=ImageFont.truetype(MIN, 190), fill=PAPER, anchor='mm')
d.text((80, 150), '生年月日で読む', font=ImageFont.truetype(GO, 36), fill=KIN)
d.text((76, 205), '7つの命術', font=ImageFont.truetype(MIN, 104), fill=PAPER)
d.text((80, 335), '総合占い', font=ImageFont.truetype(MIN, 72), fill=PAPER)
arts = ['西洋占星術', '四柱推命', '算命学', '九星気学', '紫微斗数', '宿曜', '数秘術']
f = ImageFont.truetype(GO, 25); x, y = 80, 460
for a in arts:
    tw = d.textlength(a, font=f)
    if x + tw + 30 > 740: x, y = 80, y + 50
    d.rectangle([x, y, x + tw + 22, y + 38], outline=KIN, width=2); d.text((x + 11, y + 19), a, font=f, fill=PAPER, anchor='lm'); x += tw + 34
d.text((80, 590), 'meijutsu.hibitool.com', font=ImageFont.truetype(GO, 22), fill=(170, 180, 200), anchor='lm')
im.save(os.path.join(out, 'og-image.png'))
print('ok')
