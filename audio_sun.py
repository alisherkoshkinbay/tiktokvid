# Sound for THE SUN IS GONE: narration (voice/sun/n.mp3) plus a synthesised score: a warm music box that dies with the light, then cold drones.
import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=44100;I=json.load(open('out/sun/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(5)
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
src=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/sun/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(src[np.abs(src)>.02]**2));S={}
for s in I['seg']:
    S[s['id']]=s;x=src[int(s['a']*SR):int((s['a']+s['d'])*SR)].copy();n=int(.015*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    if s['id'] in('dark','ghost','into','snow','alive','know'):add(wet,x,s['t'],.22)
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
A=lambda k:S[k]['t'];Z=lambda k:S[k]['end'];D=N/SR;C=dict(I['cuts']);DARK=I['dark'];POP=I['pop']
wd=lambda k,w:next(q[0] for q in S[k]['words'] if q[1].lower().startswith(w))
hz=lambda m:440*2**((m-69)/12)
def box(t,m,g=.12,d=1.9):f=hz(m);add(mus,tone(f,d,3.2)+.35*tone(f*3.01,d,7)+.12*tone(f*5.4,d,12),t,g,rs.uniform(-.3,.3),.6)
def tick(t,g=.3,f=2600):add(fx,tone(f,.05,90)+.4*tone(f*.5,.05,70),t,g,.15,.2)
def bird(t,p):
    for i in range(rs.randint(2,5)):x=T(.09);f=rs.uniform(2700,3900);add(fx,np.sin(2*np.pi*(f*x+900*np.sin(2*np.pi*16*x)/16))*np.sin(np.pi*x/.09),t+i*.13,.05,p,.3)
def heart(t,g=1):
    for q,k in((0,.85),(.22,.55)):x=T(.3);add(fx,np.sin(2*np.pi*(44*x+1.4*(1-np.exp(-x*30))))*np.exp(-x*14),t+q,k*g)
def wind(a,b,g,lo=300,hi=1100):
    d=b-a;x=T(d);n=noise(d);l=.5+.5*np.sin(2*np.pi*.23*x+rs.rand()*6)*np.sin(2*np.pi*.11*x+1);add(fx,(bp(n,lo,hi)*l+.5*bp(n,lo*.4,lo))*np.minimum(1,np.minimum(x/.5,(d-x)/.5)),a,g,rs.uniform(-.2,.2),.15)
def chirpdown(t,d,f0,f1,g):x=T(d);add(fx,np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**(x/d))/SR)*np.minimum(1,x/.01)*np.minimum(1,(d-x)/.05),t,g,0,.5)
def day(a,b,birds=True):   # sunny street: air, birds, a creaking swing
    d=b-a;x=T(d);add(fx,bp(noise(d),400,2400)*np.minimum(1,np.minimum(x/.08,(d-x)/.02)),a,.035)
    if birds:
        for t in np.arange(a+.15,b-.5,.62):bird(t+rs.uniform(0,.25),rs.uniform(-.8,.8))
    for t in np.arange(a+.3,b-.4,1.31):x=T(.22);add(fx,np.sin(2*np.pi*(520*x+130*x*x))*np.sin(np.pi*x/.22)*(np.sin(2*np.pi*61*x)>0),t,.03,-.5,.2)
# hook: the sun hums, then is switched off
x=T(POP);add(fx,(np.tanh(2*np.sin(2*np.pi*55*x)+np.sin(2*np.pi*82.5*x))+.5*lp(noise(POP)[:len(x)],500))*np.minimum(1,x/.03)*(.7+.5*x/POP),0,.3)
add(fx,hp(noise(.3),900)*np.exp(-T(.3)*28)+1.2*tone(110,.3,14),POP,1.0,0,.6);sub(POP,1.2,36,3);chirpdown(POP,.7,900,60,.35)
heart(POP+1.1,.7);heart(POP+2.0,.7)
day(C['town'],C['light']-.02);day(C['ghost'],DARK)
tune=(76,79,84,83,79,76,74,76, 72,76,79,77,76,74,72,67)
for i,t in enumerate(np.arange(C['town'],A('three')-.3,.3)):
    k=(t-C['town'])/(A('three')-C['town']);box(t,tune[i%16]-(.0 if t<A('ghost') else .35*(i%2)),.12 if t<C['light'] or t>C['ghost'] else .07)
