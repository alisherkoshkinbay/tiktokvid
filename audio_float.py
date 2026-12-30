# Sound for THE HOUSE THAT ISN'T ATTACHED: bouncy plucks by day, tense pulse in the flood, narration voice/float/n.mp3 sped up 1.1x.
import subprocess
exec(open('audio.py').read().split('# ---------- score')[0].replace('out/info.json','out/float/info.json').replace('RandomState(7)','RandomState(51)'))
D=N/SR;hz=lambda m:440*2**((m-69)/12);A=lambda k:S[k][0];Z=lambda k:S[k][0]+S[k][1]
raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/float/n.mp3','-af','atempo=1.1','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
vo=np.zeros(N);i=int(.05*SR);x=raw[:N-i];vo[i:i+len(x)]=x;nref=np.sqrt(np.mean(raw[np.abs(raw)>.02]**2))
def env(d,a,r):x=T(d);return np.clip(np.minimum(x/a,(d-x)/r),0,1)
def tone(f,d,k):x=T(d);return np.sin(2*np.pi*f*x)*np.exp(-x*k)*np.minimum(1,x/.004)
def plk(t,m,g=.12,pan=0):
    if t<D-.3:f=hz(m);add(mus,tone(f,.5,9)+.5*tone(2*f,.5,14)+.2*tone(3*f,.5,22),t,g,pan,.25)
def bell(t,m,g=.1):
    if t<D-.3:f=hz(m);add(mus,tone(f,1.4,3.5)+.35*tone(f*3.01,1.4,8),t,g,rs.uniform(-.3,.3),.5)
rn=lambda L:noise(L)[:len(T(L))]
for s in info['shots']:
    t0,d=s['t0'],s['d']
    for dt,k in s['sfx']:
        t=t0+dt;L=max(.1,d-dt)
        if k=='birds':
            add(fx,hp(rn(L),3000)*env(L,.05,.05),t,.012)
            for q in np.arange(t+.15,t+L-.4,.9):
                f0=rs.uniform(2600,4200)
                for j in range(rs.randint(2,5)):x=T(.07);add(fx,np.sin(2*np.pi*(f0*x+rs.uniform(-1,1)*6000*x*x))*np.sin(np.pi*x/.07),q+j*.1,.035,rs.uniform(-.7,.7),.3)
        elif k=='rain':add(fx,(hp(rn(L),1800)*.6+bp(rn(L),400,1600)*.5)*env(L,.04,.04),t,.13)
        elif k=='waves':x=T(L);add(fx,lp(rn(L),900)*(.5+.5*np.sin(x*2.2))*env(L,.05,.05),t,.12)
        elif k=='thunder':x=T(2.6);add(fx,lp(noise(2.6),190)*np.exp(-x*1.7)*np.minimum(1,x/.02)*(1+.6*np.sin(x*23)),t,1.0,0,.4);add(fx,hp(noise(.12),900)*np.exp(-T(.12)*40),t,.35,.2,.5)
        elif k=='pop':x=T(.09);add(fx,np.sin(2*np.pi*(420*x+3600*x*x))*np.exp(-x*32),t,.4)
        elif k=='thud':add(fx,tone(62,.5,9)+.8*lp(noise(.5),420)*np.exp(-T(.5)*16),t,.8,0,.2)
        elif k=='clank':add(fx,tone(1180,.5,12)+.6*tone(1830,.5,15),t,.26,-.2,.4);add(fx,bp(noise(.05),1500,7000)*np.exp(-T(.05)*80),t,.4)
        elif k=='dig':x=T(.32);add(fx,bp(noise(.32),500,3800)*np.sin(np.pi*x/.32)**2*(1+.6*rs.randn(len(x))*.3),t,.45,-.1);add(fx,lp(noise(.2),500)*np.exp(-T(.2)*18),t+.24,.5)
        elif k=='pour':q=min(L,2.2);add(fx,bp(rn(q),250,1700)*env(q,.08,.3),t,.24)
        elif k=='crane':q=min(L,1.3);x=T(q);p=np.cumsum(170-50*x/q)/SR;add(fx,lp(((p%1)*2-1),700)*env(q,.08,.1),t,.13)
        elif k=='giggle':
            for j in range(9):
                x=T(.1);f=np.linspace(430-j*13,330-j*11,len(x));p=np.cumsum(f)/SR;add(fx,bp(((p%1)*2-1),600,2400)*np.sin(np.pi*x/.1),t+j*.145,.10*(1-j*.05),.25*(-1)**j,.2)
        elif k=='squeak':
            for q,a,b in((0,900,1500),(.13,1500,1000)):x=T(.12);p=np.cumsum(np.linspace(a,b,len(x)))/SR;add(fx,(np.sin(2*np.pi*p)+.4*np.sin(4*np.pi*p))*np.sin(np.pi*x/.12),t+q,.2,.1,.15)
        elif k=='slide':q=.28;x=T(q);add(fx,bp(noise(q),1800,6500)*np.sin(np.pi*x/q),t,.2,.3,.3);add(fx,tone(1400,.3,20),t+.27,.1,.3,.3)
        elif k=='ding':
            for q,f in((0,1318),(.1,1760)):add(fx,tone(f,1.2,4.5),t+q,.17,0,.5)
        elif k=='tick':add(fx,tone(1900,.06,70),t,.3);riser(t,.45,.08)
        elif k=='surge':q=min(L,2.4);x=T(q);add(fx,lp(rn(q),700)*np.sin(np.pi*np.minimum(1,x/q))**.7,t,.42);add(fx,bp(rn(q),900,3000)*np.sin(np.pi*x/q)**2,t,.12)
        elif k=='crash':add(fx,lp(noise(1.2),3000)*np.exp(-T(1.2)*4),t,.75,0,.4);boom(t,.9);add(fx,bp(noise(.1),700,3000)*np.exp(-T(.1)*40),t,.8)
        elif k=='blub':
            for j in range(5):x=T(.09);add(fx,np.sin(2*np.pi*(260*x+rs.uniform(1500,3000)*x*x))*np.sin(np.pi*x/.09),t+j*.09+rs.uniform(0,.03),.25,rs.uniform(-.4,.4),.2)
        elif k=='creak':q=.8;x=T(q);p=np.cumsum(70+40*np.sin(x*7)+25*x)/SR;add(fx,bp(((p%1)*2-1),300,1500)*env(q,.1,.3),t,.2,.2,.4)
        elif k=='lift':
            for j,m in enumerate((57,60,64,69,72,76)):bell(t+j*.13,m,.13)
            riser(t,1.0,.16)
        elif k=='drain':q=min(L,1.6);x=T(q);add(fx,bp(rn(q),300,1400)*env(q,.1,.5)*(1+.5*np.sin(x*40)),t,.18)
