// THE LAST BUS: renderer. KEK look (cel shading, cream outlines, flat layered sky) for a night-time ghost story.
import {T,V,G,shadowMat,isOutline,rng,lerp,clamp,ss,mesh,sph} from '../engine.js';
import {SETS} from './sets.js';import {CAST,Actor,pack} from './cast.js';import {SHOTS,SEG} from './shots.js';
const q=new URLSearchParams(location.search),W=+(q.get('w')||1080),H=W*16/9,FPS=30;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d',{willReadFrequently:false});
const R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setSize(W,H,false);R.autoClear=false;R.setClearColor(0,0);
G.res.value.set(W,H);G.px.value=3.4;
const cam=new T.PerspectiveCamera(38,W/H,.1,200);const world=new T.Scene(),chars=new T.Scene();
const occ=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshBasicMaterial({colorWrite:false}));occ.position.y=-.006;occ.renderOrder=-5;const occS=new T.Scene();occS.add(occ);const C={};for(const k in CAST){C[k]=new Actor(CAST[k]);chars.add(C[k].g);C[k].g.visible=false}
for(const k in SETS){world.add(SETS[k].g);SETS[k].g.visible=false}
const PROPS={pack:pack(),helmet:new T.Group(),cap:new T.Group()};PROPS.pack.rotation.set(-1.15,.5,.2);
{const h=PROPS.helmet;h.add(mesh(new T.SphereGeometry(.235,26,12,0,6.3,0,1.5),'#ffc62e',{hi:'#ffe278'}));const b=mesh(new T.CylinderGeometry(.27,.27,.02,26),'#ffc62e',{hi:'#ffe278'});b.position.y=.03;h.add(b);const r=mesh(new T.BoxGeometry(.05,.05,.4),'#e0a31c');r.position.y=.225;h.add(r);
 const c=PROPS.cap,k=mesh(new T.CylinderGeometry(.24,.2,.1,24),'#e8eef5',{hi:'#fff'});k.position.y=.08;c.add(k);const d=mesh(new T.CylinderGeometry(.205,.205,.05,24),'#3a62b0');d.position.y=.025;c.add(d)}
for(const k in PROPS){chars.add(PROPS[k]);PROPS[k].visible=false}
const SCENE=new T.Color(),LIT=new T.Color('#ffffff'),DARK=new T.Color('#242c58'),DIM=new T.Color('#7d86c4'),WARM=new T.Color('#fff0cf');
const U=W/1080;const TOTAL=SHOTS.reduce((s,x)=>{x.t0=s;return s+x.d},0);
const proj=(p)=>{const v=(p.isVector3?p.clone():V(...p));const d=v.clone().applyMatrix4(cam.matrixWorldInverse).z;v.project(cam);return{x:(v.x*.5+.5)*W,y:(.5-v.y*.5)*H,d:-d}};
const dirP=(az,el)=>{const ce=Math.cos(el);return proj(cam.position.clone().add(V(Math.sin(az)*ce,Math.sin(el),-Math.cos(az)*ce).multiplyScalar(60)))};
const rad=(r)=>Math.tan(r)*H/2/Math.tan(cam.fov*Math.PI/360);
const noise=(x,s)=>Math.sin(x*7+s)*.5+Math.sin(x*13.7+s*2.3)*.3+Math.sin(x*29+s*4.1)*.12;
const peak=(x,s)=>{const f=x*5+s;const a=1-Math.abs((f%1+1)%1*2-1);const g=x*11+s*3;const b=1-Math.abs((g%1+1)%1*2-1);return a*1.1+b*.5-.6};
function rr(x,y,w,h){c.beginPath();c.roundRect(x,y,w,h,h/2);c.fill()}
function bg(S,t){if(S.inside){c.fillStyle=S.sky[0];c.fillRect(0,0,W,H);return}
  const hz=dirP(0,0).y;const g=c.createLinearGradient(0,hz-H*.85,0,hz);S.sky.forEach((k,i)=>g.addColorStop([0,.42,.86,1][i],k));c.fillStyle=g;c.fillRect(0,0,W,H);
  {const p=dirP(S.moon.az,S.moon.el),r=rad(S.moon.r);const h=c.createRadialGradient(p.x,p.y,r*.8,p.x,p.y,r*2.6);h.addColorStop(0,S.moon.halo+'cc');h.addColorStop(1,S.moon.halo+'00');c.fillStyle=h;c.fillRect(0,0,W,H);c.fillStyle=S.moon.c;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();c.fillStyle=S.moon.k;for(const [x,y,k] of [[-.4,-.3,.17],[.3,-.5,.12],[.45,.1,.2],[-.1,.35,.13],[-.55,.25,.08]]){c.beginPath();c.arc(p.x+x*r,p.y+y*r,k*r,0,7);c.fill()}}
  c.fillStyle=S.clouds;{const r=rng(11);for(let i=0;i<10;i++){const p=dirP((r()-.5)*1.7+t*.008,.2+r()*.6);const w=rad(.16+r()*.14),h=rad(.022);c.globalAlpha=.6;rr(p.x-w,p.y,w*1.5,h);rr(p.x-w*.6,p.y+h*.95,w*1.7,h);if(i%2)rr(p.x-w*.2,p.y-h*.95,w*.9,h)}c.globalAlpha=1}
  // three layers of skyline; far layers move less
  S.city.forEach((col,j)=>{const r=rng(40+j*9),px=cam.position.x*(.004+.007*j);let az=-1-px;while(az<1.1){const w=.045+r()*.075,h=[.2,.13,.075][j]+r()*[.13,.1,.06][j];const A=dirP(az,h),B=dirP(az+w,0);c.fillStyle=col;c.fillRect(A.x,A.y,B.x-A.x+1,hz-A.y+4*U);const k=r();if(k<.3){c.fillRect(A.x+(B.x-A.x)*.45,A.y-rad(.03),4*U,rad(.03))}else if(k<.5){c.beginPath();c.moveTo(A.x,A.y+1);c.lineTo((A.x+B.x)/2,A.y-rad(.02));c.lineTo(B.x,A.y+1);c.fill()}else if(k<.62)c.fillRect(A.x+(B.x-A.x)*.2,A.y-rad(.012),(B.x-A.x)*.35,rad(.013));
      const nx=Math.max(2,Math.round(w/.02)),ny=Math.round(h/.022);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(r()<.2){const cw=(B.x-A.x)/nx;c.globalAlpha=.35+.25*j;c.fillStyle=S.win;c.fillRect(A.x+cw*(x+.28),A.y+rad(.008+y*.022),cw*.44,rad(.011));c.globalAlpha=1}az+=w+(r()<.3?.012:0)}});
  const gg=c.createLinearGradient(0,hz,0,H);S.ground.forEach((k,i)=>gg.addColorStop(i/2,k));c.fillStyle=gg;c.fillRect(0,hz,W,H-hz)}
