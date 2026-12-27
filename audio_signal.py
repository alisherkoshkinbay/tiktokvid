# Sound for SIGNAL 13: narration (voice/ep1/*.mp3) + fully synthesised score and effects.
import json,os,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
EP=os.environ.get('EP','signal');VD='voice/ep'+(EP[6:] or '1');SR=44100;I=json.load(open(f'out/{EP}/info.json'));N=int(SR*I['frames']/I['fps']);rs=np.random.RandomState(3)
mus=np.zeros((N,2));fx=np.zeros((N,2));wet=np.zeros((N,2));vo=np.zeros(N)
T=lambda d:np.arange(int(d*SR))/SR
noise=lambda d:rs.randn(int(d*SR))
F=lambda x,f,k,o=2:sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
lp=lambda x,f,o=2:F(x,f,'low',o);hp=lambda x,f,o=2:F(x,f,'high',o);bp=lambda x,a,b,o=2:F(x,[a,b],'band',o)
def add(b,x,t,g=1,pan=0,rev=0):
    i=int(t*SR);x=x[:max(0,N-i)]
    if i<0 or not len(x):return
    y=np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],1)*1.41*g;b[i:i+len(x)]+=y
    if rev:wet[i:i+len(x)]+=y*rev
dec=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{VD}/{f}.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
src={k:dec(k) for k in{s['file'] for s in I['seg']}}
nref=np.sqrt(np.mean(src['n'][np.abs(src['n'])>.02]**2))
for k in src:src[k]=src[k]*nref/np.sqrt(np.mean(src[k][np.abs(src[k])>.02]**2))
def fade(x,a=.012):
    n=int(a*SR);x=x.copy();x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);return x
seg={}
for s in I['seg']:
    a=int(max(0,s['a']-.0)*SR);x=fade(src[s['file']][a:a+int(s['d']*SR)]);seg[s['id']]=s
    if s.get('radio') or s['id'] in('whisper','ai'):  # through a radio
        r=np.sqrt(np.mean(x**2));y=bp(x,420,2900);y=np.tanh(y/np.std(y)*1.3);y=bp(y,380,3200);y=y/np.std(y)*r*(1.05 if s['file']=='ai' else 1.25)
        d=int(.11*SR);z=np.zeros(len(y)+3*d)
        for k,g in enumerate((1,.32,.14)):z[k*d:k*d+len(y)]+=y*g
        if s['file']=='n':z[:len(y)]+=.12*r*bp(noise(len(y)/SR+.01)[:len(y)],700,5000)
        x=z
    elif s['id'] in('cole','outside','mine'):add(wet,x,s['t'],.16)
    i=int(s['t']*SR);x=x[:N-i];vo[i:i+len(x)]+=x
# ---- effects ----
def tone(f,d,k=6):x=T(d);return np.sin(2*np.pi*f*x)*np.exp(-x*k)*np.minimum(1,x/.004)
def static(t,d,g):
    x=noise(d);l=np.abs(lp(noise(d),14));l/=l.max();y=bp(x,800,7000)*(.25+l)+(rs.rand(len(x))<.0012)*rs.randn(len(x))*3;y*=np.minimum(1,np.minimum(T(d)/.02,(d-T(d))/.06));add(fx,y,t,g,.1)
def sub(t,g=.8,f=36,d=2.2):x=T(d);add(fx,np.tanh(1.8*np.sin(2*np.pi*(f*x+4*(1-np.exp(-x*11))))*np.exp(-x*2.1))+.25*lp(noise(d),260)*np.exp(-x*6),t,g,0,.2)
def hit(t,g=.5):
    sub(t,g*.9);x=T(2.4)
    for f in(110,116.5,164.8,233.1):add(fx,lp(((f*x+rs.rand())%1)*2-1,1500)*np.exp(-x*2.6)*np.minimum(1,x/.004),t,g*.13,rs.uniform(-.5,.5),.6)
def wind(t,d,g=.2):
    x=T(d);e=np.minimum(1,np.minimum(x/.2,(d-x)/.2))
    for p in(-.7,.7):
        l=lp(noise(d+.5),.9,1)[-len(x):];l/=np.abs(l).max()+1e-9;add(fx,(bp(noise(d),180,650)*(.6+.4*l)+.35*bp(noise(d),900,2600)*(.4+.6*np.abs(l)))*e,t,g,p)
