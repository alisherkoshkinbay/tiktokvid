# Sound for FIVE RULES: narration (voice/rules/n.mp3) plus a fully synthesised horror bed and effects.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/rules/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(5)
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
src=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/rules/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(src[np.abs(src)>.02]**2));S={}
for s in I['seg']:
    S[s['id']]=s;x=src[int(s['a']*SR):int((s['a']+s['d'])*SR)].copy();n=int(.015*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    if s['id'] in('isnot','gone','seven','smiled','hadnt','breathe'):add(wet,x,s['t'],.22)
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
for s in I['shots']:
    for dt,k in s['sfx']:
        t=s['t0']+dt
        if k=='boom':sub(t,1.0)
        elif k=='hit':sub(t,.55);add(fx,lp(noise(.3),1200)*np.exp(-T(.3)*28),t,.35,0,.5)
        elif k=='hitlow':sub(t,.6,30);cluster(t,1.3,.12,(44,45,50.5))
        elif k=='paper':x=T(.34);add(fx,bp(noise(.34),1800,8000)*(np.abs(lp(noise(.34),40))*7+.15)*np.sin(np.pi*x/.34),t-.04,.28,.2,.1)
        elif k=='static':static(t,.32,.22)
        elif k=='powerdown':x=T(.9);add(fx,np.sin(2*np.pi*(330*x-170*x*x))*np.exp(-x*2.6),t,.2,0,.4);sub(t+.04,.5)
        elif k=='bolt':
            for q,g in((0,.5),(.09,.9)):add(fx,tone(410,.4,16)+.6*tone(930,.4,22)+.8*bp(noise(.4),700,4000)*np.exp(-T(.4)*45)+tone(120,.4,18),t+q,g*.6,0,.5)
        elif k=='knock':knock(t,1.0)
        elif k=='knock4':knock(t,1.7,66);cluster(t+.02,2.0,.3,(56,57,62.5,63))
        elif k=='slap':x=T(.3);add(fx,bp(noise(.3),300,2600)*np.exp(-x*26)+tone(140,.3,16),t,.9,.3,.5);cluster(t,1.2,.1,(75,76,77.4))
        elif k=='rattle':
            for q in np.arange(0,.42,.052):add(fx,(tone(520,.12,38)+.7*tone(1270,.12,50)+bp(noise(.12),900,5000)*np.exp(-T(.12)*60))*rs.uniform(.5,1),t+q,.42,.1,.35)
        elif k=='heart':
            for q,g in((0,.85),(.22,.55)):x=T(.3);add(fx,np.sin(2*np.pi*(44*x+1.4*(1-np.exp(-x*30))))*np.exp(-x*14),t+q,g)
        elif k=='zoom':add(fx,tone(1500,.05,60)+.5*tone(2300,.05,70),t,.2);x=T(.16);add(fx,np.sin(2*np.pi*(300*x+900*x*x))*np.sin(np.pi*x/.16),t,.07)
        elif k=='crack':
            for q,g in((0,1),(.035,.7),(.09,.9),(.12,.5)):add(fx,bp(noise(.08),900,5000)*np.exp(-T(.08)*85)+.8*tone(240,.08,45),t+q,g*1.0,.1,.5)
            cluster(t,1.0,.2,(80,81,82.4));sub(t,.6)
        elif k=='switch':add(fx,bp(noise(.05),900,6000)*np.exp(-T(.05)*110)+tone(190,.05,60),t,1.0,-.1,.35)
        elif k=='breathin':breath(t,.75,.22,900,3400,-.1)
        elif k=='gasp':x=T(.5);add(fx,bp(noise(.5),700,3400)*(x/.5)**1.1*np.minimum(1,(.5-x)/.05),t,.34,0,.2)
        elif k=='evil':breath(t,1.0,.62,330,1500,.85);breath(t+1.0,.62,.5,240,1000,.85)
        elif k=='tick':add(fx,tone(1900,.06,70)+.7*tone(760,.06,60),t,.3,0,.35)
        elif k=='hum':x=T(1.6);add(fx,lp(np.sign(np.sin(2*np.pi*100*x)),1100)*np.exp(-x*1.6),t,.045,0,.2)
        elif k=='creakslow':x=T(1.5);p=np.cumsum(70+45*np.sin(2*np.pi*.6*x)+14*np.sin(2*np.pi*3.1*x))/SR;add(fx,bp(np.sign(np.sin(2*np.pi*p))*np.sin(np.pi*x/1.5),350,2400),t,.2,0,.6)
        elif k=='scream':sub(t,1.1);static(t,.35,.35);cluster(t,1.6,.85,(74,75,76.5,79,80.3,86),1);x=T(1.1);p=np.cumsum(900+500*np.exp(-x*3)+60*np.sin(2*np.pi*33*x))/SR;add(fx,np.tanh(2.5*np.sin(2*np.pi*p)+.8*rs.randn(len(x)))*np.exp(-x*3.4),t,.17,0,.5)
        elif k=='scratch':
            for q in range(4):x=T(.1);add(fx,bp(noise(.1),2500,8500)*np.sin(np.pi*x/.1),t+q*.105+rs.uniform(0,.02),.13,.25)
        elif k=='silence':a=int(t*SR);b=int((t+1.0)*SR);duck[a:b]=np.minimum(duck[a:b],np.concatenate([np.full(int(.7*SR),.06),np.linspace(.06,1,b-a-int(.7*SR))]))
# ---- bed ----
def pad(t,t2,ms,g,cut=500):
    d=t2-t;x=T(d);e=np.minimum(1,np.minimum(x/min(1.6,d/3),(d-x)/min(.9,d/3)))
    for m in ms:
        f=440*2**((m-69)/12)
        for c,p in((-.12,-.7),(.1,.7),(0,0)):add(mus,lp(((f*2**(c/12)*x+rs.rand())%1)*2-1,cut)*e*(1+.3*np.sin(2*np.pi*.17*x+p*3)),t,g/len(ms),p,.35)
def rise(t1,d,g):x=T(d);k=x/d;add(mus,(bp(noise(d),500,6000)*.5+.4*np.sin(2*np.pi*(90*x+170*x*x/d))+.25*np.sin(2*np.pi*(95*x+182*x*x/d)))*k**3*np.minimum(1,(d-x)/.012),t1-d,g,0,.4)
def box(t,ms,step=.42,g=.09):   # detuned music box
    for i,m in enumerate(ms):
        if m:f=440*2**((m-69+rs.uniform(-.12,.12))/12);x=T(2.2);add(mus,(np.sin(2*np.pi*f*x)+.4*np.sin(2*np.pi*f*3.01*x)*np.exp(-x*5)+.15*np.sin(2*np.pi*f*5.9*x)*np.exp(-x*11))*np.exp(-x*2.3),t+i*step,g,rs.uniform(-.5,.5),1.1)
A=lambda k:S[k]['t'];Z=lambda k:S[k]['end'];D=N/SR
x=T(D);air=lp(noise(D),160)*.5+.03*np.sign(np.sin(2*np.pi*60*x));add(mus,air,0,.1)
theme=(76,79,78,71,None,72,75,74)
box(.3,theme);pad(0,A('r1'),(33,40,45,46),.17);rise(A('broke')+.75,.9,.2)
pad(A('r1'),A('r2'),(33,45,48),.14);pad(A('r2'),A('three'),(31,43,46),.15);rise(A('isnot')-1.1,1.6,.13)
pad(A('isnot')-.6,A('r3'),(30,42,43,48),.2,700)
box(A('man')+.1,theme,.46,.085);pad(A('r3'),A('r4'),(33,40,46),.15);pad(A('r4'),A('am')-.4,(32,44,45),.17,560);rise(A('ifmoves')+.85,1.2,.15)
rise(A('gone')-.18,2.0,.3);pad(A('gone')-.1,A('off')+.8,(29,41,42,47),.24,900)
pad(A('off')+.9,A('back')-.8,(28,40,41),.13,260);rise(Z('else')+.25,2.2,.2)
pad(A('back'),A('counted'),(33,45,48),.14);pad(A('counted'),A('seven')-.05,(34,46,49),.15,600);rise(A('seven')-.03,1.6,.24)
pad(A('seven'),A('screen'),(30,42,43,49),.22,800);pad(A('screen'),A('smiled')-.05,(31,43,44,50),.2,900);rise(A('smiled')-.05,1.9,.34)
pad(A('hadnt')+.4,A('reading'),(28,40,41),.15,300)
box(A('reading')-.1,theme,.5,.085);pad(A('reading')-.2,D+.4,(33,40,45,46),.17)
# ---- mix ----
ir=rs.randn(int(2.6*SR),2)*np.exp(-T(2.6)*2.5)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=(mus+np.tanh(fx*1.4)/1.4*.75+rv*.45)*(1-.58*env)[:,None]*duck[:,None]*.5
v=np.tanh(v/nref*.17*1.5)/1.5;m=bed+v[:,None];n=int(.04*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
print('voice/bed dB',20*np.log10(np.sqrt(np.mean(v[env>.4]**2))/np.sqrt(np.mean(bed[env>.4]**2))))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/rules/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