function rain(S,t){c.lineCap='round';if(S.glass){const r=rng(5);for(let i=0;i<70;i++){const x=r()*W,sp=.02+r()*.09,y=((r()+t*sp)%1.1-.05)*H,s=(3+r()*6)*U;c.fillStyle='#cfe4ff';c.globalAlpha=.4;c.beginPath();c.ellipse(x+Math.sin(y*.02+i)*5*U,y,s*.7,s,0,0,7);c.fill();c.globalAlpha=.13;c.fillRect(x-s*.3,y-60*U*r(),s*.6,60*U)}c.globalAlpha=1;return}
  if(S.inside)return;const r=rng(21);c.strokeStyle='#d5e0ff';for(let i=0;i<170;i++){const z=.4+r()*.9;const x=(r()*1.3-.1)*W,y=((r()+t*(1.7+z))%1.1-.05)*H,l=62*z*U;c.globalAlpha=.16+.28*r();c.lineWidth=(1+1.5*z)*U;c.beginPath();c.moveTo(x,y);c.lineTo(x-l*.16,y+l);c.stroke()}
  for(let i=0;i<60;i++){const ph=r()*3;const s=Math.floor(t*1.8+ph),u=(t*1.8+ph)%1;const q=rng(i*97+s*31);const p=proj([cam.position.x+(q()-.5)*9,.01,3.4-q()*9]);if(p.d<.5)continue;const w=150/p.d*u*U;c.globalAlpha=.5*(1-u);c.lineWidth=2*U;c.beginPath();c.ellipse(p.x,p.y,w,w*.28,0,0,7);c.stroke()}c.globalAlpha=1}
