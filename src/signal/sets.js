import {T,V,mesh,rng,lerp,sph} from '/engine.js';
const N={noOutline:1},U={noOutline:1,unlit:1};
const lathe=(p,s=26)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),s);
const B=(g,w,h,d,c,x,y,z,o=N)=>{const m=mesh(new T.BoxGeometry(w,h,d),c,o);m.position.set(x,y,z);g.add(m);return m};
const C=(g,r0,r1,h,c,x,y,z,o=N,s=20)=>{const m=mesh(new T.CylinderGeometry(r0,r1,h,s),c,o);m.position.set(x,y,z);g.add(m);return m};
function txt3(g,s,x,y,z,h){const k=document.createElement('canvas');k.width=k.height=256;const q=k.getContext('2d');q.fillStyle='#e8d9c4';q.font='900 200px Inter Display, Inter, DejaVu Sans';q.textAlign='center';q.fillText(s,128,200);const m=new T.Mesh(new T.PlaneGeometry(h,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(k),transparent:true}));m.position.set(x,y,z);g.add(m)}
function rocks(g,n,seed,cols,near=2.2,s0=1){const r=rng(seed);for(let i=0;i<n;i++){const z=-1-r()*13,x=(r()-.5)*(8-z*1.5);if(Math.abs(x)<near)continue;const k=mesh(new T.DodecahedronGeometry(.25+r()*.6*s0),cols[i%cols.length],{noOutline:1,hi:cols[2]});k.position.set(x,.05,z);k.scale.y=.6+r()*1.2;k.rotation.set(r()*3,r()*3,0);g.add(k)}}
function patches(g,n,cols,seed,sz=.8){const r=rng(seed);for(let i=0;i<n;i++){const m=mesh(new T.CircleGeometry(1,20).rotateX(-Math.PI/2),cols[i%cols.length],U);const s=sz*(.3+r());m.scale.set(s*2.4,1,s*.7);m.position.set((r()-.5)*16,.002+i*.0001,5-r()*17);g.add(m)}}
function craters(g,n,seed,a,b){const r=rng(seed);for(let i=0;i<n;i++){const s=.25+r()*.7,x=(r()-.5)*13,z=3-r()*13;for(const [k,c,h] of [[1,a,.0052],[.82,b,.0056]]){const m=mesh(new T.CircleGeometry(1,24).rotateX(-Math.PI/2),c,U);m.scale.set(s*k,1,s*k*.9);m.position.set(x,h+i*.0002,z+(k<1?.03:0));g.add(m)}}}
export function station(g,x,z,s,lit='#ffd88a',c='#c9d2e0',d='#5d6b8c'){const o=new T.Group();
  for(const [px,r] of [[-2.6,1.2],[0,1.7],[2.7,1.1]]){const m=mesh(new T.SphereGeometry(r,26,12,0,6.2832,0,1.57),c,N);m.position.x=px;o.add(m);C(o,r*1.03,r*1.06,.3,d,px,.15,0);for(let i=-1;i<2;i++){const a=i*.5;const w=mesh(new T.CircleGeometry(r*.13,16),lit,U);w.position.set(px+Math.sin(a)*r*.9,r*.52,Math.cos(a)*r*.9);w.rotation.y=a;o.add(w)}}
  for(const px of[-1.5,1.55]){const m=C(o,.42,.42,1.2,d,px,.45,0);m.rotation.z=Math.PI/2}
  B(o,.9,1.25,.5,d,0,.62,1.55);B(o,.6,1.0,.05,lit,0,.55,1.82,U);
  C(o,.04,.06,3.2,d,1.3,2.4,-.4,N,8);const ds=mesh(lathe([[0,0],[.35,.05],[.62,.22]],20),c,N);ds.position.set(-1.1,2.1,-.2);ds.rotation.set(-.8,0,.5);o.add(ds);C(o,.03,.03,.8,d,-1.1,1.8,-.2,N,8);
  const b=mesh(sph(.09,10,8),'#ff4040',U);b.position.set(1.3,4.05,-.4);o.add(b);o.userData.b=b;o.position.set(x,0,z);o.scale.setScalar(s);g.add(o);return o}
