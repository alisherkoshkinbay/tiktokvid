import {mk,walk,track,lerp,clamp,ss} from '/engine.js';
import {at,END} from './voice.js';
const orb=(az,d,h,l,fov=38)=>{const a=az*Math.PI/180;return{p:[l[0]+Math.sin(a)*d,h,l[2]+Math.cos(a)*d],l,fov}};
const mv=(a,b)=>(t,d)=>{const k=ss(-.12,1.12,t/d);return{p:a.p.map((v,i)=>lerp(v,b.p[i],k)),l:a.l.map((v,i)=>lerp(v,b.l[i],k)),fov:lerp(a.fov,b.fov,k)}};
const st=(p,x,z,yaw)=>track([[0,p,x,z,yaw]]);
export const SIT=o=>mk({hip:[0,-.4,0],lean:.1,fl:[.14,0,.42],fr:[-.14,0,.42],hr:[.16,-.22,.38],hl:[-.16,-.22,.38],...o});
const sit=(o={})=>st(SIT(o),0,0,0);
export const MAN=o=>mk({hr:[.1,-.52,.03],hl:[-.1,-.52,.03],lean:0,fl:[.08,0,0],fr:[-.08,0,0],...o});
const T0=id=>at(id).t,T1=id=>at(id).end;
export const CCL=()=>({p:[-2.3,3.25,1.9],l:[.25,.75,-4.0],fov:52}),CC7=()=>({p:[1.75,2.85,-2.15],l:[-.05,1.0,.35],fov:50}),CCD=()=>({p:[1.9,3.0,3.2],l:[0,1.0,-1],fov:46});
// knocks: three quick ones after the "person" line, a fourth after the word "four"
export const K3=[0,.42,.84].map(k=>T1('three')+.3+k),K4=T1('four')+.4;
const LIT={key:'#e9efe2',shade:'#53666a',rim:'#000',rimW:0},MON={key:'#a9cfd0',shade:'#2f4655',rim:'#ff5a4a',rimW:.0},DARK={key:'#52708a',shade:'#1c2a3a',rim:'#7fb7d8',rimW:.34},DOOR={key:'#8ea6a6',shade:'#34474f',rim:'#9fd0e0',rimW:.3};
const card=(n,id,sfx=[])=>({s:T0(id)-.12,name:'c'+n,scr:'note',n,sfx:[[0,'paper'],[.1,'hit'],...sfx]});
const L=[
 {s:0,name:'hook',scr:'note',n:0,sfx:[[0,'boom'],[.0,'paper']]},
 {s:T0('broke')-.2,name:'prev',set:'office',cctv:['07','ROOM','02:59:5'],mood:LIT,cast:{guard:track([[0,SIT(),0,0,0],[.7,SIT({head:[0,-.5]}),0,0,0],[1.1,SIT({head:[0,-1.0],lean:-.1}),0,0,0]])},gone:1.35,dark:[1.12,1.42],cam:CC7,sfx:[[0,'static'],[1.1,'powerdown'],[1.4,'boom'],[1.42,'static']]},
 {s:T0('found')+.15,name:'poster',set:'office',cast:{},mood:LIT,cam:mv(orb(-6,1.9,1.72,[.55,1.7,-2.4],34),orb(-2,1.3,1.72,[.55,1.72,-2.4],34)),sfx:[[0,'hitlow']]},
 card(1,'r1'),
 {s:T0('lock')+.85,name:'lock',set:'door',cast:{guard:track([[0,mk({hr:[.0,-.0,.42],hl:[-.14,-.46,.1],lean:.1}),-.24,-.28,180],[.5,mk({hr:[.12,-.0,.42],hl:[-.14,-.46,.1],lean:.12}),-.24,-.28,180],[1.6,mk({hr:[.14,-.3,.2],hl:[-.14,-.46,.1],head:[0,-.35]}),-.24,-.2,180]])},mood:DOOR,bolt:t=>ss(.1,.5,t),cam:mv(orb(30,3.1,1.7,[-.02,1.45,-.6],38),orb(24,2.6,1.65,[-.02,1.45,-.6],38)),sfx:[[.45,'bolt']]},
 card(2,'r2'),
 {s:T0('knocks')+.55,name:'listen',set:'office',cast:{guard:track([[0,SIT(),0,0,0],[.5,SIT({head:[.05,.15]}),0,0,0],[1.0,SIT({head:[0,-.55]}),0,0,0]])},mood:MON,mon:1,cam:mv(orb(-14,1.9,1.25,[0,1.2,0],38),orb(-8,1.45,1.25,[0,1.24,0],38)),sfx:[]},
 {s:T0('three')-.15,name:'three',set:'door',cast:{},mood:DOOR,sil:.0,count:1,cam:mv(orb(0,4.2,1.5,[0,1.55,-.9],38),orb(0,3.4,1.5,[.1,1.55,-.9],38)),sfx:[]},
 {s:T0('four')-.25,name:'four',set:'door',cast:{},mood:DOOR,sil:1,count:1,cam:mv(orb(6,2.6,1.5,[.25,1.6,-.9],38),orb(2,1.9,1.5,[.38,1.62,-.9],38)),sfx:[]},
 {s:T1('isnot')+.05,name:'press',set:'door',cast:{},mood:DOOR,sil:1,hand:.35,jiggle:1,cam:mv(orb(-10,1.9,1.35,[.3,1.4,-.9],38),orb(-4,1.35,1.4,[.36,1.42,-.9],38)),sfx:[[.35,'slap'],[.75,'rattle'],[1.5,'rattle']]},
 {s:T0('open')-.1,name:'noopen',set:'door',wide:1,cast:{guard:track([[0,mk({hr:[.16,-.4,.12],hl:[-.16,-.4,.12],lean:-.03}),-.35,.9,0],[1.3,mk({hr:[.16,-.4,.12],hl:[-.16,-.4,.12],lean:-.06,head:[.02,.12]}),-.35,1.05,0]])},mood:DOOR,sil:1,hand:0,cam:mv(orb(4,2.7,1.6,[-.05,1.55,.9],38),orb(0,2.3,1.6,[-.05,1.58,1.0],38)),sfx:[[0,'heart'],[.8,'heart']]},
 card(3,'r3'),
 {s:T0('man')+.35,name:'lobby',set:'lobby',cctv:['02','LOBBY','00:47:1'],mood:LIT,cast:{man:st(MAN(),.35,-3.6,-12)},cam:t=>{const a=CCL();a.fov=t<1.1?52:t<2.2?34:21;a.l=t<1.1?a.l:[.35,t<2.2?1.2:1.5,-3.6];return a},steps:1,sfx:[[0,'static'],[1.1,'zoom'],[2.2,'zoom']]},
 {s:T0('move')-.1,name:'mface',set:'lobby',mood:LIT,cast:{man:st(MAN(),.35,-3.6,0)},spot:1,cam:mv(orb(9,2.1,2.0,[.35,2.0,-3.6],36),orb(4,1.35,2.02,[.35,2.05,-3.6],36)),sfx:[[0,'hitlow']]},
 card(4,'r4'),
 {s:T0('ifmoves')+.35,name:'tilt',set:'lobby',cctv:['02','LOBBY','01:58:3'],mood:LIT,cast:{man:t=>{const k=t>.45?1:0;return st(MAN(k?{head:[.05,.75]}:{}),.35,-3.6,-12)(0)}},cam:()=>({...CCL(),fov:22,l:[.35,1.5,-3.6]}),sfx:[[.45,'crack']]},
 {s:T0('lights')-.05,name:'switch',set:'office',cast:{guard:track([[0,mk({hr:[.1,.1,.3],hl:[-.14,-.46,.1]}),-.62,-1.85,180],[.6,mk({hr:[.02,.08,.5],hl:[-.14,-.46,.1]}),-.62,-1.88,180],[2,mk({hr:[.1,-.1,.3],hl:[-.14,-.46,.1],head:[0,-.4]}),-.62,-1.8,180]])},mood:LIT,offAt:.95,cam:mv(orb(38,2.6,1.6,[-.6,1.4,-2.1],38),orb(32,2.2,1.6,[-.6,1.4,-2.1],38)),sfx:[[.95,'switch'],[1.6,'breathin']]},
 {s:T0('am')-.3,name:'clock',scr:'clock',sfx:[[0,'tick'],[.5,'tick'],[1.0,'tick']]},
 {s:T0('am')+1.15,name:'look',set:'office',wide:1,cast:{guard:track([[0,SIT(),0,0,0],[.6,SIT({lean:.28,head:[-.05,0]}),0,0,0]])},mood:MON,mon:1,cam:mv(orb(6,1.7,1.2,[0,1.22,.05],38),orb(3,1.25,1.22,[0,1.24,.12],38)),sfx:[[.2,'heart'],[.9,'heart']]},
 {s:T0('gone')-.18,name:'gone',set:'lobby',cctv:['02','LOBBY','03:00:0'],mood:LIT,cast:{},cam:t=>{const a=CCL();a.fov=t<.65?52:26;if(t>=.65)a.l=[.35,.8,-3.6];return a},sfx:[[0,'boom'],[0,'static'],[.65,'zoom']]},
 {s:T0('off')-.12,name:'dark',set:'office',wide:1,offAt:.85,cast:{guard:track([[0,SIT({lean:.2}),0,0,0],[.5,SIT({head:[0,-.5]}),0,0,0],[1.2,SIT({head:[0,0],lean:-.04}),0,0,0]])},mood:MON,mon:1,cam:mv(orb(-4,2.1,1.35,[0,1.2,0],38),orb(-2,1.9,1.35,[0,1.22,0],38)),sfx:[[.85,'switch'],[.9,'powerdown']]},
 {s:T0('held')-.1,name:'breath',set:'office',wide:1,mood:DARK,blink:[1.2,4.0],ear:1,cast:{guard:sit({head:[0,0],lean:0,hr:[.1,-.2,.3],hl:[-.1,-.2,.3]}),man:track([[0,MAN({lean:.5,hip:[0,-.3,0]}),.62,-1.6,-8],[1.7,MAN({lean:.5,hip:[0,-.3,0]}),.62,-1.6,-8],[4.0,MAN({lean:.62,hip:[0,-.42,0],head:[.05,-.35]}),.46,-.62,-12],[5.6,MAN({lean:.66,hip:[0,-.42,0],head:[.05,-.6]}),.43,-.55,-14]])},cam:mv(orb(0,1.7,1.32,[.1,1.27,.1],36),orb(0,1.35,1.32,[.17,1.28,.1],36)),sfx:[[0,'breathin'],[.5,'heart'],[1.3,'heart'],[2.1,'heart'],[2.6,'heart'],[3.0,'evil'],[4.5,'evil']]},
 {s:T1('else')+.25,name:'flick',scr:'black',sfx:[]},
 {s:T0('back')-.3,name:'lightsback',set:'office',wide:1,mood:LIT,flick:1,cast:{guard:track([[0,SIT({lean:0}),0,0,0],[.5,SIT({head:[0,-1.0]}),0,0,0],[1.1,SIT({head:[0,-1.0]}),0,0,0],[1.6,SIT({head:[.35,.3],lean:.15}),0,0,0]])},cam:mv(orb(2,2.3,1.45,[0,1.2,0],38),orb(-4,2.0,1.45,[0,1.2,0],38)),sfx:[[0,'switch'],[.1,'hum'],[.15,'gasp']]},
 {...card(5,'r5'),s:T0('last')+.35,sfx:[[0,'paper'],[T0('r5')-T0('last')-.4,'hit']]},
 {s:T0('counted')-.15,name:'grid',scr:'grid',sfx:[...[0,1,2,3,4,5].map(i=>[T1('counted')-T0('counted')+.15+i*.2,'tick']),[T0('seven')-T0('counted')+.13,'boom'],[T0('seven')-T0('counted')+.13,'static']]},
 {s:T0('room')-.15,name:'cam7',set:'office',cctv:['07','? ? ?','03:13:0'],mood:LIT,mon:1,cast:{guard:sit()},cam:(t,d)=>{const a=CC7();const T=T0('room')-.15;const z=T+t>T0('myback')-.05?2:T+t>T0('desk')-.05?1:0;a.fov=[50,37,23][z];a.l=[a.l,[-.05,1.0,.5],[0,1.15,.0]][z];return a},sfx:[[0,'static'],[T0('desk')-T0('room')+.1,'zoom'],[T0('myback')-T0('room')+.1,'zoom']]},
 {s:T0('screen')-.12,name:'watch',set:'office',wide:1,cast:{guard:sit({lean:.22})},mood:MON,mon:1,red:1,cam:mv(orb(3,1.6,1.22,[0,1.24,.1],38),orb(0,1.3,1.22,[0,1.25,.1],38)),sfx:[[.1,'heart'],[.8,'heart']]},
 {s:T0('turned')-.12,name:'turn',set:'office',cctv:['07','? ? ?','03:13:1'],mood:LIT,mon:1,cast:{grin:t=>{const k=clamp(Math.floor(t*9)/9/1.15),y=ss(0,1,k)*150;return track([[0,SIT({lean:0,hr:[.12,-.3,.3],hl:[-.12,-.3,.3],head:[-.12*k,k*.05]}),0,0,y]])(0)}},cam:t=>({...CC7(),fov:23,l:[0,1.15,0]}),sfx:[[0,'creakslow'],[0,'static']]},
 {s:T0('smiled')-.05,name:'smile',set:'office',cctv:['07','? ? ?','03:13:1'],glitch:1,mood:LIT,cast:{grin:t=>st(SIT({lean:.05,head:[-.42,0]}),0,0,142)(0)},cam:t=>({...CC7(),fov:t<.55?11:6.6,l:[.13,1.32,-.13]}),sfx:[[0,'scream'],[.55,'zoom']]},
 {s:T0('hadnt')-.35,name:'hadnt',set:'office',wide:1,cast:{guard:st(SIT({lean:.2}),0,0,0)},mood:MON,mon:1,red:1,still:1,cam:mv(orb(0,1.5,1.25,[0,1.27,.1],38),orb(0,.95,1.28,[0,1.3,.1],36)),sfx:[[0,'silence'],[.5,'heart'],[1.4,'heart']]},
 {s:T0('reading')-.2,name:'write',scr:'write',sfx:[[.1,'scratch'],[.5,'scratch'],[.95,'scratch'],[1.4,'scratch'],[1.8,'scratch'],[2.4,'scratch']]},
 {s:T0('left')-.1,name:'loop',scr:'note',n:0,sfx:[[0,'paper']]},
];
export const TOTAL=END+.12;
for(const x of L)for(const [k,q] of K3.map(k=>[k,'knock']).concat([[K4,'knock4']]))if(x.name==(q=='knock'?'three':'four'))x.sfx.push([k-x.s,q]);
L.forEach(x=>x.t0=Math.round(x.s*30)/30);L.forEach((x,i)=>x.d=(i<L.length-1?L[i+1].t0:TOTAL)-x.t0);export const SHOTS=L;
