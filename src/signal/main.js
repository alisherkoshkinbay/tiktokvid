import {T,V,G,Char,shadowMat,isOutline,rng,lerp,clamp,ss} from '/engine.js';
import {SETS} from './sets.js';import {CAST} from './cast.js';
const q=new URLSearchParams(location.search),EP=q.get('ep')||'signal';
// every episode folder supplies its own voice.js (narration timing) and shots.js (story, part number, extra screens)
const {SEG,at}=await import(`/${EP}/voice.js`),{SHOTS,TOTAL,META={part:1,ask:'WHO WALKED IN?'},screens}=await import(`/${EP}/shots.js`);
const W=+(q.get('w')||1080),H=W*16/9,FPS=30,u=W/1080;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setSize(W,H,false);R.autoClear=false;R.setClearColor(0,0);
G.res.value.set(W,H);G.px.value=3.6;
const cam=new T.PerspectiveCamera(38,W/H,.1,200),world=new T.Scene(),chars=new T.Scene();
const occ=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshBasicMaterial({colorWrite:false}));occ.position.y=-.02;const occS=new T.Scene();occS.add(occ);
const C={};for(const k in CAST){C[k]=new Char(CAST[k]);chars.add(C[k].g)}
for(const k in SETS)world.add(SETS[k].g);
const proj=p=>{const v=p.isVector3?p.clone():V(...p);const d=v.clone().applyMatrix4(cam.matrixWorldInverse).z;v.project(cam);return{x:(v.x*.5+.5)*W,y:(.5-v.y*.5)*H,d:-d}};
const dirP=(az,el)=>{const e=Math.cos(el);return proj(cam.position.clone().add(V(Math.sin(az)*e,Math.sin(el),-Math.cos(az)*e).multiplyScalar(60)))};
const rad=r=>Math.tan(r)*H/2/Math.tan(cam.fov*Math.PI/360);
const noise=(x,s)=>Math.sin(x*7+s)*.5+Math.sin(x*13.7+s*2.3)*.3+Math.sin(x*29+s*4.1)*.12;
const mesa=(x,s)=>Math.round(noise(x*1.3,s)*3.2)/3.2+.05*noise(x*6,s);
const glow=(x,y,r,col,a=1)=>{c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#00000000');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
function planet(p,t){const o=dirP(p.az,p.el),r=rad(p.r);glow(o.x,o.y,r*2.1,'#ff9a6a55');const ring=(a,b)=>{c.save();c.translate(o.x,o.y);c.rotate(-.36);for(const [k,w,col] of [[1.95,.1,'#ffd9ae'],[1.72,.16,'#e9a877'],[1.48,.07,'#b9705c']]){c.strokeStyle=col;c.lineWidth=w*r;c.beginPath();c.ellipse(0,0,k*r,k*r*.25,0,a,b);c.stroke()}c.restore()};
  ring(Math.PI,2*Math.PI);c.save();c.beginPath();c.arc(o.x,o.y,r,0,7);c.clip();c.fillStyle='#e08a5c';c.fillRect(o.x-r,o.y-r,2*r,2*r);c.translate(o.x,o.y);c.rotate(-.36);[['#f3b27c',-.75,.22],['#c96a4e',-.4,.16],['#f7c592',-.12,.2],['#b9563f',.2,.14],['#eaa06c',.45,.2],['#a34a3c',.74,.2]].forEach(([k,y,h],i)=>{c.fillStyle=k;c.beginPath();c.moveTo(-r,y*r);for(let x=-1;x<=1;x+=.1)c.lineTo(x*r,(y+.02*Math.sin(x*9+i*2+t*.2))*r);for(let x=1;x>=-1;x-=.1)c.lineTo(x*r,(y+h+.02*Math.sin(x*7+i))*r);c.fill()});
  c.fillStyle='#ffd7a8';c.beginPath();c.ellipse(.3*r,.28*r,.17*r,.08*r,0,0,7);c.fill();c.restore();
  c.save();c.beginPath();c.arc(o.x,o.y,r*1.004,0,7);c.clip();c.fillStyle='#1a1440a8';c.beginPath();c.rect(o.x-2*r,o.y-2*r,4*r,4*r);c.arc(o.x+r*.38,o.y-r*.28,r*1.12,0,7,true);c.fill('evenodd');c.restore();ring(0,Math.PI)}
function bg(S,t){if(S.room){c.fillStyle=S.room;c.fillRect(0,0,W,H);return}
  const hz=dirP(0,0).y,g=c.createLinearGradient(0,hz-H*.85,0,hz);S.sky.forEach((k,i)=>g.addColorStop([0,.42,.84,1][i],k));c.fillStyle=g;c.fillRect(0,0,W,H);
  if(S.stars){const r=rng(3);for(let i=0;i<220;i++){const p=dirP((r()-.5)*2,.12+r());c.globalAlpha=.3+.6*Math.abs(Math.sin(t*1.5+i));c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,(1+r()*2.2)*u,0,7);c.fill()}c.globalAlpha=1}
  if(S.planet)planet(S.planet,t);
  if(S.fog){const r=rng(8);for(let i=0;i<10;i++){const p=dirP(((r()*2.4+t*.05*(1+r()))%2.4)-1.2,.06+r()*.6);const w=rad(.3+r()*.25);c.globalAlpha=.16;c.fillStyle=S.fog;c.beginPath();c.ellipse(p.x,p.y,w,w*.16,0,0,7);c.fill()}c.globalAlpha=1}
  S.hills.forEach(([col,b,a,s,m])=>{c.fillStyle=col;c.beginPath();c.moveTo(-10,H);for(let i=0;i<=160;i++){const az=(i/160-.5)*1.5;const p=dirP(az,Math.max(.004,b+a*(m?mesa(az,s):noise(az,s))));c.lineTo(p.x,p.y)}c.lineTo(W+10,H);c.fill()});
  const gg=c.createLinearGradient(0,hz,0,H);S.ground.forEach((k,i)=>gg.addColorStop(i/2,k));c.fillStyle=gg;c.fillRect(0,hz,W,H)}
