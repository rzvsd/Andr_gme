from edit import *
K=1.28
def frame(c,i):
    v=cv2.VideoCapture(f'/tmp/c{c}.mp4'); v.set(cv2.CAP_PROP_POS_FRAMES,i); return v.read()[1]
def glim(ref):          # ch4 last shot, frame 350: Glim's own, friendly, golden reflection; ember cracks, not blue
    y0=268; out=ref.copy()
    hsv=ref.copy(); b=ref[...,0]-ref[...,2]; k=np.clip(b/12,0,1)[...,None]
    warm=np.stack([ref[...,0]*.18,ref[...,0]*.50,ref[...,0]*1.0],-1); out=ref*(1-k)+warm*k
    # wipe the old reflection to a dark floor
    m=np.zeros((H,W),np.float32); m[y0+4:,400:900]=1; m=cv2.GaussianBlur(m,(0,0),14)[...,None]; m[:y0]=0
    m=m*np.clip((np.arange(H)-y0)/10,0,1)[:,None,None]
    out=out*(1-m)+np.array([5,8,16],np.float32)*m
    h=y0; src=ref[:y0][::-1].copy(); n=min(H-y0,src.shape[0]); src=src[:n]
    yy,xx=np.mgrid[0:n,0:W].astype(np.float32); src=cv2.remap(src,xx+1.8*np.sin(yy/9)*(yy/n),np.clip(yy*1.0,0,n-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    src=cv2.GaussianBlur(src,(0,0),1.6)
    fade=(np.clip(1-np.arange(n)/(n*.93),0,1)**.8*.62)[:,None,None]; star=np.zeros((n,W),np.float32); star[:,370:930]=1; star=cv2.GaussianBlur(star,(0,0),20)[...,None]
    low=out[y0:y0+n]; out[y0:y0+n]=np.maximum(low,src*np.array([.75,.85,1.])*fade*star)
    return out
def smear(ref):         # ch7 first shot, frame 12: the black paint is on the painting from the start
    s=frame(7,152).astype(np.float32)
    P=np.float32([[266,165],[821,125],[731,435],[166,316]])*K; Q=np.float32([[571,159],[795,111],[745,268],[578,231]])*K
    Hm=cv2.getPerspectiveTransform(P,Q)
    lum=cv2.GaussianBlur(s,(0,0),2.0).max(2); a=np.clip((62-lum)/14,0,1)
    poly=np.zeros((H,W),np.uint8); cv2.fillPoly(poly,[(np.array([[360,205],[430,130],[620,75],[660,110],[690,140],[800,155],[780,185],[690,240],[700,275],[640,300],[560,330],[520,405],[420,330],[415,290],[430,265],[420,215]])*K).astype(np.int32)],255)
    a=a*(cv2.GaussianBlur(poly,(0,0),3)/255.); a=cv2.morphologyEx(a.astype(np.float32),cv2.MORPH_CLOSE,np.ones((13,13)))
    hole=(a>.5).astype(np.uint8); cs,_=cv2.findContours(hole,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); fl=np.zeros((H,W),np.uint8); cv2.drawContours(fl,[max(cs,key=cv2.contourArea)],-1,255,-1)
    miss=np.clip(cv2.GaussianBlur(fl,(0,0),1.5)/255.-a,0,1)[...,None]; s=s*(1-miss)+(cv2.GaussianBlur(s,(0,0),1)*.18+np.array([14,12,12]))*miss; a=np.maximum(a,miss[...,0]).astype(np.float32); s=s.astype(np.float32)
    wa=cv2.warpPerspective(a,Hm,(W,H),flags=cv2.INTER_AREA)[...,None]; ws=cv2.warpPerspective(s,Hm,(W,H),flags=cv2.INTER_AREA)
    return ref*(1-wa)+ws*wa
def cut(c,i,poly,refine=True):
    f=frame(c,i); p=np.array(poly,np.float32); m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[p.astype(np.int32)],255)
    if refine:
        g=np.full((H,W),cv2.GC_BGD,np.uint8); g[cv2.dilate(m,np.ones((9,9)))>0]=cv2.GC_PR_BGD; g[m>0]=cv2.GC_PR_FGD; g[cv2.erode(m,np.ones((17,17)))>0]=cv2.GC_FGD
        cv2.grabCut(f,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); m=np.maximum(np.where((g==1)|(g==3),255,0).astype(np.uint8),cv2.erode(m,np.ones((9,9))))
    a=cv2.GaussianBlur(m,(0,0),1.2); x,y,w,h=cv2.boundingRect((a>8).astype(np.uint8)); return f[y:y+h,x:x+w].astype(np.float32),a[y:y+h,x:x+w].astype(np.float32)/255
def el(cx,cy,rx,ry): return [[cx+rx*np.cos(t),cy+ry*np.sin(t)] for t in np.linspace(0,2*np.pi,60)]
d=lambda pts,ox,oy:[[ (x-ox)*K,(y-oy)*K] for x,y in pts]
def relics():
    jar=cut(2,130,d([(488,198),(560,205),(600,238),(592,262),(602,290),(592,345),(570,361),(480,352),(452,335),(446,315),(456,270),(490,240),(484,215)],0,0))
    latch=cut(3,12,d([(497,697),(622,738),(623,750),(577,857),(560,857),(440,800),(441,788)],0,462),False)
    heart=cut(4,124,d([(1360,590),(1375,540),(1430,514),(1490,520),(1540,560),(1590,520),(1640,518),(1685,570),(1685,625),(1640,690),(1535,762),(1490,730),(1400,680)],999,462))
    cart=cut(5,12,d([(815,1178),(822,1165),(872,1149),(886,1150),(884,1240),(846,1266),(816,1266)],0,924),False)
    seed=cut(6,262,d([(505,1679),(540,1712),(552,1745),(540,1775),(505,1782),(468,1775),(457,1745),(470,1712)],0,1386))
    f=frame(7,250)
    lens=cut(7,250,d([(1545+218*np.cos(t),1595+208*np.sin(t)) for t in np.linspace(-np.pi,.82*np.pi,60)]+[(1385,1722),(1290,1745),(1225,1790),(1190,1745),(1250,1690),(1300,1650),(1300,1600),(1335,1540)],999,1386),False)
    # the lens is clear: no picture in it
    c,a=lens; hh,ww=a.shape; x0=(1545-218-999)*K; ox=ww-(1545+218-999)*K; cx=(546)*K+ox; cy=(1595-1386)*K; yy,xx=np.mgrid[0:hh,0:ww]; r=np.sqrt(((xx-cx)/(184*K))**2+((yy-cy)/(176*K))**2)
    t=np.clip((1-r)*30,0,1)[...,None]; gl=np.array([150,70,95])*(0.55+.5*np.clip(r,0,1)**2)[...,None]+np.array([255,235,240])*np.exp(-(((xx-cx+80)/70.)**2+((yy-cy+105)/34.)**2))[...,None]*.75
    lens=(c*(1-t)+gl*t,a); cc,ca=cart; cart=(255*(np.clip(cc/255,0,1)**.62),ca); return dict(jar=jar,latch=latch,heart=heart,cart=cart,seed=seed,lens=lens)

def six(ref,at=lambda x,y:(x,y),z=1.):           # ch8, second shot, frame 133: the six relics themselves, not six gems
    R=relics(); C=lambda x,y:at(x+380,y)
    slots=[('lens',C(280,72),128,(200,120,190)),('jar',C(455,155),122,(230,130,235)),('cart',C(447,318),118,(90,200,255)),('heart',C(279,398),118,(60,60,255)),('seed',C(105,322),118,(70,230,190)),('latch',C(102,155),122,(70,170,240))]
    old=[C(280,62)+(48,84),C(455,153)+(64,62),C(446,320)+(58,72),C(279,400)+(58,66),C(105,323)+(66,62),C(102,155)+(64,60)]
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array([C(36,390),C(50,300),C(110,262),C(176,258),C(170,300),C(120,372),C(60,390)],np.int32)],255)
    for x,y,a,b in old: cv2.ellipse(m,(x,y),(int(a*z)+3,int(b*z)+3),0,0,360,255,-1)
    base=cv2.inpaint(ref.astype(np.uint8),m,9,cv2.INPAINT_TELEA).astype(np.float32); base=np.where(m[...,None]>0,cv2.GaussianBlur(base,(0,0),7),base)
    mm=cv2.GaussianBlur(m,(0,0),3)[...,None]/255.; out=ref*(1-mm)+base*mm
    yy,xx=np.mgrid[0:H,0:W]
    for k,(x,y),size,g in slots:
        c,a=R[k]; s=z*size/max(a.shape); c=cv2.resize((c*a[...,None]).astype(np.float32),None,fx=s,fy=s,interpolation=cv2.INTER_AREA); a=cv2.resize(a,(c.shape[1],c.shape[0]),interpolation=cv2.INTER_AREA)
        A=np.zeros((H,W),np.float32);Z=np.zeros((H,W,3),np.float32); y0=max(2,int(y-c.shape[0]/2));x0=int(x-c.shape[1]/2); A[y0:y0+c.shape[0],x0:x0+c.shape[1]]=a; Z[y0:y0+c.shape[0],x0:x0+c.shape[1]]=c
        glow=np.clip(cv2.GaussianBlur(A,(0,0),16)*.65+cv2.GaussianBlur(A,(0,0),4)*.55,0,1)[...,None]
        out=255-(255-out)*(1-glow*np.array(g)/255.*.85); out=out*(1-A[...,None])+Z*1.06
    return np.clip(out,0,255)
