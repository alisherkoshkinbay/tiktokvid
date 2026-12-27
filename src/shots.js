import {T,V,P,mk,mixP,walk,track,lerp,clamp,ss} from './engine.js';
const hair={at:'head',off:[0,.13,-.19],dir:[0,.35,-1],n:7,len:.62,r:.05,tp:.75,col:'#322c5a',stiff:.6,g:4};
const sash=(col,x=.07)=>({at:'belt',off:[x,-.02,.13],dir:[0,-1,.25],n:6,len:.62,r:.026,tp:.2,col});
const S='sword';
export const CAST={
 hero:{kind:'hero',scar:1,band:'#c9303a',scars:1,sash:'#c9303a',pants:'#2f4a9c',pantsHi:'#4262bd',boot:'#6b3a26',belt:'#c9303a',skirt:.42,skirtCol:'#6b4b9e',flare:.2,wrap:'#d8cbb8',weapon:S,chains:[hair,sash('#c9303a'),sash('#c9303a',.02)]},
 kid:{kind:'kid',scar:1,s:.66,head:1.28,coat:'#5f8a55',coatHi:'#7ba86c',skirt:.36,pants:'#6a5a44',boot:'#5a3524',belt:'#c98a3a',weapon:S,wl:1.1,chains:[{...hair,len:.25,n:4}]},
 father:{kind:'father',coat:'#3f6f8f',coatHi:'#5890b0',skirt:.62,pants:'#4a3f55',boot:'#5a3524',belt:'#e2a93a',weapon:S,chains:[sash('#e2a93a')]},
 eagle:{kind:'eagle',coat:'#8a5a2e',coatHi:'#ab7540',trim:'#efe0bf',skirt:.55,jag:.25,pants:'#3b3444',boot:'#2a2230',belt:'#7a3f9c',weapon:'spear',wl:1.35,pads:'#efe6d2',chains:[sash('#7a3f9c'),{at:'head',off:[-.1,.05,-.17],n:5,len:.5,r:.04,col:'#5b4632'},{at:'head',off:[.1,.05,-.17],n:5,len:.5,r:.04,col:'#efe6d2'}]},
 wolf:{kind:'wolf',s:1.34,bulk:1.35,head:1,pants:'#5b4a3a',pantsHi:'#75614c',boot:'#3a2a24',belt:'#3c3a52',skirt:.42,skirtCol:'#b8732e',flare:.22,jag:.2,fur:'#6f778e',fur2:'#dfe4ee',wrap:'#d8cbb8',weapon:'club',wl:1.05,chains:[sash('#3c3a52')]},
 khan:{kind:'khan',s:1.1,bulk:1.08,coat:'#7a1f3a',coatHi:'#9c2f4c',trim:'#e2a93a',skirt:.78,flare:.3,jag:.06,pants:'#2b2238',boot:'#241a2c',belt:'#e2a93a',pads:'#e0a531',grip:'#241a2c',weapon:S,wl:1.02,
   chains:[-.12,-.06,0,.06,.12].map(x=>({at:'head',off:[x,.03,-.18],dir:[0,-.6,-1],n:6,len:.66,r:.045,tp:.7,col:'#c9c6d6'})).concat([-.1,-.05,0,.05,.1].map(x=>({at:'head',off:[x,-.15+Math.abs(x)*.3,.13],dir:[0,-1,.3],n:5,len:.34,r:.042,tp:.9,col:'#dcd9e4',stiff:.8})),[sash('#e2a93a')])},
};
const still=(p,x,z,yaw,o)=>t=>track([[0,p,x,z,yaw,o]])(t);
const walker=(p,x,z0,yaw,v,f=5.6,ph=0,amp=1)=>t=>{const y=yaw*Math.PI/180;const pp=typeof p=='string'?P[p]:p;return{p:walk(pp,t*f+ph,amp),x:x+Math.sin(y)*v*t,z:z0+Math.cos(y)*v*t,yaw:y}};
const orb=(az,d,h,l,fov=38)=>{const a=az*Math.PI/180;return{p:[l[0]+Math.sin(a)*d,h,l[2]+Math.cos(a)*d],l,fov}};
const mc=(a,b,k)=>({p:a.p.map((v,i)=>lerp(v,b.p[i],k)),l:a.l.map((v,i)=>lerp(v,b.l[i],k)),fov:lerp(a.fov,b.fov,k)});
const E=x=>x*x*(3-2*x);
const cams=(...ks)=>t=>{let i=0;while(i<ks.length-1&&ks[i+1][0]<=t)i++;const a=ks[i],b=ks[Math.min(i+1,ks.length-1)];return a===b?a[1]:mc(a[1],b[1],E(clamp((t-a[0])/(b[0]-a[0]))))};
const clash=(t,x,y,z=0)=>[{t,k:'spark',p:[x,y,z]},{t,k:'shake',a:.05,d:.3}];
const blood=(t,x,y,d,n=46,z=0)=>[{t,k:'blood',p:[x,y,z],d,n}];
const low=mk({sw:[.28,-.8,.55],hr:[.2,-.46,.1]});
P.stare=low;

