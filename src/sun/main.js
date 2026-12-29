// THE SUN IS GONE: what happens to one street, minute by minute, after the sun vanishes. Flat 2D canvas, 1080x1920.
import {SEG,at,END} from './voice.js';
const W=+(new URLSearchParams(location.search).get('w')||1080),H=W*16/9,FPS=30,u=W/1080,TOTAL=END+.9;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2,{sin,cos,abs,max,min,floor,PI,exp}=Math;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(lerp(v,y[i],k)).toString(16).padStart(2,'0')).join('')};
const sans=(s,w=900)=>`${w} ${s}px Inter Display, Inter, DejaVu Sans`,mono=(s,w=700)=>`${w} ${s}px DejaVu Sans Mono`;
const txt=(s,x,y,f,col,al='center')=>{c.font=f;c.textAlign=al;c.fillStyle=col;c.fillText(s,x,y)};
const at_=(x,y,s,r,f)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);f();c.restore()};
const path=(d,fill,stroke,lw=6)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.lineJoin=c.lineCap='round';c.stroke(p)}};
const ell=(x,y,a,b,r,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,TAU);c.fill()};
const glow=(x,y,r,col,a=1)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.4,col+'55');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
// ---------- captions ----------
const CH=[];for(const s of SEG){let cur=[];const fl=()=>{if(cur.length)CH.push({w:cur,s:s.id}),cur=[]};for(const w of s.words){cur.push(w);if(/[?,]$/.test(w[1])||cur.length>=3||cur.map(x=>x[1]).join(' ').length>14)fl()}fl()}
CH.forEach((x,i)=>{x.a=x.w[0][0]-.04;const g=SEG.find(s=>s.id==x.s),n=CH[i+1];x.b=n&&n.s==x.s?n.w[0][0]-.04:g.end+.2});
const HOT=new Set(['ghost','dark','snow','know','three','two','one','freeze']);
function captions(t){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const hot=HOT.has(x.s),L=x.w.map(w=>w[1].toUpperCase());let f=hot?122:104;c.save();c.lineJoin='round';c.font=sans(f);const tot=()=>L.reduce((s,w)=>s+c.measureText(w).width,0)+28*(L.length-1);while(tot()>920)c.font=sans(--f);const p=1+.13*exp(-(t-x.a)*16);c.translate(540,1545);c.scale(p,p);let X=-tot()/2;c.textAlign='left';x.w.forEach((w,i)=>{const n=x.w[i+1]?.[0]??1e9,a=t>=w[0]-.04&&t<n-.04;c.strokeStyle='#020a12';c.lineWidth=26;c.strokeText(L[i],X,0);c.fillStyle=hot?(a?'#ffb52e':'#fff1d6'):a?'#ffd84a':'#fff';c.fillText(L[i],X,0);X+=c.measureText(L[i]).width+28});c.restore()}

const T=id=>at(id).t,Z=id=>at(id).end;
const circ=(x,y,r,col)=>ell(x,y,r,r,0,col);
const stars=(t,a,seed=7,n=190,h=1920,dx=0)=>{const r=rng(seed);for(let i=0;i<n;i++){const x=((r()*1160+dx*(.3+r()))%1160+1160)%1160-40,y=r()*h,q=r();c.globalAlpha=a*(.35+.65*r())*(.8+.2*sin(t*3+i));circ(x,y,1.2+q*q*q*4.2,i%7?'#ffffff':i%2?'#bcd6ff':'#ffe2b8')}c.globalAlpha=1};
const fill=(a,b)=>{const g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(-300,-300,1700,2600)};
const R=(x,y,w,h,col,r=0)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const line=(p,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()};
// ---------- actors ----------
function sun(x,y,r,t){glow(x,y,r*3.1,'#ffb040',.75);glow(x,y,r*1.7,'#ffe08a',.8);c.save();c.translate(x,y);for(let k=0;k<2;k++){c.rotate(t*(k?-.05:.07));c.fillStyle=k?'#ffc845':'#ff9a2e';c.beginPath();for(let i=0;i<=72;i++){const a=i/72*TAU,q=r*((k?1.0:1.07)+.028*sin(a*9+t*2.2)+.02*sin(a*16-t*3));c.lineTo(cos(a)*q,sin(a)*q)}c.fill()}circ(0,0,r*.86,'#ffe27a');circ(-r*.12,-r*.12,r*.62,'#fff3bd');c.restore()}
function earth(x,y,r,t,lit,ang=PI){c.save();c.translate(x,y);if(lit>0)glow(0,0,r*1.7,'#58b7ff',.45*lit);c.beginPath();c.arc(0,0,r,0,TAU);c.clip();c.fillStyle='#1f7fd0';c.fillRect(-r,-r,2*r,2*r);const land='M-60 -70 q30 -26 62 -10 q22 18 4 40 q-26 6 -30 30 q-26 4 -34 -22 Z M-14 14 q28 -8 36 16 q-4 34 -22 48 q-20 -22 -14 -64 Z M60 -56 q40 -20 74 0 q18 34 -14 50 q-30 -2 -30 26 q-24 4 -26 -30 Z M100 40 q24 -8 30 10 q-14 20 -32 10 Z';const o=((t*9)%240);for(const d of[-240,0,240]){c.save();c.scale(r/100,r/100);c.translate(o+d-60,0);c.fill(new Path2D(land),(c.fillStyle='#4fae5b','nonzero'));c.restore()}
  c.fillStyle='#ffffffb0';for(let i=0;i<5;i++){c.beginPath();c.ellipse((((i*61+t*14)%260)-130)*r/100,(-60+i*32)*r/100,r*.32,r*.055,0,0,TAU);c.fill()}
  const g=c.createLinearGradient(cos(ang)*r,sin(ang)*r,-cos(ang)*r,-sin(ang)*r);g.addColorStop(0,`rgba(3,7,20,${.55*(1-lit)})`);g.addColorStop(.42,`rgba(3,7,20,${lerp(.6,.12,lit)})`);g.addColorStop(.68,`rgba(3,7,20,${lerp(.68,.9,lit)})`);g.addColorStop(1,`rgba(3,7,20,${lerp(.75,.95,lit)})`);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
  if(lit<.5){const q=rng(5);for(let i=0;i<70;i++){const a=q()*TAU,d=Math.sqrt(q())*.9;c.globalAlpha=.9*(1-lit*2)*(.6+.4*sin(t*4+i));circ(cos(a)*d*r,sin(a)*d*r*.86,r*(.008+q()*.013),'#ffcf7a')}c.globalAlpha=1}
  c.restore();if(lit<1){c.save();c.globalAlpha=1-lit;const g=c.createRadialGradient(x-r*.2,y-r*.25,r*.55,x,y,r*1.02);g.addColorStop(0,'#5a8fd800');g.addColorStop(1,'#6fb0ff88');c.globalCompositeOperation='lighter';c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();glow(x,y,r*1.5,'#4a86ff',.35);c.restore()}}
