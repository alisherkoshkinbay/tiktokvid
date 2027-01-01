# Aligns voice/alone/n.mp3 to its text: each sentence is matched to the pauses around it, then words are placed by forced alignment.
import subprocess,json,numpy as np
from pocketsphinx import Decoder
Q='''woke|What if you woke up tomorrow...
gone|and everyone on Earth was gone?
bodies|No bodies.
sirens|No sirens.
coffee|Just coffee, still warm.
m1|Minute one.
cars|Every car without a driver keeps rolling.
h5|Hour five.
plants|Nobody is running the power plants.
dark|One by one, the cities go dark.
milky|And for the first time in your life, you see the Milky Way from your own street.
d2|Day two.
pumps|Without pumps, the subway fills with water.
river|The trains are at the bottom of a river now.
radio|That night, you find a radio.
say|You say: I'm here. Is anyone out there?
static|Nothing. Just static.
d10|Day ten.
nuke|The backup generators at the nuclear plants run dry.
skyglow|Far away, the sky starts to glow.
drive|You drive the other way.
m3|Month three.
own|You own every house in the world.
own2|Every car. Every diamond.
beans|And you eat cold beans, alone.
every|Every night, at midnight, the radio.
here2|I'm here. Is anyone out there?
y1|Year one.
gas|Gasoline goes bad.
last|The last car you will ever drive... stops.
walk|Now you walk.
y2|Year two.
tooth|A toothache. There are no dentists.
self|You do it yourself.
y5|Year five.
grass|Grass splits the roads.
deer|Deer sleep in the supermarket.
dogs|And the dogs don't remember people anymore.
y20|Year twenty.
forest|There is a forest where your street used to be.
voice|You haven't heard another voice in seven thousand days.
bob|So you talk to a mannequin. His name is Bob.
y50|Year fifty.
old|You are old. Your hands shake.
midnight|But it's midnight... so you turn on the radio.
here3|I'm here. Is anyone... out there?
static2|Static.
sleep|And that night, you don't wake up.
notice|The world doesn't notice.
y200|Year two hundred.
bridge|The bridges fall.
towers|The towers follow, one by one.
y10k|Year ten thousand.
ice|Ice covers the city.
melt|Then it melts. There is no city.
y2m|Two million years.
faces|Stone faces still stare from a mountain.
knows|Nobody knows who they were.
record|And far beyond the last planet, a golden record drifts through the dark.
hello|It says hello, in fifty-five languages.
left|That's all that's left of us.
one|One... hello.
back|But wait. Go back.
again|Year fifty. The morning after.
chair|Your chair is empty.
on|The radio is still on.
answer|And then... it answers.'''
pcm=subprocess.run(['ffmpeg','-v','error','-i','voice/alone/n.mp3','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
x=np.frombuffer(pcm,np.int16)/32768;n=160;e=20*np.log10(np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1))+1e-6);M=len(e)
e=np.convolve(e,np.ones(3)/3,'same');q=e<-44;gaps=[];i=0
while i<M:
    if q[i]:
        j=i
        while j<M and q[j]:j+=1
        if j-i>=9:gaps.append((i,j))
        i=j
    else:i+=1
P=[l.split('|') for l in Q.split('\n')];import re
ln=[sum(len(w)+1 for w in t.split())*1.0+6*len(re.findall(r'[.?,:]+ ',t)) for _,t in P]
# cut points: choose one gap between consecutive sentences
G=[(0,0) if gaps[0][0]>3 else gaps[0]]+[g for g in gaps if g[0]>3 and g[1]<M-3]+([gaps[-1]] if gaps[-1][1]>=M-3 else [(M,M)]);K=len(G);sp=(M-sum(b-a for a,b in G))/sum(ln)
INF=1e18;D=np.full((len(P)+1,K),INF);B=np.zeros((len(P)+1,K),int);D[0,0]=0
for s in range(1,len(P)+1):
    for k in range(s,K):
        for p in range(max(0,k-9),k):
            if D[s-1,p]<INF:
                d=sum(G[a+1][0]-G[a][1] for a in range(p,k));ex=ln[s-1]*sp;c=D[s-1,p]+(np.log(d/ex)**2)*ln[s-1]**.5*3-min(60,G[k][1]-G[k][0])*.06
                if c<D[s,k]:D[s,k]=c;B[s,k]=p
k=K-1;cut=[k]
for s in range(len(P),0,-1):k=B[s,k];cut.append(k)
PIN=dict(voice=(83.48,86.56),bob=(86.94,89.59),y50=(90.25,91.01),old=(91.40,93.25),midnight=(93.78,95.84)) # read off the spectrogram
cut=cut[::-1];out=[]
for (id,t),p,k in zip(P,cut,cut[1:]):
    a,b=PIN.get(id,(G[p][1]/100,G[k][0]/100));W=t.split();c=[re.sub(r"[^a-z']",' ',w.lower()).split() for w in W];a0=max(0,a-.1);d=Decoder(samprate=16000,loglevel='FATAL',lm=None);c=[['tooth','ache'] if q==['toothache'] else ['man','a','kin'] if q==['mannequin'] else q for q in c];d.set_align_text(' '.join(sum(c,[])));d.start_utt();d.process_raw(pcm[int(a0*16000)*2:int((b+.1)*16000)*2],full_utt=True);d.end_utt()
    w=[a0+s.start_frame/100 for s in d.seg() if s.word[0] not in '<['] if d.hyp() else []
    sc=(d.hyp().score/(b-a)/1000) if d.hyp() else 0
    if len(w)==sum(map(len,c)):
        idx=np.cumsum([0]+[len(q) for q in c])[:-1];w=[w[i] for i in idx]
    else:print('EST',id);L=[len(y)+1 for y in W];w=[a+(b-a)*sum(L[:i])/sum(L) for i in range(len(W))]
    w[0]=a;out.append(dict(id=id,a=round(a,2),b=round(b,2),w=[[round(max(a,y),2),z] for y,z in zip(w,W)]));print(id,'%.2f-%.2f'%(a,b),'%.1f'%((b-a)*100/len(t)),'%.0f'%sc,end=' | ')
json.dump(out,open('src/alone/words.json','w'));print(len(out),M/100)
