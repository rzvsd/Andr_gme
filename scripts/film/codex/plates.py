from hush import *
from art import frame,dark
from tag import out,o11
r_=lambda s:np.random.default_rng(s)
GL=[[(352,-2),(622,-2),(622,5),(350,38)],[(658,-2),(935,-2),(938,28),(660,5)],[(968,-2),(1095,-2),(1113,68),(980,38)],[(205,-2),(318,-2),(312,42),(172,82)],
 [(340,72),(620,42),(620,338),(318,342)],[(663,40),(945,66),(985,336),(664,338)],[(982,72),(1128,98),(1172,332),(1020,334)],[(155,118),(305,85),(283,340),(112,342)],
 [(316,384),(620,382),(620,578),(306,577)],[(668,382),(990,376),(1002,556),(668,578)],[(1030,373),(1175,366),(1198,538),(1042,555)],[(98,378),(283,380),(268,562),(80,542)]]
PLN=[(438,137,60),(560,204,44),(855,128,64),(706,244,28),(843,272,54),(1033,143,34)]
def window():
    P=cv2.imread('fr/2_4.png').astype(np.float32)/D; hand=[(100,592),(150,540),(182,490),(150,425),(148,375),(185,348),(222,350),(218,290),(235,250),(280,240),(330,262),(385,240),(432,262),(440,320),(410,440),(450,395),(500,388),(530,430),(500,500),(450,545),(430,592)]
    src=P.copy(); m=np.zeros((H,W),np.uint8); cv2.circle(m,(843,272),62,255,-1); src=wipe(src,m,4,rel=.6); mir=src[:,::-1].copy(); mir[235:345,325:450]=P[235:345,495:620]; mir[:,60:312]=np.where(np.arange(H)[:,None,None]>200,np.roll(mir,26,1)[:,60:312],mir[:,60:312])
    g=fill(GL,.8)[...,None]; h=fill([hand],3)[...,None]; h=cv2.dilate(h[...,0],np.ones((7,7)))[...,None]
    bar=P[100:200,1003-8:1003+8] if False else P[330:372,690:960]; fr=np.full((H,W,3),np.median(bar.reshape(-1,3),0),np.float32); fr=fr*(1+.35*cv2.GaussianBlur(r_(2).standard_normal((H,W)).astype(np.float32),(0,0),5)[...,None]*9*.6); ed=np.zeros((H,W),np.uint8)
    for p in GL: cv2.polylines(ed,[np.array(p,np.int32)],True,255,2,cv2.LINE_AA)
    e=cv2.GaussianBlur(ed,(0,0),1)[...,None]/255.; fr=fr+e*np.array([120,70,45]); new=mir*g+fr*(1-g); return P*(1-h)+new*h
def even(X,m):         # keep the detail of a patch, take its light from around it
    M=cv2.dilate(m,np.ones((25,25))); lo=cv2.GaussianBlur(X.astype(np.float32),(0,0),14); a=cv2.GaussianBlur(cv2.dilate(m,np.ones((9,9))),(0,0),8)[...,None]/255.; return np.clip(X+(diffuse(X,M)-lo)*a,0,255)