function kid(x,y,s,o={}){at_(x,y,s,o.r||0,()=>{c.scale(o.d||1,1);const sk='#f2b48a',[top,pant,hair]=o.c||['#e8483f','#2f4b8f','#4a2b1c'],k=o.run?sin(o.t*11):0;
  line([[-14,60],[-16-k*30,112],[-22-k*46,150-abs(k)*8]],24,pant);line([[14,60],[16+k*30,112],[20+k*46,150-abs(k)*8]],24,pant);ell(-14-k*46,156-abs(k)*8,20,11,0,'#33271f');ell(28+k*46,156-abs(k)*8,20,11,0,'#33271f');
  path('M-34 -4 Q0 -20 34 -4 L38 74 Q0 86 -38 74 Z',top);const a=o.arm||[[34,14],[66,40]],b=o.arm2||[[-34,14],[-60,48]];line([[28,8],...a],19,top);line([[-28,8],...b],19,top);circ(...a.at(-1),12,sk);circ(...b.at(-1),12,sk);
  c.save();c.translate(0,-62);c.rotate(o.head||0);circ(0,0,58,sk);path('M-60 4 Q-66 -66 0 -68 Q66 -66 60 0 Q40 -34 6 -32 Q-34 -30 -44 -4 Q-48 10 -60 4 Z',hair);if(o.hat){path('M-62 -10 Q-60 -78 0 -78 Q60 -78 62 -10 Z',o.hat);R(-66,-22,132,24,'#ffffff',12);circ(0,-82,16,'#fff')}ell(14,6,6.5,9,0,'#241814');ell(42,6,6,9,0,'#241814');ell(2,24,11,7,0,'#ef8d7480');if(o.wow)ell(30,30,8,11,0,'#7a2b25');else line([[20,27],[30,32],[40,27]],5,'#8a4234');c.restore()})}
