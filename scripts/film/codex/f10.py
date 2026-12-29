from movie import *
from tag import tag
import sys
def big1(c): m=(c[...,3]>60).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m); k=l==1+np.argmax(st[1:,4]); k=cv2.dilate(k.astype(np.uint8),np.ones((5,5))); c[...,3]*=k; return c
hd=cutout('hoop2'); 
def shadow(items):     # soft contact shadows
    m=np.zeros((H,W),np.uint8)
    for x,y,rx,ry in items: cv2.ellipse(m,(int(x),int(y)),(int(rx),int(ry)),-2,0,360,255,-1)
    return cv2.GaussianBlur(m,(0,0),9)[...,None]/255.*.72
# 1. the door: Hush behind the keyhole, and the gold closes over him
KH,HOLE=keyhole(); SAD=cutout('hush_sad_door')
def s1(i,n):
    p=i/n; g=ease((p-.52)/.42); s=.992+.093*p
    inn=np.array([26,10,6],np.float32)+rad(640,330,190)*np.array([150,70,26])*(1-.6*g); st=sprite(SAD,500,460,640,190+3*np.sin(i/11.),.41); inn=lay(add(inn,rad(640,240,170)*np.array([190,108,44])*(.48+.1*np.sin(i/9.))*(1-g)),st)
    light=np.clip((rad(638,-20,330,2)*1.1+rad(638,600,240,2)*.7+.35)*g,0,1.)*np.array([70,185,255]); inn=add(inn,light*1.05)
    h=HOLE[...,None]; X=KH*(1-.10*g)*(1-h)+inn*h; X=add(X,cv2.GaussianBlur(HOLE,(0,0),26)[...,None]*(1-h)*np.array([30,120,220])*.55*g)
    X=cam(X,s,640,300); return Du1(X,i)
Du1=Dust(3,34,(90,190,255))
# 2. the lamp burns again, one world after the other wakes up
LIT,DRK=np.load('pl/sealit.npy'),np.load('pl/seadark.npy'); WR=[cutout(f'world{k}') for k in range(6)]
SKY=[(0,398,84,.80),(2,598,98,.74),(1,506,196,.92),(4,352,214,.72),(3,694,214,1.1),(5,836,72,1.0)]; COL=[(235,90,215),(90,225,120),(150,200,255),(40,170,255),(255,190,80),(240,120,170)]; WAKE={5:44,3:52,2:60,1:68,0:76,4:84}
WL=[(k,x,y,sprite(WR[k],WR[k].shape[1]/2-(14 if k==2 else 0)*0,WR[k].shape[0]/2,x,y,s)) for k,x,y,s in SKY]
def worlds(X,f):      # f(k): 0 asleep .. 1 awake
    for k,x,y,l in WL:
        a=f(k); r=[62,44,70,30,48,34][k]; X=add(X,rad(x,y,r*1.5)*np.array(COL[k])*.55*a); d=l.copy(); d[...,:3]=l[...,:3]*(.13+.95*a)+l[...,3:]*np.array([26,12,12])*(1-a); X=lay(X,d)
    return X
def s2(i,n):
    p=i/n; on=ease((i-24)/7.); fl=np.exp(-((i-29)/6.)**2); s=1.085-.088*p
    X=DRK*(1-on)+LIT*on; X=X*(.62+.38*on); X=worlds(X,lambda k:ease((i-WAKE[k])/9.))
    X=add(X,rad(1092,62,46)*np.array([90,190,255])*.8*on+rad(1092,62,210,1.2)*np.array([40,120,220])*(.42*on+.9*fl))
    th=np.arctan2(YY-62,XX-1092); r=np.hypot(YY-62,XX-1092); a0=np.pi+.10*np.sin(i/26.)-.02; b=np.exp(-((np.angle(np.exp(1j*(th-a0))))/.085)**2)*np.exp(-r/620.)*(r>14); X=add(X,b[...,None]*np.array([70,165,235])*.62*on)
    return Du2(cam(X,s,700,250),i)
Du2=Dust(5,40,(120,200,255))
# 3. everybody cheers, and Gulp looks at the lamp
BAL=np.load('pl/balit.npy'); T=(.93,.97,1.06)
GS=cutout('gsmall')
CAST=[('clunk',620,404,.50,0,0,(.9,.95,1.05)),('ray2',998,388,.44,1,.7,T),('hoop2',1184,452,.40,0,0,T),('nap',446,500,.40,0,0,T),('mochi2',566,508,.47,1,1.9,T),('bite2',884,512,.48,1,3.1,T),('nova2',1060,512,.44,1,4.4,T),('dotleaf',716,516,.50,1,5.2,(1,1,1))]
def figures(cast,i,hop=9):
    o=np.zeros((H,W,4),np.float32)
    for nm,x,y,s,j,ph,t in cast:
        c=CC.setdefault(nm,big1(cutout(nm))); h,w=c.shape[:2]; dy=-abs(np.sin(i/7.5+ph))*hop*j; l=sprite(c,w/2,h,x,y+dy,s,rot=2.2*np.sin(i/7.5+ph)*j,tint=t); o=o*(1-l[...,3:])+l
    return o