function ship(g,x,z){const o=new T.Group(),h='#46343f',hi='#8d6a62',d='#2a1f2b';
  const b=mesh(lathe([[1.0,-4.6],[1.55,-4.2],[1.75,-2],[1.75,1.5],[1.45,3.4],[.8,4.9],[0,5.6]],28).rotateZ(-Math.PI/2),h,{hi});o.add(b);
  for(const p of[-3,-1.2,.8,2.4]){const t=mesh(new T.TorusGeometry(p>2?1.63:1.76,.05,6,30).rotateY(Math.PI/2),d,N);t.position.x=p;o.add(t)}
  for(const s of[-1,1]){const f=mesh(new T.ConeGeometry(.9,2.6,4).scale(1,1,.12),d,{hi:h});f.position.set(-3.6,s*2.1,0);f.rotation.z=s>0?.45:Math.PI-.45;o.add(f)}
  C(o,.7,1.1,.9,'#2d2226',-5.0,0,0).rotation.z=Math.PI/2;
  const w=mesh(sph(.62,18,12).scale(1.5,.75,1),'#1a2338',{hi:'#5a7fa0',noOutline:1});w.position.set(3.0,.95,.75);o.add(w);
  for(const [px,py] of [[-1.9,.5],[-.6,-.2],[1.4,.3]]){const p=mesh(new T.CircleGeometry(.24,14),'#241a22',U);p.position.set(px,py,1.77);o.add(p)}
  for(const [px,py,sw,sh,c] of [[-2.4,-.4,.9,.5,'#5c3a3a'],[.3,.7,.7,.4,'#8a5a48'],[2.0,-.3,.6,.7,'#5c3a3a']]){const p=mesh(new T.PlaneGeometry(sw,sh),c,U);p.position.set(px,py,1.76);p.rotation.z=.08;o.add(p)}
  const r=rng(4);for(let i=0;i<7;i++){const p=mesh(new T.BoxGeometry(.5+r(),.06,.4+r()*.4),i%2?h:d,{hi,noOutline:1});p.position.set(-6+r()*11,-1.2,2.4+r()*1.6);p.rotation.set(r(),r()*3,r()*.7);o.add(p)}
  o.position.set(x,1.25,z);o.rotation.set(.05,.22,.24);g.add(o);
  for(const [px,s] of [[-4,2.3],[-1,1.5],[2.2,1.2],[4.4,1.9]]){const m=mesh(sph(1,20,10).scale(s*1.5,s*.42,s*.6),'#7a4330',{hi:'#a3603f',noOutline:1});m.position.set(x+px,-.05,z+1.5);g.add(m)}}
