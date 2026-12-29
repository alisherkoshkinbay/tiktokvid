// Physically based look for THE LAST BUS: procedural textures (colour + relief), materials with settling snow, and a builder that merges static geometry.
import {T,V,rng,clamp,ss,lerp} from '../engine.js';
import {RoundedBoxGeometry} from '/three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from '/three/addons/utils/BufferGeometryUtils.js';
T.ColorManagement.enabled=true;export {RoundedBoxGeometry,mergeGeometries};
export const U={snow:{value:1},time:{value:0}};
// ---- tileable noise ----
export function noise2(seed,P){const r=rng(seed),g=Float32Array.from({length:P*P},()=>r());return(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,h=y-Y,u=f*f*(3-2*f),v=h*h*(3-2*h);const q=(a,b)=>g[((b%P+P)%P)*P+((a%P+P)%P)];return lerp(lerp(q(X,Y),q(X+1,Y),u),lerp(q(X,Y+1),q(X+1,Y+1),u),v)}}
export function fbm(seed,p,o=5){const n=[...Array(o)].map((_,i)=>noise2(seed+i,p<<i));return(u,v)=>{let s=0,a=.5;for(let i=0;i<o;i++){const k=p<<i;s+=a*n[i](u*k,v*k);a*=.5}return s/(1-Math.pow(.5,o))}}
const S=512;
// h(u,v): height 0..1; col(u,v,h): [r,g,b] multiplier or null; k: relief strength
function tex(h,k,col,rough){const H=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++)H[y*S+x]=h(x/S,y/S);const n=new Uint8Array(S*S*4),c=col&&new Uint8Array(S*S*4),r=rough&&new Uint8Array(S*S*4);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,q=(a,b)=>H[((b+S)%S)*S+(a+S)%S];const dx=(q(x-1,y)-q(x+1,y))*k,dy=(q(x,y-1)-q(x,y+1))*k,l=Math.hypot(dx,dy,1);n[i*4]=(dx/l*.5+.5)*255;n[i*4+1]=(dy/l*.5+.5)*255;n[i*4+2]=(1/l*.5+.5)*255;n[i*4+3]=255;
    if(c){const v=col(x/S,y/S,H[i]);for(let j=0;j<3;j++)c[i*4+j]=clamp(v[j])*255;c[i*4+3]=255}if(r){const v=clamp(rough(x/S,y/S,H[i]))*255;r[i*4]=r[i*4+1]=r[i*4+2]=v;r[i*4+3]=255}}
  const mk=(d,srgb)=>{const t=new T.DataTexture(d,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
  return{normalMap:mk(n),map:c?mk(c,1):null,roughnessMap:r?mk(r):null}}
const f1=fbm(3,4,6),f2=fbm(31,16,5),f3=fbm(71,2,5),f4=fbm(91,64,3);
const g=(v)=>[v,v,v];
const LIB={
  snow:()=>tex((u,v)=>f1(u,v)*.75+f4(u,v)*.12,14,(u,v)=>{const k=.9+.1*f1(u,v);return[k,k,k+.02]}),
  brick:()=>{const R=16,C=8,id=noise2(9,64);return tex((u,v)=>{const y=v*R,r=Math.floor(y),x=u*C+(r%2)*.5,a=Math.min(x%1,1-x%1)*C/C*2.2,b=Math.min(y%1,1-y%1);const e=ss(.03,.13,Math.min(a,b));return e*(.75+.25*f2(u,v))+.12*f4(u,v)},9,(u,v,h)=>{const y=v*R,r=Math.floor(y),x=Math.floor((u*C+(r%2)*.5)%C),t=.62+.5*id(x*3.0,r*5.0)*(.8+.4*f2(u,v));return h<.36?[.62,.6,.57]:[t,t*.92,t*.88]},(u,v,h)=>.95-.15*h)},
  plaster:()=>tex((u,v)=>f2(u,v)*.6+f3(u,v)*.5,7,(u,v)=>g(.72+.4*(f3(u,v)-.3)-.18*ss(.55,.7,f1(u,v))),()=>.92),
  metal:()=>tex((u,v)=>f2(u,v)*.4+.2*f4(u,v),2.2,(u,v)=>g(.8+.3*(f1(u,v)-.3)),(u,v)=>.35+.75*f1(u,v)),
  cloth:()=>{const n=40;return tex((u,v)=>{const a=Math.sin((u+v)*n*6.2832),b=Math.sin((u-v)*n*6.2832);return .3+.16*a*Math.sign(b)+.12*f4(u,v)+.75*f1(u,v)},4.5,(u,v)=>g(.74+.35*f2(u,v)),()=>.95)},
  knit:()=>{const n=14;return tex((u,v)=>{const y=(v*n*2)%1,x=(u*n)%1,k=Math.abs(x-.5)*2;const q=(y+k*.8)%1;return Math.sqrt(Math.max(0,1-(q*2-1)**2))*(1-.6*Math.pow(1-k,6)-.4*Math.pow(k,8))*.8+.15*f4(u,v)},8,(u,v,h)=>g(.45+.6*h),()=>1)},
  nylon:()=>tex((u,v)=>f1(u,v)*.9+.4*Math.abs(f3(u,v)-.5)+.05*f4(u,v),7,(u,v)=>g(.86+.16*f2(u,v)),(u,v)=>.42+.25*f2(u,v)),
  leather:()=>tex((u,v)=>.6*Math.abs(f2(u,v)-.5)+.5*f2(v,u),6,(u,v)=>g(.7+.4*f1(u,v)),(u,v)=>.45+.4*f2(u,v)),
  ribs:()=>tex((u,v)=>.5+.5*Math.tanh(4*Math.sin(u*16*6.2832))+.25*f2(u,v),2.4,(u,v,h)=>g(.6+.25*h+.25*f1(u,v)),(u,v)=>.35+.6*f1(u,v)),
  wood:()=>{const q=fbm(12,2,5);return tex((u,v)=>q(u,v*1)*.3+.7*f1(u,(v*8)%1),6,(u,v)=>g(.55+.6*f1(u,(v*8)%1)),()=>.8)},
  moq:()=>tex((u,v)=>f4(u,v)*.7+.4*f1(u,v),4,(u,v)=>{const x=(u*6)%1-.5,y=(v*6)%1-.5,o=(Math.floor(u*6)+Math.floor(v*6))%2;const d=Math.abs(x)+Math.abs(y),k=.7+.4*f4(u,v);return d<.17?(o?[1*k,.68*k,.2*k]:[.95*k,.3*k,.25*k]):d<.3?[.1,.3*k,.4*k]:[.12*k,.55*k,.58*k]},()=>.98),
  hair:()=>{const q=noise2(5,256);return tex((u,v)=>q(u*96,v*3),7,(u,v)=>g(.55+.7*q(u*96,v*3)),()=>.6)},
  skin:()=>tex((u,v)=>f4(u,v)*.35+.3*f2(u,v),2.2,null,(u,v)=>.7+.3*f2(u,v))};
const TX={};const T_=(n)=>TX[n]||(TX[n]=LIB[n]());
// ---- snow settles on everything that faces the sky ----
export function patch(m,o={}){m.onBeforeCompile=s=>{s.uniforms.uSnow=U.snow;s.uniforms.uT=U.time;Object.assign(s.uniforms,o.uniforms||{});
    s.vertexShader='varying vec3 vWP,vWN,vLP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvLP=position;vWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader=`varying vec3 vWP,vWN,vLP;uniform float uSnow,uT;float gSn=0.;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
${o.head||''}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n float gR=-1.;float gM=-1.;${o.color||''}
 ${o.noSnow?'':`{float q=.6*n3(vWP*5.)+.4*n3(vWP*21.);gSn=smoothstep(.5,.72,vWN.y*(gl_FrontFacing?1.:-1.)+(q-.5)*.75-${(o.lim||0).toFixed(2)})*uSnow;gSn=max(gSn,uSnow*${(o.spk??.4).toFixed(2)}*smoothstep(.7,.85,.4*q+.6*n3(vWP*43.)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.88,.93),gSn);}`}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(gR>=0.)roughnessFactor=gR;roughnessFactor=mix(roughnessFactor,.88,gSn);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(gM>=0.)metalnessFactor=gM;metalnessFactor*=1.-gSn;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${o.emis||''}\ntotalEmissiveRadiance*=1.-gSn;`)};
  m.customProgramCacheKey=()=>(o.key||'s')+(o.noSnow?'n':'')+(o.lim||0)+'_'+o.spk;return m}
const MC={};
// mat(texture, colour, {rough, metal, rep, nrm, ...})
export function mat(tx,col,o={}){const key=tx+col+JSON.stringify(o);if(MC[key])return MC[key];const t=tx?T_(tx):{};const c=new T.Color(col);const phys=o.clearcoat||o.sheen;
  const p={color:c,roughness:o.rough??1,metalness:o.metal||0,side:o.side??T.DoubleSide,envMapIntensity:o.env??1};
  for(const k of['map','normalMap','roughnessMap'])if(t[k]){if(o.rep){const q=t[k].clone();q.repeat.set(...(Array.isArray(o.rep)?o.rep:[o.rep,o.rep]));q.needsUpdate=true;p[k]=q}else p[k]=t[k]}
  if(o.noMap)delete p.map;if(p.normalMap)p.normalScale=new T.Vector2(o.nrm??1,o.nrm??1);if(o.emis){p.emissive=new T.Color(o.emis);p.emissiveIntensity=o.ei??1}
  if(o.clearcoat){p.clearcoat=o.clearcoat;p.clearcoatRoughness=o.ccr??.08}if(o.sheen){p.sheen=o.sheen;p.sheenRoughness=.5;p.sheenColor=c.clone().lerp(new T.Color('#fff'),.35)}
  if(o.opacity!=null){p.transparent=true;p.opacity=o.opacity;p.depthWrite=false}
  return MC[key]=patch(new(phys?T.MeshPhysicalMaterial:T.MeshStandardMaterial)(p),{noSnow:o.noSnow,lim:o.lim})}
// ---- builder ----
export function boxUV(geo){const p=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(b>=a&&b>=c){uv[i*2]=x;uv[i*2+1]=z}else if(a>c){uv[i*2]=z;uv[i*2+1]=y}else{uv[i*2]=x;uv[i*2+1]=y}}geo.setAttribute('uv',new T.BufferAttribute(uv,2));return geo}
export class Build{constructor(){this.m=new Map();this.M=new T.Matrix4()}
  add(geo,mt,x=0,y=0,z=0,rx=0,ry=0,rz=0,keep){let q=geo.index?geo.toNonIndexed():geo.clone();q.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(1,1,1)));if(!keep)boxUV(q);q.applyMatrix4(this.M);for(const k in q.attributes)if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);q.morphAttributes={};if(!this.m.has(mt))this.m.set(mt,[]);this.m.get(mt).push(q);return this}
  box(w,h,d,mt,x,y,z,rx,ry,rz){return this.add(new T.BoxGeometry(w,h,d),mt,x,y,z,rx,ry,rz)}
  rbox(w,h,d,mt,x,y,z,r=.02,s=2,rx,ry,rz){return this.add(new RoundedBoxGeometry(w,h,d,s,Math.min(r,w*.49,h*.49,d*.49)),mt,x,y,z,rx,ry,rz)}
  cyl(a,b,h,mt,x,y,z,s=16,rx,ry,rz){return this.add(new T.CylinderGeometry(a,b,h,s),mt,x,y,z,rx,ry,rz)}
  rod(a,b,r,mt,s=8,r2){const A=V(...a),d=V(...b).sub(A),L=d.length();const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const m=A.addScaledVector(d,.5);return this.add(new T.CylinderGeometry(r2??r,r,L,s),mt,m.x,m.y,m.z,e.x,e.y,e.z)}
  build(g=new T.Group(),o={}){for(const [mt,l] of this.m){const q=new T.Mesh(mergeGeometries(l),mt);q.castShadow=o.cast!==false&&!mt.transparent&&!mt.userData.nocast;q.receiveShadow=!mt.transparent;q.frustumCulled=false;g.add(q)}this.m.clear();return g}}
export const lathe=(p,s=32)=>new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),s);
// push vertices along their normals by noise: real relief, not a painted one
const nA=noise2(77,64),nB=noise2(78,64);
export function relief(geo,amp,fr){const p=geo.attributes.position,n=geo.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i)*fr,y=p.getY(i)*fr,z=p.getZ(i)*fr;const k=(nA(x+z*.7+20,y+30)+nB(z-x*.6+20,y*1.3+9)-1)*amp;p.setXYZ(i,p.getX(i)+n.getX(i)*k,p.getY(i)+n.getY(i)*k,p.getZ(i)+n.getZ(i)*k)}geo.computeVertexNormals();return geo}
export function label(w,h,txt,col,bg,f=92,led,ei=1){const k=document.createElement('canvas');k.width=1024;k.height=Math.round(1024*h/w);const c=k.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,1024,k.height);c.fillStyle=col;c.font=`900 ${f*2}px Inter Display, Inter, DejaVu Sans`;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,512,k.height/2+8);
  if(led){c.fillStyle='#050304';for(let x=0;x<1024;x+=12)c.fillRect(x,0,4,k.height);for(let y=0;y<k.height;y+=12)c.fillRect(0,y,1024,4)}const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),patch(new T.MeshStandardMaterial(led?{color:'#111',emissive:'#fff',emissiveMap:t,emissiveIntensity:ei,roughness:.5}:{map:t,roughness:.5}),{noSnow:1}));m.frustumCulled=false;return m}
