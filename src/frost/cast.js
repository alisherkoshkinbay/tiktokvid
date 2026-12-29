// Cast of THE FROST KING. Same rig and cel shading as KEK, new characters.
import {T,V,Char,mesh,sph,rng} from '../engine.js';
const N={noOutline:1},NU={noOutline:1,unlit:1},Y=V(0,1,0);
const lathe=(pts,s=20)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),s);
const scarfTail=(x,len=.85)=>({at:'head',off:[x,-.2,-.13],dir:[x*2,-.25,-1],n:8,len,r:.045,tp:.25,col:'#d8303a',stiff:.55,g:3.2});
const sash=(col,x=.07)=>({at:'belt',off:[x,-.02,.13],dir:[0,-1,.25],n:6,len:.5,r:.026,tp:.2,col});
const scarf=(h,H,ragged)=>{const a=mesh(new T.TorusGeometry(.135,.058,10,26).rotateX(Math.PI/2),ragged?'#a32a38':'#d8303a',{hi:ragged?'#bf3c48':'#f0525a'});a.position.y=-.2*H;a.rotation.x=.12;h.add(a);const b=mesh(sph(.06,10,8),ragged?'#a32a38':'#d8303a');b.position.set(-.08,-.22*H,-.1);h.add(b)};
// the ice crown with its mask; one group so it can fall off or be put on
export function crown(H,mask=1){const g=new T.Group();const ice=['#8fd8f5',{hi:'#e9fbff'}],ice2=['#4f9fd6',{hi:'#a5e2fa'}];
  const b=mesh(new T.TorusGeometry(.215,.035,8,28).rotateX(Math.PI/2),...ice2);b.position.y=.085;g.add(b);
  for(let i=0;i<13;i++){const a=i/13*6.283,f=Math.cos(a),h=.2+.22*Math.max(0,f)+(i%2?.09:0);const k=mesh(new T.ConeGeometry(.043,h,5).translate(0,h/2,0),...(i%2?ice2:ice));k.position.set(Math.sin(a)*.21,.09,f*.21);k.rotation.set(f*.22,0,-Math.sin(a)*.22);g.add(k)}
  if(mask){const m=mesh(new T.SphereGeometry(.222,26,16,-Math.PI*.06,Math.PI*1.12,1.12,1.12),'#a9dcf2',{hi:'#f2fdff'});g.add(m);
    for(const s of[-1,1]){const e=new T.Group();const x=s*.082,y=.012,z=Math.sqrt(.226**2-x*x-y*y);e.position.set(x,y,z);e.lookAt(x*3,y,z*3);const a=mesh(sph(.066,18,10).scale(1.15,.62,.25),'#0a1430',NU);a.rotation.z=s*.38;e.add(a);const c=mesh(sph(.036,12,8).scale(1.5,.55,.3),'#5ff4ff',NU);c.rotation.z=s*.38;c.position.z=.013;e.add(c);g.add(e);
      const l=mesh(new T.CylinderGeometry(.005,.005,.12,5),'#4f9fd6',NU);l.position.set(s*.05,-.09,.206);l.rotation.z=s*.5;g.add(l)}
    for(let i=0;i<5;i++){const x=(i-2)*.042;const k=mesh(new T.ConeGeometry(.02,.1+.03*(i%2),5).rotateX(Math.PI),...ice);k.position.set(x,-.19,.15-Math.abs(x)*.3);g.add(k)}}
  g.scale.setScalar(H);return g}
