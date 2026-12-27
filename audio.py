# Synthesises the whole soundtrack from out/info.json (no samples used)
import json,numpy as np
from scipy.signal import lfilter,butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;info=json.load(open('out/info.json'));N=int(SR*(info['frames']/info['fps']+.1))
rs=np.random.RandomState(7);mus=np.zeros((N,2));fx=np.zeros((N,2));wet=np.zeros((N,2))
S={s['name']:(s['t0'],s['d']) for s in info['shots']}
def add(b,x,t,g=1,pan=0,rev=0):
    i=int(t*SR)
    if i>=N or i<0:return
    x=x[:N-i];y=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.41*g;b[i:i+len(x)]+=y
    if rev:wet[i:i+len(x)]+=y*rev
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,a,b,o=2):return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a,o=2):return sosfilt(butter(o,a,fs=SR,output='sos'),x)
def hp(x,a,o=2):return sosfilt(butter(o,a,'high',fs=SR,output='sos'),x)
noise=lambda d:rs.randn(int(d*SR))
mf=lambda m:440*2**((m-69)/12)
cache={}
def pluck(m,d=1.4,br=.55):
    k=(m,d,br)
    if k not in cache:
        f=mf(m);P=SR/f-.5;n=int(P);n1=n;fr=P-n;x=np.zeros(int(d*SR));e=lp(rs.uniform(-1,1,n),2000+6000*br,1);x[:n]=e-e.mean()
        g=.9965 if m<62 else .994;a=np.zeros(n+3);a[0]=1;a[n]=-g*.5*(1-fr);a[n+1]=-g*.5;a[n+2]=-g*.5*fr
        y=lfilter([1],a,x);y=y+.5*bp(y,250,900);y*=np.minimum(1,(len(y)-np.arange(len(y)))/(.08*SR));cache[k]=y/np.abs(y).max()
    return cache[k]
def strum(t,ms,g=.3,up=False,d=.9):
    for i,m in enumerate(ms[::-1] if up else ms):add(mus,pluck(m,d,.7),t+i*.011,g*(.8 if up else 1),(-.15,.2)[i%2],.12)
    add(mus,bp(noise(.02),900,3500)*np.exp(-T(.02)*200),t,g*.35)  # nail on the soundboard
def drum(t,g=.8,f=62,d=.55):
    x=T(d);y=np.sin(2*np.pi*(f*x+f*1.1*(1-np.exp(-x*32))/32))*np.exp(-x*7.5)+.25*lp(noise(d),900)*np.exp(-x*45);add(mus,np.tanh(1.5*y),t,g,0,.15)
def rim(t,g=.25):add(mus,bp(noise(.09),1400,5200)*np.exp(-T(.09)*55),t,g,.25,.1)
def bow(t,m,d,g=.2,m0=None,to=mus):   # qobyz-like bowed voice
    x=T(d);f=mf(m)*np.ones_like(x)
    if m0:f=mf(m)*(mf(m0)/mf(m))**np.exp(-x*9)
    f*=1+.008*np.sin(2*np.pi*5.4*x)*np.minimum(1,x/.5);ph=2*np.pi*np.cumsum(f)/SR
    y=sum(np.sin(k*ph)/k**1.05 for k in range(1,13));y=y+.12*bp(noise(d),600,3000)[:len(y)]
    y=lp(.7*bp(y,250,1100)+.5*bp(y,1500,2600)+.25*y,4200);e=np.minimum(1,x/.12)*np.minimum(1,(d-x)/.22);add(to,y*e,t,g,-.1,.4)
def pad(t,ms,d,g=.06):
    x=T(d);y=0
    for m in ms:
        for c in(-.06,.07):y=y+lp(((mf(m+c)*x)%1)*2-1,700)
    add(mus,y*np.minimum(1,x/1.0)*np.minimum(1,(d-x)/.8),t,g/len(ms)*2,0,.4)
