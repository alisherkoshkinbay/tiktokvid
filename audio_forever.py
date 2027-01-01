# Sound for WHAT IF YOU COULD NEVER DIE?: narration (voice/forever/n.mp3) plus a synthesised score, all generated here.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/forever/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(31)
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
src=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/forever/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(src[np.abs(src)>.02]**2));S={}
for s in I['seg']:
    S[s['id']]=s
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

# a new stage of forever: low hit, clock ticks getting wider apart
Y={p['id']:p['t'] for p in I['chp']}
for n,(k,t) in enumerate(Y.items()):
    if k=='y1':sub(t,.6);continue
    rise(t,1.1,.13);sub(t,.95 if n>5 else .75);knock(t,.45,70);bell(t+.05,45,.16);bell(t+.05,57,.1)
    for q in(.55,1.0,1.45):tick(t+q,.09)
# anvil
whoosh(.5,.95,.5,300,2600);crash(1.45,1.1);sub(1.45,1.0);ping(1.45,.3,620)
for q in(.3,.44,.55,.63):knock(1.45+q,.25,150)
for k in('sick','hurt','old'):whoosh(A(k)-.4,.4,.25,500,4000);knock(A(k),.35,110)
for q in range(4):add(fx,tone(900+90*q,.12,40),A('hurt')+.3+q*.27,.1,.4,.3)
for q in range(int((C['line']-A('old'))*6)):tick(A('old')+q/6,.05)
d=4.6;x=T(d);p=np.cumsum(220*2**(-x/d*1.6))/SR;add(fx,np.sin(2*np.pi*p)*env(d,.3,.6),C['line']+.6,.09,0,.6);whoosh(C['line']+.5,4.6,.22,200,1400)
# year one
amb('y1',300,2200,.3,.5,C['y1'],A('jump')-.3);whoosh(A('jump')-.4,Z('jump')-A('jump')+.4,.75,250,2600)
L=Z('jump')-.1;thud(L,1.1);crash(L,.6);sub(L,1.1);amb('y1',300,1500,.12,.3,L+.4,E['y1']);birds(L+.9,E['y1'],.05)
# party: laughter-like murmur, then quiet
for i in range(26):
    t=C['y50']+rs.uniform(.2,A('stopj')-C['y50']-.8);f=rs.uniform(180,420)
    for j in range(rs.randint(2,5)):x=T(.13);add(fx,bp(((f*x)%1)*2-1,400,1900)*np.sin(np.pi*x/.13)**2,t+j*.17,.05,rs.uniform(-.8,.8),.4)
d=A('stopj')-C['y50'];x=T(d);add(fx,bp(noise(d),250,1100)*env(d,.4,1.2),C['y50'],.1)
for i,m in enumerate((67,67,69,67,72,71)):bell(C['y50']+.5+i*.45,m+5,.06)
whoosh(Z('stopj'),1.6,.2,200,900)
amb('y100',900,7000,.16,.1);amb('y100',150,700,.14,.2);bell(A('funeral')-.3,50,.2);bell(A('gone')-.1,50,.2);bell(A('started')-.1,50,.2)
for k,a0,a1 in(('hand1',C['hand1']+.2,A('every')-.5),('hand1',A('every')-.5,E['hand1']-.1)):
    t=a0
    while t<a1:add(fx,bp(noise(.11),2200,7500)*np.sin(np.pi*T(.11)/.11),t,.13,rs.uniform(-.1,.3),.1);t+=rs.uniform(.13,.24)
for t in np.arange(A('every')-.5,E['hand1'],1/1.1):tick(t,.1)
amb('y10k',200,800,.22,.15)
for i in range(16):bell(A('lang')+i*.33,(69,72,76,79,81,84)[i*5%6],.035)
# zoo
amb('y1m',300,1500,.1)
for i in range(18):
    t=C['y1m']+.5+rs.uniform(0,A('wait')-C['y1m']-.8);f=rs.uniform(500,1300);x=T(.22);add(fx,np.sin(2*np.pi*(f*x+rs.uniform(-900,1200)*x*x)+3*np.sin(2*np.pi*22*x))*np.sin(np.pi*x/.22),t,.06,rs.uniform(-.8,.8),.6)
