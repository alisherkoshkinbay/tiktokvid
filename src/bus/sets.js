// Locations of THE LAST BUS: rainy street, the bus outside and inside, and its reflection in the window.
import {T,V,mesh,rng,sph} from '../engine.js';
const N={noOutline:1},NU={noOutline:1,unlit:1};
const box=(g,w,h,d,c,x,y,z,o=N)=>{const m=mesh(new T.BoxGeometry(w,h,d),c,o);m.position.set(x,y,z);g.add(m);return m};
const cyl=(g,a,b,h,c,x,y,z,o=N,s=16)=>{const m=mesh(new T.CylinderGeometry(a,b,h,s),c,o);m.position.set(x,y,z);g.add(m);return m};
const glow=(geo,col,op)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));m.frustumCulled=false;return m};
const label=(w,h,txt,col,bg,f=92)=>{const k=document.createElement('canvas');k.width=512;k.height=512*h/w;const c=k.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,k.height);c.fillStyle=col;c.font=`900 ${f}px Inter Display, Inter, DejaVu Sans`;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,256,k.height/2+4);const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(k)}));m.frustumCulled=false;return m};
const round=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
// Bus seen from outside. Front is +x, door side is +z, origin on the road under its middle.
export function busOut(){const g=new T.Group(),u={g,wheels:[],heads:[]};const L=7.4,H=2.75,D=2.3,y=.42;
  const body=mesh(new T.ExtrudeGeometry(round(L,H,.42),{depth:D-.24,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:3,curveSegments:8}).translate(0,H/2+y,-D/2+.12),'#b5303c',{hi:'#d64c50'});g.add(body);
  for(const s of[-1,1]){box(g,L+.02,.95,.02,'#f0dfb8',0,y+H-.95,s*(D/2+.005));box(g,L+.03,.07,.03,'#ffd25e',0,y+.98,s*(D/2+.012));box(g,L-.3,.16,.02,'#7d1a2c',0,y+.16,s*(D/2+.005))}
  box(g,.02,.95,D-.02,'#f0dfb8',L/2+.12,y+H-.95,0);box(g,.03,.07,D,'#ffd25e',L/2+.125,y+.98,0);
  const zs=D/2+.022;u.pax=[];const xs=[-3.0,-1.95,-.9,.15,1.2];
  for(const s of[-1,1])for(const x of xs){box(g,.96,.98,.02,'#3a1c2c',x,y+H-.95,s*zs);box(g,.84,.86,.03,'#ffd98a',x,y+H-.95,s*(zs+.004),NU);
    if(s>0){const p=new T.Group();const h=mesh(new T.CircleGeometry(.17,22),'#0b0910',NU);h.position.y=.02;p.add(h);const b=mesh(new T.CircleGeometry(.27,22,0,Math.PI),'#0b0910',NU);b.position.y=-.43;b.scale.y=1.05;p.add(b);for(const e of[-1,1]){const w=mesh(new T.CircleGeometry(.036,14),'#fbf4e6',NU);w.position.set(e*.062,.03,.006);p.add(w)}p.position.set(x-.05,y+H-.95,zs+.026);g.add(p);u.pax.push(p)}}
  // door: two leaves that slide apart over a lit stairwell
  const dx=2.55;box(g,1.12,2.2,.02,'#3a1c2c',dx,y+1.2,zs);const well=box(g,.98,2.06,.025,'#ffe6a6',dx,y+1.18,zs+.002,NU);u.well=well;box(g,.98,.12,.03,'#e0a850',dx,y+.22,zs+.006,NU);box(g,.98,.1,.03,'#efc06a',dx,y+.42,zs+.005,NU);
  box(g,.5,.7,.03,'#8c2c3e',dx-.24,y+.85,zs+.005,NU);box(g,.5,.04,.03,'#c98a3a',dx-.24,y+1.21,zs+.006,NU);box(g,.045,1.75,.03,'#c98a3a',dx+.12,y+1.36,zs+.007,NU);box(g,.3,.45,.03,'#3a4a8c',dx-.26,y+1.62,zs+.005,NU);u.leaf=[-1,1].map(s=>{const k=new T.Group();box(k,.49,2.06,.04,'#7d1a2c',0,0,0);box(k,.34,1.2,.05,'#ffd98a',0,.3,0,NU);k.position.set(dx+s*.245,y+1.18,zs+.03);k.userData={x:dx+s*.245,s};g.add(k);return k});
  u.beam=glow(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([dx-.49,.02,zs,dx+.49,.02,zs,dx+1.1,.02,zs+2.6,dx-.49,.02,zs,dx+1.1,.02,zs+2.6,dx-1.1,.02,zs+2.6],3)),'#ffcf7a',.4);g.add(u.beam);
  // wheels
  for(const x of[-2.35,2.35-.95+.0])for(const s of[-1,1]){const w=new T.Group();const t=mesh(new T.CylinderGeometry(.47,.47,.26,24).rotateX(Math.PI/2),'#17142a',{hi:'#2c2748'});w.add(t);const h=mesh(new T.CylinderGeometry(.24,.24,.28,6).rotateX(Math.PI/2),'#c9cde0',N);w.add(h);w.position.set(x,.47,s*(D/2-.02));g.add(w);u.wheels.push(w)}
  // front
  const fx=L/2+.13;box(g,.02,1.05,D-.34,'#3a1c2c',fx,y+H-.98,0);box(g,.03,.92,D-.5,'#26305e',fx+.004,y+H-.98,0,NU);
  const dr=u.dr=new T.Group();const hd=mesh(new T.CircleGeometry(.2,24),'#070510',NU);hd.position.y=.0;dr.add(hd);const bd=mesh(new T.CircleGeometry(.36,24,0,Math.PI),'#070510',NU);bd.position.y=-.45;dr.add(bd);for(const [w,h,y] of[[.52,.05,.1],[.4,.06,.15],[.46,.1,.21]]){const cp=mesh(new T.BoxGeometry(w,h,.01),'#070510',NU);cp.position.y=y;dr.add(cp)}u.eyes=[-1,1].map(e=>{const w=mesh(new T.CircleGeometry(.036,14),'#fff7d0',NU);w.position.set(e*.075,.02,.008);dr.add(w);return w});dr.rotation.y=Math.PI/2;dr.position.set(fx+.026,y+H-1.0,-.5);g.add(dr);
  const sg=label(1.5,.34,'LAST BUS','#ffcf4a','#120d1e',88);sg.rotation.y=Math.PI/2;sg.position.set(fx+.02,y+H-.24,0);g.add(sg);const sd=label(1.5,.3,'LAST BUS','#ffcf4a','#120d1e',84);sd.position.set(.15,y+H-.2,zs+.02);g.add(sd);
  for(const s of[-1,1]){const h=mesh(new T.CylinderGeometry(.21,.21,.06,24).rotateZ(Math.PI/2),'#fff3c0',NU);h.position.set(fx,y+.55,s*.78);g.add(h);const r=mesh(new T.TorusGeometry(.225,.035,8,24).rotateY(Math.PI/2),'#c9cde0');r.position.copy(h.position);g.add(r);u.heads.push(h);
    const b=glow(new T.ConeGeometry(1.25,6,24,1,true).translate(0,-3,0).rotateZ(Math.PI/2),'#ffe9a8',.13);b.position.copy(h.position);g.add(b);(u.cone=u.cone||[]).push(b)}
  for(let i=0;i<4;i++)box(g,.03,.05,.9,'#7d1a2c',fx,y+.4+i*.1,0);box(g,.14,.2,D+.06,'#c9cde0',fx,y+.1,0,{});
  const road=glow(new T.PlaneGeometry(6.6,1.9).rotateX(-Math.PI/2),'#ff9d3c',.2);road.position.set(-.6,.016,D/2+1.05);g.add(road);return u}