for t in np.arange(A('nobody'),A('three')-.25,.5):tick(t,.1+.12*(t/A('three')))
x=T(Z('because')-A('because'));add(fx,bp(noise(len(x)/SR+.01)[:len(x)],700,3800)*np.sin(np.pi*x/x[-1])**1.2,A('because'),.16,.3)
for k,f in(('three',660),('two',660),('one',660)):tick(A(k),.9,f*2);add(fx,tone(f,.5,8),A(k),.35,0,.5);heart(A(k)+.45,.9)
a=int((DARK-.12)*SR);b=int(DARK*SR);duck[a:b]=.05   # breath of silence, then the lights go out
sub(DARK,1.4,30,3.4);add(fx,lp(noise(.5),1500)*np.exp(-T(.5)*18),DARK,1.1,0,.9);cluster(DARK+.02,2.0,.26,(49,50,56,57.4,62))
for q in(.62,.82):add(fx,bp(noise(.06),1500,6000)*np.exp(-T(.06)*80),DARK+q,.4,.1,.3)
x=T(1.5);add(fx,(np.sin(2*np.pi*120*x)*.5+.3*np.sin(2*np.pi*240*x))*np.minimum(1,x/.1)*np.minimum(1,(1.5-x)/.3),DARK+.82,.06,.1)
for q in(.9,1.15,1.7,1.95):x=T(.13);add(fx,bp((np.sin(2*np.pi*(430*x-700*x*x))>0)*2-1.,400,2400)*np.exp(-x*22),DARK+q,.22,.5,.9)   # the dog barks
g=wd('goes','goes');chirpdown(g,.45,700,90,.3);sub(g+.3,.8)
P=[A('then')+.55+(Z('planets')+.15-.35-A('then')-.55)*i/3 for i in range(4)]
for t,m in zip(P,(79,76,71,64)):add(mus,tone(hz(m),2.4,1.6),t-.05,.2,.1,1.1);add(fx,bp(noise(.05),900,5000)*np.exp(-T(.05)*90),t,.45,0,.5)
add(fx,sum(tone(f,1.6,5) for f in(196,233,311)),A('hold')+.02,.3,0,.7);sub(A('hold'),1.0)      # the string snaps
t=A('line')-.12;x=T(2.2);add(fx,bp(noise(2.2),200,2600)*np.sin(np.pi*x/2.2)**2,t,.3,.5,.4);t=S['line']['words'];ts=next(q[0] for q in t if q[1]=='at')-.1
d=C['week']-ts;x=T(d);add(fx,(lp(noise(d),900)*1.2+.5*np.sin(2*np.pi*(48*x+5*np.sin(2*np.pi*.7*x))))*np.minimum(1,x/.06)*np.minimum(1,(d-x)/.9),ts,.42,0,.2);sub(ts,.9)
wind(C['week'],C['ocean'],.34);wind(C['ocean'],C['year'],.22,200,800);wind(C['year'],C['air'],.42,350,1500);wind(C['air'],C['vent']-.3,.1,900,3000)
for t in np.arange(C['ocean']+.5,C['year']-.2,.42):knock(t+rs.uniform(0,.2),.3,rs.uniform(60,130));add(fx,bp(noise(.3),900,5200)*np.exp(-T(.3)*16)*(rs.rand(int(.3*SR))>.7),t,.7,rs.uniform(-.5,.5),.4)
for k in('week','month','year','air'):sub(C[{'week':'week','month':'ocean','year':'year','air':'air'}[k]]+.05,.7)
add(fx,bp(noise(.05),900,6000)*np.exp(-T(.05)*110),A('y3')+.5,.5,.3,.4)
for i,t in enumerate(np.arange(A('air')+.3,C['vent']-.4,.21)):add(mus,tone(hz(rs.choice((84,86,88,91,95,96))),2.0,2.4),t,.035,rs.uniform(-.8,.8),1.2)
a,b=C['vent'],A('alive');d=b-a;x=T(d);add(fx,lp(noise(d),500)*np.sin(np.pi*x/d)*1.5,a,.4,0,.2);sub(next(q[0] for q in S['deep']['words'] if q[1]=='beside'),.8)
d=C['end']-b+.6;x=T(d);add(fx,(lp(noise(d),220)*1.6+.3*bp(noise(d),200,700)*(.5+.5*np.sin(2*np.pi*3.1*x)))*np.minimum(1,x/.4)*np.minimum(1,(d-x)/.05),b-.6,.3)
for t in np.arange(b-.4,C['end']-.2,.16):x=T(.06);f=rs.uniform(400,900);add(fx,np.sin(2*np.pi*(f*x+f*4*x*x))*np.sin(np.pi*x/.06),t,.1,rs.uniform(-.7,.7),.3)
day(C['end'],D)
for i,t in enumerate(np.arange(C['end'],D-.2,.42)):box(t,tune[i%16]-.5*(t>A('if')),.1,2.4)
for t in np.arange(A('if'),D-.1,1.0):heart(t,.55+.35*(t-A('if'))/(D-A('if')));tick(t+.5,.3)
def pad(t,t2,ms,g,cut=500):
    d=t2-t;x=T(d);e=np.minimum(1,np.minimum(x/min(1.6,d/3),(d-x)/min(.9,d/3)))
    for m in ms:
        f=440*2**((m-69)/12)
        for c,p in((-.12,-.7),(.1,.7),(0,0)):add(mus,lp(((f*2**(c/12)*x+rs.rand())%1)*2-1,cut)*e*(1+.3*np.sin(2*np.pi*.17*x+p*3)),t,g/len(ms),p,.35)
