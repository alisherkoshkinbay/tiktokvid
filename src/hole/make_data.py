# words.json (phrases of voice/hole/n.mp3) and phys.json (time/speed against distance fallen, integrated through the PREM density model).
import json,math
P=[l.split('|') for l in '''jump|0 What|.2 if|.32 you|.48 jumped|.84 into|1.04 a|1.2 hole|2.0
through|2.04 that|2.16 goes|2.48 straight|2.88 through|3.04 the|3.2 Earth?|3.84
air|4.16 Let's|4.4 say|4.56 there's|4.8 no|5.04 air|5.44 inside,|5.84
suit|5.92 and|6.04 your|6.16 suit|6.48 can't|6.76 melt.|7.12
k12|7.52 Twelve|7.92 kilometers.|8.64
deepest|8.96 The|9.12 deepest|9.6 hole|9.92 humans|10.4 ever|10.72 drilled.|11.32
years|11.52 It|11.68 took|11.84 them|12 twenty|12.4 years.|13.08
passed|13.28 You|13.6 passed|13.84 it|14 in|14.24 fifty|14.56 seconds.|15.12
k35|15.52 Thirty-five|16.08 kilometers.|16.8
crust|17.12 The|17.28 crust|17.68 ends.|18.24
glow|18.4 The|18.56 walls|19.08 start|19.28 to|19.44 glow.|19.96
k2900|20.16 2,900|21.28 kilometers.|22
iron|22.4 Now|22.56 you're|22.8 falling|23.12 through|23.28 an|23.44 ocean|23.84 of|24 liquid|24.48 iron.|25.08
then|25.28 Then...|25.9
core|26.12 the|26.24 center|26.64 of|26.76 the|26.88 Earth.|27.4
sun|27.6 It's|27.76 as|28 hot|28.24 as|28.4 the|28.64 surface|29.04 of|29.2 the|29.44 Sun.|29.96
weigh|30.16 And|30.32 you|30.48 weigh...|31.3
nothing|31.48 nothing.|31.95
stop|32.08 But|32.24 you|32.4 can't|32.64 stop.|33.04
speed|33.36 You're|33.56 moving|33.76 at|34 almost|34.24 ten|34.56 kilometers|35.12 a|35.36 second.|35.84
up|36.16 So|36.32 you|36.6 fly|36.8 up|36.92 the|37.04 other|37.28 side.|37.84
slow1|38.08 Slower.|38.56
slow2|38.96 And|39.2 slower.|39.68
mins|40.08 38|40.56 minutes|41 after|41.2 you|41.36 jumped...|42.1
light|42.2 you|42.32 see|42.56 light.|43.08
reach|43.28 You|43.44 reach|43.72 for|43.84 the|44 edge.|44.32
second|44.64 And|44.8 for|45.04 one|45.28 second,|45.92
halt|46 you|46.16 stop.|46.64
miss|47.04 Miss|47.28 it...|47.76
back|47.8 and|47.92 you|48.16 fall|48.4 all|48.64 the|48.72 way|48.96 back.|49.48
again|49.68 Again.|50.36
again2|50.56 And|50.88 again.|51.2
forever|51.6 Forever.|52.16
notice|52.6 And|52.72 then|52.88 you|53.04 notice...|54
only|54.04 you're|54.28 not|54.48 the|54.64 only|54.96 one|55.28 falling.|55.9'''.split('\n')]
json.dump([dict(id=p[0],a=float(p[1].split()[0]),b=float(p[-1]),w=[[float(q.split()[0]),q.split()[1]] for q in p[1:-1]]) for p in P],open('src/hole/words.json','w'))
L=[(1221.5,[13.0885,0,-8.8381]),(3480,[12.5815,-1.2638,-3.6426,-5.5281]),(5701,[7.9565,-6.4761,5.5283,-3.0807]),(5771,[5.3197,-1.4836]),(5971,[11.2494,-8.0298]),(6151,[7.1089,-3.8045]),(6346.6,[2.691,.6924]),(6356,[2.9]),(6371,[2.6])]
rho=lambda r:next(1000*sum(k*(r/6371)**i for i,k in enumerate(c)) for b,c in L if r<=b)
g=[0];m=0
for r in range(1,6372):m+=4*math.pi*((r-.5)*1e3)**2*rho(r-.5)*1e3;g.append(6.674e-11*m/(r*1e3)**2)
r=6371e3;v=t=0;dt=.02;T=[[0,0,0]];nxt=.5
while r>0:
    i=min(int(r/1e3),6370);v+=(g[i]+(g[i+1]-g[i])*(r/1e3-i))*dt;r-=v*dt;t+=dt;d=6371-r/1e3
    if d>=nxt:T.append([round(d,2),round(t,1),round(v/1e3,3)]);nxt=d*1.04+.3
T.append([6371,round(t,1),round(v/1e3,3)]);json.dump(T,open('src/hole/phys.json','w'));print(len(P),len(T),T[-1])
