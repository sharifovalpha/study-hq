"""Line-by-line reveal of an ink page. usage: reveal.py page.png segments.txt out.mp4 [step_s]
segments.txt: one box per line 'x0 y0 x1 y1' in page pixels, in reveal order."""
import sys, subprocess, numpy as np
from PIL import Image
page, segf, out = sys.argv[1:4]; step=float(sys.argv[4]) if len(sys.argv)>4 else 1.2
im=Image.open(page).convert('RGB'); W,H=1920,1080
s=min((W-80)/im.width,(H-40)/im.height); im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
bg=np.array([10,16,38],np.uint8); frame0=np.tile(bg,(H,W,1))
ox,oy=(W-im.width)//2,(H-im.height)//2
p=np.asarray(im).astype(float)
segs=[[float(v)*s+(-1 if j<2 else 1)*14 for j,v in enumerate(l.split())] for l in open(segf) if l.strip() and not l.startswith('#')]
tmap=np.full(p.shape[:2],1e9)
yy,xx=np.mgrid[0:p.shape[0],0:p.shape[1]]
for i,(x0,y0,x1,y1) in enumerate(segs):
    t0=0.5+i*step; m=(xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)
    tt=t0+0.7*(xx-x0)/max(x1-x0,1)
    tmap=np.where(m,np.minimum(tmap,tt),tmap)
dur=0.5+len(segs)*step+2; fps=30
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-',
  '-c:v','libx264','-pix_fmt','yuv420p','-crf','18',out],stdin=subprocess.PIPE)
bgf=bg.astype(float)
for k in range(int(dur*fps)):
    t=k/fps; a=np.clip((t-tmap)/0.12,0,1)[...,None]
    f=frame0.copy(); f[oy:oy+p.shape[0],ox:ox+p.shape[1]]=(bgf+(p-bgf)*a).astype(np.uint8)
    ff.stdin.write(f.tobytes())
ff.stdin.close(); ff.wait()
