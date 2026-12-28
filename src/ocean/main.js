// THE BOTTOM: one continuous 2D dive from the surface to 10,900 m. Everything is drawn on a 1080x1920 canvas.
import {SEG,at,END} from './voice.js';
const W=+(new URLSearchParams(location.search).get('w')||1080),H=W*16/9,FPS=30,u=W/1080,TOTAL=END+2.6;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2,{sin,cos,abs,max,min,floor,PI,exp}=Math;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(lerp(v,y[i],k)).toString(16).padStart(2,'0')).join('')};
const sans=(s,w=900)=>`${w} ${s}px Inter Display, Inter, DejaVu Sans`,mono=(s,w=700)=>`${w} ${s}px DejaVu Sans Mono`;
const txt=(s,x,y,f,col,al='center')=>{c.font=f;c.textAlign=al;c.fillStyle=col;c.fillText(s,x,y)};
const at_=(x,y,s,r,f)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);f();c.restore()};
const path=(d,fill,stroke,lw=6)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.lineJoin=c.lineCap='round';c.stroke(p)}};
const ell=(x,y,a,b,r,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,TAU);c.fill()};
const glow=(x,y,r,col,a=1)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.4,col+'55');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
const dark=(x,y,r,a,col='1,4,9')=>{const g=c.createRadialGradient(x,y,r*.2,x,y,r);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(.6,`rgba(${col},${a*.55})`);g.addColorStop(1,`rgba(${col},${a})`);c.fillStyle=g;c.fillRect(-200,-200,1500,2400)};
const T=id=>at(id).t,Z=id=>at(id).end;
// ---------- the dive: stations, depth counter and scroll ----------
const ST=[['sink',0],['d40',40],['d200',200],['d332',332],['d1000',1000],['d3800',3800],['d8300',8336],['d8800',8849],['d9000',9000],['d10900',10900]].map(([id,d],i)=>({id,d,t:i?T(id)+.12:0}));
const JUMP=2600,DRIFT=34,FALL=1.25; // px between stations, px/s while there, seconds of falling
{let S=0;ST.forEach((s,i)=>{if(i){S+=DRIFT*(s.t-FALL-ST[i-1].t)+JUMP}s.S=S;s.leave=i<ST.length-1?ST[i+1].t-FALL:1e9})}
const where=t=>{let i=0;while(i<ST.length-1&&t>=ST[i].leave)i++;const s=ST[i],p=ST[i-1];if(i&&t<s.t){const k=clamp((t-p.leave)/FALL),e=k*k*(3-2*k),S0=p.S+DRIFT*(p.leave-p.t);return{i,k:e,p:i-1,fall:sin(k*PI),d:lerp(p.d,s.d,e),S:lerp(S0,s.S,e)}}return{i,k:1,p:i-1,fall:0,d:s.d,S:s.S+(s.id=='d10900'?0:DRIFT*(t-s.t))}};
const PAL=[['#3f9db8','#0a3a5e'],['#2590b4','#0b4a74'],['#0f5480','#052a4a'],['#0a3558','#03172c'],['#041222','#01060d'],['#082422','#020b0c'],['#0d0f26','#04040f'],['#08172c','#030a16'],['#180d14','#070409'],['#0d1016','#05060a']];
const LAMP=['#fff4c8'];
// ---------- actors ----------
const O='#04101a';
function limb(p,w,col,out=6){c.lineCap=c.lineJoin='round';for(const [k,l] of [[O,w+out*2],[col,w]]){c.strokeStyle=k;c.lineWidth=l;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()}}
function diver(x,y,s,r,t,o={}){at_(x,y,s,r,()=>{const k=sin(t*3.2),j=cos(t*3.2),suit=o.suit||'#1f2b38',hi=o.hi||'#ff8a2b';
  // far leg, tank, near leg, torso, head, arm with lamp (facing right, upright)
  const leg=(a,col)=>{const kx=6+a*26,ky=128,fx=-8+a*44,fy=208;limb([[0,58],[kx,ky],[fx,fy]],30,col);c.save();c.translate(fx,fy);c.rotate(.5+a*.35);path('M-14 -6 L14 -6 L30 86 Q8 98 -20 84 Z',hi,O,6);c.restore()};
  leg(-k*.8,mix(suit,'#000000',.35));
  path('M-62 -58 q0 -22 22 -22 q22 0 22 22 l0 96 q0 16 -22 16 q-22 0 -22 -16 Z','#c9d4dc',O,6);path('M-62 -20 h44',null,'#7d8b96',6);ell(-40,-84,9,9,0,'#7d8b96');
  leg(k*.8,suit);path('M-34 -58 Q-30 -84 4 -84 Q40 -82 40 -44 L32 60 Q4 78 -28 60 Z',suit,O,6);path('M-32 34 L36 34',null,hi,12);path('M-20 -74 Q2 -20 -14 34',null,hi,8);
  const a=o.aim??.5;limb([[14,-50],[34+j*2,-10],[84,-4+k*3]],25,mix(suit,'#ffffff',.08));c.save();c.translate(88,-4+k*3);c.rotate(a);path('M-14 -13 h44 v26 h-44 Z','#e8b23a',O,5);path('M30 -17 h14 v34 h-14 Z','#fff6d6',O,5);c.restore();
  ell(4,-124,47,49,0,O);ell(4,-124,41,43,0,suit);path('M8 -152 Q48 -154 46 -124 Q46 -98 12 -100 Z','#8fe6f5',O,6);ell(30,-126,5.5,8,0,O);path('M14 -142 l12 -4',null,'#ffffff',5);path('M20 -98 q20 2 24 12',null,'#56636e',12);path('M34 -90 Q-10 -60 -40 -84',null,'#56636e',7)});
  return[x+(88*cos(r)+4*sin(r))*s,y+(88*sin(r)-4*cos(r))*s]}
