from balc import *
import subprocess
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
C10=(255,232,170)
ease=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def rad(cx,cy,r,p=2.): return np.exp(-(np.hypot(XX-cx,YY-cy)/r)**p)[...,None]
def add(img,l): return 255-(255-np.clip(img,0,255))*(1-np.clip(l/255.,0,1))
def cam(im,s,cx=640,cy=296,dx=0,dy=0):
    M=np.float32([[s,0,cx-s*cx+dx],[0,s,cy-s*cy+dy]]); return cv2.warpAffine(im.astype(np.float32),M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def camp(x,y,s,cx=640,cy=296): return cx+(x-cx)*s,cy+(y-cy)*s
def sprite(c,ax,ay,X,Y,s,rot=0,flip=False,tint=(1,1,1),warm=0):    # premultiplied layer at design size
    l,a=place(c,ax,ay,X,Y,s,rot,flip); l=l*np.array(tint,np.float32); return np.dstack([np.clip(l,0,255)*a,a]).astype(np.float32)
def lay(img,L,al=1.): return img*(1-L[...,3:]*al)+L[...,:3]*al
def stack(Ls):
    o=np.zeros((H,W,4),np.float32)
    for l in Ls: o=o*(1-l[...,3:])+l
    return o
class Dust:     # little lights in the air, as in codex's films
    def __init__(s,seed,n,col,box=(0,0,W,H),up=-.25,size=(1.,2.6),a=.55):
        r=r_(seed); s.p=[(r.uniform(box[0],box[2]),r.uniform(box[1],box[3]),r.uniform(-.25,.25),up*r.uniform(.4,1.4),r.uniform(*size),r.uniform(0,6.3),r.uniform(.05,.14),r.uniform(.35,1.)*a) for _ in range(n)]; s.c=np.array(col,np.float32)
    def __call__(s,img,t):
        m=np.zeros((H,W),np.float32)
        for x,y,vx,vy,r,ph,w,a in s.p: cv2.circle(m,(int((x+vx*t)%W*8),int((y+vy*t)%H*8)),int(r*8),float(a*(.55+.45*np.sin(ph+w*t))),-1,cv2.LINE_AA,3)
        m=cv2.GaussianBlur(m,(0,0),1.1)+cv2.GaussianBlur(m,(0,0),5)*.8; return add(img,m[...,None]*s.c)
def film(out,shots,tg=None,crf=20,only=None,sel=None):    # shots: (frames, draw(i,n), caption or None, (on,off))
    enc=None
    if out: enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1280x592','-r','24','-i','-','-pix_fmt','yuv420p','-c:v','libx264','-profile:v','high','-preset','slow','-crf',str(crf),'-g','48','-movflags','+faststart',out],stdin=subprocess.PIPE)
    res=[]; g0=0
    for k,(n,draw,caps) in enumerate(shots):
        if sel is not None and k!=sel: continue
        for i in (range(n) if only is None else only.get(k,[])):
            f=np.clip(draw(i,n),0,255)*D
            for (cp,on,off) in caps:
                al=min(1,max(0,(i-on+7)/7)) if i<on else (1 if i<=off else max(0,1-(i-off)/7))
                if al>0: f=putcap(f,cp,al)
            if tg is not None and k==0 and i<86: f=putcap(f,tg,min(1,max(0,(85-i)/9)))
            fade=min(1,(i/9 if k==0 else i/3)) if i<9 else 1; e=n-i; fade=min(fade,(e/18 if k==len(shots)-1 else e/4)) if e<(18 if k==len(shots)-1 else 4) else fade
            f=(f*fade).clip(0,255).astype(np.uint8)
            if enc: enc.stdin.write(f.tobytes())
            else: res.append(f)
    if enc: enc.stdin.close(); assert enc.wait()==0
    return res

def make(name,script,shots,which=None):     # every shot in its own process, then one file
    import sys,os
    from concurrent.futures import ThreadPoolExecutor
    ks=range(len(shots)) if which is None else which
    with ThreadPoolExecutor(4) as ex: rc=list(ex.map(lambda k:subprocess.run([sys.executable,script,'shot',str(k)],env=dict(os.environ,OMP_NUM_THREADS='1',OPENCV_FOR_THREADS_NUM='1')).returncode,ks))
    assert not any(rc),rc
    open(f'{name}.txt','w').write(''.join(f"file 'seg/{name}_{k}.mp4'\n" for k in range(len(shots))))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{name}.txt','-c','copy',f'{name}.mp4'],check=True)
