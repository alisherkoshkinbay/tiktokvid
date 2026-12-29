// THE FROST KING: renderer (KEK look) with narration captions, the crown, the living mountain and an aurora.
import {T,V,G,solve,shadowMat,isOutline,rng,lerp,clamp,ss,mesh} from '../engine.js';
import {SETS} from './sets.js';import {CAST,Actor,crown} from './cast.js';import {SHOTS,SEG} from './shots.js';
const q=new URLSearchParams(location.search),W=+(q.get('w')||1080),H=W*16/9,FPS=30;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d',{willReadFrequently:false});
const R=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setSize(W,H,false);R.autoClear=false;R.setClearColor(0,0);
G.res.value.set(W,H);G.px.value=3.4;
const cam=new T.PerspectiveCamera(38,W/H,.1,200);const world=new T.Scene(),chars=new T.Scene();
const occ=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshBasicMaterial({colorWrite:false}));occ.position.y=-.006;occ.renderOrder=-5;const occS=new T.Scene();occS.add(occ);const C={};for(const k in CAST){C[k]=new Actor(CAST[k]);chars.add(C[k].g);C[k].g.visible=false}
for(const k in SETS){world.add(SETS[k].g);SETS[k].g.visible=false}
const loose=new T.Group();loose.add(crown(1.2));chars.add(loose);loose.visible=false;const worn=crown(1.06);C.hera.head.add(worn);
const U=W/1080;const TOTAL=SHOTS.reduce((s,x)=>{x.t0=s;return s+x.d},0);
const proj=(p)=>{const v=(p.isVector3?p.clone():V(...p));const d=v.clone().applyMatrix4(cam.matrixWorldInverse).z;v.project(cam);return{x:(v.x*.5+.5)*W,y:(.5-v.y*.5)*H,d:-d}};
const dirP=(az,el)=>{const ce=Math.cos(el);return proj(cam.position.clone().add(V(Math.sin(az)*ce,Math.sin(el),-Math.cos(az)*ce).multiplyScalar(60)))};
const rad=(r)=>Math.tan(r)*H/2/Math.tan(cam.fov*Math.PI/360);
const noise=(x,s)=>Math.sin(x*7+s)*.5+Math.sin(x*13.7+s*2.3)*.3+Math.sin(x*29+s*4.1)*.12;
const peak=(x,s)=>{const f=x*5+s;const a=1-Math.abs((f%1+1)%1*2-1);const g=x*11+s*3;const b=1-Math.abs((g%1+1)%1*2-1);return a*1.1+b*.5-.6};
function rr(x,y,w,h){c.beginPath();c.roundRect(x,y,w,h,h/2);c.fill()}
// the mountain is alive: ridge, snow cap and (when woken) two eyes
function mountain(M,open,t){const q=dirP(0,0),pt=(x,y)=>{const p=dirP(x*M.w,y*M.h);return[p.x,p.y]};const L=[[-1,0],[-.8,.2],[-.68,.2],[-.5,.46],[-.42,.44],[-.27,.72],[-.2,.7],[-.07,.97],[0,1],[.06,.93],[.16,.76],[.24,.77],[.4,.5],[.5,.5],[.7,.24],[.8,.25],[1,0]];const poly=(P,col)=>{c.fillStyle=col;c.beginPath();P.forEach((p,i)=>i?c.lineTo(...pt(...p)):c.moveTo(...pt(...p)));c.closePath();c.fill()};
  poly([...L,[1,-.2],[-1,-.2]],M.c);poly([[0,1],[.06,.93],[.16,.76],[.24,.77],[.4,.5],[.5,.5],[.7,.24],[.8,.25],[1,0],[1,-.2],[.12,-.2],[.2,.2],[.05,.45],[.1,.7]],M.shade);
  poly([[-.27,.72],[-.2,.7],[-.07,.97],[0,1],[.06,.93],[.16,.76],[.24,.77],[.17,.63],[.1,.72],[.03,.58],[-.04,.7],[-.12,.56],[-.19,.65]],M.snow);
  for(const s of[-1,1]){const p=pt(s*.215,.43),w=rad(M.w*.17),o=clamp(open);c.save();c.translate(...p);c.scale(s,1);c.rotate(-.3);const up=w*(.05+.5*o),dn=w*(.09+.36*o);
    if(o>.02){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,0,w*.2,0,0,w*3);g.addColorStop(0,`rgba(255,70,30,${.75*o})`);g.addColorStop(1,'rgba(255,40,20,0)');c.fillStyle=g;c.fillRect(-w*3,-w*3,w*6,w*6);c.restore()}
    const eye=()=>{c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,-up*2,w,-w*.1);c.quadraticCurveTo(0,dn*2,-w,0)};eye();c.fillStyle=o>.02?'#ffb02e':M.shade;c.fill();
    if(o>.02){c.save();eye();c.clip();const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,'#fff0a0');g.addColorStop(.45,'#ff9a20');g.addColorStop(1,'#c21f14');c.fillStyle=g;c.fillRect(-w,-w,2*w,2*w);c.fillStyle='#120408';c.beginPath();const lk=Math.sin(t*1.3)*w*.1*s;c.ellipse(lk,0,w*.1,w*.6*o,0,0,7);c.fill();c.restore();eye();c.strokeStyle='#080614';c.lineWidth=9*U;c.stroke()}
    c.restore()}
  if(open>.05){c.strokeStyle='#ff5a2a';c.lineWidth=6*U;c.globalAlpha=clamp(open);for(const l of[[[-.1,.2],[-.04,.14],[0,.17],[.05,.12],[.11,.19]],[[-.45,.3],[-.4,.2],[-.44,.1],[-.38,0]],[[.47,.32],[.42,.2],[.47,.12],[.42,0]],[[0,.62],[.03,.52],[-.02,.44]]]){c.beginPath();l.forEach((p,i)=>i?c.lineTo(...pt(...p)):c.moveTo(...pt(...p)));c.stroke()}c.globalAlpha=1}}
