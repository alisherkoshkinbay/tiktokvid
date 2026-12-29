# Sound for THE FROST KING: the synth voices of audio.py (KEK) with a new score, monster effects and narration (voice/frost/n.mp3).
import subprocess
src=open('audio.py').read().split('# ---------- score')[0].replace('out/info.json','out/frost/info.json').replace('RandomState(7)','RandomState(21)')
exec(src)   # helpers, plus every shot effect that audio.py already knows
D=N/SR;hz=lambda m:440*2**((m-69)/12);A=lambda k:S[k][0];Z=lambda k:S[k][0]+S[k][1]
raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voice/frost/n.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)/32768
nref=np.sqrt(np.mean(raw[np.abs(raw)>.02]**2));vo=np.zeros(N);Q={}
for s in info['seg']:
    Q[s['id']]=s;x=raw[int(s['a']*SR):int((s['a']+s['d'])*SR)].copy();n=int(.012*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
    i=int(s['t']*SR);x=x[:N-i];vo[i:i+len(x)]+=x
    if s['id'] in('finally','eyes','lock','so','fell'):add(wet,x,s['t'],.25)
# ---- extra effects ----
def bell(t,m,g=.1,d=2.6):x=T(d);f=hz(m);add(mus,(np.sin(2*np.pi*f*x)*np.exp(-x*2.2)+.4*np.sin(2*np.pi*f*2.76*x)*np.exp(-x*4)+.2*np.sin(2*np.pi*f*5.4*x)*np.exp(-x*8))*np.minimum(1,x/.003),t,g,rs.uniform(-.4,.4),.8)
def roar(t,d=2.6,g=.8):
    x=T(d);p=2*np.pi*np.cumsum(48-14*x/d+9*lp(noise(d)[:len(x)],20))/SR;y=np.tanh(4*np.sin(p)+2*np.sin(1.51*p))*(.6+.4*np.sin(2*np.pi*23*x))
    add(fx,(bp(y,60,1800)+.5*bp(noise(d)[:len(x)],200,1400)*(.5+.5*np.sin(2*np.pi*31*x)))*np.minimum(1,x/.25)*np.minimum(1,(d-x)/1.2),t,g,0,.5)
for s in info['shots']:
    for dt,k in s['sfx']:
        t=s['t0']+dt
        if k=='chime':
            for i,m in enumerate((88,95,100)):bell(t+i*.06,m,.07)
        elif k=='snort':x=T(.5);add(fx,bp(noise(.5),200,1400)*np.sin(np.pi*x/.5)**2*(.6+.4*np.sin(2*np.pi*40*x)),t,.4,0,.2)
        elif k=='roar':roar(t)
        elif k=='quake':d=min(3.5,Z(s['name'])-t);x=T(d);add(fx,lp(noise(d),90)*3*np.minimum(1,x/.4)*np.minimum(1,(d-x)/.5),t,.5)
        elif k=='heart':
            for q,g in((0,.8),(.22,.5)):x=T(.3);add(fx,np.sin(2*np.pi*(44*x+1.4*(1-np.exp(-x*30))))*np.exp(-x*14),t+q,g)
# ---- score: low strings, war drums, ice bells (D minor) ----
def tom(t,g,f=58):drum(t,g,f,.6)
def chug(t,m,g,d=.17):x=T(d);f=hz(m);y=sum(((f*c*x+rs.rand())%1)*2-1 for c in(.996,1.004,2.003));add(mus,bp(y,70,1500)*np.exp(-x*13)*np.minimum(1,x/.004),t,g,rs.uniform(-.25,.25),.1)
def battle(a,b,bpm,root,g=.16,line=(0,0,3,0,5,0,3,2),lead=0):
    q=15/bpm;t=a;n=0
    while t<b-.03:
        s=n%16;bar=n//16;chug(t,root+(line[(n//2)%8] if s%2==0 else 0)+(-2 if bar%4==3 else 0),g*(1.35 if s%4==0 else .8))
        if s in(0,3,6,10,12):tom(t,.75 if s in(0,6,12) else .5)
        if s in(4,12):rim(t,.38);tom(t,.45,95)
        if s in(14,15):tom(t,.4,110)
        if lead and s%8==0:bow(t,root+24+line[(n//8*3)%8],q*8,.1)
        n+=1;t+=q
def slow(a,b,gap,g=.5):
    for t in np.arange(a,b-.1,gap):tom(t,g,46)
a,b=0,Z('graves');pad(0,[38,45,50,53],b,.13);slow(.02,b,1.2,.55)
for i,m in enumerate((74,77,76,74,69,72,70,69)):bell(.4+i*.95,m,.07)
bow(A('her')+.1,62,1.3,.13);bow(A('her')+1.5,69,1.9,.16,62);pad(A('her'),[38,45,50],3.2,.13);riser(Z('her')-.9,.9,.2)
for i in range(3):tom(A('blades')+.85*i,1,44);pad(A('blades')+.85*i,[(38,39,45),(36,37,43),(34,35,41)][i],1.3,.16)
riser(Z('blades')-1.0,1.0,.22)
pad(A('stag0'),[38,45,50,51],4.8,.13);slow(A('stag0')+.3,Z('stag0'),.78,.5);riser(Z('stag0')-1.2,1.2,.2)
battle(A('stag1'),A('stag2'),138,38);riser(A('stag2')-.1,.92,.25);pad(A('stag2')+.9,[38,45,53],2.8,.12);bow(A('stag2')+1.7,69,1.6,.13,65)
pad(A('bear0'),[34,41,46,49],5,.14);slow(A('bear0')+.1,Z('bear0'),.82,.65);riser(Z('bear0')-1.2,1.2,.2)
battle(A('bear1'),A('bear1')+2.8,138,34,.17,(0,0,1,0,5,0,3,1));slow(A('bear1')+3.0,A('bear2')+.3,.45,.5)
battle(A('bear2')+1.2,A('bear2')+3.4,138,34,.13,(0,0,1,0,5,0,3,1));pad(A('bear2')+3.4,[34,41,50],1.6,.13)
pad(A('king0'),[38,45,50,57],6.9,.15);slow(A('king0')+.05,Z('king00'),1.35,.6)
for i,m in enumerate((86,81,77,74,81,77,74,69)):bell(A('king0')+.3+i*.8,m,.06)
riser(A('fight')-1.2,1.2,.3)
battle(A('fight')+.05,A('fight')+2.4,152,38,.18,(0,0,3,0,7,5,3,2),1);slow(A('fight')+2.95,A('fight')+4.2,.4,.55);battle(A('fight')+4.2,Z('fight'),160,40,.18,(0,0,3,0,7,5,3,2),1)
riser(A('cross')-.2,.95,.3);pad(A('cross')+.9,[38,45,50],2.4,.1)
for i,m in enumerate((74,72,69)):bell(A('cross')+1.6+i*.5,m,.09)
t=A('crown');pad(t,[38,45],2.8,.09);t=A('reveal');pad(t,[38,45,53,57],Z('finally')-t+.3,.12)
for q,m,d in((.3,62,1.6),(2.1,65,1.0),(3.1,69,2.4),(5.6,67,1.1),(6.8,65,1.1),(8.2,62,1.8)):bow(t+q,m,d,.15)
t=A('beast');pad(t+1.6,[26,33,38,39,45],Z('lock')-t-1.2,.24)
for t in np.arange(A('lock')+.2,A('wear')+2.5,.8):tom(t,.6,42)
t=A('wear');pad(t,[38,45,50,53],2.9,.2)
for q,m,d in((.2,62,.8),(1.0,65,.8),(1.8,69,.9),(2.65,74,2.0)):bow(t+q,m,d,.18)
pad(t+2.6,[38,45,50,57,62],2.4,.22);t=A('alone');pad(t,[38,45,50,53],Z('next')-t,.15);slow(t,Z('next'),1.2,.55)
for i,m in enumerate((74,77,76,74,69,72,70,69)):
    if t+.4+i*.8<D-.4:bell(t+.4+i*.8,m,.07)
# ---- mix ----
ir=rs.randn(int(2.2*SR),2)*np.exp(-T(2.2)*3)[:,None];ir=np.stack([hp(lp(ir[:,i],4600),180) for i in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
v=hp(vo,75);env=lp(np.abs(v),5,1);env=np.clip(env/(np.percentile(env[env>1e-4],85)+1e-9),0,1)
bed=mus*.95+fx*.8+rv*.6;bed=np.tanh(bed/np.percentile(np.abs(bed),99.6)*.8)*.62*(1-.68*env)[:,None]
v=np.tanh(v/nref*.2*1.5)/1.5;m=bed+v[:,None];n=int(.1*SR);m[-n:]*=np.linspace(1,0,n)[:,None]
sp=env>.4;print('voice/bed dB',round(20*np.log10(np.sqrt(np.mean(v[sp]**2))/np.sqrt(np.mean(bed[sp]**2))),1))
m=np.tanh(m*1.3)/1.3;wavfile.write('out/frost/audio.wav',SR,(m/np.abs(m).max()*.92*32767).astype(np.int16));print('ok',D)
