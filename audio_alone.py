# Sound for THE LAST HUMAN ON EARTH: narration (voice/alone/n.mp3) plus a synthesised score, all generated here.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/alone/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(21)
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
src=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/alone/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(src[np.abs(src)>.02]**2));S={}
for s in I['seg']:
    S[s['id']]=s
    if s['file']!='n':continue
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
A=lambda k:S[k]['t'];Z=lambda k:S[k]['end'];D=N/SR;C={s['id']:s['t'] for s in I['shots']};O=[s['id'] for s in I['shots']];E={k:(C[O[i+1]] if i+1<len(O) else I['fin']) for i,k in enumerate(O)};FIN=I['fin']
W=lambda k,i:S[k]['words'][i][0]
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
# stage changes: a low hit with a clock tick
for k in('m1','h5','d2','d10','m3','y1','y2','y5','y20','y50','y200','y10k','y2m'):sub(A(k)-.1,.62);knock(A(k)-.1,.4,74);tick(A(k)-.55,.1);tick(A(k)-.3,.13)
# first morning
for i in range(4):
    for j in(0,.1):add(fx,tone(1980,.07,25),.15+i*.32+j,.10,.3,.1)
birds(.2,C['coffee'],.03);amb('street',200,900,.14);sub(C['street'],.8)
x=T(E['coffee']-C['coffee']);add(fx,hp(noise(E['coffee']-C['coffee']),5000)[:len(x)]*env(len(x)/SR),C['coffee'],.03)
motor(C['cars'],W('cars',5)+.15,62,70,.16);whoosh(C['cars']+1.4,1.6,.25,200,1500);crash(W('cars',5)+.15,1.0)
d=Z('dark')-C['dark'];x=T(d);add(fx,(np.sin(2*np.pi*100*x)+.5*np.sin(2*np.pi*200*x)+.3*np.sin(2*np.pi*300*x))*env(d,.3,.15),C['dark'],.05)
for i in range(13):t=A('dark')+.1+i*.15;knock(t,.38,rs.uniform(80,140));add(fx,bp(noise(.05),900,6000)*np.exp(-T(.05)*110),t,.3,rs.uniform(-.7,.7),.3)
sub(Z('dark')+.15,1.0)
for i,m in enumerate((69,76,81,83,88,85,81,88)):bell(C['milky']+.5+i*.55,m,.06)
amb('subway',150,900,.3,.5);amb('subway',1200,5000,.09,.9);groan(C['subway']+2.4,2.4,.28,50);groan(C['subway']+4.6,1.6,.2,74)
for k,a0,a1 in(('radio1',None,None),('every',None,None),('old',None,None),('final',None,None)):
    a=C[k];b=E[k]
    for t in np.arange(a+.4,b-.3,1.0):tick(t,.045)
