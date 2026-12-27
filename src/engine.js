import * as T from '/three/three.module.js';
export {T};
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const Y=V(0,1,0);

// ---------- materials ----------
export const G={light:{value:V(.5,.8,.6).normalize()},shade:{value:new T.Color('#5a4a80')},res:{value:new T.Vector2(1080,1920)},
  outline:{value:new T.Color('#f3e2c4')},flat:{value:0},flatCol:{value:new T.Color('#000')},shadow:{value:new T.Color('#222')},key:{value:new T.Color('#fff')},rim:{value:new T.Color('#000')},rimD:{value:V(-.7,.2,-.6).normalize()},rimW:{value:0},px:{value:3.2}};
const cache={};
export function toon(col,o={}){
  const key=col+JSON.stringify(o); if(cache[key])return cache[key];
  return cache[key]=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{c:{value:new T.Color(col)},unlit:{value:o.unlit?1:0},hi:{value:new T.Color(o.hi||col)},light:G.light,shade:G.shade,flat_:G.flat,flatCol:G.flatCol,key:G.key,rim:G.rim,rimD:G.rimD,rimW:G.rimW},
    vertexShader:`varying vec3 n;varying vec3 w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`uniform vec3 c,hi,light,shade,flatCol,key,rim,rimD;uniform float unlit,flat_,rimW;varying vec3 n;varying vec3 w;
     void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float d=dot(N,light)+.08*sin(w.y*9.+w.x*5.)*sin(w.z*7.+w.x*6.);
     vec3 k=d<.08?c*shade:c; if(d>.72)k=hi; k*=key; if(rimW>0.&&dot(N,rimD)>1.-rimW)k=rim*(.45+.55*c); if(unlit>.5)k=c; k=mix(k,flatCol,flat_);
     gl_FragColor=vec4(k,1.);}`});
}
T.ColorManagement.enabled=false;
export const outlineMat=new T.ShaderMaterial({side:T.BackSide,uniforms:{o:G.outline,res:G.res,px:G.px},
  vertexShader:`uniform vec2 res;uniform float px;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);
   vec4 p=projectionMatrix*v;vec2 d=(projectionMatrix*vec4(n,0.)).xy;float l=length(d*res);if(l>1e-5)d=d*res/l;
   float s=px*clamp(6./-v.z,.55,1.7)*res.y/1920.;
   p.xy+=d*s*2./res*p.w;p.z+=.0006*p.w;gl_Position=p;}`,
  fragmentShader:`uniform vec3 o;void main(){gl_FragColor=vec4(o,1.);}`});
export const shadowMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{o:G.shadow,light:G.light},
  vertexShader:`uniform vec3 light;void main(){vec4 p=modelMatrix*vec4(position,1.);float h=max(p.y,0.);p.xz-=light.xz/max(light.y,.35)*h;p.y=.012;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform vec3 o;void main(){gl_FragColor=vec4(o,1.);}`});

export const isOutline=[];
export function mesh(geo,col,o={}){
  const m=new T.Mesh(geo,toon(col,o));
  if(!o.noOutline){const h=new T.Mesh(geo,outlineMat);h.userData.ol=1;isOutline.push(h);m.add(h);}
  m.frustumCulled=false;m.children.forEach(c=>c.frustumCulled=false);
  return m;
}
export const sph=(r,w=24,h=18)=>new T.SphereGeometry(r,w,h);
const taper=(r0,r1,seg=14)=>{ // rounded limb along +y 0..1 handled with separate joint spheres
  const g=new T.CylinderGeometry(r1,r0,1,seg,1,false);g.translate(0,.5,0);return g;};
const lathe=(pts,seg=20)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg);

// ---------- poses ----------
// hip offset, lean/side/twist, feet, right hand & sword dir (chest frame: right,up,fwd), left hand, two=grip blend, head pitch/yaw, fall, y
const base={hip:[0,-.03,0],lean:.04,side:0,tw:0,fl:[.13,0,.04],fr:[-.13,0,-.04],hr:[.12,-.5,.08],sw:[.25,-.9,.35],hl:[-.12,-.5,.06],two:0,head:[0,0],fall:0,y:0};
export const mk=(o,b=base)=>({...b,...o});
export const P={};
P.stand=mk({});
P.guard=mk({hip:[0,-.17,0],lean:.12,tw:-.25,fl:[.12,0,.38],fr:[-.14,0,-.32],hr:[-.1,-.2,.36],sw:[-.1,.85,.5],two:1,head:[0,.2]});
P.low=mk({hip:[0,-.24,0],lean:.25,tw:.35,fl:[.14,0,.42],fr:[-.16,0,-.4],hr:[.16,-.4,.12],sw:[.3,-.35,-.85],two:.0,hl:[-.1,-.2,.36],head:[-.1,-.3]});
P.high=mk({hip:[0,-.14,-.05],lean:-.06,tw:.1,fl:[.12,0,.36],fr:[-.14,0,-.34],hr:[0,.42,.12],sw:[.1,.55,-.75],two:1});
P.cut=mk({hip:[0,-.3,.18],lean:.42,tw:-.2,fl:[.12,0,.55],fr:[-.14,0,-.42],hr:[-.1,-.34,.42],sw:[-.1,-.35,.9],two:1,head:[-.2,.1]});
P.sideL=mk({hip:[0,-.24,0],lean:.15,tw:-.9,fl:[.13,0,.42],fr:[-.16,0,-.36],hr:[-.22,-.05,.32],sw:[-.95,.2,-.2],two:1,head:[0,.8]});
P.sideR=mk({hip:[0,-.26,.12],lean:.22,tw:.7,fl:[.13,0,.5],fr:[-.16,0,-.42],hr:[.38,-.05,.3],sw:[.75,.05,.6],two:0,hl:[-.35,-.15,-.1],head:[0,-.6]});
P.block=mk({hip:[0,-.24,-.08],lean:-.05,tw:-.1,fl:[.13,0,.34],fr:[-.16,0,-.42],hr:[.18,.2,.36],sw:[-.8,.45,.25],two:.0,hl:[-.3,.22,.36],head:[.1,.1]});
P.clash=mk({hip:[0,-.2,.12],lean:.2,tw:-.15,fl:[.12,0,.46],fr:[-.14,0,-.42],hr:[-.06,-.08,.42],sw:[-.12,.8,.62],two:1});
P.thrust=mk({hip:[0,-.28,.22],lean:.3,tw:.45,fl:[.12,0,.58],fr:[-.14,0,-.48],hr:[.12,-.1,.5],sw:[-.3,.02,.95],two:0,hl:[-.3,-.3,-.15],head:[0,-.4]});
P.leap=mk({hip:[0,.05,0],lean:.1,tw:.1,fl:[.12,.42,.26],fr:[-.14,.3,-.42],hr:[0,.46,.05],sw:[.05,.5,-.8],two:1,head:[.25,0]});
P.crouch=mk({hip:[0,-.48,.05],lean:.45,tw:.5,fl:[.16,0,.42],fr:[-.16,0,-.46],hr:[.3,-.3,.1],sw:[.5,-.1,-.8],hl:[-.15,-.3,.3],head:[-.3,-.5]});
P.kneel=mk({hip:[0,-.46,-.02],lean:.34,tw:0,fl:[.14,0,.32],fr:[-.12,.05,-.5],hr:[.1,-.3,.34],sw:[-.1,-.95,.15],hl:[-.12,-.36,.3],head:[.35,0]});
P.kneel2=mk({hip:[0,-.5,-.05],lean:.12,fl:[.13,.05,-.5],fr:[-.13,.05,-.5],hr:[.16,-.42,.2],sw:[.9,-.12,.3],hl:[-.18,-.44,.2],head:[.25,0]});
P.hit=mk({hip:[0,-.12,-.12],lean:-.35,tw:.3,fl:[.14,0,.3],fr:[-.16,0,-.3],hr:[.45,-.05,.05],sw:[.7,.5,-.3],hl:[-.45,.05,.1],head:[-.4,.2]});
P.dead=mk({hip:[0,-.05,0],lean:-.05,fl:[.2,0,.05],fr:[-.22,.05,-.02],hr:[.45,.1,.05],sw:[.9,.3,.1],hl:[-.5,-.1,.02],head:[-.1,.5],fall:-1.5,y:.16});
P.carry=mk({hr:[.16,-.18,.22],sw:[.25,.9,-.25],hl:[-.14,-.5,.04]});      // club/spear upright
P.look=mk({hr:[-.02,-.02,.34],sw:[-.95,.28,.1],two:0,hl:[-.14,-.5,.04],head:[.1,.15],tw:-.1});
export function mixP(a,b,k){const o={};for(const q in base){const x=a[q],y=b[q];o[q]=Array.isArray(x)?x.map((v,i)=>lerp(v,y[i],k)):lerp(x,y,k)}return o}
export function walk(p,ph,amp=1){const s=Math.sin(ph),c=Math.cos(ph);const st=.3*amp;
  return {...p,hip:[p.hip[0],p.hip[1]-.02+Math.abs(c)*.03*amp,p.hip[2]],tw:p.tw+s*.12*amp,
   fl:[.09,Math.max(0,c)*.13*amp,s*st],fr:[-.09,Math.max(0,-c)*.13*amp,-s*st],
   hl:[p.hl[0],p.hl[1],p.hl[2]-s*.16*amp],hr:[p.hr[0],p.hr[1],p.hr[2]+s*.07*amp]}}

// keyframes: [t,pose,x,z,yawDeg,over]
const eases={io:x=>x*x*(3-2*x),out:x=>1-(1-x)**3,in:x=>x*x*x,lin:x=>x};
export function track(ks){return t=>{let i=0;while(i<ks.length-1&&ks[i+1][0]<=t)i++;
  const a=ks[i],b=ks[Math.min(i+1,ks.length-1)];const f=k=>({...(typeof k[1]=='string'?P[k[1]]:k[1]),...(k[5]||{})});
  let k=b===a?0:clamp((t-a[0])/(b[0]-a[0]));k=eases[b[6]||'io'](k);
  const p=mixP(f(a),f(b),k);const st={p,x:lerp(a[2],b[2],k),z:lerp(a[3],b[3],k),yaw:lerp(a[4],b[4],k)*Math.PI/180};
  // breathing
  st.p.hip=[p.hip[0],p.hip[1]+Math.sin(t*3)*.008,p.hip[2]];return st}}

// ---------- rig ----------
function ik(a,b,l1,l2,pole){const d=b.clone().sub(a);let L=d.length();const m=(l1+l2)*.999;if(L>m){b=a.clone().addScaledVector(d,m/L);L=m}
  d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));
  const q=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  return [a.clone().addScaledVector(d,x).addScaledVector(q,h),b]}
export function solve(cfg,st){let p=st.p;const bw=cfg.bulk||1;
  // long robes: keep standing stances upright so the legs stay under the coat
  if(cfg.skirt>.6){const q=ss(-.44,-.36,p.hip[1]);const a=1-.62*q,b=1-.5*q;p={...p,hip:[p.hip[0],p.hip[1]*a,p.hip[2]*b],fl:[p.fl[0],p.fl[1],p.fl[2]*b],fr:[p.fr[0],p.fr[1],p.fr[2]*b]}}
  const Pv=V(p.hip[0],.92+p.hip[1],p.hip[2]);
  const up=V(Math.sin(p.side),Math.cos(p.lean),Math.sin(p.lean)).normalize();
  const f0=V(Math.sin(p.tw),0,Math.cos(p.tw));const right=V().crossVectors(f0,up).normalize();const f=V().crossVectors(up,right).normalize();
  const C=Pv.clone().addScaledVector(up,.45),N=C.clone().addScaledVector(up,.13);
  const hf=f.clone().applyAxisAngle(up,p.head[1]).applyAxisAngle(right,-p.head[0]);
  const hr0=V().crossVectors(hf,up).normalize(),hu=V().crossVectors(hr0,hf).normalize();
  const H=N.clone().addScaledVector(up,.06).addScaledVector(hu,.17*(cfg.head||1));
  const fr=(v,o)=>o.clone().addScaledVector(right,v[0]).addScaledVector(up,v[1]).addScaledVector(f,v[2]);
  const SR=C.clone().addScaledVector(right,.2*bw),SL=C.clone().addScaledVector(right,-.2*bw);
  const pr=right.clone().multiplyScalar(.6).add(V(0,-1,0)).addScaledVector(f,-.35),pl=right.clone().multiplyScalar(-.6).add(V(0,-1,0)).addScaledVector(f,-.35);
  const [ER,WR]=ik(SR,fr(p.hr,C),.29,.29,pr);
  const dir=fr(p.sw,V()).normalize();
  const grip=WR.clone().addScaledVector(dir,-.13);
  const [EL,WL]=ik(SL,fr(p.hl,C).lerp(grip,p.two),.29,.29,pl);
  const pf=V(Math.sin(p.tw*.4),0,Math.cos(p.tw*.4)),r1=V(-pf.z,0,pf.x);
  const HR=Pv.clone().addScaledVector(r1,.1*bw),HL=Pv.clone().addScaledVector(r1,-.1*bw);
  const fL=V(...p.fl).add(V(0,.08,0)),fR=V(...p.fr).add(V(0,.08,0));
  const [KR,AR]=ik(HR,fR,.45,.45,pf.clone().addScaledVector(r1,.25)),[KL,AL]=ik(HL,fL,.45,.45,pf.clone().addScaledVector(r1,-.25));
  const o={Pv,C,N,H,SR,SL,ER,EL,WR,WL,HR,HL,KR,KL,AR,AL};
  const M=new T.Matrix4().makeTranslation(st.x,p.y,st.z).multiply(new T.Matrix4().makeRotationY(st.yaw)).multiply(new T.Matrix4().makeRotationX(p.fall)).multiply(new T.Matrix4().makeScale(cfg.s,cfg.s,cfg.s));
  const D={up,right,f,hf,hu,hr:hr0,dir,pf};
  for(const k in o)o[k].applyMatrix4(M);for(const k in D){D[k]=D[k].clone().transformDirection(M)}
  o.D=D;o.tip=o.WR.clone().addScaledVector(D.dir,(cfg.wl||1)*cfg.s);o.mid=o.WR.clone().addScaledVector(D.dir,(cfg.wl||1)*cfg.s*.35);return o}

const q=new T.Quaternion();
function limb(m,a,b,s=1){const d=b.clone().sub(a),L=d.length()||1e-4;m.position.copy(a);m.quaternion.setFromUnitVectors(Y,d.divideScalar(L));m.scale.set(s,L,s)}
function basis(m,o,right,up,fwd,s){m.matrixAutoUpdate=true;m.position.copy(o);m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right.clone().negate(),up,fwd));m.scale.setScalar(s)}

function jag(geo,amp,seed){const r=rng(seed),p=geo.attributes.position;const n=geo.parameters.radialSegments+1;let mn=1e9;for(let i=0;i<p.count;i++)mn=Math.min(mn,p.getY(i));
  const off=[...Array(n)].map((_,i)=>(i%2?1:.1)*r()*amp);off[n-1]=off[0];
  for(let i=0;i<p.count;i++)if(p.getY(i)<mn+1e-4)p.setY(i,p.getY(i)+off[i%n]);geo.computeVertexNormals();return geo}

export class Char{
  constructor(cfg){this.cfg=cfg={s:1,skin:'#0b0910',hi:'#1d1928',bulk:1,head:1,...cfg};const g=this.g=new T.Group(),b=cfg.bulk,m=this.m={};
    const add=(k,geo,col,o)=>{m[k]=mesh(geo,col,o||{});g.add(m[k])};
    const sk=[cfg.skin,{hi:cfg.hi}];
    const sl=cfg.coat?[cfg.coat,{hi:cfg.coatHi}]:sk, pt=[cfg.pants,{hi:cfg.pantsHi}];
    const tw=cfg.coat?1.45:1;
    add('uaR',taper(.062*b*tw,.052*b*tw),...sl);add('uaL',m.uaR.geometry,...sl);
    add('faR',taper(.05*b*tw,.04*b*(cfg.coat?2:1)),...sl);add('faL',m.faR.geometry,...sl);
    add('sR',sph(.075*b*tw),...sl);add('sL',m.sR.geometry,...sl);add('eR',sph(.052*b*tw),...sl);add('eL',m.eR.geometry,...sl);
    add('hR',sph(.056*b),...sk);add('hL',m.hR.geometry,...sk);
    if(cfg.wrap){add('wR',taper(.052*b,.05*b),cfg.wrap);add('wL',m.wR.geometry,cfg.wrap)}
    add('thR',taper(.105*b,.105*b),...pt);add('thL',m.thR.geometry,...pt);add('kR',sph(.105*b),...pt);add('kL',m.kR.geometry,...pt);
    add('shR',taper(.1*b,.066*b),...pt);add('shL',m.shR.geometry,...pt);
    add('btR',taper(.066*b,.074*b),cfg.boot);add('btL',m.btR.geometry,cfg.boot);
    const ft=sph(1,16,10);ft.scale(.062,.05,.13);ft.translate(0,-.03,.05);add('fR',ft,cfg.boot);add('fL',ft,cfg.boot);
    // torso
    const w=b;add('torso',lathe([[0,-.06],[.125*w,-.05],[.13*w,.02],[.12*w,.14],[.155*w,.28],[.19*w,.4],[.17*w,.48],[.08,.55],[.055,.62],[0,.63]]).scale(1,1,.72),...(cfg.coat?sl:sk));
    if(cfg.coat&&!cfg.noV){ // V collar
      for(const s of[-1,1]){const c=new T.CylinderGeometry(.018,.018,.5,8);const k=mesh(c,cfg.trim||'#efe0bf',{noOutline:1});k.position.set(s*.075*b,.3,.118*b);k.rotation.set(-.12,0,-s*.32);k.scale.set(1,1,.6);m.torso.add(k)}
    } else if(cfg.scars&&!cfg.coat){for(const [x,y,r,l] of [[0,.33,.75,.3],[.05,.2,-.5,.14],[-.08,.2,.3,.12]]){const k=mesh(new T.CylinderGeometry(.006,.006,l,6),'#a8434f',{noOutline:1,unlit:1});k.position.set(x,y,.105+ (y>.3?.012:-.006));k.rotation.z=r;k.rotation.x=-.12;m.torso.add(k)}
      const st=mesh(new T.TorusGeometry(.15,.022,8,28),cfg.sash,{});st.scale.set(1,2.1,.8);}
    add('belt',new T.TorusGeometry(.13*b,.034*b,10,26).rotateX(Math.PI/2).scale(1,1.25,.8),cfg.belt);
    const bk=mesh(sph(.045*b,12,8),cfg.buckle||'#e2a93a');bk.position.set(0,0,.125*b);bk.scale.z=.5;m.belt.add(bk);
    if(cfg.skirt){const L=cfg.skirt;const r1=cfg.flare||.24;add('skirt',jag(new T.CylinderGeometry(.125*b,r1*b,L,26,9,true).translate(0,-L/2,0),cfg.jag??.12,cfg.seed||3),cfg.skirtCol||cfg.coat,{hi:cfg.coatHi});
      this.sk0=m.skirt.geometry.attributes.position.array.slice()}
    if(cfg.fur){const gg=new T.Group();const r=rng(5);for(let i=0;i<30;i++){const a=i/30*6.283*3;const k=mesh(new T.ConeGeometry(.06,.24,6).translate(0,.1,0),i%3?cfg.fur:cfg.fur2);k.position.set(Math.cos(a)*.15*b,.46-Math.floor(i/10)*.035,Math.sin(a)*.12*b);k.rotation.set(0,-a,0);k.rotateZ(-1.9-r()*.4);gg.add(k)}m.torso.add(gg)}
    if(cfg.pads){for(const s of['sR','sL']){const k=mesh(new T.SphereGeometry(.13*b,14,8,0,6.3,0,1.5),cfg.pads);k.scale.y=.8;k.position.y=.0;m[s].add(k)}}
    // head
    this.head=new T.Group();g.add(this.head);this.buildHead();
    if(cfg.bodyFn)cfg.bodyFn(this);
    // weapon
    this.w=new T.Group();g.add(this.w);this.buildWeapon();
    // chains
    this.ch=[];for(const c of cfg.chains||[]){const ms=[];for(let i=0;i<c.n;i++){const k=mesh(taper(c.r*(1-i/c.n*(c.tp??.8)),c.r*(1-(i+1)/c.n*(c.tp??.8)),7),c.col);g.add(k);ms.push(k)}this.ch.push({c,ms,pt:null})}
  }
  buildHead(){const h=this.head,c=this.cfg,H=c.head;const A=(geo,col,x,y,z,o={},rot)=>{const k=mesh(geo,col,o);k.position.set(x*H,y*H,z*H);k.scale.setScalar(H);if(rot)k.rotation.set(...rot);(o.to||h).add(k);return k};
    const eye=(x,y,r,col,pu,o={})=>{const z=Math.sqrt(Math.max(0,.2*.2-x*x-y*y));const e=new T.Group();e.position.set(x*H,y*H,z*H);e.lookAt(x*2.2*H,y*2.2*H,z*2.2*H+.12);h.add(e);
      const a=mesh(sph(r*H,20,14).scale(o.sx||1,o.sy||1,.3),col,{noOutline:1,unlit:1});e.add(a);if(pu){const b=mesh(sph(r*.45*H,14,10).scale(1,1,.3),pu,{noOutline:1,unlit:1});b.position.set(-x*.12,-.004,r*.24*H);e.add(b)}
      if(o.ring){const b=mesh(sph(r*1.5*H,20,12).scale(o.sx||1,(o.sy||1)*1.1,.2),o.ring,{noOutline:1,unlit:1});b.position.z=-.006;e.add(b);if(o.rot)b.rotation.z=o.rot}
      if(o.rot)a.rotation.z=o.rot;return e};
    const brow=(e,s,ang,col,y=.045)=>{const b=mesh(new T.BoxGeometry(.105*H,.02*H,.03*H),col,{noOutline:1,unlit:1});b.position.set(0,y*H,.018);b.rotation.z=ang*s;e.add(b);
      return b};
    if(c.headFn)return c.headFn(this,{A,eye,brow,H});
    const k=c.kind;
    if(k=='hero'||k=='kid'){
      A(sph(.2,30,22),c.skin,0,0,0,{hi:c.hi});
      const e1=eye(-.075,.01,.052,'#fbf4e6','#0b0910'),e2=eye(.075,.01,.052,'#fbf4e6','#0b0910');
      const ang=k=='kid'?.32:-.38;brow(e1,-1,-ang,'#fbf4e6',.056);brow(e2,1,-ang,'#fbf4e6',.056);
      if(c.scar){for(const [y,z] of [[.09,.17],[.04,.187],[-.02,.19],[-.075,.175]]){const s=mesh(new T.CylinderGeometry(.008*H,.008*H,.062*H,6),'#c23440',{noOutline:1,unlit:1});const x=-.088;const zz=Math.sqrt(.2*.2-x*x-y*y)+.012;s.position.set(x*H,y*H,zz*H);s.rotation.x=-y*3;s.rotation.z=.12;h.add(s)}}
      const m=mesh(new T.BoxGeometry(.05,.009,.02),'#fbf4e6',{noOutline:1,unlit:1});m.position.set(.01*H,-.095*H,.176*H);h.add(m);
      // hair cap + bangs
      const hair='#322c5a',hh='#4a4382';A(new T.SphereGeometry(.212,26,12,0,6.3,0,1.12),hair,0,.004,-.012,{hi:hh},[-.32,0,0]);
      const r=rng(4);for(let i=0;i<7;i++){const a=(i-3)*.37;const n=mesh(new T.ConeGeometry(.042*H,(.08+r()*.07)*H,7).translate(0,-.05*H,0),hair,{hi:hh});n.position.set(Math.sin(a)*.17*H,.125*H,Math.cos(a)*.155*H);n.rotation.set(-.35*Math.cos(a),0,.35*Math.sin(a)+(r()-.5)*.3);h.add(n)}
      for(const s of[-1,1]){const n=mesh(new T.ConeGeometry(.034*H,.24*H,7).translate(0,-.1*H,0),hair,{hi:hh});n.position.set(s*.19*H,.08*H,.02*H);n.rotation.z=s*.08;h.add(n)}
      if(c.band)A(new T.TorusGeometry(.198,.014,8,30).rotateX(Math.PI/2),c.band,0,.085,-.005,{},[-.22,0,0]);
    }
    if(k=='father'){A(sph(.2,30,22),c.skin,0,0,0,{hi:c.hi});const e1=eye(-.075,.01,.05,'#fbf4e6','#0b0910'),e2=eye(.075,.01,.05,'#fbf4e6','#0b0910');brow(e1,-1,.3,'#fbf4e6',.055);brow(e2,1,.3,'#fbf4e6',.055);
      for(const s of[-1,1]){A(new T.ConeGeometry(.02,.13,6),'#e8dcc8',s*.05,-.095,.18,{},[0,0,s*2])}
      this.hat(h,H,'#3f6f8f','#8a4f2a')}
    if(k=='eagle'){A(sph(.205,30,22),'#2b2d42',0,0,0,{hi:'#3d415e'});eye(-.08,.03,.042,'#ffc62e','#0b0910',{ring:'#0b0910'});eye(.08,.03,.042,'#ffc62e','#0b0910',{ring:'#0b0910'});
      const b=mesh(new T.ConeGeometry(.062*H,.2*H,10).rotateX(Math.PI/2),'#f0b429',{hi:'#ffd766'});b.position.set(0,-.035*H,.25*H);b.rotation.x=.35;h.add(b);
      for(let i=0;i<7;i++){const n=mesh(new T.ConeGeometry(.034*H,.26*H,5).scale(1,1,.4),i%2?'#efe6d2':'#5b4632');const a=(i-3)*.3;n.position.set(Math.sin(a)*.16*H,(.2+.05*Math.cos(a))*H,-.08*H);n.rotation.set(-.7,0,-a*.9);h.add(n)}
      }
    if(k=='wolf'){A(sph(.205,30,22),'#8d95aa',0,0,0,{hi:'#aab3c7'});const o={ring:'#14101c',sy:.55,sx:1.15};eye(-.085,.03,.042,'#ff4a36',null,{...o,rot:-.45});eye(.085,.03,.042,'#ff4a36',null,{...o,rot:.45});
      const s=mesh(new T.CylinderGeometry(.05*H,.1*H,.18*H,12).rotateX(Math.PI/2),'#dfe4ee');s.position.set(0,-.055*H,.22*H);h.add(s);const n=mesh(sph(.032*H,12,8),'#14101c',{noOutline:1});n.position.set(0,-.02*H,.315*H);h.add(n);
      for(const q of[-1,1]){A(new T.ConeGeometry(.07,.2,6),'#6f778e',q*.13,.21,-.02,{},[0,0,-q*.25]);A(new T.ConeGeometry(.036,.12,6),'#d99aa0',q*.128,.195,.03,{noOutline:1},[0,0,-q*.25]);
       const t=mesh(new T.ConeGeometry(.014*H,.06*H,6),'#fff',{noOutline:1,unlit:1});t.position.set(q*.04*H,-.125*H,.275*H);t.rotation.x=Math.PI;h.add(t);
       for(let i=0;i<4;i++){const f=mesh(new T.ConeGeometry(.045*H,.16*H,6),i%2?'#6f778e':'#dfe4ee');f.position.set(q*(.175+.01*i)*H,(-.02-.045*i)*H,(-.03-.02*i)*H);f.rotation.z=-q*(2.1+i*.15);h.add(f)}}}
    if(k=='khan'){A(sph(.196,30,22),c.skin,0,0,0,{hi:c.hi});
      const e1=eye(-.075,.005,.045,'#fbf4e6','#0b0910',{sy:.7}),e2=eye(.075,.005,.045,'#fbf4e6','#0b0910',{sy:.7});brow(e1,-1,-.3,'#f1ede6',.05);brow(e2,1,-.3,'#f1ede6',.05);
      for(const s of[-1,1]){A(new T.ConeGeometry(.026,.15,7),'#dcd9e4',s*.055,-.085,.178,{},[0,0,s*2.1]);for(let i=0;i<3;i++)A(new T.ConeGeometry(.045,.2,7),'#c9c6d6',s*(.185-.01*i),.0-.05*i,-.04-.03*i,{},[Math.PI,0,-s*.1])}this.mask=[];for(const s of[-1,1]){const gp=new T.Group();h.add(gp);this.mask.push(gp);
        const half=mesh(new T.SphereGeometry(.214*H,18,20,s<0?-0.0:Math.PI/2,Math.PI/2+.0,.25,2.35).rotateY(0),'#e0a531',{hi:'#ffdc7a'});gp.add(half);
        const x=s*.08,y=.01,z=Math.sqrt(.214**2-x*x-y*y);const e=new T.Group();e.position.set(x*H,y*H,z*H);e.lookAt(x*3,y,z*3);gp.add(e);
        const a=mesh(sph(.062*H,18,10).scale(1.1,.6,.25),'#170f1c',{noOutline:1,unlit:1});a.rotation.z=s*.42;e.add(a);const g2=mesh(sph(.03*H,12,8).scale(1.5,.6,.3),'#ff7a2a',{noOutline:1,unlit:1});g2.rotation.z=s*.42;g2.position.z=.012;e.add(g2);
        for(let i=0;i<2;i++){const l=mesh(new T.BoxGeometry(.012*H,.05*H,.02),'#170f1c',{noOutline:1,unlit:1});l.position.set(s*(.018+i*.032)*H,-.105*H,(.188-i*.008)*H);gp.add(l)}
        const l=mesh(new T.TorusGeometry(.05*H,.007*H,6,14,3.6),'#9c4a1c',{noOutline:1,unlit:1});l.position.set(s*.075*H,.09*H,.172*H);l.rotation.set(-.45,s*.4,s>0?0:-.5);gp.add(l)}
      const hm=this.helm=new T.Group();h.add(hm);const d=mesh(lathe([[.226,0],[.222,.06],[.18,.15],[.09,.24],[.03,.3],[.014,.42],[0,.44]],22),'#c9ccd8',{hi:'#fff'});d.position.y=.07*H;d.scale.setScalar(H);hm.add(d);
      const f=mesh(new T.TorusGeometry(.215,.045,9,26).rotateX(Math.PI/2),'#5b2f22',{hi:'#7a4431'});f.position.y=.085*H;f.scale.setScalar(H);hm.add(f);
      const g3=mesh(sph(.03,10,8),'#e0a531');g3.position.y=.5*H;hm.add(g3);const pl=mesh(new T.ConeGeometry(.05,.22,8),'#b3262e');pl.position.set(0,.6*H,0);hm.add(pl);hm.rotation.x=-.12}
  }
  hat(h,H,cloth,fur){const d=mesh(lathe([[.215,0],[.2,.1],[.12,.2],[0,.25]],22),cloth);d.position.y=.06*H;d.scale.setScalar(H);h.add(d);
    const f=mesh(new T.TorusGeometry(.2,.055,9,26).rotateX(Math.PI/2),fur);f.position.y=.09*H;f.scale.setScalar(H);h.add(f);
    for(const s of[-1,1]){const k=mesh(sph(.075,12,10).scale(.6,1.7,1),fur);k.position.set(s*.195*H,-.05*H,-.03*H);h.add(k)}}
  buildWeapon(){const c=this.cfg,w=this.w,L=c.wl||1;if(c.weapon=='none')return;
    if(c.weapon=='spear'){const s=mesh(new T.CylinderGeometry(.018,.018,1.9,8),'#7b4a2b');s.position.y=.0;w.add(s);const sh=new T.Shape();sh.moveTo(-.05,0);sh.quadraticCurveTo(-.09,.2,0,.46);sh.quadraticCurveTo(.09,.2,.05,0);const b=mesh(new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:false}),'#e8edf6',{hi:'#fff'});b.position.y=.95;w.add(b);
      const t=mesh(new T.ConeGeometry(.055,.2,8),'#b3262e');t.position.y=.87;w.add(t);return}
    if(c.weapon=='club'){const s=mesh(new T.CylinderGeometry(.035,.028,.75,10),'#5a3a26');s.position.y=.2;w.add(s);const b=mesh(lathe([[0,0],[.06,.02],[.105,.25],[.125,.5],[.09,.62],[0,.65]],14),'#4a4e5e',{hi:'#6b7086'});b.position.y=.5;w.add(b);
      for(let j=0;j<4;j++)for(let i=0;i<6;i++){const a=i/6*6.283+j*.5;const k=mesh(new T.ConeGeometry(.024,.09,6),'#e6e9f2');const r=.085+.012*j;k.position.set(Math.cos(a)*r,.62+j*.13,Math.sin(a)*r);k.quaternion.setFromUnitVectors(Y,V(Math.cos(a),0,Math.sin(a)));w.add(k)}return}
    const sh=new T.Shape(),n=14,cv=.13*L,W=.026;const pt=[],pb=[];for(let i=0;i<=n;i++){const t=i/n;const x=cv*t*t,wd=W*(t>.86?(1-t)/.14:1);pt.push([x+wd,t*L]);pb.push([x-wd*(t>.86?.2:1),t*L])}
    sh.moveTo(...pt[0]);pt.slice(1).forEach(p=>sh.lineTo(...p));pb.reverse().forEach(p=>sh.lineTo(...p));
    const b=mesh(new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:false}).translate(0,.05,-.006),'#dfe6f2',{hi:'#fff'});w.add(b);
    const g=mesh(new T.BoxGeometry(.17,.024,.045),'#e2a93a');g.position.y=.045;w.add(g);const h=mesh(new T.CylinderGeometry(.02,.022,.26,8),c.grip||'#8c2230');h.position.y=-.1;w.add(h);const po=mesh(sph(.03,10,8),'#e2a93a');po.position.y=-.24;w.add(po)}
  update(st,t,dt,reset){const c=this.cfg,m=this.m,s=c.s,J=this.J=solve(c,st),D=J.D;
    limb(m.uaR,J.SR,J.ER,s);limb(m.uaL,J.SL,J.EL,s);limb(m.faR,J.ER,J.WR,s);limb(m.faL,J.EL,J.WL,s);
    for(const [k,j] of [['sR','SR'],['sL','SL'],['eR','ER'],['eL','EL'],['hR','WR'],['hL','WL'],['kR','KR'],['kL','KL']]){m[k].position.copy(J[j]);m[k].scale.setScalar(s)}
    if(c.pads)for(const k of['sR','sL'])m[k].quaternion.copy(m.torso.quaternion);
    if(m.wR){limb(m.wR,J.ER.clone().lerp(J.WR,.3),J.ER.clone().lerp(J.WR,.88),s);limb(m.wL,J.EL.clone().lerp(J.WL,.3),J.EL.clone().lerp(J.WL,.88),s)}
    limb(m.thR,J.HR,J.KR,s);limb(m.thL,J.HL,J.KL,s);limb(m.shR,J.KR,J.AR,s);limb(m.shL,J.KL,J.AL,s);
    for(const q of['R','L']){const K=J['K'+q],A=J['A'+q];limb(m['bt'+q],A,A.clone().lerp(K,.42),s);const f=m['f'+q];f.position.copy(A);const r=V().crossVectors(D.pf,D.up).normalize();const u=st.p.fall?V().crossVectors(r,D.pf).normalize():Y;f.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(u,D.pf).normalize(),u,D.pf));f.scale.setScalar(s)}
    basis(m.torso,J.Pv,D.right,D.up,D.f,s);basis(m.belt,J.Pv.clone().addScaledVector(D.up,.03*s),D.right,D.up,D.f,s);
    if(m.skirt){const mid=J.KR.clone().add(J.KL).multiplyScalar(.5);const ax=J.Pv.clone().sub(mid);ax.addScaledVector(st.p.fall?D.up:Y,(c.coat?1.6:.9)*s).normalize();
      const f=D.pf.clone().addScaledVector(ax,-D.pf.dot(ax)).normalize(),r=V().crossVectors(f,ax).normalize();
      const sp=Math.abs(J.KR.clone().sub(J.KL).dot(f))/s;basis(m.skirt,J.Pv.clone().addScaledVector(D.up,.02*s),r,ax,f,s);
      const g=m.skirt.geometry.attributes.position,L=c.skirt;
      const rel=(j)=>J[j].clone().sub(J.Pv).dot(f)/s;const fr=c.coat?Math.max(0,Math.max(rel('KR'),rel('KL'))+.15*c.bulk-.2):0,bk=c.coat?Math.max(0,-Math.min(rel('KR'),rel('KL'),rel('AR')*.7,rel('AL')*.7)-.05):0,rr=(c.flare||.24)*c.bulk;const v=this.pv?J.Pv.clone().sub(this.pv).divideScalar(Math.max(dt,.001)):V();this.pv=J.Pv.clone();const vf=clamp(v.dot(f),-3,3)*.05;
      for(let i=0;i<g.count;i++){const x=this.sk0[i*3],y=this.sk0[i*3+1],z=this.sk0[i*3+2],k=-y/L;const a=Math.atan2(z,x);const fl=1+k*.06*Math.sin(a*5+t*5);const q=clamp(z/rr/(.55+.45*k),-1,1),ex=q>0?Math.sqrt(q)*(fr+.07)*Math.min(1,-y/.13):-Math.sqrt(-q)*bk*k;g.setXYZ(i,x*fl*(c.coat?lerp(1,Math.max(1.06,.25*c.bulk/(.125*c.bulk+(rr-.125*c.bulk)*k)),Math.min(1,-y/.1)):1),y,ex+z*fl*(1+k*sp*(c.coat?.2:1.5))-vf*k*k+k*k*.03*Math.sin(t*4+a))}
      g.needsUpdate=true;m.skirt.geometry.computeVertexNormals()}
    basis(this.head,J.H,D.hr,D.hu,D.hf,s);
    const cr=V().crossVectors(D.dir,D.right);const e=cr.lengthSq()<.01?D.f.clone():cr;const z=V().crossVectors(e.normalize(),D.dir).normalize();const x=V().crossVectors(D.dir,z).normalize();
    const edge=st.p.sw[2]>0||c.weapon!='sword'?1:1;this.w.position.copy(J.WR);this.w.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x.multiplyScalar(edge),D.dir,V().crossVectors(x,D.dir)));this.w.scale.setScalar(s);
    // verlet chains
    this.g.updateMatrixWorld(true);
    for(const h of this.ch){const c=h.c,n=c.n,L=c.len/n*s;const src=c.at=='head'?this.head:this.m.belt;const o=V(...c.off).applyMatrix4(src.matrixWorld);const d0=V(...(c.dir||[0,-1,0])).transformDirection(src.matrixWorld);
      if(!h.pt||reset){h.pt=[];for(let i=0;i<=n;i++){const p=o.clone().addScaledVector(d0,L*i);h.pt.push({p,o:p.clone()})}}
      const wd=this.wind||[.6,0];
      for(let i=1;i<=n;i++){const a=h.pt[i],v=a.p.clone().sub(a.o).multiplyScalar(.88);if(v.length()>.2)v.setLength(.2);a.o.copy(a.p);const w=.6+.4*Math.sin(t*5+i*.9);a.p.add(v).add(V(wd[0]*w,-(c.g??5),wd[1]*w+.4*Math.sin(t*3.3+i)).multiplyScalar(1/900*(1)));if(a.p.y<.03)a.p.y=.03}
      for(let k=0;k<8;k++){h.pt[0].p.copy(o);h.pt[1].p.lerp(o.clone().addScaledVector(d0,L),c.stiff??.5);for(let i=1;i<=n;i++){const a=h.pt[i-1].p,b=h.pt[i].p,d=b.clone().sub(a);const l=d.length()||1e-5;if(i==1)b.copy(a).addScaledVector(d,L/l);else{const e=d.multiplyScalar((l-L)/l);b.addScaledVector(e,-.6);a.addScaledVector(e,.4)}}}
      h.pt[0].p.copy(o);h.ms.forEach((k,i)=>limb(k,h.pt[i].p,h.pt[i+1].p,s))}
    return J}
}
