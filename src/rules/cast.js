import {T,mesh,sph} from '/engine.js';
const U={noOutline:1,unlit:1},N={noOutline:1};
function face(ch,{A,eye,H},o={}){const h=ch.head,sk='#c8a288',hi='#e2c2a8';
  A(sph(.2,30,22).scale(.92,1.08,.96),sk,0,0,0,{hi});
  ch.eyes=[-1,1].map(s=>eye(s*.072,.012,o.grin?.05:.042,'#f4f0e8','#16110f',{sy:o.grin?1:.88}));
  if(o.grin)ch.eyes.forEach(e=>e.children[1].scale.setScalar(.45));
  for(const s of[-1,1]){const b=mesh(new T.TorusGeometry(.044,.006,6,12,1.9),'#8d6a63',U);b.position.set(s*.072*H,.008*H,.183*H);b.rotation.z=-2.52;h.add(b)}
  ch.brows=[-1,1].map(s=>{const b=mesh(new T.BoxGeometry(.085,.02,.03),'#5a5048',U);b.position.set(s*.075*H,.072*H,.18*H);b.rotation.set(0,s*.35,-s*.16);h.add(b);return b});
  ch.lids=[-1,1].map(s=>{const l=mesh(new T.SphereGeometry(.05,16,8,0,6.3,0,1.45),sk,{noOutline:1,hi});l.position.set(s*.072*H,.012*H,.172*H);l.scale.set(1,.95,.5);h.add(l);return l});
  A(sph(.03,12,10).scale(.9,1.15,1.2),'#b98a72',0,-.03,.195,{hi:'#e2c2a8',noOutline:1});
  for(const s of[-1,1]){A(sph(.042,10,8).scale(.5,1,.8),sk,s*.186,-.005,0);A(new T.SphereGeometry(.2,14,10,0,6.3,1.1,.75).scale(.97,1.08,.99),'#5d554e',0,0,-.012,{noOutline:1})}
  // front of the face stays clear of the grey side hair
  A(new T.SphereGeometry(.2035,26,14,.35,Math.PI-.7,1.0,1.1).scale(.925,1.08,.965),sk,0,0,0,{noOutline:1,hi});
  if(o.grin){const pt=(a,y,r)=>[Math.sin(a)*r*.93,y,Math.cos(a)*r*Math.sqrt(Math.max(0,1-(y/.216)**2))*.97];
   const n=26;for(let i=0;i<=n;i++){const k=i/n*2-1,a=k*.78,y=-.108+.075*k*k,w=.034*(1-k*k*.72);const m=mesh(sph(1,10,8).scale(.013,w,.008),'#2a0508',U);m.position.set(...pt(a,y,.206));m.rotation.y=a;h.add(m)}
   for(let i=0;i<13;i++){const k=(i/12*2-1)*.9,a=k*.78,y=-.108+.075*k*k,w=.026*(1-k*k*.7);for(const q of[-1,1]){const m=mesh(new T.BoxGeometry(.0195,w*.98,.006),'#efe8d6',U);m.position.set(...pt(a,y+q*w*.53,.212));m.rotation.y=a;h.add(m)}}
   ch.mouth=new T.Group()}
  else{const m=ch.mouth=mesh(sph(.03,14,8).scale(1,.26,.4),'#4a2422',U);m.position.set(0,-.1*H,.186*H);h.add(m)}
  // peaked cap
  const c='#232c40',ch2='#33405c';const cr=mesh(new T.LatheGeometry([[.2,0],[.206,.05],[.25,.12],[.235,.15],[0,.17]].map(q=>new T.Vector2(...q)),28),c,{hi:ch2});cr.position.set(0,.1,-.012);cr.rotation.x=-.12;h.add(cr);
  const bd=mesh(new T.CylinderGeometry(.21,.207,.045,28,1,true),'#11151f',N);bd.position.set(0,.123,-.012);bd.rotation.x=-.12;h.add(bd);
  const br=mesh(new T.CylinderGeometry(.21,.23,.014,24,1,false,-1.15,2.3).scale(1,1,1.32),'#0e1118',{hi:'#3a4252'});br.position.set(0,.112,.01);br.rotation.x=.03;h.add(br);
  const bg=mesh(new T.CircleGeometry(.03,6),'#d6b04a',U);bg.position.set(0,.185,.213);bg.rotation.x=.12;h.add(bg)}