function parts(S,t){const r=rng(21);
  if(S.part=='dust'){const f=c.createLinearGradient(0,H*.3,0,H*.85);f.addColorStop(0,S.fog+'00');f.addColorStop(.5,S.fog+'44');f.addColorStop(1,S.fog+'00');c.fillStyle=f;c.fillRect(0,0,W,H);c.lineCap='round';for(let i=0;i<120;i++){const z=.3+r(),v=.5+z*.9,x=((r()+t*v)%1.3-.15)*W,y=(r()+.012*Math.sin(t*3+i))*H,l=(50+110*z)*u;c.globalAlpha=.1+.28*r();c.strokeStyle=i%3?'#ffcf9a':'#fff0d8';c.lineWidth=(1+2.4*z)*u;c.beginPath();c.moveTo(x,y);c.lineTo(x-l,y-l*.09);c.stroke()}
    for(let i=0;i<7;i++){const x=((r()+t*(.25+.2*r()))%1.8-.4)*W,y=(.35+r()*.6)*H,w=(320+400*r())*u;const g=c.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,S.fog+'50');g.addColorStop(1,S.fog+'00');c.globalAlpha=1;c.save();c.translate(0,y*.6);c.scale(1,.4);c.fillStyle=g;c.fillRect(x-w,y-w,2*w,2*w);c.restore()}}
  else for(let i=0;i<34;i++){const x=(r()+t*.008*(r()-.3)+1)%1,y=(r()-t*.012*r()+9)%1;c.globalAlpha=.15+.35*Math.abs(Math.sin(t+i));c.fillStyle='#fff';c.beginPath();c.arc(x*W,y*H,(1.4+2.4*r())*u,0,7);c.fill()}c.globalAlpha=1}