def rise(t1,d,g):x=T(d);k=x/d;add(mus,(bp(noise(d),500,6000)*.5+.4*np.sin(2*np.pi*(90*x+170*x*x/d))+.25*np.sin(2*np.pi*(95*x+182*x*x/d)))*k**3*np.minimum(1,(d-x)/.012),t1-d,g,0,.4)
pad(POP+.2,C['town'],(33,40,45,52),.2,520);pad(C['town'],C['light'],(48,55,60,64,67),.13,1400);pad(C['light'],C['ghost'],(45,52,57,60),.16,900);pad(C['ghost'],A('three')-.2,(48,55,60,63.6),.14,1100);pad(A('three')-.1,DARK-.1,(40,41,47,52),.2,1300)
rise(DARK-.13,2.2,.24)
for a,b,ms,g,cut in((DARK+.1,C['moon'],(33,40,45,48),.2,480),(C['moon'],C['planet'],(33,40,48,52),.2,560),(C['planet'],C['fly'],(29,41,48,53,57),.2,620),(C['fly'],C['week'],(31,38,43,46,50),.24,800),(C['week'],C['ocean'],(33,40,45,48,52),.21,700),(C['ocean'],C['year'],(32,39,44,48,51),.21,620),(C['year'],C['air'],(30,37,42,45,49),.23,560),(C['air'],C['vent'],(29,41,48,52,57),.2,900),(C['vent'],A('alive')-.1,(28,35,40),.22,360),(A('alive')-.1,C['end'],(33,45,52,57,61,64),.22,1100),(C['end'],A('if'),(48,55,60,64),.1,1000),(A('if'),D,(41,47,48,53),.2,900)):pad(a,b,ms,g,cut)
for k in('fly','week','ocean','year','air','end'):rise(C[k],.9,.12)
rise(D-.02,2.6,.3)
def pulse(a,b,bpm,m,g):
    t=a;n=0
    while t<b:x=T(.28);f=hz(m);add(mus,lp(((f*x)%1)*2-1,420)*np.exp(-x*12),t,g*(1 if n%4==0 else .55));t+=30/bpm;n+=1
pulse(C['light'],A('three')-.3,100,33,.14);pulse(C['fly'],C['week']-.6,132,31,.2);pulse(C['week'],C['air'],112,33,.17)
# ---- mix ----
ir=rs.randn(int(2.6*SR),2)*np.exp(-T(2.6)*2.5)[:,None];ir=np.stack([hp(lp(ir[:,i],3800),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=(mus+np.tanh(fx*1.4)/1.4*.72+rv*.5)*(1-.58*env)[:,None]*duck[:,None]*.5
v=np.tanh(v/nref*.17*1.5)/1.5;m=bed+v[:,None];n=int(.12*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
print('voice/bed dB',20*np.log10(np.sqrt(np.mean(v[env>.4]**2))/np.sqrt(np.mean(bed[env>.4]**2))))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/sun/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
