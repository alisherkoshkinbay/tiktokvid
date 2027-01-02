# Sound for WHAT IF GRAVITY KEPT GROWING?: no narration, everything here is synthesised.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/gravity/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(31)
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
def whoosh(t,d,g,lo=300,hi=3000):x=T(d);add(fx,bp(noise(d),lo,hi)*np.sin(np.pi*(x/d)**.7)**2,t,g,0,.3)
def tick(t,g=.12):add(fx,tone(2100,.05,90)+.6*tone(3200,.05,110),t,g,.2,.2)
def bell(t,m,g):add(mus,tone(440*2**((m-69)/12),2.8,1.5)+.3*tone(880*2**((m-69)/12),2.8,3),t,g,.15,1.0)
def env(d,a=.3,r=.4):x=T(d);return np.minimum(1,np.minimum(x/a,(d-x)/r)).clip(0)
def amb(k0,lo,hi,g,f=.3,t0=None,t1=None):
    a=C[k0] if t0 is None else t0;b=E[k0] if t1 is None else t1;d=b-a;x=T(d);add(fx,bp(noise(d),lo,hi)*(.65+.35*np.sin(2*np.pi*f*x))*env(d),a,g)
def stat(a,b,g=.16):d=b-a;x=T(d);l=np.abs(lp(noise(d),9));l/=l.max();y=bp(noise(d),700,6500)*(.35+.8*l)+.25*np.sin(2*np.pi*(1150+500*np.sin(2*np.pi*.4*x))*x)*l;add(fx,y*env(d,.03,.12),a,g,.12)
def birds(a,b,g=.05):
    t=a
    while t<b-.4:
        f=rs.uniform(2200,4200);p=rs.uniform(-.8,.8)
        for j in range(rs.randint(2,5)):x=T(.09);add(fx,np.sin(2*np.pi*(f*x+rs.uniform(-5000,7000)*x*x))*np.sin(np.pi*x/.09),t+j*.12,g,p,.5)
        t+=rs.uniform(.5,1.2)
def crash(t,g):add(fx,bp(noise(.7),300,5000)*np.exp(-T(.7)*8)+.4*tone(410,.7,9)+.3*tone(933,.7,12),t,g,.1,.35);sub(t,.6*g,46,1)
def motor(a,b,f0,f1,g):d=b-a;x=T(d);p=np.cumsum(np.linspace(f0,f1,len(x)))/SR;add(fx,lp(np.tanh(3*np.sin(2*np.pi*p)+1.2*np.sin(4*np.pi*p))+.4*noise(d),520)*env(d,.2,.3),a,g)
def thud(t,g=.7):knock(t,g,58)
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

Q=I['T0'];B=I['BT'];END=I['total'];ST=I['st'];D=N/SR;FIN=D
x=T(D);add(mus,lp(noise(D),100)*.8,0,.05)
def boing(t,T_,g=.3,f=300):   # take-off: pitch follows the real flight, up and down again
    d=max(.16,T_);x=T(d);k=x/d;fr=f*(1+1.5*4*k*(1-k));add(fx,np.sin(2*np.pi*np.cumsum(fr)/SR)*(np.exp(-x*1.1))*env(d,.01,.05),t,g,0,.5)
# every stage lands harder and lower than the one before
for n in range(1,10):
    t=Q[n];rise(t,.9,.10+.02*n);sub(t,.45+.09*n,60-3.6*n,1.2+.2*n);knock(t,.3+.05*n,150-10*n);whoosh(t-.35,.5,.2+.03*n)
roots=(57,55,53,52,50,48,45,41,38,33)
mode=((0,7,12,16,19),(0,7,12,16,23),(0,7,12,15,19),(0,7,12,16,19),(0,7,12,15,22),(0,7,12,15,18),(0,6,12,15,18),(0,7,12,14,19),(0,6,12,13,18),(0,1,6,12,13))
for n in range(10):
    a=Q[n];b=Q[n+1] if n<9 else B-.5;pad(a,b+.25,[roots[n]-12+q for q in mode[n]]+[roots[n]-24],.2+.008*n,1500-110*n)
    if n<9:pulse(a+.1,b-.15,104+5*n,roots[n]-12,.1+.014*n)
    if n<9:
        for q in np.arange(a+.02,b-.2,60/(104+5*n)):knock(q,.10+.025*n,60)
        for q in np.arange(a+.02+30/(104+5*n),b-.2,60/(104+5*n)):add(fx,hp(noise(.05),6000)*np.exp(-T(.05)*70),q,.06,.2)