function dog(x,y,s,t,d=1){at_(x,y,s,0,()=>{c.scale(d,1);const k=sin(t*12)*14;for(const [q,v] of[[-44,k],[-28,-k],[34,-k],[50,k]])line([[q,20],[q+v,62]],15,'#a8683a');ell(0,0,68,36,0,'#c98346');line([[-62,-10],[-96,-44+sin(t*20)*12]],14,'#c98346');circ(70,-36,34,'#c98346');ell(98,-26,22,15,0,'#e6b27c');circ(116,-30,7,'#2a1a14');ell(56,-40,13,27,.35,'#8a4f2a');circ(80,-44,5,'#2a1a14')})}
const kite=(x,y,s,r)=>at_(x,y,s,r,()=>{path('M0 -80 L54 0 L0 92 L-54 0 Z','#ff5a4e');path('M0 -80 L54 0 L0 0 Z M0 92 L-54 0 L0 0 Z','#ffd23d');line([[0,92],[-16,130],[14,165],[-8,205]],7,'#fff');for(const [a,b] of[[-16,130],[14,165],[-8,205]])path(`M${a-18} ${b-9} l36 18 v-18 l-36 18 Z`,'#58c3ff')});
function flakes(t,n,seed,sz,col,sp,al=1){const r=rng(seed);for(let i=0;i<n;i++){const q=r(),y=((r()*2100+t*sp*(.5+q))%2100)-90,x=((r()*1240+sin(t*.8+i)*50+t*sp*.22)%1240)-80;c.globalAlpha=al*(.45+.55*r());circ(x,y,sz*(.35+q),col)}c.globalAlpha=1}
// ---------- the one place we keep coming back to ----------
// L 1 day … 0 dark; sn 0 … 1 snow; o: kids, win (lit windows 0..1), lamp, star, air
const SX=770,SY=560;
function town(t,L,sn,o={}){const day=['#2f9be8','#c9efff'];fill(L?day[0]:'#02040d',L?day[1]:o.air?'#04102c':'#0a1230');
  if(!L){stars(t,o.star??1,7,o.air?330:200,1250);if(o.air){c.save();c.globalAlpha=.35;c.globalCompositeOperation='lighter';c.translate(540,520);c.rotate(-.6);const g=c.createLinearGradient(0,-230,0,230);g.addColorStop(0,'#5a78ff00');g.addColorStop(.5,'#7f9cff66');g.addColorStop(1,'#5a78ff00');c.fillStyle=g;c.fillRect(-1300,-230,2600,460);c.restore()}}
  if(L){if(o.ghost!=null&&o.ghost>0){const g=o.ghost,f=sin(t*41)>.2?1:.25;c.save();c.globalAlpha=1-g*f;sun(SX,SY,105,t);c.restore();c.save();c.globalAlpha=g;c.setLineDash([26,20]);c.lineDashOffset=-t*40;c.lineWidth=9;c.strokeStyle='#fff';c.beginPath();c.arc(SX,SY,112,0,TAU);c.stroke();c.restore()}else sun(SX,SY,105,t);
   for(const [x,y,s] of[[190,480,1],[930,800,.7],[420,760,.55]])at_(x+sin(t*.12+x)*40+t*5,y,s,0,()=>{for(const q of[[-90,10,60],[-20,-22,86],[70,6,64]])circ(...q,'#ffffff');R(-140,6,270,62,'#ffffff',31)})}
  c.save();
  const G=sn>.02?mix('#6dbb4a','#e9f3ff',clamp(sn*5)):'#6dbb4a',G2=sn>.02?mix('#4d9c3c','#cfe0f5',clamp(sn*5)):'#4d9c3c';
  // skyline, far hills
  const r=rng(21);for(let i=0;i<13;i++){const w=52+r()*40,h=110+r()*260,x=-20+i*50,y=1160-h;R(x,y,w,h+60,i%2?'#7f9fc4':'#94b2d2');if(sn>.05)R(x-3,y-8,w+6,14+sn*20,'#f2f7ff',7)}
  path('M-300 1190 Q100 1090 480 1160 Q800 1080 1400 1170 L1400 1500 L-300 1500 Z',G2);
  // house
  path('M690 940 h270 v290 h-270 Z','#f6e2bf');path('M655 950 L825 800 L995 950 Z','#c8493d');R(900,815,40,90,'#8d4a3c');R(795,1100,70,130,'#7a4a2c',6);for(const x of[715,880])R(x,1000,62,72,'#5d86a6',5);R(794,868,62,54,'#5d86a6',5);if(sn>.03)path('M645 956 L825 796 L1005 956 L1005 '+(956-sn*4)+` Q900 ${880-sn*60} 825 ${790-sn*46} Q740 ${880-sn*60} 645 ${952-sn*4} Z`,'#f2f7ff');
  path('M-300 1230 Q200 1170 600 1225 Q900 1260 1400 1210 L1400 2200 L-300 2200 Z',G);
  // street lamp
  line([[590,1240],[590,960],[625,935]],13,'#4b5563');R(608,926,56,20,'#4b5563',8);
  // tree with a swing
  const bare=sn>.1;line([[205,1290],[215,1080],[205,900]],52,'#6d4429');line([[212,1060],[330,960],[400,930]],26,'#6d4429');line([[208,980],[110,880]],24,'#6d4429');line([[206,920],[260,800]],20,'#6d4429');line([[330,960],[350,880]],13,'#6d4429');if(!bare)for(const q of[[90,860,95],[205,790,125],[320,850,100],[150,940,70],[400,910,58]])circ(q[0],q[1],q[2],q[0]%4?'#3f9a45':'#57b352');else for(const [x,y] of[[110,876],[260,796],[400,926],[350,876],[205,892]])ell(x,y,34*clamp(sn*2+.3),10+sn*10,0,'#f2f7ff');
  const sw=o.kids?sin(t*2.4)*.42:sin(t*.9)*.04,sx=375,sy=935,len=270,ex=sx+sin(sw)*len,ey=sy+cos(sw)*len;
  if(sn<.7){line([[sx-22,sy],[ex-22,ey]],5,'#e9dcc0');line([[sx+22,sy],[ex+22,ey]],5,'#e9dcc0');R(ex-42,ey,84,14,'#8a5a34',5)}
  if(o.kids){kid(ex,ey-66,.6,{r:-sw,c:['#ffd23d','#7a4bb0','#1f1a1a'],arm:[[36,-10],[34,-48]],arm2:[[-36,-10],[-34,-48]],t,wow:o.look,head:o.look?-.25:0});
    const kx=o.look?640:600+sin(t*.8)*70,d=cos(t*.8)>0?1:-1,qx=560+sin(t*.8)*120,qy=690+sin(t*1.7)*34;if(!o.look){c.strokeStyle='#ffffffcc';c.lineWidth=4;c.beginPath();c.moveTo(kx+30*d,1240);c.quadraticCurveTo(kx-20,980,qx,qy+80);c.stroke();kite(qx,qy,.95,.3+sin(t*1.7)*.2)}kid(kx,1262,.82,{d:o.look?1:d,run:!o.look,t,head:-.22,wow:o.look,arm:o.look?[[44,20],[60,50]]:[[44,-20],[38,-60]]});dog(o.look?860:kx-190*d,1362,.72,o.look?0:t,o.look?-1:d)}
  if(bare&&sn<.99)kite(330,905,.75,.55);
  // snow drift rising in front
  if(sn>.02){const h=1330-sn*430;path(`M-300 ${h+40} Q60 ${h-70*sn} 420 ${h+30} Q760 ${h+90} 1400 ${h-60*sn} L1400 2200 L-300 2200 Z`,'#e9f2ff');path(`M-300 ${h+210} Q300 ${h+110} 700 ${h+220} Q1000 ${h+270} 1400 ${h+180} L1400 2200 L-300 2200 Z`,'#d3e2f7')}
  else{const q=rng(9);for(let i=0;i<34;i++){const x=q()*1080,y=1330+q()*520;line([[x,y],[x+4,y-20]],6,'#58a63d');if(i%4==0)circ(x+4,y-26,8,i%8?'#fff':'#ffd23d')}}
  c.restore();
  if(!L){c.save();c.globalCompositeOperation='multiply';c.fillStyle=o.air?'#3a4f8a':'#1d2a58';c.beginPath();c.rect(-300,600,1700,1700);const g=c.createLinearGradient(0,600,0,690);g.addColorStop(0,'#fff');g.addColorStop(1,o.air?'#35497f':'#1b2752');c.fillStyle=g;c.fill();c.restore();
    const w=o.win??1,q=rng(33);if(w>0){for(let i=0;i<70;i++){const x=6+q()*600,y=930+q()*215,on=q()<w;if(on&&(sn<.4||y<1330-sn*430-10))R(x,y,9,13,'#ffd27a')}for(const [x,y,a,b] of[[715,1000,62,72],[880,1000,62,72],[794,868,62,54]])if(sn<.6||y<900){c.globalAlpha=clamp(w*1.6);R(x,y,a,b,'#ffd98a',5);c.globalAlpha=1;glow(x+31,y+34,130,'#ffb84a',.5*clamp(w*1.6))}}
    if(o.lamp){glow(636,955,330,'#ffd58a',.7*o.lamp);c.save();c.globalCompositeOperation='lighter';c.fillStyle=`rgba(255,210,130,${.16*o.lamp})`;c.beginPath();c.moveTo(610,946);c.lineTo(664,946);c.lineTo(850,1420);c.lineTo(420,1420);c.fill();c.restore()}}
}
// ---------- space ----------
const sunX=270,sunY=640,eX=860,eY=1130;
function popScene(t){const tp=T('gone')+(at('gone').words.find(w=>/disapp/i.test(w[1]))[0]-T('gone'))+.12,k=t-tp,z=1+.1*ss(tp,tp+3,t);fill('#050716','#0b0a24');stars(t,.9);c.save();c.translate(560,900);c.scale(z,z);c.translate(-560,-900);
  if(k<0){sun(sunX,sunY,235*(k>-.14?1+.12*sin((k+.14)/.14*PI):1),t)}else{const q=clamp(k/.16);if(q<1)sun(sunX,sunY,235*(1-q)+4,t);
    c.save();c.globalCompositeOperation='lighter';const rr=1500*(1-exp(-k*4));c.strokeStyle=`rgba(255,220,140,${.8*exp(-k*3)})`;c.lineWidth=60*exp(-k*2)+4;c.beginPath();c.arc(sunX,sunY,rr*.4,0,TAU);c.stroke();c.restore();c.save();c.globalAlpha=.6;c.setLineDash([22,18]);c.lineWidth=6;c.strokeStyle='#ffffff88';c.beginPath();c.arc(sunX,sunY,235,0,TAU);c.stroke();c.restore();if(k<.1){c.fillStyle=`rgba(255,240,200,${1-k/.1})`;c.fillRect(-300,-300,1700,2600)}}
  earth(eX,eY,125,t,1);circ(eX+190,eY-120,26,'#cfd3da');c.restore()}
