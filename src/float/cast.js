// Red, Blue and the neighbours, in the same round-faced style.
import {T,V,mesh} from '../engine.js';import {CAST,face,cap,base} from '../bus/cast.js';import {Actor} from '../bus2/cast.js';
const N={noOutline:1};
CAST.red={...base,s:1.08,bulk:1.18,coat:'#c62a20',noV:1,skirt:0,pants:'#5a4630',belt:'#3a2a1c',boot:'#4a2f20',buckle:'#ffd25e',headFn:face({r:.056,pu:.024,brow:.12},(ch,A,h,H)=>{cap(A,'#7c1a14','#a02a20',1.12,-.3);A(new T.TorusGeometry(.2,.03,10,30).rotateX(Math.PI/2),'#a83226',0,.075,-.01,N,[-.24,0,0]);
  for(const s of[-1,1]){A(new T.SphereGeometry(.06,16,10).scale(1.35,.55,.6),'#8a4a22',s*.052,-.066,.185,N,[0,0,-s*.35])}ch.mouth.position.y-=.022})};
CAST.blue={...base,s:1,coat:'#2468c4',noV:1,skirt:0,pants:'#6a7f96',belt:'#7a4a28',boot:'#c98a3a',buckle:'#ffd25e',headFn:face({r:.06,pu:.027,brow:-.12},(ch,A)=>{A(new T.SphereGeometry(.232,30,16,0,6.3,0,1.45),'#ffc62e',0,.045,-.01,N,[-.12,0,0]);A(new T.CylinderGeometry(.265,.265,.02,30),'#ffc62e',0,.082,.02,N,[-.12,0,0]);A(new T.CapsuleGeometry(.025,.3,4,8).rotateX(Math.PI/2),'#e0a31c',0,.268,-.01,N)})};
CAST.lad={...CAST.straw,s:.94,coat:'#3f9a5a',skirt:0,headFn:face({r:.058,pu:.026,brow:-.1},(ch,A)=>{cap(A,'#8a4a30','#a8603f',1.0,-.35);A(new T.CylinderGeometry(.215,.215,.1,26),'#f3e8c8',0,.14,-.02,N,[-.1,0,0]);A(new T.CylinderGeometry(.33,.33,.018,30),'#f3e8c8',0,.1,-.01,N,[-.1,0,0])})};
CAST.gran={...CAST.gran,skirt:.7};
export {Actor};export const NAMES=['red','blue','lad','gran'];
