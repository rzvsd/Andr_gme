# T-66: CIEDE2000 delta E and contrast check for the kin tints (DDC 2.1, 7.3).
# Run: python -I kin-delta-e.py wick=#ffc078 filament=#ffe98a strike=#f4f4f4 oil=#f2c2b4 moss=#d2d9a6 \
#        glowbug=#c6f25c spore=#c9b0ff paper=#ffbfe6 prism=#bfe8ff
# Result 2026-12-17: min delta E between kins 12.3; every kin 20 or more from accent, P1 and P2; contrast 10.7 or more.
import math,itertools,colorsys,sys
def srgb2lin(c):
    c/=255; return c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
def hex2lab(h):
    r,g,b=[srgb2lin(int(h[i:i+2],16)) for i in (1,3,5)]
    X=(0.4124*r+0.3576*g+0.1805*b)/0.95047;Y=(0.2126*r+0.7152*g+0.0722*b);Z=(0.0193*r+0.1192*g+0.9505*b)/1.08883
    f=lambda t:t**(1/3) if t>0.008856 else 7.787*t+16/116
    return 116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z)),Y
def de(l1,l2):
    L1,a1,b1=l1[:3];L2,a2,b2=l2[:3]
    C1=math.hypot(a1,b1);C2=math.hypot(a2,b2);Cb=(C1+C2)/2
    G=0.5*(1-math.sqrt(Cb**7/(Cb**7+25**7)))
    a1p,a2p=(1+G)*a1,(1+G)*a2
    C1p,C2p=math.hypot(a1p,b1),math.hypot(a2p,b2)
    h1p=math.degrees(math.atan2(b1,a1p))%360;h2p=math.degrees(math.atan2(b2,a2p))%360
    dL=L2-L1;dC=C2p-C1p
    dh=h2p-h1p
    if C1p*C2p==0: dh=0
    elif dh>180: dh-=360
    elif dh<-180: dh+=360
    dH=2*math.sqrt(C1p*C2p)*math.sin(math.radians(dh/2))
    Lb=(L1+L2)/2;Cbp=(C1p+C2p)/2
    if C1p*C2p==0: hb=h1p+h2p
    elif abs(h1p-h2p)<=180: hb=(h1p+h2p)/2
    elif h1p+h2p<360: hb=(h1p+h2p+360)/2
    else: hb=(h1p+h2p-360)/2
    T=1-0.17*math.cos(math.radians(hb-30))+0.24*math.cos(math.radians(2*hb))+0.32*math.cos(math.radians(3*hb+6))-0.2*math.cos(math.radians(4*hb-63))
    dth=30*math.exp(-((hb-275)/25)**2);RC=2*math.sqrt(Cbp**7/(Cbp**7+25**7))
    SL=1+0.015*(Lb-50)**2/math.sqrt(20+(Lb-50)**2);SC=1+0.045*Cbp;SH=1+0.015*Cbp*T;RT=-math.sin(math.radians(2*dth))*RC
    return math.sqrt((dL/SL)**2+(dC/SC)**2+(dH/SH)**2+RT*(dC/SC)*(dH/SH))
kin=dict(a.split('=') for a in sys.argv[1:])
ref={'accent':'#5ef0b8','p1':'#ff5e57','p2':'#4ea3ff'}
bg=hex2lab('#05060a')[3]
for k,h in kin.items():
    L=hex2lab(h); r,g,b=[int(h[i:i+2],16)/255 for i in (1,3,5)]; hh,ll,ss=colorsys.rgb_to_hls(r,g,b)
    print(f"{k:9}{h} hue{hh*360:5.0f} sat{ss*100:4.0f} L{ll*100:4.0f} contrast{(L[3]+.05)/(bg+.05):5.1f}  "+" ".join(f"{n}:{de(L,hex2lab(v)):.0f}" for n,v in ref.items()))
mn=99
for (a,x),(b,y) in itertools.combinations(kin.items(),2):
    d=de(hex2lab(x),hex2lab(y)); mn=min(mn,d)
    if d<16: print("close",a,b,round(d,1))
print("min",round(mn,1))