a=A('wait')-.2;b=A('dust');d=b-a;x=T(d);p=np.cumsum(60+500*(x/d)**2)/SR;add(fx,(np.sin(2*np.pi*p)*.4+bp(noise(d),400,5000)*(.5+.5*np.sin(2*np.pi*np.cumsum(1.5+12*(x/d))/SR)))*(x/d)**1.2*env(d,.1,.1),a,.35,0,.2)
t=a
while t<b-.1:tick(t,.09);t+=max(.05,.35*(1-(t-a)/d))
groan(b-1.4,1.9,.35,56);crash(b-.4,.7);sub(b,.8);birds(b+1.2,E['y1m'],.05)
amb('globe',30,120,.7,.4);groan(A('crash')-.6,3.4,.35,38);sub(Z('crash')-.4,1.2);amb('desert',250,1300,.34,.25)
amb('tree',200,1000,.2,.2);fa=Z('sit')-.5;groan(fa-.2,1.3,.4,70);thud(fa+1.15,1.2);crash(fa+1.15,.3);add(fx,bp(noise(1.6),500,5000)*np.exp(-T(1.6)*3),fa+1.15,.5,.2,.3)
bub(C['boil']+.3,E['boil']-C['boil']-.6,210,.09,260);amb('boil',500,5000,.28,.5);amb('sea',250,1100,.26,.2)
for t in np.arange(C['sea']+.1,E['sea'],.48):add(fx,bp(noise(.1),400,2400)*np.exp(-T(.1)*36),t,.28)
# the sun
d=A('you')+.9-C['sun'];x=T(d);add(fx,(lp(noise(d),240)*2+.25*bp(noise(d),500,3500))*(x/d)**1.5*env(d,.5,.05),C['sun'],.85)
for k in('merc','venus'):t=A(k)+.45;sub(t,.9,48,1.2);add(fx,bp(noise(.9),600,6000)*np.exp(-T(.9)*6),t,.4,-.4,.5)
rise(A('you')+.7,2.0,.3);sub(A('you')+.75,1.4);d=C['alone']-C['burn'];x=T(d);add(fx,(lp(noise(d),500)+.3*bp(noise(d),700,5000))*np.exp(-x*.75),C['burn'],.9)
ping(A('stand')-1.2,.14,880);ping(A('stand')+1.4,.1,1320)
# two galaxies
amb('andro',60,240,.3,.2);f=A('hits')
for q in range(7):add(fx,tone(2500+60*q,.5,9),f-.25+q*.349,.06,.1,.6)
for i in range(26):bell(A('light')-.1+i*.3,(69,72,74,76,79,81,84,86)[i*3%8],.042)
sub(A('light')+.2,.8)
amb('last',40,160,.25,.3);go=Z('star')-.45
for q in(1.5,1.15,.8,.45):add(fx,bp(noise(.18),300,3000)*np.exp(-T(.18)*18),go-q,.12,.3,.5)
x=T(3);add(fx,np.sin(2*np.pi*np.cumsum(300*2**(-x*.9))/SR)*np.exp(-x*1.4),go-.3,.14,.3,1)
amb('hole',28,110,1.3,.15);d=Z('die')+.9-A('fall');x=T(d);add(fx,np.sin(2*np.pi*np.cumsum(180*2**(-x/d*2.2))/SR)*env(d,.6,.3),A('fall')-.6,.16,0,.8);whoosh(A('fall')-.6,d,.5,80,700)
a=A('zeros')-.3;d=Z('takes')+.3-A('zeros')
for n in range(1,101,2):tick(a+d*(n/100)**(1/1.3),.07)
f=A('flash')+.35;rise(f,1.0,.12);ping(f,.4,1760);ping(f,.3,2640);sub(f,.9,40,3)
for t in(A('nolight')-.5,A('nolight')+1.1,A('nolight')+2.9,A('try')-.4,A('try')+1.2,A('hand')-.3,A('hand')+.9):heart(t,.65)
sub(W('mom',2),.5);
for i,m in enumerate((69,72,76,81)):bell(W('mom',2)+.05+i*.3,m,.1)
for i in range(5):whoosh(C['memory']+(i+.5)*(Z('didnt')+1.4-C['memory'])/5+.1,.7,.12,400,2500)
birds(A('seven')-1.2,E['morning'],.05);amb('morning',300,1500,.06)
for i in range(3):
    for j in(0,.1):add(fx,tone(1980,.07,25),C['morning']+.25+i*.36+j,.09,.3,.1)