function heroHead(hair,hh,o={}){return(ch,{A,eye,brow,H})=>{const h=ch.head;A(sph(.2,30,22),'#0b0910',0,0,0,{hi:'#1d1928'});
  const e1=eye(-.075,.005,.055,'#fbf4e6','#0b0910'),e2=eye(.075,.005,.055,'#fbf4e6','#0b0910');const an=o.sad?-.3:.34;ch.brows=[brow(e1,-1,an,'#fbf4e6',.058),brow(e2,1,an,'#fbf4e6',.058)];
  const m=mesh(new T.BoxGeometry(.05,.009,.02),'#fbf4e6',NU);m.position.set(.008*H,-.1*H,.174*H);h.add(m);
  A(new T.SphereGeometry(.213,26,12,0,6.3,0,1.15),hair,0,.004,-.014,{hi:hh},[-.34,0,0]);A(new T.SphereGeometry(.212,26,14,Math.PI*.97,Math.PI*1.06,.3,2.0),hair,0,0,-.012,{hi:hh});
  const r=rng(o.seed||4);for(let i=0;i<8;i++){const a=(i-3.5)*.34;const n=mesh(new T.ConeGeometry(.045*H,(.05+.1*Math.abs(Math.sin(a))+r()*.03)*H,7).translate(0,-.03*H,0),hair,{hi:hh});n.position.set(Math.sin(a)*.17*H,.152*H,Math.cos(a)*.145*H);n.rotation.set(-.35*Math.cos(a),0,.35*Math.sin(a)+.32);h.add(n)}
  for(const s of[-1,1]){const n=mesh(new T.ConeGeometry(.04*H,.32*H,7).translate(0,-.13*H,0),hair,{hi:hh});n.position.set(s*.188*H,.08*H,.03*H);n.rotation.z=s*.06;h.add(n)}
  if(o.tuft)for(let i=0;i<6;i++){const n=mesh(new T.ConeGeometry(.05,.2,6).translate(0,.08,0),hair,{hi:hh});n.position.set((i-2.5)*.05,.17,-.02);n.rotation.set(-.5,0,-(i-2.5)*.28);h.add(n)}
  if(o.paint)for(const s of[-1,1]){const p=mesh(new T.BoxGeometry(.075*H,.014*H,.01),'#d8303a',NU);const x=s*.1,y=-.055;p.position.set(x*H,y*H,Math.sqrt(.04-x*x-y*y)*H+.006);p.rotation.set(0,s*.55,s*-.12);h.add(p)}
  scarf(h,H)}}
const stagHead=(ch,{A,H})=>{const h=ch.head,bone=['#efe6d0',{hi:'#fffaf0'}];A(sph(.2,26,18),'#4a2b22',0,0,-.02,{hi:'#6b4030'});
  const sk=mesh(new T.SphereGeometry(.19,24,16),...bone);sk.scale.set(.86*H,.86*H,.82*H);sk.position.set(0,.02*H,.07*H);h.add(sk);
  const sn=mesh(lathe([[0,0],[.045,0],[.06,.08],[.09,.2],[.11,.28],[0,.3]],14).rotateX(-Math.PI/2),...bone);sn.scale.set(H,.8*H,H);sn.position.set(0,-.05*H,.4*H);sn.rotation.x=.28;h.add(sn);
  for(const s of[-1,1]){const o=mesh(sph(.056*H,16,10).scale(1.05,.85,.45),'#120a0c',NU);o.position.set(s*.085*H,.03*H,.2*H);o.rotation.set(0,s*.5,s*.35);h.add(o);const e=mesh(sph(.024*H,10,8),'#ffb02e',NU);e.position.set(s*.088*H,.03*H,.222*H);h.add(e);
    const n=mesh(sph(.014*H,8,6).scale(.8,1.6,.6),'#120a0c',NU);n.position.set(s*.026*H,-.075*H,.395*H);h.add(n);
    const ear=mesh(new T.ConeGeometry(.045,.17,7),'#4a2b22');ear.position.set(s*.2*H,.1*H,-.04*H);ear.rotation.z=-s*1.15;h.add(ear);
    const seg=(a,b,r0,r1)=>{const d=b.clone().sub(a),L=d.length();const c=mesh(new T.CylinderGeometry(r1,r0,L,7).translate(0,L/2,0),'#b98d5e',{hi:'#e2bd8a'});c.position.copy(a);c.quaternion.setFromUnitVectors(Y,d.normalize());h.add(c)};
    const P=[V(s*.08,.16,0),V(s*.2,.34,-.05),V(s*.36,.48,-.05),V(s*.42,.72,.02),V(s*.36,.95,.1)].map(p=>p.multiplyScalar(H));P.slice(1).forEach((p,i)=>seg(P[i],p,.032-.005*i,.027-.005*i));
    seg(P[1],P[1].clone().add(V(s*.02,.2,.12)),.022,.006);seg(P[2],P[2].clone().add(V(s*.18,.14,.05)),.022,.006);seg(P[2],P[2].clone().add(V(-s*.08,.22,.05)),.02,.006);seg(P[3],P[3].clone().add(V(s*.15,.16,0)),.018,.005)}};