const body=ch=>{const t=ch.m.torso,add=(g,c,x,y,z,o={},r)=>{const k=mesh(g,c,o);k.position.set(x,y,z);if(r)k.rotation.set(...r);t.add(k);return k};
  add(new T.BoxGeometry(.05,.34,.012),'#10141d',0,.27,.14,U,[-.1,0,0]);for(const s of[-1,1])add(new T.BoxGeometry(.075,.03,.012),'#e4e2da',s*.04,.5,.115,U,[-.3,0,s*.5]);
  add(new T.CircleGeometry(.032,6),'#d6b04a',.1,.36,.15,U,[-.1,.3,0]);add(new T.BoxGeometry(.07,.02,.01),'#d9dde6',-.1,.38,.148,U,[-.1,-.3,0]);
  for(const s of['sR','sL']){const p=mesh(new T.CircleGeometry(.04,16),'#d6b04a',U);p.position.set(s=='sR'?-.09:.09,-.02,.0);p.rotation.y=s=='sR'?-1.57:1.57;ch.m[s].add(p)}};
const guard={coat:'#34425f',coatHi:'#48597d',noV:1,pants:'#1d2334',pantsHi:'#2a3247',boot:'#0d0f15',belt:'#0d0f15',buckle:'#b9bcc4',skin:'#c8a288',hi:'#e2c2a8',bulk:1.08,weapon:'none',bodyFn:body};
const blank=(ch,{A,H},o={})=>{const h=ch.head,c='#ded5c6',hi='#f3ecdf';A(sph(.2,34,26).scale(.82,1.22,.9),c,0,.01,0,{hi});A(new T.CylinderGeometry(.05,.062,.16,18),c,0,-.23,-.02,{hi});A(new T.TorusGeometry(.058,.005,6,24).rotateX(Math.PI/2),'#8b8072',0,-.2,-.02,U);
  for(const s of[-1,1])A(sph(.04,16,10).scale(1.05,.62,.2),'#b3a794',s*.066,.035,.17,N,[0,s*.38,0]);A(new T.ConeGeometry(.022,.09,8).scale(1,1,.8),c,0,-.012,.182,{hi,noOutline:1},[-.22,0,0]);
  A(new T.BoxGeometry(.085,.005,.006),'#8b8072',0,-.105,.163,U,[.3,0,0]);
  for(const [x,y,l,r] of [[.075,.14,.07,.6],[.1,.105,.05,-.5],[.06,.1,.04,1.3]])A(new T.BoxGeometry(.004,l,.004),'#5f564b',x,y,.143-.02*(x>.08),U,[-.5,.45,r])};
const suit=ch=>{const t=ch.m.torso;const add=(g,c,x,y,z,r)=>{const k=mesh(g,c,U);k.position.set(x,y,z);k.rotation.set(...r);t.add(k)};const sh=new T.Shape();sh.moveTo(-.07,.17);sh.lineTo(.07,.17);sh.lineTo(0,-.12);add(new T.ShapeGeometry(sh),'#d9d4c8',0,.34,.139,[-.1,0,0]);add(new T.BoxGeometry(.03,.24,.006),'#7a1420',0,.37,.143,[-.1,0,0])};
export const CAST={
 guard:{...guard,headFn:(c,k)=>face(c,k)},
 grin:{...guard,headFn:(c,k)=>face(c,k,{grin:1})},
 man:{s:1.2,coat:'#23242d',coatHi:'#393b48',noV:1,pants:'#1b1c24',pantsHi:'#2b2d38',boot:'#08080c',belt:'#08080c',buckle:'#23242d',skin:'#ded5c6',hi:'#f3ecdf',bulk:.92,weapon:'none',headFn:blank,bodyFn:suit},
};