CC={}
ZIP=cutout('zip')
def s3(i,n):
    p=i/n; s=.994+.088*p; sh=shadow([(446,498,66,13),(566,506,84,14),(716,514,86,15),(884,508,92,15),(1060,508,80,14),(620,470,110,16),(998,470,80,14),(1184,456,80,14),(192,500,84,15)])
    X=BAL*(1-sh); X=add(X,rad(250,40,260,1.3)*np.array([20,90,170])*.35); X=cam(X,s*.996,520,330)
    z=sprite(ZIP,200,265,820+10*np.sin(i/20.),132+7*np.sin(i/9.),.50,rot=8*np.sin(i/14.)); g=sprite(GS,517,690,196,506,.385,tint=(.95,.98,1.1))
    F=stack([figures(CAST,i),z,g]); F=np.dstack([cam(F[...,:3],s*1.006,520,330),cv2.warpAffine(F[...,3],np.float32([[s*1.006,0,520-s*1.006*520],[0,s*1.006,330-s*1.006*330]]),(W,H))]); X=lay(X,F)
    return conf(Du3(X,i),i)
Du3=Dust(8,50,(90,200,255),up=-.4)
_r=r_(12); CF=[(_r.uniform(330,1280),_r.uniform(-420,250),_r.uniform(1.6,3.4),_r.uniform(0,6.3),_r.uniform(.1,.28),[(80,200,255),(235,110,220),(120,230,130),(255,200,90),(90,110,250)][_r.integers(5)],_r.uniform(3.5,7)) for _ in range(70)]
def conf(X,i):       # confetti of light
    o=np.zeros((H,W,3),np.float32); m=np.zeros((H,W),np.uint8)
    for x,y,v,ph,w,c,r in CF:
        yy=y+v*i; xx=x+14*np.sin(ph+i*.05); 
        if yy<-10 or yy>470: continue
        a=ph+i*w; q=np.array([[np.cos(a)*r,np.sin(a)*r*.45],[-np.sin(a)*r*.35,np.cos(a)*r*.3]]); pt=np.array([q[0]+q[1],q[0]-q[1],-q[0]-q[1],-q[0]+q[1]])+[xx,yy]; cv2.fillPoly(o,[(pt*8).astype(np.int32)],c,cv2.LINE_AA,3); cv2.fillPoly(m,[(pt*8).astype(np.int32)],235,cv2.LINE_AA,3)
    a=cv2.GaussianBlur(m,(0,0),.7)[...,None]/255.; return X*(1-a)+o*a
# 4. Gulp at the glass, seen from inside: he smiles, nobody smiles back
WIN=np.load('pl/window.npy'); GM=fill(GL,1.)[...,None]
def gold(X): f=X.max(2,keepdims=True); return np.clip(f*np.array([.55,1.35,2.3])*1.25+np.array([4,13,26]),0,255)
EDG=np.zeros((H,W),np.uint8); [cv2.polylines(EDG,[np.array(q,np.int32)],True,255,3,cv2.LINE_AA) for q in GL]; EDG=cv2.GaussianBlur(EDG,(0,0),1.4)[...,None]/255.
FRM=gold(WIN)+EDG*np.array([40,120,215]); 
HAP=sprite(cutout('ghappy'),0,0,-42,-6,.98,tint=(1.0,1.02,1.12)); sad0=cutout('gsad')
SADG=sprite(sad0,620,260,800,196,.95,flip=True,tint=(.98,1.,1.1))
def s4(i,n):
    p=i/n; s=.994+.09*p; t=ease((i-84)/12.); G=HAP*(1-t)+SADG*t
    F=np.dstack([cam(G[...,:3],1+.012*np.sin(i/30.),800,560),cam(np.repeat(G[...,3:],3,2),1+.012*np.sin(i/30.),800,560)[...,:1]])
    X=lay(WIN,F); glare=np.clip(np.sin((XX+YY*.75)/118.)-.82,0,1)[...,None]*4*np.array([12,36,60]); X=add(X*.97,glare)
    X=X*GM+FRM*(1-GM); X=add(X,rad(330,640,520,1.6)*np.array([14,62,120])*(.6+.04*np.sin(i/5.)))
    return Du4(cam(X,s,760,250),i)
Du4=Dust(9,40,(110,200,255),up=-.18)
cp=lambda w,t:caption(w,t,C10)
SH=[(126,s1,[(cp('HUSH','Are we done playing?'),21,111)]),(132,s2,[(cp('','The lamp burns again. Six worlds wake up.'),21,117)]),(120,s3,[(cp('DOT','We did it! The light is back!'),21,105)]),(162,s4,[(cp('GULP','Hello? It’s me.'),26,78)])]
TG=tag('10','THE LAST LIGHT',C10,121)
if __name__=='__main__':
    if sys.argv[1]=='look':
        k=[int(x) for x in sys.argv[2].split(',')]; fr=[int(x) for x in sys.argv[3].split(',')]; o=film(None,SH,TG,only={q:fr for q in k}); h=int(np.ceil(len(o)/2)); o+=[o[0]*0]*(2*h-len(o)); cv2.imwrite('z1.png',np.vstack([np.hstack(o[2*j:2*j+2]) for j in range(h)]))
    elif sys.argv[1]=='shot': film(f'seg/v10_{sys.argv[2]}.mp4',SH,TG,crf=12,sel=int(sys.argv[2]))
    else: make('v10','f10.py',SH,[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None)