function bg(S,t,shot,t0){
  const hz=dirP(0,0).y;const g=c.createLinearGradient(0,hz-H*.85,0,hz);S.sky.forEach((k,i)=>g.addColorStop([0,.42,.86,1][i],k));c.fillStyle=g;c.fillRect(0,0,W,H);
  if(S.stars){const r=rng(3);for(let i=0;i<150;i++){const p=dirP((r()-.5)*2,r()*1.0);c.globalAlpha=.35+.5*Math.abs(Math.sin(t*1.5+i));c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,(1+r()*2)*U,0,7);c.fill()}c.globalAlpha=1}
  if(S.sun){const p=dirP(S.sun.az,S.sun.el),r=rad(S.sun.r);const h=c.createRadialGradient(p.x,p.y,r*.8,p.x,p.y,r*2.6);h.addColorStop(0,S.sun.halo+'cc');h.addColorStop(1,S.sun.halo+'00');c.fillStyle=h;c.fillRect(0,0,W,H);c.fillStyle=S.sun.c;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill();
    if(S.sun.moon){c.fillStyle='#d3e4f7';for(const [x,y,k] of [[-.4,-.3,.17],[.3,-.5,.12],[.45,.1,.2],[-.1,.35,.13],[-.55,.25,.08]]){c.beginPath();c.arc(p.x+x*r,p.y+y*r,k*r,0,7);c.fill()}}}
  if(S.aurora){c.save();c.globalCompositeOperation='lighter';for(let k=0;k<3;k++){for(let i=0;i<150;i++){const u=(i/150-.5)*.66,el=.33+.1*k+.05*Math.sin(u*6+t*.5+k*2)+.03*Math.sin(u*15-t*.8+k);const p=dirP(u,el),h=rad(.2+.07*Math.sin(u*9+t+k));const g=c.createLinearGradient(0,p.y-h,0,p.y);g.addColorStop(0,'#5fffc400');g.addColorStop(.8,['#4dffb8','#5fe0ff','#a98bff'][k]+'55');g.addColorStop(1,'#5fffc400');c.fillStyle=g;c.globalAlpha=.5+.4*Math.sin(u*17+t*1.3+k*3)*Math.sin(u*41-t*.7);c.fillRect(p.x-W*.006,p.y-h,W*.0125,h)}}c.restore()}
  const M=S.mount||(shot.beast&&{c:'#101a3c',snow:'#33508f',shade:'#0b1230',h:.6,w:.5});if(M)mountain(M,shot.beast?shot.beast(t0):0,t);
  c.fillStyle=S.clouds;const r=rng(11);for(let i=0;i<(shot.beast?0:9);i++){const p=dirP((r()-.5)*1.7+t*.006,.16+r()*.6);const w=rad(.16+r()*.14),h=rad(.022);c.globalAlpha=.55;rr(p.x-w,p.y,w*1.5,h);rr(p.x-w*.6,p.y+h*.95,w*1.7,h);if(i%2)rr(p.x-w*.2,p.y-h*.95,w*.9,h)}c.globalAlpha=1;
  S.hills.slice(shot.beast?1:0).forEach(([col,base,amp,s,pk],j)=>{c.fillStyle=col;c.beginPath();c.moveTo(-10,H);for(let i=0;i<=120;i++){const az=(i/120-.5)*1.5;const a=az+Math.atan2(cam.position.x*-0+0,1);const p=dirP(a,Math.max(.004,base+amp*(pk?peak(a,s):noise(a,s))));c.lineTo(p.x,p.y)}c.lineTo(W+10,H);c.fill()});
  const gg=c.createLinearGradient(0,hz,0,H);S.ground.forEach((k,i)=>gg.addColorStop(i/2,k));c.fillStyle=gg;c.fillRect(0,hz,W,H-hz)}

