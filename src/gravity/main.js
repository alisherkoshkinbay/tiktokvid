// WHAT IF GRAVITY KEPT GETTING STRONGER? One street, one stickman, ten worlds. No narration; the last frame meets the first.
// Jumps and falling apples use the real surface gravity: a 3.1 m/s take-off on every world, 131 px to the metre.
import {W,FPS,u,cv,c,TAU,clamp,lerp,ss,hh,mix,al,sans,txt,at_,poly,line,disc,glow,lin,man,mixP,FLOAT,sin,cos,abs,max,min,floor,PI,exp,pow} from '/alone/kit.js';
const G=1330,M=131,V0=3.1,CX=540,CY=860;
const ST=[// name, times Earth, weight of a 70 kg person, seconds, sky x3, ground x2, thought
 ['ZERO GRAVITY',0,'0 kg',4.6,['#0a1238','#2a3f8a','#7a8fd0'],['#5a78a0','#22304c'],'wheee!'],
 ['THE MOON',.165,'12 kg',5.0,['#02030a','#080c1e','#1a2036'],['#a8acb8','#4a4e5c'],'so light!'],
 ['MARS',.378,'26 kg',4.0,['#8a4a30','#d08a5a','#f0c090'],['#c0643a','#5a2a1a'],'easy'],
 ['EARTH',1,'70 kg',3.6,['#3f9ae0','#8accf4','#dff2ff'],['#6fb05a','#2f5a30'],'normal.'],
 ['JUPITER',2.53,'177 kg',4.2,['#a86a3a','#e0b080','#f4dcb8'],['#a08a50','#4a3a20'],'heavy...'],
 ['10× EARTH',10,'700 kg',4.4,['#5a1a2a','#b0443a','#f0a070'],['#8a6040','#3a2018'],"can't... stand"],
 ['THE SUN',28,'1,960 kg',4.4,['#c83a0a','#ff8a1a','#ffe080'],['#d86a1a','#6a1a08'],'help'],
 ['WHITE DWARF',1e5,'7,000 TONS',4.4,['#2a5ac0','#9ad0ff','#ffffff'],['#a8d0f0','#3a6aa0'],"I'm a pancake"],
 ['NEUTRON STAR',1e11,'7 BILLION TONS',4.4,['#14042e','#5a1ea0','#d070ff'],['#8a50d0','#2a0c50'],'...'],
 ['BLACK HOLE','∞','???',7.0,['#000000','#04030c','#120a24'],['#3a2a5a','#0c0818'],'uh oh']];