function beam(x,y,a,len,w,al=.5){c.save();c.globalCompositeOperation='lighter';c.translate(x,y);c.rotate(a);const g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,`rgba(255,240,190,${al})`);g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.beginPath();c.moveTo(20,-12);c.lineTo(len,-w);c.lineTo(len,w);c.lineTo(20,12);c.fill();c.restore();glow(x+cos(a)*30,y+sin(a)*30,90,'#fff0be',al*1.4)}
function bubbles(x,y,t,n,seed,sp=260,sc=1){const r=rng(seed);c.lineWidth=3;for(let i=0;i<n;i++){const k=(t*(.35+r()*.3)+r())%1,b=(5+r()*15)*sc;c.globalAlpha=.75*(1-k);c.strokeStyle='#d9f7ff';c.beginPath();c.arc(x+(r()-.5)*70+sin(t*4+i)*14,y-k*sp*1.8,b*(.6+k*.6),0,TAU);c.stroke()}c.globalAlpha=1}
function fish(x,y,s,d,col,t){at_(x,y,s,0,()=>{c.scale(d,1);const w=sin(t*12+x)*7;path(`M-30 0 Q0 -20 32 0 Q0 20 -30 0 M-26 0 L-48 ${-14+w} L-48 ${14+w} Z`,col);ell(18,-3,3,3,0,'#04101a')})}
function jelly(x,y,s,t,col){const p=sin(t*2.4)*.12;glow(x,y,170*s,col,.3);at_(x,y,s,sin(t*.7)*.12,()=>{c.scale(1+p,1-p);for(let i=0;i<7;i++){c.strokeStyle=col+'aa';c.lineWidth=i%2?5:10;c.beginPath();const x0=-54+i*18;c.moveTo(x0,8);for(let k=1;k<=8;k++)c.lineTo(x0*(1-k*.03)+sin(t*2.6+k*.8+i)*k*2.6,8+k*(i%2?30:21));c.stroke()}path('M-78 14 Q-80 -72 0 -78 Q80 -72 78 14 Q60 0 46 14 Q30 0 14 14 Q0 0 -16 14 Q-32 0 -48 14 Q-62 0 -78 14 Z',col+'cc',mix(col,'#ffffff',.5),5);ell(-26,-44,20,11,-.5,'#ffffff66')})}
function whale(x,y,s,t,col){at_(x,y,s,.04+sin(t*.5)*.03,()=>{const f=sin(t*1.3)*40;path(`M-620 ${-10+f} Q-560 ${-60+f*.6} -440 -30 Q-250 -120 60 -135 Q420 -150 560 -120 Q640 -100 640 -10 Q640 80 560 90 Q500 60 330 88 Q60 130 -200 60 Q-380 30 -450 10 Q-560 ${50+f*.7} -620 ${-10+f} Z`,col);path(`M-620 ${-10+f} q-90 -90 -170 -80 q30 60 60 90 q-60 40 -40 100 q90 -20 150 -110 Z`,col);path('M150 90 q-20 90 -110 130 q-20 -70 20 -130 Z',col);path('M640 52 Q480 40 380 84',null,'#02203a',7);ell(395,18,8,8,0,'#9fd6e8')})}
function angler(x,y,s,t,open,lit){at_(x,y,s,sin(t*.9)*.04,()=>{const a=clamp(lit);c.globalAlpha=a;const j=open*.5;
  path('M330 -20 Q470 -120 520 -90 Q470 0 520 110 Q450 110 330 40 Z','#2b1c22',O,8);
  path('M-250 -60 Q-160 -260 90 -240 Q330 -200 370 0 Q330 190 110 220 Q-60 240 -170 170 L-60 40 Z','#3a262b',O,9);path('M60 -236 q50 -80 130 -60 q-10 60 -30 90 Z','#2b1c22',O,7);path('M120 120 q90 30 110 110 q-90 0 -150 -70 Z','#2b1c22',O,7);
  for(let i=0;i<22;i++){const r=rng(i+4);ell(-40+r()*340,-160+r()*310,5+r()*11,4+r()*8,0,'#523840')}
  // mouth: upper jaw stays, lower jaw swings open
  path('M-250 -60 Q-120 -30 -10 30 Q-60 90 -170 120 Z','#12060a');c.save();c.translate(-10,40);c.rotate(-j);path('M20 0 Q-90 60 -235 40 Q-260 90 -200 130 Q-60 180 60 110 Z','#3a262b',O,9);for(let i=0;i<8;i++){const x0=-222+i*27,h=56+(i%3)*24;path(`M${x0} ${44+i*0} l10 ${-h} l13 ${h-3} Z`,'#e9f3e4',O,4)}c.restore();
  for(let i=0;i<9;i++){const x0=-240+i*26,y0=-60+i*9.5,h=50+((i*2)%3)*24;path(`M${x0} ${y0} l12 ${h} l12 ${-h+8} Z`,'#e9f3e4',O,4)}
  ell(-60,-128,40,38,0,O);ell(-60,-128,32,30,0,'#dff2d8');ell(-68,-124,10,12,0,O);path('M-110 -166 Q-60 -190 -14 -152',null,O,13);c.globalAlpha=1;
  // lure
  const lx=-330+sin(t*1.7)*16,ly=-250+cos(t*2.1)*14;c.globalAlpha=.25+.75*a;path(`M10 -236 Q-120 -430 ${lx} ${ly}`,null,'#523840',11);c.globalAlpha=1;const q=.8+.2*sin(t*9);glow(lx,ly,330*q,'#8dffd0',.9);ell(lx,ly,24,28,0,'#eafff5')})}
