# Aligns voice/forever/n.mp3 to its text: each sentence is matched to the pauses around it, then words are placed by forced alignment.
import subprocess,json,numpy as np
from pocketsphinx import Decoder
Q='''what|What if you could never die?
sick|You can't get sick.
hurt|You can't get hurt.
old|You can't get old.
long|But nobody tells you how long forever really is.
y1|Year one.
hero|You're a superhero.
jump|You jump out of planes without a parachute.
y50|Year fifty.
grey|Your friends have grey hair. You don't.
joke|They joke about it.
stopj|Then they stop joking.
y100|Year one hundred.
funeral|The last funeral.
gone|Everyone you loved is gone.
started|And you've just started.
y1k|Year one thousand.
face|You can't remember your mother's face.
word|So you write one word on your hand.
every|Every morning, you write it again.
y10k|Year ten thousand.
lang|Your language is dead.
speak|So you speak it to the stars.
y1m|One million years.
people|People don't look like you anymore.
zoo|They put you in a zoo.
wait|So you wait.
dust|And one day, the zoo is dust.
y250|Two hundred fifty million years.
crash|The continents crash into one giant desert.
hot|Too hot for almost every mammal.
almost|Almost.
y600|Six hundred million years.
tree|You find the last tree on Earth.
sit|You sit with it, until it falls.
y1b|One billion years.
boil|The oceans boil away.
walk|You walk across the bottom of the sea.
year|It takes a year. You have time.
y7b|Seven and a half billion years.
sun|The Sun fills the sky.
merc|It swallows Mercury.
venus|Then Venus.
you|Then... you.
stand|And then, there's no Earth to stand on.
y10b|Ten billion years.
galaxy|Another galaxy comes close.
hits|Maybe it hits. Maybe it misses.
light|But the whole sky is light.
tell|It's beautiful. And there's nobody to tell.
y100t|One hundred trillion years.
star|The last star goes out.
holes|Now there are only black holes.
fall|You fall into one.
die|And you wait for it to die.
zeros|A one, with a hundred zeros.
takes|That's how many years it takes.
flash|One tiny flash.
last|The last thing that will ever happen.
nolight|No light. No heat. No time.
try|You try to remember a face. A name.
hand|And then... you look at your hand.
mom|One word. Mom.
under|And you understand.
many|A day was never special because you had so many.
didnt|It was special because you didn't.
close|You close your eyes.
voice|And somewhere in the dark... a voice.
seven|It's seven in the morning.
break|And she's calling you for breakfast.
offer|So... if someone offered you forever...
yes|would you say yes?'''
pcm=subprocess.run(['ffmpeg','-v','error','-i','voice/forever/n.mp3','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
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
PIN={}
cut=cut[::-1];out=[]
for (id,t),p,k in zip(P,cut,cut[1:]):
    a,b=PIN.get(id,(G[p][1]/100,G[k][0]/100));W=t.split();c=[re.sub(r"[^a-z']",' ',w.lower()).split() for w in W];a0=max(0,a-.1);d=Decoder(samprate=16000,loglevel='FATAL',lm=None);c=[['tooth','ache'] if q==['toothache'] else ['man','a','kin'] if q==['mannequin'] else q for q in c];d.set_align_text(' '.join(sum(c,[])));d.start_utt();d.process_raw(pcm[int(a0*16000)*2:int((b+.1)*16000)*2],full_utt=True);d.end_utt()
    w=[a0+s.start_frame/100 for s in d.seg() if s.word[0] not in '<['] if d.hyp() else []
    sc=(d.hyp().score/(b-a)/1000) if d.hyp() else 0
    if len(w)==sum(map(len,c)):
        idx=np.cumsum([0]+[len(q) for q in c])[:-1];w=[w[i] for i in idx]
    else:print('EST',id);L=[len(y)+1 for y in W];w=[a+(b-a)*sum(L[:i])/sum(L) for i in range(len(W))]
    w[0]=a;out.append(dict(id=id,a=round(a,2),b=round(b,2),w=[[round(max(a,y),2),z] for y,z in zip(w,W)]));print(id,'%.2f-%.2f'%(a,b),'%.1f'%((b-a)*100/len(t)),end=' | ')
json.dump(out,open('src/forever/words.json','w'));print(len(out),M/100)