// ---------- 2D screens (1080x1920 space) ----------
const mono=(s,w=700)=>`${w} ${s}px DejaVu Sans Mono`,sans=(s,w=900)=>`${w} ${s}px Inter Display, Inter, DejaVu Sans`;
const txt=(s,x,y,f,col,al='center')=>{c.font=f;c.textAlign=al;c.fillStyle=col;c.fillText(s,x,y)};
const SC=1.0;
function crt(t,col,f){c.fillStyle='#03060c';c.fillRect(0,0,1080,1920);const g=c.createRadialGradient(540,900,100,540,900,1050);g.addColorStop(0,col+'38');g.addColorStop(1,'#03060c00');c.fillStyle=g;c.fillRect(0,0,1080,1920);
  c.save();c.shadowColor=col;c.shadowBlur=26*u;f();c.restore();c.fillStyle='#0000002e';for(let y=(t*60)%8;y<1920;y+=8)c.fillRect(0,y,1080,3.4);c.fillStyle=col+'12';c.fillRect(0,((t*.35)%1.2-.1)*1920,1080,150);
  c.strokeStyle=col+'88';c.lineWidth=4;for(const [x,y,a,b] of [[70,230,1,1],[1010,230,-1,1],[70,1690,1,-1],[1010,1690,-1,-1]]){c.beginPath();c.moveTo(x,y+90*b);c.lineTo(x,y);c.lineTo(x+90*a,y);c.stroke()}}