const bearHead=(ch,{A,H})=>{const h=ch.head,f=['#6b4a3a',{hi:'#8a6450'}];A(sph(.215,26,18),f[0],0,0,0,f[1]);
  for(const s of[-1,1]){A(sph(.075,14,10).scale(1,1,.6),f[0],s*.165,.165,-.02,f[1]);A(sph(.042,12,8).scale(1,1,.5),'#c99a7a',s*.165,.165,.026,N);
    const e=mesh(sph(.034*H,14,10).scale(1.1,.8,.4),'#120a0c',NU);e.position.set(s*.085*H,.045*H,.192*H);h.add(e);if(s>0){const g=mesh(sph(.017*H,10,8),'#ff5a3a',NU);g.position.set(s*.085*H,.045*H,.207*H);h.add(g)}
    const b=mesh(new T.BoxGeometry(.11*H,.026*H,.04*H),'#3f2a22',N);b.position.set(s*.085*H,.092*H,.18*H);b.rotation.set(0,s*.4,s*.42);h.add(b);
    const t=mesh(new T.ConeGeometry(.02*H,.08*H,6),'#fff8e8',NU);t.position.set(s*.05*H,-.09*H,.255*H);h.add(t)}
  const sc=mesh(new T.CylinderGeometry(.008*H,.008*H,.2*H,6),'#d8a08a',NU);sc.position.set(-.085*H,.05*H,.215*H);sc.rotation.z=.25;h.add(sc);
  const sn=mesh(sph(.105*H,18,12).scale(1,.76,1),'#a87e62',{hi:'#c99a7a'});sn.position.set(0,-.05*H,.2*H);h.add(sn);const n=mesh(sph(.036*H,12,8).scale(1.3,.85,.8),'#120a0c',NU);n.position.set(0,-.005*H,.3*H);h.add(n);const mo=mesh(new T.BoxGeometry(.11*H,.012*H,.02),'#120a0c',NU);mo.position.set(0,-.098*H,.285*H);h.add(mo);
  const r=rng(9);for(let i=0;i<12;i++){const a=i/12*6.283,k=mesh(new T.ConeGeometry(.06,.17,6).translate(0,.06,0),i%2?'#6b4a3a':'#54382c');k.position.set(Math.sin(a)*.17*H,-.14*H,Math.cos(a)*.13*H-.03);k.rotation.set(Math.PI-.3*Math.cos(a),0,.4*Math.sin(a));h.add(k)}};
const kingHead=(ch,{A,eye,brow,H})=>{const h=ch.head;A(sph(.198,30,22),'#0b0910',0,0,0,{hi:'#1d1928'});
  const e1=eye(-.075,.005,.047,'#fbf4e6','#0b0910',{sy:.78}),e2=eye(.075,.005,.047,'#fbf4e6','#0b0910',{sy:.78});brow(e1,-1,-.32,'#f1ede6',.052);brow(e2,1,-.32,'#f1ede6',.052);
  const sm=mesh(new T.TorusGeometry(.036*H,.0055*H,6,14,Math.PI).rotateZ(Math.PI),'#fbf4e6',NU);sm.position.set(0,-.078*H,.182*H);sm.rotation.x=.4;h.add(sm);
  for(const s of[-1,1])for(let i=0;i<4;i++)A(new T.ConeGeometry(.048,.3,7),'#dfe3ee',s*(.19-.012*i),-.03-.04*i,-.02-.035*i,{hi:'#fff'},[Math.PI,0,-s*.1]);
  A(new T.SphereGeometry(.207,24,10,0,6.3,0,.95),'#dfe3ee',0,.004,-.014,{hi:'#fff'},[-.5,0,0]);A(new T.SphereGeometry(.207,26,14,Math.PI*.98,Math.PI*1.04,.3,2.0),'#dfe3ee',0,0,-.012,{hi:'#fff'});scarf(h,H,1);
  ch.crown=crown(H);h.add(ch.crown)};