whoosh(A('break')-1.0,.5,.15)
for k in('offer',):sub(C[k],.7)
sub(FIN,.9);bell(FIN+.2,57,.12)
# the silence after "no time"
a=int((Z('nolight')+.1)*SR);b=int((A('try')-.1)*SR);duck[a:b]=np.linspace(1,.45,b-a)

def P(k,ms,g,cut,t1=None):pad(C[k],(E[k] if t1 is None else t1)+.35,ms,g,cut)
P('anvil',(33,45,52,57,60),.2,800);P('three',(36,48,55,60,64),.2,1100);P('line',(41,48,57,60,65),.2,900);P('y1',(43,50,59,62,67),.21,1500);P('y50',(36,48,55,64,67),.2,1200,A('stopj'));pad(A('stopj'),E['y50'],(33,45,52,57,60),.2,600)
P('y100',(38,45,53,57,62),.22,750);P('photo',(41,48,57,60,64),.2,800);P('hand1',(33,45,52,57,60),.2,800);P('y10k',(29,41,48,57,64),.22,950);P('y1m',(40,47,52,59,62),.2,1000);P('globe',(26,38,45,50,57),.25,700);P('desert',(28,40,46,52,55),.22,800)
P('tree',(36,43,52,57,64),.22,900);P('boil',(26,38,44,50,53),.24,900);P('sea',(33,45,52,57,62),.21,850);P('sun',(28,40,46,52,58),.28,900);P('burn',(28,40,47,52),.2,700);P('alone',(33,45,52,60,64),.2,700)
pad(C['andro'],A('light'),(29,41,48,57,60,64),.22,1000);pad(A('light')-.4,E['andro']+.3,(36,48,55,64,67,71,76),.27,1900);P('last',(33,45,52,57,60),.22,600);P('hole',(26,33,38,45,51),.28,480);P('zeros',(28,40,47,52),.18,500);pad(A('nolight'),Z('nolight'),(33,45),.1,250)
P('void',(33,45,52),.07,300);P('hand2',(41,48,57,60,64),.17,900);P('memory',(36,48,55,64,67,72),.25,1600);P('close',(41,48,57,60,65,69),.2,1000);P('morning',(36,48,55,60,64,67,72),.22,1700);pad(C['offer'],I['frames']/I['fps'],(33,45,52,57,60),.2,900)
# mother's theme: heard with the photo, the writing and the last hand, and finished only at breakfast
def theme(t,g,ns=(64,69,72,71,67,69),st=.55):
    for i,m in enumerate(ns):bell(t+i*st,m,g)
theme(C['photo']+.4,.075);theme(A('word')+.6,.06);theme(C['y100']+2.5,.05,(57,60,64,62,57),.8);theme(C['tree']+1.4,.055,(72,71,67,64,60),.7);theme(C['alone']+.9,.06,(69,72,76,74,69),.75);theme(C['hand2']+.5,.07,st=.6)
theme(C['memory']+.5,.085,(64,69,72,71,67,69,72,76,79,77,72,74,76,79,84),.62);theme(C['morning']+1.3,.09,(64,67,72,71,67,72,76,79,84),.55);theme(C['offer']+.6,.06,(69,72,76,74,69),.7);theme(Z('yes')+.6,.07,(64,69,72,71,67,69),.6)
for a,b,bpm,m,g in((C['anvil']+1.6,C['line'],96,45,.12),(C['y1']+.1,A('jump')-.3,120,43,.15),(A('wait'),A('dust'),132,40,.15),(C['globe']+1.6,Z('crash'),92,38,.17),(C['desert']+.2,C['tree']-1,84,40,.12),(C['sea']+.2,C['sun']-.8,100,45,.12),(C['sun']+1.5,A('you'),126,40,.2),(C['hole']+1.5,Z('die'),76,38,.16),(A('zeros'),Z('takes'),120,40,.13)):pulse(a,b,bpm,m,g)
# ---- mix ----
ir=rs.randn(int(2.6*SR),2)*np.exp(-T(2.6)*2.5)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=(mus+np.tanh(fx*1.4)/1.4*.72+rv*.5)*(1-.58*env)[:,None]*duck[:,None]*.5
v=np.tanh(v/nref*.17*1.5)/1.5;m=bed+v[:,None];n=int(.5*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
print('voice/bed dB',20*np.log10(np.sqrt(np.mean(v[env>.4]**2))/np.sqrt(np.mean(bed[env>.4]**2))))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/forever/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