shots=I['shots']
i=0
while i<len(shots):   # wind runs unbroken across consecutive storm shots
    if shots[i]['set'] in('storm','prints','ship','gate') and shots[i]['scr']!='end':
        j=i
        while j+1<len(shots) and shots[j+1]['set'] in('storm','prints','ship','gate') and shots[j+1]['scr']!='end':j+=1
        wind(shots[i]['t0'],shots[j]['t0']+shots[j]['d']-shots[i]['t0'],.34);i=j
    elif shots[i]['set']=='desert':wind(shots[i]['t0'],shots[i]['d'],.07)
    elif shots[i]['set'] in('room','lock','pit') and not shots[i]['scr']:
        d=shots[i]['d'];x=T(d);add(fx,(np.sin(2*np.pi*60*x)+.4*np.sin(2*np.pi*120.4*x)+.5*lp(noise(d),200))*np.minimum(1,np.minimum(x/.05,(d-x)/.05)),shots[i]['t0'],.035)
    i+=1
for s in shots:
    for dt,k in s['sfx']:
        t=s['t0']+dt
        if k=='step':x=T(.22);add(fx,(lp(noise(.22),500)*np.exp(-x*26)+.35*bp(noise(.22),1500,5000)*np.exp(-x*34))*np.minimum(1,x/.006),t,.42 if s['set']!='lock' else .7,rs.uniform(-.15,.15),.15 if s['set']!='lock' else .6)
        elif k=='breath':
            for q,f in((.1,900),(1.15,600)):x=T(.85);add(fx,bp(noise(.85),f*.6,f*2.6)*np.sin(np.pi*x/.85)**2,t+q,.16)
        elif k=='heart':
            for q,g in((0,.75),(.21,.5)):x=T(.3);add(fx,np.sin(2*np.pi*(46*x+1.4*(1-np.exp(-x*30))))*np.exp(-x*14),t+q,g)
        elif k=='static':static(t,min(.5,max(.3,s['d']-dt)),.14)
        elif k=='staticburst':static(t,.55,.3)
        elif k=='tick':add(fx,tone(2100,.06,70),t,.3,0,.3);add(fx,tone(1050,.05,60),t,.2)
        elif k=='powerdown':x=T(.8);add(fx,np.sin(2*np.pi*(420*x-240*x*x))*np.exp(-x*2.5),t,.22,0,.4);sub(t+.05,.5)
        elif k in('hit',):hit(t)
        elif k=='boom':sub(t,.95);hit(t,.28)
        elif k=='boomlow':sub(t,.7)
        elif k=='scan':
            for q in np.arange(0,1.05,.07):add(fx,tone(700+900*q,.05,40),t+q,.12)
        elif k=='ping':add(fx,tone(1320,1.6,3.2)+.4*tone(2640,1.6,5),t,.2,.2,.9)
        elif k=='thunder':x=T(2.6);add(fx,lp(noise(2.6),240)*np.exp(-x*1.7)*(1+.7*np.sin(2*np.pi*7*x+2*np.sin(9*x)))+.5*bp(noise(2.6),500,4000)*np.exp(-x*13),t,.75,-.2,.3)
        elif k=='metal':
            for f in(173,291,452,688):add(fx,tone(f,2.2,1.9),t,.05,rs.uniform(-.5,.5),1)
        elif k=='creak':x=T(1.2);p=np.cumsum(90+60*np.sin(2*np.pi*.8*x)+25*lp(noise(1.2),12)/.02)/SR;add(fx,bp(np.sign(np.sin(2*np.pi*p))*np.sin(np.pi*x/1.2),300,1800),t,.09,-.3,.8)
        elif k=='wipe':x=T(.42);add(fx,bp(noise(.42),900,4200)*np.sin(np.pi*x/.42)**1.5,t-.02,.3)
        elif k=='beep':add(fx,tone(988,.22,3)*(T(.22)<.17),t,.2,0,.3)
        elif k=='knock':x=T(.7);add(fx,1.3*np.sin(2*np.pi*(88*x+2*(1-np.exp(-x*40))))*np.exp(-x*13)+.5*lp(noise(.7),900)*np.exp(-x*38)+.2*tone(310,.7,9)+.12*tone(523,.7,11),t,1.0,0,.55)
        elif k=='thudmetal':x=T(.6);add(fx,np.sin(2*np.pi*70*x)*np.exp(-x*10)+.2*tone(240,.6,8)+.4*lp(noise(.6),700)*np.exp(-x*25),t,.6,0,.4)
        elif k=='key':add(fx,tone(1180,.1,20),t,.22,.1,.2)
        elif k=='denied':
            for q in(0,.2):x=T(.17);add(fx,lp(np.sign(np.sin(2*np.pi*155*x)),1800)*np.minimum(1,(.17-x)/.01),t+q,.17,0,.3)
        elif k=='click':add(fx,bp(noise(.04),1500,6000)*np.exp(-T(.04)*130),t,.8)
        elif k=='lightsw':add(fx,bp(noise(.05),800,5000)*np.exp(-T(.05)*90),t,.9,0,.5);x=T(1.4);add(fx,lp(np.sign(np.sin(2*np.pi*100*x)),900)*np.exp(-x*2.5),t,.05,0,.3)
        elif k=='gasp':x=T(.45);add(fx,bp(noise(.45),700,3200)*(x/.45)**1.2*np.minimum(1,(.45-x)/.05),t,.3,0,.3)
        elif k=='rise2':x=T(.7);add(fx,bp(noise(.7),500,5000)*(x/.7)**3*np.minimum(1,(.7-x)/.02),t,.22,0,.5)
        elif k=='scratch':x=T(.17);add(fx,bp(noise(.17),2200,8000)*np.sin(np.pi*x/.17)*(.6+.4*np.sign(np.sin(2*np.pi*90*x))),t,.3,rs.uniform(-.4,.4),.3)
        elif k=='door':x=T(1.0);add(fx,hp(noise(1),1500)*np.exp(-x*5)+.5*np.sin(2*np.pi*(70*x+30*x*x))*np.sin(np.pi*x),t,.35,0,.5);sub(t+.8,.6)
        elif k=='alarm':
            for q in range(4):x=T(.36);add(fx,lp(np.sign(np.sin(2*np.pi*(392 if q%2 else 330)*x)),1400)*np.sin(np.pi*x/.36)**.5,t+q*.7,.05,.3,.9)