# ---- score: 112 bpm plucks in C by day; A-minor pulse in the flood ----
B=60/112
def bounce(a,b,g=1,half=False):
    CH=((48,60,64,67),(45,57,60,64),(41,57,60,65),(43,59,62,67))
    for i,t in enumerate(np.arange(a,b-.08,B/2)):
        c=CH[(i//8)%4]
        if i%4==0:plk(t,c[0],.24*g);drum(t,.32*g,60,.3) if not half else None
        elif i%2==0:plk(t,c[2],.10*g,-.25);plk(t,c[3],.10*g,.25)
        else:plk(t,c[1+(i//2)%3]+12,.055*g,.35*(-1)**i)
        if i%4==2 and not half:add(mus,hp(noise(.05),5000)*np.exp(-T(.05)*70),t,.07*g,.1)
def pulse(a,b,g=1):
    R=(33,33,29,31)
    for i,t in enumerate(np.arange(a,b-.05,B/2)):
        r=R[(i//8)%4];strum(t,[r+12,r+12+(0,7,12,7)[i%4]],.13*g,d=.3)
        if i%2==0:drum(t,(.6 if i%4==0 else .35)*g,48,.5)
pulse(0,Z('hook'),.8);pad(0,[33,45,52,57],Z('hook'),.12);boom(0,.6)
bounce(A('two'),Z('quote')-.9);bounce(A('build'),Z('every'))
pad(A('rain'),[33,40,45,52],Z('rain')-A('rain'),.13);riser(A('rain')+.1,1.3,.22)
pulse(A('one'),Z('six'),1);pad(A('one'),[33,45,48,52],Z('six')-A('one'),.11)
pad(A('fill'),[33,45,50,52],Z('fill')-A('fill'),.13);riser(A('fill')+.2,2.2,.26);boom(A('rise')+1.35,.8)
pulse(A('rise')+1.4,Z('window')-1.1,.8);pad(A('rise')+1.4,[36,48,55,60,64],Z('posts')-A('rise')-1.4,.12)
for i,m in enumerate((72,76,79,84,79,76,74,79,83,86,83,79)):bell(A('boat')+i*B,m,.07)
bounce(A('morning'),Z('you')-.2,.95);pad(A('morning'),[36,48,55,64],Z('sat')-A('morning'),.09)
for i,m in enumerate((72,76,79,84)):bell(A('real')+.1+i*B/2,m,.1)
# ---- mix ----
ir=rs.randn(int(1.6*SR),2)*np.exp(-T(1.6)*4)[:,None];ir=np.stack([hp(lp(ir[:,i],5200),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);en=lp(np.abs(v),5,1);en=np.clip(en/(np.percentile(en[en>1e-4],85)+1e-9),0,1)
bed=mus*.9+fx*.9+rv*.5;bed=np.tanh(bed/np.percentile(np.abs(bed),99.6)*.8)*.46*(1-.66*en)[:,None]
v=np.tanh(v/nref*.2*1.5)/1.5;m=bed+v[:,None];n=int(.12*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
sp=en>.4;print('voice/bed dB',round(20*np.log10(np.sqrt(np.mean(v[sp]**2))/np.sqrt(np.mean(bed[sp]**2))),1))
m=np.tanh(m*1.3)/1.3;wavfile.write('out/float/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
