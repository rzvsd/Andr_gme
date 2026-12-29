import sys
from fam import *
from art import glim,six,dark
from tag import *
C={1:(118,205,255),2:(236,172,255),4:(250,140,115),6:(191,240,140),7:(255,220,150),8:(255,225,145),9:(140,228,255)}
BL='BLUE' not in __import__('os').environ or __import__('os').environ['BLUE']!='0'      # BLUE=0 keeps codex's green Dot
p=lambda f:(f if BL else (lambda i:i))
def film(c):
    F=load(c); n=len(F); cap=lambda w,t:caption(w,t,C[c])
    def s(a,b,ed,who=None,text=None,last=False,**k): 
        shot(F,a,b,k.pop('r',a+12),ed,cap(who,text) if who else None,(a+(31 if last else 21),b-15) if who else None,**k)
    if c==1:
        untag(F,0,114,88); s(0,114,lambda i:p(d11)(o11(i)),'GULP','Dot… if I’m here, who did you just beat?',kill=[(30,24,350,62)]); tagged(F,tag('01','THE BLACKOUT',C[1],119)); s(114,222,wide(o12),'','The copy vanished. A piece of the lamp stayed behind.',r=216,design=126); s(222,330,p(d13),'DOT','Look, Gulp. Just my reflection.'); s(330,n,p(lambda i:d13(i,False)),'GULP','Then why is it smiling?',True)
    if c==2: s(240,354,None,'NAP','This dream comes from inside the lighthouse!')
    if c==4: s(336,n,glim,'RUBY','The same beat! Where do you come from, Glim?',True,r=350)
    if c==6:
        s(0,120,lambda i:red(p(d61)(i),R61),'DOT','We win more light. Why do the flowers still fade?'); s(120,252,wide(lambda i:red(p(d62)(i),R62)),'MOCHI','Look who glows brighter every time.',r=246,design=132)
    if c==7:
        s(0,138,f71 if BL else lambda i:e71(e71p(smear(i))),'ECLIPSE','My family painted this the day the lamp first shone.'); s(138,240,wide(f72 if BL else e72),'RAY','That black paint is still wet.',r=234,design=150)
        s(240,360,f73 if BL else e73,'DOT','The Crown Lens… I can see the seventh family!'); s(360,n,e74,'ECLIPSE','I covered them up. I thought you’d leave the door shut.',True)
    if c==8:
        s(0,120,p(d81),'THE HOLLOW KING','I was built to keep one thing out.'); s(246,342,None,'THE HOLLOW KING','That key opens the lighthouse. Don’t use it.')
        shot(F,120,246,235,six,design=133); shot(F,342,480,356,dark)
    if c==9: s(0,114,p(d91),'DOT','You had a clear shot. Why did you miss?')
    save(c,F,23)
if __name__=='__main__': film(int(sys.argv[1]))