let q0=0;const T0=ST.map(s=>{const a=q0;q0+=s[3];return a}),TOTAL=q0,BT=T0[9]+5.3;
let S=0,i=0,lt=0,end=false,zt=0;// shared per frame: blended stage, stage index, time in stage, rebirth, zero-g clock
const P=a=>{const k=floor(S),f=S-k;return lerp(a[k],a[min(9,k+1)],f)},PC=(j,n)=>{const k=floor(S);return mix(ST[k][j][n],ST[min(9,k+1)][j][n],S-k)};
const ol=(s,x,y,f,col,w=18,a='center')=>{c.font=f;c.textAlign=a;c.lineJoin='round';c.strokeStyle='#050810e8';c.lineWidth=w;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)};
// in the last stage everything spirals into the hole, each thing at its own moment, and is thrown back out at the end
function sw(d,f){c.save();if(end){const b=ss(d*.12,d*.12+.95,t_-BT);c.translate(CX,CY);c.rotate((1-b)*-3);c.scale(b,b);c.translate(-CX,-CY)}else if(i==9){const e=clamp((lt-.7-d)/1.7),k=e*e;if(e>=1){c.restore();return}c.translate(CX,CY);c.rotate(k*5);c.scale((1-k),(1-k)*(1+.6*sin(e*PI)));c.translate(-CX,-CY)}f();c.restore()}
let t_=0;const fl=()=>P([1,0,0,0,0,0,0,0,0,0]),drift=(n,ax,ay)=>[fl()*ax*sin(zt*.8+n),fl()*(-ay+46*sin(zt*1.1+n*2))];
const flat=(x,q,f)=>{c.save();c.translate(x,G);c.scale(1+.55*(1-q),q);f();c.restore()};
// ---------- the street; every thing is drawn with its foot at 0,0 ----------
function house(){const k=P([0,0,0,0,.02,.16,1,1,1,1]),q=P([1,1,1,1,.98,.9,.75,.1,.012,.012]),e='#1c2438';
  flat(190,q,()=>{at_(-130,0,1,-k*1.25,()=>{c.fillStyle=e;c.fillRect(-8,-262,34,262);c.fillStyle='#e8c89a';c.fillRect(-2,-256,22,256)});at_(130,0,1,k*1.25,()=>{c.fillStyle=e;c.fillRect(-26,-262,34,262);c.fillStyle='#c8a478';c.fillRect(-20,-256,22,256)});
   c.save();c.scale(1,1-k*.86);c.fillStyle='#f0d4a8';c.fillRect(-112,-256,224,256);c.fillStyle='#8a4a2c';c.fillRect(-90,-130,70,130);disc(-34,-62,6,'#ffd83a');for(const y of[-215,-112]){c.fillStyle='#fff';c.fillRect(14,y,76,70);c.fillStyle=k>.1?'#2a3a5a':'#7ac8f0';c.fillRect(20,y+6,64,58);if(k>.1)line([[24,y+10],[52,y+36],[44,y+60]],4,'#dff'),line([[52,y+36],[80,y+20]],4,'#dff')}c.restore();
   if(k>.08)for(const x of[-70,10,80])line([[x,-240*(1-k*.8)],[x+22,-170*(1-k*.8)],[x-6,-110*(1-k*.8)]],6,'#5a3a2a');
   at_(10*k,-256*(1-k*.82),1,k*.16,()=>{c.fillStyle=e;c.beginPath();c.moveTo(-176,8);c.lineTo(0,-150);c.lineTo(176,8);c.fill();poly([[-158,0],[0,-138],[158,0]],'#d84a3c');c.fillStyle='#a83228';c.fillRect(70,-130,36,70)})})}
function tree(){const k=P([0,0,0,0,.25,.7,1,1,1,1]),b=P([0,0,0,0,.03,.1,1.25,1.5,1.5,1.5]),q=P([1,1,1,1,1,.96,.8,.1,.012,.012]),sx=sin(t_*1.4)*.02;
  flat(930,q,()=>at_(0,0,1,b+sx,()=>{line([[0,6],[0,-250]],50,'#1c2438');line([[0,0],[0,-250]],36,'#7a4e30');for(const[x,y,r]of[[-84,-270,78],[84,-280,82],[0,-360,100],[-20,-260,80]]){const X=x*(1+k*.25),Y=y+k*(110+abs(x)*.9);disc(X,Y,r+9,'#1c2438')}for(const[x,y,r,w]of[[-84,-270,78,0],[84,-280,82,.3],[-20,-260,80,.2],[0,-360,100,.5]]){const X=x*(1+k*.25),Y=y+k*(110+abs(x)*.9);disc(X,Y,r,mix(mix('#3f8f45','#6fc05a',w),'#a08030',k*.6))}}))}