function wave(y,amp,col,t,seed=1){c.strokeStyle=col;c.lineWidth=7;c.lineJoin='round';c.beginPath();for(let x=110;x<=970;x+=7){const k=(x-110)/860,e=Math.sin(k*Math.PI);const a=amp*e*(Math.sin(k*61+t*31+seed)*.5+Math.sin(k*113-t*47)*.35+Math.sin(k*23+t*17)*.4);c.lineTo(x,y+a)}c.stroke()}
function crossfadeDark(x,y,r,s=.94){const g=c.createRadialGradient(x,y,r*.25,x,y,r);g.addColorStop(0,'#05030800');g.addColorStop(.72,`rgba(5,3,8,${s*.5})`);g.addColorStop(1,`rgba(5,3,8,${s})`);c.fillStyle=g;c.fillRect(-60,-60,1200,2040)}
const SCR={
 clock(t){const off=t>1.95;const col=off?'#ff4d4d':'#57ffc4';crt(t,col,()=>{txt('LOCAL TIME',540,560,mono(44),col+'cc');const s=t<.95?'03:12':'03:13';const f=t%1<.5||t<.95?s:s;txt(f,540,800,mono(290),col);txt(t<.95?String(58+Math.floor(t*2)).padStart(2,'0'):String(Math.floor((t-.95)*1)).padStart(2,'0'),540,900,mono(64),col+'aa');
   wave(1120,off?0:90*(1-ss(1.6,1.95,t)),col,t);txt(off?'NO SIGNAL':'RADIO  LINK  OK',540,1290,mono(off?92:52),off&&t%.4>.28?'#ff4d4d44':col)})},
 voice(t){const w=t>.5&&t<2.1;const a=t<.45?14:150*(.55+.45*Math.abs(Math.sin(t*9)))*(w?1:.12);const j=w&&Math.sin(t*50)>.7?14:0;c.save();c.translate(j,0);crt(t,'#ff4d4d',()=>{txt('INCOMING',540,520,mono(96),t%.5<.34?'#ff4d4d':'#ff4d4d55');txt('SOURCE: UNKNOWN',540,610,mono(48),'#ff8a7acc');wave(890,a,'#ff6a5a',t);wave(890,a*.6,'#ffffff',t+3,5);txt('03:13:07',540,1190,mono(56),'#ff8a7acc')});c.restore()},
 match(t){const k=ss(.15,1.15,t),done=t>1.2,col=done?'#ff4d4d':'#ffc24d';crt(t,col,()=>{txt('VOICE ANALYSIS',540,480,mono(66),col);wave(670,80,col,1);wave(850,80,'#ffffff',done?1:t);c.strokeStyle=col;c.lineWidth=5;c.strokeRect(150,990,780,56);c.fillStyle=col;c.fillRect(160,1000,760*k,36);txt(done?'MATCH 99.8%':`${(k*99.8).toFixed(1)}%`,540,1170,mono(done?112:96),done?'#fff':col);if(done)txt('COLE, ELIAS',540,1275,mono(78),'#ff4d4d')})},
 radar(t){const col='#57ffc4';crt(t,col,()=>{c.translate(540,820);c.lineWidth=3;for(const r of[110,220,330,430]){c.strokeStyle=col+'66';c.beginPath();c.arc(0,0,r,0,7);c.stroke()}c.strokeStyle=col+'44';c.beginPath();c.moveTo(-430,0);c.lineTo(430,0);c.moveTo(0,-430);c.lineTo(0,430);c.stroke();
   const a=t*2.6-1.9;for(let i=0;i<26;i++){c.globalAlpha=.24*(1-i/26);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.arc(0,0,430,a-i*.035-.04,a-i*.035);c.fill()}c.globalAlpha=1;
   c.fillStyle='#ff4d4d22';c.beginPath();c.arc(215,-235,130,0,7);c.fill();c.strokeStyle='#ff4d4d99';c.setLineDash([14,12]);c.beginPath();c.arc(215,-235,130,0,7);c.stroke();c.setLineDash([]);
   c.fillStyle=col;c.fillRect(-13,-13,26,26);const k=ss(.5,1.6,t);c.setLineDash([16,14]);c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(0,0);c.lineTo(215*k,-235*k);c.stroke();c.setLineDash([]);const p=t%.9/.9;c.fillStyle='#ff4d4d';c.beginPath();c.arc(215,-235,16,0,7);c.fill();c.globalAlpha=1-p;c.lineWidth=5;c.strokeStyle='#ff4d4d';c.beginPath();c.arc(215,-235,16+p*90,0,7);c.stroke();c.globalAlpha=1;c.translate(-540,-820)});
   txt('DEAD ZONE',755,430,mono(46),'#ff8a7a');txt('STATION',540,890,mono(36),col);txt('SIGNAL 13',540,300,mono(64),col)},
 hull(t){c.fillStyle='#7a4a36';c.fillRect(0,0,1080,1920);const s=1+t*.018;c.save();c.translate(540,850);c.scale(s,s);c.rotate(-.05);c.translate(-540,-850);const r=rng(6);
   for(const [x,y,w,h,k] of [[-80,-60,560,620,'#84513b'],[500,-60,700,480,'#6f4231'],[-80,580,300,800,'#6f4231'],[240,440,960,760,'#8b573f'],[-80,1400,700,700,'#7f4d38'],[640,1220,600,800,'#694030']]){c.fillStyle=k;c.fillRect(x,y,w,h);c.strokeStyle='#3a211c';c.lineWidth=9;c.strokeRect(x,y,w,h);c.fillStyle='#3a211c';for(let i=30;i<w;i+=88){for(const yy of[y+24,y+h-24]){c.beginPath();c.arc(x+i,yy,8,0,7);c.fill()}}}
   for(let i=0;i<46;i++){const x=r()*1200-60,y=r()*1900,w=20+r()*120;c.fillStyle=i%2?'#b56a3c55':'#4a2a2266';c.beginPath();c.ellipse(x,y,w,w*.4,r(),0,7);c.fill();if(i%4==0){c.fillRect(x-7,y,14,80+r()*170)}}
   c.fillStyle='#e8d9c4';c.fillRect(250,560,580,22);c.fillRect(250,1120,580,22);txt('13',540,1062,sans(560),'#e8d9c4');txt('KEPLER SURVEY',540,1210,mono(56),'#e8d9c4');
   c.globalAlpha=1;for(let i=0;i<150;i++){const x=230+r()*620,y=540+r()*690,w=3+r()*22;c.fillStyle=i%2?'#8b573f':'#7a4a36';c.beginPath();c.ellipse(x,y,w*1.6,w*.6,r()*3,0,7);c.fill()}
   const d=ss(1.2,2.3,t);c.restore();const lx=lerp(150,540,ss(.1,2.3,t))+12*Math.sin(t*3),ly=lerp(560,850,ss(.1,2.2,t))+10*Math.cos(t*2.3);crossfadeDark(lx,ly,640+120*d,.95);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(lx,ly,0,lx,ly,520);g.addColorStop(0,'#ffe2a838');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,1080,1920);c.globalCompositeOperation='source-over'},
 tag(t){const D=at('cole').t-at('wiped').t+.05;const zoom=1+t*.03+(t>D?.09*(1-Math.exp(-(t-D)*9)):0);c.fillStyle='#a8927c';c.fillRect(0,0,1080,1920);c.save();c.translate(540,850);c.scale(zoom,zoom);c.rotate(-.06);c.translate(-540,-850);c.strokeStyle='#7d6a58';c.lineWidth=10;for(const x of[-40,1120]){c.beginPath();c.moveTo(x,-100);c.quadraticCurveTo(x+(x<0?150:-150),900,x,2000);c.stroke()}
   c.fillStyle='#97826d';c.beginPath();c.moveTo(-100,1330);c.quadraticCurveTo(540,1230,1200,1360);c.lineTo(1200,2000);c.lineTo(-100,2000);c.fill();c.fillStyle='#8a4a2c';c.fillRect(-100,430,1300,64);
   c.fillStyle='#4a4038';c.beginPath();c.roundRect(150,640,780,400,34);c.fill();c.fillStyle='#1d2740';c.beginPath();c.roundRect(172,662,736,356,24);c.fill();c.strokeStyle='#e8d9c4';c.lineWidth=5;c.setLineDash([20,13]);c.beginPath();c.roundRect(192,682,696,316,16);c.stroke();c.setLineDash([]);txt('COLE',540,900,sans(230),'#f4ead8');txt('CMDR · KEPLER 13',540,970,mono(42),'#f4ead8cc');
   // dust, wiped away in three strokes
   const wp=[[.35,.75,1],[.95,1.35,-1],[1.55,1.95,1]];const done=wp.map(([a,b])=>ss(a,b,t));const r=rng(9);for(let i=0;i<560;i++){const x=150+r()*780,y=635+r()*410,b=clamp(Math.floor((y-635)/137),0,2),w=(done[b]>.99?12:26)+r()*(done[b]>.99?12:42);const fx=(x-150)/780,k=wp[b][2]>0?done[b]>fx:done[b]>1-fx;if(k&&i%80)continue;c.fillStyle=['#b89f86','#a8917a','#c9b197'][i%3];c.beginPath();c.ellipse(x,y,w,w*.55,r()*3,0,7);c.fill()}
   const i=t<.85?0:t<1.45?1:2,[a,b,dr]=wp[i],k=ss(a,b,t),hx=dr>0?lerp(130,960,k):lerp(960,130,k),hy=704+i*137;const out=ss(1.98,2.35,t)*1100;c.save();c.translate(hx+out,hy+out*.6);c.rotate(-.5);c.fillStyle='#5b6478';c.strokeStyle='#0b0609';c.lineWidth=9;c.beginPath();c.roundRect(-10,70,250,900,90);c.fill();c.stroke();for(let f=0;f<4;f++){c.beginPath();c.roundRect(-92+f*76,-110+Math.abs(f-1.4)*24,72,270,36);c.fill();c.stroke()}c.beginPath();c.roundRect(-96,60,320,260,80);c.fill();c.stroke();c.fillStyle='#7d879d';c.beginPath();c.roundRect(-60,110,240,110,50);c.fill();c.fillStyle='#ff7a3d';c.fillRect(-6,390,242,60);c.restore();
   c.restore();crossfadeDark(540,840,1000,.93);if(t>D){c.globalAlpha=Math.max(0,.35-(t-D)*1.6);c.fillStyle='#fff';c.fillRect(0,0,1080,1920);c.globalAlpha=1}},
 incoming(t){const on=t%.45<.27;c.fillStyle='#0a060c';c.fillRect(0,0,1080,1920);crt(t,'#ff4d4d',()=>{txt('SUIT RADIO',540,520,mono(56),'#ff8a7acc');c.globalAlpha=on?1:.18;c.fillStyle='#ff4d4d';c.beginPath();c.arc(540,800,150,0,7);c.fill();c.globalAlpha=1;for(let i=1;i<4;i++){const p=(t*1.3+i/3)%1;c.globalAlpha=1-p;c.strokeStyle='#ff4d4d';c.lineWidth=8;c.beginPath();c.arc(540,800,150+p*260,0,7);c.stroke()}c.globalAlpha=1;txt('FROM: STATION',540,1190,mono(76),'#fff')})},
 end(t){c.fillStyle='#05030a';c.fillRect(0,0,1080,1920);const j=t<.5||Math.sin(t*37)>.93?(Math.sin(t*180)*16):0;const a=ss(0,.25,t);c.globalAlpha=a;const f=sans(200);for(const [dx,k] of [[-7+j,'#ff3b5c'],[7-j,'#37e6ff'],[0,'#fff']]){c.globalCompositeOperation=k=='#fff'?'source-over':'lighter';txt('SIGNAL',540+dx,740,f,k);txt('13',540+dx,1000,sans(300),k)}c.globalCompositeOperation='source-over';
   wave(1110,30+40*Math.abs(Math.sin(t*5)),'#ff4d4d',t);c.globalAlpha=ss(1.2,1.6,t);txt(META.ask,540,1290,sans(META.askSize||92),'#ffd23d');c.globalAlpha=ss(1.8,2.1,t);txt(`PART ${META.part+1} COMING SOON`,540,1390,mono(54),'#ffffffcc');c.globalAlpha=1}};

