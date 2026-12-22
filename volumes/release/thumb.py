"""Two thumbnails made only of the handwritten pages (white ink, gold answer) on the video's navy background."""
import os; H = os.path.dirname(os.path.abspath(__file__))
import numpy as np
from PIL import Image, ImageFilter
W, h = 1920, 1080; BG = np.array([10, 16, 38.]); WHITE = np.array([240, 248, 255.]); GOLD = np.array([255, 200, 70.])
class Board:
    def __init__(s): s.w = np.zeros((h, W)); s.g = np.zeros((h, W))
    def put(s, page, box, at, k, gold=False, bold=3, skip=()):
        a = np.asarray(Image.open(f'{H}/../notes/ink/{page}.png').convert('L')).astype(float).copy()
        for x0, y0, x1, y1 in skip: a[y0:y1, x0:x1] = 0
        m = ((a - 60) / 150).clip(0, 1) * 255; x0, y0, x1, y1 = box
        im = Image.fromarray(m.astype(np.uint8)).crop(box).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS)
        if k > 1.2:  # smooth the enlarged edges
            q = np.asarray(im.filter(ImageFilter.GaussianBlur(k * 1.5))) / 255.; im = Image.fromarray((((q - .36) / .22).clip(0, 1) * 255).astype(np.uint8))
        if bold > 1: im = im.filter(ImageFilter.MaxFilter(bold))
        t = s.g if gold else s.w; v = np.asarray(im) / 255.; X, Y = at; v = v[:h - Y, :W - X]
        t[Y:Y + v.shape[0], X:X + v.shape[1]] = np.maximum(t[Y:Y + v.shape[0], X:X + v.shape[1]], v)
    def save(s, name):
        c = np.tile(BG, (h, W, 1))
        for m, col, e in ((s.w, np.array([70, 150, 230.]), .35), (s.g, GOLD, .55)):
            b = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))) / 255.
            c += b[..., None] * col * e
        for m, col in ((s.w, WHITE), (s.g, GOLD)): c = c * (1 - m[..., None]) + col * m[..., None]
        Image.fromarray(c.clip(0, 255).astype(np.uint8)).resize((1280, 720), Image.LANCZOS).save(f'{H}/{name}', quality=94)
b = Board()  # A: the bowl spinning around the y-axis
b.put('E_yaxis', (0, 0, 780, 740), (40, 20), 1.42, skip=[(405, 100, 800, 430)])
b.put('E_yaxis', (50, 870, 740, 1310), (745, 60), 1.62, skip=[(462, 1215, 560, 1290), (485, 870, 530, 920), (138, 1030, 178, 1082)])
four = (146, 268, 184, 318)  # the clean 4 from the sketch, for the two blotted limits
b.put('E_yaxis', four, (1455, 66), 1.5); b.put('E_yaxis', four, (893, 326), 1.5)
b.put('E_yaxis', (462, 1225, 560, 1285), (1395, 570), 3.6, gold=True, bold=5)
b.save('thumbnail_A.jpg')
b = Board()  # B: the sphere
b.put('S_sphere_sketch', (0, 0, 708, 598), (20, 130), 1.28)
b.put('S_sphere_algebra', (20, 215, 690, 375), (960, 60), 1.38, skip=[(0, 200, 185, 235), (60, 362, 170, 380)])
b.put('S_sphere_algebra', (15, 368, 880, 528), (940, 320), 1.1, skip=[(150, 360, 480, 374), (440, 515, 880, 530), (0, 360, 110, 385), (165, 360, 660, 380)])
b.put('S_sphere_algebra', (285, 862, 545, 968), (970, 560), 2.75, gold=True, bold=5)
b.put('S_sphere_algebra', (560, 880, 775, 1055), (1400, 810), 1.3)
b.save('thumbnail_B.jpg')
