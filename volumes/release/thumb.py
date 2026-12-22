import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../anim'); sys.argv = ['x', '--general']
import numpy as np, washer
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, h = 1920, 1080; BG = np.array([10, 16, 38.])
D = ImageDraw.ImageDraw; L, T, P = D.line, D.text, D.polygon
grey = lambda f: isinstance(f, tuple) and len(f) >= 3 and max(abs(a - b) for a, b in zip(f, (150, 170, 200))) < 12
D.line = lambda self, *a, **k: None if grey(k.get('fill')) else L(self, *a, **k); D.polygon = lambda self, *a, **k: None if grey(k.get('fill')) else P(self, *a, **k); D.text = lambda *a, **k: None
s = np.asarray(washer.frame(20.6).convert('RGB').crop((180, 190, 900, 1010)).resize((948, 1080), Image.LANCZOS)).astype(float) - BG
D.line, D.text, D.polygon = L, T, P
yy, xx = np.mgrid[0:h, 0:W]; glow = np.exp(-(((xx - 1440) / 560) ** 2 + ((yy - 540) / 480) ** 2))[..., None]
c = np.tile(BG * .75, (h, W, 1)) + glow * np.array([8, 30, 62.]); c[:, W - 948:] += np.clip(s, 0, 255) * 1.12
im = Image.fromarray(c.clip(0, 255).astype(np.uint8)); F = '/usr/share/fonts/truetype/liberation/LiberationSerif-'
items = [((90, 150), 'VOLUMES', F + 'Bold.ttf', 184, (244, 248, 255)), ((96, 350), 'of REVOLUTION', F + 'Bold.ttf', 106, (110, 215, 255)),
         ((96, 540), 'from zero', F + 'BoldItalic.ttf', 120, (255, 205, 110)), ((96, 760), 'V = ∫ A(x) dx', F + 'Italic.ttf', 118, (244, 248, 255))]
ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
for p, t, f, z, col in items: d.text(p, t, font=ImageFont.truetype(f, z), fill=col + (255,))
g = ov.filter(ImageFilter.GaussianBlur(16)); im = Image.alpha_composite(Image.alpha_composite(im.convert('RGBA'), g), ov).convert('RGB')
im.resize((1280, 720), Image.LANCZOS).save(H + '/thumbnail_1280x720.jpg', quality=93)
