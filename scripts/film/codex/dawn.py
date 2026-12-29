from balc import *
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
RAIL0=[(300,276),(345,288),(440,312),(520,340),(620,363),(720,371),(815,374),(880,372),(950,358),(1040,334),(1120,304),(1200,272),(1285,200)]
RAIL=[(x,y-(9 if x>560 else 2)) for x,y in RAIL0]
SKYP=[(398,-9),(386,32),(352,42),(338,110),(322,176),(334,196),(306,214),(300,276)]+RAIL+[(1285,-9)]
def skymask(X):
    m=fill([SKYP],1.2); k=fill([ell(1143,267,25,24),ell(950,346,14,15),ell(817,367,11,12),ell(718,374,7,9),ell(628,366,7,8)],1.); m=m*(1-k)
    lo=fill([[(x,y-14) for x,y in RAIL if x>600]+[(1285,520),(1100,500),(1000,482),(880,458),(760,432),(660,412),(590,400)]],2.); b,g,r=[cv2.GaussianBlur(X[...,i],(0,0),.7) for i in range(3)]; key=np.clip((b-1.25*r-14)/26.,0,1)*np.clip((b-44)/26.,0,1); RT=[(560,352),(600,365),(628,372),(720,379),(815,384),(880,381),(950,365),(1040,338),(1120,312),(1200,278),(1285,214)]; q=np.zeros((H,W),np.uint8); cv2.polylines(q,[np.array(RT,np.int32)],False,255,9,cv2.LINE_AA); q=cv2.GaussianBlur(q,(0,0),1.)/255.; return np.clip(np.maximum(m,lo*key)*(1-q),0,1)
def night(K,S):    # the lamp is out: no gold on the boards, only the blue of the night
    f=(1-S)[...,None]; b,r=K[...,0:1],K[...,2:3]; w=cv2.GaussianBlur(np.clip((r-b*.8)/70.,0,1),(0,0),3)[...,None]; lum=(K*np.array([.114,.587,.299])).sum(2,keepdims=True); cool=lum*np.array([.84,.50,.50])
    patch=cv2.GaussianBlur(fill([[(286,330),(420,322),(640,470),(560,520),(300,530),(280,440)]]),(0,0),16)[...,None]/255. if fill([[(0,0),(9,0),(9,9)]]).max()>1 else cv2.GaussianBlur(fill([[(286,330),(420,322),(640,470),(560,520),(300,530),(280,440)]]),(0,0),16)[...,None]
    X=K*(1-w)+cool*w; X=X*(1-patch*.55)+np.array([24,12,14])*patch*.55; X=X*f*.80+K*(1-f)*np.array([1.0,.86,.80])*.92; return X
def tidy(X):         # the last smoke curls and the painted-over patch
    m=cv2.GaussianBlur(fill([[(330,268),(440,300),(545,350),(662,470),(650,500),(560,512),(290,512),(286,330),(300,280)]]),(0,0),4)[...,None]/255. if fill([[(0,0),(9,0),(9,9)]]).max()>1 else cv2.GaussianBlur(fill([[(330,290),(440,318),(545,352),(662,470),(650,500),(560,512),(290,512),(286,330),(300,292)]]),(0,0),4)[...,None]
    o=cv2.morphologyEx(X.astype(np.float32),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))); o=cv2.GaussianBlur(o,(0,0),4); g=cv2.GaussianBlur(r_(4).standard_normal((H,W)).astype(np.float32),(0,0),1.2)[...,None]; return X*(1-m)+o*(1+.10*g)*m
def clouds(seed=8):
    r=r_(seed); n=sum(cv2.resize(cv2.GaussianBlur(r.standard_normal((H//qy+3,W//qx+3)).astype(np.float32),(0,0),1.4),(W,H),interpolation=cv2.INTER_CUBIC)*w for qx,qy,w in ((90,22,1.),(44,11,.6),(20,6,.32),(9,4,.16))); return n/n.std()
def morning(K,S,G=None):
    t=np.clip(YY/430.,0,1); key=[0,.3,.55,.75,.9,1.]; col=[(98,40,58),(128,62,118),(140,92,196),(118,140,246),(112,188,255),(150,222,255)]; sky=np.dstack([np.interp(t,key,[c[i] for c in col]) for i in range(3)]).astype(np.float32)
    n=clouds(); lit=np.clip(n-.35,0,1.6)[...,None]*np.clip(1.1-abs(t-.62)*1.7,0,1)[...,None]; dk=np.clip(-n-.5,0,1.5)[...,None]*np.clip(1-t,0,1)[...,None]
    sky=255-(255-sky)*(1-np.clip(lit*np.array([.16,.34,.62])*.62,0,.8)); sky=sky*(1-dk*.16); st=np.clip(K.max(2,keepdims=True)-150,0,105)*np.clip(.7-t,0,1)[...,None]*1.2; sky=np.clip(sky+st,0,255)
    lum=(K*np.array([.114,.587,.299])).sum(2,keepdims=True); f=K*.62+lum*np.array([.55,.92,1.42])*.62+np.array([20,16,26]); s=S[...,None]; return np.clip(sky*s+f*(1-s),0,255)
if __name__=='__main__':
    L,K=np.load('pl/balit.npy'),np.load('pl/badark.npy'); S=skymask(L); L,K=tidy(L),tidy(K); N=night(K,S); wm=cv2.GaussianBlur(fill([[(150,-5),(410,-5),(380,40),(330,120),(312,200),(290,160),(230,80)]]),(0,0),2)[...,None]; wm=wm/max(1.,wm.max()); M=morning((L*.55+K*.45)*(1-wm)+K*wm,S); np.save('pl/night.npy',N.astype(np.float32)); np.save('pl/morning.npy',M.astype(np.float32)); np.save('pl/skymask.npy',S)
    cv2.imwrite('z1.png',np.vstack([N,M,np.repeat(S[...,None]*255,3,2)]).clip(0,255).astype(np.uint8))
