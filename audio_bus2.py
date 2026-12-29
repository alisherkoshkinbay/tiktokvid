# Sound for THE LAST BUS, realistic version (blizzard instead of rain): synth voices of audio.py (KEK), a music-box waltz, drones, bus and street noises, narration (voice/bus/n.mp3).
import subprocess
exec(open('audio.py').read().split('# ---------- score')[0].replace("k in('rain','wind'","k in('rain','wind','storm'").replace("loop(k,t,","loop('wind' if k=='storm' else k,t,").replace('out/info.json','out/bus2/info.json').replace('RandomState(7)','RandomState(33)'))
D=N/SR;hz=lambda m:440*2**((m-69)/12);A=lambda k:S[k][0];Z=lambda k:S[k][0]+S[k][1]
rd=lambda p:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
rms=lambda x:np.sqrt(np.mean(x[np.abs(x)>.02]**2))
raw=rd('voice/bus/n.mp3');nref=rms(raw);two=rd('voice/bus2/s.mp3');two=two*nref/rms(two);vo=np.zeros(N);Q={}
for s in info['seg']:
    Q[s['id']]=s;x=(two if s['file']=='s' else raw)[int(s['a']*SR):int((s['a']+s['d'])*SR)].copy();n=int(.012*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    i=int(s['t']*SR);x=x[:N-i];vo[i:i+len(x)]+=x
    if s['id'] in('dont','his','cant','isnt','him','waved'):add(wet,x,s['t'],.28)
def env(d,a,r):x=T(d);return np.minimum(1,np.minimum(x/a,(d-x)/r))
def tone(f,d,k):x=T(d);return np.sin(2*np.pi*f*x)*np.exp(-x*k)*np.minimum(1,x/.004)
def saw(f,d):x=T(d);p=np.cumsum(f*np.ones(len(x)))/SR;return (p%1)*2-1
def motor(t,d,f0,f1,g):x=T(d);f=np.linspace(f0,f1,len(x))*(1+.02*np.sin(2*np.pi*3.3*x));add(fx,(lp(saw(f,d)+.6*saw(f*.501,d),260)+.5*lp(noise(d)[:len(x)],160))*env(d,.12,.15),t,g)
def horn(t,d,g):add(fx,lp(saw(311,d)+saw(392,d)*.9,1900)*env(d,.03,.12),t,g,0,.5)
def siren(t,d,g):
    x=T(d);f=np.where(np.floor((x+t)*1.6)%2>0,660,495);p=np.cumsum(f)/SR;add(fx,lp(np.sin(2*np.pi*p)+.35*np.sin(6*np.pi*p),2400)*env(d,.15,.25),t,g,.3,.6)
def heart(t,g=.9):
    for q,k in((0,.85),(.2,.55)):x=T(.3);add(fx,np.sin(2*np.pi*(46*x+1.4*(1-np.exp(-x*30))))*np.exp(-x*14),t+q,k*g)
def box(t,m,g=.1,d=2):
    if t<D-.3:f=hz(m);add(mus,tone(f,d,3)+.35*tone(f*3.01,d,7)+.12*tone(f*5.4,d,12),t,g,rs.uniform(-.35,.35),.6)
prev=None
for s in info['shots']:
    t0,d=s['t0'],s['d']
    for dt,k in s['sfx']:
        t=t0+dt;L=d-dt
        if k=='engine':motor(t,L,44,40,.3)
        elif k=='rev':motor(t,L,42,78,.42)
        elif k=='bus':motor(t,L,52,52,.2);add(fx,lp(noise(L),420)*env(L,.05,.05),t,.1)
        elif k=='low':x=T(L);add(fx,(np.sin(2*np.pi*41*x)+.4*lp(noise(L)[:len(x)],140))*env(L,.05,.08),t,.3)
        elif k=='hum':x=T(L);add(fx,(np.sin(2*np.pi*100*x)+.5*np.sin(2*np.pi*200*x)+.25*np.sin(2*np.pi*400*x))*env(L,.03,.05),t,.06)
        elif k=='buzz':x=T(.4);add(fx,bp(np.sign(np.sin(2*np.pi*100*x)),700,5000)*(np.sin(2*np.pi*17*x)>-.2),t,.2)
        elif k=='off':add(fx,bp(noise(.08),500,4000)*np.exp(-T(.08)*60)+tone(90,.08,20),t,.8,0,.5);boom(t,.5)
        elif k=='hit':add(fx,tone(58,1.2,4)+.4*lp(noise(1.2),500)*np.exp(-T(1.2)*14),t,.7,0,.4)
        elif k=='horn':horn(t,min(L,.75),.26)
        elif k=='storm':
            x=T(L);y=np.arange(len(x))/SR+t;a=.5+.3*np.sin(y*1.1)+.2*np.sin(y*2.7+1);add(fx,(bp(noise(L)[:len(x)],500,1500)*a+.5*bp(noise(L)[:len(x)],2500,7000)*a*a)*env(L,.05,.05),t,.16,rs.uniform(-.3,.3))
        elif k=='run':
            x=T(.2)
            for q in range(5):add(fx,bp(noise(.05),900,5200)*np.exp(-T(.05)*70),t+q*.017+rs.uniform(0,.008),.3*(1-q*.13),rs.uniform(-.2,.2))
            add(fx,lp(noise(.2),420)*np.exp(-x*26),t,.55)
        elif k=='thump':add(fx,lp(noise(.3),700)*np.exp(-T(.3)*18)+tone(70,.3,14),t,.6)
        elif k=='tock':add(fx,tone(620,.12,45)+.6*bp(noise(.12),700,4000)*np.exp(-T(.12)*60),t,.4,.1,.3)
        elif k=='door':
            x=T(.6);add(fx,hp(noise(.6),2200)*np.exp(-x*6)*np.minimum(1,x/.02),t,.28,.2,.2);add(fx,tone(140,.25,18)+.6*bp(noise(.25),300,1800)*np.exp(-T(.25)*30),t+.38,.6,.2,.2)
        elif k=='brake':
            q=min(L,.75);x=T(q);p=np.cumsum(2300-500*x/q+30*np.sin(2*np.pi*37*x))/SR;add(fx,(np.sin(2*np.pi*p)+.5*np.sin(4.02*np.pi*p))*env(q,.05,.2),t,.09,0,.5)
        elif k=='drip':add(fx,np.sin(2*np.pi*(900*T(.12)+2600*T(.12)**2))*np.exp(-T(.12)*30),t,.2,.3,.8)
        elif k=='heart':heart(t)
        elif k=='rise1':riser(t,L,.22)
        elif k=='siren':siren(t,L,.075 if t0<A('eyes') else .05)
        elif k=='crash':boom(t,1.2);add(fx,lp(noise(.9),2600)*np.exp(-T(.9)*9),t,.9,0,.7)
        elif k=='warm':
            for i,m in enumerate((69,73,76)):box(t+i*.12,m,.09,2.4)
        elif k=='ding':
            for q in(0,.32):add(fx,tone(1318 if q==0 else 1046,1.6,3.4)+.3*tone(2640,1.6,7),t+q,.32,0,.7)
        elif k=='click':add(fx,bp(noise(.04),900,5000)*np.exp(-T(.04)*110),t,.5)
        elif k=='gasp':x=T(.5);add(fx,bp(noise(.5),700,3600)*np.sin(np.pi*x/.5)**1.5,t,.28)
        elif k=='sting':
            for i,m in enumerate((61,62,67,68,73)):x=T(1.9);add(mus,bp(saw(hz(m)*(1+.006*np.sin(2*np.pi*6*x)),1.9),400,4800)*np.exp(-x*1.2)*np.minimum(1,x/.01),t,.075,(i-2)*.3,.6)
# ---- score: broken music-box waltz over cold pads (A minor) ----
TUNE=(69,76,72,68,76,71,69,76,72,65,72,69,64,71,68,69,72,76)
def waltz(a,b,step=.34,g=.085,det=0):
    for i,t in enumerate(np.arange(a,b-.1,step)):box(t,TUNE[i%18]+(0 if i%3 else -12)+det*rs.uniform(-1,1),g*(1.25 if i%3==0 else .8))
def beat(a,b,q,g=.5):
    for i,t in enumerate(np.arange(a,b-.05,q)):drum(t,g if i%2==0 else g*.6,48 if i%4==0 else 60,.5)
pad(0,[33,40,45,52],Z('hook'),.15);waltz(.1,Z('made'),.34,.09)
pad(A('run'),[33,45,48,52],Z('made')-A('run'),.12)
for i,t in enumerate(np.arange(A('run'),A('made')+1.4,.24)):strum(t,[45,45+(0,3,7,8)[i//4%4]],.16,d=.35)
pad(A('six'),[33,40,46,51],Z('blinked')-A('six')+.2,.15);waltz(A('six')+.6,Z('blinked'),.68,.06,.25)
pad(A('first'),[32,39,44,51],Z('gotoff')-A('first'),.13)
pad(A('five'),[33,39,45],Z('four')-A('five'),.13);riser(A('five')+.05,1.05,.18);riser(A('four')+.02,.98,.18)
pad(A('lean'),[33,40,44,51],Z('looked')-A('lean'),.14);bow(A('lean')+.2,69,1.7,.07);bow(A('lean')+1.9,68,1.5,.08,69);bow(A('looked'),75,1.3,.08,68)
pad(A('glass'),[29,36,41,44,51],Z('his')-A('glass'),.2);waltz(A('glass')+.9,Z('his'),.5,.06,.4)
beat(A('ran'),Z('shout'),.225,.7);pad(A('ran'),[33,40,45],2.8,.13);riser(A('ran'),2.7,.2)
pad(A('back'),[26,33,38,39],3.1,.22)
beat(A('lights'),Z('hispack'),.6,.45);pad(A('lights'),[33,40,48,52],Z('hispack')-A('lights'),.16)
for q,m,d in((.2,64,2.2),(2.7,65,1.6),(4.4,69,2.1),(6.7,68,1.4)):bow(A('lights')+q,m,d,.11)
beat(A('caught'),A('him')+1.65,.3,.6);pad(A('caught'),[29,41,48,53],Z('caught')-A('caught')+1.6,.17);bow(A('caught')+.1,72,2.1,.13);bow(A('him')+.05,76,1.6,.14,72);riser(A('him')+.1,1.6,.34)
pad(A('hand')+.1,[45,52,57,61,64],Z('exit')-A('hand'),.13)
for i,m in enumerate((69,73,76,81,80,76,73,76,78,76,73,69)):box(A('hand')+.5+i*.52,m,.085,2.4)
for q,m,d in((.5,61,2.2),(2.8,64,2.4),(5.3,69,2.0)):bow(A('hand')+q,m,d,.1)
pad(A('eyes')+.2,[45,52,57,61],Z('alive')-A('eyes')-.2,.13);bow(A('eyes')+.6,64,1.6,.1);bow(A('alive')+.2,69,2.2,.12,64)
pad(A('road'),[33,40,45,48],Z('road')-A('road'),.14);waltz(A('road')+.3,A('driver')+2.9,.42,.07)
pad(A('driver'),[33,39,45,46],2.9,.17);pad(A('driver')+2.95,[26,33,34,39,45],1.9,.26)
# ---- mix ----
ir=rs.randn(int(2.4*SR),2)*np.exp(-T(2.4)*2.8)[:,None];ir=np.stack([hp(lp(ir[:,i],4200),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);en=lp(np.abs(v),5,1);en=np.clip(en/(np.percentile(en[en>1e-4],85)+1e-9),0,1)
bed=mus*.95+fx*.85+rv*.6;bed=np.tanh(bed/np.percentile(np.abs(bed),99.6)*.8)*.46*(1-.7*en)[:,None]
g=np.ones(N);a=int((Z('him')-.45)*SR);b=int((A('hand')+.1)*SR);g[a:b]=.18   # near silence after the impact
a=int((A('driver')+4.86)*SR);g[a:]=.1;bed*=lp(g,30,1)[:,None]
v=np.tanh(v/nref*.2*1.5)/1.5;m=bed+v[:,None];n=int(.1*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
sp=en>.4;print('voice/bed dB',round(20*np.log10(np.sqrt(np.mean(v[sp]**2))/np.sqrt(np.mean(bed[sp]**2))),1))
m=np.tanh(m*1.3)/1.3;wavfile.write('out/bus2/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