function lightScene(t){const a=T('because'),k=clamp((t-a+.2)/(Z('because')-a+.3)),y=930;fill('#050716','#0b0a24');stars(t,.8,8);c.save();c.globalAlpha=.7;c.setLineDash([18,16]);c.lineWidth=6;c.strokeStyle='#ffffffaa';c.beginPath();c.arc(170,y,120,0,TAU);c.stroke();c.restore();txt('NO SUN',170,y+16,sans(44),'#ffffffaa');
  const x=lerp(300,770,k*k*(3-2*k));c.save();c.globalCompositeOperation='lighter';const g=c.createLinearGradient(x,0,880,0);g.addColorStop(0,'#ffe38acc');g.addColorStop(1,'#ffc04a55');c.fillStyle=g;c.beginPath();c.moveTo(x,y-34);c.lineTo(880,y-90);c.lineTo(880,y+90);c.lineTo(x,y+34);c.fill();for(let i=0;i<9;i++){const q=(i/9+t*.5)%1,X=lerp(x,850,q);line([[X,y-30+((i*37)%60)],[X+54,y-30+((i*37)%60)]],6,'#fff2c0aa')}c.restore();glow(x,y,120,'#ffe9a8',.9);earth(890,y,125,t,1);
  txt('LAST SUNLIGHT',540,y-190,sans(62),'#ffd84a');txt('150,000,000 km',540,y+230,sans(62),'#fff');line([[300,y+280],[770,y+280]],6,'#ffffff88');line([[320,y+264],[300,y+280],[320,y+296]],6,'#ffffff88');line([[750,y+264],[770,y+280],[750,y+296]],6,'#ffffff88')}
