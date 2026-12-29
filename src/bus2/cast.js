// Same people as in the first version, rebuilt with cloth, wool, leather, glossy eyes and real folds.
import {T,V,rng,Char,ss,mesh} from '../engine.js';import {CAST as C0,pack as pack0} from '../bus/cast.js';import {mat,relief,RoundedBoxGeometry,mergeGeometries,lathe,boxUV} from './pbr.js';
const hex=c=>'#'+c.getHexString();
const cloth=new Set(['uaR','uaL','faR','faL','sR','sL','eR','eL','thR','thL','kR','kL','shR','shL','torso','skirt']);
function conv(root,pick){const L=[];root.traverse(m=>m.isMesh&&L.push(m));for(const m of L){if(m.userData.ol){m.parent.remove(m);continue}const q=m.material.uniforms;if(!q)continue;const col=hex(q.c.value),un=q.unlit.value>.5;if(m.geometry.type=='BoxGeometry'){const p=m.geometry.parameters;m.geometry=new RoundedBoxGeometry(p.width,p.height,p.depth,3,Math.min(p.width,p.height,p.depth)*.45)}
    m.material=pick(m,col,un);m.castShadow=!m.material.transparent;m.receiveShadow=true;m.frustumCulled=false}}
const dens=(r0,r1,bul,amp,seed)=>{const p=[];const n=18;for(let i=0;i<=n;i++){const y=i/n;let r=r0+(r1-r0)*y;if(bul)r*=.9+.17*Math.pow(Math.abs(Math.sin(Math.PI*bul*y)),.55);p.push([r,y])}const g=lathe(p,30);if(amp){const q=g.attributes.position,N=g.attributes.normal;const R=rng(seed);const a=R()*6,b=R()*6;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),t=Math.atan2(z,x);const k=amp*(Math.sin(y*16+Math.sin(t*2+a)*2.2)+.6*Math.sin(y*29+t*2+b))*(.35+.65*Math.max(1-Math.abs(y-.95)*2.4,1-Math.abs(y-.05)*2.4,0));q.setXYZ(i,x+N.getX(i)*k,y,z+N.getZ(i)*k)}g.computeVertexNormals()}return g};
const FAB={boy:'nylon',worker:'nylon',sailor:'cloth',medic:'cloth'};
export function pack(){const g=pack0();conv(g,(m,c)=>c=='#ffd25e'?mat('metal','#e0b050',{metal:1,rough:.4}):mat('nylon',c=='#d8303a'?'#b4121c':c,{rough:.8,lim:.12}));return g}
const over={medic:{...C0.medic,skirt:0},boy:{...C0.boy,skirt:0,coat:'#e08a12',chains:[{at:'head',off:[-.1,-.2,-.1],n:9,len:.62,r:.055,tp:.12,col:'#a01a22',dir:[-.4,-.1,-1],stiff:.25,g:4},{at:'head',off:[-.05,-.2,-.11],n:7,len:.45,r:.05,tp:.12,col:'#a01a22',dir:[-.1,-.2,-1],stiff:.25,g:4.6}]}};
const curl=(len,r,b)=>{const p=[V(0,0,0),V(0,len*.4,b*.15),V(0,len*.75,b*.5),V(0,len,b)];const c=new T.CatmullRomCurve3(p);const g=new T.TubeGeometry(c,6,r,6,false),q=g.attributes.position;for(let i=0;i<=6;i++){const o=c.getPointAt(i/6),k=(1-i/6)**.7;for(let j=0;j<=6;j++){const n=i*7+j;q.setXYZ(n,o.x+(q.getX(n)-o.x)*k,o.y+(q.getY(n)-o.y)*k,o.z+(q.getZ(n)-o.z)*k)}}g.computeVertexNormals();return g};
export class Actor extends Char{constructor(name){super(over[name]||C0[name]);const c=this.cfg,m=this.m,b=c.bulk,fab=FAB[name]||'cloth',puf=name=='boy'||name=='worker';this.name=name;
    // smooth, continuous sleeves and trousers instead of ball joints
    const tw=1.45,R0=.066*b*tw,R1=.055*b*tw,R2=.052*b*tw;m.uaR.geometry=dens(R0,R1,puf?3:0,.0045,1);m.uaL.geometry=dens(R0,R1,puf?3:0,.0045,2);m.faR.geometry=dens(R1,R2,puf?3:0,.0045,3);m.faL.geometry=dens(R1,R2,puf?3:0,.0045,4);
    m.sR.geometry=m.sL.geometry=new T.SphereGeometry(R0*.985,26,18);m.eR.geometry=m.eL.geometry=new T.SphereGeometry(R1*.99,22,16);m.thR.geometry=dens((name=='boy'?.09:.108)*b,.094*b,0,.005,5);m.thL.geometry=dens((name=='boy'?.09:.108)*b,.094*b,0,.005,6);m.kR.geometry=m.kL.geometry=new T.SphereGeometry(.0935*b,22,16);m.shR.geometry=dens(.094*b,.074*b,0,.006,7);m.shL.geometry=dens(.094*b,.074*b,0,.006,8);
    {const P=[[0,-.06],[.125,-.05],[.135,.02],[.138,.1],[.15,.2],[.168,.3],[.182,.39],[.172,.46],[.125,.52],[.075,.56],[.055,.62],[0,.63]],P2=name=='boy'?[[.17,-.2],[.222,-.21],[.232,-.16],[.222,-.06],[.205,.06],[.194,.18],[.188,.3],[.186,.39],[.172,.46],[.125,.52],[.075,.56],[.055,.62],[0,.63]]:P,cv=new T.CatmullRomCurve3(P2.map(p=>V(p[0]*(p[1]<.5?b:1),p[1],0)),false,'centripetal'),q=cv.getPoints(64).map(v=>[Math.max(0,v.x)*(puf&&v.y>-.17&&v.y<.5?.95+.11*Math.pow(Math.abs(Math.sin(v.y*Math.PI*9.5)),.5):1),v.y]);m.torso.geometry=relief(lathe(q,48),.012,9).scale(1,1,name=='boy'?.88:.76)}
    if(name=='boy'){m.belt.geometry=m.belt.geometry.clone().scale(.6,1,.6);m.belt.children.forEach(k=>k.visible=!!k.userData.ol)}
    // mittens
    {const a=new T.SphereGeometry(.075*b,22,16).scale(.92,1.25,.7).translate(0,.05*b,0),t=new T.SphereGeometry(.03*b,14,10).scale(1,1.7,1).rotateZ(-.6).translate(.07*b,.035*b,.01),cf=new T.TorusGeometry(.066*b,.016*b,8,20).rotateX(Math.PI/2).translate(0,-.03*b,0);m.hR.geometry=m.hL.geometry=mergeGeometries([a,t,cf].map(g=>g.toNonIndexed()))}
    if(name=='boy'){// a head of hair, lock by lock
      const h=this.head;const kill=[];h.children.forEach(k=>k.isMesh&&k.geometry.type=='ConeGeometry'&&kill.push(k));kill.forEach(k=>h.remove(k));const r=rng(12),gs=[];for(let i=0;i<330;i++){const u=(i+.5)/330,ph=Math.acos(1-u*1.28),th=i*2.39996;let d=V(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th)).applyAxisAngle(V(1,0,0),-.5);if(d.z>.62&&d.y<.42)continue;const L=.085+r()*.075,g=curl(L,.0115+r()*.008,.03+r()*.05);const up=d.clone().multiplyScalar(.75).add(V((r()-.5)*.7+.15,.45,-.35+(r()-.5)*.6+(d.z>.4?.55:0))).normalize();const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),up);g.applyQuaternion(q).translate(d.x*.2,d.y*.2+.002,d.z*.2);gs.push(g)}
      const k=mesh(mergeGeometries(gs),'#33204a');h.add(k);this.hair=k}
    conv(this.g,(q,col,un)=>{const key=Object.keys(m).find(k=>m[k]===q);
      if(q===this.hair)return mat('hair','#3a2352',{rough:.85,rep:[3,1],lim:.1});
      if(key=='hR'||key=='hL')return mat('leather','#17151c',{rough:.75,noSnow:1});
      if(key=='btR'||key=='btL'||key=='fR'||key=='fL')return mat('leather',name=='boy'?'#8e1a1e':'#1a1618',{rough:.6,rep:2,lim:.2});
      if(key=='belt'&&name=='boy')return mat('nylon','#c9780c',{rough:.95,nrm:.8});if(key=='belt')return mat('leather',col,{rough:.6,rep:4});
      if(key&&cloth.has(key))return fab=='nylon'&&!/^(th|k[RL]|sh)/.test(key)?mat('nylon',col,{rough:.95,rep:1.5,nrm:.8,sheen:.3}):mat('cloth',col,{rough:1,rep:[2,2],nrm:.9,sheen:.45});
      if(this.head.getObjectById(q.id)){
        if(col=='#0b0910'&&un)return mat(null,'#050407',{rough:.08,clearcoat:1,ccr:.03,noSnow:1});
        if(['#0b0910'].includes(col))return mat('skin','#0d0b10',{rough:.82,noSnow:1,rep:2});
        if(q===this.mouth)return mat(null,'#efe4d2',{rough:.5,noSnow:1});
        if(un&&(col=='#fbf4e6'||col=='#fff7d0'||col=='#e6e3f0')){if(q.geometry.type=='SphereGeometry')return mat(null,name=='driver'?'#fff0b0':'#f4ecdc',{rough:.16,clearcoat:1,ccr:.04,noSnow:1,emis:name=='driver'?'#ffdf80':'#fff0d8',ei:name=='driver'?.8:.16});return name=='driver'?mat(null,'#efe6c4',{rough:.25,clearcoat:.8,noSnow:1,emis:'#ffe9a0',ei:.3}):mat('knit','#d9cdb8',{rep:2,noSnow:1})}
        if(col=='#ffd25e')return mat('metal','#d9a43a',{metal:1,rough:.35,noSnow:1});if(col=='#ffc62e'||col=='#e0a31c')return mat('leather','#e0a010',{rough:.45,nrm:.3,clearcoat:.6});if(col=='#d9b264')return mat('cloth','#c99a48',{rep:3,rough:1});
        if(name=='suit'&&q.geometry.type=='CylinderGeometry')return mat('cloth',col,{rep:2,sheen:.6,rough:.8});if(name=='driver')return mat(col=='#11152e'?'leather':'cloth',col=='#11152e'?'#0a0c18':'#1c2450',{rep:2,rough:col=='#11152e'?.4:1});
        if(name=='straw'||name=='sailor'&&col=='#8a4a30')return mat('hair',col,{rep:3});return mat('knit',name=='boy'?'#a01a22':col,{rep:[5,2.5],lim:.05})}
      if(this.pack&&this.pack.getObjectById(q.id)||this.straps&&this.straps.includes(q))return col=='#ffd25e'?mat('metal','#e0b050',{metal:1,rough:.4}):mat('nylon',col=='#d8303a'?'#b4121c':'#7d0f18',{rough:.8,lim:.12});
      if(this.ch.some(h=>h.ms.includes(q)))return mat('knit','#a01a22',{rep:[4,1]});
      return un?mat('leather',col,{rough:.4,nrm:.3}):mat('cloth',col,{rep:2})});
    for(const h of this.ch)for(const k of h.ms){k.geometry=k.geometry.clone().scale(1.35,1.06,.42)}
    this.eyes.forEach(e=>{const g=e.w.geometry;})}
  update(st,t,dt,reset){const J=super.update(st,t,dt,reset);for(const s of['R','L']){this.m['h'+s].quaternion.copy(this.m['fa'+s].quaternion);if(s=='R')this.m.hR.rotateY(Math.PI)}
    // flat scarf: keep every link's wide side facing the wind
    for(const h of this.ch)h.ms.forEach((k,i)=>{const d=V(0,1,0).applyQuaternion(k.quaternion),x=V().crossVectors(d,V(.25,1,.1)).normalize(),z=V().crossVectors(x,d).normalize();k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(z,d,x.clone().negate()))});return J}}
export const NAMES=Object.keys(C0);