function car(){const q=P([1,1,1,1,.94,.66,.24,.05,.01,.01]),ty=P([0,0,0,0,.2,1,1,1,1,1]),[dx,dy]=drift(3,30,330);c.save();c.translate(dx,dy);at_(790,G-60,1,fl()*(.5+.35*sin(zt*.6)),()=>{c.translate(-790,-G+60);flat(790,q,()=>{for(const x of[-88,88]){c.save();c.translate(x,-4);c.scale(1+.4*ty,1-.55*ty);disc(0,-32,40,'#141a2a');disc(0,-32,18,'#aab4c8');c.restore()}c.translate(0,ty*26);c.fillStyle='#141a2a';c.beginPath();c.roundRect(-166,-122,332,92,30);c.fill();poly([[-112,-116],[-70,-196],[62,-196],[112,-116]],'#141a2a');c.fillStyle='#3f7ae0';c.beginPath();c.roundRect(-158,-114,316,76,24);c.fill();poly([[-98,-112],[-62,-186],[56,-186],[98,-112]],'#3f7ae0');poly([[-80,-116],[-54,-174],[-8,-174],[-8,-116]],'#dff2ff');poly([[8,-116],[8,-174],[48,-174],[76,-116]],'#dff2ff');disc(146,-84,11,'#ffe08a');disc(-146,-84,9,'#ff5a58')})});c.restore()}
function dog(){const q=P([1,1,1,1,.95,.62,.34,.09,.012,.012]),[dx,dy]=drift(1,50,210),g=ST[i][1]*9.81,hop=i>=1&&i<=3?hopY(lt-.9,g,2.2):0,y=-hop*M,f=fl();at_(400+dx,G-40+dy+y,1,f*(-.6+.7*sin(zt*.9))+(hop>0?-.12:0),()=>{c.translate(0,40);c.scale(1+.6*(1-q),q);const sp=P([0,0,0,0,.2,1,1,1,1,1]),e='#1c2438',b='#c8864a';for(const w of[14,0]){const C=w?e:b;for(const x of[-44,-26,26,42])line([[x,-44],[x+(x<0?-1:1)*(8+36*sp)+(f?10*sin(zt*6+x):0),-4-30*f*0]],13+w,C);line([[-50,-58],[-78,-86+10*sin(t_*14)*(1-sp)+40*sp]],11+w,C);line([[-40,-58],[40,-58]],44+w,C);disc(64,-88+20*sp,31+w/2,C);line([[74,-80+20*sp],[96,-76+20*sp]],20+w,C)}line([[48,-108+20*sp],[40,-74+22*sp]],15,'#8a5428');disc(70,-96+20*sp,5,e);disc(104,-80+20*sp,7,e);if(sp>.5)line([[92,-62],[96,-44]],9,'#ff7a8a')})}
const WORLD=[[60,250],[190,330],[330,210],[470,390],[610,260],[740,350],[880,230],[1010,310]];
function skyline(){const q=P([1,1,1,1,.97,.8,.3,.04,.01,.01]);WORLD.forEach(([x,h],n)=>{c.fillStyle=mix(PC(4,1),PC(5,1),.5);const w=(n*37%3-1)*P([0,0,0,0,.01,.06,.25,0,0,0]);at_(x,G,1,w,()=>{c.fillRect(-58,-h*1.5*q,116,h*1.5*q+10);if(q>.2)for(let a=0;a<3;a++)for(let b=0;b<floor(h/50);b++)if(hh(n*9+a,b)>.4){c.fillStyle=al('#fff0b0',.35);c.fillRect(-42+a*32,(-h*1.5+24+b*64)*q,18,26*q);c.fillStyle=mix(PC(4,1),PC(5,1),.5)}})})}
// ---------- the jump ----------
const hopY=(x,g,v=V0)=>{const T=2*v/g;return x>0&&x<T?v*x-g*x*x/2:0};
const IDL=t=>({lean:.02*sin(t*2),la:[-.3+.03*sin(t*2),-.1],ra:[.3-.03*sin(t*2),.1],ll:[-.13,-.1],rl:[.15,.1]}),CRO={lean:.3,la:[-.9,-1.2],ra:[-.6,-.9],ll:[-.2,.75],rl:[.95,-.45]},UP=t=>({lean:-.05,la:[-2.5+.1*sin(t*5),-2.8],ra:[2.5-.1*sin(t*5),2.8],ll:[-.35,.15],rl:[.5,-.1]}),HV={lean:.62,la:[.1,.3],ra:[.45,.35],ll:[-.5,.55],rl:[1.05,-.35]},KN={lean:.75,la:[.25,.1],ra:[.5,.2],ll:[-.1,-1.5],rl:[1.35,-.05]};
const foot=p=>62+max(66*cos(p.ll[0])+70*cos(p.ll[1]),66*cos(p.rl[0])+70*cos(p.rl[1]))+15;
const SM=.66,JP=[0,0,.55,.5,.75];// when he leaves the ground in each stage
function jumpState(){const g=ST[i][1]*9.81,a=i==1?.75:.7,T=2*V0/g,per=T+(i==1?9:i==2?.75:.7),x=lt-a;if(x<0)return{h:0,cr:ss(-.28,-.05,x),n:0,T};const n=floor(x/per),y=x-n*per;return{h:hopY(y,g),cr:y>T?max(1-ss(T,T+.22,y),ss(per-.28,per-.05,y)*(i==1?0:1)):0,n,T,air:y<T}}
function me(){const X=585,sc=SM;
  if(S<1||end){const [dx,dy]=drift(0,26,330);const f=fl();man(X-110*f+dx,lerp(G-foot(IDL(t_))*sc,G-160,f)+dy*1,sc*lerp(1,1.12,f),f*(.35*sin(zt*.7)-.15),mixP(IDL(t_),FLOAT(zt*1.3),f),{eye:[.3*sin(zt),-.3],mouth:1,gc:'#ffffff'});return}
  if(S<=4.0||i<=4){const j=jumpState(),p=j.air?mixP(CRO,UP(t_),ss(0,.12,j.h/.15)):mixP(IDL(t_),CRO,j.cr),hv=i==4?ss(0,.5,lt)*(j.air?0:.55):0,q=mixP(p,HV,hv);man(X,G-foot(q)*sc-j.h*M,sc,0,q,{eye:[.2,i==4?.5:j.air?-.5:0],blink:i==4&&sin(lt*5)>.8,mouth:i==4?.7:j.air?1.1:.35,big:j.air?1.2:1,gc:'#ffffff'});return}
  if(S<5.999&&i<=6){// ten times the weight: he goes down on one knee
   const k=ss(.05,1.1,i==5?lt:9),sh=sin(t_*43)*3*k,q=mixP(HV,KN,k),d=i==6?S-5:0;c.save();c.translate(X,G);c.scale(1+.35*d,1-.5*d);man(sh,-foot(q)*sc*(1-.05*k),sc,lerp(0,.5,d),q,{eye:[.5,.7],mouth:1+.3*sin(t_*20),blink:sin(t_*9)>.6,gc:'#ffffff'});c.restore();return}
  if(i==6||S<6.55){// flat on his face
   const k=S-6,a=sin(t_*50)*2;c.save();c.translate(X+10+a,G-4);c.scale(1.05+k*.4,(.8+.03*sin(t_*9))*(1-k*.9));man(-20,-30,sc,1.5,{lean:0,la:[-2.9,-2.9+.1*sin(t_*6)],ra:[.25,.15],ll:[-.1,0],rl:[.12,.1]},{eye:[-.5,-.3],blink:sin(t_*4)>.7,mouth:1.2,gc:'#ffffff'});c.restore();return}
  // and then there is not much of him left to draw: a puddle with eyes
  const w=P([0,0,0,0,0,0,170,190,300,300]),h=P([0,0,0,0,0,0,60,30,7,7]);glow(X,G-h,w*1.1,'#ffffff',.5);c.fillStyle='#0b1424';c.beginPath();c.ellipse(X,G-h*.6,w+8,h+7,0,0,TAU);c.fill();c.fillStyle='#ffffff';c.beginPath();c.ellipse(X,G-h*.6,w,h,0,0,TAU);c.fill();const bl=sin(t_*2.6)>.93?.1:1,E=i>=8?13:10;for(const d of[-1,1]){const ex=X+d*26,ey=G-h*.7-(i>=8?24:2);if(i>=8){disc(ex,ey,27,'#0b1424');disc(ex,ey,21,'#ffffff')}c.fillStyle='#0b1424';c.beginPath();c.ellipse(ex+5*sin(t_*1.7),ey-(i==9?7:0),E*.72,E*bl,0,0,TAU);c.fill()}}
