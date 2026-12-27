import {T,mesh,rng,sph} from '/engine.js';
const N={noOutline:1},U={noOutline:1,unlit:1};
const B=(g,w,h,d,c,x,y,z,o=N)=>{const m=mesh(new T.BoxGeometry(w,h,d),c,o);m.position.set(x,y,z);g.add(m);return m};
const C=(g,r0,r1,h,c,x,y,z,o=N,s=18)=>{const m=mesh(new T.CylinderGeometry(r0,r1,h,s),c,o);m.position.set(x,y,z);g.add(m);return m};
const tex=(w,h,f)=>{const k=document.createElement('canvas');k.width=w;k.height=h;f(k.getContext('2d'));return new T.CanvasTexture(k)};
const pic=(g,w,h,x,y,z,t,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,...o}));m.position.set(x,y,z);g.add(m);return m};
const S={};const set=(k,o,f)=>{const g=new T.Group(),u={};f(g,u);S[k]={...o,g,u}};
// Guard room: guard sits at the origin facing +z, monitor wall in front of him, door and cabinets behind.
set('office',{bg:'#0a0f14',light:[-.25,.55,.8]},(g,u)=>{
  B(g,7,.02,7,'#2a332f',0,-.01,0);for(let i=-6;i<7;i++){B(g,.02,.003,7,'#1c2422',i*.55,.003,0,U);B(g,7,.003,.02,'#1c2422',0,.003,i*.55,U)}
  B(g,7,3.2,.12,'#4e5f57',0,1.6,-2.5);B(g,7,.9,.14,'#34423d',0,.45,-2.48);B(g,7,.05,.16,'#222d2a',0,.92,-2.47);
  for(const s of[-1,1]){B(g,.12,3.2,7,'#465650',s*2.6,1.6,0);B(g,.14,.9,7,'#2f3b37',s*2.59,.45,0)}
  B(g,7,.12,7,'#2b3431',0,3.2,0);
  // back wall: door, light switch, cabinet, lost-guard poster, clock
  B(g,1.0,2.2,.1,'#2e3b46',-1.35,1.1,-2.42,{});B(g,1.14,.08,.14,'#1b232a',-1.35,2.24,-2.4);for(const s of[-1,1])B(g,.07,2.24,.14,'#1b232a',-1.35+s*.54,1.12,-2.4);B(g,.4,.5,.03,'#0b1014',-1.35,1.65,-2.36,U);C(g,.03,.03,.1,'#b9bcc4',-.98,1.05,-2.34).rotation.x=1.57;
  B(g,.1,.16,.03,'#d9d4c4',-.55,1.3,-2.41);B(g,.03,.06,.04,'#8b8678',-.55,1.31,-2.39);
  B(g,.62,1.5,.5,'#5d6b70',1.6,.75,-2.15,{});for(let i=0;i<4;i++){B(g,.54,.31,.02,'#6d7c82',1.6,.2+i*.36,-1.89);B(g,.16,.03,.03,'#2a3236',1.6,.24+i*.36,-1.87)}
  pic(g,.46,.62,.55,1.72,-2.42,tex(230,310,c=>{c.fillStyle='#d8cfb8';c.fillRect(0,0,230,310);c.fillStyle='#9c1c1c';c.font='900 42px Inter, DejaVu Sans';c.textAlign='center';c.fillText('MISSING',115,48);c.fillStyle='#51606b';c.fillRect(45,66,140,160);c.fillStyle='#b99a84';c.beginPath();c.ellipse(115,150,36,46,0,0,7);c.fill();c.fillStyle='#1c2436';c.fillRect(72,92,86,30);c.fillRect(64,118,102,10);c.fillRect(70,198,90,28);c.fillStyle='#111';c.fillRect(98,144,9,9);c.fillRect(124,144,9,9);c.fillStyle='#3a342a';c.font='700 20px DejaVu Sans';c.fillText('NIGHT GUARD',115,258);c.fillRect(40,274,150,6);c.fillRect(56,288,118,6)}));
  C(g,.17,.17,.04,'#e4dfd0',.55,2.35,-2.42).rotation.x=1.57;u.clk=[B(g,.016,.09,.01,'#111',.55,2.39,-2.38,U),B(g,.012,.13,.01,'#111',.6,2.35,-2.38,U)];u.clk[1].rotation.z=1.57;
  // desk
  B(g,2.9,.07,.85,'#6b4c36',0,.76,.95,{});B(g,2.8,.7,.05,'#4c3527',0,.38,1.3);for(const s of[-1,1])B(g,.06,.74,.8,'#4c3527',s*1.38,.37,.95);
  u.paper=B(g,.26,.006,.34,'#e6dcc0',-.38,.8,.78,U);u.paper.rotation.y=.2;C(g,.045,.04,.11,'#b3432e',.62,.85,.8,{});
  C(g,.1,.12,.03,'#1c2226',1.05,.81,.95);const arm=C(g,.014,.014,.5,'#1c2226',1.05,1.04,.95);const ls=C(g,.05,.13,.15,'#2f6b4c',.95,1.32,.93,{});ls.rotation.z=-.5;
  // monitor wall: six screens, plus the hidden seventh
  u.scr=[];const wl=u.wall=new T.Group();g.add(wl);B(wl,2.75,1.35,.1,'#1b2226',0,1.72,1.85);for(let i=0;i<6;i++){const x=.86-(i%3)*.86,y=2.02-Math.floor(i/3)*.62;B(wl,.82,.58,.16,'#2c353a',x,y,1.76,{});const p=new T.Mesh(new T.PlaneGeometry(.74,.5).rotateY(Math.PI),new T.MeshBasicMaterial({color:'#fff'}));p.position.set(x,y,1.675);wl.add(p);u.scr.push(p)}
  // chair (turns with whoever sits in it)
  const ch=u.chair=new T.Group();g.add(ch);B(ch,.5,.08,.48,'#1d2126',0,.44,0,{});B(ch,.46,.5,.07,'#1d2126',0,.8,-.27,{});C(ch,.03,.03,.36,'#6d7479',0,.24,0);for(let i=0;i<5;i++){const l=B(ch,.05,.04,.3,'#33393e',Math.sin(i*1.257)*.14,.06,Math.cos(i*1.257)*.14);l.rotation.y=i*1.257}
});
// Lobby seen by camera 2
set('lobby',{bg:'#070a0c',light:[.2,.85,.4]},(g,u)=>{
  const c=['#7e8a84','#4a5551'];for(let i=0;i<8;i++)for(let j=0;j<13;j++)B(g,.8,.01,.8,c[(i+j)%2],-2.8+i*.8,-.005,2-j*.8,U);
  B(g,6.6,4,.1,'#5c6b64',0,2,-8);for(const s of[-1,1]){B(g,.1,4,11,'#55635d',s*3.2,2,-3);B(g,.14,.9,11,'#33403b',s*3.18,.45,-3);for(const z of[-1.6,-5])B(g,.4,4,.4,'#6f7e77',s*2.9,2,z)}
  B(g,6.6,.1,11,'#2c3532',0,3.7,-3);
  B(g,2.2,2.7,.1,'#1b2428',0,1.35,-7.93);for(const s of[-1,1]){B(g,.95,2.4,.04,'#7ea0ab',s*.52,1.25,-7.86,U);B(g,.04,.6,.06,'#d9dde0',s*.12,1.2,-7.8,U)}B(g,1.5,.34,.06,'#1d5a3c',0,3.0,-7.9,U);pic(g,1.3,.28,0,3.0,-7.85,tex(300,64,q=>{q.fillStyle='#d6ffe6';q.font='900 54px Inter, DejaVu Sans';q.textAlign='center';q.fillText('EXIT',150,52)}));
  B(g,1.0,1.1,2.4,'#6b4c36',-2.5,.55,-3.6,{});B(g,1.15,.08,2.55,'#8a6548',-2.5,1.13,-3.6,{});
  B(g,.9,.42,2,'#3f4d5e',2.5,.25,-3.7,{});B(g,.25,.9,2,'#3f4d5e',2.95,.5,-3.7,{});
  C(g,.2,.15,.45,'#7a5440',-2.6,.22,-7.2);const r=rng(4);for(let i=0;i<9;i++){const l=mesh(sph(1,10,6).scale(.06,.45,.13),'#2f5a41',N);l.position.set(-2.6+(r()-.5)*.4,.85,-7.2+(r()-.5)*.4);l.rotation.set((r()-.5)*1.2,r()*3,(r()-.5)*1.2);g.add(l)}
  C(g,.62,.66,.09,'#9aa39d',.35,.045,-3.6,{},30);u.spot=C(g,.03,.03,.6,'#20282a',.35,3.4,-3.6);C(g,.1,.24,.18,'#20282a',.35,3.05,-3.6);
});
// Front door from inside: frosted glass takes a cast shadow
set('door',{bg:'#0a0f12',light:[-.4,.6,.7]},(g,u)=>{
  B(g,7,.02,5,'#38423e',0,-.01,0);B(g,7,4,.1,'#4e5f57',0,2,-1.1);B(g,7,.9,.12,'#34423d',0,.45,-1.08);
  B(g,1.9,2.75,.16,'#1c2428',0,1.37,-1.02);B(g,.82,2.5,.08,'#2f3d44',-.45,1.28,-.95,{});B(g,.82,2.5,.08,'#2f3d44',.45,1.28,-.95,{});
  const gl=k=>tex(400,300,c=>{const q=c.createLinearGradient(0,0,0,300);q.addColorStop(0,'#5d7f8c');q.addColorStop(1,'#34505c');c.fillStyle=q;c.fillRect(0,0,400,300)});
  for(const s of[-1,1])pic(g,.62,1.75,s*.45,1.5,-.905,gl());
  const sil=tex(420,1000,c=>{c.filter='blur(9px)';c.fillStyle='#050a0d';c.beginPath();c.ellipse(210,150,62,98,0,0,7);c.fill();c.fillRect(182,220,56,80);c.beginPath();c.moveTo(60,1000);c.lineTo(78,390);c.quadraticCurveTo(90,290,210,280);c.quadraticCurveTo(330,290,342,390);c.lineTo(360,1000);c.fill()});
  u.sil=pic(g,.735,1.75,.45,1.5,-.9,sil);u.sil.scale.x=.84;
  u.hand=pic(g,.3,.375,.29,1.5,-.89,tex(240,300,c=>{c.filter='blur(2px)';c.strokeStyle=c.fillStyle='#04080a';c.lineCap='round';c.beginPath();c.ellipse(120,205,42,48,0,0,7);c.fill();for(const [a,l] of [[-1.05,95],[-.42,150],[-.1,168],[.2,158],[.52,128]]){c.lineWidth=19;c.beginPath();c.moveTo(120+Math.sin(a)*34,200-Math.cos(a)*34);c.lineTo(120+Math.sin(a)*l,205-Math.cos(a)*l);c.stroke()}}));
  for(const s of[-1,1]){for(const y of[.62,2.38])B(g,.66,.05,.06,'#1c2428',s*.45,y,-.89);for(const x of[-.32,.32])B(g,.05,1.8,.06,'#1c2428',s*.45+x,1.5,-.89)}
  u.lever=[-1,1].map(s=>{const p=new T.Group();p.position.set(s*.08,1.08,-.85);B(p,.07,.2,.03,'#b9bcc4',0,0,0,{});B(p,.2,.035,.04,'#d9dde0',s*.09,0,.05,{});g.add(p);return p});
  u.bolt=B(g,.34,.06,.06,'#d6b04a',.0,1.36,-.84,{});B(g,.1,.12,.05,'#8f959c',-.17,1.36,-.86);B(g,.1,.12,.05,'#8f959c',.17,1.36,-.86);
  B(g,1.0,.26,.06,'#1d5a3c',0,2.98,-1.0,U);pic(g,.86,.2,0,2.98,-.95,tex(300,64,q=>{q.fillStyle='#d6ffe6';q.font='900 54px Inter, DejaVu Sans';q.textAlign='center';q.fillText('EXIT',150,52)}));
});
export const SETS=S;