const lamp=(x,z,h,c='#ffd98a')=>{const g=new T.Group();cyl(g,.045,.07,h,'#1a1d3e',0,h/2,0);const a=box(g,.7,.06,.08,'#1a1d3e',.3,h,0);box(g,.34,.07,.16,c,.55,h-.05,0,NU);const k=glow(new T.ConeGeometry(1.15,h,26,1,true).translate(0,-h/2,0),c,.13);k.position.set(.55,h-.05,0);g.add(k);const p=glow(new T.CircleGeometry(1.2,28).rotateX(-Math.PI/2),c,.2);p.position.set(.55,.014,0);p.scale.z=.5;g.add(p);g.position.set(x,0,z);return g};
function ambulance(){const g=new T.Group(),u={g};const b=mesh(new T.ExtrudeGeometry(round(2.9,1.75,.16),{depth:1.6,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,curveSegments:6}).translate(-.5,1.3,-.8),'#eef3fa',{hi:'#fff'});g.add(b);const c=mesh(new T.ExtrudeGeometry(round(1.35,1.15,.22),{depth:1.6,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,curveSegments:6}).translate(1.45,1.0,-.8),'#eef3fa',{hi:'#fff'});g.add(c);
  box(g,4.1,.2,.02,'#d8303a',.1,.95,.875);box(g,.62,.18,.03,'#d8303a',-.7,1.6,.88,NU);box(g,.18,.62,.03,'#d8303a',-.7,1.6,.88,NU);box(g,.72,.5,.03,'#26305e',1.5,1.24,.88,NU);
  for(const x of[-1.25,1.35]){const w=mesh(new T.CylinderGeometry(.36,.36,.22,22).rotateX(Math.PI/2),'#17142a');w.position.set(x,.36,.78);g.add(w);const h=mesh(new T.CylinderGeometry(.17,.17,.24,18).rotateX(Math.PI/2),'#c9cde0',N);h.position.set(x,.36,.78);g.add(h)}
  box(g,1.1,.1,.4,'#23203a',.35,2.28,0);u.red=box(g,.42,.2,.36,'#ff3340',.08,2.4,0,NU);u.blue=box(g,.42,.2,.36,'#3c7bff',.62,2.4,0,NU);return u}
