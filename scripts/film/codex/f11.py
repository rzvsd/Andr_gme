from f10 import *
C11=(255,232,170)
c11=lambda w,t:caption(w,t,C11)
NGT,MOR,SKM=np.load('pl/night.npy'),np.load('pl/morning.npy'),np.load('pl/skymask.npy')[...,None]
SOFT=cutout('hush_soft')
camL=lambda L,s,cx,cy:np.dstack([cam(L[...,:3],s,cx,cy),cv2.warpAffine(L[...,3],np.float32([[s,0,cx-s*cx],[0,s,cy-s*cy]]),(W,H))])
glow=lambda L,col,k:np.dstack([np.minimum(L[...,:3]+L[...,3:]*np.array(col)*k,255*L[...,3:]),L[...,3:]]).astype(np.float32)
# 1. the key turned the other way: the light lets go of him
def t1(i,n):
    p=i/n; g=1-ease((p-.10)/.40); q=ease((p-.25)/.6); s=.995+.30*ease(p)*1.; t=ease((p-.38)/.14)
    inn=np.array([26,10,6],np.float32)+rad(640,330,200)*np.array([150,70,26]); a=sprite(SAD,480,440,640,322+3*np.sin(i/11.),.285+.045*q); b=sprite(SOFT,480,440,640,322+3*np.sin(i/11.),.285+.045*q)
    inn=lay(add(inn,rad(640,322,120)*np.array([190,110,45])*(.55+.1*np.sin(i/9.)))*(1-.0*g),a*(1-t)+b*t); light=np.clip((rad(638,-20,330,2)*1.1+rad(638,600,240,2)*.7+.35)*g,0,1.)*np.array([70,185,255]); inn=add(inn,light)
    h=HOLE[...,None]; X=KH*(.90+.10*g)*(1-h)+inn*h; X=add(X,cv2.GaussianBlur(HOLE,(0,0),26)[...,None]*(1-h)*(np.array([30,120,220])*.55*g+np.array([150,80,40])*.40*(1-g))); return Du1(cam(X,s,640,310),i)
# 2. the lamp goes out, and one world after the other
def nolamp(X):      # nobody in the lamp any more: no blue light, no rays
    m=fill([[(840,10),(1066,34),(1066,92),(840,128)]]); a=cv2.GaussianBlur(m,(0,0),7)[...,None]/255.; X=X*(1-a)+(diffuse(X,cv2.dilate(m,np.ones((9,9))))+stars(17,14,(850,10,1050,125),.7))*a; k=np.clip(rad(1092,62,40,4)*1.05,0,1); lum=X.mean(2,keepdims=True); return X*(1-k)+np.minimum(lum*np.array([.62,.50,.50]),62+lum*.1)*k
DRK=nolamp(DRK)
SLP={5:52,3:58,2:64,1:70,0:76,4:46}
def t2(i,n):
    p=i/n; on=1-ease((i-30)/9.); fk=1-.35*np.exp(-((i-22)/3.)**2); on*=fk; s=.996+.088*p
    X=DRK*(1-on)+LIT*on; X=X*(.55+.45*on); X=worlds(X,lambda k:1-ease((i-SLP[k])/9.)); X=add(X,rad(1092,62,46)*np.array([90,190,255])*.8*on+rad(1092,62,210,1.2)*np.array([40,120,220])*.42*on)
    th=np.arctan2(YY-62,XX-1092); r=np.hypot(YY-62,XX-1092); b=np.exp(-((np.angle(np.exp(1j*(th-np.pi))))/.085)**2)*np.exp(-r/620.)*(r>14); X=add(X,b[...,None]*np.array([70,165,235])*.62*on); return Du2(cam(X,s,760,200),i)
# 3. Gulp sits down next to him
NT=(1.02,.90,.84)
def hush(i,x,y,s,c=SOFT,tint=(1,1,1)): return sprite(c,480,870,x,y,s*(1+.006*np.sin(i/13.)),rot=1.2*np.sin(i/24.),tint=tint)
def t3(i,n):
    p=i/n; s=1.085-.088*p; q=ease((i-8)/40.); gx=250+(428-250)*q; gy=506-abs(np.sin(q*np.pi*3))*10*(1-q); X=NGT*(1-shadow([(gx+4,500,118,17),(690,506,88,14)])); X=add(X,rad(690,400,230,1.4)*np.array([120,62,26])*.55)
    F=stack([sprite(GS,517,690,gx,gy,.60,rot=2.5*np.sin(q*np.pi*3)*(1-q),tint=NT),hush(i,690,512,.30,SAD)]); return Du3b(cam(lay(X,F),s,600,330),i)