function particles(S,t){const r=rng(21);const k=S.part;
  if(k=='rain'){c.strokeStyle='#cfeee0';c.lineCap='round';for(let i=0;i<150;i++){const z=.4+r()*.9;const x=(r()*1.3-.1)*W,y=((r()+t*(1.7+z))%1.1-.05)*H,l=60*z*U;c.globalAlpha=.16+.28*r();c.lineWidth=(1+1.4*z)*U;c.beginPath();c.moveTo(x,y);c.lineTo(x-l*.16,y+l);c.stroke()}
    for(let i=0;i<46;i++){const ph=r()*3;const u=((t*1.8+ph)%1);const s=Math.floor(t*1.8+ph);const q=rng(i*97+s*31);const p=proj([(q()-.5)*8,.01,3.4-q()*8]);if(p.d<.5)continue;const w=170/p.d*u*U;c.globalAlpha=.55*(1-u);c.lineWidth=2*U;c.beginPath();c.ellipse(p.x,p.y,w,w*.28,0,0,7);c.stroke()}c.globalAlpha=1;return}
  const n=k=='snow'?110:k=='ember'?60:k=='leaf'?64:46;for(let i=0;i<n;i++){const s=.4+r()*1.1,px=r(),py=r(),ph=r()*6.3;let x,y;
    if(k=='ember'){x=(px+.03*Math.sin(t*2+ph)+t*.03*s)%1;y=1-(py+t*.16*s)%1;c.fillStyle=i%2?'#ffb347':'#ff6a2a';c.globalAlpha=.5+.5*Math.sin(t*8+ph);c.beginPath();c.arc(x*W,y*H,4*s*U,0,7);c.fill()}
    else if(k=='snow'){x=(px+t*.05*s+.02*Math.sin(t+ph))%1;y=(py+t*.11*s)%1;c.fillStyle='#fff';c.globalAlpha=.75;c.beginPath();c.arc(x*W,y*H,4.6*s*U,0,7);c.fill()}
    else{x=(px+t*.09*s+.02*Math.sin(t*1.4+ph))%1;y=(py+t*.05*s+.012*Math.sin(t*2+ph))%1;c.fillStyle=k=='leaf'?['#e8502c','#ffae3a','#b8282c'][i%3]:i%3?'#f6a5b0':'#ffd9cf';c.globalAlpha=.85;c.save();c.translate(x*W,y*H);c.rotate(ph+t*1.6);c.beginPath();c.ellipse(0,0,(k=='leaf'?15:10)*s*U,10*s*U*(.25+.3*Math.abs(Math.sin(t*2.5+ph))),0,0,7);c.fill();c.restore()}}
  c.globalAlpha=1}