function street(sky,opt){const g=new T.Group(),anim=[],u={};const r=rng(opt.seed||5);
  const road=mesh(new T.PlaneGeometry(60,6.6).rotateX(-Math.PI/2),opt.road,NU);road.position.set(0,.0015,-3.75);g.add(road);
  for(let i=-9;i<10;i++){const d=box(g,.95,.004,.11,opt.line,i*1.9,.004,-3.55,NU)}box(g,60,.1,.18,opt.curb,0,.0,-.45);box(g,60,.16,.2,opt.curb,0,.02,-7.1);
  for(let i=0;i<34;i++){const m=mesh(new T.CircleGeometry(1,20).rotateX(-Math.PI/2),opt.pud[i%2],NU);const s=.2+r()*.55;m.scale.set(s*2.4,1,s*.6);m.position.set((r()-.5)*17,.006+i*1e-4,r()<.55?-.9-r()*5.6:.1+r()*4);g.add(m)}
  for(const [x,z,h] of opt.lamps)g.add(lamp(x,z,h));
  const sign=u.sign=new T.Group();cyl(sign,.035,.035,2.5,'#c9cde0',0,1.25,0,{});const p=mesh(new T.CylinderGeometry(.33,.33,.05,28).rotateX(Math.PI/2),'#3a62b0',{hi:'#557fd0'});p.position.y=2.45;sign.add(p);const l=label(.4,.2,'BUS','#fff','#3a62b0',190);l.position.set(0,2.45,.035);sign.add(l);sign.position.set(3.55,0,-.05);g.add(sign);
  const bench=u.bench=new T.Group();box(bench,1.5,.07,.4,'#8a5a3a',0,.45,0,{});box(bench,1.5,.3,.05,'#8a5a3a',0,.78,-.2,{});for(const s of[-1,1])box(bench,.07,.45,.36,'#23203a',s*.6,.22,0,{});bench.position.set(-2.7,0,.1);g.add(bench);
  u.bus=busOut();g.add(u.bus.g);u.amb=ambulance();g.add(u.amb.g);return{...sky,g,anim,u}}
