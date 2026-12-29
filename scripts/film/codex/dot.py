from edit import *
# Dot as in the game and in codex's guide: a small blue planet with green land. The leaf stays: it is codex's.
OFF=[0,0]
def noise(seed,cx,cy,rx,ry,scale):
    cx+=OFF[0]; cy+=OFF[1]
    rng=np.random.default_rng(seed); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); u=(xx-cx)/rx; v=(yy-cy)/ry; z=np.sqrt(np.clip(1-u*u-v*v,0,1))
    lon=np.arctan2(u,z+.25); lat=np.arcsin(np.clip(v,-1,1)); out=0
    for o,(f,a) in enumerate([(scale,1.),(scale*2.2,.34),(scale*5,.14),(scale*11,.06)]):
        g=rng.standard_normal((64,64)).astype(np.float32); out=out+a*cv2.remap(g,(lon*f*2+32+o*3).astype(np.float32),(lat*f*2+32).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
    b=u*u+v*v<.85; return (out-out[b].mean())/out[b].std(),u,v
def fill(ps,s=0):
    m=np.zeros((H,W),np.uint8)
    for p in ps or []: cv2.fillPoly(m,[(np.array(p,np.float64)+OFF).astype(np.int32)],255)
    return m if not s else cv2.GaussianBlur(m,(0,0),s).astype(np.float32)/255
def ell(cx,cy,rx,ry): return [[cx+rx*np.cos(t),cy+ry*np.sin(t)] for t in np.linspace(0,2*np.pi,80)]
def planet(img,body,area,leaf=(),limbs=(),face=None,seed=4,thr=.45,scale=.8,hue=(18,66),smin=45,vmin=14,blur=.8,tint=(1,1,1),lift=1.1,feather=1.0):
    f=np.clip(img,0,255).astype(np.uint8); hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV).astype(np.float32); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    m=((h>=hue[0])&(h<=hue[1])&(s>smin)&(v>vmin)&(fill(area)>0)&(fill(leaf)==0)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(m); big=st[1:,4].max(); keep=np.isin(lab,[i for i in range(1,n) if st[i,4]>.004*big]).astype(np.float32)
    m=cv2.GaussianBlur(cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((5,5))),(0,0),feather)
    P,u,w=noise(seed,*body,scale)
    if face: P=P-1.5*np.exp(-(((u-face[0])/face[2])**2+((w-face[1])/face[2])**2))
    fur=cv2.GaussianBlur(np.random.default_rng(1).standard_normal((H,W)).astype(np.float32),(0,0),1.2)*3
    land=1/(1+np.exp(-np.clip((P+fur*.06-thr)*16,-40,40))); land=land*(u*u+w*w<1.12); land=land*(1-fill(limbs,1.2)) if limbs else land
    land=cv2.GaussianBlur(land.astype(np.float32),(0,0),blur)
    g=v/255.; hsv2=lambda *c:cv2.cvtColor(np.stack(c,-1).clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
    sea=hsv2(105-7*np.clip(g*1.3-.35,0,1),np.clip(s*.9+50,0,232),v*lift+4); lnd=hsv2(np.clip(h*.4+32,38,58),np.clip(s*1.02+16,0,235),v*.98)
    shore=np.exp(-((land-.35)/.22)**2)*.16
    out=(sea*(1-land[...,None])+lnd*land[...,None])*(1-shore[...,None])*np.array(tint)
    return img*(1-m[...,None])+out*m[...,None]
def red(img,poly):          # Mochi's cap: red with cream dots, as in the game
    f=np.clip(img,0,255).astype(np.uint8); hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV).astype(np.float32); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    a=np.clip((h-118)/8,0,1)*np.clip((s-40)/30,0,1)*(fill([poly],1.2)); k=np.clip((s-95)/45,0,1)
    r=cv2.cvtColor(np.stack([np.where(h>90,178+(h-140)*.1,178)%180,np.clip(s*1.12+10,0,240),np.clip(v*1.12,0,255)],-1).clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
    c=cv2.cvtColor(np.stack([h*0+12,s*.42,np.clip(v*1.08,0,255)],-1).clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)
    out=r*k[...,None]+c*(1-k[...,None]); a=cv2.GaussianBlur(a.astype(np.float32),(0,0),.8)[...,None]; return img*(1-a)+out*a
def d11(i): return planet(i,(250,388,122,122),[[(70,270),(230,268),(345,262),(400,300),(500,225),(500,340),(395,385),(385,500),(90,520),(70,420)]],[[(60,130),(340,130),(330,240),(262,279),(230,279),(70,280)]],[[(140,385),(175,378),(215,360),(258,392),(255,425),(150,440)],[(372,290),(480,230),(480,340),(376,372)],[(150,472),(235,474),(235,520),(140,520)],[(265,472),(350,455),(350,520),(262,520)]],(.35,-.1,.5))
def d13(i,refl=True):
    i=planet(i,(20,360,345,420),[[(0,0),(200,95),(300,180),(365,330),(365,592),(0,592)]],[[(100,0),(300,0),(290,60),(205,92),(130,40)],[(150,100),(205,110),(260,200),(300,300),(305,430),(280,455),(235,420),(190,330),(160,220)]],(),(.75,-.2,.35),seed=9,thr=.35,scale=.7,blur=9,feather=6,hue=(16,75),smin=30,vmin=6)
    i=planet(i,(780,520,300,200),[[(490,592),(505,430),(570,372),(600,385),(712,535),(900,440),(905,400),(950,310),(1000,295),(1090,350),(1090,592)]],(),(),None,seed=2,thr=9,hue=(16,70),smin=40,vmin=10,feather=1.6)
    if refl: i=planet(i,(790,345,165,150),[ell(790,345,172,150)],[[(690,60),(1020,60),(1010,150),(905,195),(838,212),(822,212),(790,190),(700,150)],[[a+(x-a)*np.cos(-.6)-(y-b)*np.sin(-.6),b+(x-a)*np.sin(-.6)+(y-b)*np.cos(-.6)] for a,b in [(731,279)] for x,y in ell(731,279,57,40)],ell(838,311,48,54)],(),(-.05,0,.6),seed=5,thr=.5,hue=(17,60),smin=70,feather=2.2,tint=(.92,.97,1.05))
    return i
def d61(i): return planet(i,(415,330,166,143),[[(230,200),(420,186),(600,200),(660,330),(660,420),(590,430),(480,520),(260,520),(235,430)]],[[(205,60),(580,60),(575,130),(460,184),(430,206),(415,206),(395,190),(210,180)]],[[(420,405),(520,385),(560,390),(565,440),(480,455),(420,440)],[(560,365),(620,335),(660,345),(655,410),(560,415)],[(262,455),(300,440),(365,470),(365,520),(262,520)],[(370,472),(470,460),(470,520),(370,520)]],(.45,-.1,.5),seed=11,thr=.4)
def d62(i): return planet(i,(210,415,186,162),[[(15,255),(330,255),(330,330),(400,400),(435,430),(420,560),(20,592)]],[[(0,140),(345,120),(345,215),(212,262),(195,268),(180,262),(0,275)]],[[(225,500),(300,480),(320,560),(230,592),(215,560)],[(325,480),(350,455),(420,475),(425,545),(330,540)]],(.2,0,.62),seed=4,thr=.2,hue=(18,75),smin=30,vmin=8)
def d91(i): return planet(i,(335,428,122,102),[[(205,330),(465,325),(470,520),(400,565),(275,565),(205,500)]],[[(140,200),(380,200),(378,300),(345,340),(330,346),(315,340),(150,340)]],[[(250,460),(300,440),(325,450),(300,495),(262,510),(250,500)],[(278,527),(400,527),(400,565),(278,565)]],(.5,-.2,.5),seed=21,thr=.3,hue=(18,80),smin=40)
def d81(i): return planet(i,(408,437,74,64),[[(325,375),(480,375),(530,360),(530,415),(480,430),(480,500),(442,526),(378,526),(330,480)]],[[(270,300),(430,300),(428,350),(400,382),(385,384),(372,380),(275,385)]],[[(478,400),(505,370),(530,370),(525,412),(480,428)],[(355,428),(375,420),(392,440),(385,470),(355,468)],[(378,497),(442,497),(442,526),(378,526)]],(.4,-.15,.5),seed=11,thr=.35,smin=80)
R61=[(748,215),(752,190),(775,160),(850,128),(905,92),(970,76),(1030,86),(1085,125),(1118,190),(1145,260),(1158,320),(1150,365),(1120,400),(1085,412),(1035,402),(1040,380),(1080,388),(1100,350),(1060,300),(1000,258),(930,225),(850,205),(790,206),(782,225),(800,262),(806,292),(780,275),(758,248)]
R62=[(306,290),(318,210),(345,140),(395,75),(450,38),(520,22),(590,32),(640,52),(720,78),(775,115),(800,165),(798,210),(775,255),(740,288),(738,270),(765,220),(770,190),(745,160),(700,152),(620,165),(550,205),(480,262),(430,320),(405,385),(395,405),(365,385),(325,330)]
if __name__=='__main__':
    q=lambda n:cv2.imread(f'fr/{n}.png').astype(np.float32); o=[]
    a=q('6_1');b=q('6_2')
    o=[d11(q('1_1')),d13(q('1_3')),d13(q('1_4'),False),red(d61(a),R61),red(d62(b),R62),d81(q('8_1')),d91(q('9_1'))]
    o=[x.clip(0,255).astype(np.uint8) for x in o]
    cv2.imwrite('z1.png',np.vstack([np.hstack([cv2.resize(o[i],(960,444),interpolation=cv2.INTER_AREA) for i in (0,1)]),np.hstack([cv2.resize(o[i],(960,444),interpolation=cv2.INTER_AREA) for i in (3,4)]),np.hstack([cv2.resize(o[i],(960,444),interpolation=cv2.INTER_AREA) for i in (5,6)])]))
    cv2.imwrite('z2.png',np.vstack([np.hstack([o[1],o[2]]),np.hstack([o[3],o[4]])]))
