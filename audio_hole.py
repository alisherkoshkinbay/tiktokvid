# Sound for WHAT IF YOU FELL THROUGH THE EARTH: narration (voice/hole/n.mp3) plus a synthesised falling score, all generated here.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/hole/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(9)
mus=np.zeros((N,2));fx=np.zeros((N,2));wet=np.zeros((N,2));vo=np.zeros(N);duck=np.ones(N)
T=lambda d:np.arange(int(d*SR))/SR
noise=lambda d:rs.randn(int(d*SR))
F=lambda x,f,k,o=2:sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
lp=lambda x,f,o=2:F(x,f,'low',o);hp=lambda x,f,o=2:F(x,f,'high',o);bp=lambda x,a,b,o=2:F(x,[a,b],'band',o)
def add(b,x,t,g=1,pan=0,rev=0):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)]
    if not len(x):return
    y=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.41*g;b[i:i+len(x)]+=y
    if rev:wet[i:i+len(x)]+=y*rev
src=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/hole/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(src[np.abs(src)>.02]**2));S={}
for s in I['seg']:
    S[s['id']]=s;x=src[int(s['a']*SR):int((s['a']+s['d'])*SR)].copy();n=int(.015*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    i=int(s['t']*SR);x=x[:N-i];vo[i:i+len(x)]+=x
def tone(f,d,k):x=T(d);return np.sin(2*np.pi*f*x)*np.exp(-x*k)*np.minimum(1,x/.004)
def sub(t,g=.8,f=34,d=2.4):x=T(d);add(fx,np.tanh(1.9*np.sin(2*np.pi*(f*x+4.5*(1-np.exp(-x*11))))*np.exp(-x*1.9))+.25*lp(noise(d),240)*np.exp(-x*6),t,g,0,.2)
def static(t,d,g):x=noise(d);l=np.abs(lp(noise(d),14));l/=l.max();e=np.minimum(1,np.minimum(T(d)/.01,(d-T(d))/.08));add(fx,bp(x,900,7500)*(.3+l)*e,t,g,.1)
def cluster(t,d,g,ms=(68,69,70.5,72,73.3),up=0):   # scraping string cluster
    x=T(d)
    for i,m in enumerate(ms):
        f=440*2**((m-69)/12)*(1+up*x/d*.12);p=np.cumsum(f*(1+.006*np.sin(2*np.pi*(5+i*.7)*x)))/SR
        add(fx,bp(((p+rs.rand())%1)*2-1,500,5200)*np.minimum(1,x/.008)*np.exp(-x*(2.2/d))*np.minimum(1,(d-x)/.1),t,g/len(ms),rs.uniform(-.7,.7),.6)
def breath(t,d,g,lo,hi,pan):x=T(d);add(fx,(bp(noise(d),lo,hi)+.7*bp(noise(d),lo*.45,lo*.9)*(1+.5*np.sin(2*np.pi*27*x)))*np.sin(np.pi*x/d)**1.6,t,g,pan,.12)
def knock(t,g,f=92):x=T(.8);add(fx,1.3*np.sin(2*np.pi*(f*x+2.2*(1-np.exp(-x*42))))*np.exp(-x*12)+.6*lp(noise(.8),900)*np.exp(-x*36)+.16*tone(292,.8,9)+.1*tone(487,.8,11)+.2*bp(noise(.8),200,600)*np.exp(-x*9)*(np.sin(2*np.pi*31*x)>0),t,g,.1,.55)
def bub(t,d,n,g,f0=500):
    for _ in range(n):
        q=rs.uniform(.03,.09);x=T(q);f=f0*rs.uniform(.6,2.1);add(fx,np.sin(2*np.pi*(f*x+f*4*x*x))*np.sin(np.pi*x/q),t+rs.uniform(0,d),g*rs.uniform(.3,1),rs.uniform(-.6,.6),.25)
def ping(t,g=.2,f=1180):add(fx,tone(f,2.4,2.0)+.3*tone(f*2.01,2.4,4),t,g,.2,1.3)
def heart(t,g=1):
    for q,k in((0,.85),(.22,.55)):x=T(.3);add(fx,np.sin(2*np.pi*(44*x+1.4*(1-np.exp(-x*30))))*np.exp(-x*14),t+q,k*g)
def groan(t,d,g,f=62):x=T(d);p=np.cumsum(f+16*np.sin(2*np.pi*.35*x+1)+5*np.sin(2*np.pi*2.7*x))/SR;add(fx,bp(np.tanh(4*np.sin(2*np.pi*p))*(1+.5*np.sin(2*np.pi*19*x)),110,1300)*np.sin(np.pi*x/d)**1.3,t,g,-.2,1.0)
def glass(t,g):
    for _ in range(46):q=rs.exponential(.16);add(fx,tone(rs.uniform(2200,7200),.12,rs.uniform(30,80)),t+q,g*.16*np.exp(-q*3),rs.uniform(-.7,.7),.35)
    add(fx,hp(noise(.35),1600)*np.exp(-T(.35)*30)+.9*tone(130,.35,14),t,g,0,.5)
A=lambda k:S[k]['t'];Z=lambda k:S[k]['end'];D=N/SR;C={s['id']:s['t'] for s in I['shots']};JP=I['jp'];FIN=I['fin']
def hit(t,g=1):sub(t,g,32,2.6);knock(t,.5*g,70)
def whoosh(t,d,g,lo=300,hi=3000):x=T(d);add(fx,bp(noise(d),lo,hi)*np.sin(np.pi*(x/d)**.7)**2,t,g,0,.3)
def tick(t,g=.12):add(fx,tone(2100,.05,90)+.6*tone(3200,.05,110),t,g,.2,.2)
def bell(t,m,g):add(mus,tone(440*2**((m-69)/12),2.6,1.6)+.3*tone(880*2**((m-69)/12),2.6,3),t,g,.2,1.1)
# wind of the fall follows the drawn speed (stylised: the narration says there is no air)
k=np.array(I['vk']);x=np.arange(N)/SR;sp=np.interp(x,k[:,0],k[:,1],left=0,right=0);sp[x<JP]=0;sp[(x>C['loop'])]=0;sp=lp(sp/170,3,1).clip(0,1.2)
n0=rs.randn(N);w=.9*lp(n0,260)*sp+.5*bp(n0,400,1800)*sp**1.8+.22*bp(n0,2000,6500)*sp**3;add(fx,w,0,.42)
# rim night wind, first drop
x=T(5.2);add(fx,bp(noise(5.2),250,900)*(.5+.4*np.sin(2*np.pi*.4*x))*np.minimum(1,np.minimum(x/.1,(5.2-x)/.4)),0,.16)
hit(0,.7);whoosh(C['slice']-.25,.7,.5);hit(C['slice'],.55);x=T(1.4);add(fx,np.sin(2*np.pi*(900*x-280*x*x))*np.sin(np.pi*x/1.4),C['slice']+.45,.07,0,.5)
whoosh(JP-.45,.8,.55,200,2000);hit(JP+.42,.6)
for q in('k12','k35','k2900'):whoosh(A(q)-.55,.6,.45);hit(A(q)-.05,.95)
groan(A('deepest')+.2,1.5,.2,88)
for t in np.arange(A('years'),Z('years'),.16):tick(t,.09)
add(fx,bp(noise(1.1),200,1500)*np.exp(-T(1.1)*3.4),A('crust')+.35,1.0,0,.4);sub(A('crust')+.35,.8)
def lava(a,b,g):
    d=b-a;x=T(d);e=np.minimum(1,np.minimum(x/.6,(d-x)/.5));add(fx,lp(noise(d),130)*(1+.4*np.sin(2*np.pi*.8*x))*e,a,g);t=a
    while t<b-.4:q=rs.uniform(.06,.16);y=T(q);add(fx,np.sin(2*np.pi*(90*y+500*y*y))*np.sin(np.pi*y/q),t,g*rs.uniform(.15,.4),rs.uniform(-.7,.7),.3);t+=rs.uniform(.05,.25)
lava(A('glow'),C['iron'],.35);lava(C['iron'],C['core'],.75)
# centre: everything drops out into a held chord
hit(C['core'],1.2);x=T(6.4);add(fx,(np.sin(2*np.pi*220*x)+.6*np.sin(2*np.pi*330.6*x)+.4*np.sin(2*np.pi*554*x))*np.minimum(1,x/.05)*np.minimum(1,(6.4-x)/.4)*(1+.25*np.sin(2*np.pi*.5*x)),C['core'],.045,0,1.2)
for i,m in enumerate((81,85,88,93)):bell(C['core']+.6+i*.75,m,.06)
hit(A('nothing')-.02,.5)
whoosh(C['fast']-.35,.5,.6);hit(C['fast'],1.15);whoosh(C['rise']-.3,.6,.4)
for t in np.arange(A('mins')+.7,A('reach'),1.0):tick(t,.12);tick(t+.5,.06)
for i,m in enumerate((69,73,76,81)):bell(A('light')-.3+i*.32,m,.07)
hit(C['edge'],.5);heart(A('second'),1);heart(A('second')+.75,1.1);heart(A('halt')+.1,1.2)
add(fx,bp(noise(.16),500,3500)*np.exp(-T(.16)*26),A('miss')+.08,1.0,0,.4);x=T(1.6);add(fx,np.sin(2*np.pi*(620*x-150*x*x))*np.exp(-x*1.6),A('miss')+.1,.1,0,.6);sub(A('miss')+.1,.9)
whoosh(C['loop']-.3,.6,.5);hit(C['loop'],.6)
b=np.floor(np.array(I['bob'])/np.pi)
for i in np.nonzero(np.diff(b)>0)[0]:
    if i/30<C['dark']:add(fx,bp(noise(.22),300,2400)*np.sin(np.pi*T(.22)/.22)**2,i/30-.1,.3,.6*(-1)**int(b[i]),.2);add(fx,tone(150,.12,30),i/30,.25)
# last line: silence, breath, then the eyes
a=int((C['dark']-.02)*SR);b=int((A('notice')-.1)*SR);duck[a:b]=.25;duck[b:b+int(.4*SR)]=np.linspace(.25,1,int(.4*SR))
x=T(D-C['dark']);add(fx,lp(noise(D-C['dark']+.01)[:len(x)],160)*np.minimum(1,x/1),C['dark'],.4);breath(A('notice')+.75,1.3,.28,350,1900,-.6);breath(A('only')+.5,1.2,.24,300,1700,.7)
cluster(A('notice')+.55,1.6,.2,(68,69,70.5,72));e=Z('only')-.62;cluster(e,2.0,.55,(56,57,62.5,68,69.2),1);hit(e,1.2)
# ---- score ----
def pad(t,t2,ms,g,cut=500):
    d=t2-t;x=T(d);e=np.minimum(1,np.minimum(x/min(1.6,d/3),(d-x)/min(.9,d/3)))
    for m in ms:
        f=440*2**((m-69)/12)
        for c,p in((-.12,-.7),(.1,.7),(0,0)):add(mus,lp(((f*2**(c/12)*x+rs.rand())%1)*2-1,cut)*e*(1+.3*np.sin(2*np.pi*.17*x+p*3)),t,g/len(ms),p,.35)
def rise(t1,d,g):x=T(d);k=x/d;add(mus,(bp(noise(d),500,6000)*.5+.4*np.sin(2*np.pi*(90*x+170*x*x/d))+.25*np.sin(2*np.pi*(95*x+182*x*x/d)))*k**3*np.minimum(1,(d-x)/.012),t1-d,g,0,.4)
def pulse(a,b,bpm,m,g):
    t=a;n=0
    while t<b:x=T(.28);f=440*2**((m-69)/12);add(mus,lp(((f*x)%1)*2-1,420)*np.exp(-x*12),t,g*(1 if n%4==0 else .55));t+=30/bpm;n+=1
x=T(D);add(mus,lp(noise(D),100)*.8,0,.08)
for a,b,ms,g,cut in((0,C['slice'],(33,45,52,57),.2,700),(C['slice'],JP,(29,41,48,56),.22,900),(JP,A('k12')-.1,(33,45,52,60),.22,800),(A('k12')-.1,A('k35')-.1,(31,43,50,58),.22,700),(A('k35')-.1,A('k2900')-.3,(29,41,48,56),.23,800),(A('k2900')-.3,C['core']-.05,(28,40,47,52,55),.25,900),(C['fast'],C['rise'],(33,45,52,57,60),.26,1300),(C['rise'],A('mins'),(29,41,48,57),.22,900),(A('mins'),C['edge'],(36,48,55,64),.2,1100),(C['edge'],A('second'),(38,50,57,62,66),.22,1300),(C['loop'],C['dark'],(33,45,51,57),.24,800),(C['dark'],D+.3,(28,34,40.5),.2,360)):pad(a,b,ms,g,cut)
for t,g in((JP+.4,.14),(A('k12')-.05,.14),(A('k35')-.05,.13),(A('k2900')-.05,.18),(C['core'],.26),(C['fast'],.2),(C['edge'],.12)):rise(t,1.3,g)
for a,b,bpm,m,g in((JP+.45,A('k12')-.6,116,45,.17),(A('k12')+.1,A('k35')-.6,116,43,.17),(A('k35')+.1,A('k2900')-.6,124,41,.19),(A('k2900')+.1,C['core']-.6,136,40,.23),(C['fast']+.05,C['rise'],150,45,.25),(C['rise'],A('mins')-.2,124,41,.17),(C['loop']+.1,C['dark']-.3,150,45,.2)):pulse(a,b,bpm,m,g)
# ---- mix ----
ir=rs.randn(int(2.6*SR),2)*np.exp(-T(2.6)*2.5)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=(mus+np.tanh(fx*1.4)/1.4*.72+rv*.5)*(1-.58*env)[:,None]*duck[:,None]*.5
v=np.tanh(v/nref*.17*1.5)/1.5;m=bed+v[:,None];n=int(.5*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
print('voice/bed dB',20*np.log10(np.sqrt(np.mean(v[env>.4]**2))/np.sqrt(np.mean(bed[env>.4]**2))))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/hole/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