// ---------- sky and ground ----------
function sky(){c.fillStyle=lin(0,G,[0,PC(4,0)],[.6,PC(4,1)],[1,PC(4,2)]);c.fillRect(-200,-200,1480,2320);const st=P([.7,1,.05,0,0,0,0,.1,.8,1]);if(st>.02)for(let n=0;n<130;n++){let x=hh(n,1)*1080,y=hh(n,2)*1250;if(i==9&&!end){const e=pow(clamp((lt-.5-hh(n,5)*2.6)/1.8),2),a=e*3,X=x-CX,Y=y-CY;x=CX+(X*cos(a)-Y*sin(a))*(1-e);y=CY+(X*sin(a)+Y*cos(a))*(1-e)}disc(x,y,1.5+hh(n,3)*2.6,al('#eef4ff',st*(.4+.5*hh(n,4))))}
  const A=j=>clamp(1-abs(S-j)*1.6);let a=A(1);if(a>0){c.globalAlpha=a;glow(800,560,200,'#6ab8ff',.6);disc(800,560,92,'#2a78d0');c.save();c.beginPath();c.arc(800,560,92,0,TAU);c.clip();for(const[x,y,r]of[[770,530,40],[830,600,34],[850,520,22]])disc(x,y,r,'#4fa858');disc(760,600,60,'#ffffff30');disc(850,590,90,'#00000a66');c.restore();c.globalAlpha=1}
  a=A(2);if(a>0){c.globalAlpha=a;glow(790,560,170,'#fff0d8',.9);disc(790,560,34,'#fffaf0');c.globalAlpha=1}
  a=A(3)+A(4)*.0;if(a>0){c.globalAlpha=a;glow(820,540,260,'#fff3c0',.9);disc(820,540,60,'#fff6d0');for(const[x,y,s]of[[220,620,1],[560,520,.7],[960,740,.8]])for(const[q,w,r]of[[-50,0,40],[0,-16,54],[54,0,42]])disc(x+(q+t_*9)*s,y+w*s,r*s,'#ffffffd0');c.globalAlpha=1}
  a=A(4);if(a>0){c.globalAlpha=a*.55;for(let n=0;n<9;n++){const y=430+n*84,p=[[-50,y]];for(let x=-50;x<=1130;x+=40)p.push([x,y+14*sin(x*.01+n+t_*.8)]);for(let x=1130;x>=-50;x-=40)p.push([x,y+36+20*hh(n,1)+12*sin(x*.012+n*2+t_*.6)]);poly(p,n%2?'#c07a48':'#fff0d8')}c.fillStyle='#c0482a';c.beginPath();c.ellipse(820,690,120,52,0,0,TAU);c.fill();c.globalAlpha=1}
  a=A(6);if(a>0)for(let n=0;n<26;n++){const y=G-((t_*(.25+.3*hh(n,3))+hh(n,2))%1)*900,x=hh(n,1)*1080;glow(x+30*sin(t_*2+n),y,70+70*hh(n,4),'#ffb040',.3*a*clamp((y-430)/200))}
  a=A(7)+A(8);if(a>0)for(let n=0;n<7;n++){c.strokeStyle=al(S>7.5?'#e090ff':'#ffffff',.28*a);c.lineWidth=7;c.beginPath();c.ellipse(CX,G,120+n*130+((t_*130)%130),(120+n*130+((t_*130)%130))*.8,0,PI,TAU);c.stroke()}}