add(fx,bp(noise(.04),900,5000)*np.exp(-T(.04)*120),C['radio1']+.5,.6,.2,.2)
stat(C['radio1']+.5,A('say')-.1,.05);stat(Z('say')+.1,A('static')-.05,.17);stat(A('static')-.05,E['radio1'],.06);stat(C['every']+.2,A('here2'),.035);stat(Z('here2')+.02,E['every'],.17)
for i in range(7):add(fx,tone(780,.22,3)*(1 if i%2 else .7),C['nuke']+.3+i*.42,.06,.3,.6)
amb('nuke',60,300,.35,.2);groan(A('skyglow')+.2,2.2,.25,40);motor(C['drive'],E['drive'],78,105,.2);whoosh(C['drive']+.2,1.8,.3,300,2500)
for i in range(44):add(fx,tone(rs.uniform(2600,6200),.25,14),A('own')+.1+rs.uniform(0,3.2),.035,rs.uniform(-.8,.8),.5)
for i in range(4):add(fx,tone(1240,.18,22)+.5*tone(2130,.18,30),C['beans']+.5+i*.62,.10,.1,.3)
for i in range(30):add(fx,bp(noise(.05),1500,6000)*np.exp(-T(.05)*60),C['every']+i*.075,.16,-.5,.1)
st=Z('last')-.45;motor(C['gas'],A('last'),70,74,.17);motor(A('last'),st,70,26,.2)
for q in(.25,.6,1.0,1.35,1.7):crash(A('last')+q,.16)
thud(st,.9);amb('gas',200,900,.18,.3,st,E['walk'])
for t in np.arange(C['walk']+.1,E['walk'],.5):add(fx,bp(noise(.09),500,2600)*np.exp(-T(.09)*40),t,.3)
for t in np.arange(C['tooth']+.3,A('self'),.75):heart(t,.7)
x=T(Z('self')-A('self'));add(fx,bp(noise(len(x)/SR+.01)[:len(x)],300,1400)*(np.sin(2*np.pi*23*x)>0)*(x/x[-1]),A('self'),.35);crash(Z('self')-.03,.8);rise_t=Z('self')
sub(Z('self'),1.1)
birds(C['grass'],E['deer'],.045);amb('grass',300,1500,.16);amb('deer',200,800,.1)
def growl(t,d,g,f,p):x=T(d);q=np.cumsum(f+6*np.sin(2*np.pi*3*x))/SR;add(fx,bp(np.tanh(5*np.sin(2*np.pi*q))*(.6+.4*np.sin(2*np.pi*27*x)),120,1100)*np.sin(np.pi*x/d)**.8,t,g,p,.3)
growl(C['dogs']+.1,1.7,.34,62,-.6);growl(C['dogs']+1.1,2.0,.34,54,.6)
birds(C['forest'],E['forest'],.05);amb('forest',300,1600,.15)
d=E['bob']-C['bob'];amb('bob',80,500,.3,.8)
for i in range(int(d*11)):add(fx,bp(noise(.02),1500,8000)*np.exp(-T(.02)*200),C['bob']+rs.uniform(0,d-.1),rs.uniform(.1,.5),rs.uniform(-.3,.3),.1)
add(fx,bp(noise(.04),900,5000)*np.exp(-T(.04)*120),A('midnight')+1.45,.6,.2,.2);stat(A('midnight')+1.5,A('here3')-.05,.06);stat(Z('here3')+.05,A('static2')-.03,.17);stat(A('static2')-.03,A('sleep')+2.2,.05)
for i,q in enumerate((.1,1.1,2.25,3.6)):heart(A('sleep')+q-.1,.75-.13*i)
birds(C['world'],E['world'],.06);amb('world',300,1500,.14)
amb('bridge',200,900,.2);f=W('bridge',2)-.1;groan(f-1.0,1.6,.5,58);crash(f+.1,1);add(fx,lp(noise(2.4),220)*np.exp(-T(2.4)*1.3),f+.2,1.3,0,.3)
for i in range(9):crash(f+.3+i*.16,.3)
for i in range(6):t=A('towers')+.2+i*.5;add(fx,lp(noise(1.6),300)*np.exp(-T(1.6)*2.4),t,1.0,rs.uniform(-.5,.5),.3);crash(t,.3)
amb('ice',350,1700,.5,.35,C['ice'],A('melt')+.4)
for i in range(5):crash(A('ice')+.1+i*.42,.22)
amb('ice',400,2600,.2,.7,A('melt'),E['ice']);birds(A('melt')+.8,E['ice'],.05);amb('faces',200,900,.25)
for i,m in enumerate((64,71,76,80,83,88,83,80)):bell(C['space']+.4+i*.52,m,.05)
for i,m in enumerate((76,80,83,88,80,83,88,92)):bell(A('hello')+.1+i*.36,m,.06)
# rewind
d=A('again')-C['rewind'];x=T(d);p=np.cumsum(300+900*(x/d)**2+300*np.sin(2*np.pi*13*x))/SR;add(fx,(np.sin(2*np.pi*p)*.5+bp(noise(d),800,6000)*.6)*(.6+.4*np.sin(2*np.pi*17*x))*env(d,.05,.03),C['rewind'],.32,0,.2);sub(A('again')-.08,1)
birds(C['final']+.3,A('on'),.035);stat(A('on')-.2,A('answer')+.9,.05);stat(A('answer')+.9,A('reply')+.05,.2);stat(A('reply'),A('reply')+4.7,.05)
stat(A('reply')+4.6,FIN,.18);sub(FIN,1.1);bell(FIN+.35,57,.12);bell(FIN+.35,69,.08)
# the answer: another voice, through the radio
r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/alone/r.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
r=bp(r,420,3300,3);r/=np.sqrt(np.mean(r[np.abs(r)>.02]**2));r=np.tanh(r*1.3)*nref*1.15;n=np.arange(len(r))/SR;r*=1-.25*(lp(rs.randn(len(r)),6)*40>1.1);i=int(A('reply')*SR);r=r[:N-i];vo[i:i+len(r)]+=r