function fx2(s,t){for(const f of s.fx||[]){const u=t-f.t;if(f.k!='lines'||u<0||u>f.d)continue;const r=rng(Math.floor(u*14)+3);c.fillStyle='#fff';for(let i=0;i<44;i++){const a=r()*6.283,R=W*(.6+.3*r()),w=.004+r()*.012;c.globalAlpha=.6;c.beginPath();c.moveTo(W/2+Math.cos(a)*R,H*.46+Math.sin(a)*R*1.4);c.lineTo(W/2+Math.cos(a-w)*H*1.3,H*.46+Math.sin(a-w)*H*1.3);c.lineTo(W/2+Math.cos(a+w)*H*1.3,H*.46+Math.sin(a+w)*H*1.3);c.fill()}c.globalAlpha=1}}
// ---- the driver in the rear-view mirror ----
function mirror(t){c.fillStyle='#070a20aa';c.fillRect(0,0,W,H);c.save();c.scale(U,U);const k=1+.05*t;c.translate(540,850+4*Math.sin(t*21));c.scale(k,k);c.rotate(-.04);
  c.strokeStyle='#15122a';c.lineWidth=34;c.beginPath();c.moveTo(0,-180);c.lineTo(40,-900);c.stroke();const P=(m)=>{c.beginPath();c.roundRect(-450-m,-185-m,900+2*m,370+2*m,120+m)};c.save();c.shadowColor='#000a';c.shadowBlur=60;c.shadowOffsetY=30;c.fillStyle='#15122a';P(30);c.fill();c.restore();c.strokeStyle='#f3e2c4';c.lineWidth=6;P(30);c.stroke();
  P(0);c.save();c.clip();c.fillStyle='#8a7550';c.fillRect(-500,-300,1000,600);c.fillStyle='#fff0bd';for(let i=0;i<3;i++)c.fillRect(-60-i*16,-185+i*0,120+i*32,14);c.fillStyle='#5f2234';c.fillRect(-500,40,1000,200);for(const s of[-1,1]){c.fillStyle='#24606a';for(let i=0;i<3;i++){c.beginPath();c.roundRect(s*(330-i*70)-70+i*14,40-i*18,140-i*28,240,24);c.fill()}}
  // no passenger, only the back row; then the face
  c.fillStyle='#232a52';c.beginPath();c.moveTo(-330,260);c.quadraticCurveTo(-260,120,0,110);c.quadraticCurveTo(260,120,330,260);c.fill();c.fillStyle='#0b0910';c.beginPath();c.ellipse(0,40,190,196,0,0,7);c.fill();c.fillStyle='#232a52';c.beginPath();c.moveTo(-235,-90);c.quadraticCurveTo(0,-300,235,-90);c.lineTo(196,-30);c.lineTo(-196,-30);c.fill();c.fillStyle='#11152e';c.fillRect(-198,-68,396,46);c.beginPath();c.ellipse(0,-22,212,30,0,0,7);c.fill();c.fillStyle='#ffd25e';c.beginPath();c.arc(0,-104,24,0,7);c.fill();
  const o=ss(.12,.35,t);for(const s of[-1,1]){c.shadowColor='#fff3b0';c.shadowBlur=30;c.fillStyle='#fff7d0';c.beginPath();c.ellipse(s*78,56,40,40*o,0,0,7);c.fill();c.shadowBlur=0;c.fillStyle='#0b0910';c.beginPath();c.arc(s*78,56,9*o,0,7);c.fill()}
  c.fillStyle='#ffffff22';c.beginPath();c.moveTo(-380,-200);c.lineTo(-250,-200);c.lineTo(-420,200);c.lineTo(-550,200);c.fill();c.beginPath();c.moveTo(-210,-200);c.lineTo(-180,-200);c.lineTo(-350,200);c.lineTo(-380,200);c.fill();c.restore();c.restore()}