def dark(ref):          # ch8, last shot, frame 356: nobody is lighting the lamp; one small blue light is awake up there
    m=np.zeros((H,W),np.uint8); p=lambda q:(np.array([[(x-999)*K,(y-1386)*K] for x,y in q])).astype(np.int32)
    cv2.fillPoly(m,[p([(1590,1386),(1836,1418),(1838,1450),(1600,1520),(1560,1470)])],255)
    t=cv2.GaussianBlur(m,(0,0),7)[...,None]/255.
    sm=cv2.resize(ref,(W//8,H//8),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8); big=cv2.resize(cv2.dilate(m,np.ones((25,25))),(W//8,H//8)); cv2.rectangle(big,(105,0),(115,20),255,-1)
    sky=cv2.resize(cv2.GaussianBlur(cv2.inpaint(sm,(big>0).astype(np.uint8)*255,4,cv2.INPAINT_TELEA),(0,0),1.5),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    det=ref-cv2.GaussianBlur(ref,(0,0),6); sky=np.minimum(sky,np.array([95,45,60]))+np.repeat(det.mean(2,keepdims=True),3,2)*np.array([.8,.45,.6])
    out=ref*(1-t)+sky*t
    L=np.zeros((H,W),np.uint8); cv2.fillPoly(L,[p([(1836,1412),(1870,1412),(1872,1450),(1834,1450)])],255); l=cv2.GaussianBlur(L,(0,0),2.5)[...,None]/255.
    g=ref.mean(2,keepdims=True); night=(np.clip(g-60,0,255)*.18+10)*np.array([1.9,1.0,.75]); out=out*(1-l)+night*l
    halo=np.zeros((H,W),np.float32); cx,cy=(1852-999)*K,(1432-1386)*K; yy,xx=np.mgrid[0:H,0:W]; r=np.hypot(xx-cx,yy-cy)
    around=np.exp(-(r/75)**2)[...,None]*(1-l); out=out*(1-around*.45*np.array([.3,.8,1.]))
    out=out+np.exp(-(r/5)**2)[...,None]*np.array([255,190,70])+np.exp(-(r/16)**2)[...,None]*np.array([110,60,10])
    return np.clip(out,0,255)