function fxDraw(shot,t){let shake=0;for(const f of shot.fx||[]){const u=t-f.t;if(u<0)continue;const r=rng(Math.round(f.t*1000)+7);
  if(f.k=='spark'&&u<.55){const p=proj(f.p),s=1/p.d*W;if(u<.12){c.fillStyle='#fffbe8';c.save();c.translate(p.x,p.y);c.rotate(.4);const a=(.55-u*3)*s;c.beginPath();for(let i=0;i<16;i++){const R=i%2?a*.13:a*(.6+.6*r());c.lineTo(Math.cos(i*.3927)*R,Math.sin(i*.3927)*R)}c.fill();c.restore()}
    c.lineCap='round';for(let i=0;i<(f.n||34);i++){const a=r()*6.283,v=1.5+r()*4.5;const pos=w=>[f.p[0]+Math.cos(a)*v*w,f.p[1]+Math.sin(a)*v*w+1.2*w-6*w*w,f.p[2]+(r(),0)];const A=proj(pos(u)),B=proj(pos(Math.max(0,u-.035)));c.strokeStyle=i%3?'#ffd777':'#fff';c.lineWidth=(1-u/.55)*.022*s;if(c.lineWidth<=0)continue;c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.stroke()}}
  if(f.k=='blood'){for(let i=0;i<f.n;i++){const vx=f.d[0]*(.2+r()*1.4),vy=f.d[1]*(.3+r()*1.2)+.4,vz=(r()-.5)*2+f.d[2]*.3,sz=.018+r()*.035;const g=8;const T0=(vy+Math.sqrt(vy*vy+2*g*f.p[1]))/g;const w=Math.min(u,T0);const p=proj([f.p[0]+vx*w,Math.max(.015,f.p[1]+vy*w-g/2*w*w),f.p[2]+vz*w]);if(p.d<.3)continue;const s=sz*W*1.9/p.d;c.fillStyle=i%3?'#d3202e':'#97121f';c.beginPath();if(u>=T0)c.ellipse(p.x,p.y,s*1.5,s*.4,0,0,7);else c.ellipse(p.x,p.y,s*1.3,s*.6,Math.atan2(g*w-vy,vx),0,7);c.fill()}}
  if(f.k=='dust'&&u<.9){const S=SETS[shot.set];for(let i=0;i<(f.n||14);i++){const a=r()*6.283,v=.5+r()*1.4,e=1-Math.exp(-u*5);const p=proj([f.p[0]+Math.cos(a)*v*e,.08+r()*.5*e,f.p[2]+Math.sin(a)*v*e*.5]);c.globalAlpha=.75*(1-u/.9);c.fillStyle=shot.set=='red'?'#d98a5a':'#f2f8ff';c.beginPath();c.arc(p.x,p.y,(.09+.12*r())*(1-u*.6)*W*1.6/p.d,0,7);c.fill()}c.globalAlpha=1}
  if(f.k=='lines'&&u<f.d){c.fillStyle='#fff';for(let i=0;i<46;i++){const a=r()*6.283,R=W*(.62+.3*r()),w=.004+r()*.012;c.globalAlpha=.75*(1-u/f.d);c.beginPath();c.moveTo(W/2+Math.cos(a)*R,H*.5+Math.sin(a)*R*1.5);c.lineTo(W/2+Math.cos(a-w)*H*1.3,H*.5+Math.sin(a-w)*H*1.3);c.lineTo(W/2+Math.cos(a+w)*H*1.3,H*.5+Math.sin(a+w)*H*1.3);c.fill()}c.globalAlpha=1}
  if(f.k=='glint'&&u<.5){const J=C[f.who].J;const p=proj(J.tip.clone().lerp(J.WR,.25));const a=Math.sin(u/.5*Math.PI)*170*U;c.fillStyle='#fff';c.save();c.translate(p.x,p.y);c.rotate(u);c.beginPath();for(let i=0;i<8;i++){const R=i%2?a*.09:a*(i%4?.6:1);c.lineTo(Math.cos(i*.785)*R,Math.sin(i*.785)*R)}c.fill();c.restore()}
}}
function trails(shot,t){for(const k in shot.cast){const cfg=CAST[k];if(shot.noWeapon||cfg.weapon=='none')continue;const n=16,h=.0065;const pts=[];let sp=0;for(let i=0;i<=n;i++){const tt=Math.max(0,t-i*h);const J=solve(cfg,shot.cast[k](tt));const root=cfg.weapon=='spear'?.72:cfg.weapon=='hammer'?.62:.6;pts.push([J.tip,J.WR.clone().lerp(J.tip,root)]);if(i)sp=Math.max(sp,pts[i][0].distanceTo(pts[i-1][0])/h)}
   const a=clamp((sp-7)/8);if(!a)continue;for(let i=0;i<n;i++){const A=pts[i],B=pts[i+1];const u=i/n;const q=(p,u)=>proj(p[1].clone().lerp(p[0],u));const a0=proj(A[0]),b0=proj(B[0]),b1=q(B,(i+1)/n*.9),a1=q(A,u*.9);if(a0.d<.4)continue;c.globalAlpha=a*(1-u)*.92;c.fillStyle={king:'#7feaff',stag:'#ffd9a0',bear:'#d5dcf0'}[k]||'#fff4ec';c.strokeStyle=c.fillStyle;c.lineWidth=1;c.beginPath();c.moveTo(a0.x,a0.y);c.lineTo(b0.x,b0.y);c.lineTo(b1.x,b1.y);c.lineTo(a1.x,a1.y);c.closePath();c.fill()}c.globalAlpha=1}}