function moonScene(t){const m=at('goes').words.find(w=>/^goes/i.test(w[1]))[0],k=ss(m,m+.35,t);fill('#050a1f','#14204a');stars(t,1,9);const x=560,y=720,r=235;if(k<1){c.save();c.globalAlpha=1-k;glow(x,y,560,'#cfdcff',.6);c.restore()}
  circ(x,y,r,'#eef0ea');for(const q of[[-80,-60,52],[60,-100,34],[90,50,60],[-40,90,40],[-130,50,26],[20,-10,24],[30,140,28]])circ(x+q[0],y+q[1],q[2],'#cfd3cf');c.save();c.beginPath();c.arc(x,y,r+3,0,TAU);c.clip();c.fillStyle='#070c20';c.fillRect(x-r-5+0,y-r-5,(2*r+10)*k,2*r+10);c.restore();
  const q=rng(14);for(let i=0;i<12;i++){const w=80+q()*50,h=160+q()*330,X=-30+i*96;R(X,1330-h,w,900,'#090d20');for(let j=0;j<9;j++)if(q()<.55)R(X+14+(j%3)*26,1330-h+26+floor(j/3)*44,14,20,'#ffcf7a')}
  R(-20,1290,1140,900,'#05070f');path('M620 1300 q-10 -90 40 -120 q-4 -40 -2 -52 l24 18 h26 l22 -18 q4 60 -10 78 q40 44 36 94 Z','#05070f');line([[628,1290],[570,1280],[548,1230+sin(t*2)*14]],17,'#05070f');if(k>.5){circ(686,1158,5,'#ffe27a');circ(712,1158,5,'#ffe27a')}
  c.globalAlpha=.85;txt('THE NIGHT SIDE',540,1000+400*0+20,sans(1),'#0000');c.globalAlpha=1}
function planetScene(t){const a=T('then'),b=Z('planets')+.15;fill('#02040d','#0a1230');stars(t,1,10);const P=[[230,620,46,'#fff0c0','VENUS'],[840,560,40,'#ff7a52','MARS'],[330,880,92,'#e8b98a','JUPITER'],[800,930,70,'#f0d79a','SATURN']];P.forEach(([x,y,r,col,n],i)=>{const off=lerp(a+.55,b-.35,i/3),k=1-ss(off,off+.16,t);if(k>0){c.save();c.globalAlpha=k;glow(x,y,r*3,col,.6);if(i==3){c.lineWidth=15;c.strokeStyle='#cda766';c.beginPath();c.ellipse(x,y,r*1.85,r*.5,-.3,0,TAU);c.stroke()}circ(x,y,r,col);if(i==2){c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();for(const [v,h] of[[-46,16],[-12,22],[30,14],[58,12]])R(x-r,y+v,2*r,h,'#b97d55');ell(x+34,y+36,20,12,0,'#c4523a');c.restore()}if(i==3){c.lineWidth=15;c.strokeStyle='#e0bd7c';c.beginPath();c.ellipse(x,y,r*1.85,r*.5,-.3,.15,PI-.15);c.stroke()}c.restore()}else{const q=t-off-.16;if(q<.5){c.globalAlpha=1-q*2;c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(x,y,r*(1+q),0,TAU);c.stroke();c.globalAlpha=1}}c.globalAlpha=.35+.6*k;txt(n,x,y+r+58,sans(36,800),k>.5?'#fff':'#6b7694');c.globalAlpha=1});
  path('M-300 1360 Q300 1210 640 1290 Q900 1340 1400 1280 L1400 2200 L-300 2200 Z','#04060e');at_(640,1180,1,0,()=>{line([[60,96],[20,20]],8,'#0b1024');line([[60,96],[100,20]],8,'#0b1024');line([[20,50],[110,-44]],30,'#1a2347')});kid(590,1160,.7,{c:['#131a38','#0b1024','#080b18'],arm:[[40,0],[70,-10]],wow:1,head:-.3});c.save();c.globalAlpha=.6;c.globalCompositeOperation='multiply';c.restore()}
function flyScene(t){const a=T('hold'),b=T('line'),s=T('speed');if(t<s-.1){fill('#02040d','#060a1c');stars(t,.9,11);const cx=470,cy=900,rx=380,A=-.35;c.save();c.globalAlpha=.55*(1-.75*ss(b-.2,b+.5,t));c.setLineDash([20,18]);c.lineWidth=6;c.strokeStyle='#7fb7ff';c.beginPath();c.arc(cx,cy,rx,0,TAU);c.stroke();c.setLineDash([12,14]);c.strokeStyle='#ffffff66';c.beginPath();c.arc(cx,cy,95,0,TAU);c.stroke();c.restore();
   const tb=b-.12,w=.75,an=A+(min(t,tb)-tb)*w;let x=cx+cos(an)*rx,y=cy+sin(an)*rx;const v=max(0,t-tb)*w*rx*1.15;x+=-sin(A)*v*.45;y+=cos(A)*v;if(v>0){const X=cx+cos(A)*rx,Y=cy+sin(A)*rx;line([[X,Y],[x,y]],9,'#ff6a4a');line([[X,Y],[X-sin(A)*2400*.45,Y+cos(A)*2400]],3,'#ff6a4a55')}else{const k=clamp((t-a)/.4);line([[lerp(cx,x,.27),lerp(cy,y,.27)],[lerp(cx,x,.83),lerp(cy,y,.83)]],7*(1-k)+.01,'#7fb7ff')}earth(x,y,92,t,0);if(t<a+1.1&&t>a){const k=(t-a)/1.1;c.globalAlpha=1-k;txt('GRAVITY: OFF',cx,cy+250,sans(54),'#ff6a4a');c.globalAlpha=1}}
  else{const k=t-s,f=T('into');fill('#010208','#050818');c.save();c.translate(540,900);c.rotate(.3);const r=rng(12);for(let i=0;i<90;i++){const x=(r()-.5)*1700,sp=900+r()*1700,y=((r()*2600+k*sp)%2600)-1300;c.globalAlpha=.25+.6*r();line([[x,-y],[x,-y-60-sp*.07]],2+r()*4,'#cfe0ff')}c.globalAlpha=1;c.restore();const q=ss(f-.15,Z('into')+.6,t);earth(540,900+sin(t*2)*6,lerp(330,26,q),t,0)}}
