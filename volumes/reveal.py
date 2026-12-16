"""Line-by-line reveal of an ink page. usage: reveal.py page.png segments.txt out.mp4 [step_s]
segments.txt: one box per line 'x0 y0 x1 y1' in page pixels, in reveal order."""
import sys, subprocess, numpy as np
from PIL import Image
args=[a for a in sys.argv[1:] if not a.startswith('--')]; opt=dict(a[2:].split('=',1) for a in sys.argv[1:] if a.startswith('--'))
page, segf, out = args[:3]; step=float(args[3]) if len(args)>3 else 1.2
W,H=(int(v) for v in opt.get('size','1920x1080').split('x'))
times=[float(v) for v in opt['times'].split(',')] if 'times' in opt else None
im=Image.open(page).convert('RGB')
s=min((W-80)/im.width,(H-40)/im.height); im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
bg=np.array([10,16,38],np.uint8); frame0=np.tile(bg,(H,W,1))
ox,oy=(W-im.width)//2,(H-im.height)//2
p=np.asarray(im).astype(float)
segs=[[float(v)*s for v in l.split()] for l in open(segf) if l.strip() and not l.startswith('#')]
# --- stroke-based timing: every ink blob belongs to exactly one line ---
from scipy import ndimage
lum=p.mean(axis=2)-np.array(bg,float).mean()
ink=lum>60                                   # pen strokes
lab,n=ndimage.label(ndimage.binary_dilation(ink,iterations=2))
cent=ndimage.center_of_mass(ink,lab,range(1,n+1))
ctime=np.full(n+1,1e9); cx0=np.zeros(n+1); cx1=np.ones(n+1)
for j,(cy,cx) in enumerate(cent,1):
    for i,(x0,y0,x1,y1) in enumerate(segs):  # first box that holds the blob's centre wins
        if x0<=cx<x1 and y0<=cy<y1:
            ctime[j]=times[i] if times else 0.5+i*step; cx0[j],cx1[j]=x0,x1; break
    else:   # outside every box: join the nearest box, so no stroke is ever left hidden
        dist=[max(x0-cx,0,cx-x1)+max(y0-cy,0,cy-y1) for x0,y0,x1,y1 in segs]; i=int(np.argmin(dist))
        ctime[j]=times[i] if times else 0.5+i*step; cx0[j],cx1[j]=segs[i][0],segs[i][2]
# glow / haze pixels take the timing of the nearest blob
_,(iy,ix)=ndimage.distance_transform_edt(lab==0,return_indices=True)
near=lab[iy,ix]
# gold: strokes whose centre lies in a gold box are recoloured (key terms and final answers)
if 'gold' in opt:
    gb=[[float(v)*s for v in l.split()] for l in open(opt['gold']) if l.strip() and not l.startswith('#')]
    isg=np.zeros(n+1,bool)
    for j,(cy,cx) in enumerate(cent,1):
        isg[j]=any(x0<=cx<x1 and y0<=cy<y1 for x0,y0,x1,y1 in gb)
    m=isg[near]
    bgv=np.array(bg,float); lumb=bgv.mean()
    frac=np.clip((p.mean(axis=2)-lumb)/(245-lumb),0,1)
    gold=bgv+(np.array([255,205,110.])-bgv)*frac[...,None]
    p=np.where(m[...,None],gold,p)
yy,xx=np.mgrid[0:p.shape[0],0:p.shape[1]]
tmap=ctime[near]+0.7*np.clip((xx-cx0[near])/np.maximum(cx1[near]-cx0[near],1),0,1)
dur=float(opt['dur']) if 'dur' in opt else 0.5+len(segs)*step+2; fps=30
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-',
  '-c:v','libx264','-pix_fmt','yuv420p','-crf','18',out],stdin=subprocess.PIPE)
bgf=bg.astype(float)
for k in range(int(dur*fps)):
    t=k/fps; a=np.clip((t-tmap)/0.12,0,1)[...,None]
    f=frame0.copy(); f[oy:oy+p.shape[0],ox:ox+p.shape[1]]=(bgf+(p-bgf)*a).astype(np.uint8)
    ff.stdin.write(f.tobytes())
ff.stdin.close(); ff.wait()