function snail(x,y,s,d,t,al=1){at_(x,y,s,sin(t*1.1+x)*.06,()=>{c.scale(d,1);c.globalAlpha=al;const w=k=>sin(t*4.5-k*1.1)*k*7;const up=[],dn=[];for(let i=0;i<=12;i++){const k=i/12,h=78*Math.pow(1-k,1.15)+5;up.push([70-k*470,w(k*4)-h*.95]);dn.push([70-k*470,w(k*4)+h*.8])}
  c.beginPath();up.forEach((p,i)=>i?c.lineTo(p[0],p[1]-20*sin(i/12*PI)):c.moveTo(...p));dn.reverse().forEach((p,i)=>c.lineTo(p[0],p[1]+18*sin(i/12*PI)));c.fillStyle='#f3c9cf55';c.fill();dn.reverse();
  c.beginPath();c.moveTo(...up[0]);up.slice(1).forEach(p=>c.lineTo(...p));[...dn].reverse().forEach(p=>c.lineTo(...p));c.bezierCurveTo(200,70,210,-80,70,-74);c.fillStyle='#f6d3d3';c.fill();c.strokeStyle='#c48b98';c.lineWidth=6;c.stroke();
  ell(30,18,58,34,.1,'#ffb3b855');ell(118,-26,9,9,0,'#1a1020');ell(121,-29,3,3,0,'#fff');path('M150 14 Q128 30 104 24',null,'#b5707f',6);path(`M40 40 q-20 ${70+sin(t*5)*16} -84 ${72+sin(t*5)*20} q10 -50 30 -86 Z`,'#fbe6e6cc','#c48b98',5);c.globalAlpha=1})}
function titanic(y,t){const r=rng(3);c.save();c.translate(0,y);
  // hull side with the raked bow on the right
  path('M-200 -330 L770 -400 Q800 -400 800 -376 Q770 60 700 470 L-200 470 Z','#3d3430','#0c0a0a',9);path('M-200 40 L752 -10 Q735 260 700 470 L-200 470 Z','#5a2f26');path('M-200 -250 L792 -322 L789 -300 L-200 -226 Z','#8a7f68');
  for(let i=0;i<11;i++)for(const [y0,k] of [[-150,1],[-40,.9]]){const x=640-i*82,yy=y0-(x-600)*.06;ell(x,yy,17*k,17*k,0,'#120e0e');c.strokeStyle='#7a6a52';c.lineWidth=5;c.beginPath();c.arc(x,yy,19*k,0,TAU);c.stroke()}
  for(let i=0;i<74;i++){const x=-60+r()*830,l=50+r()*230,y0=-330+r()*430,w=6+r()*13;c.fillStyle=['#b0562a99','#8a3d2299','#c9743a77'][i%3];c.beginPath();c.moveTo(x-w,y0);c.lineTo(x+w,y0);c.lineTo(x+w*.2,y0+l);c.fill()}
  c.strokeStyle='#a89c80';c.lineWidth=7;c.beginPath();c.moveTo(-200,-420);c.lineTo(784,-478);c.moveTo(-200,-388);c.lineTo(784,-442);for(let i=0;i<20;i++){const x=784-i*54,y0=-478+(784-x)*.059;c.moveTo(x,y0);c.lineTo(x,y0+76)}c.stroke();for(let i=0;i<26;i++){const x=-40+r()*820,l=20+r()*70;path(`M${x} ${-478+(784-x)*.059} l7 ${l} l7 ${-l} Z`,'#b0562a')}
  path('M560 -180 v110 M516 -96 q44 70 88 0 M530 -168 h60',null,'#1a1412',20);path('M560 -180 v110 M516 -96 q44 70 88 0 M530 -168 h60',null,'#8a6a4c',10);
  c.save();c.translate(400,-212);c.rotate(-.072);txt('TITANIC',0,0,sans(92,800),'#cdbf9c');c.restore();
  path('M-200 440 Q200 380 520 430 Q800 470 900 560 Q1000 640 1000 900 L-200 1400 Z','#1d2524');path('M-200 440 Q200 380 520 430 Q800 470 900 560',null,'#3c4a46',10);c.restore()}
