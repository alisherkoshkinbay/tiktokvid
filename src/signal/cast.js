import {T,V,mesh,sph} from '/engine.js';
const U={noOutline:1,unlit:1};
// ---- faces and suits ----
function face(ch,{A,eye,H},o={}){const h=ch.head,sk='#d79b74',hi='#efbd97';
  A(sph(.2,30,22).scale(.93,1.06,.96),sk,0,0,0,{hi});
  const e=[-1,1].map(s=>{const g=eye(s*.072,.012,.042,'#f7f4ee','#2a1c16',{sy:.86});return g});ch.eyes=e;
  ch.brows=[-1,1].map(s=>{const b=mesh(new T.BoxGeometry(.085,.022,.03),'#3a2419',U);b.position.set(s*.075*H,.072*H,.178*H);b.rotation.set(0,s*.35,s*(o.worry??-.16));h.add(b);return b});
  ch.lids=[-1,1].map(s=>{const l=mesh(new T.SphereGeometry(.05,16,8,0,6.3,0,1.45),sk,{noOutline:1,hi});l.position.set(s*.072*H,.012*H,.172*H);l.scale.set(1,.95,.5);h.add(l);return l});
  A(sph(.028,12,10).scale(.85,1.1,1.2),'#c98a63',0,-.03,.195,{hi:'#f2c4a0',noOutline:1});
  for(const s of[-1,1])A(sph(.04,10,8).scale(.5,1,.8),sk,s*.186,-.005,0,{});
  const m=ch.mouth=mesh(sph(.03,14,8).scale(1,.28,.4),'#5a2a25',U);m.position.set(0,-.1*H,.172*H);h.add(m);
  // stubble
  const st=mesh(new T.SphereGeometry(.2035,26,10,.5,Math.PI-1.0,2.02,.62).scale(.93,1.06,.96),'#a8765a',{noOutline:1});h.add(st);st.scale.setScalar(H);
  m.position.z=.186*H;
  const hc='#3a2419',hh='#5b3a28';A(new T.SphereGeometry(.214,26,12,0,6.3,0,1.2),hc,0,.012,-.022,{hi:hh},[-.42,0,0]);
  for(let i=0;i<7;i++){const a=(i-3)*.36;const n=mesh(new T.ConeGeometry(.045,.13,6),hc,{hi:hh});n.position.set(Math.sin(a)*.13*H,.19*H,(.05+Math.cos(a)*.08)*H);n.rotation.set(1.1,0,-a*.7+.35);n.scale.setScalar(H);h.add(n)}}
function helmet(ch,{H},o={}){const h=ch.head,c=o.col||'#e3e7ee',R=.31;
  const s=mesh(new T.SphereGeometry(R,34,22,0,6.2832,0,1.98).rotateX(-Math.PI/2),c,{hi:o.hi||'#ffffff'});h.add(s);
  const z=-R*Math.cos(1.98),r=R*Math.sin(1.98);const rim=mesh(new T.TorusGeometry(r,.022,10,40),o.rim||'#ff7a3d',{});rim.position.z=z;h.add(rim);
  const inn=mesh(new T.SphereGeometry(R*.96,30,18,0,6.2832,0,1.9).rotateX(-Math.PI/2),'#16203a',{noOutline:1});h.add(inn);
  if(o.dark){const g=mesh(new T.SphereGeometry(R*.985,30,14,0,6.2832,0,1.17).rotateX(Math.PI/2),o.dark,{noOutline:1,hi:o.darkHi||o.dark});h.add(g)}
  else{const g=new T.Mesh(new T.SphereGeometry(R*.985,30,14,0,6.2832,0,1.17).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:'#8fe6ff',transparent:true,opacity:.1,depthWrite:false}));g.renderOrder=5;h.add(g)}
  for(const [p,l,w] of [[2.2,.75,.02],[2.02,.3,.012]]){const a=mesh(new T.TorusGeometry(.235,w*.5,6,14,l),'#ffffff',U);a.rotation.z=p;a.position.z=.175;h.add(a)}
  for(const q of[-1,1]){const e=mesh(new T.CylinderGeometry(.07,.07,.05,16).rotateZ(Math.PI/2),'#8b93a6');e.position.set(q*.305,0,-.03);h.add(e)}
  const lp=ch.lamp=mesh(new T.CylinderGeometry(.035,.045,.07,12).rotateX(Math.PI/2),'#8b93a6');lp.position.set(.2,.25,.06);h.add(lp);const lb=mesh(sph(.032,12,8),o.lampOff?'#444':'#fff6d0',U);lb.position.set(.2,.25,.1);h.add(lb);
  const nk=mesh(new T.TorusGeometry(.17,.045,10,28).rotateX(Math.PI/2),'#8b93a6');nk.position.set(0,-.245,-.01);h.add(nk)}