def riser(t,d,g=.25):
    x=T(d);y=noise(d);y=.6*bp(y,500,6000)*(x/d)**2.5+.5*np.sin(2*np.pi*(80*x+140*x**2/d))*(x/d)**2;add(fx,y*np.minimum(1,(d-x)/.03),t,g,0,.2)
# ---------- effects ----------
def clash(t,g=.5):
    x=T(1.3);y=sum(a*np.sin(2*np.pi*f*rs.uniform(.97,1.03)*x+rs.rand()*6)*np.exp(-x*d) for f,a,d in[(1830,.5,7),(2790,.6,6),(4170,.5,8),(5630,.45,10),(7240,.3,13),(980,.3,16)]);y+=1.6*hp(noise(1.3),2500)*np.exp(-x*70);add(fx,y*.5,t,g,rs.uniform(-.2,.2),.35)
def whoosh(t,g=.5,lo=500,d=.26):
    x=T(d);e=np.sin(np.pi*np.minimum(1,x/d))**2;y=bp(noise(d),lo,lo*5);add(fx,y*e,t-.05,g*1.5,rs.uniform(-.4,.4),.1)
def slash(t,g=.6):
    x=T(.35);add(fx,hp(noise(.35),1800)*np.exp(-x*22)+.9*bp(noise(.35),200,900)*np.exp(-x*16),t,g,0,.2);x=T(.5);add(fx,np.sin(2*np.pi*(70*x+5*(1-np.exp(-x*20))))*np.exp(-x*9),t,g)
def shing(t,g=.22,d=1.6):
    x=T(d);y=sum(np.sin(2*np.pi*f*x*(1+.01*x))*a for f,a in[(3120,.5),(4680,.4),(6240,.35),(7900,.2)])*np.exp(-x*3.2)*np.minimum(1,x/.05)+hp(noise(d),4500)*np.exp(-x*9)*.5;add(fx,y,t,g,.1,.5)
def boom(t,g=.75):
    x=T(1.6);add(fx,np.tanh(2*np.sin(2*np.pi*(38*x+3.2*(1-np.exp(-x*14))))*np.exp(-x*3))+.3*lp(noise(1.6),300)*np.exp(-x*6),t,g,0,.25)
def loop(kind,t,d):
    x=T(d);f=np.minimum(1,np.minimum(x/.25,(d-x)/.25))
    lfo=lp(noise(d),1.2,1);lfo/=np.abs(lfo).max()+1e-9
    if kind=='rain':
        for p in(-.7,.7):add(fx,(bp(noise(d),900,6000,1)*.03+bp(noise(d),300,900)*.04)*f,t,1,p)
    if kind=='wind':
        for p in(-.6,.6):add(fx,bp(noise(d),250,900)*(.5+.5*lfo)*.22*f,t,1,p)
    if kind=='fire':
        add(fx,lp(noise(d),260)*(.7+.3*lfo)*.5*f,t);c=(rs.rand(len(x))<.0005)*rs.uniform(.3,1.4,len(x));add(fx,fftconvolve(c,bp(noise(.02),900,6000)*np.exp(-T(.02)*250))[:len(x)]*f,t,.45,.2)
    if kind in('night','dawn'):add(fx,bp(noise(d),200,700)*(.5+.5*lfo)*.09*f,t)
    if kind=='night':add(fx,np.sin(2*np.pi*4100*x)*(np.sin(2*np.pi*22*x)>0)*(np.sin(2*np.pi*1.1*x)>.55)*.012*f,t,1,.6)
    if kind=='dawn':
        for q in np.arange(.8,d-.6,.75):  # birds
            y=T(.14);add(fx,np.sin(2*np.pi*(2900*y+rs.uniform(-5,9)*300*y*y/.14+60*np.sin(2*np.pi*18*y)/18))*np.sin(np.pi*y/.14),t+q+rs.rand()*.3,.035,rs.uniform(-.8,.8),.5)
