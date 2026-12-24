"""Vertical cover: the hand-drawn bowl and the gold 8π."""
import os; H = os.path.dirname(os.path.abspath(__file__)); import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, h = 1080, 1920; BG = np.array([10, 16, 38.]); w, g = np.zeros((h, W)), np.zeros((h, W))
def put(m, box, at, k, skip=()):
    a = np.asarray(Image.open(f'{H}/../notes/ink/E_yaxis.png').convert('L')).astype(float).copy()
    for x0, y0, x1, y1 in skip: a[y0:y1, x0:x1] = 0
    a = ((a - 60) / 150).clip(0, 1) * 255
    im = Image.fromarray(a.astype(np.uint8)).crop(box).resize((round((box[2] - box[0]) * k), round((box[3] - box[1]) * k)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(k * 1.5))
    v = ((np.asarray(im) / 255. - .36) / .22).clip(0, 1); v = np.asarray(Image.fromarray((v * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) / 255.
    x, y = at; m[y:y + v.shape[0], x:x + v.shape[1]] = np.maximum(m[y:y + v.shape[0], x:x + v.shape[1]], v)
put(w, (0, 0, 780, 810), (90, 230), 1.18, skip=[(420, 100, 800, 430)])
put(g, (440, 1215, 550, 1300), (300, 1200), 4.4)
c = np.tile(BG, (h, W, 1))
for m, col, e in ((w, np.array([70, 150, 230.]), .35), (g, np.array([255, 200, 70.]), .55)): c += np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(16)))[..., None] / 255. * col * e
for m, col in ((w, np.array([240, 248, 255.])), (g, np.array([255, 200, 70.]))): c = c * (1 - m[..., None]) + col * m[..., None]
im = Image.fromarray(c.clip(0, 255).astype(np.uint8)); f = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 84)
ImageDraw.Draw(im).text((W // 2, 1680), 'But how?', font=f, fill=(244, 248, 255), anchor='mm'); im.save(H + '/yaxis_cover_1080x1920.jpg', quality=94)