# ---- score: detuned drones, pulse that tightens, and swells into the reveals ----
def pad(t,d,ms,g,cut=600):
    x=T(d);e=np.minimum(1,np.minimum(x/min(2,d/3),(d-x)/min(1.5,d/3)))
    for m in ms:
        f=440*2**((m-69)/12)
        for c,p in((-.08,-.6),(.07,.6),(0,0)):add(mus,lp(((f*2**(c/12)*x+rs.rand())%1)*2-1,cut)*e*(1+.25*np.sin(2*np.pi*.13*x+p*3)),t,g/len(ms),p,.35)
def bell(t,m,g=.1):f=440*2**((m-69)/12);x=T(3);add(mus,(np.sin(2*np.pi*f*x)+.35*np.sin(2*np.pi*f*2.76*x)*np.exp(-x*4)+.2*np.sin(2*np.pi*f*5.4*x)*np.exp(-x*9))*np.exp(-x*1.5),t,g,rs.uniform(-.4,.4),1)
def pulse(a,b,bpm,m=33,g=.2):
    t=a;f=440*2**((m-69)/12);n=0
    while t<b:x=T(.3);add(mus,lp(((f*x)%1)*2-1,300+260*(t-a)/(b-a))*np.exp(-x*11),t,g*(1 if n%4==0 else .6));t+=30/bpm;n+=1