function ground(){const g=ss(5,8,S);if(i==9&&!end){for(let r=0;r<6;r++)for(let n=0;n<8;n++)sw(.25+hh(n,r+9)*1.9+r*.13,()=>{c.fillStyle=mix(PC(5,0),PC(5,1),r/5);c.fillRect(n*150-60,G+r*110,152,112);line([[n*150-58,G+r*110],[n*150+90,G+r*110]],4,'#00000030')});return}
  c.fillStyle=lin(G,1920,[0,PC(5,0)],[1,PC(5,1)]);c.fillRect(-200,G,1480,900);c.fillStyle='#00000026';c.fillRect(-200,G,1480,16);c.fillStyle=al('#2a3040',.75*(1-g));c.fillRect(-200,G+190,1480,150);for(let n=0;n<7;n++){c.fillStyle=al('#ffe9a0',.8*(1-g));c.fillRect(n*190-60,G+258,100,14)}
  const k=P([0,0,0,0,0,.45,1,1,.4,.4]);if(k>0)for(let n=0;n<15;n++){let x=hh(n,21)*1080,y=G+10;const p=[[x,y]];for(let m=0;m<5*k;m++){x+=(hh(n,m+30)-.5)*90;y+=46+30*hh(n,m+40);p.push([x,y])}if(p.length>1)line(p,9,S>5.6?al('#fff0b0',.5):'#00000060')}}