def window2():         # the same window with one straight bar on the left
    X=window().astype(np.float32); o=X.copy(); xs=np.arange(W)
    for y in range(80,563):
        if 341<y<379: continue
        if y<342: xe=(303-(y-85)*.142 if y<236 else 283)-4; xt=GL[7][1][0]-(y-85)*(GL[7][1][0]-GL[7][2][0])/255.
        else: xe=277-(y-385)*.085-3; xt=GL[11][1][0]-(y-380)*(GL[11][1][0]-GL[11][2][0])/182.
        x0=xe-70; k=np.arange(int(x0),int(xt)+2); src=x0+(k-x0)*(xe-x0)/(xt+1-x0); 
        for c in range(3): o[y,k,c]=np.interp(src,xs,X[y,:,c])
    X=o; p=[(330,232),(446,232),(446,337),(322,337)]; q=[(200,232),(284,232),(284,337),(196,337)]; 
    row=np.median(X[:,452:612],1); row=np.stack([np.convolve(np.pad(row[:,c],8,'edge'),np.ones(17)/17,'valid') for c in range(3)],1)[:,None]
    for poly,gain in ((p,1.),(q,.95)):
        big=[(a,b-(14 if b<300 else 0)) for a,b in poly]; m=fill([big]).astype(np.float32)/255.; ins=fill([GL[4] if poly is p else GL[7]]).astype(np.float32)/255.; mm=m*ins
        n=lambda Z,mk:cv2.GaussianBlur(Z*mk[...,None],(0,0),12)/(cv2.GaussianBlur(mk,(0,0),12)[...,None]+1e-3)
        a=(cv2.GaussianBlur(m,(0,0),9)*ins)[...,None]; X=np.clip(X+(row*gain-n(X,ins))*a,0,255)
    m=fill([[(136,378),(166,378),(162,450),(142,450)]]); a=cv2.GaussianBlur(m,(0,0),3)[...,None]/255.; X=X*(1-a)+(diffuse(X,cv2.dilate(m,np.ones((13,13))))+0)*a
    G=fill(GL,.8)[...,None]; h=fill([[(100,592),(84,560),(100,372),(110,345),(240,340),(276,240),(290,86),(340,72),(326,240),(330,344),(640,336),(640,386),(330,384),(315,592)]],2)[...,None]
    fr=np.array([10,7,9],np.float32)+cv2.GaussianBlur(r_(2).standard_normal((H,W)).astype(np.float32),(0,0),4)[...,None]*14; ed=np.zeros((H,W),np.uint8); [cv2.polylines(ed,[np.array(g,np.int32)],True,255,2,cv2.LINE_AA) for g in GL]; e=cv2.GaussianBlur(ed,(0,0),1)[...,None]/255.
    return X*(1-h*(1-G))+fr*h*(1-G)+e*h*np.array([110,70,50])*.6
def planets():     # the six worlds, cut from the window of chapter 2
    P=cv2.imread('fr/2_4.png').astype(np.float32); o=[]
    for i,(x,y,r) in enumerate(PLN):
        R=int(r*2.0) if i==2 else int(r*1.15); c=P[max(0,y-R):y+R,x-R:x+R].copy(); h,w=c.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; cy=y-max(0,y-R); q=np.hypot(xx-R,yy-cy)/(r*.86)
        a=np.clip((1-q)*r*.6+.5,0,1)
        if i==2: rg=np.zeros((h,w),np.uint8); cv2.ellipse(rg,(R-14+3,cy-5),(108,26),-23,0,360,255,17); a=np.maximum(a,cv2.GaussianBlur(rg,(0,0),1.2)/255.*np.clip((c.max(2)-70)/60,0,1))
        o.append(np.dstack([c,a*255]).astype(np.float32))
    return o
