from dot import *
import os; ART=os.environ.get('ART','/tmp/art/')
def hair(img,poly,smin=60):     # the violet tuft becomes the sun's fire
    f=np.clip(img,0,255).astype(np.uint8); hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV).astype(np.float32); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    a=np.clip((h-110)/6,0,1)*fill(poly,1.2); a=cv2.GaussianBlur(a.astype(np.float32),(0,0),.8)[...,None]
    t=np.clip(v/255*1.35,0,1); K=np.array([[10,20,90],[0,60,205],[10,130,250],[60,200,255],[190,245,255]],np.float32); x=t*4; i=np.clip(x.astype(int),0,3); fr=(x-i)[...,None]
    fire=K[i]*(1-fr)+K[i+1]*fr; det=(v-cv2.GaussianBlur(v,(0,0),3))[...,None]; return img*(1-a)+np.clip(fire+det*1.0,0,255)*a
def corona(cx,cy,rx,ry,turn=0.,grow=1.0,soft=0.):   # codex's own fire of the eclipse (Royals.jpg, last picture), wound around a new body
    A=cv2.imread(ART+'Royals.jpg').astype(np.float32); c0,r0=(935+166.7,935+125.7),89.
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); u=(xx-cx)/rx; v=(yy-cy)/ry; rho=np.hypot(u,v); th=np.degrees(np.arctan2(v,u))+turn; th=(th+90+180)%360-180   # 0 = up
    lim=100.; t=np.abs(th); s=np.sign(th); t=np.where(t>lim,2*lim-t,t); t=np.radians(s*t-90); q=1+(rho-1)/grow
    A[935:947]=A[945:947].mean(0); w=np.clip((np.arange(1254)-943)/14.,0,1)[:,None,None]; A=A*w+np.array([22,4,38])*(1-w); R=cv2.remap(A.astype(np.float32),(c0[0]+q*r0*np.cos(t)).astype(np.float32),(c0[1]+q*r0*np.sin(t)).astype(np.float32),cv2.INTER_CUBIC); bg=np.array([22,4,38],np.float32)
    R=np.clip(R-bg*1.3,0,255)*np.array([1.,.86,1.1])*np.clip((q-.93)/.05,0,1)[...,None]*np.clip((1.62-q)/.2,0,1)[...,None]; R=cv2.GaussianBlur(R,(0,0),soft) if soft else R
    glow=np.exp(-np.clip(rho-1,0,9)/.35)[...,None]*np.array([6,48,110],np.float32)*.7
    return R,glow
def ring(img,pts,w,ball=None,grow=9):      # take the orbit ring (and its little planet) away
    m=np.zeros((H,W),np.uint8); cv2.polylines(m,[np.array(pts,np.int32)],False,255,w)
    if ball: cv2.circle(m,ball[:2],ball[2],255,-1)
    return m
