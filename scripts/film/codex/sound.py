"""The sound of films 10 and 11, in the manner of codex's own: four held notes and a ninth under every shot, a breath of air into every cut, a few glass notes after it. python3 sound.py 10|11 out.wav"""
import sys,wave
import numpy as np
SR=48000; r=np.random.default_rng(7)
hz=lambda n:440*2**((n-69)/12)
MIN,MAJ=(0,7,12,15,26),(0,7,12,16,26)
def env(t,a,b,at,rl): return np.clip((t-a)/at,0,1)*np.clip((b-t)/rl,0,1)
class Mix:
    def __init__(s,sec): s.t=np.arange(int(SR*sec))/SR; s.x=np.zeros((len(s.t),2))
    def add(s,at,y,pan=0.):
        i=int(at*SR); y=y[:max(0,len(s.t)-i)]; s.x[i:i+len(y),0]+=y*np.sqrt((1-pan)/2)*1.414; s.x[i:i+len(y),1]+=y*np.sqrt((1+pan)/2)*1.414
    def pad(s,a,b,root,ch,loud=.05,trem=.55):
        for k,d in enumerate(ch):
            f=hz(root+d); g=loud*(1.,.86,.9,.55,.42)[k]
            for c in (0,1): ph=r.uniform(0,6.28); s.x[:,c]+=g*np.sin(2*np.pi*f*s.t*(1+(.0007 if c else -.0007))+ph)*env(s.t,a-.15,b+.15,.35,.35)*(.72+.28*np.sin(2*np.pi*trem*(s.t-a)+k*.35-.6))
    def air(s,cut,loud=.10,rise=.95,fall=.75):    # the breath into a cut
        n=int((rise+fall)*SR); t=np.arange(n)/SR
        for c in (0,1):
            z=np.fft.rfft(r.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR); z*=1/(1+(f/900.)**2)*(f/(f+60)); y=np.fft.irfft(z,n); y/=np.abs(y).max(); y*=np.clip(t/rise,0,1)**1.6*np.where(t<rise,1,np.exp(-(t-rise)*4.2)); i=max(0,int((cut-rise)*SR)); y=y[max(0,int((rise-cut)*SR)):]; y=y[:len(s.t)-i]; s.x[i:i+len(y),c]+=y*loud*3
    def bell(s,at,n,loud=.055,dec=1.5,pan=0.):
        t=np.arange(int(SR*min(5,4.5/dec*1.6)))/SR; f=hz(n); s.add(at,loud*np.clip(t/.006,0,1)*sum(g*np.sin(2*np.pi*f*q*t)*np.exp(-t*dec*(1+.9*(q-1))) for q,g in ((1,1),(2,.5),(3,.22),(4.98,.10))),pan)
    def drop(s,at,loud=.20,f0=105,f1=43,dec=1.5): t=np.arange(int(SR*3))/SR; f=f1+(f0-f1)*np.exp(-t*5); s.add(at,loud*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*dec)*np.clip(t/.01,0,1))
    def knock(s,at,loud=.36,pan=0.):
        t=np.arange(int(SR*.4))/SR; y=np.sin(2*np.pi*np.cumsum(95+150*np.exp(-t*60))/SR)*np.exp(-t*24)+.35*np.sin(2*np.pi*410*t)*np.exp(-t*60)+.25*r.standard_normal(len(t))*np.exp(-t*300); s.add(at,loud*y,pan); s.add(at+.11,loud*.16*y,-pan); s.add(at+.23,loud*.07*y,pan)
    def glit(s,at,n,sec,notes,loud=.016):          # small lights
        for _ in range(n): s.bell(at+r.uniform(0,sec),int(r.choice(notes)),loud*r.uniform(.4,1),3.,r.uniform(-.8,.8))
    def swell(s,a,b,n,ch,loud=.04):
        for d in ch: s.x+=(loud*np.sin(2*np.pi*hz(n+d)*s.t+r.uniform(0,6))*np.clip((s.t-a)/(b-a),0,1)**2*np.clip((b+.5-s.t)/.5,0,1))[:,None]
    def out(s,p,rms=-19.6):
        x=s.x; w=np.zeros_like(x)          # a small room
        for d,g in ((.031,.22),(.047,.18),(.079,.14),(.127,.10),(.211,.06)): k=int(d*SR); w[k:]+=x[:-k,::-1]*g
        x=x+w; T=s.t[-1]; x*=(np.clip(s.t/.25,0,1)*np.clip((T-s.t)/.8,0,1))[:,None]; x*=10**(rms/20)/np.sqrt((x**2).mean()); x=np.tanh(x/.72)*.72; print(p,'peak',round(20*np.log10(np.abs(x).max()),1),'rms',round(10*np.log10((x**2).mean()),1),round(T,2))
        with wave.open(p,'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x.clip(-1,1)*32767).astype('<i2').tobytes())
def cuts(n): c=np.concatenate([[0],np.cumsum(n)])/24.; return [float(q) for q in c]
def ten():
    c=cuts((126,132,120,162)); m=Mix(c[-1]); F=1/24
    m.pad(c[0],c[1],38,MIN); [m.bell(a,n,pan=p) for a,n,p in ((.25,62,-.3),(.62,65,.2),(1.05,69,0))]; m.swell(c[0]+60*F,c[1]-.1,62,(0,3,7),.022)      # the gold closes
    m.air(c[1]); m.pad(c[1],c[2],41,MAJ,.052); on=c[1]+24*F; m.drop(on,.16,90,44,1.8); [m.bell(on+k*.03,n,.05,1.1,p) for k,(n,p) in enumerate(((65,-.4),(72,.4),(77,0)))]
    for k,(f,n) in enumerate(zip((44,52,60,68,76,84),(77,79,81,84,86,89))): m.bell(c[1]+f*F,n,.05,1.6,-.6+.24*k)
    m.air(c[2]); m.pad(c[2],c[3],46,MAJ,.052); [m.bell(c[2]+.12+.11*k,n,.052,1.7,(-1)**k*.4) for k,n in enumerate((70,74,77,82,86,89))]; [m.bell(c[2]+2.0+.11*k,n,.034,1.9,(-1)**k*.5) for k,n in enumerate((74,77,82,86))]; m.glit(c[2]+.3,22,4.,(82,84,86,89,94,96))
    m.air(c[3]); m.drop(c[3]+.05); s=c[3]+84*F; m.pad(c[3],s,41,MAJ,.040); m.pad(s,c[4],38,MIN,.050,.4); m.bell(c[3]+.5,72,.045,1.2,.3); m.bell(c[3]+1.0,77,.045,1.2,-.3); m.bell(s+.5,69,.045,.9,0); m.bell(s+1.4,65,.036,.8,.2); return m
def eleven():
    n=(114,114,120,150,120,120,108,192,84); c=cuts(n); m=Mix(c[-1]); F=1/24
    m.pad(c[0],c[1],38,MIN,.046); m.knock(.30,.10); m.bell(.45,57,.05,2.2,-.2); m.bell(.95,62,.045,1.4,.2); [m.bell(c[0]+43*F+.2*k,q,.045,1.3,(-1)**k*.3) for k,q in enumerate((69,74,77))]
    m.air(c[1]); off=c[1]+30*F; m.pad(c[1],off+.1,41,MAJ,.050); m.pad(off,c[2],41,MIN,.044,.4); m.drop(off,.22,110,38,1.2); [m.bell(c[1]+f*F,q,.045,1.7,.6-.24*k) for k,(f,q) in enumerate(zip((46,52,58,64,70,76),(89,87,84,80,77,72)))]
    m.air(c[2],.07); m.pad(c[2],c[3],45,MIN,.040,.35); [m.knock(c[2]+q,.05,-.4) for q in (.75,1.25,1.8)]; m.bell(c[2]+3.0,64,.040,.9,.1); m.bell(c[2]+3.9,69,.034,.9,-.1)      # three soft steps, and nobody says a word
    m.air(c[3],.07); a=[c[3]+f*F for f in (30,58,84)]; m.pad(c[3],a[0]+.2,45,MIN,.034,.35); m.pad(a[0],a[1]+.2,41,MAJ,.042); m.pad(a[1],a[2]+.2,43,MAJ,.046); m.pad(a[2],c[4],48,MAJ,.052)
    for q,ns in zip(a,((69,77,84),(71,79,86),(72,79,84,88))): [m.bell(q+.07*k,x,.056,1.2,(-1)**k*.4) for k,x in enumerate(ns)]; m.glit(q,7,1.,(84,88,91,96))
    m.air(c[4]); m.pad(c[4],c[5],41,MAJ,.056); m.swell(c[4],c[4]+3.2,65,(0,4,7),.016); [m.bell(c[4]+.35+.36*k,q,.054,1.1,-.6+.24*k) for k,q in enumerate((72,77,79,81,84,89))]; m.glit(c[4]+1,18,3.6,(84,89,91,93,96))
    m.air(c[5],.08); m.pad(c[5],c[6],46,MAJ,.056); [m.bell(c[5]+.12+.13*k,q,.048,1.4,(-1)**k*.4) for k,q in enumerate((70,74,77,82,86))]; [m.bell(c[5]+2.3+.16*k,q,.040,1.4,(-1)**k*.4) for k,q in enumerate((72,77,81,84))]; m.glit(c[5]+.3,18,4,(82,86,89,94,96))
    m.air(c[6],.06); m.pad(c[6],c[7],48,MAJ,.050,.35); [m.bell(c[6]+q,x,.046,.9,p) for q,x,p in ((.3,72,-.2),(.9,76,.2),(1.6,79,0),(2.6,84,.1))]
    m.air(c[7],.07); k=c[7]; m.pad(k,k+88*F,45,MIN,.026,.3); [m.knock(k+f*F,.42,.15) for f in (30,44,58)]; m.pad(k+88*F,c[8],41,MAJ,.034,.4); [m.bell(k+f*F,x,.040,1.8,.2) for f,x in ((88,84),(94,88),(104,91),(142,86),(147,91))]
    m.air(c[8],.09); m.drop(c[8]+.05,.20); m.pad(c[8],c[9],38,MIN,.050,.5); [m.bell(c[8]+q,x,.050,1.1,p) for q,x,p in ((.42,74,-.2),(.62,77,.2),(1.05,81,0),(1.9,88,0))]; return m
if __name__=='__main__': (ten if sys.argv[1]=='10' else eleven)().out(sys.argv[2])