// ---- inside: front is -z, driver on the left (-x), door on the right (+x) ----
const ROWS=[-1.15,-.05,1.05,2.15,3.25];
function seat(g,x,z,pal){box(g,.5,.12,.46,pal[0],x,.43,z,{hi:pal[1]});box(g,.5,.66,.1,pal[0],x,.8,z+.27,{hi:pal[1]});box(g,.42,.1,.02,pal[2],x,1.05,z+.325);box(g,.1,.4,.3,'#2c2f55',x,.2,z);const h=mesh(new T.TorusGeometry(.17,.018,7,14,Math.PI),pal[3]||'#ffd25e',{noOutline:1});h.position.set(x,1.12,z+.27);h.scale.y=.4;g.add(h)}
function cabin(g,o){const W=1.5,Z0=-5.1,Z1=4.3,Lz=Z1-Z0,zc=(Z0+Z1)/2;box(g,W*2,.02,Lz,o.floor,0,-.012,zc);for(let i=0;i<13;i++)box(g,.9,.004,.05,o.floor2,0,.003,Z0+.4+i*.74,NU);
  box(g,W*2,.08,Lz,o.ceil,0,2.36,zc);
  for(const s of[-1,1]){if(!(o.open&&s==o.open)){box(g,.08,.92,Lz,o.wall,s*W,.46,zc);box(g,.09,.06,Lz,o.trim,s*(W-.01),.94,zc);box(g,.08,.52,Lz,o.wall2,s*W,2.1,zc);for(let i=0;i<8;i++)box(g,.1,.98,.12,o.wall2,s*W,1.4,Z0+.35+i*1.1+.22)}
    const rail=cyl(g,.02,.02,Lz-2,o.trim,s*.52,2.12,zc+.6,N,8);rail.rotation.x=Math.PI/2;for(const z of[1.6,3.2])cyl(g,.022,.022,2.3,o.trim,s*.44,1.16,z,{},8);
    for(let i=0;i<8;i++){const h=mesh(new T.TorusGeometry(.065,.014,6,16),'#f0ead8',N);h.position.set(s*.52,1.86,-1.5+i*.7);g.add(h);box(g,.02,.18,.03,'#8a5a3a',s*.52,2.02,-1.5+i*.7);(o.straps||[]).push(h)}
    for(const z of ROWS){seat(g,s*1.17,z,o.seat);seat(g,s*.7,z,o.seat)}}
  box(g,W*2,2.36,.08,o.wall2,0,1.18,Z1);const bw=box(g,1.5,.7,.1,'#101a3c',0,1.5,Z1-.01,NU)}
function inside(){const g=new T.Group(),anim=[],u={straps:[],streak:[]};cabin(g,{floor:'#4a3a5e',floor2:'#6a5580',ceil:'#d9c79c',wall:'#8c2c3e',wall2:'#e3cf9f',trim:'#ffd25e',seat:['#2f7f86','#4aa3a8','#f0dfb8'],straps:u.straps});
  u.lamps=[];for(let i=0;i<5;i++)u.lamps.push(box(g,.5,.05,.7,'#fff3c0',0,2.31,-3.9+i*1.8,NU));
  // driver's place, windscreen, dashboard, mirror, door
  box(g,3,1.0,.5,'#3a2448',0,.5,-5.0,{});box(g,3,.08,.62,'#5a3a68',0,1.02,-4.95);for(let i=0;i<4;i++){const d=mesh(new T.CircleGeometry(.06,16).rotateX(-.9),['#ffd25e','#ff6a5a','#5fe0c0','#ffd25e'][i],NU);d.position.set(-1.05+i*.2,1.1,-4.68);g.add(d)}
  box(g,3,.4,.08,'#e3cf9f',0,2.2,-5.2);box(g,.07,1.2,.08,'#e3cf9f',0,1.6,-5.2);for(const s of[-1,1])box(g,.12,1.3,.08,'#e3cf9f',s*1.47,1.6,-5.2);
  const wh=mesh(new T.TorusGeometry(.27,.028,8,28),'#15122a',{});wh.position.set(-.72,1.16,-4.42);wh.rotation.x=-.75;g.add(wh);u.wheel=wh;
  box(g,.56,.12,.5,'#23203a',-.72,.5,-3.7,{});box(g,.56,.75,.1,'#23203a',-.72,.9,-3.42,{});box(g,.05,.8,1.0,'#8c2c3e',-.28,.4,-3.3);
  
  const st=u.stop=label(.62,.2,'STOP','#ff5a48','#12080e',150);st.position.set(0,2.14,-4.3);g.add(st);const st2=u.stop2=label(.62,.2,'STOP','#ff5a48','#12080e',150);st2.rotation.y=Math.PI;st2.position.set(-.13,2.16,-1.7);g.add(st2);
  // pull cord along the windows
  for(const s of[-1,1]){const c=cyl(g,.008,.008,7,'#fff2cf',s*1.42,1.82,.8,NU,5);c.rotation.x=Math.PI/2}
  u.door=box(g,.05,2.05,1.0,'#7d1a2c',1.46,1.05,-3.75);u.doorG=box(g,.06,1.2,.7,'#1a2756',1.455,1.3,-3.75,NU);u.light=box(g,.02,2.05,1.0,'#fff6d8',1.52,1.05,-3.75,NU);
  // the city sliding past
  const r=rng(8);for(const s of[-1,1]){box(g,.02,3.4,24,'#16224c',s*4.2,1.7,-2,NU);for(let i=0;i<9;i++){const h=1.2+r()*1.7;const b=box(g,.02,h,1.2+r(),'#0e1738',s*4.0,h/2,0,NU);u.streak.push({m:b,z:i*2.6,v:.35,L:23.4});for(let k=0;k<4;k++){const w=box(g,.02,.14,.12,'#ffcf7a',s*3.95,.5+r()*h*.75,0,NU);u.streak.push({m:w,z:i*2.6+(r()-.5)*.9,v:.35,L:23.4})}}
    for(let i=0;i<6;i++){const p=box(g,.03,3.2,.07,'#0a1130',s*2.7,1.6,0,NU);u.streak.push({m:p,z:i*4,v:1,L:24});const l=box(g,.03,.12,1.0,i%3?'#ffd98a':'#ff8a7a',s*2.65,1.95,0,NU);u.streak.push({m:l,z:i*4+.4,v:1,L:24})}}
  box(g,9,4,.02,'#16224c',0,2,-13,NU);for(let i=0;i<16;i++){const h=.8+r()*2;box(g,.6+r()*.5,h,.02,'#0e1738',-4+i*.55,h/2+.6,-12.9,NU);for(let k=0;k<3;k++)box(g,.08,.1,.02,'#ffcf7a',-4+i*.55+(r()-.5)*.4,.9+r()*h*.8,-12.85,NU)}const rd=mesh(new T.PlaneGeometry(9,9).rotateX(-Math.PI/2),'#1d2654',NU);rd.position.set(0,.3,-9.5);g.add(rd);u.dash=[];for(let i=0;i<6;i++)u.dash.push(box(g,.12,.01,.7,'#ffd98a',.2,.32,0,NU));
  return{sky:['#0b1030'],ground:['#0b1030'],inside:1,shade:'#5a4a8c',shadow:'#2a1f3e',light:[.25,.9,-.35],g,anim,u}}