function apple(){if(i<1||i>5)return;const g=ST[i][1]*9.81,a=lt-(i==1?1.1:1.0);if(a<0)return;const h=max(0,3.1-g*a*a/2),y=G-h*M-15;disc(850,y,21,'#1c2438');disc(850,y,15,'#e0303c');line([[850,y-14],[855,y-24]],5,'#5a3a20')}
function bird(){const fall=i==4?max(0,lt-.15):0;if(i>4||i<2&&!0)return;if(i==4){const y=780+.5*24.8*M*fall*fall*.35;if(y<G-10)at_(300,y,1,fall*5,()=>wing(0));else at_(300,G-16,1,PI,()=>wing(0))}else at_(((t_-T0[2])*150)%1300-120+(i==3?0:0),780+20*sin(t_*3),1,0,()=>wing(t_))}
const wing=t=>{for(const w of[12,0]){const C=w?'#1c2438':'#ffffff';line([[-26,0],[26,0]],26+w,C);line([[0,-4],[-22,-34*sin(t*13)-6]],13+w,C)}disc(24,-4,4,'#0b1424');poly([[38,-5],[56,2],[38,8]],'#ff9a2a')};
function hole(){if(i!=9)return;const r=end?0:lerp(0,215,ss(.1,2.2,lt))*(1-ss(4.5,5.25,lt))*(1+.02*sin(t_*9));if(r<2)return;glow(CX,CY,r*3.4,'#8a5aff',.5);glow(CX,CY,r*2.2,'#ff8a3a',.6);at_(CX,CY,1,-.25+t_*.1,()=>{for(const fr of[0,1]){for(let n=0;n<8;n++){c.strokeStyle=al(mix('#ff5a1a','#fff3cf',1-n/8),.8-n*.07);c.lineWidth=r*.1;c.beginPath();c.ellipse(0,0,r*(1.35+n*.15),r*(.28+n*.035),0,fr?0:PI,fr?PI:TAU);c.stroke()}if(!fr){c.strokeStyle='#ffe9b8';c.lineWidth=r*.08;c.beginPath();c.arc(0,0,r*1.08,0,TAU);c.stroke();disc(0,0,r*1.04,'#000')}}})}
// ---------- labels ----------
function labels(){const s=end?0:i,d=ST[s],k=end?t_-BT-.5:i?lt:9;if(k<0)return;const p=1+.35*exp(-k*9);c.globalAlpha=clamp(k*8);
  if(s==0){const o=end?1:1-ss(3.4,4.2,t_);c.globalAlpha*=o;ol('WHAT IF GRAVITY',540,250,sans(96),'#ffffff',26);ol('KEPT GROWING?',540,356,sans(108),'#ffd83a',26);c.globalAlpha=clamp(k*8)}
  else{at_(540,270,p,0,()=>{c.font=sans(118);const w=c.measureText(d[0]).width,z=min(1,900/w);c.scale(z,z);ol(d[0],0,0,sans(118),'#ffffff',28)});ol(s==9?'GRAVITY ∞':'GRAVITY ×'+(d[1]>=1e4?d[1].toLocaleString('en-US'):d[1]<1?d[1].toFixed(2):d[1]),540,372,sans(d[1]>1e6?60:72),'#ffd83a',20)}
  if(!(s==9&&lt>3.2)){ol('YOU WEIGH',540,G+112,sans(44),'#ffffff',14);at_(540,G+192,p,0,()=>ol(d[2],0,0,sans(s>=8?76:92),s>=5?'#ff5a68':'#ffffff',22))}c.globalAlpha=1;
  // how high he got
  if(i>=1&&i<=5&&!end){const h=V0*V0/2/(d[1]*9.81),y=G-h*M-(i>1?250:250),a=ss(i==1?2.4:i==5?2.3:1.15,i==1?2.7:i==5?2.5:1.35,lt);if(a>0){c.globalAlpha=a;const yy=G-h*M;c.setLineDash([16,14]);line([[440,yy],[720,yy]],6,'#ffd83a');c.setLineDash([]);ol(i==5?'NO JUMP':'JUMP '+(h>=1?h.toFixed(1)+' m':(h*100).toFixed(0)+' cm'),i==1?270:585,i==1?yy+20:max(yy-(i==5?330:i==2?330:300),470),sans(56),'#ffd83a',18);c.globalAlpha=1}}
  // thought
  const b=s==0?t_-.2:lt-(s==9?.35:s>=6?.75:.12);if(b>0&&!end&&!(s==9&&lt>2.4)){const a=s>=1&&s<=5?1-ss(s==1?2.0:s==5?2.0:.9,s==1?2.25:s==5?2.2:1.1,lt):1;const y=s==0?G-770+40*sin(zt):s>=7?G-130:s==6?G-170:G-(s==5?300:s==1?620:360);if(a>0){c.globalAlpha=a*clamp(b*7);ol(d[6],s==0?700:585,y,sans(58,800),'#ffffff',18);c.globalAlpha=1}}}
