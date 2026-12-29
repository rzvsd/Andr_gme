from lib import *
import subprocess,sys
H,W=592,1280
def track(F,a,b,r,mask):
    sm=lambda f:cv2.GaussianBlur(cv2.cvtColor(cv2.resize(f,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY),(0,0),1).astype(np.float32); mask=mask[::2,::2].copy()
    R=sm(F[r]); lum=np.array([sm(F[i])[mask>0].mean() for i in range(a,b)])/R[mask>0].mean()
    P=[];T=[];M=np.eye(2,3,dtype=np.float32)
    seq=[i for i in range(r,b,3) if lum[i-a]>.75]+[i for i in range(r-3,a-1,-3) if lum[i-a]>.75]
    last={r:np.eye(2,3,dtype=np.float32)}
    for i in seq:
        M=last.get(i-3 if i>r else i+3,np.eye(2,3,dtype=np.float32)).copy()
        _,M=cv2.findTransformECC(R,sm(F[i]),M,cv2.MOTION_AFFINE,(3,60,1e-6),mask,3)
        last[i]=M;Q=M.copy();Q[:,2]=M[:,2]*2+(M[:,0]+M[:,1]-np.array([1,1]))*.5;P.append(Q.ravel());T.append(i)   # M: ref coords -> frame coords
    T=np.array(T);P=np.array(P);c=(a+b)/2;s=(b-a)/2
    co=np.polyfit((T-c)/s,P,5 if len(T)>60 else 3); res=np.abs(np.polyval(co[:,None,:],((T-c)/s)[:,None])-P).max(0) if False else None
    ev=lambda i:np.array([np.polyval(co[:,k],(i-c)/s) for k in range(6)],np.float32).reshape(2,3)
    err=max(np.abs(ev(t)-p.reshape(2,3)).max() for t,p in zip(T,P))
    print('shot',a,b,'ref',r,'maxfit err px',round(float(err),2),'scale',round(float(ev(a)[0,0]),4),'->',round(float(ev(b-1)[0,0]),4),flush=True)
    return ev
def warp(img,M): # frame(x)=ref(M^-1 x); ECC M maps ref->frame
    return cv2.warpAffine(img,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def caption(who,text,col):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); sh=Image.new('L',(W,H),0)
    d=ImageDraw.Draw(im);ds=ImageDraw.Draw(sh)
    f=font(27,700);g=font(16,700)
    w=d.textlength(text,font=f);d.text((640-w/2,535),text,font=f,fill=(255,255,255,255),anchor='ls');ds.text((640-w/2,536),text,font=f,fill=255,anchor='ls',stroke_width=2)
    sp=3.2;tw=sum(d.textlength(c,font=g)+sp for c in who)-sp;x=640-tw/2
    for c in who:
        d.text((x,486),c,font=g,fill=col+(255,),anchor='ls');ds.text((x,487),c,font=g,fill=255,anchor='ls',stroke_width=2);x+=d.textlength(c,font=g)+sp
    rgba=np.array(im).astype(np.float32);A=rgba[...,3:]/255;S=cv2.GaussianBlur(np.array(sh),(0,0),1.6).astype(np.float32)[...,None]/255*.85
    return rgba[...,2::-1],A,S
def putcap(f,cap,al):
    C,A,S=cap; f=f*(1-S*al); return f*(1-A*al)+C*A*al
def soft(rects,sig=8):
    m=np.zeros((H,W),np.float32)
    for x0,y0,x1,y1 in rects: m[y0:y1,x0:x1]=1
    return cv2.GaussianBlur(m,(0,0),sig)[...,None]
CAP=(230,455,1050,560)
def shot(F,a,b,r,editor,cap=None,hold=None,kill=(),design=None):
    """kill: rects in ref coords whose residual is dropped"""
    ref=F[r].astype(np.float32); ed=None if design else editor(ref.copy()) if editor else ref
    tm=np.zeros((H,W),np.uint8);tm[20:440,20:1260]=255
    for k in kill: tm[k[1]:k[3],k[0]:k[2]]=0
    if a==0: tm[:80,:420]=0
    ev=track(F,a,b,r,tm)
    if design:
        Mi=cv2.invertAffineTransform(ev(design)); ed=editor(ref.copy(),lambda x,y:tuple(int(round(q)) for q in Mi@np.array([x,y,1.])),float(Mi[0,0]))
    capm=soft([CAP]) if cap else np.zeros((H,W,1),np.float32); km=soft(kill) if kill else None
    ch=(cv2.GaussianBlur(np.abs(ed-ref).max(2),(0,0),3)>5).astype(np.float32); ch=cv2.GaussianBlur(cv2.dilate(ch,np.ones((15,15))),(0,0),4)[...,None] if editor else np.zeros((H,W,1),np.float32)
    km=ch if km is None else np.maximum(km,ch)
    for i in range(a,b):
        M=ev(i); o=F[i].astype(np.float32); wr=warp(ref,M); we=warp(ed,M)
        sel=tm>0; g=float((o[sel]*wr[sel]).sum()/(wr[sel]**2).sum())
        res=o-g*wr; drop=capm if km is None else np.maximum(capm,warp(km,M).reshape(H,W,1))
        n=g*we+res*(1-drop)
        if cap:
            on,off=hold; al=min(1,max(0,(i-on+7)/7)) if i<on else (1 if i<=off else max(0,1-(i-off)/7))
            n=putcap(n,cap,al*min(1,g) )
        F[i]=np.clip(n,0,255).astype(np.uint8)
def save(c,F,crf=19):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1280x592','-r','24','-i','-','-i',f'/tmp/c{c}.mp4','-map','0:v','-map','1:a','-c:a','copy','-pix_fmt','yuv420p','-c:v','libx264','-profile:v','high','-preset','slow','-crf',str(crf),'-g','48','-movflags','+faststart',f'/tmp/w/chapter-{c}.mp4'],stdin=subprocess.PIPE)
    for f in F: p.stdin.write(f.tobytes())
    p.stdin.close();assert p.wait()==0
