"""Hush as in the game (src/hero/dots/lightsout/hush1.js: night blue, two wisps, a blue smile, a gold spark in the chest), painted in the way of codex's films.
hush(mood, light): mood sad|soft|joy|warm, light night|door|dawn. The form is the game's own, marched ray by ray; the light, the fur and the eyes are ours."""
import sys,cv2,numpy as np
S,HW,HH=470.,1000,1060          # pixels in one unit, the picture
hy=lambda *a:np.sqrt(sum(x*x for x in a))
ball=lambda c,r:lambda p:hy(p[0]-c[0],p[1]-c[1],p[2]-c[2])-r
def egg(c,a):
    def f(p):
        q=[p[i]-c[i] for i in range(3)]; k0=hy(*[q[i]/a[i] for i in range(3)]); k1=hy(*[q[i]/a[i]**2 for i in range(3)])+1e-6; return k0*(k0-1)/k1
    return f
def limb(a,b,ra,rb):
    a,b=np.float32(a),np.float32(b); d=b-a; l=float(d@d)+1e-9
    def f(p): q=[p[i]-a[i] for i in range(3)]; t=np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/l,0,1); return hy(*[q[i]-d[i]*t for i in range(3)])-(ra+(rb-ra)*t)
    return f
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def tube(P,st=7):
    n=len(P); at=lambda i:np.float32(P[max(0,min(n-1,i))]); Q=[]
    for i in range(n-1):
        for j in range(st): t=j/st; p0,p1,p2,p3=(at(i+q) for q in (-1,0,1,2)); Q.append(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    Q.append(at(n-1)); L=[limb(Q[i][:3],Q[i+1][:3],Q[i][3],Q[i+1][3]) for i in range(len(Q)-1)]
    def f(p):
        d=L[0](p)
        for g in L[1:]: d=np.minimum(d,g(p))
        return d
    return f
B1,B2,B3=ball((0,1.06,0),.56),egg((0,.62,0),(.42,.40,.36)),ball((0,.30,0),.18)
def body(p):
    d=smin(smin(B1(p),B2(p),.2),B3(p),.2); y=p[1]; return d-np.where(y<.6,.06*np.sin(np.arctan2(p[2],p[0])*5)*(.6-y)*2.0,0)
def wisps(lean):
    A=tube([(.12,1.46,0,.2),(.02+lean*.2,1.70,-.02,.15),(-.18+lean*.6,1.86,-.03,.09),(-.42+lean,1.88,-.03,.045),(-.56+lean*1.3,1.78,-.03,.012)]); B=tube([(-.12,1.44,0,.15),(-.32+lean*.3,1.56,.02,.09),(-.54+lean*.6,1.56,.02,.035),(-.66+lean*.8,1.46,.02,.01)],5); return lambda p:smin(A(p),B(p),.05)
def limbs(hl,hr):
    o=[]
    for s,h in ((1,hl),(-1,hr)):
        sh=(s*.43,.92,.10); el=(s*(.55 if abs(h[0])<.5 else .60),(sh[1]+h[1])/2+(.02 if abs(h[0])<.5 else 0),.17); o.append((limb(sh,el,.105,.088),limb(el,h,.088,.078),ball(h,.108))); 
    legs=[(limb((s*.13,.34,0),(s*.15,.12,.02),.11,.10),egg((s*.16,.075,.05),(.15,.088,.19))) for s in (1,-1)]
    def f(p):
        d=None
        for a,b,c in o: q=smin(smin(a(p),b(p),.05),c(p),.05); d=q if d is None else np.minimum(d,q)
        for a,b in legs: d=np.minimum(d,smin(a(p),b(p),.08))
        return d
    return f
POSE={'sad':(.0,(.56,.56,.20),(-.56,.56,.20),.0),'soft':(.0,(.36,.70,.46),(-.36,.70,.46),.0),'joy':(.0,(.86,1.18,.16),(-.86,1.18,.16),.0),'warm':(.0,(.34,.60,.46),(-.36,.62,.46),.0)}
LIGHT={ # key direction, key colour, fill, rim direction, rim colour (BGR)
 'night':((-.45,.65,.62),(1.02,.86,.80),.34,(.75,.45,-.5),(255,176,120),.95),
 'door':((0,.25,.97),(1.0,.92,.90),.30,(0,.9,-.45),(255,190,120),1.10),
 'gold':((0,.25,.97),(.80,.98,1.15),.36,(0,.9,-.45),(120,205,255),1.10),
 'dawn':((.55,.55,.62),(.84,1.0,1.18),.44,(.85,.35,-.38),(118,196,255),2.0)}
def noise(seed,sx,sy,ang=0): 
    n=cv2.GaussianBlur(np.random.default_rng(seed).standard_normal((HH,HW)).astype(np.float32),(0,0),sigmaX=sx,sigmaY=sy); return n/n.std()
def hush(mood='soft',light='night',yaw=-14.,eyes=None,look=(-.10,-.18)):
    lean,hl,hr,_=POSE[mood]; W_=wisps(lean); L_=limbs(hl,hr); f=lambda p:np.minimum(smin(body(p),W_(p),.05),smin(body(p),L_(p),.045)); y0=2.04
    v,u=np.mgrid[0:HH,0:HW].astype(np.float32); u=(u-HW/2)/S; v=y0-v/S; a=np.deg2rad(yaw); c,s=np.cos(a),np.sin(a); z=np.full_like(u,1.15); on=(u**2/1.15**2+(v-1)**2/1.2**2)<1.; hit=np.zeros_like(on)
    W=lambda U,V,Z:(U*c+Z*s,V,-U*s+Z*c); I=np.nonzero(on.ravel())[0]; U,V,Z=u.ravel()[I],v.ravel()[I],z.ravel()[I].copy(); live=np.arange(len(I)); near=np.full(len(I),9.,np.float32); ok=np.zeros(len(I),bool)
    for _ in range(46):
        d=f(W(U[live],V[live],Z[live])); near[live]=np.minimum(near[live],d); h=d<.0022; ok[live[h]]=True; Z[live]-=np.where(h,0,d*.92); live=live[(~h)&(Z[live]>-1.)]
        if not len(live): break
    sil=np.full(HH*HW,9.,np.float32); sil[I]=np.where(ok,0,near); sil=sil.reshape(HH,HW); K=np.nonzero(ok)[0]; P=W(U[K],V[K],Z[K]); e=.004; N=np.stack([f((P[0]+e,P[1],P[2]))-f((P[0]-e,P[1],P[2])),f((P[0],P[1]+e,P[2]))-f((P[0],P[1]-e,P[2])),f((P[0],P[1],P[2]+e))-f((P[0],P[1],P[2]-e))],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    nv=np.stack([N[:,0]*c-N[:,2]*s,N[:,1],N[:,0]*s+N[:,2]*c],1); full=lambda q,k=1:(lambda o:(o.__setitem__(I[K],q),o.reshape((HH,HW)+((k,) if k>1 else ())))[1])(np.zeros((HH*HW,k) if k>1 else HH*HW,np.float32))
    n=full(nv.astype(np.float32),3); px,py,pz=full(P[0]),full(P[1]),full(P[2]); m=np.clip(1-sil/.0045,0,1); bd=full(body(P)); wi=np.clip((full(bd.reshape(-1)[I[K]])-.004)/.03,0,1)*(py>1.35)
    # the holes between hit points: soften, so the fur has something to stand on
    n=cv2.GaussianBlur(n,(0,0),2.2); n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-6
    kd,kc,fill,rd,rc,rk=LIGHT[light]; kd=np.float32(kd)/np.linalg.norm(kd); rd=np.float32(rd)/np.linalg.norm(rd); lam=np.clip(n@kd*.62+.38,0,1)**1.35; fr=np.clip(1-n[...,2],0,1); rim=fr**2.1*np.clip(n@rd*.9+.42,0,1.25)
    fur=noise(3,.75,3.6)*.55+noise(4,1.6,6.)*.45; base=np.array([88,43,40],np.float32)*(1-wi[...,None])+np.array([138,74,72],np.float32)*wi[...,None]; ty=np.clip((py-.15)/1.3,0,1)[...,None]; base=base*(.62+.45*ty)
    X=base*(fill+1.25*lam[...,None]*np.float32(kc))*(1+.13*fur[...,None]); hv=kd+np.float32([0,0,1]); hv/=np.linalg.norm(hv); sp=np.clip(n@hv,0,1); X+=(sp**9*24+sp**46*34)[...,None]*np.float32(kc)*np.array([1.1,.95,.9])*(1+.25*fur[...,None])
    ao=np.clip(.55+.45*(py/.42),0,1); X*=ao[...,None]; X+=np.float32(rc)*(rim*rk*.80*(1+.30*fur))[...,None]
    gl=(cv2.GaussianBlur((np.random.default_rng(8).random((HH,HW))>.9991).astype(np.float32),(0,0),1.1)*8)[...,None]; X+=gl*np.array([255,215,190])*.42*(bd<.01)[...,None]*(py>.2)[...,None]
    # the spark in his chest
    front=np.clip(pz/.12,0,1)*(bd<.02); rr=hy(px,py-.66); X=255-(255-np.clip(X,0,255))*(1-np.clip(np.exp(-(rr/.21)**1.6)*.95*front,0,1)[...,None]*np.array([.10,.62,1.])); q=np.clip((.092-rr)*S/2.2+.5,0,1)*front; core=np.array([196,248,255])*(1-np.clip(rr/.09,0,1)[...,None]**1.6*np.array([.58,.16,0.])); X=X*(1-q[...,None])+core*q[...,None]
    # the smile: the game's own thin moon, wide, small or the other way round
    mw={'sad':None,'soft':(1.075,.235,.17,1.165,.33,.195),'joy':(1.08,.30,.24,1.20,.40,.27),'warm':(1.085,.27,.21,1.195,.37,.24)}[mood]
    if mw: cy,rx,ry,c2,r2,q2=mw; fld=np.maximum(hy(px/rx,(py-cy)/ry),2-hy(px/r2,(py-c2)/q2))
    else: fld=np.maximum(hy(px/.150,(py-.965)/.105),2-hy(px/.215,(py-.900)/.120))
    g=np.clip((1-fld)*26+.5,0,1)*front; blo=cv2.GaussianBlur(g.astype(np.float32),(0,0),17)*1.3+cv2.GaussianBlur(g.astype(np.float32),(0,0),6)*.5; pw=.62 if mood=='sad' else 1.; X=255-(255-np.clip(X,0,255))*(1-np.clip(blo[...,None]*np.array([.92,.66,.38])*pw*.75,0,1)); X=X*(1-g[...,None])+(np.array([255,226,168])*(.78+.22*pw))*g[...,None]
    # eyes: big and wet, as in the films
    A=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.1); prj=lambda x,y_,z_:(HW/2+S*(x*c-z_*s),(y0-y_)*S)
    for sx in (-1,1):
        ex,ey=prj(sx*.205,1.335,.47); r=S*.142; fx=1.-.14*(1 if sx*yaw<0 else 0)*0; dx,dy=(np.arange(HW)[None]-ex)/(r*.93*fx),(np.arange(HH)[:,None]-ey)/(r*1.12); R=hy(dx,dy)
        so=np.exp(-(np.clip(R-1,0,9)/.16)**2)*(R>=1)*.55; X*=1-so[...,None]; inn=np.clip((1-R)*r+.5,0,1)[...,None]; w=np.array([246,240,232])*(1.02-.34*np.clip(R,0,1)[...,None]**2.4-.16*np.clip(-dy,0,1)[...,None]); 
        if light=='dawn': w=w*np.array([.92,.99,1.03])
        lx,ly=look; ix,iy=dx-lx*1.25,(dy-ly*1.25)*1.12; ri=hy(ix,iy); k=np.clip((.60-ri)*r+.5,0,1)[...,None]; ir=np.array([150,74,44])*(.55+.75*np.clip(iy*.9+.35,0,1))[...,None]+np.array([120,80,30])*np.exp(-((ri-.44)/.09)**2)[...,None]*np.clip(iy+.4,0,1)[...,None]; w=w*(1-k)+ir*k
        k=np.clip((.37-ri)*r+.5,0,1)[...,None]; w=w*(1-k)+np.array([20,9,10])*k
        for hx,hy_,hr,ha in ((-.20,-.24,.17,1.),(.20,.20,.08,.75)): k=np.clip((hr-hy(ix-hx,iy-hy_))*r+.5,0,1)[...,None]*ha; w=w*(1-k)+255*k
        X=X*(1-inn)+w*inn
        # the lid: heavy and slanted outwards when he is sad, nearly gone when he is glad, and from below when he smiles with it
        ld={'sad':(-.42,.46),'soft':(-.62,.26),'joy':(-.98,.0),'warm':(-.60,.10)}[mood]; line=ld[0]+ld[1]*dx*sx+.16*dx*dx; lid=np.clip((line-dy)*r+.5,0,1)*np.clip((1.10-R)*r+.5,0,1); shd=np.clip(1-(dy-line)/.34,0,1)*(dy>line)*np.clip((1-R)*r,0,1)*.38; X*=1-shd[...,None]
        lc=np.array([104,52,48])*(.62+.75*np.clip((dy+1.2)*.62,0,1.))[...,None]*(1+.12*fur[...,None]); ed=np.exp(-((line-dy)/.085)**2)*(dy<=line+.02); lc=lc+np.float32(rc)*(ed*.30)[...,None]; X=X*(1-lid[...,None])+lc*lid[...,None]
        if mood in('warm','joy'): lo=(.80 if mood=='joy' else .74)-.20*dx*dx; k=np.clip((dy-lo)*r+.5,0,1)*np.clip((1.10-R)*r+.5,0,1); lc=np.array([104,52,48])*(.95+.2*np.clip(1-dy,0,1))[...,None]*(1+.12*fur[...,None]); X=X*(1-k[...,None])+lc*k[...,None]
        # a soft brow over it
        bx=(np.arange(HW)[None]-ex)/r*sx; by=(np.arange(HH)[:,None]-ey)/r; sl={'sad':.52,'soft':.34,'joy':-.02,'warm':.12}[mood]; top={'sad':-1.24,'soft':-1.34,'joy':-1.48,'warm':-1.40}[mood]; cur=top+sl*(bx+.1)+.22*(bx)**2; th=.115*np.sqrt(np.clip(1-((bx-.02)/.70)**2,0,1)); k=np.clip((th-np.abs(by-cur))*r*.6+.5,0,1)*(np.abs(bx-.02)<.70); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),1.6); X=X*(1-.86*k[...,None])+np.array([54,24,22])*.86*k[...,None]
    # short fur on the edge
    E=np.zeros((HH,HW),np.float32); cs,_=cv2.findContours((m>.5).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); r_=np.random.default_rng(5); C=max(cs,key=len)[:,0].astype(np.float32); gx,gy=cv2.Sobel(cv2.GaussianBlur(m.astype(np.float32),(0,0),5),cv2.CV_32F,1,0),cv2.Sobel(cv2.GaussianBlur(m.astype(np.float32),(0,0),5),cv2.CV_32F,0,1)
    for i in range(0,len(C)):
        x,y=C[i]; d=-np.array([gx[int(y),int(x)],gy[int(y),int(x)]]); d/=np.linalg.norm(d)+1e-6; d=d+np.array([0,.35])+r_.normal(0,.30,2); ln=r_.uniform(2.,7.); cv2.line(E,(int(x*8),int(y*8)),(int((x+d[0]*ln)*8),int((y+d[1]*ln)*8)),float(r_.uniform(.35,.8)),1,cv2.LINE_AA,3)
    al=np.maximum(A,E*.8); ins=(m>.9).astype(np.uint8); xx=np.clip(X,0,255).astype(np.float32); wt=cv2.GaussianBlur(ins.astype(np.float32),(0,0),4)[...,None]; ext=cv2.GaussianBlur(xx*ins[...,None],(0,0),4)/(wt+1e-4); X=np.where(ins[...,None]>0,xx,ext); return np.dstack([X,al*255]).clip(0,255)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    J=[('sad','door'),('soft','door'),('sad','night'),('soft','night'),('joy','dawn'),('warm','dawn')]
    if len(sys.argv)>1: J=[J[int(k)] for k in sys.argv[1].split(',')]
    with ProcessPoolExecutor(4) as ex: O=list(ex.map(hush,*zip(*J)))
    T=[]
    for (md,li),o in zip(J,O):
        cv2.imwrite(f'cut/hush_{md}_{li}.png',o.astype(np.uint8)); a=o[...,3:]/255; bg=np.array({'door':(90,44,20),'night':(70,26,34),'dawn':(150,110,205)}[li],np.float32); T.append(cv2.resize(bg*(1-a)+o[...,:3]*a,(600,636),interpolation=cv2.INTER_AREA))
    while len(T)%3: T.append(T[0]*0)
    cv2.imwrite('z1.png',np.vstack([np.hstack(T[k:k+3]) for k in range(0,len(T),3)]))
