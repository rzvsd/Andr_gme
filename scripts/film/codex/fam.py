from ecl import *
from art import smear
import sys
from art import smear
def shade(y): return 1-.86*np.clip((y-368)/224.,0,1)      # codex's own dark band under the caption
def cutout(n): return cv2.imread(f'cut/{n}.png',-1).astype(np.float32)
def place(n,ax,ay,X,Y,s,rot=0,flip=False,sy=None,persp=None,mask=None):     # point (ax,ay) of the cut-out goes to (X,Y)
    c=cutout(n) if isinstance(n,str) else n; c=c.copy(); al=c[...,3:]/255; 
    if mask is not None: al=al*mask[...,None]
    c=np.dstack([c[...,:3]*al,al*255]); t=np.radians(rot); f=-1 if flip else 1; sy=sy or s
    M=np.float32([[s*f*np.cos(t),s*np.sin(t),0],[-s*f*np.sin(t)*sy/s,sy*np.cos(t),0]]); M[:,2]=np.array([X+OFF[0],Y+OFF[1]])-M[:,:2]@np.array([ax,ay])
    ss=max(1,int(round(1/max(s,.01)*.5))); 
    if s<.6: c=cv2.GaussianBlur(c,(0,0),.42/s)
    o=cv2.warpAffine(c,M,(W,H),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0)); a=np.clip(o[...,3:]/255,0,1); return np.clip(o[...,:3]/np.maximum(a,1e-3),0,255)*(a>.004),a
def over(img,la,dim=1.): c,a=la; return img*(1-a)+c*dim*a
def paint(c,seed=1,amp=.22,s=1.6):      # the relief of thick oil paint: short strokes that change direction
    r=np.random.default_rng(seed); z=lambda:r.standard_normal((H,W)).astype(np.float32); g=lambda sx,sy:(lambda n:n/n.std())(cv2.GaussianBlur(z(),(0,0),sx,sigmaY=sy)); sel=np.clip(cv2.GaussianBlur(z(),(0,0),9*s)*22*s+.5,0,1)
    n=g(s*2.6,s*.75)*sel+g(s*.75,s*2.6)*(1-sel)+.6*g(s*.9,s*.9); e=n-np.roll(n,(1,1),(0,1)); e/=e.std(); return np.clip(c*(1+amp*.36*e[...,None])+e[...,None]*2.0,0,255)
