"""Turn a photo of handwritten notes into glowing ink on the dark video background.
usage: ink.py in.jpg out.png rot [keep=x0,y0,x1,y1] [erase=x0,y0,x1,y1 ...] [grid] [rel]
Boxes are fractions of the rotated image. Output is cropped to the keep box."""
import sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw
src, dst, rot = sys.argv[1], sys.argv[2], int(sys.argv[3])
keep=None; erase=[]; grid=False; rel=False; maskout=None; maskin=None
despeck=None
for a in sys.argv[4:]:
    if a.startswith('despeck='): despeck=[float(v) for v in a[8:].split(',')]
    if a.startswith('keep='): keep=[float(v) for v in a[5:].split(',')]
    elif a.startswith('erase='): erase.append([float(v) for v in a[6:].split(',')])
    elif a=='grid': grid=True
    elif a.startswith('maskout='): maskout=a[8:]   # save the ink mask (before glow) for hand edits
    elif a.startswith('maskin='): maskin=a[7:]     # use an edited ink mask instead
    elif a=='rel': rel=True        # judge ink relative to local paper brightness (pages with shadows)
im=Image.open(src).convert('RGB').rotate(rot,expand=True)
a=np.asarray(im).astype(float)
g=a.min(axis=2)
bg=np.asarray(Image.fromarray(g.astype(np.uint8)).filter(ImageFilter.GaussianBlur(25))).astype(float)
diff=(bg-g)/np.maximum(bg,30)*200 if rel else bg-g
d=np.clip((diff-35)/45,0,1)
bd=a[...,2]-a[...,0]
if rel: bd=bd/np.maximum(bg,30)*200   # grid is fainter in shadow too
blu=np.clip((bd-15)/30,0,1)
d=d*(1-blu)
d=np.clip((d-0.06)/0.94,0,1)   # drop faint paper noise
if rel: d=np.clip((d-0.3)/0.7,0,1)   # shadowed grid lines are faint; real ink is not
# kill the wood desk / dark shadows: real ink is thin, so drop big dark blobs
H,W=d.shape
for x0,y0,x1,y1 in erase: d[int(y0*H):int(y1*H), int(x0*W):int(x1*W)]=0
if keep:
    x0,y0,x1,y1=keep; m=np.zeros_like(d); m[int(y0*H):int(y1*H), int(x0*W):int(x1*W)]=1; d=d*m
if despeck:   # drop small isolated blobs inside a box (page-edge specks): x0,y0,x1,y1,maxarea
    from scipy import ndimage
    x0,y0,x1,y1,mx=despeck; r=(slice(int(y0*H),int(y1*H)),slice(int(x0*W),int(x1*W)))
    lab,n=ndimage.label(d>0.15); sizes=ndimage.sum(np.ones_like(d),lab,range(n+1))
    small=(sizes<mx)[lab]; sub=d[r]; sub[small[r]]=0
if maskout: Image.fromarray((d*255).astype(np.uint8)).save(maskout)
if maskin: d=np.asarray(Image.open(maskin).convert('L')).astype(float)/255
mask=Image.fromarray((d*255).astype(np.uint8))
glow=np.asarray(mask.filter(ImageFilter.GaussianBlur(6))).astype(float)/255
bgc=np.array([10,16,38.]); ink=np.array([235,245,255.]); gc=np.array([80,200,255.])
out=bgc+(gc-bgc)*np.clip(glow*1.4,0,1)[...,None]*0.6
out=out+(ink-out)*d[...,None]
o=Image.fromarray(np.clip(out,0,255).astype(np.uint8))
if keep:
    pad=0.0; x0,y0,x1,y1=keep; o=o.crop((int(x0*W),int(y0*H),int(x1*W),int(y1*H)))
if grid:
    dr=ImageDraw.Draw(o)
    for i in range(1,10):
        dr.line([(o.width*i/10,0),(o.width*i/10,o.height)],fill=(255,80,80),width=2)
        dr.line([(0,o.height*i/10),(o.width,o.height*i/10)],fill=(255,80,80),width=2)
        dr.text((o.width*i/10+4,4),str(i/10),fill=(255,80,80)); dr.text((4,o.height*i/10+4),str(i/10),fill=(255,80,80))
    o=o.resize((o.width//2,o.height//2))
o.save(dst)