def erase(img,m,donor,sig=6,soft=2.5):   # smooth colour from around, texture from `donor` px beside
    k=8 if m.sum()/255>9000 else 4; big=cv2.dilate(m,np.ones((5,5))); sm=cv2.resize(img,(W//k,H//k),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8); mm=(cv2.resize(big,(W//k,H//k),interpolation=cv2.INTER_AREA)>0).astype(np.uint8)*255
    base=cv2.resize(cv2.GaussianBlur(cv2.inpaint(sm,mm,5,cv2.INPAINT_TELEA),(0,0),1.2),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    det=img-cv2.GaussianBlur(img,(0,0),sig); det=np.roll(det,donor,(0,1)); a=cv2.GaussianBlur(m,(0,0),soft)[...,None]/255.
    return img*(1-a)+np.clip(base+det,0,255)*a
def king(img,hairp,bodyp,ringm,donor,cx,cy,r,limb,size=.33,seed=3,n=1.0,extra=()):
    x=erase(img,ringm,donor); x=hair(x,hairp)
    fg=np.maximum.reduce([fill([bodyp]+list(extra)),fill([hairp])*(0 if False else 1)]).astype(np.float32)
    return x
Z=lambda ps:[(x/2.4+180,y/2.4+100) for x,y in ps]
def put(img,fg,*c,**k):
    fire,glow=corona(*c,**k); a=cv2.GaussianBlur(fg.astype(np.float32),(0,0),1.3)[...,None]; b=255-(255-img)*(1-np.clip(glow/255.,0,1))*(1-np.clip(fire/255.,0,1))
    return img*a+b*(1-a)
def e71(img):
    L=[Z(p) for p in ([(66,196),(95,163),(130,133),(180,112),(240,106),(310,110),(380,128),(440,153),(490,188),(522,222),(515,226),(455,188),(432,242),(400,217),(340,197),(270,182),(200,174),(130,182)],
      [(338,62),(400,70),(450,90),(500,123),(537,158),(552,190),(520,222),(480,182),(440,152),(422,120),(385,90)],
      [(60,408),(72,340),(107,280),(158,233),(230,206),(310,201),(380,210),(432,240),(390,268),(350,250),(342,278),(290,272),(220,287),(150,322),(102,367)],
      [(177,446),(183,385),(213,333),(258,303),(306,298),(300,338),(250,362),(212,402)])]
    m=ring(img,Z([(262,528),(190,542),(152,572),(150,605),(190,645),(262,673),(340,692),(425,708),(472,716)]),17,(int(472/2.4+180),int(710/2.4+100),31)); x=erase(img,m,(66,0),soft=2)
    x=erase(x,ring(img,Z([(500,722),(540,727),(676,734)]),17),(40,6),soft=2); x=erase(x,ring(img,Z([(893,672),(910,698),(900,726)]),11),(9,0),soft=1.5)
    x=hair(x,L)
    fg=fill([Z(ell(554,570,306,294)),Z([(700,660),(790,636),(850,628),(897,680),(890,760),(830,800),(700,800)]),Z(ell(520,905,76,62)),Z(ell(625,895,48,56)),Z([(302,310),(312,378),(420,330),(668,272),(660,160),(634,120),(625,78),(600,72),(580,112),(585,165),(552,165),(520,222),(450,180),(430,250),(355,250),(345,300)])]+L)>0
    return put(x,fg.astype(np.float32),411,337,129,124,turn=24,grow=.95)
def e74(img):
    L=[[(57,97),(75,58),(120,23),(180,-2),(530,-2),(507,22),(470,46),(425,14),(395,4),(388,52),(340,40),(250,34),(170,47),(110,70)],
       [(61,295),(64,240),(88,180),(128,118),(190,78),(260,53),(330,49),(385,58),(400,75),(355,106),(310,92),(300,132),(262,142),(232,152),(172,182),(122,227),(86,272)]]
    m=ring(img,[(222,320),(170,330),(133,358),(134,390),(165,420),(215,448),(280,472),(350,493),(400,506)],36,(399,502,76)); x=erase(img,m,(165,0),sig=8,soft=4)
    x=erase(x,ring(img,[(455,522),(530,540),(622,552)],34),(95,-50),sig=8,soft=4); x=hair(x,L)
    crown=[(262,224),(246,150),(258,138),(300,165),(302,92),(318,92),(355,112),(400,75),(388,10),(400,2),(425,20),(470,45),(510,20),(520,0),(640,0),(655,20),(672,92)]
    fg=fill([ell(532,352,331,268),crown,[(760,430),(850,420),(930,470),(935,592),(700,592)],[(842,440),(862,385),(896,318),(913,270),(945,225),(985,200),(1040,188),(1082,205),(1080,222),(1062,250),(1062,298),(1054,298),(1050,240),(1010,300),(960,336),(955,355),(925,365),(918,412),(898,440)]]+L)>0
    return put(x,fg.astype(np.float32),532,350,333,272,turn=26,grow=.8,soft=.8)
if __name__=='__main__':
    q=lambda n:cv2.imread(f'fr/{n}.png').astype(np.float32); cv2.imwrite('z1.png',np.vstack([e71(q('7_1')),e74(q('7_4'))]).clip(0,255).astype(np.uint8))