function trieste(x,y,s,t){at_(x,y,s,sin(t*.8)*.02,()=>{path('M-330 -190 Q-390 -100 -330 -10 L320 -10 Q400 -100 320 -190 Z','#d9d4c6',O,9);path('M-352 -70 L350 -70 L320 -10 L-330 -10 Z','#b34a2f',O,6);for(const k of[-200,-70,60,190])path(`M${k} -190 v180`,null,'#8d8a80',5);txt('TRIESTE',0,-108,sans(64,800),'#2a3138');path('M-60 -190 v-70 h120 v70 Z','#b8b3a5',O,8);path('M-90 -262 h180',null,'#8d8a80',9);
  path('M-250 -10 l20 60 h70 l20 -60 M250 -10 l-20 60 h-70 l-20 -60','#8d8a80',O,7);path('M-40 -10 v40 h80 v-40','#8d8a80',O,7);ell(0,98,86,86,0,O);ell(0,98,77,77,0,'#9aa3a8');ell(-24,70,26,18,-.6,'#c9d1d4');ell(30,104,27,27,0,O);ell(30,104,20,20,0,'#ffe7a0')});glow(x+30*s,y+104*s,210*s,'#ffe7a0',.7);beam(x+30*s,y+120*s,1.25,620*s,170*s,.28)}
function bag(x,y,s,t){at_(x,y,s,-.13+sin(t*1.1)*.04,()=>{const w=sin(t*1.7)*9,v=cos(t*1.3)*11;
  // two thin strap handles, one flopped over, one drifting in the current
  for(const [d,k] of [[`M-104 -62 Q${-190+w} -150 ${-168+w} -196 Q${-128+w} -216 ${-98+w*.6} -150 Q-74 -112 -48 -72`,0],[`M46 -76 Q${96+v} -176 ${168+v} -188 Q${206+v} -150 ${150+v*.6} -106 Q120 -84 112 -58`,1]]){path(d,null,'#8fa3a8',34);path(d,null,'#e9f0ef',24)}
  c.globalAlpha=.96;path(`M-122 104 L${-150+w*.6} 40 L-128 -18 L-112 -70 Q-84 -92 -52 -78 Q-20 -58 2 -74 Q30 -94 60 -76 Q96 -84 116 -58 L136 -6 L${128+v*.5} 48 L146 96 Q84 124 30 110 Q-40 128 -122 104 Z`,'#e9f0ef','#8fa3a8',6);c.globalAlpha=1;
  path('M-86 -80 L-98 -24 L-74 30 L-104 96 M-40 -72 L-30 -34 M52 -78 L40 -40 M98 -70 L84 -20 L112 34 L92 108 M-148 40 L-112 52 M128 48 L98 62 M-20 112 L-6 84 L22 108',null,'#b3c4c7',5);path('M-122 104 L-150 40 L-112 52 L-104 96 Z','#c9d6d8');path('M146 96 L128 48 L98 62 L92 108 Z','#c9d6d8');
  for(let i=0;i<3;i++)txt('THANK YOU',0,-6+i*36,sans(33,900),['#e0342b','#e0342bcc','#e0342b99'][i])})}