for s in info['shots']:
    for dt,k in s['sfx']:
        t=s['t0']+dt
        if k in('rain','wind','fire','night','dawn'):loop(k,t,s['d']-dt)
        elif k=='clash':clash(t)
        elif k=='whoosh':whoosh(t)
        elif k=='heavy':whoosh(t,.8,160,.4)
        elif k=='slash':slash(t)
        elif k in('shing',):shing(t)
        elif k=='draw':x=T(.8);add(fx,hp(noise(.8),3000)*(x/.8)**1.5*.4+.2*np.sin(2*np.pi*(2300*x+900*x*x))*(x/.8)**2,t,.35,0,.3);shing(t+.78,.16)
        elif k=='boom':boom(t)
        elif k=='hum':shing(t,.12,1.2);boom(t,.4)
        elif k=='step':x=T(.14);add(fx,lp(noise(.14),700)*np.exp(-x*35),t,.5,rs.uniform(-.2,.2))
        elif k=='thud':x=T(.4);add(fx,np.sin(2*np.pi*(55*x+2*(1-np.exp(-x*25))))*np.exp(-x*11)+.4*lp(noise(.4),500)*np.exp(-x*20),t,.8)
        elif k=='blood':x=T(.3);add(fx,bp(noise(.3),500,2500)*np.exp(-x*14)*(.5+.5*np.sin(2*np.pi*38*x)),t,.4)
        elif k=='growl':x=T(1.1);p=2*np.pi*np.cumsum(62+10*np.sin(2*np.pi*1.2*x)+6*lp(noise(1.1),30))/SR;add(fx,bp(np.tanh(3*np.sin(p))*(.6+.4*np.sin(2*np.pi*27*x)),120,1400)*np.sin(np.pi*x/1.1),t,.6,.2,.3)
        elif k=='screech':x=T(.8);p=2*np.pi*np.cumsum(2700-900*x+140*np.sin(2*np.pi*31*x))/SR;add(fx,(np.sin(p)+.5*np.sin(2*p)+.3*hp(noise(.8),2500))*np.sin(np.pi*x/.8)**.6,t,.13,.4,.8)
        elif k=='grind':x=T(.35);add(fx,bp(noise(.35),2500,7000)*(.5+.5*np.sign(np.sin(2*np.pi*70*x)))*np.sin(np.pi*x/.35),t,.35,0,.3)
        elif k=='crack':x=T(.3);add(fx,bp(noise(.3),900,6000)*np.exp(-x*40)+.6*bp(np.roll(noise(.3)*np.exp(-x*60),int(.05*SR)),1500,7000),t,.8,0,.4)
        elif k=='clink':
            for q in(0,.13,.21):clash(t+q,.12)
        elif k=='rise':riser(t,1.5)
        elif k=='sigh':x=T(1);add(fx,bp(noise(1),350,1500)*np.sin(np.pi*x)**2,t,.12,0,.4)
# ---------- score (D minor-ish, dombra D3/G3 tuning) ----------
D=50
def lament(t,notes,g=.16):
    p=None
    for m,d in notes:bow(t,m,d+.1,g,p);p=m;t+=d