if(screens)Object.assign(SCR,screens({c,txt,mono,sans,crt,wave,crossfadeDark,glow,rng,lerp,clamp,ss,u,at}));
// ---------- captions ----------
const CH=[];for(const s of SEG){let cur=[];const fl=()=>{if(cur.length)CH.push({w:cur,s:s.id}),cur=[]};for(const w of s.words){cur.push(w);if(/[.?,]$/.test(w[1])||cur.length>=3||cur.map(x=>x[1]).join(' ').length>14)fl()}fl()}
CH.forEach((x,i)=>{x.a=x.w[0][0]-.04;const seg=SEG.find(s=>s.id==x.s);const n=CH[i+1];x.b=n&&n.s==x.s?n.w[0][0]-.04:seg.end+.12});
function captions(t){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const rd=x.s=='whisper'||x.s=='ai'||SEG.find(s=>s.id==x.s).radio;const W0=x.w.map(w=>w[1].toUpperCase());let fs=100;c.save();c.textAlign='left';c.lineJoin='round';c.font=sans(fs);const gap=28;let tot=()=>W0.reduce((s,w)=>s+c.measureText(w).width,0)+gap*(W0.length-1);while(tot()>930){fs-=4;c.font=sans(fs)}
  const pop=1+.12*Math.exp(-(t-x.a)*16);c.translate(540,1440);c.scale(pop,pop);let X=-tot()/2;const jx=rd?Math.sin(t*70)*3:0;x.w.forEach((w,i)=>{const nx=x.w[i+1]?x.w[i+1][0]:1e9;const act=t>=w[0]-.04&&t<nx-.04;c.strokeStyle='#05060d';c.lineWidth=24;c.strokeText(W0[i],X+jx,0);c.fillStyle=rd?(act?'#ff5a5a':'#ffc9c4'):(act?'#ffd23d':'#fff');c.fillText(W0[i],X+jx,0);X+=c.measureText(W0[i]).width+gap});c.restore()}