def rise(t1,d,g=.2):x=T(d);k=x/d;add(mus,(bp(noise(d),700,7000)*.5+np.sin(2*np.pi*(110*x+190*x*x/d))*.35)*k**3*np.minimum(1,(d-x)/.02),t1-d,g,0,.4)
S={k:v['t'] for k,v in seg.items()};sh={s['name']:s['t0'] for s in shots}
if EP=='signal':
    E=seg['outside']['end']
    pad(0,S['night']+1,[33,45,52,60],.17)
    for i,m in enumerate((76,72,71,64)):bell(.4+i*1.55,m)
    pad(S['night'],S['whisper']-S['night']-.6,[33,40,46],.15,450);bell(S['night']+.2,69,.08);bell(S['spoke'],70,.08)
    rise(S['whisper']-.55,1.3,.12)
    pad(S['words'],S['traced']-S['words'],[32,44,51,56],.17,520);rise(sh['match']+1.2,1.1,.12)
    pulse(sh['radar'],S['prints']-.5,104,33);pad(sh['radar'],S['back']-sh['radar']-.3,[33,45,52,57],.17,650)
    pulse(S['away'],S['toit']+1.2,112,33);rise(sh['track']+2.6,1.4,.16)
    pad(S['back']-.3,S['body']-S['back'],[29,41,48,56],.2,700);pulse(S['hull'],S['hull']+2.3,116,29)
    for i,m in enumerate((68,72,75)):bell(S['old']+i*.75,m,.09)
    pad(S['body']-.4,S['cole']-S['body']+.2,[32,43,44],.17,480);rise(S['cole'],1.3,.16)
    pad(S['myname'],S['ai']-S['myname'],[33,45,52,60],.16,520);bell(S['myname']+.1,76,.09);bell(S['myname']+1.3,71,.09)
    pad(S['ai']-.1,E-S['ai']+.6,[31,43,44,50],.2,800);pulse(S['ai']+.6,E+.3,128,31,.24);rise(E+.55,1.9,.24)
    pad(E+.5,3.6,[33,45,48,52,59],.24,1100)
else:
    E=I['seg'][-1]['end']
    pad(0,S['miles']+.2,[31,43,44,50],.2,800);bell(S['using']+1.0,70,.1)
    pulse(sh['run1'],S['door']+1.0,150,33,.26);pad(sh['run1'],S['door']-sh['run1']+1.2,[33,45,52,57],.17,800);rise(sh['keypad']+1.6,1.4,.14)
    pad(S['denied'],S['someone']-S['denied'],[32,44,51],.15,460)
    pad(sh['light']+.75,S['same']-sh['light']-.4,[33,45,46,57],.2,900)
    for i,m in enumerate((69,70,64)):bell(S['itwas']+.5+i*1.1,m,.1)
    pad(S['same'],S['reached']-S['same']+.3,[33,40,46,52],.17,560)
    pad(S['reached']-.2,S['whisper']-S['reached']-.3,[29,41,48,53],.17,600);pulse(S['reached'],S['whisper']-.5,108,29,.2)
    pad(S['voice']-.2,S['wall']-S['voice'],[32,44,51,56],.18,620);bell(S['voice']+1.1,75,.1);bell(S['about']+1.1,68,.1)
    pad(S['wall']-.3,S['oxygen']-S['wall'],[33,45,48,52],.19,700);pulse(S['twelve']+.4,S['oxygen']-.4,138,33,.2)
    for i,m in enumerate((64,69,72,76)):bell(S['name']+i*.8,m,.09)
    pulse(S['oxygen']-.2,S['tank']+1.2,160,31,.28);pad(S['oxygen']-.2,S['seat']-S['oxygen']-.5,[31,43,50,55],.17,800)
    pad(S['then']-.3,E-S['then']+1.0,[32,43,44,50],.2,560);rise(E+.75,2.6,.28)
    pad(E+.7,3.7,[33,45,48,52,59],.24,1100)
# ---- mix ----
ir=rs.randn(int(2.4*SR),2)*np.exp(-T(2.4)*2.8)[:,None];ir=np.stack([hp(lp(ir[:,i],4500),200) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=np.abs(v);env=lp(env,5,1);env=np.clip(env/(np.percentile(env,95)+1e-9),0,1)
bed=mus*1.0+np.tanh(fx*1.5)/1.5*.7+rv*.5;bed*=(1-.6*env)[:,None]
v=v/nref*.17;v=np.tanh(v*1.5)/1.5;m=bed*.45+v[:,None]
n=int(.3*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
vr=np.sqrt(np.mean(v[env>.4]**2));br=np.sqrt(np.mean((bed*.45)[env>.4]**2));print('voice/bed dB',20*np.log10(vr/br))
m=np.tanh(m*1.4)/1.4;wavfile.write('out/'+EP+'/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',N/SR)
