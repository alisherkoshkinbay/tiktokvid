# Sound for THE BOTTOM: narration (voice/ocean/n.mp3) plus a synthesised underwater score that sinks in pitch with depth.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/ocean/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(5)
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
src=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/ocean/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(src[np.abs(src)>.02]**2));S={}
for s in I['seg']:
    S[s['id']]=s;x=src[int(s['a']*SR):int((s['a']+s['d'])*SR)].copy();n=int(.015*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    if s['id'] in('dark','alive','alone','window','bottom','bag'):add(wet,x,s['t'],.22)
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
_pk=next(w[0] for w in S['everest']['words'] if w[1]=='its');A=lambda k:_pk if k=='peak' else S[k]['t'];Z=lambda k:S[k]['end'];D=N/SR;ST={s['id']:s['t'] for s in I['st']};ids=[s['id'] for s in I['st']];FALL=I['fall']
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
# falls: rushing water between stations, landing thump
for k in ids[1:]:
    t=ST[k]-FALL;x=T(FALL+.3);e=np.sin(np.pi*np.minimum(1,x/(FALL+.3)))**1.5;add(fx,(lp(noise(FALL+.3),420)*1.5+.4*bp(noise(FALL+.3),500,2600))*e,t,.42);bub(t,FALL,9,.12);sub(ST[k]-.05,.6 if k!='d10900' else 1.1,38 if k!='d10900' else 30)
# surface: waves and gulls-free wind until the first fall
x=T(ST['d40']-.6);add(fx,(lp(noise(len(x)/SR+.01)[:len(x)],700)*(.6+.4*np.sin(2*np.pi*.35*x))+.12*bp(noise(len(x)/SR+.01)[:len(x)],1500,5000))*np.minimum(1,np.minimum(x/.1,(x[-1]-x)/.8)),0,.17)
for t in np.arange(.4,D-14,2.9):bub(t,.7,6 if t<ST['d3800'] else 3,.07);
for t in np.arange(1.0,ST['d1000'],3.4):x=T(1.2);add(fx,bp(noise(1.2),500,1900)*np.sin(np.pi*x/1.2)**2,t,.07)   # regulator breath
sub(0,.8);ping(A('d200')-.2,.13)
x=T(3.0);p=np.cumsum(190+110*np.sin(2*np.pi*.28*x+.4)+6*np.sin(2*np.pi*5*x))/SR;add(fx,(np.sin(2*np.pi*p)+.4*np.sin(4*np.pi*p))*np.sin(np.pi*x/3)**2,ST['d200']+.1,.12,-.4,1.2)
for i in range(13):add(fx,tone(1500+i*45,.05,60),A('up')+.12+i*.13,.13,.2,.2)
add(fx,bp(noise(.05),900,6000)*np.exp(-T(.05)*110),A('dark')-.05,.9,0,.4);x=T(1);add(fx,np.sin(2*np.pi*(300*x-140*x*x))*np.exp(-x*2.8),A('dark')-.03,.14,0,.5)
for q in(.1,.95):heart(A('dark')+q,.8)
for i,m in enumerate((88,83,86)):add(mus,tone(440*2**((m-69)/12),2.6,1.5),A('lights')+i*.5,.07,.4,1.2)
cluster(A('alive')-.02,1.7,.42,(56,57,62.5,68,69.2));sub(A('alive')-.02,1.0);groan(A('alive')+.1,1.3,.3,74)
add(fx,bp(noise(.12),700,4200)*np.exp(-T(.12)*40)+1.3*tone(95,.12,20),A('alive')+1.33,1.2,0,.4);sub(A('alive')+1.33,.8)
groan(A('titanic')-.7,2.8,.34,52);groan(A('third')+.5,2.2,.2,66)
for i,m in enumerate((76,79,83,81)):add(mus,tone(440*2**((m-69)/12),2.2,2),A('fish')+i*.42,.05,.2,1.0)
heart(A('alone')-.1,.9);heart(A('alone')+.8,.9)
x=T(1.3);add(fx,lp(noise(1.3),190)*np.sin(np.pi*x/1.3)*1.6+.5*np.sin(2*np.pi*(38*x+14*x*x))*np.sin(np.pi*x/1.3),A('everest')-.1,.55,0,.3);ping(A('peak')+.15,.12,1500)
ping(A('y1960'),.13,820);groan(A('window')-.7,1.6,.36,58)
tc=A('window')+.75;glass(tc,.95);sub(tc,1.1);cluster(tc,2.0,.35,(61,62,67.4,68));groan(tc+.5,1.7,.3,48);glass(tc+.85,.28)
for t in np.arange(A('press')-.1,A('nothing')-.3,1.05):heart(t,.8)
groan(A('press')+.4,2.6,.16,44)
a=int((A('bag')-1.0)*SR);b=int((A('bag')-.05)*SR);duck[a:b]=.12;duck[b:b+int(.1*SR)]=np.linspace(.12,1,int(.1*SR))
sub(A('bag')-.03,1.1,31,3)
x=T(1.1);add(fx,bp(noise(1.1),2500,9000)*np.clip(lp(noise(1.1),24)*9,0,1)*np.sin(np.pi*x/1.1),A('bag')+.95,.2,.2,.3)   # crinkle
# ---- score: the root drops at every station ----
def pad(t,t2,ms,g,cut=500):
    d=t2-t;x=T(d);e=np.minimum(1,np.minimum(x/min(1.6,d/3),(d-x)/min(.9,d/3)))
    for m in ms:
        f=440*2**((m-69)/12)
        for c,p in((-.12,-.7),(.1,.7),(0,0)):add(mus,lp(((f*2**(c/12)*x+rs.rand())%1)*2-1,cut)*e*(1+.3*np.sin(2*np.pi*.17*x+p*3)),t,g/len(ms),p,.35)
def rise(t1,d,g):x=T(d);k=x/d;add(mus,(bp(noise(d),500,6000)*.5+.4*np.sin(2*np.pi*(90*x+170*x*x/d))+.25*np.sin(2*np.pi*(95*x+182*x*x/d)))*k**3*np.minimum(1,(d-x)/.012),t1-d,g,0,.4)
x=T(D);add(mus,lp(noise(D),110)*.9,0,.1)
roots=(45,43,41,40,33,36,34,31,30,28);ch=((0,7,12,16),(0,7,12,15),(0,7,12,15),(0,5,12,15),(0,1,12),(0,7,8,15),(0,7,11,15),(0,7,12,14),(0,1,6,12),(0,7,12))
for i,k in enumerate(ids):
    a=ST[k]-.5 if i else 0;b=(ST[ids[i+1]]-.3) if i<len(ids)-1 else A('found')-.2;pad(a,b,[roots[i]+c for c in ch[i]],.2 if i<8 else .24,max(330,1000-85*i))
    if i:rise(ST[k]-.03,1.3,.13)
pad(A('found')-.3,A('bag')-.7,(28,40,41,47),.2,420);pad(A('bag')-.05,D+.3,(33,45,48,52,59),.26,900)
for i,m in enumerate((76,72,71,64)):add(mus,tone(440*2**((m-69)/12),2.8,1.4),A('bag')+.5+i*.55,.08,.1,1.2)
def pulse(a,b,bpm,m,g):
    t=a;n=0
    while t<b:x=T(.28);f=440*2**((m-69)/12);add(mus,lp(((f*x)%1)*2-1,420)*np.exp(-x*12),t,g*(1 if n%4==0 else .55));t+=30/bpm;n+=1
pulse(ST['d332'],ST['d1000']-FALL,104,40,.15);pulse(ST['d3800']+.2,ST['d8300']-FALL,112,36,.17);pulse(ST['d8800'],tc-1.0,124,31,.18);pulse(tc+1.0,ST['d10900']-.4,138,30,.22)
# ---- mix ----
ir=rs.randn(int(2.6*SR),2)*np.exp(-T(2.6)*2.5)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=(mus+np.tanh(fx*1.4)/1.4*.72+rv*.5)*(1-.58*env)[:,None]*duck[:,None]*.5
v=np.tanh(v/nref*.17*1.5)/1.5;m=bed+v[:,None];n=int(.5*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
print('voice/bed dB',20*np.log10(np.sqrt(np.mean(v[env>.4]**2))/np.sqrt(np.mean(bed[env>.4]**2))))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/ocean/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