def kui(t0,t1,bpm=148,mel=(62,62,65,67,65,64,62,60),g=.26,dr=1):
    q=30/bpm;n=0;t=t0
    while t<t1-.05:
        s=n%16;m=mel[(n//2)%len(mel)]+(12 if (n//32)%2 and s>7 else 0)
        if s in(0,2,3,4,6,7,8,10,11,12,14,15):strum(t,[D if (n//16)%4!=2 else D-2,m],g*(1.15 if s%4==0 else .8),up=s in(3,7,11,15),d=.5)
        if dr:
            if s in(0,6,8,11):drum(t,.62 if s in(0,8) else .4)
            if s in(4,12):rim(t,.35);drum(t,.35,95,.3)
            if s in(2,10,14,15):rim(t,.14)
        n+=1;t+=q
t,d=S['intro'];pad(t,[38,45,50],d+2.8,.1)
for i,m in enumerate([62,65,67,69,67,65]):strum(t+.5+i*.62,[D,m],.24,d=1.4)
t,d=S['look'];strum(t+.1,[D,62],.26,d=1.4);strum(t+1.1,[D,60],.24,d=1.4);strum(t+1.7,[D,57],.24,d=1.4)
t,d=S['blade'];pad(t,[38,41,45],d,.12)
for i in range(10):drum(t+i*.6,.3+.03*i,50)
t=S['raid'][0];e=S['kid'][0];kui(t,e-1.75,132,(62,62,63,62,60,62,57,58),.22);pad(t,[38,44,50],e-t,.09)
lament(e-1.6,[(69,.5),(67,.4),(65,.7)])
t,d=S['kid'];pad(t,[38,45,53],d,.1);lament(t+.1,[(62,.9),(65,.5),(64,.5),(62,.8),(57,.7),(62,1.0)],.2)
t,d=S['years'];e=S['rainwalk'][0]+S['rainwalk'][1];kui(t+.3,e-.05,120,(62,65,67,69,67,65,64,62),.24,0)
for i in range(10):drum(t+.3+i*.5,.45)
t=S['eagle1'][0];e=S['eagle2'][0]+.8;kui(t,e,152);kui(S['eagle2'][0]+1.7,S['wolf0'][0]-.2,152,g=.14,dr=0)
t,d=S['wolf0'];pad(t,[36,43,48],d,.12)
for i in range(4):drum(t+.05+i*.7,.7,46,.8)
t=S['wolf1'][0];e=S['wolf2'][0]+1.05;kui(t,e,140,(60,60,63,65,67,65,63,58));kui(S['wolf2'][0]+2.0,S['khan0'][0]-.3,140,(60,63,65,63),.15,0)
t,d=S['khan0'];pad(t,[38,45,50,53],d+1.7,.12);lament(t+.3,[(74,.8),(72,.4),(69,1.2),(67,.4),(69,1.3)],.13)
for i in range(6):drum(t+.05+i*.85,.55,50,.8)
t,d=S['khan1'];kui(t,t+3.72,164,(62,65,69,67,65,64,62,57),.28);lament(t+4.1,[(65,.7),(64,.5),(62,1.0)],.16);riser(t+5.0,1.4,.2)
t,d=S['lock'];kui(t+.15,t+d,176,(69,69,70,69,67,69,65,67),.24);pad(t,[38,45,50],d+1.6,.12);riser(t+d,1.5,.25)
t,d=S['mask'];lament(t+1.6,[(69,.9),(67,.5),(65,1.0),(62,1.2),(64,.7),(65,.7),(62,1.6)],.17);pad(t+1,[38,45,53],d+2.6,.09)
t,d=S['dawn'];pad(t,[43,50,59,62],3.2,.1);pad(t+2.8,[38,45,54,57],d-2.8,.11)
for i,m in enumerate([62,66,69,71,69,66,64,62,69,66]):strum(t+.3+i*.46+(.25 if i==9 else 0),[D,m],.26,d=1.8)
drum(t+3,.6,50,1)
# ---------- mix ----------
ir=rs.randn(int(1.8*SR),2)*np.exp(-T(1.8)*3.6)[:,None];ir=np.stack([hp(lp(ir[:,i],5000),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
env=lp(np.abs(fx).max(1),6,1);duck=1/(1+1.2*np.clip(env,0,1))
m=mus*duck[:,None]*.95+fx*.85+rv*.7;m=np.tanh(m/np.percentile(np.abs(m),99.7)*.8)
f=np.minimum(1,(N-np.arange(N))/(.9*SR));m*=f[:,None];wavfile.write('out/audio.wav',SR,(m/np.abs(m).max()*.93*32767).astype(np.int16));print('audio',N/SR)