let last=-9;
function drawAt(fi){const time=fi/FPS;let s=SHOTS[0];for(const x of SHOTS)if(time>=x.t0-1e-6)s=x;const t=Math.max(0,time-s.t0),S=SETS[s.set];const seq=fi===last+1&&t>=1/FPS;last=fi;
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  if(s.scr){c.save();c.scale(u,u);SCR[s.scr](t);c.restore()}
  else{for(const k in SETS)SETS[k].g.visible=k==s.set;SETS.prints.g.userData.st.visible=s.name=='track';for(const k in C)C[k].g.visible=k in s.cast;
    G.light.value.set(...S.light).normalize();G.shade.value.set(S.shade);G.shadow.value.set(S.shadow);G.outline.value.set(S.outline);G.rim.value.set(S.rim);G.rimW.value=S.rimW;G.rimD.value.set(...S.rimD).normalize();
    const bolt=(s.bolt||[]).some(b=>t>=b&&t<b+.1);G.key.value.set(bolt?'#ffffff':S.key).multiplyScalar(bolt?1.35:1);
    const k=s.cam(t,s.d);cam.fov=k.fov;cam.position.set(...k.p).add(V(Math.sin(time*.9)*.014+Math.sin(time*2.3)*.005,Math.sin(time*1.3)*.014,0));cam.lookAt(V(...k.l));cam.updateProjectionMatrix();cam.updateMatrixWorld();
    for(const n in s.cast){const ch=C[n];ch.update(s.cast[n](t),time,1/FPS,!seq);if(ch.lids){const b=(s.blink||[]).some(x=>t>=x&&t<x+.13)||(s.shut&&s.shut(t));ch.lids.forEach(l=>{l.rotation.x=b?1.35:s.wide?-.55:.15});ch.brows.forEach((q,i)=>{q.position.y=(s.wide?.092:.072);q.rotation.z=(i?1:-1)*(s.wide?-.3:-.1)});ch.mouth.scale.set(1,(s.wide?2.0:1)*(s.talk&&s.talk(t)?.7+1.5*Math.abs(Math.sin(t*15)*Math.sin(t*6.3+1)):1),1)}}
    const led=SETS.room.g.userData.led;const lo=typeof s.ledOff=='function'?s.ledOff(t):s.ledOff;led.visible=!lo;SETS.pit.g.userData.straps.visible=!!s.straps;SETS.gate.g.userData.light(s.lit?s.lit(t):true);if(s.door)SETS.lock.g.userData.door(s.door(t));
    S.anim.forEach(f=>f(time));if(s.set=='room')led.visible=!lo&&(s.name!='spoke'||t%.2<.13);
    bg(S,time);if(bolt){c.fillStyle='#ffe9d055';c.fillRect(0,0,W,H);c.strokeStyle='#fff8e8';c.lineWidth=7*u;c.beginPath();const r=rng(Math.floor(t*9));let x=W*(.25+.5*r()),y=0;c.moveTo(x,y);while(y<H*.42){x+=(r()-.5)*110*u;y+=60*u;c.lineTo(x,y)}c.stroke()}
    R.clear();R.render(occS,cam);R.render(world,cam);isOutline.forEach(m=>m.visible=false);chars.overrideMaterial=shadowMat;R.render(chars,cam);chars.overrideMaterial=null;isOutline.forEach(m=>m.visible=true);R.render(chars,cam);c.drawImage(R.domElement,0,0,W,H);
    // practical lights
    if(s.set=='room'){const p=proj([.78,1.16,.9]);if(led.visible)glow(p.x,p.y,(s.name=='spoke'?420:170)*u,s.name=='spoke'?'#ff4d4daa':'#4dffb877');glow(W*.5,H*.3,520*u,'#3f7fb833')}
    if(s.set=='lock'){const p=proj([0,1.5,-3]);glow(p.x,p.y,760*u,'#ff3b3b55',s.door(t)*(.7+.3*Math.sin(time*9)));}
    if(s.set=='gate'){const w=proj([0,1.6,-1.2]);if(s.lit?.(t)??true)glow(w.x,w.y,(620/Math.max(1,w.d)*2)*u,'#ffd9a055')}
    if(s.set=='desert'){const p=proj([-2.6,.7,-8]);glow(p.x,p.y,260*u,'#ffd88a66')}
    if(s.name=='track'){const p=proj([.4,1,-22]);glow(p.x,p.y,(180+260*ss(1.8,3,t))*u,'#ffe9a8bb')}
    if(s.lamp&&s.cast.cole){const ch=C.cole;const o=V(.2,.25,.12).applyMatrix4(ch.head.matrixWorld),d=V(0,-.28,1).transformDirection(ch.head.matrixWorld);const a=proj(o),e=proj(o.clone().addScaledVector(d,3.2));const r1=.55/Math.max(.6,e.d)*H*.8;const g=c.createLinearGradient(a.x,a.y,e.x,e.y);g.addColorStop(0,'#fff0c088');g.addColorStop(1,'#fff0c000');c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;const n=Math.atan2(e.y-a.y,e.x-a.x)+Math.PI/2;const away=e.d>a.d+.3;if(!away&&Math.hypot(e.x-a.x,e.y-a.y)>60*u&&e.d>.6){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(e.x+Math.cos(n)*r1,e.y+Math.sin(n)*r1);c.lineTo(e.x-Math.cos(n)*r1,e.y-Math.sin(n)*r1);c.fill()}c.restore();if(!away)glow(a.x,a.y,Math.min(260,520/a.d)*u,'#fff0c0aa');else{const f=proj([ch.J.H.x-.1,1.4,-5.6]);glow(f.x,f.y,420*u,'#ffe0a02c')}}
    parts(S,time);
    if(s.dim){c.fillStyle=`rgba(4,6,16,${s.dim})`;c.fillRect(0,0,W,H)}
    if(s.beam){c.save();c.scale(u,u);crossfadeDark(lerp(250,560,ss(.2,1.3,t)),lerp(1150,760,ss(.2,1.4,t))+8*Math.sin(t*3),780,.93);c.restore()}}
  // finish: vignette, grain, HUD, captions
  const v=c.createRadialGradient(W/2,H*.47,W*.5,W/2,H*.5,H*.64);v.addColorStop(0,'#0000');v.addColorStop(1,'#02030ac8');c.fillStyle=v;c.fillRect(0,0,W,H);
  c.fillStyle='#fff';const gr=rng(fi*13+1);for(let i=0;i<380;i++){c.globalAlpha=.05+.06*gr();c.fillRect(gr()*W,gr()*H,2.4*u,2.4*u)}c.globalAlpha=1;
  c.save();c.scale(u,u);if(s.hud=='day'){const n=Math.min(412,Math.floor(412*ss(.1,1.5,t)));c.shadowColor='#57ffc4';c.shadowBlur=20*u;txt(`DAY ${String(n).padStart(3,'0')}`,540,330,mono(120),'#d9fff2');txt('KEPLER STATION · CREW: 1',540,396,mono(42),'#c9ffe9');c.shadowBlur=0}
  if(s.oxy){const m=lerp(s.oxy[0],s.oxy[1],clamp(t/s.d)),lo=m<15,col=lo?'#ff5a4d':'#9ff5dc';c.shadowColor=col;c.shadowBlur=18*u;txt('OXYGEN',540,290,mono(44),col);txt(`${String(Math.floor(m)).padStart(2,'0')}:${String(Math.floor(m%1*60)).padStart(2,'0')}`,540,400,mono(112),lo&&t%.6>.42?col+'66':'#fff');c.shadowBlur=0;c.strokeStyle=col;c.lineWidth=4;c.strokeRect(300,436,480,24);c.fillStyle=col;c.fillRect(306,442,468*m/40,12)}
  if(s.scr!='end'){c.globalAlpha=.85;txt(`SIGNAL 13 · PART ${META.part}`,540,170,mono(34),'#ffffffb0');c.globalAlpha=1;captions(time)}c.restore();
  // glitch cut into radio moments
  if((s.name=='whisper'||s.name=='end'||s.name=='radio'||s.glitch)&&t<.2){for(let i=0;i<9;i++){const y=gr()*H,h=(20+gr()*90)*u;c.drawImage(cv,0,y,W,h,(gr()-.5)*140*u,y,W,h)}}
  if(time<.35&&fi>0){c.fillStyle='#02030a';c.globalAlpha=(1-time/.35)*.6;c.fillRect(0,0,W,H);c.globalAlpha=1}
  if(TOTAL-time<.25){c.fillStyle='#000';c.globalAlpha=1-(TOTAL-time)/.25;c.fillRect(0,0,W,H);c.globalAlpha=1}}
window.info={frames:Math.floor(TOTAL*FPS),fps:FPS,seg:SEG,shots:SHOTS.map(s=>({name:s.name,set:s.set,scr:s.scr||'',t0:s.t0,d:s.d,sfx:s.sfx||[]}))};
window.frame=(i,q=.93)=>{drawAt(i);return cv.toDataURL('image/jpeg',q)};window.ready=1;