Du3b=Dust(14,36,(220,150,110),up=-.2,a=.4)
# 4. a spark in Gulp, then in Nap, then in Ruby
SPK=[(352,392,30,'g'),(884,404,58,'n'),(1046,452,84,'r')]
def spark(X,x,y,a,i):
    if a<=0: return X
    f=a*(1+.10*np.sin(i/3.7+x)); X=add(X,rad(x,y,150,1.3)*np.array([50,130,235])*.62*f+rad(x,y,44,1.5)*np.array([110,200,255])*.9*f+rad(x,y,13)*np.array([225,250,255])*1.2*f); r=np.hypot(XX-x,YY-y); st=np.exp(-np.abs(XX-x)/2.2-np.abs(YY-y)/38.)+np.exp(-np.abs(YY-y)/2.2-np.abs(XX-x)/38.); return add(X,st[...,None]*np.array([190,235,255])*f)
def t4(i,n):
    p=i/n; s=.995+.075*p; A=[ease((i-k)/12.) for _,_,k,_ in SPK]; w=sum(A)/3; X=NGT*(1-shadow([(330,500,104,16),(600,508,84,14),(870,508,78,14),(1085,508,84,14),(752,516,56,11)])); X=add(X,sum(rad(x,500,190,1.3)*np.array([20,80,160])*.34*a for (x,_,_,_),a in zip(SPK,A)))
    mix=lambda a:tuple(np.array(NT)*(1-a)+np.array((.96,1.03,1.12))*a); t=ease((i-SPK[0][2]-8)/14.); b=lambda k,ph:-abs(np.sin(i/8.+ph))*7*A[k]
    hs=hush(i,600,514,.285,SAD)*(1-t)+hush(i,600,514,.285,SOFT)*t; F=stack([hs,sprite(GS,517,690,330,506,.53,tint=mix(A[0])),sprite(CCn('nap'),*anc('nap'),870,512+b(1,1),.43,tint=mix(A[1])),sprite(CCn('rubyf'),*anc('rubyf'),1085,512+b(2,2),.46,tint=mix(A[2])),sprite(CCn('dotleaf'),*anc('dotleaf'),752,522-abs(np.sin(i/8.))*8*ease((i-86)/10.),.34,tint=mix(w))]); X=lay(X,F)
    for (x,y,_,_),a in zip(SPK,A): X=spark(X,x,y,a,i)
    return Du3b(cam(X,s,660,330),i)
def CCn(n): return CC.setdefault(n,big1(cutout(n)))
def anc(n): c=CCn(n); return c.shape[1]/2,c.shape[0]
# 5. six suns come up over six worlds; the lighthouse stays dark
SKG=None
def t5(i,n):
    p=i/n; s=1.085-.088*p; m=ease((i-8)/70.); t=np.clip(YY/520.,0,1)[...,None]; base=DRK*.72; lum=base.mean(2,keepdims=True); warm=np.array([70,40,96])*(1-t)+np.array([96,120,235])*t
    X=add(base,warm*(.34*m)); X=X*(1+.18*m)+lum*np.array([.0,.12,.30])*m
    for k,x,y,l in WL:
        r=[62,44,70,30,48,34][k]*[.84,.98,.92,1.1,.80,1.][k]*.80; a=ease((i-WAKE[k]*.55+8)/30.); sx,sy=x+r*.55,y+r*.5-a*r*1.55; X=add(X,rad(sx,sy,r*2.6,1.2)*np.array([46,120,235])*.62*a+rad(sx,sy,r*.9,3.)*np.array([120,215,255])*a); q=np.hypot(XX-sx,YY-sy); X=X*(1-np.clip(r*.52-q+.5,0,1)[...,None]*a)+np.array([175,238,255])*np.clip(r*.52-q+.5,0,1)[...,None]*a
        d=l.copy(); rim=np.clip(((XX-x)*.6-(YY-y)*.8)/r*.5+.55,0,1.3)[...,None]; d[...,:3]=np.minimum(l[...,:3]*(.16+a*(.45+.75*rim)),255*l[...,3:])+l[...,3:]*np.array([26,12,12])*(1-a); X=lay(X,d)
    return Du2(cam(X,s,640,250),i)