// ---------- sealed ocean and the vents below it ----------
function oceanScene(t){const a=T('month'),k=ss(a,Z('m2'),t),y=880;fill('#02040d','#0a1230');stars(t,1,13,170,y);path(`M-300 ${y} H1400 V2300 H-300 Z`,'#0a2c4e');const g=c.createLinearGradient(0,y,0,1920);g.addColorStop(0,'#0d3a63');g.addColorStop(1,'#020812');c.fillStyle=g;c.fillRect(-300,y,1700,1400);
  at_(640,y-6+(1-k)*sin(t*2)*12,1.15,-.05-.05*k,()=>{path('M-300 -70 L290 -86 L236 60 H-250 Z','#a5362e');path('M-300 -70 L290 -86 L280 -54 L-292 -36 Z','#e9ecef');R(-210,-190,190,116,'#dfe5ea',8);R(-180,-250,110,66,'#c9d1d8',8);R(-20,-170,54,94,'#e0813a');for(let i=0;i<4;i++)R(-195+i*42,-160,26,26,'#22304a',4);if(k<.7)for(let i=0;i<4;i++)R(-195+i*42,-160,26,26,'#ffd27a',4);line([[150,-80],[150,-240]],10,'#c9d1d8');for(let i=0;i<9;i++)path(`M${-280+i*62} -40 l8 ${46*k} l10 ${-46*k} Z`,'#e9f4ff');path('M-300 -76 L290 -92 L286 '+(-92-22*k)+' Q0 '+(-88-40*k)+' -296 '+(-76-22*k)+' Z','#f2f8ff')});
  const d=30+230*k;path(`M-300 ${y-8} H1400 V${y+d} L1200 ${y+d+30} L1020 ${y+d-24} L860 ${y+d+40} L640 ${y+d-14} L450 ${y+d+34} L240 ${y+d-22} L60 ${y+d+26} L-300 ${y+d} Z`,'#bfe0f6');path(`M-300 ${y-8} H1400 V${y+24} H-300 Z`,'#f4faff');c.save();c.globalAlpha=k;for(const p of[[[120,y+20],[170,y+90],[140,y+170]],[[520,y+20],[480,y+110],[540,y+180]],[[900,y+20],[950,y+100],[910,y+190]]])line(p,6,'#7fb4d8');c.restore();
  at_(lerp(1000,300,clamp((t-a)/3.4)),1300,.62,.02*sin(t*2),()=>{const f=sin(t*2)*30;path(`M600 ${f} Q540 ${-50+f*.5} 420 -30 Q240 -120 -60 -130 Q-420 -140 -560 -110 Q-640 -80 -630 0 Q-620 80 -540 90 Q-300 100 -60 110 Q200 70 420 20 Q540 ${40+f*.5} 600 ${f} l80 -80 q-10 60 -30 84 q36 40 30 90 Z`,'#123f66');circ(-420,10,8,'#bfe0f6')})}