def diffuse(img,m,k=8,it=1500):
    s=cv2.resize(img.astype(np.float32),(W//k,H//k),interpolation=cv2.INTER_AREA); mm=(cv2.resize(m,(W//k,H//k),interpolation=cv2.INTER_AREA)>0)[...,None]; x=s.copy(); x[mm[...,0]]=s[~mm[...,0]].mean(0)
    for _ in range(it): x=np.where(mm,cv2.blur(x,(3,3)),s)
    return cv2.resize(cv2.GaussianBlur(x,(0,0),1),(W,H),interpolation=cv2.INTER_CUBIC)
def sea():     # chapter 8, last picture, without Glim: lit and dark
    f=frame(8,356).astype(np.float32); L=f/D; K=dark(f)/D; m=fill([[(140,288),(150,250),(230,222),(340,215),(440,240),(515,235),(560,215),(615,240),(625,318),(560,336),(500,338),(440,342),(380,330),(300,268),(200,285)]])
    st=stars(3,60,(60,20,560,330)); W2=lambda X:(lambda a,d:np.clip(X*(1-a)+d*a,0,255))(cv2.GaussianBlur(m,(0,0),9)[...,None]/255.,diffuse(X,np.maximum(cv2.dilate(m,np.ones((21,21))),fill([[(100,292),(330,250),(560,205),(640,225),(700,330),(560,352),(430,362),(330,350),(200,300)]])))*0+np.minimum(diffuse(X,np.maximum(cv2.dilate(m,np.ones((21,21))),fill([[(100,292),(330,250),(560,205),(640,225),(700,330),(560,352),(430,362),(330,350),(200,300)]]))),np.array([62,20,34])+np.clip((np.arange(H)-262)/60.,0,1)[:,None,None]*np.array([6,34,58]))); a=cv2.GaussianBlur(m,(0,0),9)[...,None]/255.
    lift=0; f=lambda X:W2(X)+(lift+st)*a
    return f(L),f(K)
def stars(seed,n,box,b=1.):
    r=r_(seed); z=np.zeros((H,W,3),np.float32)
    for _ in range(n):
        x,y=r.uniform(box[0],box[2]),r.uniform(box[1],box[3]); c=np.array([[255,200,170],[255,160,230],[255,240,230]][r.integers(3)])*r.uniform(.25,1.)**2; cv2.circle(z,(int(x*8),int(y*8)),int(r.uniform(.5,1.5)*8),tuple(float(q) for q in c),-1,cv2.LINE_AA,3)
    return cv2.GaussianBlur(z,(0,0),.8)*b
def keyhole():
    P=cv2.imread('fr/9_3.png').astype(np.float32)/D; t=np.linspace(np.pi*.80,np.pi*2.20,60); hole=[(638+131*np.cos(a),160+133*np.sin(a)) for a in t]+[(733,240),(800,534),(480,534),(552,240)]
    return P,fill([hole],1.6)
def cut_poly(n,polys,pad=0,fix=None,feather=1.4):
    P=cv2.imread(f'fr/{n}.png').astype(np.float32)/np.maximum(D,.24); P=P if not fix else fix(P); P=cv2.copyMakeBorder(P,0,pad,0,0,cv2.BORDER_REPLICATE); m=np.zeros(P.shape[:2],np.uint8)
    for p in polys: cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return np.dstack([np.clip(P,0,255),cv2.GaussianBlur(m,(0,0),feather).astype(np.float32)])
def stroke(ps,w): m=np.zeros((H,W),np.uint8); cv2.polylines(m,[np.array(ps,np.int32)],False,255,w,cv2.LINE_AA); c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); return [x[:,0] for x in c]
GH=[(715,250),(718,200),(745,140),(762,110),(768,88),(800,75),(840,71),(866,66),(1000,60),(1060,75),(1120,103),(1160,130),(1185,165),(1215,220),(1245,290),(1290,330),(1290,592),(640,592),(640,560),(625,500),(640,474),(596,440),(556,390),(535,310),(541,262),(552,240),(572,226),(594,222),(612,232),(618,250),(612,287),(650,291),(652,262),(668,242),(690,236),(712,250)]
GT=[[(860,72),(870,35),(895,-2),(1012,-2),(965,30),(935,62),(905,85)],[(990,70),(1000,35),(1050,16),(1110,8),(1180,20),(1245,58),(1282,112),(1235,84),(1170,62),(1100,54),(1030,68)],[(1070,82),(1130,74),(1185,96),(1228,144),(1180,118),(1130,106)]]
GS=[(150,77),(215,18),(290,-2),(612,-2),(624,60),(640,95),(560,125),(500,120),(400,112),(300,130),(235,160),(192,197),(205,140),(260,88),(330,62),(400,62),(330,50),(250,40),(190,52)]
def gulp_happy(): return cut_poly('4_1',[GH]+GT+stroke([(1200,177),(1245,184),(1272,212),(1268,245),(1240,284)],11))
def gulp_sad():
    def fix(P):
        lat=fill([[(655,425),(690,362),(712,348),(820,333),(970,322),(1015,592),(530,592),(540,520),(585,480)]],3)[...,None]; q=np.zeros((H,W,3),np.float32); q[325:592,530:810]=cv2.resize(P[135:325,255:465],(280,267),interpolation=cv2.INTER_CUBIC)[:,::-1]*np.array([.8,.8,1.1]); return P*(1-lat)+q*lat
    return cut_poly('3_4',[ell(517,335,284,290),GS]+stroke([(242,260),(195,273),(166,306),(178,348),(240,398)],11),120,fix)
def balcony():        # chapter 1, first picture, with nobody on it: the lamp lit, and the lamp out
    F=load(1)[:114]; from tag import untag; untag(F,0,114,88); P=F[12].astype(np.float32)/D
    who=[[(60,150),(330,150),(350,240),(440,300),(420,480),(380,530),(140,530),(110,420),(60,290)],[(380,592),(400,20),(560,-5),(840,-5),(860,500),(840,592)],[(830,592),(840,220),(1000,140),(1040,100),(1290,100),(1290,592)]]
    m=fill(who); m[:,:]=np.where(np.arange(H)[:,None]>470,0,m); sky=wipe(P,m,8,rel=.05,flat=(265,60,360,130)); a=cv2.GaussianBlur(m,(0,0),8)[...,None]/255.
    y=np.arange(H)[:,None,None]/H; sky=sky+a*(np.array([38,6,14])*np.clip(y*2-.2,0,1)+stars(11,150,(260,0,1280,320),.9)); g=np.exp(-(((np.mgrid[0:H,0:W][1]-1080)/260.)**2+((np.mgrid[0:H,0:W][0]-150+(np.mgrid[0:H,0:W][1]-1080)*.35)/38.)**2))[...,None]*a*np.array([70,10,45]); sky=sky+g
    # the railing goes all the way round
    R=np.zeros((H,W,3),np.float32); A=np.zeros((H,W),np.uint8); xs=np.arange(-20,1310,10); top=lambda x:337-((x-660)/660.)**2*36; bot=lambda x:437+((x-660)/660.)**2*22
    for x in range(8,1300,46): cv2.line(R,(x,int(top(x))),(x,int(bot(x))+22),(46,24,34),13,cv2.LINE_AA); cv2.line(R,(x-4,int(top(x))),(x-4,int(bot(x))+20),(105,66,96),2,cv2.LINE_AA); cv2.line(A,(x,int(top(x))),(x,int(bot(x))+22),255,13,cv2.LINE_AA)
    for f,w,c in ((bot,12,(52,28,38)),(top,15,(60,34,46))):
        p=np.array([[x,f(x)] for x in xs],np.int32); cv2.polylines(R,[p],False,c,w,cv2.LINE_AA); cv2.polylines(R,[p-[0,w//3]],False,(130,96,150),2,cv2.LINE_AA); cv2.polylines(A,[p],False,255,w,cv2.LINE_AA)
    keep=np.maximum(fill([[(-9,250),(118,250),(118,480),(-9,480)]],2),0)[...,None]; b=cv2.GaussianBlur(A,(0,0),1.1)[...,None]/255.*(1-keep); X=sky*(1-b)+cv2.GaussianBlur(R,(0,0),.9)*b
    # floor: the old boards, without feet and blue light
    fl=P.copy(); ff=fill([[(120,440),(400,440),(400,530),(120,530)],[(820,430),(1240,430),(1240,520),(820,520)]]); fl[440:530,120:400]=fl[440:530,120:400]; 
    donor=np.roll(P,(0,0),(0,1)); strip=P[455:592,395:470]; 
    warm=fl.copy(); bl=np.clip((fl[...,0]-fl[...,2])/40.,0,1)[...,None]; lum=fl.mean(2,keepdims=True); warm=fl*(1-bl)+lum*np.array([.55,.85,1.35])*bl*.8
    w=wipe(warm,ff,8,rel=.4); t=np.clip((np.arange(H)-452)/22.,0,1)[:,None,None]; X=X*(1-t)+w*t
    return X,o11(X)
def gulp_small():      # the whole Gulp of chapter 3, sad, with a tuft that ends and with feet
    c=cutout('gsad'); T=[(150,77),(200,46),(260,24),(330,12),(400,9),(470,18),(540,44),(612,84),(640,118),(560,128),(500,122),(400,114),(300,132),(235,162),(192,197),(205,140),(252,92),(200,62)]; m=np.zeros(c.shape[:2],np.uint8); cv2.fillPoly(m,[smooth_poly(T,6).astype(np.int32)],255); cv2.fillPoly(m,[np.array(ell(517,335,284,290),np.int32)],255); top=np.arange(c.shape[0])[:,None]<215; m[(top[:,0]),:]=m[top[:,0],:]
    a=np.where(top,np.minimum(c[...,3],cv2.GaussianBlur(m,(0,0),1.6)),c[...,3]); b=cv2.cvtColor(c[...,:3].clip(0,255).astype(np.uint8),cv2.COLOR_BGR2HSV); c[...,3]=a; o=np.zeros((720,1280,4),np.float32); F=cv2.imread('fr/7_1.png').astype(np.float32)/D
    for cx,cy,rx,ry,X,Y in ((397,477,32,26,410,645),(440,473,20,23,585,642)):
        z=cv2.resize(F[cy-30:cy+30,cx-36:cx+36],None,fx=2.6,fy=2.6,interpolation=cv2.INTER_CUBIC); q=np.zeros(z.shape[:2],np.uint8); cv2.ellipse(q,(z.shape[1]//2,z.shape[0]//2),(int(rx*2.5),int(ry*2.4)),0,0,360,255,-1); y0,x0=Y-z.shape[0]//2,X-z.shape[1]//2; z=z[:720-y0]; q=q[:720-y0]; g=o[y0:y0+z.shape[0],x0:x0+z.shape[1]]; k=cv2.GaussianBlur(q,(0,0),2)[...,None]/255.; g[...,:3]=g[...,:3]*(1-k)+z*k; g[...,3:]=np.maximum(g[...,3:],k*255)
    c=cv2.copyMakeBorder(c,0,8,0,0,cv2.BORDER_CONSTANT); k=c[...,3:]/255; o[...,:3]=o[...,:3]*(1-k)+c[...,:3]*k; o[...,3:]=np.maximum(o[...,3:],k*255); return o
if __name__=='__main__':
    np.save('pl/window.npy',window2().astype(np.float32)); L,K=sea(); np.save('pl/sealit.npy',L.astype(np.float32)); np.save('pl/seadark.npy',K.astype(np.float32)); cv2.imwrite('cut/ghappy.png',gulp_happy().clip(0,255).astype(np.uint8)); cv2.imwrite('cut/gsad.png',gulp_sad().clip(0,255).astype(np.uint8))
    for i,p in enumerate(planets()): cv2.imwrite(f'cut/world{i}.png',p.clip(0,255).astype(np.uint8))
    cv2.imwrite('cut/gsmall.png',gulp_small().clip(0,255).astype(np.uint8))
    s=lambda n:(lambda c:c[...,:3]*(c[...,3:]/255)+110*(1-c[...,3:]/255))(cv2.imread(f'cut/{n}.png',-1).astype(np.float32)); a=s('ghappy'); b=s('gsad')[:592]
    w=np.full((270,1280,3),40,np.float32); x=5
    for i in range(6): c=s(f'world{i}'); w[5:5+c.shape[0],x:x+c.shape[1]]=c; x+=c.shape[1]+5
    cv2.imwrite('z1.png',np.vstack([np.hstack([np.load('pl/window.npy'),L]),np.hstack([a,b])]).clip(0,255).astype(np.uint8)); cv2.imwrite('z2.png',np.vstack([w,K]).clip(0,255).astype(np.uint8))