function floor_(y,t,x0=0){const g=c.createLinearGradient(0,y-60,0,y+700);g.addColorStop(0,'#8c8064');g.addColorStop(.25,'#5d5545');g.addColorStop(1,'#26241f');c.fillStyle=g;c.beginPath();c.moveTo(-900,2300);for(let x=-900;x<=2000;x+=30)c.lineTo(x,y+sin(x*.006)*20+sin(x*.021+1)*7);c.lineTo(2000,2300);c.fill();const r=rng(12);for(let i=0;i<120;i++){const x=-800+r()*2700,q=r(),yy=y+34+q*q*560;ell(x,yy,(8+r()*36)*(.6+q),(3+r()*8)*(.6+q),0,i%2?'#3a352b88':'#a3967588')}for(let i=0;i<9;i++){const x=-700+r()*2500;path(`M${x} ${y+90+r()*200} q20 -26 60 -20 q50 4 62 26 Z`,'#46402f','#1d1a14',5)}}
// ---------- stations ----------
const yOf=(i,S)=>(ST[i].S-S);
const SC=[
 function surface(o,t){const y=600+o;if(y<-900)return;c.save();const g=c.createLinearGradient(0,y-900,0,y);g.addColorStop(0,'#10142f');g.addColorStop(.6,'#5a3a63');g.addColorStop(1,'#f0905a');c.fillStyle=g;const wv=x=>y+sin(x*.012+t*1.5)*14+sin(x*.031-t*2.1)*6;c.beginPath();c.moveTo(0,-10);for(let x=0;x<=1080;x+=20)c.lineTo(x,wv(x));c.lineTo(1080,-10);c.fill();
   const r=rng(2);for(let i=0;i<30;i++){c.globalAlpha=.7*r();ell(r()*1080,y-880+r()*420,2.6,2.6,0,'#fff')}c.globalAlpha=1;glow(250,y-30,420,'#ffb37a',.8);ell(250,y-70,62,62,0,'#ffe9c2');
   at_(800,y+6+sin(t*1.5+3)*10,1,sin(t*1.2)*.03,()=>{path('M-190 -50 L190 -66 Q170 40 110 62 L-130 62 Q-180 20 -190 -50 Z','#e9ecef',O,8);path('M-184 -6 L176 -14 Q160 40 110 62 L-130 62 Q-172 30 -184 -6 Z','#c43a2f');path('M-90 -58 v-84 h120 l44 78 Z','#d5dbe0',O,8);path('M-66 -76 v-42 h66 l24 40 Z','#4b7d99',O,5);path('M-20 -142 v-90',null,O,8)});
   c.strokeStyle='#fff2dc';c.lineWidth=9;c.beginPath();for(let x=0;x<=1080;x+=20)c.lineTo(x,wv(x));c.stroke();c.restore();
   const d=c.createLinearGradient(0,y+300,0,y+1500);d.addColorStop(0,'#01060d00');d.addColorStop(1,'#01060df2');c.fillStyle=d;c.fillRect(0,y+300,1080,2400)},
 function reef(o,t){const y=o;c.save();c.translate(0,y);path('M-60 260 Q120 330 150 520 Q260 620 230 820 Q330 980 250 1200 Q300 1500 -60 1900 Z','#14506a','#0a2c40',10);path('M1140 1000 Q960 1080 940 1240 Q860 1400 960 1640 L1140 1900 Z','#114560','#0a2c40',10);const r=rng(6);for(let i=0;i<15;i++){const s=i<11,x=s?60+r()*190:960+r()*90,yy=s?420+i*82:1130+(i-11)*110,k=['#e8566b','#f2a34a','#b46be0','#f0d25a'][i%4];if(i%3==0)for(let j=0;j<5;j++)limb([[x,yy],[x+(j-2)*24,yy-60-20*(2-abs(j-2))]],13,k,4);else if(i%3==1){ell(x,yy,46,34,0,O);ell(x,yy,40,28,0,k);for(let j=0;j<4;j++)ell(x-22+j*15,yy-4+(j%2)*10,5,5,0,'#ffffff66')}else for(let j=0;j<4;j++)limb([[x+j*17-26,yy],[x+j*17-26+sin(t*2+j)*8,yy-50-j%2*26]],11,k,4)}
   for(let i=0;i<34;i++){const a=i*2.4,q=60+(i*37)%170;fish(700+cos(a+t*.7)*q*1.25+sin(t)*50,420+sin(a+t*.7)*q*.6,.62+(i%3)*.14,-sin(a+t*.7)>0?1:-1,i%4?'#ffd35a':'#ff9a4d',t)}
   // the others go back up
   const T0=T('turn'),k=max(0,t-T0);for(const [x,yy,q] of [[800,1010,0],[905,1120,.25]]){const up=k*k*110+k*70;diver(x,yy-up,.5,-.5+q*.4,t+q,{suit:'#28506b',hi:'#ffe14d',aim:-1});bubbles(x,yy-up-60,t+q,6,x,170,.6)}c.restore()},
 function twilight(o,t){const y=o,k=t-ST[2].t;whale(-150+k*150,y+520,.92,t,'#0c4a75');c.save();jelly(230,y+1080,.95,t,'#ff8ad0');jelly(880,y+820,.7,t+2,'#b89aff');jelly(815,y+1250,.5,t+4,'#7fe3ff');c.restore();const L=1-ss(T('dying')+.2,T('dying')+1.8,t);if(k>0){c.fillStyle=`rgba(1,8,18,${.55*(1-L)})`;c.fillRect(0,0,1080,1920)}},
 function record(o,t){c.save();c.strokeStyle='#e9d9a8';c.lineWidth=8;c.beginPath();c.moveTo(262,o-1500);c.lineTo(262,o+1080);c.stroke();path(`M262 ${o+1080} l-34 50 h68 Z`,'#7d8b96',O,6);at_(262,o+860,1,sin(t*1.3)*.05,()=>{path('M-172 -64 h344 v128 h-344 Z','#f2e6c0',O,8);txt('332 m',0,4,sans(74),'#c22f2a');txt('WORLD RECORD 2014',0,44,mono(27),'#2a3138')});
   const a=t-T('down15'),b=t-T('up');if(a>0){const y=1085,k=ss(0,.35,a);c.globalAlpha=k;c.fillStyle='#02101ecc';c.beginPath();c.roundRect(90,y-62,900,300,30);c.fill();txt('DOWN',140,y+22,sans(50),'#fff','left');txt('UP',140,y+158,sans(50),'#fff','left');c.fillStyle='#2ce0ff';c.beginPath();c.roundRect(330,y-22,max(16,16*ss(.2,.7,a)),60,8);c.fill();txt('15 MIN',372,y+27,sans(54),'#2ce0ff','left');if(b>0){const q=ss(0,2.1,b);c.fillStyle='#ff5140';c.beginPath();c.roundRect(330,y+114,max(12,620*q),60,8);c.fill();if(b>.35)txt(q<1?`${floor(q*13)} H`:'13+ HOURS',348,y+163,sans(54),'#fff','left')}c.globalAlpha=1}c.restore()},
 function night(o,t){const r=rng(31);for(let i=0;i<44;i++){const x=r()*1080,y=o+r()*1900,p=max(0,sin(t*(1+r()*1.6)+r()*9));if(t>T('dark')+.5)glow(x,y,30+r()*36,i%3?'#3fd0ff':'#6dffb8',p*.9*ss(T('lights')-.2,T('lights')+.8,t))}
   const l=T('lights'),a=T('alive');if(t>l+.1){const lit=ss(a-.05,a+.3,t),k=ss(l,a+1.6,t),open=lit*(t<a+1.25?.55+.12*sin(t*5):lerp(.6,0,ss(a+1.25,a+1.36,t)));const lun=ss(a+1.0,a+1.34,t);c.save();c.globalAlpha=ss(l+.1,l+.6,t);angler(lerp(1010,770,k)-lun*150,o+lerp(1010,900,k),lerp(.8,1.12,k)+lun*.35,t,open,lit);c.restore()}},
 function wreck(o,t){titanic(o+940,t)},
 function deepfish(o,t){const k=t-ST[6].t;snail(690+sin(t*.6)*50,o+760,1.25,-1,t);snail(300+k*14,o+1110,.55,1,t+2,.8);snail(900-k*20,o+420,.42,-1,t+4,.6)},
 function everest(o,t){const k=ss(T('everest')-.1,T('everest')+1.1,t),b=ss(T('peak')+.1,T('peak')+.8,t);c.save();c.translate(0,o*.25+60*0);const y0=360,y1=1310,pk=y1-(y1-y0)*8849/10935,h=(y1-pk)*k;
   c.fillStyle='#4a4334';c.fillRect(0,y1,1080,900);if(k>0){c.save();c.beginPath();c.rect(0,y1-h,1080,h);c.clip();c.translate(0,y1-h-pk);const m='M60 1310 L190 1090 L250 1130 L360 900 L410 930 L500 700 L540 '+pk+' L585 690 L640 760 L720 930 L765 900 L870 1120 L920 1100 L1020 1310 Z';path(m,'#5b6b86','#dff3ff',8);path(`M540 ${pk} L585 690 L640 760 L720 930 L765 900 L870 1120 L920 1100 L1020 1310 L620 1310 Q520 1000 560 820 Z`,'#3b4964');path(`M540 ${pk} L500 700 L452 806 L490 780 L512 850 L548 770 L580 836 L604 770 L650 800 L640 760 L585 690 Z`,'#f4fbff');txt('EVEREST',540,1170,sans(88),'#ffffff');txt('8,849 m',540,1240,sans(56,800),'#bfe6ff');c.restore()}
   c.strokeStyle='#5ff0ff';c.lineWidth=8;c.beginPath();for(let x=0;x<=1080;x+=20)c.lineTo(x,y0+sin(x*.03+t*3)*8);c.stroke();txt('SEA LEVEL',60,y0+62,sans(44,800),'#5ff0ff','left');
   if(b>0){c.globalAlpha=b;c.strokeStyle='#ffd23d';c.lineWidth=9;c.beginPath();c.moveTo(700,y0+20);c.lineTo(700,pk-4);c.moveTo(670,y0+20);c.lineTo(730,y0+20);c.moveTo(670,pk-4);c.lineTo(730,pk-4);c.moveTo(560,pk-4);c.lineTo(670,pk-4);c.stroke();txt('2 km',745,(y0+pk)/2+34,sans(100),'#ffd23d','left');c.globalAlpha=1}c.restore()},
 function sub(o,t){const k=t-T('kept');trieste(540,o+760+(k>0?k*k*260:0),1.12,t)},
 function bottom(o,t){floor_(o+1180,t)},
];
function crack(t){const T0=T('window')+.75,k=t-T0;if(k<0||t>ST[9].t-.5)return;const a=1-ss(ST[9].t-1.0,ST[9].t-.5,t),r=rng(17),g=clamp(k/.16)*.72+.28*ss(.5,1.6,k);c.save();c.globalAlpha=a;c.translate(600,760);c.lineCap='round';for(let i=0;i<17;i++){let an=i/17*TAU+r()*.3,x=0,y=0;const L=(380+r()*780)*g;let d=0;c.beginPath();c.moveTo(0,0);while(d<L){const s=40+r()*70;an+=(r()-.5)*.5;x+=cos(an)*s;y+=sin(an)*s;d+=s;c.lineTo(x,y);if(r()>.72){c.lineTo(x+cos(an+.9)*70*g,y+sin(an+.9)*70*g);c.moveTo(x,y)}}c.strokeStyle='#04101acc';c.lineWidth=15;c.stroke();c.strokeStyle='#e8fbff';c.lineWidth=5;c.stroke()}
  for(let j=1;j<4;j++){c.beginPath();for(let i=0;i<=17;i++){const q=i/17*TAU,R=j*85*g*(1+.18*sin(i*5+j));c.lineTo(cos(q)*R,sin(q)*R)}c.strokeStyle='#d6f6ffaa';c.lineWidth=4;c.stroke()}glow(0,0,190,'#ffffff',.6);c.restore();if(k<.12){c.fillStyle=`rgba(255,255,255,${.75*(1-k/.12)})`;c.fillRect(0,0,1080,1920)}}
