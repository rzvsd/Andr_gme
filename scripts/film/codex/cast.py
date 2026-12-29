from movie import *
ART2=ART
def raw(sheet,r,c,k=2.6):
    im=cv2.imread(ART+sheet+'.jpg'); s=im.shape[0]/4; y0,x0=int(r*s)+5,int(c*s)+5; f=im[y0:y0+int(s)-10,x0:x0+int(s)-10].astype(np.float32); F=cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4); b=cv2.GaussianBlur(F,(0,0),2.2); return np.clip(F+(F-b)*.55,0,255)
def clunk():
    P=[(120,115),(140,112),(165,115),(185,120),(205,135),(219,155),(221,172),(231,190),(233,205),(223,220),(237,228),(242,243),(235,260),(221,270),(221,284),(140,284),(136,282),(86,283),(86,272),(69,258),(62,240),(67,226),(73,218),(63,198),(67,175),(76,158),(95,144),(105,139),(112,126)]
    F=raw('Embers',0,0); m=np.zeros(F.shape[:2],np.uint8); cv2.fillPoly(m,[(np.array(P)*2.6).astype(np.int32)],255); F=np.clip(F*1.25+6,0,255); F=np.dstack([F,cv2.GaussianBlur(m,(0,0),1.6)]); return F[280:750,150:640]
def crop(n,by,sides=(),ey=None):
    c=cutout(n); h,w=c.shape[:2]; c[int(h*by):,:,3]=0
    for x0,x1,y0 in sides: c[int(h*y0):,int(w*x0):int(w*x1),3]=0
    return c
def leafdot():      # Dot of the guide, glad, with the leaf of codex's films
    d=cutout('dotok'); h,w=d.shape[:2]; o=np.zeros((h+190,w,4),np.float32); P=cv2.imread('fr/6_1.png').astype(np.float32); m=np.zeros((H,W),np.uint8)
    cv2.fillPoly(m,[np.array([(219,166),(235,140),(265,112),(300,92),(340,84),(375,92),(400,108),(416,132),(425,110),(445,94),(475,84),(510,84),(560,104),(545,125),(520,150),(490,170),(460,182),(436,188),(432,204),(420,204),(416,188),(390,190),(350,186),(300,176),(262,166)],np.int32)],255)
    L=np.dstack([P,cv2.GaussianBlur(m,(0,0),1.2).astype(np.float32)])[78:206,212:566]; k=.95; L=cv2.resize(L,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); o[190:]=d; lx=int(w*.50-(426-212)*k); ly=190+16-L.shape[0]; a=L[...,3:]/255; z=o[ly:ly+L.shape[0],lx:lx+L.shape[1]]; ba=z[...,3:]/255; oa=a+ba*(1-a); z[...,:3]=np.where(oa>0,(L[...,:3]*a+z[...,:3]*ba*(1-a))/np.maximum(oa,1e-3),0); z[...,3:]=oa*255; return o
if __name__=='__main__':
    import cells; cells.FW=(9,.97,.97)
    import re
    src=open('cells.py').read().replace("lo2=cv2.morphologyEx","lo2=lo if NOOPEN else cv2.morphologyEx").replace("FW=(","NOOPEN=True\nFW=(",1); ns={'__name__':'x'}; exec(src,ns); ns['FW']=(9,.97,.97); cv2.imwrite('cut/dotok.png',ns['cell']('Sprouts',0,0).clip(0,255).astype(np.uint8))
    cv2.imwrite('cut/dotleaf.png',leafdot().clip(0,255).astype(np.uint8)); cv2.imwrite('cut/clunk.png',clunk().clip(0,255).astype(np.uint8))
    cv2.imwrite('cut/mochi2.png',crop('mochi',.965).clip(0,255).astype(np.uint8)); cv2.imwrite('cut/bite2.png',crop('bite',.975,((0,.17,.9),(.74,1,.88))).clip(0,255).astype(np.uint8)); cv2.imwrite('cut/ray2.png',rayclean().clip(0,255).astype(np.uint8)); cv2.imwrite('cut/nova2.png',crop('nova',.945).clip(0,255).astype(np.uint8))
    h=crop('hoop',.95); m=np.zeros(h.shape[:2],np.uint8); cv2.ellipse(m,(int(h.shape[1]*.50),int(h.shape[0]*.40)),(int(h.shape[1]*.245),int(h.shape[0]*.38)),0,0,360,255,-1); h[...,3]=np.maximum(h[...,3],m); cv2.imwrite('cut/hoop2.png',h.clip(0,255).astype(np.uint8))
    R=cut_poly('4_1',[[(140,380),(160,372),(175,350),(200,320),(178,254),(248,295),(262,275),(250,200),(325,258),(345,232),(368,232),(400,250),(465,300),(490,340),(510,370),(517,430),(545,450),(565,490),(560,530),(520,545),(475,530),(440,545),(400,548),(350,560),(200,560),(110,545),(105,510),(140,480),(150,450),(135,455)]])
    cv2.imwrite('cut/rubyf.png',R[190:592,95:575].clip(0,255).astype(np.uint8))
    S=[]
    for n in ('dotleaf','mochi2','clunk','bite2','ray2','nova2','hoop2','nap','rubyf','gsad'):
        o=cutout(n); t=np.full((300,300,3),(140,120,90),np.float32); k=290/max(o.shape[:2]); q=cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); a=q[...,3:]/255; hh,ww=q.shape[:2]; t[5:5+hh,5:5+ww]=t[5:5+hh,5:5+ww]*(1-a)+q[...,:3]*a; S.append(t); print(n,o.shape)
    cv2.imwrite('z1.png',np.vstack([np.hstack(S[:5]),np.hstack(S[5:])]).clip(0,255).astype(np.uint8))