# 6. everybody outside, in the first morning
SUN=[(452,150,17),(570,92,13),(700,62,20),(850,88,14),(985,130,18),(1105,176,12)]
def suns(X,i,a):
    M=SKM
    for x,y,r in SUN:
        y=y+34*(1-a); g=rad(x,y,r*4.6,1.2)*np.array([70,150,250])*.85+rad(x,y,r*1.7,2)*np.array([110,205,255])*.8; q=np.clip(r-np.hypot(XX-x,YY-y)+.5,0,1)[...,None]; X=X*(1-M)+(add(X,g)*(1-q)+np.array([188,242,255])*q)*M
    return X
MT=(.90,1.0,1.10)
JOY=cutout('gulpjoy')
CAST6=[('clunk',480,408,.44,0,0,MT),('ray2',905,392,.42,1,.7,MT),('hoop2',1138,416,.38,0,0,MT),('rubyf',1190,516,.33,1,2.5,MT),('nap',392,506,.37,0,0,MT),('mochi2',512,512,.42,1,1.9,MT),('bite2',930,514,.44,1,3.1,MT),('nova2',1062,514,.40,1,4.4,MT),('dotleaf',800,518,.46,1,5.2,MT)]
def t6(i,n):
    p=i/n; s=.994+.085*p; X=suns(MOR,i,ease(i/70.)); X=X*(1-.8*shadow([(392,504,60,12),(512,512,76,13),(800,516,78,14),(930,512,84,14),(1062,512,74,13),(1190,512,74,12),(656,514,88,15),(1150,440,70,12),(206,502,94,15)])); X=cam(X,s*.997,640,330)
    z=sprite(ZIP,200,265,300+8*np.sin(i/20.),130+7*np.sin(i/9.),.40,rot=8*np.sin(i/14.),flip=True,tint=MT); F=stack([sprite(JOY,190,612,206,512-abs(np.sin(i/7.5+1))*7,.42,tint=(.92,.95,1.05)),figures(CAST6,i,7),z,hush(i,656,520,.325,SOFT,(.97,1.0,1.06))]); return Du6(lay(X,camL(F,s*1.005,640,330)),i)
Du6=Dust(18,54,(130,215,255),up=-.35)
BGH=cv2.GaussianBlur(cv2.resize(MOR[40:430,470:1314],(W,H),interpolation=cv2.INTER_CUBIC),(0,0),7)
def t7(i,n):       # Hush, close
    p=i/n; s=1.0+.085*p; X=add(BGH,rad(980,150,420,1.3)*np.array([60,140,235])*.75); X=add(X,rad(980,150,60,3)*np.array([170,235,255])); L=sprite(SOFT,480,440,560,318+4*np.sin(i/13.),.66*(1+.008*np.sin(i/13.)),rot=2*np.sin(i/26.)-3); w=np.clip(((XX-560)*.85-(YY-300)*.55)/260.+.25,0,1)[...,None]*ease((i-6)/40.)
    L[...,:3]=np.clip(L[...,:3]*(1-w*np.array([.42,.10,-.10]))+L[...,3:]*w*np.array([10,46,104]),0,255*L[...,3:]+1e-3); X=lay(add(X,rad(560,310,330,1.6)*np.array([120,70,40])*.25),L); return Du7(cam(X,s,580,300),i)
Du7=Dust(21,60,(140,220,255),up=-.4,size=(1.4,3.6))
# 7. the empty lamp room in the morning. Knock, knock, knock
from plates import PLN
def mornwin():
    X=WIN.copy(); mk=np.zeros((H,W),np.uint8); [cv2.circle(mk,(x,y),int(r*1.25),255,-1) for x,y,r in PLN]; cv2.ellipse(mk,(843,122),(118,40),-23,0,360,255,-1); X=X*(1-cv2.GaussianBlur(mk,(0,0),4)[...,None]/255.)+diffuse(X,mk)*(cv2.GaussianBlur(mk,(0,0),4)[...,None]/255.); t=np.clip(YY/470.,0,1); key=[0,.35,.6,.8,1.]; col=[(112,46,62),(136,70,150),(120,108,226),(84,170,252),(120,212,255)]; g=np.dstack([np.interp(t,key,[c[k] for c in col]) for k in range(3)]).astype(np.float32); l=X.max(2,keepdims=True)/255.; sk=g*(.72+.62*np.clip(l,0,.8)); 
    lum=X.mean(2,keepdims=True); cl=np.clip((X[...,0:1]-70)/130.,0,1)*np.clip((YY[...,None]-400)/30.,0,1); sk=sk*(1-cl*.45)+np.array([170,200,255])*cl*.45; X=np.clip(sk,0,255)
    for k,(x,y,r) in enumerate(PLN): X=add(X,rad(x,y,r*1.5)*np.array(COL[k])*.30); L=sprite(WR[k],WR[k].shape[1]/2,WR[k].shape[0]/2 if k!=2 else 0,x,y if k!=2 else max(0,y-int(r*2.0)),1.); rim=np.clip(((YY-y)*.8)/r*.5+.6,0,1.2)[...,None]; L[...,:3]=np.minimum(L[...,:3]*(.72+.35*rim)+L[...,3:]*rim*np.array([14,34,60]),255*L[...,3:]); X=lay(X,L)
    return X