const suitBody=(a='#ff7a3d',tag)=>ch=>{const t=ch.m.torso,b=ch.cfg.bulk;const add=(g,c,x,y,z,o={})=>{const k=mesh(g,c,o);k.position.set(x,y,z);t.add(k);return k};
  add(new T.BoxGeometry(.4,.46,.2),'#b9c0cd',0,.3,-.2*b);add(new T.CylinderGeometry(.06,.06,.4,12),'#8b93a6',-.13,.3,-.31*b);add(new T.CylinderGeometry(.06,.06,.4,12),'#8b93a6',.13,.3,-.31*b);
  add(new T.BoxGeometry(.19,.12,.07),'#8b93a6',0,.22,.12*b);for(const [x,c] of [[-.055,'#ff4d4d'],[0,'#ffd23d'],[.055,'#4dffb8']])add(sph(.014,8,6),c,x,.235,.12*b+.04,U);
  add(new T.BoxGeometry(.11,.045,.02),'#26304a',.09,.39,.135*b,{noOutline:1});
  for(const s of['faR','faL','shR','shL']){const r=mesh(new T.CylinderGeometry(s[0]=='f'?.082*b:.092*b,s[0]=='f'?.09*b:.1*b,.12,14),a,{noOutline:1});r.position.y=.5;ch.m[s].add(r)}};
const suit={coat:'#dfe3ea',coatHi:'#ffffff',noV:1,pants:'#dfe3ea',pantsHi:'#ffffff',boot:'#7b8396',belt:'#8b93a6',buckle:'#8b93a6',skin:'#5b6478',hi:'#7d879d',bulk:1.22,weapon:'none',pads:'#eef1f6'};
export const CAST={
 cole:{...suit,headFn:(c,k)=>{face(c,k);helmet(c,k)},bodyFn:suitBody()},
 crew:{coat:'#2f6f8f',coatHi:'#3f8fb4',noV:1,pants:'#2b3a55',pantsHi:'#3b4d6e',boot:'#1d2433',belt:'#1d2433',skin:'#d79b74',hi:'#efbd97',weapon:'none',headFn:(c,k)=>face(c,k),
  bodyFn:ch=>{const t=ch.m.torso;const p=mesh(new T.CircleGeometry(.036,18),'#ff7a3d',U);p.position.set(.09,.38,.137);p.rotation.x=-.1;t.add(p);const z=mesh(new T.BoxGeometry(.012,.4,.01),'#1d2433',U);z.position.set(0,.24,.128);z.rotation.x=-.12;t.add(z);const n=mesh(new T.TorusGeometry(.075,.022,8,20).rotateX(Math.PI/2),'#2f6f8f');n.position.y=.53;t.add(n)}},
 dead:{...suit,coat:'#a8927c',coatHi:'#c4ad93',pants:'#a08a75',pantsHi:'#bda58c',pads:'#b39c84',boot:'#5f5248',skin:'#6a5b50',hi:'#85735f',headFn:(c,k)=>helmet(c,k,{col:'#b39c84',hi:'#cdb79d',rim:'#8a4a2c',dark:'#1c1a24',darkHi:'#5f5550',lampOff:1}),bodyFn:suitBody('#8a4a2c')},
 other:{...suit,headFn:(c,k)=>helmet(c,k,{dark:'#05060c',darkHi:'#ff3b3b'}),bodyFn:suitBody()},
};
