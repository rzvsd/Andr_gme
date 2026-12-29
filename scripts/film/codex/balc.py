from plates import *
from tag import o12
def diffuse(img,m,k=8,it=1500):
    s=cv2.resize(img,(W//k,H//k),interpolation=cv2.INTER_AREA).astype(np.float32); mm=(cv2.resize(m,(W//k,H//k),interpolation=cv2.INTER_AREA)>0)[...,None]; x=s.copy(); x[mm[...,0]]=s[~mm[...,0]].mean(0)
    for _ in range(it): x=np.where(mm,cv2.blur(x,(3,3)),s)
    return cv2.resize(cv2.GaussianBlur(x,(0,0),1),(W,H),interpolation=cv2.INTER_CUBIC)
def empty():
    P=cv2.imread('fr/1_2.png').astype(np.float32)/D
    # blue smoke: light added on top of the picture; take it off
    b,g,r=P[...,0],P[...,1],P[...,2]; k=np.clip((b-1.15*np.maximum(r,20)-38)/190.,0,1.2); k=cv2.GaussianBlur(k,(0,0),1.5); zone=fill([[(330,40),(640,20),(900,60),(900,330),(660,470),(560,480),(480,440),(330,400)]],12); Q=np.clip(P-(k*zone)[...,None]*np.array([205,125,62]),0,255)
    up=fill([[(318,30),(480,25),(640,40),(835,40),(850,-9),(1075,-9),(1145,170),(1145,250),(1060,290),(960,330),(860,300),(760,330),(640,345),(520,330),(440,300),(330,290)]]); sky=diffuse(P,up); r2=r_(6)
    n=sum(cv2.resize(cv2.GaussianBlur(r2.standard_normal((H//q+2,W//q+2)).astype(np.float32),(0,0),1.5),(W,H),interpolation=cv2.INTER_CUBIC)*w for q,w in ((40,1.),(18,.6),(8,.3))); n/=n.std(); st=stars(5,120,(330,0,1200,330),1.)
    sky=np.clip(sky*(1+.16*n[...,None]),0,255)+st+np.clip(n-.9,0,2)[...,None]*np.array([26,6,20]); a=cv2.GaussianBlur(up,(0,0),10)[...,None]/255.; X=Q*(1-a)+sky*a
    # the shard and its crumbs
    sh=fill([[(300,500),(325,390),(355,368),(400,375),(545,470),(540,500),(480,510),(320,512)],ell(420,180,14,16),ell(422,228,15,14),ell(383,278,13,13),ell(365,326,13,13),ell(605,478,22,16),ell(634,528,22,16),ell(224,488,22,18)]); X=wipe(X,sh,5,rel=.6,grow=13)
    return X
def dawn(X):       # first morning light: warm sky from below, gold on the boards
    y=np.arange(H)[:,None,None]/H; lum=X.mean(2,keepdims=True); g=np.clip(1-np.abs(y-.52)/.52,0,1)**1.2; w=lum*np.array([.75,.95,1.25])*.55+X*.55; sky=np.array([95,70,120])*(1-np.clip(y*1.6,0,1))+np.array([90,150,255])*np.clip(y*1.6,0,1); return 255-(255-np.clip(w,0,255))*(1-sky/255.*(.18+.42*g))
if __name__=='__main__':
    X=empty(); np.save('pl/balit.npy',X.astype(np.float32)); K=o12(X); np.save('pl/badark.npy',K.astype(np.float32)); M=dawn(K); np.save('pl/badawn.npy',M.astype(np.float32))
    cv2.imwrite('z1.png',np.vstack([X*D,M*D]).clip(0,255).astype(np.uint8))