MW=mornwin()
def frm7():
    f=WIN.max(2,keepdims=True); return np.clip(f*np.array([.95,.75,.80])*.95+np.array([26,16,20]),0,255)+EDG*np.array([70,130,205])*.75
F7=frm7()
def eye(o,x,y,r,op,look):
    if op<=.02: return
    m=np.zeros((H,W),np.uint8); cv2.ellipse(m,(int(x*8),int(y*8)),(int(r*8),int(r*1.12*8*op)),0,0,360,255,-1,cv2.LINE_AA,3); a=(m/255.)[...,None]; sh=np.clip(1.02-((XX-x+r*.25)**2+(YY-y+r*.3)**2)/(r*r*4.2),.55,1)[...,None]; w=np.array([236,246,252])*sh
    px,py=x+look[0]*r,y+look[1]*r; q=np.clip(r*.62-np.hypot(XX-px,YY-py)+.5,0,1)[...,None]; ir=np.array([120,215,110])*(1-np.clip((YY-py)/r*-.6+.1,0,.7))[...,None]; w=w*(1-q)+ir*q; q=np.clip(r*.42-np.hypot(XX-px,YY-py)+.5,0,1)[...,None]; w=w*(1-q)+np.array([22,12,16])*q
    for dx,dy,k in ((-.17,-.2,.15),(.16,.16,.07)): q=np.clip(r*k-np.hypot(XX-px-dx*r,YY-py-dy*r)+.5,0,1)[...,None]; w=w*(1-q)+255*q
    o[:]=o*(1-a)+w*a
def small(i):       # somebody small climbs up behind the bar and looks in
    up=ease((i-86)/13.); up=up+.07*np.sin(min(1,max(0,(i-99)/14))*np.pi); cx=800; cy=430-162*up+2.*np.sin(i/12.); q=np.zeros((H,W),np.uint8); rr=np.random.default_rng(4); ang=np.linspace(0,2*np.pi,220); wob=1+.022*rr.standard_normal(220)
    pts=np.stack([cx+92*wob*np.cos(ang),cy+86*wob*np.sin(ang)],1); F_=lambda p:cv2.fillPoly(q,[(np.array(p)*8).astype(np.int32)],255,cv2.LINE_AA,3); F_(pts)
    for sx in (-1,1): F_(smooth_poly([(cx+sx*34,cy-70),(cx+sx*44,cy-118),(cx+sx*72,cy-150+4*np.sin(i/8.+sx)),(cx+sx*88,cy-130),(cx+sx*76,cy-102),(cx+sx*66,cy-60)],6))
    a=cv2.GaussianBlur(q,(0,0),1.)[...,None]/255.; inner=cv2.GaussianBlur(q,(0,0),11)[...,None]/255.; n=cv2.GaussianBlur(rr.standard_normal((H,W)).astype(np.float32),(0,0),1.)[...,None]; body=np.array([98,40,34])*(.40+.36*np.clip((cy+40-YY)/160.,0,1))[...,None]+np.clip(1.05-inner,0,1)*np.array([96,190,255])*1.2; o=np.clip(body*(1+.30*n),0,255)
    op=ease((i-104)/6.); bl=1-np.exp(-((i-126)/2.2)**2)-np.exp(-((i-133)/2.2)**2)-np.exp(-((i-172)/2.2)**2); op=max(0,op*bl); lk=(-.24*ease((i-112)/7.)+.42*ease((i-142)/9.)-.18*ease((i-162)/8.),.05)
    for sx in (-1,1):
        eye(o,cx+sx*35,cy-14,30,op,lk)
        if op<.12: cv2.ellipse(o,(int((cx+sx*35)*8),int((cy-14)*8)),(21*8,7*8),0,0,180,(150,150,190),3,cv2.LINE_AA,3)
    o=np.dstack([o*a,a]).astype(np.float32); return o*PANE
