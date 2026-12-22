"""Vertical cover (1080x1920) from the handwritten sphere page; everything sits inside the 3:4 area Instagram shows on the profile grid."""
import os; H = os.path.dirname(os.path.abspath(__file__)); import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, h = 1080, 1920; BG = np.array([10, 16, 38.]); w, g = np.zeros((h, W)), np.zeros((h, W))
def put(m, page, box, at, k):
    a = np.asarray(Image.open(f'{H}/../notes/ink/{page}.png').convert('L')).astype(float); a = ((a - 60) / 150).clip(0, 1) * 255
    im = Image.fromarray(a.astype(np.uint8)).crop(box).resize((round((box[2] - box[0]) * k), round((box[3] - box[1]) * k)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(k * 1.5))
    v = ((np.asarray(im) / 255. - .36) / .22).clip(0, 1); v = np.asarray(Image.fromarray((v * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) / 255.
    x, y = at; m[y:y + v.shape[0], x:x + v.shape[1]] = np.maximum(m[y:y + v.shape[0], x:x + v.shape[1]], v)
put(w, 'S_sphere_sketch', (0, 0, 708, 598), (75, 300), 1.32)
put(g, 'S_sphere_algebra', (285, 862, 545, 968), (80, 1120), 3.55)
c = np.tile(BG, (h, W, 1))
for m, col, e in ((w, np.array([70, 150, 230.]), .35), (g, np.array([255, 200, 70.]), .55)): c += np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(16)))[..., None] / 255. * col * e
for m, col in ((w, np.array([240, 248, 255.])), (g, np.array([255, 200, 70.]))): c = c * (1 - m[..., None]) + col * m[..., None]
im = Image.fromarray(c.clip(0, 255).astype(np.uint8)); f = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 84)
ImageDraw.Draw(im).text((W // 2, 1590), 'But why?', font=f, fill=(244, 248, 255), anchor='mm'); im.save(H + '/sphere_cover_1080x1920.jpg', quality=94)