function draw(t){t_=t;i=9;while(i&&t<T0[i])i--;lt=t-T0[i];end=t>=BT;zt=end?t-TOTAL:t;S=end?0:i?i-1+ss(0,i>=7?.35:.6,lt):0;
  c.setTransform(u,0,0,u,0,0);c.globalAlpha=1;c.save();const sk=i&&!end?[0,3,4,5,12,24,34,46,52,16][i]*exp(-lt*4)+(i==9?7*ss(.5,3,lt)*(1-ss(4.4,5.2,lt)):0):0;c.translate(sk*sin(t*71),sk*cos(t*83));
  if(end){const b=ss(0,.5,t-BT);const s=S;S=9;sky();S=s;c.globalAlpha=b;sky();c.globalAlpha=1}else sky();
  if(i==9)hole();
  sw(.9,skyline);if(end){const b=ss(0,.8,t-BT);c.save();c.translate(0,(1-b)*700);ground();c.restore()}else ground();
  sw(.35,tree);sw(.1,house);apple();bird();sw(.7,car);sw(1.3,dog);sw(2.0,me);c.restore();
  if(end){const f=t-BT;glow(CX,CY,1500,'#ffffff',exp(-f*5));if(f<.12){c.fillStyle=al('#ffffff',.9);c.fillRect(0,0,1080,1920)}}
  const g=c.createRadialGradient(540,900,700,540,960,1250);g.addColorStop(0,'#00000000');g.addColorStop(1,'#00000088');c.fillStyle=g;c.fillRect(0,0,1080,1920);labels()}
window.info={frames:floor(TOTAL*FPS),fps:FPS,T0,BT,total:TOTAL,st:ST.map(s=>[s[0],s[1],s[3]])};window.frame=(n,q=.93)=>{draw(n/FPS);return cv.toDataURL('image/jpeg',q)};window.ready=1;