export class Actor extends Char{
  buildWeapon(){const c=this.cfg,w=this.w;
    if(c.weapon=='blade'){const L=c.wl||1,W=c.bw||.034;const sh=new T.Shape();sh.moveTo(-W,.04);sh.lineTo(-W*.86,L*.86);sh.lineTo(0,L);sh.lineTo(W*.86,L*.86);sh.lineTo(W,.04);
      const b=mesh(new T.ExtrudeGeometry(sh,{depth:.014,bevelEnabled:false}).translate(0,0,-.007),c.steel||'#dfe6f2',{hi:'#fff'});w.add(b);const f=mesh(new T.BoxGeometry(W*.4,L*.7,.018),c.fuller||'#a9b4c8',N);f.position.y=.06+L*.36;w.add(f);
      const g=mesh(new T.BoxGeometry(.24,.034,.05),c.guard||'#c98a3a');g.position.y=.03;w.add(g);const h=mesh(new T.CylinderGeometry(.021,.021,.24,8),c.grip||'#5a2e26');h.position.y=-.1;w.add(h);const p=mesh(sph(.036,10,8),c.guard||'#c98a3a');p.position.y=-.23;w.add(p);return}
    if(c.weapon=='hammer'){const s=mesh(new T.CylinderGeometry(.032,.028,1.2,9),'#5a3a26');s.position.y=.36;w.add(s);const b=mesh(new T.BoxGeometry(.5,.27,.27),'#5d6680',{hi:'#8d97b3'});b.position.y=.95;w.add(b);for(const x of[-.24,.24]){const r=mesh(new T.BoxGeometry(.06,.31,.31),'#c98a3a',{hi:'#efbc66'});r.position.set(x,.95,0);w.add(r)}return}
    super.buildWeapon()}
}
const HERO={s:1,coat:'#1f6a74',coatHi:'#2f8c94',trim:'#f0dfb8',skirt:.46,jag:.14,flare:.25,pants:'#3b3358',pantsHi:'#51477a',boot:'#8a5a3a',belt:'#c98a3a',wrap:'#e6d6bc',weapon:'blade',wl:1.06};
export const CAST={
  hera:{...HERO,headFn:heroHead('#e9ecf6','#ffffff',{paint:1}),chains:[scarfTail(-.07),scarfTail(.03,.7),{at:'head',off:[0,.02,-.2],dir:[0,-.5,-1],n:8,len:.66,r:.058,tp:.55,col:'#dfe4f2',stiff:.4,g:5},sash('#c98a3a')]},
  next:{...HERO,coat:'#8a5b2a',coatHi:'#ad7a3e',pants:'#38424f',pantsHi:'#4d5a6b',headFn:heroHead('#b5482c','#dc6a42',{tuft:1,seed:8}),chains:[scarfTail(-.07),scarfTail(.03,.7),sash('#c9b08a')]},
  stag:{s:1.18,bulk:1.05,coat:'#7a3220',coatHi:'#a04a2c',noV:1,fur:'#c2562a',fur2:'#e08a3a',skirt:.72,jag:.3,flare:.3,skirtCol:'#8c3a22',pants:'#8c3a22',pantsHi:'#a04a2c',boot:'#241614',belt:'#d9b36a',wrap:'#d9c6a0',weapon:'spear',wl:1.35,headFn:stagHead,chains:[sash('#d9b36a')]},
  bear:{s:1.52,bulk:1.42,pants:'#4b4a66',pantsHi:'#64638a',boot:'#33241f',belt:'#c98a3a',skirt:.42,skirtCol:'#3d5b7a',flare:.24,jag:.16,skin:'#4e3429',hi:'#6b4a3a',fur:'#6b4a3a',fur2:'#8a6450',wrap:'#c9b89a',weapon:'hammer',wl:1.12,headFn:bearHead,chains:[sash('#3d5b7a')]},
  king:{s:1.28,bulk:1.14,coat:'#33508c',coatHi:'#4d74b8',trim:'#a5e2fa',skirt:.8,flare:.33,jag:.12,pants:'#33508c',pantsHi:'#4d74b8',boot:'#18203e',belt:'#8fd8f5',buckle:'#e9fbff',pads:'#8fd8f5',weapon:'blade',wl:1.2,bw:.055,steel:'#9fe0f7',fuller:'#e9fbff',guard:'#4f9fd6',grip:'#202a50',headFn:kingHead,
    chains:[-.11,-.05,.05,.11].map(x=>({at:'head',off:[x,.0,-.18],dir:[0,-.7,-1],n:6,len:.62,r:.05,tp:.7,col:'#dfe3ee'})).concat([-.09,-.045,0,.045,.09].map(x=>({at:'head',off:[x,-.145+Math.abs(x)*.3,.158],dir:[0,-1,.3],n:5,len:.4,r:.042,tp:.9,col:'#eef1f8',stiff:.8})),[{...scarfTail(-.1,.55),col:'#a32a38'},{...scarfTail(.12,.4),col:'#a32a38'}])},
};
