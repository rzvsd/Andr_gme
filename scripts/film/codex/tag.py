from dot import *
def tag(num,title,col,x=123):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); st=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); ds=ImageDraw.Draw(st); f=font(15,700)
    def put(x,t,sp):
        for c in t: d.text((x,48),c,font=f,fill=tuple(col)+(255,),anchor='ls'); ds.text((x,48),c,font=f,fill=255,anchor='ls',stroke_width=2); ds.text((x+1,49),c,font=f,fill=160,anchor='ls',stroke_width=1); x+=d.textlength(c,font=f)+sp
        return x
    (put(43,title,1.95) if not num else (put(43,num,1.95),put(x-32,'/',0),put(x,title,1.95)))
    r=np.array(im).astype(np.float32); return r[...,2::-1],r[...,3:]/255,cv2.GaussianBlur(np.array(st),(0,0),.7).astype(np.float32)[...,None]/255*.95
def tagged(F,t,a=0):
    for i in range(a,a+86):
        al=min(1,(i-a)/10)*min(1,max(0,(a+85-i)/9)); F[i]=np.clip(putcap(F[i].astype(np.float32),t,al),0,255).astype(np.uint8)
def out(img,glass,near):      # the lamp is out: cold dark glass, and no gold from it on the wall
    v=img.max(2,keepdims=True); det=np.clip(v/255,0,1)**1.6; cold=det*np.array([88,44,34],np.float32)+np.array([20,9,8],np.float32)
    a=fill([glass],1.6)[...,None]; x=img*(1-a)+cold*a
    warm=np.clip((x[...,2:]-x[...,:1])/90,0,1); g=x.mean(2,keepdims=True)*np.array([.86,.52,.50]); b=fill([near],10)[...,None]*(1-a)*warm*.82; return x*(1-b)+g*b
def o11(i): return out(i,[(-9,-9),(236,-9),(243,30),(236,62),(222,152),(200,142),(105,108),(50,90),(-9,80)],[(-20,-20),(262,-20),(275,30),(262,60),(250,200),(220,210),(120,175),(-20,165)])
def o12(i): return out(i,[(120,-50),(370,-50),(330,60),(305,150),(290,146),(250,108),(226,84),(166,24)],[(-70,-60),(440,-60),(400,60),(330,110),(330,240),(260,270),(120,190),(-20,120)])
def untag(F,a,b,clean):    # the letters of the chapter lie on the picture: take them off in the first picture, from a later one
    tm=np.zeros((H,W),np.uint8);tm[20:440,20:1260]=255; tm[:80,:420]=0; ev=track(F,a,b,a+12,tm); M=cv2.invertAffineTransform(ev(clean)); R=F[a+12].astype(np.float32); w=cv2.warpAffine(F[clean].astype(np.float32),M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    m=soft([(34,27,345,60)],3); F[a+12]=np.clip(R*(1-m)+w*m,0,255).astype(np.uint8)
if __name__=='__main__':
    q=lambda n:cv2.imread(f'fr/{n}.png').astype(np.float32); c=tag('01','THE BLACKOUT',(118,205,255)); t=tag('08','FRACTURED WORLDS',(255,225,145))
    A=putcap(q('8_1')*0+120,t,1)[25:60,30:360]; B=load(8)[30][25:60,30:360]; cv2.imwrite('z2.png',cv2.resize(np.vstack([A,B]).clip(0,255).astype(np.uint8),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC))
    cv2.imwrite('z1.png',np.vstack([d11(o11(q('1_1'))),o12(q('1_2'))]).clip(0,255).astype(np.uint8))