const mk=b=>{const g=new T.Group(),anim=[];b(g,anim);return{g,anim}};
const storm={sky:['#1b0d18','#4b1d22','#96452a','#d98c4c'],ground:['#8f4c30','#4e2624','#1f1018'],hills:[['#8a4430',.1,.06,4],['#5f2d28',.05,.05,8]],part:'dust',shade:'#7a4a6a',shadow:'#2a1318',light:[-.4,.75,.5],key:'#e8b49a',rim:'#ffb066',rimW:.45,rimD:[.75,.25,-.6],fog:'#c9743f',outline:'#1b0d18'};
export const SETS={
 desert:{sky:['#050a1c','#0f2b55','#27788a','#a6e6c4'],ground:['#3d7480','#1e3c58','#0a1430'],planet:{az:.05,el:.285,r:.1},hills:[['#2f6d80',.09,.06,4,1],['#1e4a66',.05,.045,9]],stars:1,part:'mote',shade:'#4a6fae',shadow:'#0c1a35',light:[.5,.75,.5],key:'#d5ecf5',rim:'#7dffd6',rimW:.42,rimD:[-.75,.3,-.55],outline:'#07102a',
  ...mk((g,a)=>{patches(g,26,['#2c5a6c','#1a3450','#3f7f88'],3);craters(g,9,6,'#4b8c94','#19324c');rocks(g,22,5,['#2a5870','#1f4460','#7fd0c0']);const s=station(g,-2.6,-9.5,.85);a.push(t=>s.userData.b.visible=t%1<.5)})},
 storm:{...storm,...mk((g,a)=>{patches(g,26,['#7a3f2b','#5b2c26','#a85c38'],4);rocks(g,26,9,['#5f2d28','#46201f','#b0623c'])})},
 prints:{...storm,...mk((g,a)=>{patches(g,24,['#7a3f2b','#5b2c26','#a05536'],8);rocks(g,18,12,['#5f2d28','#46201f','#b0623c'],2.6);const s=station(g,.4,-24,.95,'#ffe9a8','#7a4438','#4a2628');g.userData.st=s;a.push(t=>s.userData.b.visible=t%1<.5);
   for(let i=0;i<34;i++){const z=2.6-i*.62,x=.12*Math.sin(i*.35)+(i%2?.17:-.17)+(.012*i);for(const [k,c,h] of [[1.22,'#c07a4c',.008],[1,'#2a1318',.0095]]){const m=mesh(new T.CircleGeometry(1,16).rotateX(-Math.PI/2),c,U);m.scale.set(.085*k,1,.12*k);m.position.set(x,h,z-.07);g.add(m);const n=mesh(new T.CircleGeometry(1,14).rotateX(-Math.PI/2),c,U);n.scale.set(.065*k,1,.07*k);n.position.set(x,h,z+.13);g.add(n)}}})},
 ship:{...storm,sky:['#120a18','#3a1a2a','#7d3a30','#c0703f'],bolt:1,...mk((g,a)=>{patches(g,24,['#6d3729','#4e2624','#96502f'],5);rocks(g,16,17,['#54282a','#3a1b1f','#a3583a'],3);ship(g,.2,-7.5)})},
 room:{room:'#0d1526',shade:'#4a5590',shadow:'#090d18',light:[-.5,.6,.65],key:'#c3cfe8',rim:'#ff9a4d',rimW:.4,rimD:[.8,.1,-.45],outline:'#050811',part:'mote',
  ...mk((g,a)=>{B(g,9,.02,8,'#1a2438',0,-.004,0,U);for(let i=-4;i<5;i++)B(g,.03,.004,8,'#0f1728',i,.009,0,U);for(let i=-4;i<5;i++)B(g,9,.004,.03,'#0f1728',0,.009,i,U);
   B(g,9,5,.2,'#25324d',0,2.5,-3);for(const x of[-3,-1.55,1.55,3])B(g,.16,5,.3,'#18223a',x,2.5,-2.95);B(g,9,.2,.4,'#18223a',0,3.3,-2.9);
   const w=mesh(new T.CircleGeometry(.95,34),'#0a2038',U);w.position.set(0,2.15,-2.88);g.add(w);const wr=mesh(new T.TorusGeometry(.98,.1,10,34),'#5d6b8c',N);wr.position.copy(w.position);g.add(wr);const pl=mesh(new T.CircleGeometry(.42,26),'#e28a5a',U);pl.position.set(.3,2.4,-2.87);g.add(pl);const pr=mesh(new T.RingGeometry(.52,.62,34).scale(1.25,.24,1).rotateZ(.35),'#ffd0a0',U);pr.position.set(.3,2.4,-2.86);g.add(pr);
   const r=rng(5);for(let i=0;i<22;i++){const q=r()*6.28,R=r()*.88;const s=mesh(new T.CircleGeometry(.012,6),'#fff',U);s.position.set(Math.cos(q)*R,2.15+Math.sin(q)*R,-2.868);g.add(s)}
   for(const x of[-2.3,2.3]){B(g,1.2,2.2,.4,'#2f3e5e',x,1.1,-2.7);for(let j=0;j<5;j++)for(let i=0;i<4;i++){const l=B(g,.1,.05,.02,['#ff7a3d','#4dffb8','#ffd23d','#3a4a6c'][(i*3+j*5)%4],x-.35+i*.23,.5+j*.33,-2.49,U);const ph=r()*6;a.push(t=>l.visible=Math.sin(t*(2+ph%2)+ph)>-.55)}}
   // desk with radio
   B(g,2.6,.09,.8,'#46587c',0,.86,.72,{});B(g,.12,.86,.6,'#2f3e5e',-1.15,.43,.72);B(g,.12,.86,.6,'#2f3e5e',1.15,.43,.72);
   B(g,.62,.36,.3,'#c2603a',.62,1.08,.72,{});C(g,.012,.012,.8,'#8b93a6',.86,1.6,.66,N,6);const gr=mesh(new T.CircleGeometry(.11,18),'#3a1f1c',U);gr.position.set(.48,1.09,.88);g.add(gr);const led=B(g,.06,.06,.03,'#4dffb8',.78,1.16,.88,U);g.userData.led=led;B(g,.2,.05,.02,'#ffe2b0',.75,1.03,.88,U);
   const mg=C(g,.05,.045,.12,'#e9edf4',-.75,.965,.8,{});})},
 lock:{room:'#0b0d18',shade:'#5a3a6a',shadow:'#07060c',light:[-.4,.7,.55],key:'#d8a8a8',rim:'#ff3b3b',rimW:.55,rimD:[.5,.25,-.8],outline:'#050409',part:'mote',
  ...mk((g,a)=>{B(g,9,.02,12,'#1a1a2c',0,-.004,0,U);for(let i=-5;i<6;i++)B(g,9,.004,.03,'#0d0d18',0,.009,i,U);
   B(g,3.4,5,.3,'#2a2a44',-2.6,2.5,-1);B(g,3.4,5,.3,'#2a2a44',2.6,2.5,-1);B(g,2,2.4,.3,'#2a2a44',0,3.75,-1);
   for(const x of[-1.0,1.0])B(g,.2,2.7,.5,'#e0a23a',x,1.35,-.95);B(g,2.2,.2,.5,'#e0a23a',0,2.65,-.95);for(let i=0;i<8;i++)for(const x of[-1,1]){const s=B(g,.21,.1,.02,'#1a1420',x,.2+i*.33,-.69,U);s.rotation.z=.6}
   B(g,2,3,.1,'#3a0f18',0,1.5,-4.4,U);const glow=B(g,1.4,.1,.1,'#ff5a4d',0,2.35,-4.3,U);
   const d=[-1,1].map(s=>{const p=new T.Group();B(p,.96,2.6,.14,'#5d6b8c',0,1.3,0);B(p,.7,.9,.02,'#3f4b68',0,1.5,.08,U);B(p,.96,.12,.02,'#e0a23a',0,.5,.08,U);p.position.set(s*.48,0,-1);g.add(p);return p});g.userData.door=k=>d.forEach((p,i)=>p.position.x=(i?1:-1)*(.48+k*.98));
   const l=C(g,.12,.12,.14,'#ff3b3b',0,3.0,-.75,U);a.push(t=>l.visible=t%.7<.42)})},
 gate:{...storm,sky:['#120a18','#3a1a2a','#7d3a30','#c0703f'],rimD:[.8,.2,-.4],...mk((g,a)=>{patches(g,18,['#6d3729','#4e2624','#96502f'],5);
   const W='#5b6680',D='#39425c',hw=.34,y0=1.24,y1=1.98; // wall and door are built around a real window opening
   for(const s of[-1,1]){B(g,4,4.4,.3,W,s*2.95,2.2,-1);for(let i=0;i<4;i++)B(g,.05,4.4,.02,D,s*(1.35+i*.8),2.2,-.84,U);B(g,.2,2.75,.44,'#e0a23a',s*.98,1.37,-.92);for(let i=0;i<8;i++){const k=B(g,.205,.1,.02,'#1a1420',s*.98,.2+i*.33,-.69,U);k.rotation.z=.6}
    B(g,.88-hw,y1-y0,.16,'#7b88a6',s*(hw+(.88-hw)/2),(y0+y1)/2,-1)}
   B(g,2.2,1.7,.3,W,0,3.55,-1);B(g,2.16,.2,.44,'#e0a23a',0,2.72,-.92);B(g,1.76,y0,.16,'#7b88a6',0,y0/2,-1);B(g,1.76,2.65-y1,.16,'#7b88a6',0,(2.65+y1)/2,-1);B(g,.03,y0,.02,D,0,y0/2,-.91,U);B(g,1.76,.12,.02,'#e0a23a',0,.62,-.91,U);
   for(const s of[-1,1])B(g,.05,y1-y0+.1,.22,D,s*(hw+.02),(y0+y1)/2,-.98);for(const y of[y0,y1])B(g,hw*2+.09,.05,.22,D,0,y,-.98);
   const inn=B(g,3,3.4,.1,'#ffd9a0',0,1.7,-3.4,U);for(let i=0;i<3;i++)B(g,.05,3,.02,'#d9a765',-.6+i*.6,1.6,-3.33,U);const dk=B(g,2,2,.04,'#0a0d18',0,1.6,-1.25,U);g.userData.light=v=>{dk.visible=!v};
   B(g,.3,.44,.1,'#2a3146',1.42,1.35,-.8,{});const kp=B(g,.2,.12,.02,'#ff4d4d',1.42,1.46,-.74,U);for(let i=0;i<9;i++)B(g,.045,.04,.02,'#c9d2e0',1.36+i%3*.06,1.34-Math.floor(i/3)*.055,-.74,U);a.push(t=>kp.visible=t%.6<.4);
   C(g,.06,.06,.12,'#ff3b3b',1.42,1.72,-.78,U);
   txt3(g,'13',2.45,2.75,-.83,.8);})},
 pit:{room:'#140c12',shade:'#5b3a55',shadow:'#0b0609',light:[-.2,.55,.8],key:'#e0b8a0',rim:'#ffb066',rimW:.35,rimD:[.75,.3,-.5],outline:'#0b0609',part:'mote',
  ...mk((g,a)=>{B(g,7,.02,7,'#2a1a1c',0,-.004,0,U);B(g,7,5,.2,'#3a2527',0,2.5,-2);const w=B(g,2.7,1.15,.05,'#8a4428',0,2.35,-1.88,U);for(const x of[-1.35,-.45,.45,1.35])B(g,.13,1.3,.2,'#241619',x,2.35,-1.85);B(g,2.9,.14,.2,'#241619',0,2.95,-1.85);B(g,2.9,.14,.2,'#241619',0,1.75,-1.85);
   for(const [x,ry,l] of [[-.9,.7,.7],[-.7,-.4,.6],[-1.05,-.1,.5]]){const c=B(g,.02,l,.02,'#ffd9a8',x,2.35,-1.84,U);c.rotation.z=ry}
   B(g,.72,1.35,.18,'#5a3a34',0,1.0,-.42,{});B(g,.74,.16,.7,'#5a3a34',0,.46,-.08,{});B(g,.4,.3,.14,'#5a3a34',0,1.8,-.42,{});C(g,.12,.2,.4,'#241619',0,.2,-.1);
   const sg=new T.Group();for(const s of[-1,1]){const k=B(sg,.07,.8,.03,'#e0a23a',s*.2,1.22,-.31);k.rotation.z=s*.12;const j=B(sg,.07,.5,.03,'#e0a23a',s*.3,.56,.2);j.rotation.set(-1.45,0,s*.3)}B(sg,.13,.1,.05,'#c9d2e0',.17,.58,.12);g.add(sg);sg.visible=false;g.userData.straps=sg;
   for(const s of[-1,1]){B(g,1.0,.9,.9,'#4a2f2c',s*1.45,.45,.1);for(let i=0;i<6;i++)B(g,.09,.05,.02,i%3?'#2a1a1c':'#7a3a2a',s*1.45-.3+i%3*.28,.6+(i>2)*.16,.56,U);const m=B(g,.8,.5,.06,'#1c1a24',s*1.45,1.2,-.1);m.rotation.set(-.2,-s*.3,s*.12)}
   for(const [x,l] of [[-1.9,1.5],[-1.6,.9],[1.7,1.3],[2,.8]]){C(g,.018,.018,l,'#1c1216',x,4.0-l/2,-.6,N,6)}})},
};
