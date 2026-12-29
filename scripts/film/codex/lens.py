from plates import *
def lens(img):      # chapter 7, third picture: under the black paint is Hush, dark, with the blue smile
    z=lambda P:[(460+x/2,60+y/2) for x,y in P]; X=img.astype(np.float32)
    op=smooth_poly(z([(268,352),(330,300),(410,262),(480,232),(548,186),(575,176),(640,176),(720,196),(800,190),(850,214),(846,262),(790,292),(742,330),(738,366),(690,404),(642,440),(622,474),(630,520),(622,560),(585,556),(540,536),(490,540),(430,556),(372,580),(336,584),(346,520),(352,496),(322,474),(330,424),(300,400)]),6); star=smooth_poly(z([(570,176),(590,230),(612,308),(660,330),(738,358),(700,398),(648,440),(630,480),(636,560),(590,560),(545,542),(490,544),(430,560),(330,588),(340,500),(306,474),(318,420),(262,345),(330,312),(400,290),(470,240)]),4)
    O=fill([op],1.3); S=np.maximum(O,fill([star],1.6)*(O>.02)); r=r_(6); yy,xx=np.mgrid[0:img.shape[0],0:img.shape[1]].astype(np.float32); n=cv2.GaussianBlur(r.standard_normal(img.shape[:2]).astype(np.float32),(0,0),7); n/=n.std(); g=np.exp(-(((xx-706)/92)**2+((yy-262)/88)**2)); sky=np.array([62,24,30],np.float32)*(1+.30*n[...,None])+g[...,None]*np.array([150,72,44])*(1+.12*n[...,None]); st=stars(12,260,(590,140,890,350),1.0); sky=sky+st
    X=X*(1-S[...,None])+sky*S[...,None]; glow=np.exp(-(((xx-700)/74)**2+((yy-262)/74)**2))[...,None]*O[...,None]; X=255-(255-X)*(1-np.clip(glow*np.array([.62,.34,.20]),0,1))
    h=cutout('hush_soft_night'); L,a=place(h,500,460,700,258,.232,-4,True); a=a*O[...,None]; f=cv2.GaussianBlur(r.standard_normal(img.shape[:2]).astype(np.float32),(0,0),sigmaX=2.2,sigmaY=.8); f/=f.std(); L=np.clip(L*np.array([1.12,1.06,1.06])*(1+.05*f[...,None])+6,0,255)
    return np.clip(X*(1-a)+L*a,0,255)
if __name__=='__main__':
    q=lens(cv2.imread('fr/7_3.png')); cv2.imwrite('z3.png',np.hstack([cv2.resize(q[60:440,460:940],(1200,950),interpolation=cv2.INTER_CUBIC)]).clip(0,255).astype(np.uint8))