def wipe(img,m,soft=3,seed=8,rel=5.,grow=9,dim=1.,flat=None):
    k=8 if grow<20 else 4; big=cv2.dilate(m,np.ones((grow,grow))); sm=cv2.resize(img,(W//k,H//k),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8); mm=(cv2.resize(big,(W//k,H//k),interpolation=cv2.INTER_AREA)>0).astype(np.uint8)*255
    base=cv2.resize(cv2.GaussianBlur(cv2.inpaint(sm,mm,5,cv2.INPAINT_TELEA),(0,0),2.),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32); a=cv2.GaussianBlur(m,(0,0),soft)[...,None]/255.
    if flat: base=base*0+np.median(img[flat[1]:flat[3],flat[0]:flat[2]].reshape(-1,3),0); rel*=.5
    return img*(1-a)+paint(base*dim,seed,rel/18.*1.0,1. if flat else 1.6)*a
D=shade(np.arange(H))[:,None,None]
def six_painted(img,ice,mush,smear,zp,ry,donor1,donor2,amp=.2,dimz=.9,tint=(.86,.93,.95),keep=None,soft=3,s=1.6,grow=9,dim=1.,flat=None):
    P=img/D
    x=wipe(P,np.maximum(fill(ice),fill(mush)),soft,grow=grow,dim=dim,flat=flat)
    c,a=zp; c=paint(c,3,amp,s); x=x+cv2.GaussianBlur(a.astype(np.float32),(0,0),14)[...,None]*np.array([60,42,8],np.float32)*.6; x=over(x,(c*np.array(tint),a*.97),dimz)
    c,a=ry; c=paint(c,5,amp,s); x=x+cv2.GaussianBlur(a.astype(np.float32),(0,0),14)[...,None]*np.array([0,18,40],np.float32)*.6; x=over(x,(c*np.array([.8,.80,1.]),a*.98),.95)
    k=fill(smear,1.0)[...,None] if smear else 0
    x=x*(1-k)+P*k if smear else x
    return np.clip(x,0,255)*D
Q=lambda ps:[(700+x/1.5,180+y/1.5) for x,y in ps]
rayclean=lambda:(lambda c:(np.dstack([c[...,:3],np.where(np.arange(c.shape[0])[:,None]>508,0,c[...,3])])))(cutout('ray'))
def e72(img):
    ice=[Q([(55,400),(75,385),(110,365),(170,385),(165,425),(200,450),(255,400),(250,340),(320,310),(350,350),(440,265),(480,330),(515,340),(515,410),(560,410),(560,460),(595,530),(600,640),(170,640),(180,510),(120,470),(60,440)])]
    mush=[Q([(440,240),(445,190),(490,170),(560,190),(565,235),(600,265),(590,190),(620,130),(700,75),(800,45),(880,35),(990,70),(990,600),(880,600),(780,515),(735,480),(730,500),(680,490),(655,440),(600,350),(520,285),(450,255)])]
    zp=place('zip',200,265,940,494,.78,rot=16); ry=place(rayclean(),255,270,1196,378,.58,rot=6,flip=True)
    return six_painted(img,ice,mush,None,zp,ry,(-150,40),(-190,-250))
LENS=ell(697,263,281,271)
def e73(img):
    i2=[(785,592),(790,500),(850,440),(900,400),(985,350),(1015,395),(1045,410),(1050,455),(1075,500),(1085,592)]
    m2=[(980,300),(985,262),(1020,255),(1050,280),(1075,300),(1055,270),(1065,215),(1130,175),(1190,155),(1290,155),(1290,440),(1250,485),(1100,470),(1085,430),(1085,370),(1050,345),(1000,325)]
    zp=place('zip',200,265,915,452,.78,rot=16); ry=place(rayclean(),255,270,1171,336,.58,rot=6,flip=True)
    return six_painted(img,[i2],[m2],[LENS,[(1000,190),(1010,205),(960,205),(960,190)]],zp,ry,0,0)
def e71p(img):
    i2=[(898,300),(905,290),(935,280),(945,262),(962,240),(985,262),(990,290),(1010,350),(1008,368),(985,384),(930,384),(903,350)]
    m2=[(985,232),(1012,230),(1035,246),(1022,215),(1050,180),(1090,165),(1125,180),(1147,215),(1143,262),(1112,280),(1112,305),(1085,320),(1040,315),(1015,280),(988,262)]
    zp=place('zip',200,265,957,326,.33,rot=16); ry=place(rayclean(),255,270,1078,250,.27,rot=4,flip=True)
    return six_painted(img,[i2],[m2],None,zp,ry,0,0,amp=.12,soft=1.5,s=.9,dimz=.95,flat=(1020,322,1110,368))
def d71(i): return planet(i,(807,331,44,48),[ell(806,332,54,58)],[[(755,280),(765,262),(800,262),(825,245),(832,290),(822,296),(800,302),(765,310)]],[],(.15,.0,.55),seed=11,thr=.25,smin=35)
def d72(i): return planet(i,(441,560,138,128),[[(300,470),(420,430),(560,440),(610,415),(612,470),(585,500),(590,592),(300,592)]],[[(265,390),(380,385),(410,400),(420,345),(500,335),(510,380),(470,420),(438,455),(425,458),(405,452),(270,475)],ell(470,513,31,33),ell(523,488,24,28)],[[(550,430),(612,410),(612,475),(575,500),(552,475)]],(.35,-.25,.5),seed=21,thr=.3,hue=(14,70),smin=35,vmin=6)
def d73(i): return planet(i,(417,520,138,128),[[(290,430),(395,392),(520,425),(535,592),(290,592)]],[LENS,[(180,350),(330,350),(400,400),(400,418),(330,470),(200,500)],ell(419,511,31,33),ell(470,484,22,27)],[],(.35,-.25,.5),seed=21,thr=.3,hue=(14,70),smin=35,vmin=6)
def f71(i): return e71(d71(e71p(smear(i))))
def f72(i): return d72(e72(i))
def f73(i):
    from lens import lens
    return lens(d73(e73(i)))
def wide(ed):       # a camera that moves out: paint on its last, widest picture, in the coordinates of the first one
    import dot,ecl,fam
    def go(ref,at,z):
        ox,oy=72,40; w,h=W+2*ox,H+2*oy; o=at(0,0); A=np.float32([[z,0,o[0]-z*ox],[0,z,o[1]-z*oy]])
        big=cv2.warpAffine(ref,A,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        mods=(dot,ecl,fam,sys.modules['__main__']); old=[(m,getattr(m,'H',H),getattr(m,'W',W)) for m in mods]; OFF[:]=[ox,oy]; dk=fam.D
        try:
            for m in mods: m.H,m.W=h,w
            fam.D=shade(np.arange(h)-oy)[:,None,None]; out=ed(big.copy())
        finally:
            for m,a,b in old: m.H,m.W=a,b
            fam.D=dk; OFF[:]=[0,0]
        d=cv2.warpAffine((out-big).astype(np.float32),A,(W,H),flags=cv2.INTER_CUBIC); return ref+d
    return go
if __name__=='__main__':
    q=lambda n:cv2.imread(f'fr/{n}.png').astype(np.float32); o=[d71(e71p(q('7_1')))[:420,600:1280],f72(q('7_2')),f73(q('7_3'))]
    cv2.imwrite('z1.png',np.vstack([cv2.resize(o[0],(1280,790),interpolation=cv2.INTER_CUBIC),o[1][300:],o[2]]).clip(0,255).astype(np.uint8))
