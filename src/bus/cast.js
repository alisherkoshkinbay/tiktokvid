// Cast of THE LAST BUS. Same rig and cel shading as KEK; nobody here carries a weapon.
import {T,V,Char,mesh,sph,rng} from '../engine.js';
const N={noOutline:1},NU={noOutline:1,unlit:1};
const lathe=(p,s=22)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),s);
// red school backpack, worn by the boy or lying on the road
export function pack(){const g=new T.Group(),R=['#d8303a',{hi:'#f25a5c'}];const b=mesh(new T.CapsuleGeometry(.145,.16,6,14).scale(1,1,.72),...R);g.add(b);const p=mesh(new T.CapsuleGeometry(.09,.06,5,12).scale(1.1,.9,.6),'#b3212e',{hi:'#d8303a'});p.position.set(0,-.08,.085);g.add(p);
  const z=mesh(new T.TorusGeometry(.105,.008,5,14,Math.PI),'#ffd25e',NU);z.position.set(0,.05,.104);g.add(z);const h=mesh(new T.TorusGeometry(.04,.012,6,12,Math.PI),'#7d1722');h.position.set(0,.22,0);g.add(h);const k=mesh(sph(.028,10,8),'#ffd25e');k.position.set(.1,-.02,.13);g.add(k);return g}
const cap=(A,col,hi,t=1.15,x=-.34)=>{A(new T.SphereGeometry(.213,26,12,0,6.3,0,t),col,0,.004,-.014,{hi},[x,0,0]);A(new T.SphereGeometry(.212,26,14,Math.PI*.97,Math.PI*1.06,.3,2.0),col,0,0,-.012,{hi})};
// round black face: r eye size, pu pupil size, brow angle (null = none), mouth
const face=(o,extra)=>(ch,{A,H})=>{const h=ch.head;A(sph(.2,30,22),o.skin||'#0b0910',0,0,0,{hi:'#1d1928'});ch.eyes=[];
  for(const s of[-1,1]){const x=s*.077,y=.005,r=o.r||.055,e=new T.Group();const z=Math.sqrt(.04-x*x-y*y);e.position.set(x*H,y*H,z*H);e.lookAt(x*2.2*H,y,z*2.2*H+.12);h.add(e);
    const w=mesh(sph(r*H,20,14).scale(1,1,.3),o.white||'#fbf4e6',NU);e.add(w);const p=mesh(sph((o.pu||.025)*H,14,10).scale(1,1,.35),o.pc||'#0b0910',NU);p.position.set(-x*.1,-.003,r*.25*H);e.add(p);let b=null;
    if(o.brow!=null){b=mesh(new T.BoxGeometry(.105*H,.021*H,.03*H),o.bc||'#fbf4e6',NU);b.position.set(0,.068*H,.02);b.rotation.z=o.brow*s;e.add(b)}ch.eyes.push({e,w,p,b,s})}
  const m=ch.mouth=mesh(sph(.03*H,16,12).scale(1,1,.35),'#fbf4e6',NU);m.position.set(0,-.095*H,.172*H);m.rotation.x=.45;m.scale.set(.9,.16,1);h.add(m);
  // f: {look:[x,y], blink, brow, open, wide}
  ch.face=f=>{for(const q of ch.eyes){const k=f.wide||1;q.w.scale.set(k,k*(1-.94*(f.blink||0)),1);q.p.visible=(f.blink||0)<.5;q.p.scale.setScalar(f.pup||1);q.p.position.set((-q.s*.0077+(f.look?f.look[0]*.026:0))*H,(-.003+(f.look?f.look[1]*.024:0))*H,(o.r||.055)*.25*H);if(q.b){q.b.rotation.z=(f.brow??o.brow)*q.s;q.b.position.y=(.068+(f.up||0)*.018)*H}}
    m.scale.set(.9-.15*(f.open||0),.16+1.5*(f.open||0),1)};
  extra&&extra(ch,A,h,H)};
const tuft=(A,h,H,col,hi,n=9,seed=3)=>{const r=rng(seed);for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.3;const k=mesh(new T.ConeGeometry(.05*H,(.1+r()*.07)*H,7).translate(0,-.035*H,0),col,{hi});k.position.set(Math.sin(a)*.17*H,.15*H,Math.cos(a)*.145*H);k.rotation.set(-.4*Math.cos(a),0,.45*Math.sin(a)+.25);h.add(k)}
  for(let j=0;j<4;j++)for(let i=0;i<5+j%2;i++){const n=5+j%2,a=(i-(n-1)/2)*.42,b=.35-j*.52;const d=V(Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)).normalize();const k=mesh(new T.ConeGeometry(.062*H,(.13+r()*.05)*H,7).translate(0,.03*H,0),col,{hi});k.position.copy(d).multiplyScalar(.2*H);k.quaternion.setFromUnitVectors(V(0,1,0),d.clone().add(V(0,.1,-.55)).normalize());h.add(k)}};