PANE=fill([GL[5]],.8)[...,None]/1.; PANE=PANE/max(1.,PANE.max())
def paws(X,i):       # two little paws on the bar
    up=ease((i-80)/6.)
    if up<=0: return X
    q=np.zeros((H,W),np.uint8)
    for sx in (-1,1):
        for d in (-13,0,13): cv2.ellipse(q,(int((800+sx*62+d)*8),int((346-7*up)*8)),(int(8.5*8),int(12*8*up)),0,0,360,255,-1,cv2.LINE_AA,3)
    a=cv2.GaussianBlur(q,(0,0),.8)[...,None]/255.; g=cv2.GaussianBlur(q,(0,0),4)[...,None]/255.; return X*(1-a)+(np.array([92,62,52])+np.clip(1.05-g,0,1)*np.array([70,140,190]))*a
KN=(30,44,58)
def t8(i,n):
    p=i/n; s=.996+.075*p; k=sum(np.exp(-(i-q)/3.) for q in KN if i>=q); X=lay(MW,small(i)) if i>84 else MW; X=add(X,rad(700,250,420,1.4)*np.array([50,90,150])*.25); gl=np.clip(np.sin((XX+YY*.75)/118.)-.82,0,1)[...,None]*4*np.array([40,52,60]); X=add(X,gl)
    X=X*GM+F7*(1-GM); X=paws(X,i); X=add(X,rad(640,250,560,1.6)*np.array([26,44,72])*.45); X=cam(X,s,760,320,dy=2.2*k*np.sin(i*2.1),dx=1.2*k*np.cos(i*1.7)); return Du8(X,i)
Du8=Dust(24,60,(150,215,255),up=-.15,a=.5)
# 8. the last card
from PIL import Image,ImageDraw,ImageFont
def words(rows):    # (text, size, baseline, tracking, colour)
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for t,sz,y,sp,c in rows:
        f=font(sz,700); w=sum(d.textlength(q,font=f)+sp for q in t)-sp; x=640-w/2
        for q in t: d.text((x,y),q,font=f,fill=c+(255,),anchor='ls'); x+=d.textlength(q,font=f)+sp
    r=np.array(im).astype(np.float32); return r[...,2::-1],r[...,3:]/255.
C2,A2=words([('CHAPTER II',20,382,8,C11),('THE OTHERS',50,440,9,(255,255,255))])
SKY9=stars(41,210,(0,0,W,H),.9)+rad(640,300,460,1.5)*np.array([60,22,30])
def t9(i,n):         # the same small eyes, in the dark, and the last words
    X=SKY9.copy(); op=ease((i-10)/5.)*(1-np.exp(-((i-30)/2.)**2)-np.exp(-((i-58)/2.)**2)); [eye(X,640+sx*44,250,36,max(0,op),(.0,.08)) for sx in (-1,1)]; a=A2*ease((i-24)/12.); return (X*(1-a)+C2*a)/D
SH11=[(114,t1,[(c11('DOT','The door is open. You can come out.'),21,99)]),(114,t2,[(c11('','The lamp goes out. Six worlds go dark.'),21,99)]),(120,t3,[(c11('','Gulp sat down next to him and said nothing.'),21,105)]),(150,t4,[(c11('DOT','We can make our own light!'),90,136)]),(120,t5,[(c11('','Everybody gave a little. Six suns came up.'),21,105)]),(120,t6,[(c11('DOT','Nobody has to be the lamp anymore.'),21,105)]),(108,t7,[(c11('HUSH','It’s warm.'),30,93)]),(192,t8,[(c11('SOMEBODY SMALL','Where did everybody go?'),110,168)]),(84,t9,[])]
TG11=tag('','THE LAST MEMORY',C11)
if __name__=='__main__':
    if sys.argv[1]=='look':
        o=[]; 
        for q in sys.argv[2:]:
            k,fr=q.split(':'); o+=film(None,SH11,TG11,only={int(k):[int(x) for x in fr.split(',')]})
        h=int(np.ceil(len(o)/2)); o+=[o[0]*0]*(2*h-len(o)); cv2.imwrite('z1.png',np.vstack([np.hstack(o[2*j:2*j+2]) for j in range(h)]))
    elif sys.argv[1]=='shot': film(f'seg/v11_{sys.argv[2]}.mp4',SH11,TG11,crf=12,sel=int(sys.argv[2]))
    else: make('v11','f11.py',SH11,[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else None)