a=int((A('notice')-1.5)*SR);b=int((A('notice')-.4)*SR);duck[a:b]=.1;duck[b:b+int(.05*SR)]=np.linspace(.1,1,int(.05*SR))
a=int((Z('self')+.9)*SR);b=int((A('y5')-.6)*SR);duck[a:b]=np.linspace(1,.3,max(0,b-a))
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
x=T(D);add(mus,lp(noise(D),100)*.8,0,.06)
def P(a,b,ms,g,cut):pad(a,b,ms,g,cut)
c=lambda k:C[k]
P(0,c('coffee'),(45,52,57,60,64),.17,800);P(c('coffee'),c('cars'),(41,48,57,60,64),.17,900);P(c('cars'),c('dark'),(38,45,53,57),.19,900);P(c('dark'),c('milky'),(33,45,48,52),.22,700);P(c('milky'),c('subway'),(41,48,57,64,67),.2,1300);P(c('subway'),c('radio1'),(31,43,50,53),.23,700)
P(c('radio1'),c('nuke'),(33,45,52,59),.17,600);P(c('nuke'),c('own'),(28,40,46,52),.25,750);P(c('own'),c('beans'),(36,48,55,64,71),.2,1300);P(c('beans'),c('every'),(33,45,52,60),.18,600);P(c('every'),c('gas'),(33,45,52,59),.17,600);P(c('gas'),c('tooth'),(38,50,57,60,65),.21,1000);P(c('tooth'),A('self'),(28,40,41,47),.22,600)
P(c('grass'),c('dogs'),(41,48,57,60,67),.2,1200);P(c('dogs'),c('forest'),(28,40,46,51),.24,600);P(c('forest'),c('bob'),(43,50,59,62,67),.2,1200);P(c('bob'),c('old'),(33,45,52,57,60),.19,750);P(c('old'),c('world')-.9,(29,41,48,57,60),.19,650);P(c('world')+.1,c('bridge'),(41,48,57,64),.2,1200)
P(c('bridge'),c('ice'),(26,38,45,53),.25,750);P(c('ice'),c('faces'),(33,45,52,59,62),.21,900);P(c('faces'),c('space'),(38,45,54,57),.21,800);P(c('space'),c('rewind'),(40,47,56,59,64,68),.21,1300);P(c('final')+.1,A('answer')+.8,(33,45,52,57,60),.18,800);P(A('reply')-.2,FIN+.1,(41,48,57,60,64,69),.25,1500);P(FIN,D+.3,(33,45,52),.15,500)
# the lonely theme, four notes, returns with every radio night and resolves when somebody answers
def theme(t,g,ns=(69,72,71,64),st=.62):
    for i,m in enumerate(ns):bell(t+i*st,m,g)
theme(.3,.05);theme(c('coffee')+.3,.05,(72,76,74,67));theme(c('radio1')+.9,.05);theme(c('every')+.6,.055);theme(c('walk'),.06,(65,69,67,60),.5);theme(c('bob')+.5,.05,(69,72,71,64),.8);theme(c('old')+.5,.06,(69,72,71,64),.9);theme(c('world')+.3,.07,(77,76,72,69),.6);theme(A('again')+.3,.055);theme(A('reply')+.3,.09,(69,72,76,81,84,88),.62)
for t,g in((c('cars'),.12),(c('dark'),.1),(c('subway'),.13),(c('nuke'),.16),(c('own'),.1),(c('gas'),.1),(Z('self'),.2),(c('dogs'),.12),(c('bridge'),.14),(c('ice'),.13),(A('reply')-.02,.24)):rise(t,1.3,g)
for a,b,bpm,m,g in((c('cars')+.1,c('dark')-.3,112,45,.14),(A('dark')-.2,Z('dark'),112,45,.14),(c('subway')+.1,c('radio1')-.4,112,43,.16),(c('nuke')+.1,c('own')-.3,124,40,.18),(c('own')+.1,c('beans')-.2,104,48,.13),(c('dogs')+.1,c('forest')-.3,132,40,.18),(c('bridge')+.1,c('ice')-.4,120,38,.18),(c('ice')+.2,A('melt'),104,45,.13),(c('space')+.3,c('rewind')-.2,96,52,.08)):pulse(a,b,bpm,m,g)
# ---- mix ----
ir=rs.randn(int(2.6*SR),2)*np.exp(-T(2.6)*2.5)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=(mus+np.tanh(fx*1.4)/1.4*.72+rv*.5)*(1-.58*env)[:,None]*duck[:,None]*.5
v=np.tanh(v/nref*.17*1.5)/1.5;m=bed+v[:,None];n=int(.5*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
print('voice/bed dB',20*np.log10(np.sqrt(np.mean(v[env>.4]**2))/np.sqrt(np.mean(bed[env>.4]**2))))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/alone/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