let last=-9;
function drawAt(fi){const time=fi/FPS;let s=SHOTS[SHOTS.length-1];for(const x of SHOTS)if(time>=x.t0-1e-6&&time<x.t0+x.d-1e-6){s=x;break}
  const t=time-s.t0,S=SETS[s.set],u=S.u;const seq=fi===last+1&&t>=1/FPS;last=fi;const cast=s.castAt?s.castAt(t):s.cast;
  for(const k in SETS)SETS[k].g.visible=k==s.set;for(const k in C)C[k].g.visible=k in cast;
  G.light.value.set(...S.light).normalize();G.shade.value.set(S.shade);G.shadow.value.set(S.shadow);
  const k=s.cam(t);let sh=0,imp=null;for(const f of s.fx||[]){const q=t-f.t;if(f.k=='shake'&&q>=0&&q<f.d)sh=Math.max(sh,f.a*(1-q/f.d));if(f.k=='impact'&&q>=0&&q<f.d)imp=q/f.d}
  const v=s.v??1,ride=S.inside&&!S.glass?v:0;
  cam.fov=k.fov;const o=V(Math.sin(time*77)*sh,Math.cos(time*91)*sh+ride*.007*(Math.sin(time*23)+.7*Math.sin(time*37)),0);const dr=V(Math.sin(time*.9)*.012,Math.sin(time*1.3)*.012,0);cam.position.set(...k.p).add(o).add(dr);cam.lookAt(V(...k.l).add(o.multiplyScalar(.4)));cam.updateProjectionMatrix();cam.updateMatrixWorld();
  for(const n in cast){const st=cast[n](t);if(s.wave&&n=='driver'&&t>s.wave)st.p.hr=[.33+.07*Math.sin((t-s.wave)*9),.3,.2];C[n].wind=[1,0];C[n].update(st,s.t0+t,1/FPS,!seq);
    const bl=(n=='boy'||n=='medic')&&t>1.62&&t<1.74?1:0;C[n].face({blink:bl,...(s.face&&s.face[n]?s.face[n](t):{})})}
  if(cast.boy){C.boy.pack.visible=!!s.pack;C.boy.straps.forEach(q=>q.visible=!!s.pack)}if(cast.driver)C.driver.grin.visible=!!s.grin&&t>s.grin,C.driver.mouth.visible=false;
  const pr=s.prop?s.prop(t):null;for(const n in PROPS)PROPS[n].visible=!!pr&&pr[0]==n;if(pr)PROPS[pr[0]].position.set(pr[1],pr[2],pr[3]);
  // light in the scene
  const dk=s.dark?s.dark(t):0,sir=s.siren?(s.siren===true||s.siren===1?1:s.siren):0,ph=Math.sin(time*11);SCENE.copy(s.warm?WARM:s.dim?DIM:LIT).lerp(DARK,dk*.9);G.key.value.copy(SCENE);
  G.rimW.value=sir?.17*sir+.06:0;G.rim.value.set(ph>0?'#ff4a56':'#4a8cff');G.rimD.value.set(ph>0?-.75:.75,.25,S.inside?-.5:.35).normalize();
  if(u.bus){const b=s.bus?s.bus(t):null;u.bus.g.visible=!!b;u.amb.g.visible=!!s.amb;u.sign.visible=!s.noSign;u.bench.visible=!s.noSign;if(b){u.bus.g.position.set(b.x,.012*Math.sin(time*19),b.z);u.bus.g.rotation.y=b.ry*Math.PI/180;u.bus.wheels.forEach(w=>w.rotation.z=-(b.ry?b.z:b.x)/.47);u.bus.leaf.forEach(l=>{l.position.x=l.userData.x+l.userData.s*.43*b.door;l.scale.x=1-.72*b.door});u.bus.beam.visible=b.door>.1;u.bus.cone.forEach(q=>q.visible=!b.ry);
      u.bus.pax.forEach((p,i)=>p.visible=s.pax==null?true:s.pax==-1?i==2||i==1:i<4)}
    if(s.amb){u.amb.g.position.set(s.amb[0],0,s.amb[1]);u.amb.g.rotation.y=s.amb[2]*Math.PI/180}}
  if(u.streak){const dist=s.t0*7+t*v*8.5;for(const q of u.streak)q.m.position.z=((q.z+dist*q.v)%q.L+q.L)%q.L-13.5;u.dash.forEach((d,i)=>d.position.z=-5.6-((i*1.3-dist)%7.8+7.8)%7.8);
    u.straps.forEach((h,i)=>h.rotation.x=.12*v*Math.sin(time*3.1+i));u.lamps.forEach(l=>l.material=l.userData[dk?'d':'l']);const on=s.stop&&s.stop(t);u.stop.visible=false;u.stop2.visible=!!on;const e=s.exit?s.exit(t):0;u.door.visible=u.doorG.visible=e<.05;u.light.visible=e>0;u.wheel.rotation.z=.12*Math.sin(time*1.1)*v}
  const flat=imp!==null;G.flat.value=flat?1:0;G.flatCol.value.set(imp>.5?'#fff3c8':'#0a0508');G.outline.value.set(flat?(imp>.5?'#b3121f':'#fff'):'#f3e2c4');
  if(flat){c.fillStyle=imp>.5?'#120508':'#e8b13a';c.fillRect(0,0,W,H)}else bg(S,time);
  R.clear();R.render(occS,cam);if(!flat||s.bus)R.render(world,cam);isOutline.forEach(m=>m.userData.v=m.visible);
  if(!flat){isOutline.forEach(m=>m.visible=false);chars.overrideMaterial=shadowMat;R.render(chars,cam);chars.overrideMaterial=null;isOutline.forEach(m=>m.visible=m.userData.v)}
  R.render(chars,cam);c.drawImage(R.domElement,0,0,W,H);
  if(s.glare&&!flat){const g=s.glare(t),b=u.bus.g.position;c.save();c.globalCompositeOperation='lighter';for(const x of[-.78,.78]){const p=proj([x,.97,b.z+3.9]),r=(160+900*g/Math.max(1,p.d)*2.2)*U*g;const q=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r+1);q.addColorStop(0,'rgba(255,244,200,.95)');q.addColorStop(.25,'rgba(255,220,140,.5)');q.addColorStop(1,'rgba(255,190,90,0)');c.fillStyle=q;c.fillRect(p.x-r,p.y-r,2*r,2*r)}c.restore()}
  if(e2(s,t)){const p=proj([1.45,1.2,-3.75]),r=W*(.3+1.1*e2(s,t));c.save();c.globalCompositeOperation='lighter';const q=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);q.addColorStop(0,'rgba(255,246,215,.8)');q.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=q;c.fillRect(0,0,W,H);c.restore()}
  if(sir&&!flat){c.save();c.globalCompositeOperation='lighter';const f=Math.abs(ph)*.42*sir;const x=ph>0?-.05*W:1.05*W;const q=c.createRadialGradient(x,H*.45,0,x,H*.45,W*1.15);const col=ph>0?'255,40,60':'50,110,255';q.addColorStop(0,`rgba(${col},${f})`);q.addColorStop(1,`rgba(${col},0)`);c.fillStyle=q;c.fillRect(0,0,W,H);c.restore()}
  if(!flat)rain(S,time);fx2(s,t);if(s.mirror)mirror(t);
  if(dk){c.fillStyle='rgba(8,10,34,.45)';c.fillRect(0,0,W,H)}
  const vg=c.createRadialGradient(W/2,H*.48,W*.55,W/2,H*.5,H*.66);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#060416b8');c.fillStyle=vg;c.fillRect(0,0,W,H);
  // white: [start, length, mode] mode 0 fades out, 1 fades in fast and holds, 2 builds up until start
  for(const [a,d,m] of s.white||[]){let q=0;if(!m&&t>=a)q=(1-clamp((t-a)/d))**1.5;if(m==1&&t>=a)q=clamp((t-a)/.12);if(m==2)q=ss(a-d,a,t);if(q>0){c.fillStyle='#fffaf0';c.globalAlpha=q;c.fillRect(0,0,W,H);c.globalAlpha=1}}
  if(s.cut&&t>=s.cut){c.fillStyle='#04030a';c.fillRect(0,0,W,H)}
  captions(time)}
