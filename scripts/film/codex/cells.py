from ecl import *
import sys
FW=(.12,.93,.95)
def cell(sheet,r,c,flame=False,floor=True):
    im=cv2.imread(ART+sheet+'.jpg'); s=im.shape[0]/4; y0,x0=int(r*s)+5,int(c*s)+5; f=im[y0:y0+int(s)-10,x0:x0+int(s)-10].copy(); k=2.6
    h,w=f.shape[:2]; F=f.astype(np.float32); edge=np.concatenate([F[:6].reshape(-1,3),F[:,:4].reshape(-1,3),F[:,-4:].reshape(-1,3)]).mean(0)
    d=np.abs(F-cv2.GaussianBlur(F,(0,0),14)).max(2); lum=F.max(2); hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV)
    g=np.full((h,w),cv2.GC_PR_BGD,np.uint8); hot=(np.abs(F-edge).max(2)>70); g[hot]=cv2.GC_PR_FGD; g[:4]=0;g[-14:]=0;g[:,:4]=0;g[:,-4:]=0
    g[cv2.erode(hot.astype(np.uint8),np.ones((9,9)))>0]=cv2.GC_FGD
    gr=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32); sd=np.sqrt(np.maximum(cv2.blur(gr*gr,(7,7))-cv2.blur(gr,(7,7))**2,0)); yy=np.arange(h)[:,None]; flat=(sd<4.0)&(yy>h*.70)&(lum<165)&((np.abs(np.arange(w)-w/2)>w*FW[0])|(yy>h*FW[1])); g[flat]=0; g[(yy>h*FW[2])&np.ones((1,w),bool)]=0
    cv2.grabCut(f,g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); m=((g==1)|(g==3)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+np.argmax(st[1:,4])).astype(np.uint8); lo=m.copy(); lo[:int(h*.72)]=0; lo2=cv2.morphologyEx(lo,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))); m=np.where(yy>h*.74,lo2,m).astype(np.uint8)
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); m[:]=0; cv2.drawContours(m,cs,-1,1,-1)
    a=cv2.GaussianBlur(m.astype(np.float32),(0,0),.9); a=np.clip((a-.35)/.5,0,1)
    if flame: a=np.maximum(a,np.clip((lum-70)/110,0,1)*(cv2.dilate(m,np.ones((25,25)))))
    x,y,ww,hh=cv2.boundingRect((a>.05).astype(np.uint8)); F=F[y:y+hh,x:x+ww]; a=a[y:y+hh,x:x+ww]
    F=cv2.resize(F,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4); a=cv2.resize(a,(F.shape[1],F.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1); b=cv2.GaussianBlur(F,(0,0),2.2); F=np.clip(F+(F-b)*.55,0,255); return np.dstack([F,a*255])
if __name__=='__main__':
    L=[('dot','Sprouts',0,0,0),('mochi','Sprouts',1,0,0),('gulp','Voids',0,0,0),('bite','Voids',1,0,0),('nap','Dreamers',0,1,0),('boo','Dreamers',3,0,0),('clunk','Embers',0,0,0),('ruby','Embers',3,0,0),('zip','Bolts',0,0,1),('bolt2','Bolts',1,0,0),('ray','Royals',0,0,0),('nova','Royals',1,0,0),('hoop','Royals',2,1,0)]
    S=[]
    for n,s,r,c,fl in L:
        o=cell(s,r,c,fl); cv2.imwrite(f'cut/{n}.png',o.clip(0,255).astype(np.uint8)); t=np.full((300,300,3),(140,120,90),np.float32); k=290/max(o.shape[:2]); q=cv2.resize(o.astype(np.float32),None,fx=k,fy=k,interpolation=cv2.INTER_AREA); a=q[...,3:]/255; h,w=q.shape[:2]; t[5:5+h,5:5+w]=t[5:5+h,5:5+w]*(1-a)+q[...,:3]*a; S.append(t)
    while len(S)%7: S.append(np.zeros((300,300,3),np.float32))
    cv2.imwrite('z1.png',np.vstack([np.hstack(S[i:i+7]) for i in range(0,len(S),7)]).clip(0,255).astype(np.uint8))