// ---- the window next to the boy: a dark mirror image of the cabin without a single person ----
function mirror(){const g=new T.Group();const c=new T.Group();cabin(c,{floor:'#142048',floor2:'#1e2f66',ceil:'#25366c',wall:'#1a2a5c',wall2:'#223570',trim:'#5a7fc8',seat:['#2c4a8c','#4a70b8','#8fb0e6','#7fa0dc'],open:1});c.rotation.y=0;
  // look across the cabin: its open side faces the camera
  c.rotation.y=-Math.PI/2;c.position.set(0,-.0,-2.9);g.add(c);for(let i=0;i<4;i++)box(g,.7,.05,.4,'#9fc4ff',-2.6+i*1.8,2.2,-2.9,NU);
  box(g,9,1.0,.12,'#8c2c3e',0,.42,-1.0);box(g,9,.09,.2,'#ffd25e',0,.95,-.96);box(g,9,.9,.12,'#e3cf9f',0,2.62,-1.0);for(const s of[-1,1])box(g,.2,1.4,.14,'#e3cf9f',s*1.28,1.6,-1.0,{});
  return{sky:['#0a1230'],ground:['#0a1230'],inside:1,glass:1,shade:'#5a5aa0',shadow:'#1a1838',light:[.3,.8,.5],g,anim:[],u:{}}}
const NIGHT={sky:['#0a1034','#1c2c6c','#3f55a4','#8f8fd0'],ground:['#2a3672','#1a2354','#0c1130'],moon:{az:0,el:.33,r:.17,c:'#fff2c8',halo:'#8f9cf0',k:'#efdca0'},city:['#2c3c80','#1d2a62','#121b46'],win:'#ffcf7a',clouds:'#33458c',shade:'#4f4f98',shadow:'#10163c',light:[.45,.8,.55]};
const RED={sky:['#1c0a2c','#54183f','#a8384a','#f08a58'],ground:['#5a2850','#3a1a40','#1a0c24'],moon:{az:0,el:.33,r:.18,c:'#ffe2b0',halo:'#ff7a5a',k:'#f5c48c'},city:['#6a2450','#481a40','#2c1030'],win:'#ffb45a',clouds:'#7a2a48',shade:'#6a3a78',shadow:'#1c0a28',light:[.4,.8,.55]};
export const SETS={
  night:street(NIGHT,{seed:5,road:'#1f2a62',line:'#8f9cd8',curb:'#6a78b8',pud:['#33458c','#4a5fae'],lamps:[[-4.9,-.2,4.4],[1.7,-7.4,4.4],[-2.4,-7.4,4.4]]}),
  red:street(RED,{seed:9,road:'#3c1c44',line:'#d88a78',curb:'#8a4a68',pud:['#5e2a54','#84405f'],lamps:[[-5.2,-.2,4.4],[2.1,-7.4,4.4]]}),
  bus:inside(),glass:mirror()};
