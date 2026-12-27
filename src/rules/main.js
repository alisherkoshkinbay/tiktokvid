import {T,V,G,Char,shadowMat,isOutline,rng,lerp,clamp,ss} from '/engine.js';
import {SETS} from './sets.js';import {CAST} from './cast.js';import {SEG,at} from './voice.js';import {SHOTS,TOTAL,CCL,CCD,CC7,SIT,MAN,K3,K4} from './shots.js';
const W=+(new URLSearchParams(location.search).get('w')||1080),H=W*16/9,FPS=30,u=W/1080;
for(const [n,f] of [['Hand','reenie-beanie'],['Type','special-elite']])document.fonts.add(await new FontFace(n,`url(/rules/${f}-latin-400-normal.woff2)`).load());
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setSize(W,H,false);R.autoClear=false;R.setClearColor(0,0);G.res.value.set(W,H);G.px.value=3.4;G.outline.value.set('#05080a');
const cam=new T.PerspectiveCamera(38,W/H,.05,60),world=new T.Scene(),chars=new T.Scene(),C={};
for(const k in CAST){C[k]=new Char(CAST[k]);chars.add(C[k].g)}for(const k in SETS)world.add(SETS[k].g);
const proj=p=>{const v=V(...p).project(cam);return[(v.x*.5+.5)*1080,(.5-v.y*.5)*1920]};
const mono=(s,w=700)=>`${w} ${s}px DejaVu Sans Mono`,sans=(s,w=900)=>`${w} ${s}px Inter Display, Inter, DejaVu Sans`;
const txt=(s,x,y,f,col,al='center',q=c)=>{q.font=f;q.textAlign=al;q.fillStyle=col;q.fillText(s,x,y)};
const rad=(x,y,r,a,b,comp='source-over')=>{const g=c.createRadialGradient(x,y,r*.12,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.save();c.globalCompositeOperation=comp;c.fillStyle=g;c.fillRect(0,0,1080,1920);c.restore()};
// ---------- 3D pass ----------
function draw3(s,t,time,seq,asp=W/H){const S=SETS[s.set],U=S.u,k=s.cam(t,s.d);const off=s.offAt!=null&&t>=s.offAt,m=off?{key:'#33475a',shade:'#131c28',rim:'#7fb7d8',rimW:.3}:s.mood;
  for(const q in SETS)SETS[q].g.visible=q==s.set;G.light.value.set(...S.light).normalize();if(s.mon&&!off)G.light.value.set(.1,.15,1).normalize();if(s.set=='office'&&s.cctv)G.light.value.set(.45,.8,-.5).normalize();
  G.key.value.set(m.key);G.shade.value.set(m.shade);G.rim.value.set(m.rim);G.rimW.value=m.rimW;if(s.cctv&&s.set=='office'){G.key.value.set(1.42,1.42,1.38);G.shade.value.set('#7d8f92')}G.rimD.value.set(-.8,.35,-.45).normalize();G.shadow.value.set('#0b1012');
  cam.aspect=asp;cam.fov=k.fov;cam.position.set(...k.p);if(!s.cctv&&!s.still)cam.position.add(V(Math.sin(time*.9)*.012,Math.sin(time*1.4)*.012,0));cam.lookAt(V(...k.l));cam.updateProjectionMatrix();cam.updateMatrixWorld();
  SETS.office.u.wall.visible=k.p[2]<1.2;let yaw=0;for(const n in C)C[n].g.visible=n in s.cast&&!(s.gone&&t>s.gone);
  for(const n in s.cast){const ch=C[n],p=s.cast[n](t);ch.update(p,s.still?0:time,1/FPS,!seq);if(n!='man'){if(s.set=='office'&&n!='man')yaw=p.yaw;const b=(s.blink||[]).some(x=>t>=x&&t<x+.13);ch.lids.forEach(l=>l.rotation.x=n=='grin'?-.9:b?1.35:s.wide?-.55:.2);ch.brows.forEach((q,i)=>{q.position.y=s.wide?.08:.064;q.rotation.z=(i?1:-1)*(n=='grin'?.35:s.wide?-.3:-.06)});ch.mouth.scale.set(1,s.wide?1.7:1,1)}}
  if(s.set=='office'){U.chair.rotation.y=(s.gone&&t>s.gone)?1.1+Math.sin((t-s.gone)*2.2)*.25*Math.exp(-(t-s.gone)*.6):yaw;U.scr.forEach((q,i)=>{q.material.map=off||s.set2?null:MON[i];q.material.color.set(off?'#05080a':'#fff');q.material.needsUpdate=true})}
  if(s.set=='door'){U.sil.visible=s.sil>0&&(s.name!='four'||time>=K4);U.sil.material.opacity=s.hand!=null?.8:1;U.sil.position.x=(s.hand!=null?.56:.45)+.012*Math.sin(time*1.1);U.hand.visible=s.hand!=null&&t>=s.hand;U.bolt.position.x=s.bolt?lerp(-.17,.02,s.bolt(t)):.02;U.lever.forEach((l,i)=>l.rotation.z=s.jiggle&&((t>.75&&t<1.2)||t>1.5&&t<1.9)?(i?1:-1)*.35*Math.abs(Math.sin(t*26)):0)}
  R.clear();R.render(world,cam);isOutline.forEach(m=>m.visible=false);chars.overrideMaterial=shadowMat;R.render(chars,cam);chars.overrideMaterial=null;isOutline.forEach(m=>m.visible=true);R.render(chars,cam);return{S,off}}
// ---------- monitor pictures: real views of the sets for 1, 2 and 7, simple drawings for the rest ----------
const VW=480,VH=360,view=(f)=>{const k=document.createElement('canvas');k.width=VW;k.height=VH;f(k.getContext('2d'));return k};
const shot3=s=>view(q=>{q.fillStyle='#0a0f0d';q.fillRect(0,0,VW,VH);draw3({d:1,mood:{key:'#e9efe2',shade:'#53666a',rim:'#000',rimW:0},cctv:1,...s},0,0,false,4/3);q.filter='grayscale(1) contrast(1.25) brightness(.95)';q.drawImage(R.domElement,0,0,VW,VH);tint(q)});
const tint=q=>{q.filter='none';q.globalCompositeOperation='multiply';q.fillStyle='#b9e6cc';q.fillRect(0,0,VW,VH);q.globalCompositeOperation='source-over';const g=q.createRadialGradient(240,180,90,240,180,310);g.addColorStop(0,'#0000');g.addColorStop(1,'#000c');q.fillStyle=g;q.fillRect(0,0,VW,VH)};
const poly=(q,col,...p)=>{q.fillStyle=col;q.beginPath();p.forEach(v=>q.lineTo(...v));q.fill()};
const box=(q)=>{poly(q,'#8c9a92',[0,0],[480,0],[330,110],[150,110]);poly(q,'#5c6963',[0,0],[150,110],[150,240],[0,360]);poly(q,'#525e59',[480,0],[330,110],[330,240],[480,360]);poly(q,'#39433f',[0,360],[150,240],[330,240],[480,360]);poly(q,'#6b7871',[150,110],[330,110],[330,240],[150,240])};
let MON=[];{const blank=[];MON=blank;
 const V1=shot3({set:'door',cast:{},cam:CCD,sil:0}),mkV2=c=>shot3({set:'lobby',cast:c,cam:CCL});
 const V3=view(q=>{box(q);poly(q,'#20292a',[185,130],[295,130],[295,240],[185,240]);poly(q,'#a4afa9',[190,135],[238,135],[238,240],[190,240]);poly(q,'#a4afa9',[242,135],[290,135],[290,240],[242,240]);q.fillStyle='#e8fff2';q.fillRect(226,117,28,9);tint(q)});
 const V4=view(q=>{q.fillStyle='#4b5752';q.fillRect(0,0,480,360);for(let i=0;i<9;i++){poly(q,i%2?'#7d8a83':'#69766f',[60+i*22,360-i*34],[420-i*8,360-i*34],[412-i*8,326-i*34],[82+i*22,326-i*34]);poly(q,'#2a332f',[82+i*22,326-i*34],[412-i*8,326-i*34],[412-i*8,332-i*34],[82+i*22,332-i*34])}q.strokeStyle='#1a211e';q.lineWidth=9;q.beginPath();q.moveTo(440,300);q.lineTo(352,20);q.stroke();tint(q)});
 const V5=view(q=>{box(q);for(const [x,w,h] of [[70,44,300],[366,44,300],[170,22,150],[288,22,150]]){q.fillStyle='#a1ada6';q.fillRect(x,175-h/2,w,h);q.fillStyle='#d9c65a';q.fillRect(x,175+h*.2,w,h*.12)}q.fillStyle='#232b29';q.beginPath();q.roundRect(205,205,72,34,8);q.fill();tint(q)});
 const V6=view(q=>{q.fillStyle='#1d2624';q.fillRect(0,0,480,360);q.fillStyle='#55625c';q.fillRect(0,210,480,150);const r=rng(3);for(let i=0;i<9;i++){const h=40+r()*110;q.fillStyle='#0f1514';q.fillRect(i*56,210-h,50,h);q.fillStyle='#cfe6d6';for(let j=0;j<5;j++)if(r()>.5)q.fillRect(i*56+8+r()*30,218-h+r()*(h-20),5,7)}q.fillStyle='#8c9a92';q.fillRect(300,180,120,80);q.fillStyle='#2a332f';q.fillRect(318,196,84,46);tint(q)});
 const tex=k=>new T.CanvasTexture(k);const V2=mkV2({man:()=>({p:MAN(),x:.35,z:-3.6,yaw:-.2})}),V2g=mkV2({});
 var PIC=[V1,V2,V3,V4,V5,V6],PG=V2g,TX=PIC.map(tex),TG=tex(V2g);MON=TX;
 var P7=shot3({set:'office',cast:{guard:()=>({p:SIT(),x:0,z:0,yaw:0})},cam:CC7})}
const NAMES=['ENTRANCE','LOBBY','ELEVATOR','STAIRS','PARKING','ROOF','? ? ?'];
// ---------- 2D screens ----------
const RULES=['Lock the front door at midnight.','3 knocks = a person.  4 = NOT.','The man in the lobby is a mannequin.','If he moves: lights off. Don\'t breathe.','There are only 6 cameras.'];
const BIG=[null,['LOCK THE','FRONT DOOR','AT MIDNIGHT'],['3 KNOCKS =','a person.','4 KNOCKS ='],['THE MAN IN','THE LOBBY IS A','MANNEQUIN'],['IF HE MOVES:','LIGHTS OFF.','DON\'T BREATHE'],['THERE ARE','ONLY SIX','CAMERAS']];
const paper=(()=>{const k=document.createElement('canvas');k.width=1080;k.height=1920;const q=k.getContext('2d'),r=rng(7);q.fillStyle='#d9ceae';q.fillRect(0,0,1080,1920);for(let i=0;i<240;i++){q.fillStyle=i%2?'#8b764b12':'#fff6da14';q.beginPath();q.ellipse(r()*1080,r()*1920,40+r()*220,30+r()*150,r()*3,0,7);q.fill()}q.strokeStyle='#6d86a035';q.lineWidth=3;for(let y=250;y<1900;y+=118){q.beginPath();q.moveTo(0,y);q.lineTo(1080,y+4);q.stroke()}q.strokeStyle='#b0484855';q.beginPath();q.moveTo(130,0);q.lineTo(126,1920);q.stroke();
  for(const [x0,y0,x1,y1] of [[0,930,1080,960],[560,0,535,1920]]){const g=q.createLinearGradient(x0?x0-20:0,x0?0:y0-20,x0?x0+20:0,x0?0:y0+20);g.addColorStop(0,'#5a472800');g.addColorStop(.5,'#5a472855');g.addColorStop(.52,'#fff3d044');g.addColorStop(1,'#fff3d000');q.fillStyle=g;x0?q.fillRect(x0-20,0,40,1920):q.fillRect(0,y0-20,1080,60)}
  q.strokeStyle='#6b431f40';q.lineWidth=16;q.beginPath();q.arc(850,1560,150,.4,6.1);q.stroke();q.lineWidth=5;q.beginPath();q.arc(845,1563,138,0,5);q.stroke();return k})();
const hand=(s)=>`400 ${s}px Hand`;
function ink(s,x,y,f,col,al='left'){c.save();c.lineJoin='round';txt(s,x,y,f,col,al);c.strokeStyle=col;c.lineWidth=2.6;c.strokeText(s,x,y);c.restore()}
function smear(x,y,w,seed){const r=rng(seed);c.fillStyle='#4a080b';for(let i=0;i<(w>300?7:5);i++){c.globalAlpha=w>300?.97:.85;c.beginPath();const y0=y+i*(w>300?14:22)-(w>300?52:40);c.moveTo(x,y0);for(let k=0;k<=10;k++)c.lineTo(x+w*k/10,y0+(r()-.5)*12+k*1.5);for(let k=10;k>=0;k--)c.lineTo(x+w*k/10,y0+17*(1-k/13)+(r()-.5)*10+k*1.5);c.fill()}for(let i=0;i<16;i++){c.beginPath();c.arc(x+r()*w*1.05,y+(r()-.5)*170,3+r()*8,0,7);c.fill()}c.globalAlpha=1}
const SCR={
 note(t,s,time){const n=s.n,z=n?1.0+.02*t:1.05+.025*t;c.save();c.translate(540,820);c.scale(z,z);c.rotate(n?-.022:-.03);c.translate(-540,-820);c.drawImage(paper,-60,-60,1200,2040);
   if(!n){ink('RULES',540,330,hand(210),'#1c2333','center');c.strokeStyle='#1c2333';c.lineWidth=7;c.beginPath();c.moveTo(330,362);c.quadraticCurveTo(540,342,760,368);c.stroke();
     RULES.forEach((q,i)=>{const y=510+i*150,p=q.length>30?.0:0;ink(`${i+1}.`,110,y,hand(118),'#8c1d1d');let f=100;c.font=hand(f);while(c.measureText(q).width>780)c.font=hand(--f);ink(q,200,y,hand(f),'#1c2333')});smear(185,1084,810,5)}
   else{txt('RULE',540,360,'400 120px Type','#1c2333');const p=1+.5*Math.exp(-Math.max(0,t-.1)*14);c.save();c.translate(540,640);c.scale(p,p);ink(String(n),0,90,hand(430),'#9c1717','center');c.restore();c.strokeStyle='#9c1717';c.lineWidth=11;c.beginPath();c.ellipse(545,625,205,190,-.2,-1.2,-1.2+6.6*ss(.12,.45,t));c.stroke();
     const id=['','lock','knocks','man','ifmoves','six'][n],t1=at(id).t-SHOTS.find(x=>x===s).t0-.2;BIG[n].forEach((q,i)=>{const k=ss(t1-.1+i*.22,t1+.14+i*.22,t);c.save();c.beginPath();c.rect(0,850+i*150,1080*k,165);c.clip();ink(q,n==2&&i==2?470:540,975+i*150,hand(n==3?150:172),'#1c2333','center');c.restore()});if(n==2){if(t>t1+.6)smear(800,1240,170,3)}}
   c.restore();const lx=540+30*Math.sin(time*1.3),ly=(n?760:lerp(560,820,ss(0,2.4,t)))+20*Math.cos(time*1.1);rad(lx,ly,1050,'#0000','#050608f2');rad(lx,ly,760,'#ffdf9a30','#0000','lighter')},
 clock(t){c.fillStyle='#040606';c.fillRect(0,0,1080,1920);const b=t>1.0;c.save();c.shadowColor='#ff2a2a';c.shadowBlur=46*u;txt(b?'3:00':'2:59',540,900,mono(330),'#ff3b36');txt('AM',850,1010,mono(70),'#ff3b36');c.restore();rad(540,800,900,'#ff2a2a1c','#0000','lighter');c.fillStyle='#0005';for(let y=0;y<1920;y+=9)c.fillRect(0,y,1080,3)},
 black(t){c.fillStyle='#010203';c.fillRect(0,0,1080,1920)},
 grid(t,s,time){c.fillStyle='#050807';c.fillRect(0,0,1080,1920);const t0=at('counted').end-s.t0+.15,t7=at('seven').t-s.t0-.02,on7=t>t7;const sh=on7?Math.exp(-(t-t7)*9)*22:0;c.save();c.translate(Math.sin(t*90)*sh,Math.cos(t*77)*sh);
   for(let i=0;i<7;i++){if(i==6&&!on7)continue;const x=i==6?300:46+(i%2)*504,y=i==6?1150:230+Math.floor(i/2)*305,w=i==6?480:484,h=i==6?300:285,hot=i<6&&t>t0+i*.2&&t<t0+i*.2+.2;c.fillStyle='#1b2226';c.fillRect(x-10,y-10,w+20,h+20);c.drawImage(i==6?P7:i==1?PG:PIC[i],x,y,w,h);noise(x,y,w,h,time+i,i==6&&t<t7+.3?.9:.16);
     txt('CAM '+(i+1),x+16,y+40,mono(30),i==6?'#ff4d45':'#e8fff2','left');const ct=i<6&&t>t0+i*.2;if(ct){c.fillStyle=hot?'#ffe14d':'#ffe14d';c.save();c.shadowColor='#000';c.shadowBlur=20*u;txt(String(i+1),x+w-22,y+h-22,sans(hot?150:96),'#ffe14d','right');c.restore();if(hot){c.strokeStyle='#ffe14d';c.lineWidth=9;c.strokeRect(x,y,w,h)}}
     if(i==6){c.strokeStyle='#ff2f2a';c.lineWidth=t%.4<.26?14:7;c.strokeRect(x-5,y-5,w+10,h+10);c.save();c.shadowColor='#000';c.shadowBlur=20*u;txt('7',x+w-22,y+h-22,sans(150),'#ff3b36','right');c.restore()}}
   c.restore();if(on7){rad(540,900,1200,'#ff20200c','#ff202033')}},
 write(t,s,time){c.save();const z=1.55-.09*t;c.translate(540,820);c.scale(z,z);c.rotate(.04);c.translate(-lerp(430,800,clamp(t/2.9)),-1010);c.drawImage(paper,-160,-260,1700,2500);
   for(let i=0;i<5;i++){const y=510+i*150;ink(`${i+1}.`,110,y,hand(118),'#8c1d1d');if(i<4){let f=100;c.font=hand(f);while(c.measureText(RULES[i]).width>780)c.font=hand(--f);ink(RULES[i],200,y,hand(f),'#1c2333')}}
   const q=RULES[4];c.font=hand(100);const w=c.measureText(q).width,k=clamp(t/2.9),x=200+w*k;c.save();c.beginPath();c.rect(190,990,x-190,190);c.clip();ink(q,200,1110,hand(100),'#1c2333');c.restore();
   const px=x+4,py=1092+18*Math.sin(t*23)*(k<1?1:0);c.save();c.translate(px,py);c.rotate(-.62);c.fillStyle='#0006';c.beginPath();c.ellipse(250,70,300,60,.2,0,7);c.fill();c.lineWidth=7;c.strokeStyle='#05080a';
   c.fillStyle='#1d2b4a';c.beginPath();c.moveTo(0,0);c.lineTo(34,-14);c.lineTo(330,-14);c.lineTo(330,20);c.lineTo(34,20);c.closePath();c.fill();c.stroke();c.rotate(.62);
   // hand: palm, sleeve, curled fingers, thumb over the pen
   c.fillStyle='#34425f';c.beginPath();c.moveTo(330,90);c.lineTo(980,560);c.lineTo(760,900);c.lineTo(190,330);c.closePath();c.fill();c.stroke();c.fillStyle='#e4e2da';c.beginPath();c.moveTo(322,84);c.lineTo(362,112);c.lineTo(222,362);c.lineTo(180,322);c.closePath();c.fill();c.stroke();
   c.fillStyle='#c8a288';c.beginPath();c.ellipse(205,165,140,108,.75,0,7);c.fill();c.stroke();for(const [x,y,l,a] of [[92,118,150,-2.55],[120,168,140,-2.75],[150,215,120,-2.9]]){c.save();c.translate(x+60,y);c.rotate(a);c.beginPath();c.roundRect(-20,-27,l,54,27);c.fill();c.stroke();c.restore()}c.save();c.translate(200,70);c.rotate(2.62);c.beginPath();c.roundRect(-24,-29,175,58,29);c.fill();c.stroke();c.fillStyle='#e2c2a8';c.beginPath();c.roundRect(112,-17,32,32,14);c.fill();c.restore();c.restore();
   c.restore();rad(520,800,1050,'#0000','#050608f0');rad(520,800,760,'#ffdf9a2c','#0000','lighter')},
};
function noise(x,y,w,h,s,a){const r=rng(Math.floor(s*30)*7+3);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();for(let i=0;i<w*h/2600*(a>.5?5:1);i++){c.globalAlpha=a*(.4+r());c.fillStyle=r()>.5?'#e8fff2':'#000';c.fillRect(x+r()*w,y+r()*h,4+r()*26,3)}c.globalAlpha=.16;c.fillStyle='#000';for(let q=y;q<y+h;q+=7)c.fillRect(x,q,w,3);c.globalAlpha=.1;c.fillStyle='#e8fff2';c.fillRect(x,y+((s*.27)%1)*h,w,h*.07);c.restore()}
// ---------- captions ----------
const CH=[];for(const s of SEG){let cur=[];const fl=()=>{if(cur.length)CH.push({w:cur,s:s.id}),cur=[]};for(const w of s.words){cur.push(w);if(/[?,]$/.test(w[1])&&!/A\.M/.test(w[1])||cur.length>=3||cur.map(x=>x[1]).join(' ').length>14)fl()}fl()}
CH.forEach((x,i)=>{x.a=x.w[0][0]-.04;const g=SEG.find(s=>s.id==x.s),n=CH[i+1];x.b=n&&n.s==x.s?n.w[0][0]-.04:g.end+.18});
const HOT=new Set(['four','isnot','gone','else','seven','smiled','hadnt']);
function captions(t,y){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const hot=HOT.has(x.s),L=x.w.map(w=>w[1].toUpperCase());let f=hot?124:104;c.save();c.lineJoin='round';c.font=sans(f);const tot=()=>L.reduce((s,w)=>s+c.measureText(w).width,0)+28*(L.length-1);while(tot()>930)c.font=sans(--f);const p=1+.13*Math.exp(-(t-x.a)*16);c.translate(540+(hot?Math.sin(t*83)*3:0),y);c.scale(p,p);let X=-tot()/2;c.textAlign='left';x.w.forEach((w,i)=>{const n=x.w[i+1]?.[0]??1e9,a=t>=w[0]-.04&&t<n-.04;c.strokeStyle='#040607';c.lineWidth=26;c.strokeText(L[i],X,0);c.fillStyle=hot?(a?'#ff3b36':'#ffd9d4'):a?'#ffe14d':'#fff';c.fillText(L[i],X,0);X+=c.measureText(L[i]).width+28});c.restore()}
let last=-9;
function drawAt(fi){const time=fi/FPS;let s=SHOTS[0];for(const x of SHOTS)if(time>=x.t0-1e-6)s=x;const t=Math.max(0,time-s.t0),seq=fi===last+1&&t>=1/FPS;last=fi;MON=TX.slice();if(time>at('gone').t-3.0)MON[1]=TG;
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.filter='none';c.fillStyle='#070b0d';c.fillRect(0,0,W,H);
  if(s.scr){c.save();c.scale(u,u);SCR[s.scr](t,s,time);c.restore()}
  else{const kn=[...K3,K4].reduce((m,k)=>time>=k?Math.max(m,Math.exp(-(time-k)*13)):m,0)*(s.count?1:0);
   const {off}=draw3(s,t,time,seq);c.save();c.scale(u,u);
   if(s.cctv){const j=Math.sin(t*41)>.96?14:0;c.filter='grayscale(1) contrast(1.3)';c.drawImage(R.domElement,j,0,1080,1920);c.filter='none';c.globalCompositeOperation='multiply';c.fillStyle='#b4ecc8';c.fillRect(0,0,1080,1920);c.globalCompositeOperation='source-over';
     if(s.dark&&t>s.dark[0]&&t<s.dark[1]){c.fillStyle='#010302f5';c.fillRect(0,0,1080,1920)}
     if(s.set=='lobby'){const p=proj([.35,1.2,-3.6]);rad(p[0],p[1],900,'#0000','#000000d0');rad(p[0],p[1],520,'#d8ffe22a','#0000','lighter')}else rad(540,880,1350,'#0000','#000000a8');
     noise(0,0,1080,1920,time,t<.2?.9:.13);c.save();c.shadowColor='#000';c.shadowBlur=10*u;txt('CAM '+s.cctv[0],70,300,mono(58),'#eafff1','left');txt(s.cctv[1],70,358,mono(38),'#eafff1cc','left');txt(s.cctv[2]+Math.floor(t*1.0)%10,1010,300,mono(46),'#eafff1','right');if(t%1<.6){c.fillStyle='#ff3b36';c.beginPath();c.arc(880,344,13,0,7);c.fill()}txt('REC',1010,358,mono(38),'#ff6a64','right');c.restore();c.strokeStyle='#eafff188';c.lineWidth=5;for(const [x,y,a,b] of [[46,226,1,1],[1034,226,-1,1],[46,1660,1,-1],[1034,1660,-1,-1]]){c.beginPath();c.moveTo(x,y+70*b);c.lineTo(x,y);c.lineTo(x+70*a,y);c.stroke()}}
   else{c.drawImage(R.domElement,Math.sin(time*95)*kn*20,Math.cos(time*83)*kn*16,1080,1920);
     if(s.set=='office'&&s.mon&&!off){rad(540,820,1150,'#0000','#020406e6');rad(540,980,900,s.red?'#ff3a2a26':'#6fe0d01e','#0000','lighter');const f=.5+.5*Math.sin(time*37)*Math.sin(time*23);c.fillStyle=`rgba(160,230,225,${.035*f})`;c.fillRect(0,0,1080,1920)}
     else if(off||s.ear){rad(540,820,1000,'#02060a22','#010305fa')}
     else if(s.set=='door'){const p=proj([.45,1.6,-.9]);rad(540,860,1150,'#0000','#020507e8');rad(...p,560,'#8fd0e022','#0000','lighter')}
     else if(s.spot){const p=proj([.35,2.0,-3.6]);rad(...p,1000,'#0000','#010203f5');}
     else rad(540,840,1250,'#0000','#020406dc');
     if(s.ear){const k=ss(1.9,4.3,t);const g=c.createLinearGradient(560,0,820,0);g.addColorStop(0,'#01030500');g.addColorStop(1,`rgba(1,3,5,${lerp(1,.12,k)})`);c.fillStyle=g;c.fillRect(0,0,1080,1920);c.fillStyle='#01030555';c.fillRect(0,0,1080,1920)}
     if(s.flick&&t<.55&&[0,.1,.3,.36].some(x=>t>=x&&t<x+.05)){c.fillStyle='#010305e8';c.fillRect(0,0,1080,1920)}
     if(s.count){const n=[...K3,K4].filter(k=>time>=k).length;if(n){const k=n==4?K4:K3[n-1],p=1+.7*Math.exp(-(time-k)*12);c.save();c.translate(540,390);c.scale(p,p);c.lineJoin='round';c.strokeStyle='#040607';c.lineWidth=30;c.font=sans(n==4?330:260);c.textAlign='center';c.strokeText(n,0,90);txt(String(n),0,90,sans(n==4?330:260),n==4?'#ff3b36':'#fff');c.restore()}}
   }c.restore()}
  c.save();c.scale(u,u);
  const gr=rng(fi*13+1);c.fillStyle='#fff';for(let i=0;i<420;i++){c.globalAlpha=.04+.06*gr();c.fillRect(gr()*1080,gr()*1920,2.6,2.6)}c.globalAlpha=1;
  // progress: which rule we are on
  const cur=['r1','r2','r3','r4','r5'].filter(k=>time>=at(k).t-.12).length;if(cur&&s.name!='loop'&&s.name!='write'){for(let i=0;i<5;i++){c.fillStyle='#040607aa';c.beginPath();c.roundRect(236+i*124,150,112,18,9);c.fill();if(i<cur){c.fillStyle=i==cur-1?'#ff3b36':'#ffffffcc';c.beginPath();c.roundRect(239+i*124,153,106,12,6);c.fill()}}}
  captions(time,s.scr=='grid'?1600:1440);c.restore();
  if((s.glitch&&(t<.25||(t>.5&&t<.68)))||(s.cctv&&t<.1)){for(let i=0;i<12;i++){const y=gr()*H,h=(20+gr()*110)*u;c.drawImage(cv,0,y,W,h,(gr()-.5)*190*u,y,W,h)}}}
window.info={frames:Math.floor(TOTAL*FPS),fps:FPS,seg:SEG,shots:SHOTS.map(s=>({name:s.name,set:s.set||'',scr:s.scr||'',cctv:!!s.cctv,t0:s.t0,d:s.d,sfx:s.sfx||[]}))};
window.frame=(i,q=.93)=>{drawAt(i);return cv.toDataURL('image/jpeg',q)};window.ready=1;