const hat=(A,brim,r,ht,col,band,y=.1)=>{A(new T.CylinderGeometry(brim,brim,.022,28),col,0,y,0);A(new T.CylinderGeometry(r*1.06,r,ht,24),col,0,y+ht/2,0);if(band)A(new T.CylinderGeometry(r*1.02,r*1.02,.045,24),band,0,y+.035,0,N)};
const base={weapon:'none',boot:'#1b1a2c',belt:'#23203a',buckle:'#8f93b4'};
export {face,cap,tuft,base};
export const CAST={
  boy:{...base,s:.9,coat:'#f0a42c',coatHi:'#ffcb5e',noV:1,skirt:.24,flare:.21,jag:.02,pants:'#2d3f78',pantsHi:'#43589c',boot:'#d8303a',belt:'#c97f1c',buckle:'#ffe09a',
    headFn:face({r:.06,pu:.027,brow:-.16},(ch,A,h,H)=>{cap(A,'#4a2f6b','#6a4a92');tuft(A,h,H,'#4a2f6b','#6a4a92');const c=mesh(new T.TorusGeometry(.13,.05,10,24).rotateX(Math.PI/2),'#d98d1f',{hi:'#f0a42c'});c.position.set(0,-.2,-.02);h.add(c)}),
    bodyFn:ch=>{const p=ch.pack=pack();p.position.set(0,.27,-.2);p.rotation.y=Math.PI;ch.m.torso.add(p);ch.straps=[];for(const s of[-1,1]){const k=mesh(new T.TorusGeometry(.12,.017,6,14,Math.PI).rotateY(Math.PI/2),'#b3212e',N);k.position.set(s*.105,.32,-.01);k.scale.set(1,1.3,1.25);ch.m.torso.add(k);ch.straps.push(k)}for(let i=0;i<3;i++){const b=mesh(sph(.017,8,6),'#fff2cf',NU);b.position.set(0,.14+i*.11,.125+.012*i);ch.m.torso.add(b)}}},
  gran:{...base,s:.92,coat:'#7a4a8c',coatHi:'#9d69ae',trim:'#e9d3f0',skirt:.7,flare:.27,jag:.02,skirtCol:'#5b3a72',pants:'#5b3a72',belt:'#5b3a72',
    headFn:face({r:.05,pu:.024,brow:-.22,bc:'#e6e3f0'},(ch,A,h,H)=>{cap(A,'#dcd9ea','#ffffff',1.05,-.42);A(sph(.095,16,12),'#dcd9ea',0,.235,-.06,{hi:'#fff'});for(const s of[-1,1]){const g=mesh(new T.TorusGeometry(.066,.007,6,22),'#ffd25e',NU);const x=s*.079;g.position.set(x,.004,.205);g.rotation.y=s*.36;h.add(g)}const b=mesh(new T.CylinderGeometry(.005,.005,.03,5).rotateZ(1.57),'#ffd25e',NU);b.position.set(0,.01,.224);h.add(b);
      const sh=mesh(new T.TorusGeometry(.15,.075,10,22).rotateX(Math.PI/2),'#c25a7a',{hi:'#de7f9a'});sh.position.set(0,-.23,-.02);h.add(sh)})},
  suit:{...base,s:1.06,coat:'#3c4468',coatHi:'#566090',trim:'#f0ead8',skirt:.36,flare:.22,jag:.02,pants:'#2a3050',pantsHi:'#3c4468',headFn:face({r:.058,pu:.012},(ch,A)=>{hat(A,.29,.175,.28,'#23263f','#b3212e',.11);A(new T.ConeGeometry(.03,.26,4),'#b3212e',0,-.36,.16,N,[Math.PI-.15,0,0])})},
  sailor:{...base,s:1,coat:'#e8eef5',coatHi:'#fff',trim:'#3a62b0',skirt:.24,flare:.2,jag:.02,pants:'#3a62b0',pantsHi:'#557fd0',belt:'#3a62b0',headFn:face({r:.058,pu:.012},(ch,A)=>{cap(A,'#8a4a30','#a8603f',1.0,-.4);A(new T.CylinderGeometry(.24,.2,.1,24),'#e8eef5',0,.19,-.02,{hi:'#fff'},[-.12,0,.1]);A(new T.CylinderGeometry(.205,.205,.05,24),'#3a62b0',0,.135,-.02,N,[-.12,0,.1])})},
  worker:{...base,s:1.05,bulk:1.12,coat:'#e8702a',coatHi:'#ff934a',trim:'#fff27a',skirt:.24,flare:.2,jag:.02,pants:'#3d4a55',pantsHi:'#566675',headFn:face({r:.058,pu:.012},(ch,A)=>{A(new T.SphereGeometry(.235,26,12,0,6.3,0,1.5),'#ffc62e',0,.04,-.01,{hi:'#ffe278'},[-.12,0,0]);A(new T.CylinderGeometry(.27,.27,.02,26),'#ffc62e',0,.075,.02,{hi:'#ffe278'},[-.12,0,0]);A(new T.BoxGeometry(.05,.05,.4),'#e0a31c',0,.265,-.01,N)})},
  bride:{...base,s:.98,coat:'#f3f0fa',coatHi:'#fff',noV:1,skirt:.8,flare:.32,jag:.05,pants:'#f3f0fa',belt:'#cfd2ea',headFn:face({r:.058,pu:.012},(ch,A)=>{cap(A,'#2a2440','#423a60',1.05,-.4);A(new T.CylinderGeometry(.2,.42,.62,24,1,true,Math.PI*.62,Math.PI*.76*1.0),'#dfe3f7',0,-.09,-.03,{hi:'#fff'});for(let i=0;i<7;i++)A(sph(.034,10,8),i%2?'#f2a7bd':'#fff',Math.sin((i-3)*.36)*.18,.165,Math.cos((i-3)*.36)*.13)})},
  straw:{...base,s:1,coat:'#3f7a5a',coatHi:'#5a9c76',trim:'#e6d6a8',skirt:.4,flare:.23,jag:.03,pants:'#54452f',pantsHi:'#6f5d42',headFn:face({r:.058,pu:.012},(ch,A)=>{A(new T.ConeGeometry(.4,.22,26),'#d9b264',0,.2,0,{hi:'#f2d592'});for(let i=0;i<7;i++)A(new T.ConeGeometry(.035,.26-.02*Math.abs(i-3),7),'#e6e3f0',(i-3)*.045,-.2,.14-.01*Math.abs(i-3),{hi:'#fff'},[Math.PI,0,0])})},
  driver:{...base,s:1.16,bulk:1.05,coat:'#232a52',coatHi:'#364080',trim:'#ffd25e',skirt:.4,flare:.23,jag:.02,pants:'#1a1f40',buckle:'#ffd25e',
    headFn:face({r:.047,pu:.011,white:'#fff7d0'},(ch,A,h)=>{A(new T.CylinderGeometry(.255,.2,.11,26),'#232a52',0,.18,-.01,{hi:'#364080'},[-.05,0,0]);A(new T.CylinderGeometry(.206,.206,.055,26),'#11152e',0,.115,-.005,N);A(new T.CylinderGeometry(.17,.17,.018,22,1,false,-1.35,2.7),'#11152e',0,.095,.1,{},[.22,0,0]);A(sph(.032,12,8).scale(1,1,.5),'#ffd25e',0,.17,.225);
      // the grin is only switched on in the last shot
      const g=ch.grin=new T.Group();const W=.115;for(let i=0;i<9;i++){const u=(i-4)/4,x=u*W,y=-.105+.045*u*u,z=Math.sqrt(.0408-x*x-y*y);const t=mesh(new T.BoxGeometry(.0235,.05-.018*u*u,.012),'#fff7d0',NU);t.position.set(x,y,z);t.rotation.set(.45,u*.55,-u*.35);g.add(t)}h.add(g);g.visible=false})},
  medic:{...base,s:1.02,coat:'#eef3fa',coatHi:'#fff',noV:1,skirt:.24,flare:.2,jag:.02,pants:'#2f7f86',pantsHi:'#4aa3a8',belt:'#2f7f86',headFn:face({r:.052,pu:.024,brow:-.18},(ch,A)=>{cap(A,'#2f7f86','#4aa3a8',1.15,-.25);const c=(w,h)=>A(new T.BoxGeometry(w,h,.02),'#d8303a',0,.16,.165,NU,[-.55,0,0]);c(.075,.022);c(.022,.075)}),
    bodyFn:ch=>{for(const [w,h] of[[.11,.034],[.034,.11]]){const k=mesh(new T.BoxGeometry(w,h,.02),'#d8303a',NU);k.position.set(.0,.36,.135);ch.m.torso.add(k)}}},
};
export class Actor extends Char{constructor(c){super(c);this.m.hR.geometry.scale(1.45,1.45,1.45)}}
