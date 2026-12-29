from fam import *
STAR=[(480,64),(520,85),(560,140),(600,205),(635,262),(690,285),(760,308),(820,340),(856,375),(850,420),(820,470),(775,520),(735,565),(720,620),(716,690),(706,760),(680,805),(640,826),(590,818),(540,795),(480,770),(440,757),(400,768),(340,785),(280,795),(235,775),(210,730),(202,660),(198,600),(180,540),(150,500),(118,450),(98,400),(100,350),(130,318),(190,295),(250,278),(290,266),(320,215),(360,150),(400,95),(440,70)]
def smooth_poly(P,n=12):
    P=np.array(P,float); o=[]
    for i in range(len(P)):
        p0,p1,p2,p3=(P[(i+j-1)%len(P)] for j in range(4))
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(o)
def hush(mood='soft'):
    k=3; f=cv2.imread('fr/9_2.png')[20:310,930:1250]; e=np.zeros(f.shape[:2],np.uint8); cv2.ellipse(e,(93,155),(13,26),0,0,360,255,-1); cv2.ellipse(e,(136,156),(15,27),0,0,360,255,-1); g=cv2.inpaint(f,e,7,cv2.INPAINT_TELEA)
    F=cv2.resize(g.astype(np.float32),None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); a=np.zeros(F.shape[:2],np.uint8); cv2.fillPoly(a,[smooth_poly(STAR).astype(np.int32)],255); a=cv2.GaussianBlur(a,(0,0),2.2).astype(np.float32)/255
    lum=np.clip((F[...,1]*.75+F[...,0]*.25-105)/125,0,1); h,w=lum.shape; yy=np.linspace(0,1,h)[:,None]; t=np.clip(lum*1.0-.28*yy+.12,0,1)*3; K=np.array([[150,62,30],[212,128,70],[244,190,138],[255,240,222]],np.float32); i=np.clip(t.astype(int),0,2); fr=(t-i)[...,None]; B=K[i]*(1-fr)+K[i+1]*fr
    r=np.random.default_rng(3); n=cv2.GaussianBlur(r.standard_normal((h,w)).astype(np.float32),(0,0),2.6); B=B*(1+n[...,None]*.022/n.std()); sp=(cv2.GaussianBlur((r.random((h,w))>.9994).astype(np.float32),(0,0),1.5)*9)[...,None]; B=np.clip(B+sp*90,0,255)
    # his face, as in the old painting of chapter 7
    s=cv2.imread('fr/7_3.png')[190:318,612:762].copy(); 
    if mood=='sad':
        y0,y1,x0,x1=279-190,298-190,660-612,700-612; p=s[y0:y1,x0:x1][::-1].copy(); z=np.zeros((y1-y0,x1-x0),np.uint8); cv2.rectangle(z,(3,3),(x1-x0-4,y1-y0-4),255,-1); s=cv2.inpaint(s,cv2.copyMakeBorder(z,y0,s.shape[0]-y1,x0,s.shape[1]-x1,cv2.BORDER_CONSTANT),4,cv2.INPAINT_TELEA); al=cv2.GaussianBlur(z,(0,0),1.5)[...,None]/255.; s[y0:y1,x0:x1]=(s[y0:y1,x0:x1]*(1-al)+p*al).astype(np.uint8)
    q=1.22*k; S=cv2.resize(s,None,fx=q,fy=q,interpolation=cv2.INTER_CUBIC); mk=np.zeros(S.shape[:2],np.uint8); cv2.ellipse(mk,(int(S.shape[1]*.50),int(S.shape[0]*.52)),(int(S.shape[1]*.42),int(S.shape[0]*.44)),12,0,360,255,-1)
    cx,cy=int(150*k),int(168*k); base=np.clip(B,0,255).astype(np.uint8); pad=60; bp=cv2.copyMakeBorder(base,pad,pad,pad,pad,cv2.BORDER_REPLICATE); o=cv2.seamlessClone(S,bp,mk,(cx+pad,cy+pad),cv2.NORMAL_CLONE)[pad:-pad,pad:-pad].astype(np.float32)
    b=cv2.GaussianBlur(o,(0,0),2.5); o=np.clip(o+(o-b)*.5,0,255); return np.dstack([o,a*255])
if __name__=='__main__':
    S=[]
    for md in ('soft','sad'):
        c=hush(md); cv2.imwrite(f'cut/hush_{md}.png',c.astype(np.uint8)); a=c[...,3:]/255; g=cv2.GaussianBlur(c[...,3],(0,0),40)[...,None]/255; S.append((40*np.ones(3)*(1-a)+g*np.array([150,80,30])*(1-a)+c[...,:3]*a))
    print(S[0].shape); cv2.imwrite('z1.png',np.hstack(S).clip(0,255).astype(np.uint8))