function ventScene(t){const a=T('deep')-.1,b=T('vents'),k=ss(a,b+.1,t),cam=k*2600;fill(mix('#0d3a63','#01030a',k),mix('#062038','#01030a',k));
  if(cam<900){path(`M-300 ${-900-cam} H1400 V${420-cam} L1100 ${470-cam} L820 ${400-cam} L560 ${480-cam} L300 ${400-cam} L-300 ${450-cam} Z`,'#bfe0f6');line([[200,-100-cam],[260,120-cam],[210,330-cam]],8,'#7fb4d8');line([[760,-100-cam],[700,150-cam],[780,340-cam]],8,'#7fb4d8')}
  const r=rng(15);for(let i=0;i<90;i++){const y=((r()*2200-cam*(.5+r()))%2200+2200)%2200-100,x=r()*1080,l=30*sin(k*PI)*4;c.globalAlpha=.4;line([[x,y],[x,y+l+.1]],3+r()*4,'#bcd9ea')}c.globalAlpha=1;
  const o=2600-cam;if(o>1700)return;c.save();c.translate(0,o);const e=ss(T('alive')-.2,T('alive')+.7,t);glow(540,1230,900,'#ff6a2a',.35+.25*e);
  for(const [x,h,w] of[[330,470,120],[620,640,150],[850,380,110]]){for(let i=0;i<16;i++){const q=(i/16+t*.22+x*.01)%1;c.globalAlpha=.5*(1-q);circ(x+sin(q*7+t+x)*50*q,1290-h-q*640,34+q*110,'#2a2f3d')}c.globalAlpha=1;path(`M${x-w} 1330 Q${x-w*.55} ${1290-h*.5} ${x-w*.34} ${1290-h} L${x+w*.34} ${1290-h-14} Q${x+w*.5} ${1290-h*.5} ${x+w} 1330 Z`,'#3b2b2d');path(`M${x-w*.34} ${1290-h} L${x+w*.34} ${1290-h-14} L${x+w*.2} ${1290-h+50} L${x-w*.2} ${1290-h+40} Z`,'#ff8a3a');glow(x,1290-h,170,'#ff9a4a',.9);line([[x-w*.2,1290-h*.75],[x-w*.05,1290-h*.5],[x-w*.25,1290-h*.25]],9,'#ff6a2a')}
  path('M-300 1310 Q200 1250 560 1300 Q900 1270 1400 1320 L1400 2300 L-300 2300 Z','#2a2026');const w=rng(16);for(let i=0;i<26;i++){const x=w()*1080,h=(110+w()*190)*ss(T('vents')+i*.02,T('alive')+.2+i*.03,t),y=1310+w()*60,s=sin(t*1.6+i)*16;if(h<8)continue;c.strokeStyle='#efe6da';c.lineWidth=22;c.lineCap='butt';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,y-h*.5,x+s,y-h);c.stroke();ell(x+s*1.2,y-h-26,17,36,s*.012,'#e8352e');ell(x+s*1.2-5,y-h-32,5,20,s*.012,'#ff8a7a')}
  for(let i=0;i<9;i++){const x=(i*150+t*46*(i%2?1:-1)+3000)%1200-60,y=1000+((i*83)%250)+sin(t*2+i)*20;at_(x,y,.9*e+.01,sin(t*3+i)*.1,()=>{c.scale(i%2?1:-1,1);path('M44 0 Q20 -26 -20 -16 Q-46 -6 -58 12 L-64 -4 L-70 16 L-50 20 Q-10 18 44 0 Z','#ffd9cf');for(let j=0;j<4;j++)line([[24-j*14,6],[20-j*14,20+sin(t*14+j)*4]],4,'#ffb7a6');line([[40,-4],[84,-26]],3,'#ffd9cf');circ(32,-6,4,'#2a1a14')})}c.restore()}
