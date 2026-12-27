# The paper every page of the game lies on, and the painted land behind it (2.92). Run from anywhere: python3 tools/paper_art.py
#   src/art/paper.webp: a parchment sheet for border-image (slice 64): a torn edge like the map's, plain cream inside
#   src/art/world.webp: the land of the opening picture without the children, softened
import os
import numpy as np
from PIL import Image, ImageFilter
W,H,B=900,640,64
rng=np.random.default_rng(7)
def noise(n,amp):   # periodic smooth noise along the rim
    t=np.zeros(n); x=np.arange(n)/n*2*np.pi
    for k,a in ((9,1),(17,.8),(31,.6),(57,.45),(97,.3),(171,.18)):
        for q in range(3): t+=a/2*np.sin((k+q*2)*x+rng.uniform(0,6.3))
    return t/np.abs(t).max()*amp
y,x=np.mgrid[0:H,0:W].astype(np.float32)
# distance to a rounded rectangle
r=26; m=13
dx=np.maximum(np.abs(x-W/2+.5)-(W/2-m-r),0); dy=np.maximum(np.abs(y-H/2+.5)-(H/2-m-r),0)
ins=np.minimum(np.maximum(np.abs(x-W/2+.5)-(W/2-m-r),np.abs(y-H/2+.5)-(H/2-m-r)),0)
d=r-np.hypot(dx,dy)-ins       # >0 inside
# position along the rim by angle
P=4096
px=np.clip(x,m,W-m); py=np.clip(y,m,H-m)
per=np.where(np.abs(x-W/2)/(W/2)>np.abs(y-H/2)/(H/2), np.where(x>W/2, W+py, 2*W+H+(H-py)), np.where(y<H/2, px, W+H+(W-px)))/(2*W+2*H)*P
i=per.astype(int)%P
n1,n2,n3=noise(P,7),noise(P,6),noise(P,9)
e=d+n1[i]                      # torn edge
def ramp(v,stops):
    out=np.zeros(v.shape+(3,),np.float32); xs=[s[0] for s in stops]
    for c in range(3): out[...,c]=np.interp(v,xs,[int(s[1][1+2*c:3+2*c],16) for s in stops])
    return out
g=np.asarray(Image.fromarray((rng.random((H//2,W//2))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255-.5
blot=np.asarray(Image.fromarray((rng.random((9,12))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255-.5
v=e+g*10
col=ramp(v,[(0,'#7a3b12'),(4,'#a5581f'),(8,'#8f4716'),(11,'#c47a34'),(19,'#dfa254'),(32,'#f0c881'),(50,'#f8e2b0'),(74,'#fcefcd')])
line=np.exp(-((e-9-n2[i])/1.5)**2)*.55                    # a second torn line, like on the map
col=col*(1-line[...,None])+np.array([112,50,14],np.float32)*line[...,None]
light=np.exp(-((e-13-n2[i])/2.2)**2)*.35
col=col*(1-light[...,None])+np.array([250,214,150],np.float32)*light[...,None]
fade=np.clip((v-20)/50,0,1)[...,None]
col+=g[...,None]*np.array([14,14,18])+blot[...,None]*np.array([5,9,16])*fade
a=np.clip(e+.5,0,1)*255
ART=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','art')
Image.fromarray(np.dstack([np.clip(col,0,255),a]).astype(np.uint8)).save(os.path.join(ART,'paper.webp'),quality=82,method=4)
s=Image.open(os.path.join(ART,'splash.webp')).convert('RGB'); w,h=s.size
c=s.crop((int(w*.44),0,w,int(h*.56))).resize((960,540),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2)); c.save(os.path.join(ART,'world.webp'),quality=72)