const e2=(s,t)=>s.exit?s.exit(t):0;
{const L=SETS.bus.u.lamps,off=mesh(new T.BoxGeometry(.1,.1,.1),'#3a3f6a',{noOutline:1,unlit:1}).material;for(const l of L){l.userData.l=l.material;l.userData.d=off}}
const CH=[];for(const s of SEG){let cur=[];const fl=()=>{if(cur.length)CH.push({w:cur,s}),cur=[]};for(const w of s.words){cur.push(w);if(cur.length>=3||cur.map(x=>x[1]).join(' ').length>13)fl()}fl()}
CH.forEach((x,i)=>{x.a=x.w[0][0]-.04;const n=CH[i+1];x.b=n&&n.s==x.s?n.w[0][0]-.04:Math.min(x.s.end+.22,n?n.w[0][0]-.04:1e9)});
const HOT=new Set(['never','dont','his','stopbus','isnt','hispack','him','alive','waved']);
function captions(t){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const hot=HOT.has(x.s.id),L=x.w.map(w=>w[1].toUpperCase());let f=hot?116:98;c.save();c.scale(U,U);c.lineJoin='round';const F=()=>c.font=`900 ${f}px Inter Display, Inter, DejaVu Sans`;F();const tot=()=>L.reduce((s,w)=>s+c.measureText(w).width,0)+27*(L.length-1);while(tot()>920){f--;F()}
  const p=1+.13*Math.exp(-(t-x.a)*16);c.translate(540,1545);c.scale(p,p);let X=-tot()/2;c.textAlign='left';x.w.forEach((w,i)=>{const n=x.w[i+1]?.[0]??1e9,a=t>=w[0]-.04&&t<n-.04;c.strokeStyle='#0a0412';c.lineWidth=25;c.strokeText(L[i],X,0);c.fillStyle=a?(hot?'#ff5a48':'#8feaff'):'#fff6e6';c.fillText(L[i],X,0);X+=c.measureText(L[i]).width+27});c.restore()}
window.info={frames:Math.round(TOTAL*FPS),fps:FPS,seg:SEG,shots:SHOTS.map(s=>({name:s.name,t0:s.t0,d:s.d,sfx:s.sfx||[]}))};
window.frame=(i,q=.93)=>{drawAt(i);return cv.toDataURL('image/jpeg',q)};window.ready=1;