// ---------- captions ----------
const CH=[];for(const s of SEG){let cur=[];const fl=()=>{if(cur.length)CH.push({w:cur,s:s.id}),cur=[]};for(const w of s.words){cur.push(w);if(/[?,]$/.test(w[1])||cur.length>=3||cur.map(x=>x[1]).join(' ').length>14)fl()}fl()}
CH.forEach((x,i)=>{x.a=x.w[0][0]-.04;const g=SEG.find(s=>s.id==x.s),n=CH[i+1];x.b=n&&n.s==x.s?n.w[0][0]-.04:g.end+.2});
const HOT=new Set(['dark','alive','window','bag','alone','hrs']);
function captions(t){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const hot=HOT.has(x.s),L=x.w.map(w=>w[1].toUpperCase());let f=hot?122:104;c.save();c.lineJoin='round';c.font=sans(f);const tot=()=>L.reduce((s,w)=>s+c.measureText(w).width,0)+28*(L.length-1);while(tot()>920)c.font=sans(--f);const p=1+.13*exp(-(t-x.a)*16);c.translate(540,1470);c.scale(p,p);let X=-tot()/2;c.textAlign='left';x.w.forEach((w,i)=>{const n=x.w[i+1]?.[0]??1e9,a=t>=w[0]-.04&&t<n-.04;c.strokeStyle='#020a12';c.lineWidth=26;c.strokeText(L[i],X,0);c.fillStyle=hot?(a?'#ff5140':'#ffe1dc'):a?'#5ff0ff':'#fff';c.fillText(L[i],X,0);X+=c.measureText(L[i]).width+28});c.restore()}
// ---------- frame ----------
const lampOff=t=>t>T('dark')-.05&&t<ST[4].leave+.5;
function drawAt(fi){const t=fi/FPS,w=where(t),P=PAL[w.p<0?0:w.p],Q=PAL[w.i],k=w.k;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.save();c.scale(u,u);
  const tb=T('window')+.75,sh=(t>tb?exp(-(t-tb)*5)*34:0)+(t>T('alive')+1.32&&t<T('alive')+2?22*exp(-(t-T('alive')-1.32)*8):0)+(t>ST[9].t?26*exp(-(t-ST[9].t)*7):0)+w.fall*3;c.translate(sin(t*97)*sh,cos(t*83)*sh);
  const g=c.createLinearGradient(0,0,0,1920);g.addColorStop(0,mix(P[0],Q[0],k));g.addColorStop(1,mix(P[1],Q[1],k));c.fillStyle=g;c.fillRect(-60,-60,1200,2040);
  // light shafts die out by 200 m
  const sun=clamp(1-w.d/230)*(w.i==2&&k==1?1-ss(T('dying')+.2,T('dying')+1.8,t):1);if(sun>0){c.save();c.globalCompositeOperation='lighter';const y0=w.i==0||w.i==1&&k<.6?600-(w.S-ST[0].S):-60;for(let i=0;i<7;i++){const x=80+i*165+sin(t*.4+i)*50,q=c.createLinearGradient(0,max(-60,y0),0,1700);q.addColorStop(0,`rgba(190,245,255,${.17*sun*(.6+.4*sin(t*.9+i*2))})`);q.addColorStop(1,'rgba(190,245,255,0)');c.fillStyle=q;c.beginPath();c.moveTo(x-40,max(-60,y0));c.lineTo(x+50,max(-60,y0));c.lineTo(x+190+i*22,1750);c.lineTo(x-60+i*22,1750);c.fill()}c.restore()}
  // trench walls once we are very deep
  if(w.d>4200){const a=ss(4200,7600,w.d);for(const s of[0,1]){c.fillStyle=mix('#0a1118',Q[0],.35);c.globalAlpha=a;c.beginPath();c.moveTo(s*1080,-20);for(let y=-40;y<=1960;y+=60){const q=(y+w.S*.55)*.006;c.lineTo(s?1080-(70+45*sin(q*1.3+2)+30*sin(q*3.1)):70+45*sin(q*1.1)+30*sin(q*2.7+1),y)}c.lineTo(s*1080,1960);c.fill()}c.globalAlpha=1}
  // marine snow, two layers, stretched while falling
  const snow=(n,seed,par,sz,al)=>{const r=rng(seed);c.strokeStyle='#d8efff';c.lineCap='round';for(let i=0;i<n;i++){const x=r()*1080+sin(t*.6+i)*12,y=((r()*2100-w.S*par)%2100+2100)%2100-90,l=w.fall*JUMP/FALL*1.5*par*.05;c.globalAlpha=al*(.4+r()*.6);c.lineWidth=sz*(.5+r());c.beginPath();c.moveTo(x,y);c.lineTo(x,y+l+.1);c.stroke()}c.globalAlpha=1};
  snow(70,5,.5,5,.35);
  // camera on the sea floor pushes in on what is lying there
  const last=w.i==9&&k==1,z=last?1+.22*ss(T('nothing'),T('found'),t)+1.0*ss(T('lying')+.6,T('bag')+.55,t)+.02*max(0,t-T('bag')):1,fx=lerp(540,790,ss(T('found')-.3,T('bag')+.3,t)),fy=lerp(960,1115,ss(T('found')-.3,T('bag')+.3,t));
  c.save();if(last){c.translate(540,lerp(960,850,ss(T('found')-.3,T('bag')+.3,t)));c.scale(z,z);c.translate(-fx,-fy)}
  for(const i of w.k<1?[w.p,w.i]:[w.i])SC[i](yOf(i,w.S),t);
  if(last&&t>T('found')){c.save();c.globalAlpha=1;bag(800,1128,.72,t);c.restore()}
  // the diver
  const pos=[[500,960,1.05],[520,900,1],[470,850,.95],[700,640,.95],[330,820,.9],[840,1235,.55],[270,640,.7],[190,1180,0],[200,1130,.42],[270,1010,.85]],a=pos[max(0,w.p)],b=pos[w.i],q=ss(.25,1,k),X=lerp(a[0],b[0],q)+sin(t*.8)*14,Y=lerp(a[1],b[1],q)+sin(t*1.25)*(last?3:16),Sc=lerp(a[2],b[2],q);
  let aim=.55;if(w.i==5)aim=PI+.62+.22*sin(t*.9);if(w.i==6)aim=.2+.1*sin(t);if(w.i==4)aim=.25+.4*sin(t*1.4);if(last)aim=lerp(.75+.35*sin(t*1.1),.16,ss(T('nothing'),T('lying')+.6,t));
  const flip=w.i==5&&k>.5;let L=[X,Y];if(Sc>.02&&!(w.i==7&&k>.8)){c.save();if(flip){c.translate(2*X,0);c.scale(-1,1)}const rot=.12*sin(t*.7)+w.fall*.25;const e=diver(X,Y,Sc,rot,t,{aim:flip?PI-aim-rot:aim-rot});c.restore();L=flip?[2*X-e[0],e[1]]:e;const on=!lampOff(t)&&w.d>120;if(!last||t<T('nothing')+9)bubbles(X+(flip?-1:1)*20*Sc,Y-150*Sc,t,w.d>5000?3:8,7,230,Sc);if(on){beam(L[0],L[1],aim,w.i==5?900:760,w.i==5?250:190,.42)}}
  const reach=w.i==5?470:last?460:330,LX=L[0]+cos(aim)*reach,LY=L[1]+sin(aim)*reach;
  if(lampOff(t)&&w.d>900){dark(w.i==4&&t>T('lights')?620:X,w.i==4?860:Y,1100,.96);c.fillStyle=`rgba(1,3,8,${.5*(1-ss(T('alive')-.1,T('alive')+.3,t))})`;c.fillRect(-200,-200,1500,2400)}
  else if(w.d>600&&w.i!=7){dark(LX,LY,w.i==5?1080:last?1000:1150,last?.97:.93)}
  if(last){const q=ss(T('lying')+.4,T('bag')+.1,t);const hide=1-q;if(hide>0&&t>T('found')-.1){const g=c.createRadialGradient(800,1100,120,800,1100,250);g.addColorStop(0,`rgba(3,4,7,${1-(1-.99)*1-.07*ss(T('found'),T('lying')+.4,t)-.86*q})`);g.addColorStop(1,'rgba(2,3,6,0)');c.fillStyle=g;c.fillRect(500,800,600,600)}
    const p=t-ST[9].t;if(p<3){const r=rng(4);for(let i=0;i<26;i++){const q=1-exp(-p*(1+r()*1.6)),d=(r()-.5)*760*q;c.globalAlpha=.3*(1-p/3);ell(290+d,1195-r()*170*q,50+130*q*r(),30+70*q*r(),0,'#a39675')}c.globalAlpha=1}}
  c.restore();
  snow(46,9,1.25,8,.5);crack(t);
  const v=c.createRadialGradient(540,900,560,540,930,1240);v.addColorStop(0,'#0000');v.addColorStop(1,'#01040ad0');c.fillStyle=v;c.fillRect(-60,-60,1200,2040);
  // ---- HUD: depth, pressure and the whole ocean as a bar ----
  if(w.i!=7||w.k<.9||1){const big=w.fall>.05?1:1+.1*exp(-max(0,t-ST[w.i].t)*7);c.save();c.translate(500,w.i==7&&k>.9?215:235);c.scale(big,big);c.lineJoin='round';const s=Math.round(w.d).toLocaleString('en-US')+' m';c.font=sans(150);c.textAlign='center';c.strokeStyle='#020a12cc';c.lineWidth=24;c.strokeText(s,0,40);c.fillStyle=w.d>5900?'#ff6a55':w.d>990?'#ffd23d':'#fff';c.fillText(s,0,40);c.restore();
   if(w.i!=7&&w.d>5){c.save();c.lineJoin='round';const s=`PRESSURE ×${Math.round(w.d/10.1+1).toLocaleString('en-US')}`;c.font=mono(42);c.textAlign='center';c.strokeStyle='#020a12cc';c.lineWidth=14;c.strokeText(s,500,340);c.fillStyle='#d9f3ff';c.fillText(s,500,340);c.restore()}
   const bx=1012,b0=420,b1=1270,f=w.d/10935;c.fillStyle='#020a1299';c.beginPath();c.roundRect(bx-13,b0-13,26,b1-b0+26,13);c.fill();const q=c.createLinearGradient(0,b0,0,b1);q.addColorStop(0,'#5ff0ff');q.addColorStop(.35,'#ffd23d');q.addColorStop(1,'#ff5140');c.fillStyle=q;c.beginPath();c.roundRect(bx-6,b0,12,max(8,(b1-b0)*f),6);c.fill();ell(bx,b0+(b1-b0)*f,19,19,0,'#020a12');ell(bx,b0+(b1-b0)*f,13,13,0,'#fff');txt('0',bx-28,b0+12,mono(26),'#ffffffaa','right');txt('BOTTOM',bx+18,b1+52,mono(26),'#ffffffaa','right')}
  captions(t);
  if(t>TOTAL-.5){c.fillStyle=`rgba(0,0,0,${ss(TOTAL-.5,TOTAL-.05,t)})`;c.fillRect(-60,-60,1200,2040)}c.restore();
  const r=rng(fi*13+1);c.fillStyle='#fff';for(let i=0;i<300;i++){c.globalAlpha=.03+.05*r();c.fillRect(r()*W,r()*H,2.6*u,2.6*u)}c.globalAlpha=1}
window.info={frames:floor(TOTAL*FPS),fps:FPS,seg:SEG,st:ST.map(s=>({id:s.id,t:s.t,d:s.d})),fall:FALL};
window.frame=(i,q=.93)=>{drawAt(i);return cv.toDataURL('image/jpeg',q)};window.ready=1;