// ---- eyes reflected in the blade ----
function blade(kind,u,idx,full){const Bh=430,L=1500;c.save();c.scale(U,U);c.translate(540,900-u*14);c.rotate(-.3);const slide=1-Math.pow(1-clamp(u/.22),3);c.translate((1-slide)*(idx%2?-1300:1300),0);const z=1.0+u*.05;
  const path=()=>{c.beginPath();c.moveTo(-L/2,-Bh/2+30);c.quadraticCurveTo(0,-Bh/2-22,L/2,-Bh/2+30);c.lineTo(L/2,Bh/2+30);c.quadraticCurveTo(0,Bh/2-22,-L/2,Bh/2+30);c.closePath()};
  c.save();c.shadowColor='#0008';c.shadowBlur=60;c.shadowOffsetY=30;c.fillStyle='#8d93a8';path();c.fill();c.restore();c.save();path();c.clip();
  const F={stag:'#efe6d0',bear:'#6b4a3a',king:'#a9dcf2',hero:'#0b0910'}[kind];c.save();c.scale(z,z);c.fillStyle='#aab0c4';c.fillRect(-L,-400,2*L,800);
  if(kind=='stag'){c.fillStyle='#4a2b22';c.fillRect(-L,-400,2*L,800)}
  c.fillStyle=F;c.beginPath();c.ellipse(0,40,520,560,0,0,7);c.fill();
  c.fillStyle={stag:'#fffaf0',bear:'#8a6450',king:'#f2fdff',hero:'#1d1928'}[kind];c.beginPath();c.moveTo(-420,-190);c.quadraticCurveTo(-250,-60,-60,-130);c.quadraticCurveTo(90,-170,260,-110);c.quadraticCurveTo(200,-240,0,-250);c.fill();
  const E=(s,f)=>{c.save();c.translate(s*215,20);c.scale(s,1);f();c.restore()};const bl=(full&&Math.abs(u-1.0)<.06)?.12:1;
  if(kind=='stag'){for(const s of[-1,1])E(s,()=>{c.fillStyle='#120a0c';c.beginPath();c.moveTo(-130,30);c.quadraticCurveTo(-90,-110,60,-104);c.quadraticCurveTo(170,-60,130,50);c.quadraticCurveTo(30,120,-130,30);c.fill();c.fillStyle='#ff8a1e';c.beginPath();c.arc(14,0,40,0,7);c.fill();c.fillStyle='#ffe7a0';c.beginPath();c.arc(14,0,18,0,7);c.fill();c.strokeStyle='#b7a888';c.lineWidth=9;c.beginPath();c.moveTo(150,-90);c.lineTo(210,-150);c.lineTo(200,-210);c.stroke()});c.fillStyle='#c9baa0';for(const s of[-1,1]){c.beginPath();c.ellipse(s*34,150,17,52,s*.2,0,7);c.fill()}c.strokeStyle='#b7a888';c.lineWidth=8;c.beginPath();c.moveTo(0,-230);c.lineTo(-12,-120);c.lineTo(10,-20);c.stroke()}
  if(kind=='bear'){for(const s of[-1,1])E(s,()=>{c.fillStyle='#120a0c';c.beginPath();c.ellipse(0,22,96,70*bl,0,0,7);c.fill();c.fillStyle=s>0?'#ff5a3a':'#e6dcd0';c.beginPath();c.ellipse(-6,22,50,46*bl,0,0,7);c.fill();if(s>0){c.fillStyle='#120a0c';c.beginPath();c.arc(-10,22,20,0,7);c.fill()}c.fillStyle='#3f2a22';c.beginPath();c.moveTo(-140,20);c.lineTo(150,-120);c.lineTo(150,-190);c.lineTo(-130,-70);c.fill()});c.strokeStyle='#d8a08a';c.lineWidth=20;c.lineCap='round';c.beginPath();c.moveTo(-270,-200);c.lineTo(-180,190);c.stroke();for(const y of[-90,0,100]){c.lineWidth=9;c.beginPath();c.moveTo(-262+(y+90)*.22,y);c.lineTo(-200+(y+90)*.22,y-16);c.stroke()}c.fillStyle='#a87e62';c.beginPath();c.ellipse(0,250,190,170,0,0,7);c.fill();c.fillStyle='#120a0c';c.beginPath();c.ellipse(0,130,66,40,0,0,7);c.fill()}
  if(kind=='king'){for(const s of[-1,1])E(s,()=>{c.fillStyle='#0a1430';c.beginPath();c.moveTo(-150,60);c.quadraticCurveTo(-30,-70,170,-90);c.quadraticCurveTo(120,80,-20,86);c.closePath();c.fill();c.shadowColor='#5ff4ff';c.shadowBlur=50;c.fillStyle='#5ff4ff';c.beginPath();c.ellipse(16,6,62,26*bl,-.25,0,7);c.fill();c.shadowBlur=0;c.fillStyle='#f4ffff';c.beginPath();c.ellipse(16,6,26,12*bl,-.25,0,7);c.fill();c.strokeStyle='#4f9fd6';c.lineWidth=8;c.beginPath();c.moveTo(60,90);c.lineTo(30,150);c.lineTo(70,210);c.stroke()});c.fillStyle='#4f9fd6';c.fillRect(-L,-300,2*L,86);c.fillStyle='#e9fbff';for(let i=-6;i<7;i++){c.beginPath();c.moveTo(i*88-30,-214);c.lineTo(i*88+30,-214);c.lineTo(i*88,-150+(i%2)*26);c.fill()}}
  if(kind=='hero'){for(const s of[-1,1])E(s,()=>{c.fillStyle='#fbf4e6';c.beginPath();c.ellipse(0,18,122,122*bl,0,0,7);c.fill();c.fillStyle='#0b0910';c.beginPath();c.ellipse(-20,24,50,50*bl,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(-4,4,14,0,7);c.fill();c.fillStyle='#0b0910';c.beginPath();c.moveTo(-160,10);c.lineTo(160,-130);c.lineTo(160,-230);c.lineTo(-160,-190);c.fill();c.fillStyle='#fbf4e6';c.beginPath();c.moveTo(-138,2);c.lineTo(146,-116);c.lineTo(146,-88);c.lineTo(-134,32);c.fill();c.fillStyle='#d8303a';c.save();c.rotate(.12);c.fillRect(20,160,180,26);c.restore()});
    c.fillStyle='#e9ecf6';for(const [x,l] of [[-440,260],[-330,140],[-215,170],[-90,110],[40,160],[190,110],[330,150],[450,260]]){c.beginPath();c.moveTo(x-80,-320);c.lineTo(x+80,-320);c.lineTo(x+26,-320+l+60);c.fill()}}
  c.restore();
  // spine + hamon + engraving
  c.fillStyle='#ffffff38';c.fillRect(-L,-Bh/2-30,2*L,78);c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.moveTo(-L/2,-Bh/2+80);c.quadraticCurveTo(0,-Bh/2+28,L/2,-Bh/2+80);c.stroke();
  c.fillStyle='#e6eaf4dd';c.beginPath();c.moveTo(-L/2,Bh);for(let x=-L/2;x<=L/2;x+=12)c.lineTo(x,Bh/2-62+14*Math.sin(x*.021)+7*Math.sin(x*.05)+30*(x/L*2)**2);c.lineTo(L/2,Bh);c.fill();
  const sw=(u-.12)/.55;if(sw>0&&sw<1.1){const x=lerp(-1000,1000,sw);c.fillStyle='#ffffffb8';c.beginPath();c.moveTo(x-90,-400);c.lineTo(x+40,-400);c.lineTo(x-60,400);c.lineTo(x-190,400);c.fill();c.beginPath();c.moveTo(x+70,-400);c.lineTo(x+95,-400);c.lineTo(x-5,400);c.lineTo(x-30,400);c.fill()}
  c.restore();c.strokeStyle='#f3e2c4';c.lineWidth=6;path();c.stroke();c.restore()}

let last=-9;
function drawAt(fi){const time=fi/FPS;let s=SHOTS[SHOTS.length-1];for(const x of SHOTS)if(time>=x.t0-1e-6&&time<x.t0+x.d-1e-6){s=x;break}
  const t=time-s.t0,S=SETS[s.set];const seq=fi===last+1&&t>=1/FPS;last=fi;
  for(const k in SETS)SETS[k].g.visible=k==s.set;for(const k in C)C[k].g.visible=k in s.cast;
  G.light.value.set(...S.light).normalize();G.shade.value.set(S.shade);G.shadow.value.set(S.shadow);
  const k=s.cam(t);let sh=0,imp=null;for(const f of s.fx||[]){const u=t-f.t;if(f.k=='shake'&&u>=0&&u<f.d)sh=Math.max(sh,f.a*(1-u/f.d)**2);if(f.k=='impact'&&u>=0&&u<f.d)imp=u/f.d}
  if(s.fit){let D=0,X=0,Y=0,n=0;const f=Object.values(s.cast);for(let i=-6;i<=6;i++){const tt=clamp(t+i*.07,0,s.d);const a=f.map(g=>g(tt));const xs=a.map(z=>z.x);X+=(Math.max(...xs)+Math.min(...xs))/2;D+=(Math.max(...xs)-Math.min(...xs))/2;Y+=Math.max(...a.map(z=>z.p.y*(z.p.fall?0:1)));n++}
    X/=n;D/=n;Y/=n;const az=Math.atan2(k.p[0]-k.l[0],k.p[2]-k.l[2]);const d=Math.max(5.8,(D+(s.fit===1?.78:s.fit))/.194);k.l=[X,1.3+d*.035+Y*.35,0];k.p=[X+Math.sin(az)*d,k.p[1],Math.cos(az)*d]}
  cam.fov=k.fov;const o=V(Math.sin(time*77)*sh,Math.cos(time*91)*sh,0);const dr=V(Math.sin(time*.9)*.012,Math.sin(time*1.3)*.012,0);cam.position.set(...k.p).add(o).add(dr);cam.lookAt(V(...k.l).add(o));cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const up=(n,tt,dt,rs)=>{C[n].wind=[.9*(s.wind||1.5),0];C[n].update(s.cast[n](tt),s.t0+tt,dt,rs);C[n].w.visible=!(s.noWeapon||[]).includes(n)};
  for(const n in s.cast){if(!seq){const N=Math.min(24,Math.round(t*FPS));for(let i=24;i>0;i--)up(n,Math.max(0,t-i/FPS),1/FPS,i==24)}up(n,t,1/FPS,false)}
  if(s.cast.king){const g=C.king.crown,f=s.fall?s.fall(t):0;g.visible=f!==null;if(f!==null){g.position.set(f*.5,f*2.3-5*f*f*.5,-f*1.5);g.rotation.set(-f*5,0,f*4)}}
  if(s.cast.hera){const y=s.crowned?s.crowned(t):null;worn.visible=y!==null;if(y!==null){worn.position.set(0,y,y*.1);worn.rotation.x=-y*.5}}
  loose.visible=!!s.prop;if(s.prop){const p=s.prop(t);loose.position.set(...p.p);loose.rotation.set(...p.r)}
  SETS[s.set].anim.forEach(f=>f(time));
  const flat=imp!==null;G.flat.value=flat?1:0;G.flatCol.value.set(imp>.5?'#f7ecd6':'#0a0508');G.outline.value.set(flat?(imp>.5?'#b3121f':'#fff'):'#f3e2c4');
  if(flat){c.fillStyle=imp>.5?'#120508':'#c8101f';c.fillRect(0,0,W,H)}else bg(S,time,s,t);
  if(s.blade){particles(S,time);let i=0;while(i<s.blade.length-1&&s.blade[i+1][0]<=t)i++;c.fillStyle=S.sky[0]+'88';c.fillRect(0,0,W,H);blade(s.blade[i][1],t-s.blade[i][0],i,1)}
  else{R.clear();R.render(occS,cam);if(!flat)R.render(world,cam);isOutline.forEach(m=>m.userData.v=m.visible);
    if(!flat){isOutline.forEach(m=>m.visible=false);chars.overrideMaterial=shadowMat;R.render(chars,cam);chars.overrideMaterial=null;isOutline.forEach(m=>m.visible=true)}
    R.render(chars,cam);c.drawImage(R.domElement,0,0,W,H);trails(s,t);fxDraw(s,t);if(!flat)particles(S,time)}
  // vignette, transitions, title
  const v=c.createRadialGradient(W/2,H*.48,W*.55,W/2,H*.5,H*.66);v.addColorStop(0,'#0000');v.addColorStop(1,'#0a0412a8');c.fillStyle=v;c.fillRect(0,0,W,H);
  if(s.white){for(const [a,d] of s.white){const q=t-a;if(q>=0&&q<d){c.fillStyle='#f4fdff';c.globalAlpha=(1-q/d)**1.5;c.fillRect(0,0,W,H);c.globalAlpha=1}}}
  if(s.black&&t<s.black){c.fillStyle='#070410';c.globalAlpha=1-t/s.black;c.fillRect(0,0,W,H);c.globalAlpha=1}
  captions(time)}
const CH=[];for(const s of SEG){let cur=[];const fl=()=>{if(cur.length)CH.push({w:cur,s}),cur=[]};for(const w of s.words){cur.push(w);if(cur.length>=3||cur.map(x=>x[1]).join(' ').length>13)fl()}fl()}
CH.forEach((x,i)=>{x.a=x.w[0][0]-.04;const n=CH[i+1];x.b=n&&n.s==x.s?n.w[0][0]-.04:Math.min(x.s.end+.22,n?n.w[0][0]-.04:1e9)});
const HOT=new Set(['until','took','fell','last','finally','eyes','lock','king']);
function captions(t){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const hot=HOT.has(x.s.id),L=x.w.map(w=>w[1].toUpperCase());let f=hot?116:98;c.save();c.scale(U,U);c.lineJoin='round';const F=()=>c.font=`900 ${f}px Inter Display, Inter, DejaVu Sans`;F();const tot=()=>L.reduce((s,w)=>s+c.measureText(w).width,0)+27*(L.length-1);while(tot()>920){f--;F()}
  const p=1+.13*Math.exp(-(t-x.a)*16);c.translate(540,1545);c.scale(p,p);let X=-tot()/2;c.textAlign='left';x.w.forEach((w,i)=>{const n=x.w[i+1]?.[0]??1e9,a=t>=w[0]-.04&&t<n-.04;c.strokeStyle='#0a0412';c.lineWidth=25;c.strokeText(L[i],X,0);c.fillStyle=a?(hot?'#ff5a48':'#8feaff'):'#fff6e6';c.fillText(L[i],X,0);X+=c.measureText(L[i]).width+27});c.restore()}
window.info={frames:Math.round(TOTAL*FPS),fps:FPS,seg:SEG,shots:SHOTS.map(s=>({name:s.name,t0:s.t0,d:s.d,sfx:s.sfx||[]}))};
window.frame=(i,q=.93)=>{drawAt(i);return cv.toDataURL('image/jpeg',q)};window.ready=1;