export const SHOTS=[
// 1 steppe intro: from behind, blade rises against the sun
{name:'intro',d:4.2,set:'steppe',cast:{hero:track([[0,'low',0,0,160,{hr:[.3,-.38,.1],sw:[.75,-.5,.2],lean:.02,tw:.1,hl:[-.2,-.45,.05],head:[0,-.2]}],[1.3,'low',0,0,160,{hr:[.3,-.38,.1],sw:[.75,-.5,.2],lean:.02,tw:.1,hl:[-.2,-.45,.05],head:[0,-.2]}],[2.4,'guard',0,0,160,{hip:[0,-.12,0],hr:[.34,.1,.25],sw:[.15,1,.05],two:0,hl:[-.2,-.45,.05],head:[0,-.35]}],[4.2,'guard',0,0,160,{hip:[0,-.12,0],hr:[.34,.14,.25],sw:[.05,1,.02],two:0,hl:[-.2,-.45,.05],head:[0,-.35]}]])},
 cam:cams([0,orb(0,6.6,1.2,[0,1.45,0],36)],[4.2,orb(3,4.6,1.05,[.1,1.35,0],36)]),sfx:[[1.4,'draw'],[3.1,'shing']],fx:[{t:3.1,k:'glint',p:[.0,0,0],who:'hero'}]},
{name:'look',d:2.6,set:'steppe',cast:{hero:track([[0,'stand',0,0,-28],[.8,'look',0,0,-28,{hr:[.06,.06,.36]}],[2.6,'look',0,0,-28,{hr:[.06,.09,.36],sw:[-.95,.34,.1]}]])},cam:cams([0,orb(0,2.9,1.45,[0,1.3,0],34)],[2.6,orb(4,2.2,1.5,[0,1.42,0],34)]),sfx:[[.5,'shing']]},
// 2 memories in the blade
{name:'blade',d:6,set:'steppe',cast:{},cam:()=>orb(0,6,1.2,[0,2.1,0],36),blade:[[0,'eagle'],[1.35,'wolf'],[2.7,'khan'],[4.2,'hero']],sfx:[[0,'hum'],[1.35,'hum'],[2.7,'hum'],[4.2,'shing'],[4.25,'boom']]},
// 3 the raid
{name:'raid',d:3.8,set:'fire',cast:{khan:walker(low,0,-1.6,0,.75,5,0),wolf:walker('carry',-1.15,-2.1,0,.75,4.6,1),eagle:walker('carry',1.1,-2,0,.75,5.4,2)},cam:cams([0,orb(0,9,1.1,[0,1.9,0],38)],[3.8,orb(0,9,.7,[0,1.8,0],38)]),sfx:[[0,'fire'],[.1,'boom'],[1.35,'step'],[2.0,'step'],[2.65,'step']]},
{name:'father',fit:1,d:3.4,set:'fire',cast:{
  father:track([[0,'guard',-1.35,0,90],[.5,'high',-1.2,0,90],[.72,'clash',-.95,0,90],[1.25,'clash',-1,0,90],[1.6,'block',-1.2,0,90],[1.8,'hit',-1.35,0,90],[2.3,'kneel',-1.35,0,90],[3.4,'kneel',-1.35,0,90,{head:[.6,0],lean:.5}]]),
  khan:track([[0,'stare',1.35,0,-90],[.5,'high',1.2,0,-90],[.72,'clash',.95,0,-90],[1.3,'clash',.9,0,-90],[1.6,'sideR',.6,0,-90,{sw:[.9,.4,-.2]}],[1.74,'sideL',.45,0,-90],[2.5,'stare',.6,0,-90],[3.4,'stare',.6,0,-90]])},
 cam:cams([0,orb(8,7,1.1,[0,1.5,0],38)],[1.6,orb(-6,5.6,1.1,[0,1.35,0],38)],[3.4,orb(-16,6,1,[-.2,1.3,0],38)]),
 fx:[...clash(.72,0,1.75),...blood(1.72,-1.1,1.25,[-1.5,1.6,.3]),{t:1.7,k:'impact',d:.12},{t:1.7,k:'shake',a:.08,d:.4}],sfx:[[0,'fire'],[.55,'whoosh'],[.72,'clash'],[1.62,'whoosh'],[1.72,'slash'],[2.3,'thud']]},
// 4 the boy
{name:'kid',d:4.4,set:'fire',cast:{kid:track([[0,'kneel',0,0,0,{sw:[-.8,-.35,.6],head:[.55,0]}],[1.5,'kneel',0,0,0,{sw:[-.8,-.35,.6],head:[.5,0]}],[2.6,'kneel',0,0,0,{hr:[.02,-.14,.34],sw:[-.55,.62,.35],two:1,head:[.05,0],lean:.1}],[4.4,'kneel',0,0,0,{hr:[.02,-.12,.34],sw:[-.55,.62,.35],two:1,head:[-.05,0],lean:.06}]])},
 cam:cams([0,orb(0,6.4,1,[0,1.5,0],38)],[4.4,orb(5,2.3,.75,[0,.72,0],36)]),sfx:[[0,'fire'],[2.1,'draw'],[3.4,'boom']]},
{name:'years',d:2.6,set:'steppe',cast:{hero:walker(low,0,1,180,1.0)},cam:cams([0,orb(0,5.6,1.0,[0,1.5,0],36)],[2.6,orb(0,5.6,1.1,[0,1.5,0],36)]),sfx:[[0,'rise'],[.5,'step'],[1.06,'step'],[1.62,'step'],[2.2,'step']]},
// 5 eagle in the birch forest
{name:'rainwalk',d:2.4,set:'forest',cast:{hero:walker(low,0,-1.2,0,.9)},cam:cams([0,orb(8,5.6,1.1,[0,1.35,0],38)],[2.4,orb(-4,3.4,1.2,[0,1.3,0.6],38)]),sfx:[[0,'rain'],[.5,'step'],[1.06,'step'],[1.62,'step'],[2.1,'screech']]},
{name:'eagle1',fit:1,d:3.6,set:'forest',cast:{
  hero:track([[0,'stare',-1.2,0,90],[.35,'crouch',-1.35,0,90],[.62,'block',-1.3,0,90],[1.1,'block',-1.45,0,90],[1.35,'sideR',-1.2,0,90,{sw:[.9,.2,-.3]}],[1.5,'sideL',-1.0,0,90],[1.9,'guard',-1.3,0,90],[2.25,'crouch',-1.2,0,90],[2.7,'crouch',-.9,0,90],[2.84,'cut',-.7,0,90,{sw:[-.1,.6,.7],hr:[0,.15,.4]}],[3.6,'guard',-1.2,0,90]]),
  eagle:track([[0,'leap',2.6,0,-90,{y:3}],[.62,'cut',.95,0,-90,{y:.0},'in'],[1.1,'cut',1,0,-90],[1.4,'block',1.2,0,-90],[1.6,'block',1.35,0,-90],[2.1,'low',1.5,0,-90],[2.35,'thrust',1.05,0,-90],[2.5,'thrust',1.15,0,-90],[2.75,'thrust',1.0,0,-90,{sw:[-.1,.5,.8]}],[2.88,'hit',1.15,0,-90],[3.6,'guard',1.7,0,-90]])},
 cam:cams([0,orb(0,7.2,1.1,[.3,1.9,0],38)],[.7,orb(-6,6,1,[0,1.4,0],38)],[2.2,orb(10,6,1,[0,1.35,0],38)],[3.6,orb(18,5.8,1.1,[0,1.35,0],38)]),
 fx:[...clash(.62,-.5,1.7),...clash(1.46,.15,1.45),...clash(2.82,.1,1.6),{t:.62,k:'dust',p:[.9,0,0]}],sfx:[[0,'rain'],[.4,'whoosh'],[.62,'clash'],[1.4,'whoosh'],[1.46,'clash'],[2.3,'whoosh'],[2.82,'clash']]},
{name:'eagle2',fit:1.15,d:3.2,set:'forest',cast:{
  hero:track([[0,'low',-1.9,0,90],[.8,'crouch',-1.95,0,90],[1.0,'sideR',1.3,.25,90,{},'io'],[1.9,'sideR',1.5,.25,90],[2.6,'stare',1.5,.25,90,{head:[.3,0]}],[3.2,'stare',1.5,.25,90,{head:[.3,0]}]]),
  eagle:track([[0,'guard',.4,0,-90],[.8,'high',.25,0,-90],[1.0,'cut',.0,0,-90],[1.7,'cut',0,0,-90],[2.2,'kneel2',0,0,-90],[2.65,'dead',0,0,-90,{},'in'],[3.2,'dead',0,0,-90]])},
 cam:cams([0,orb(0,7.2,.9,[-.5,1.4,0],38)],[.8,orb(0,6.6,.9,[-.6,1.4,0],38)],[1.0,orb(0,6.6,.9,[.5,1.4,0],38)],[3.2,orb(14,5.6,.9,[.8,1.25,0],38)]),
 fx:[{t:.8,k:'lines',d:.35},{t:.92,k:'impact',d:.16},...blood(1.72,-.1,1.25,[1.4,2.2,.4],60),{t:.92,k:'shake',a:.06,d:.4},{t:.85,k:'dust',p:[-1.9,0,0]}],sfx:[[0,'rain'],[.82,'whoosh'],[.92,'slash'],[1.72,'blood'],[2.6,'thud']]},
// 6 wolf in the mountains
{name:'wolf0',d:2.8,set:'snow',cast:{hero:still('stare',-.3,2.3,180,{hr:[.3,-.44,.05],sw:[.1,-.8,.6]}),wolf:walker('carry',.42,-2.4,0,.55,4.2)},cam:cams([0,orb(4,4.9,1.45,[.0,1.55,0],38)],[2.8,orb(4,4.6,1.35,[.1,1.6,0],38)]),sfx:[[0,'wind'],[.2,'growl'],[.6,'step'],[1.35,'step'],[2.1,'step']]},
{name:'wolf1',fit:1.1,d:4.6,set:'snow',cast:{
  hero:track([[0,'guard',-1.5,0,90],[.55,'guard',-1.5,0,90],[.8,'crouch',-1.9,0,90],[1.35,'low',-1.9,0,90],[1.6,'sideL',-1.15,0,90],[2.0,'block',-1.3,0,90],[2.3,'block',-1.3,0,90],[2.55,'hit',-2.1,0,90,{y:.25}],[2.9,'crouch',-2.5,0,90],[3.5,'crouch',-2.4,0,90],[3.75,'cut',-.75,.2,90],[4.6,'cut',-.7,.2,90]]),
  wolf:track([[0,'high',1.0,0,-90],[.5,'high',.8,0,-90],[.7,'cut',.45,0,-90],[1.2,'cut',.45,0,-90],[1.6,'guard',.7,0,-90],[1.7,'hit',.75,0,-90],[2.1,'sideR',.7,0,-90,{sw:[.9,.1,-.3]}],[2.35,'sideL',.35,0,-90],[2.9,'guard',.5,0,-90],[3.5,'high',.6,0,-90],[3.8,'high',.7,0,-90],[3.95,'hit',.8,0,-90],[4.6,'kneel',.8,0,-90,{sw:[-.2,-.7,.7]}]])},
 cam:cams([0,orb(0,8,1.1,[-.4,1.6,0],38)],[1.6,orb(8,7.2,1,[-.3,1.5,0],38)],[2.6,orb(-6,7.6,1,[-.8,1.5,0],38)],[4.6,orb(-14,6.2,1,[0,1.4,0],38)]),
 fx:[{t:.7,k:'dust',p:[-.95,0,0],n:30},{t:.7,k:'shake',a:.12,d:.45},...blood(1.55,.35,1.2,[1,1.6,.5],26),...clash(2.33,-.8,1.5),{t:2.33,k:'shake',a:.1,d:.4},{t:2.85,k:'dust',p:[-2.4,0,0]},...blood(3.76,.6,.8,[1.2,2,.4],40)],
 sfx:[[0,'wind'],[.55,'heavy'],[.7,'boom'],[1.5,'whoosh'],[1.57,'slash'],[2.2,'heavy'],[2.33,'clash'],[2.36,'boom'],[3.6,'whoosh'],[3.76,'slash'],[4.3,'growl']]},
{name:'wolf2',fit:1.35,d:3.4,set:'snow',cast:{
  hero:track([[0,'crouch',-2.4,.0,90],[.5,'crouch',-2.4,0,90,{hip:[0,-.55,0]}],[1.0,'leap',-1.1,0,90,{y:1.35},'out'],[1.45,'leap',-.75,0,90,{y:1.45}],[1.62,'cut',-.35,0.1,90,{y:.35},'in'],[1.75,'cut',-.35,.1,90,{hip:[0,-.42,.1]}],[2.5,'cut',-.35,.1,90,{hip:[0,-.42,.1]}],[3.4,'stare',-.6,.1,90]]),
  wolf:track([[0,'kneel',.8,0,-90,{sw:[-.2,-.7,.7]}],[.7,'guard',.8,0,-90],[1.3,'high',.75,0,-90],[1.6,'high',.75,0,-90],[1.75,'hit',.95,0,-90],[2.3,'hit',1.0,0,-90,{lean:-.45}],[2.85,'dead',1.1,0,-90,{},'in'],[3.4,'dead',1.1,0,-90]])},
 cam:cams([0,orb(-8,7,.9,[-.6,1.5,0],38)],[1.0,orb(-4,6.6,.7,[-.3,2.1,0],38)],[1.5,orb(-2,6.4,.7,[-.2,2.1,0],38)],[1.8,orb(4,6.4,.8,[.2,1.4,0],38)],[3.4,orb(12,6.6,1,[.3,1.3,0],38)]),
 fx:[{t:.5,k:'dust',p:[-2.4,0,0],n:22},{t:1.62,k:'impact',d:.16},{t:1.62,k:'shake',a:.14,d:.5},...blood(1.7,.5,1.7,[1,2.6,.4],80),{t:2.84,k:'dust',p:[1.9,0,0],n:36},{t:2.84,k:'shake',a:.1,d:.4}],sfx:[[0,'wind'],[.55,'heavy'],[1.5,'whoosh'],[1.62,'slash'],[1.64,'boom'],[1.75,'blood'],[2.84,'boom']]},
// 7 the khan
{name:'khan0',d:3.4,set:'night',cast:{khan:still('stand',0,-1.2,0,{hr:[-.02,-.36,.3],sw:[0,-1,.12],two:.0,hl:[.02,-.32,.32]})},cam:cams([0,orb(0,10,1.2,[0,2.6,0],38)],[3.4,orb(0,3.6,1.4,[0,1.65,-.6],38)]),sfx:[[0,'night'],[.1,'boom'],[1.7,'boom']]},
{name:'face',d:1.7,set:'night',cast:{hero:track([[0,'guard',0,0,-20,{head:[.05,0],tw:0,hr:[-.1,-.2,.34],sw:[-.3,.9,.2]}]])},cam:cams([0,orb(0,2.2,1.4,[0,1.38,0],34)],[1.7,orb(0,1.6,1.45,[0,1.46,0],34)]),sfx:[[0,'night'],[.2,'shing']]},
{name:'khan1',fit:1,d:6.4,set:'night',cast:{
  hero:track([[0,'low',-1.9,0,90],[.5,'high',-1.3,0,90],[.68,'clash',-.95,0,90],[1.0,'sideR',-1.1,0,90,{sw:[.9,.3,-.2]}],[1.18,'sideL',-1.0,0,90,{sw:[-.5,.4,.75],hr:[-.1,-.1,.42]}],[1.5,'high',-1.1,0,90],[1.7,'clash',-.95,0,90],[2.1,'block',-1.2,0,90],[2.45,'block',-1.45,0,90],[2.7,'crouch',-1.5,0,90],[3.0,'crouch',-1.3,0,90],[3.2,'sideL',-1.0,0,90,{sw:[-.6,.1,.75],hr:[-.1,-.25,.42]}],[3.6,'guard',-1.2,0,90],[3.9,'hit',-1.6,0,90],[4.4,'kneel',-1.8,0,90],[5.2,'kneel',-1.8,0,90],[5.8,'low',-1.8,0,90],[6.4,'low',-1.8,0,90]]),
  khan:track([[0,'stare',1.6,0,-90],[.5,'high',1.1,0,-90],[.68,'clash',.95,0,-90],[1.0,'low',1.05,0,-90],[1.18,'clash',.95,0,-90],[1.5,'sideR',1.05,0,-90,{sw:[.8,.6,-.2]}],[1.7,'clash',.95,0,-90],[2.2,'high',.9,0,-90],[2.42,'cut',.55,0,-90,{sw:[-.1,.25,.9],hr:[-.05,.1,.42]}],[2.75,'sideR',.6,0,-90,{sw:[.9,.2,-.2]}],[2.92,'sideL',.5,0,-90,{hr:[-.2,.2,.3]}],[3.2,'block',.85,0,-90,{hr:[.1,-.1,.36]}],[3.6,'sideR',.6,0,-90,{sw:[.9,.3,-.2]}],[3.8,'sideL',.35,0,-90],[4.4,'stare',.6,0,-90],[6.4,'stare',.8,0,-90]])},
 cam:cams([0,orb(0,7.6,1.1,[-.1,1.7,0],38)],[1.6,orb(-12,6,1,[0,1.5,0],38)],[3.0,orb(10,6,.9,[-.2,1.4,0],38)],[4.2,orb(22,6,.9,[-.5,1.3,0],38)],[6.4,orb(8,6.6,.9,[-.4,1.45,0],38)]),
 fx:[...clash(.68,0,1.8),...clash(1.18,0,1.55),...clash(1.7,0,1.8),...clash(2.42,-.6,1.6),...clash(3.2,0,1.35),...blood(3.76,-1.3,1.3,[-1.3,1.6,.4],44),{t:3.74,k:'impact',d:.1},{t:2.7,k:'dust',p:[-1.5,0,0]}],
 sfx:[[0,'night'],[.6,'whoosh'],[.68,'clash'],[1.1,'whoosh'],[1.18,'clash'],[1.62,'whoosh'],[1.7,'clash'],[2.36,'whoosh'],[2.42,'clash'],[2.86,'whoosh'],[3.14,'whoosh'],[3.2,'clash'],[3.72,'whoosh'],[3.76,'slash'],[4.4,'thud'],[5.4,'draw']]},
{name:'lock',d:2.6,set:'night',cast:{hero:t=>{const s=track([[0,'high',-1.3,0,90],[.16,'clash',-.82,0,90]])(t);s.x+=Math.sin(t*46)*.006+.08*ss(.8,2.4,t);return s},khan:t=>{const s=track([[0,'high',1.3,0,-90],[.16,'clash',.86,0,-90]])(t);s.x+=Math.sin(t*41)*.006+.08*ss(.8,2.4,t);return s}},
 cam:cams([0,orb(0,7.4,1.2,[0,1.6,0],38)],[2.6,orb(-6,5,1.2,[.05,1.55,0],38)]),fx:[...clash(.16,.02,1.85),{t:.7,k:'spark',p:[.02,1.8,0],n:14},{t:1.2,k:'spark',p:[.02,1.8,0],n:14},{t:1.7,k:'spark',p:[.04,1.8,0],n:18},{t:2.2,k:'spark',p:[.05,1.8,0],n:22}],sfx:[[0,'night'],[.08,'whoosh'],[.16,'clash'],[.7,'grind'],[1.7,'grind'],[1.0,'rise']]},
{name:'blade2',d:1.6,set:'night',cast:{},cam:()=>orb(0,6,1.2,[0,2.1,0],36),blade:[[0,'hero']],sfx:[[0,'shing'],[0.05,'boom']]},
{name:'cross',fit:.95,d:3.0,set:'night',cast:{
  hero:track([[0,'crouch',-2.1,.3,90],[.6,'crouch',-2.1,.3,90,{hip:[0,-.54,0]}],[.78,'sideR',1.5,.3,90],[2.2,'sideR',1.6,.3,90],[3,'stare',1.6,.3,90]]),
  khan:track([[0,'low',2.0,-.3,-90],[.6,'low',2.0,-.3,-90],[.78,'cut',-1.4,-.3,-90],[2.2,'cut',-1.5,-.3,-90],[2.7,'kneel',-1.5,-.3,-90,{head:[.1,0]}],[3,'kneel',-1.5,-.3,-90]])},
 cam:cams([0,orb(0,8,.9,[0,1.6,0],38)],[3,orb(0,7.2,.9,[0,1.45,0],38)]),fx:[{t:.6,k:'lines',d:.4},{t:.66,k:'impact',d:.2},{t:.68,k:'shake',a:.08,d:.5},{t:.66,k:'spark',p:[0,1.5,0]},{t:1.9,k:'spark',p:[-1.5,1.95,0],n:20}],sfx:[[0,'night'],[.6,'whoosh'],[.68,'slash'],[.7,'clash'],[1.9,'crack'],[2.6,'thud']]},
// 8 behind the mask: only a tired old man
{name:'mask',d:4.2,set:'night',mask:t=>t<.7?0:t-.7,cast:{khan:track([[0,'kneel',0,0,10,{head:[.2,0]}],[.9,'kneel',0,0,10,{head:[.1,0]}],[2.6,'kneel',0,0,10,{head:[-.1,0],lean:.16}],[4.2,'kneel',0,0,10,{head:[.25,0],lean:.2}]])},
 cam:cams([0,orb(6,3.0,1.2,[0,1.15,.1],36)],[4.2,orb(-2,2.1,1.2,[0,1.18,.15],36)]),fx:[{t:.7,k:'spark',p:[0,1.45,.35],n:26}],sfx:[[0,'night'],[.3,'crack'],[.7,'crack'],[1.5,'clink'],[1.7,'boom']]},
{name:'mercy',d:4.0,set:'night',mask:()=>9,cast:{
  khan:track([[0,'kneel2',.75,0,-90,{sw:[.9,-.12,.3],head:[-.15,0]}],[2,'kneel2',.75,0,-90,{head:[-.15,0]}],[3,'kneel2',.75,0,-90,{head:[.5,0],lean:.3}],[4,'kneel2',.75,0,-90,{head:[.55,0],lean:.32}]]),
  hero:track([[0,'high',-.75,0,90],[.5,'high',-.75,0,90],[.66,'thrust',-.7,0,90,{hip:[0,-.12,.05],hr:[.12,.0,.38],sw:[-.12,-.12,.95]}],[2.1,'thrust',-.7,0,90,{hip:[0,-.12,.05],hr:[.12,.0,.38],sw:[-.12,-.12,.95]}],[3.2,'stare',-.75,0,90,{head:[.35,0]}],[4,'stare',-.75,0,90,{head:[.35,0]}]])},
 cam:cams([0,orb(0,7.2,1.1,[0,1.5,0],38)],[4,orb(-10,6.4,1.1,[0,1.35,0],38)]),fx:[{t:.66,k:'shake',a:.05,d:.3}],sfx:[[0,'night'],[.55,'whoosh'],[.68,'boom'],[2.6,'sigh']]},
// 9 dawn
{name:'dawn',d:6.4,set:'dawn',planted:1,cast:{hero:walker({...P.stand,sw:[0,-1,0]},.05,.2,180,.95,5.2)},noWeapon:['hero'],title:3.0,cam:cams([0,orb(0,5.4,.75,[.0,1.35,0],36)],[6.4,orb(0,6.0,1.0,[.0,1.6,0],36)]),sfx:[[0,'dawn'],[.1,'thud'],[.6,'step'],[1.2,'step'],[1.8,'step'],[2.4,'step']]},
];