// ---------- edit ----------
const CUT=()=>[['pop',0],['town',T('blue')-.12],['light',T('because')-.12],['ghost',T('eight')-.12],['moon',T('moon')-.2],['planet',T('then')-.12],['fly',T('hold')-.12],['week',T('week')-.12],['ocean',T('month')-.12],['year',T('year')-.12],['air',T('air')-.12],['vent',T('deep')-.12],['end',T('scary')-.12]];
const cuts=CUT();
const cam=(x,y,z,f)=>{c.save();c.translate(540,960);c.scale(z,z);c.translate(-x,-y);f();c.restore()};
const chip=(top,big,col='#fff')=>{c.save();c.lineJoin='round';c.textAlign='center';c.font=mono(40);c.strokeStyle='#050816cc';c.lineWidth=14;c.strokeText(top,540,190);c.fillStyle='#ffffffdd';c.fillText(top,540,190);c.font=sans(140);c.lineWidth=26;c.strokeText(big,540,325);c.fillStyle=col;c.fillText(big,540,325);c.restore()};
const mmss=s=>`${String(floor(s/60)).padStart(2,'0')}:${String(floor(s%60)).padStart(2,'0')}`;
const left=t=>{const a=T('nobody'),b=T('three')-.02;if(t<a)return 500;if(t<b)return lerp(500,3.99,Math.pow((t-a)/(b-a),1.15));return t<T('two')?3:t<T('one')?2:t<T('one')+.62?1:0};
const DARK=T('dark')-.1;
function drawAt(fi){const t=fi/FPS;let i=cuts.findIndex((q,j)=>t>=q[1]&&(!cuts[j+1]||t<cuts[j+1][1]));const [n,t0]=cuts[i],k=t-t0;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.setLineDash([]);c.save();c.scale(u,u);const pop=at('gone').words.find(w=>/disapp/i.test(w[1]))[0]+.12;
  const sh=(t>pop&&n=='pop'?26*exp(-(t-pop)*6):0)+(n=='ghost'&&t>DARK?30*exp(-(t-DARK)*6):0)+(n=='fly'&&t>T('speed')?6:0);c.translate(sin(t*97)*sh,cos(t*83)*sh);
  if(n=='pop')popScene(t);
  if(n=='town')cam(540+k*6,960,1.04+k*.012,()=>town(t,1,0,{kids:1}));
  if(n=='light')lightScene(t);
  if(n=='ghost'){const g=ss(T('ghost')-.05,T('ghost')+.35,t),b=T('three')-.12;if(t<b){const z=lerp(1.15,2.5,ss(t0,T('ghost')+.5,t));cam(lerp(560,SX,ss(t0,T('ghost')+.3,t)),lerp(960,SY+70,ss(t0,T('ghost')+.3,t)),z,()=>town(t,1,0,{kids:1,ghost:g}))}
    else if(t<DARK)cam(540,960,1.04+.02*(t-b),()=>town(t,1,0,{kids:1,look:t>T('one')-.1}));
    else{const q=t-DARK;cam(540,960,1.1+q*.012,()=>town(t,0,0,{kids:1,look:1,star:ss(.1,1.2,q),win:ss(.7,2.2,q),lamp:q>.62&&!(q>.74&&q<.82)?1:0}));c.fillStyle=`rgba(0,0,0,${1-ss(.05,.75,q)})`;c.fillRect(-300,-300,1700,2600)}}
  if(n=='moon')moonScene(t);if(n=='planet')planetScene(t);if(n=='fly')flyScene(t);
  if(n=='week'){cam(540,960,1.04+k*.015,()=>town(t,0,.12+.2*ss(0,3,k),{win:.8,lamp:1}));flakes(t,110,3,9,'#eaf3ff',330)}
  if(n=='ocean'){oceanScene(t);flakes(t,50,4,7,'#eaf3ff',260,.8)}
  if(n=='year'){const w=.32*(1-ss(T('y3')-.2,T('y3')+1.0,t));cam(540,960,1.06+k*.014,()=>town(t,0,.72,{win:w}));flakes(t,60,5,7,'#dfeaff',520,.7)}
  if(n=='air'){cam(540,930,1.05+k*.018,()=>town(t,0,.96,{win:0,air:1}));const q=ss(T('air')+.3,T('falls')+.3,t);flakes(t,40+floor(170*q),6,13,'#9fd0ff',120,.9);c.save();c.globalCompositeOperation='lighter';const r=rng(6);for(let j=0;j<26*q;j++){const y=((r()*2100+t*70*(1+r()))%2100)-90,x=r()*1080+sin(t*.7+j)*40;glow(x,y,46,'#6fb4ff',.5);line([[x-13,y],[x+13,y]],3,'#dff0ff');line([[x-6,y-11],[x+6,y+11]],3,'#dff0ff');line([[x+6,y-11],[x-6,y+11]],3,'#dff0ff')}c.restore()}
  if(n=='vent')ventScene(t);
  if(n=='end'){const q=ss(T('look'),TOTAL-.15,t),z=lerp(1.04,3.4,q*q);cam(lerp(540,SX,ss(0,.7,q)),lerp(960,SY+40*(1-q),ss(0,.7,q)),z,()=>town(t,1,0,{kids:1}))}
  // countdown digits
  for(const [id,d] of[['three','3'],['two','2'],['one','1']]){const q=t-T(id);if(q>=0&&t<({three:T('two'),two:T('one'),one:DARK})[id]){const s=1+.5*exp(-q*14);at_(400,760,s,0,()=>{c.lineJoin='round';c.font=sans(430);c.textAlign='center';c.strokeStyle='#081022';c.lineWidth=44;c.strokeText(d,0,0);c.fillStyle='#ffd84a';c.fillText(d,0,0)})}}
  if(n!='fly'&&n!='pop'){const v=c.createRadialGradient(540,900,640,540,930,1300);v.addColorStop(0,'#0000');v.addColorStop(1,n=='town'||n=='end'?'#04102a66':'#01030ac0');c.fillStyle=v;c.fillRect(-60,-60,1200,2040)}
  // clock
  const D='AFTER THE LIGHT DIED';
  if(t>T('nobody')-.1&&t<DARK){const l=left(t);chip('LIGHT RUNS OUT IN',mmss(l),l<60?'#ff6a4a':'#fff')}
  else if(n=='ghost'&&t>DARK+.5)chip(D,`+${max(1,floor(t-DARK))} SEC`);else if(n=='moon')chip(D,`+${min(9,2+floor(k*1.2))} SEC`);else if(n=='planet')chip(D,`+${1+floor(4.2*clamp(k/(Z('planets')-t0)))} H`);
  else if(n=='fly'&&t>T('speed')-.1&&t<T('into')){chip('EARTH, NO ORBIT','30 km/s','#ff8a5a')}
  else if(n=='week')chip('1 WEEK',`${Math.round(lerp(14,-1,ss(.2,T('w2')-t0+.9,k)))} °C`.replace('-','−'),'#9fdcff');else if(n=='ocean')chip(D,'2 MONTHS','#9fdcff');else if(n=='year')chip('1 YEAR',`${Math.round(lerp(-40,-73,ss(T('y2')-.2,T('y2')+1,t)))} °C`.replace('-','−'),'#7fc4ff');else if(n=='air')chip('THE AIR FREEZES',`${Math.round(lerp(-120,-218,ss(.2,T('falls')-t0+.4,k)))} °C`.replace('-','−'),'#6fb4ff');
  else if(n=='vent'&&t>T('alive')-.1)chip('BELOW THE ICE','STILL ALIVE','#ff9a4a');else if(n=='end'&&t>T('if')-.1)chip('SUN GONE FOR',mmss(420+floor(t-T('if'))),'#ff6a4a');
  captions(t);
  if(t>TOTAL-.18){c.fillStyle=`rgba(255,243,200,${clamp((t-TOTAL+.18)/.16)})`;c.fillRect(-60,-60,1200,2040)}c.restore();
  const r=rng(fi*13+1);c.fillStyle='#fff';for(let j=0;j<260;j++){c.globalAlpha=.02+.045*r();c.fillRect(r()*W,r()*H,2.6*u,2.6*u)}c.globalAlpha=1}
window.info={frames:floor(TOTAL*FPS),fps:FPS,seg:SEG,cuts,dark:DARK,pop:at('gone').words.find(w=>/disapp/i.test(w[1]))[0]+.12};
window.frame=(i,q=.93)=>{drawAt(i);return cv.toDataURL('image/jpeg',q)};window.ready=1;