pad(B,D,(45,52,57,61,64,69),.24,1700)
# zero gravity, and the same floating notes at the end so that the loop closes
for a,b in((0,Q[1]-.5),(B+.3,D-.1)):
    for i,q in enumerate(np.arange(a,b,.29)):bell(q,(69,73,76,81,85,88,85,76)[i%8],.05)
# jumps
for n,t0 in((1,.75),(2,.7),(3,.7),(4,.7)):
    g=ST[n][1]*9.81;Tj=6.2/g;per=Tj+(9 if n==1 else .75 if n==2 else .7);t=Q[n]+t0
    while t<Q[n]+ST[n][2]-.1:
        boing(t,Tj,.16,(0,420,340,270,170)[n])
        if t+Tj<Q[n]+ST[n][2]:knock(t+Tj,.16+.1*n,120-12*n);add(fx,bp(noise(.1),300,2000)*np.exp(-T(.1)*40),t+Tj,.3)
        t+=per
for n in range(1,6):   # the apple
    g=ST[n][1]*9.81;t=Q[n]+(1.1 if n==1 else 1)+np.sqrt(6.2/g);knock(t,.1+.05*n,260-15*n)
thud(Q[4]+.95,.4);birds(Q[3],Q[4]-.2,.05)
a=Q[5];groan(a+.1,1.6,.35,60);groan(a+1.6,2.2,.25,48);glass(a+.35,.6)
for q in(.2,.38):add(fx,bp(noise(.25),200,2400)*np.exp(-T(.25)*16),a+q,.9,.5,.3)   # tyres
a=Q[6];crash(a+.1,1.1);crash(a+.32,.8);groan(a,1.3,.4,44);glass(a+.2,.9);crash(a+.6,.5)
d=ST[6][2];x=T(d);add(fx,(lp(noise(d),300)*1.5+.2*bp(noise(d),700,4000))*env(d,.3,.3),a,.45)
a=Q[7];crash(a+.05,.9);add(fx,bp(noise(.5),200,1600)*np.exp(-T(.5)*9),a+.15,1.2);ping(a+.1,.25,1480);boing(a+1.0,.3,.12,500)
a=Q[8];ping(a,.3,2350);ping(a+.1,.2,2490)
for q in np.arange(.5,ST[8][2]-.2,.25):add(fx,tone(70,.12,30),a+q,.5)          # a pulsar ticking
for q in(1.2,1.45):add(fx,tone(900,.07,40),a+q,.12,.1,.3)                          # blink
# black hole
a=Q[9];d=B-a;x=T(d);add(fx,np.sin(2*np.pi*np.cumsum(150*2**(-x/d*2.4))/SR)*env(d,.5,.2),a,.3,0,.8)
add(fx,bp(noise(d),60,700)*(x/d)**1.3*env(d,.3,.05),a,1.5)
for i in range(26):t=a+.9+i*.13;whoosh(t,.5,.10+.05*(i%3),300,2600)
for q in(1.2,1.7,2.1,2.5,2.9):crash(a+q,.3)
groan(a+.8,3,.35,36);rise(B,1.6,.35)
sub(B,1.5,44,2.0);ping(B,.35,1320);whoosh(B,1.0,.5,400,5000)
for i,m in enumerate((69,73,76,81,85,88)):bell(B+.05+i*.07,m,.09)
ir=rs.randn(int(2.2*SR),2)*np.exp(-T(2.2)*2.7)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
a=int((B-.13)*SR);b=int(B*SR);duck[a:b]=.05   # a held breath before everything comes back
m=(mus+np.tanh(fx*1.4)/1.4*.8+rv*.5)*duck[:,None];n=int(.03*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
m=np.tanh(m*1.5)/1.5;wavfile.write('out/gravity/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)