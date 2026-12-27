import {T,V,P,mk,walk,track,lerp,clamp,ss} from '/engine.js';
import {at,END} from './voice.js';
const orb=(az,d,h,l,fov=38)=>{const a=az*Math.PI/180;return{p:[l[0]+Math.sin(a)*d,h,l[2]+Math.cos(a)*d],l,fov}};
const mc=(a,b,k)=>({p:a.p.map((v,i)=>lerp(v,b.p[i],k)),l:a.l.map((v,i)=>lerp(v,b.l[i],k)),fov:lerp(a.fov,b.fov,k)});
const mv=(a,b)=>(t,d)=>mc(a,b,ss(-.12,1.12,t/d));
const walker=(x,z0,yaw,v,f=4.6,o={},amp=.85)=>t=>{const y=yaw*Math.PI/180;const p={...mk({hr:[.16,-.46,.1],hl:[-.16,-.46,.1]}),...o};return{p:walk(p,t*f,amp),x:x+Math.sin(y)*v*t,z:z0+Math.cos(y)*v*t,yaw:y}};
const st=(p,x,z,yaw)=>track([[0,mk(p),x,z,yaw]]);
const desk={hip:[0,-.4,0],lean:.16,fl:[.13,0,.42],fr:[-.13,0,.42],hr:[.14,-.28,.42],hl:[-.14,-.28,.42]};
const T0=id=>at(id).t, T1=id=>at(id).end;
// each shot lists its start; durations are filled in afterwards
const L=[
 {s:0,name:'planet',set:'desert',hud:'day',cast:{cole:walker(.35,-3.4,8,.42,4.2)},cam:mv(orb(4,8.6,1.0,[.1,2.7,-1.5],42),orb(-3,7.4,.85,[.1,2.35,-1.5],42)),sfx:[[0,'boomlow'],[.4,'step'],[1.15,'step'],[1.9,'step'],[2.65,'step'],[3.4,'step'],[4.1,'step']]},
 {s:T0('told')-.1,name:'face1',set:'desert',cast:{cole:track([[0,mk({head:[0,.5]}),0,0,0],[1.1,mk({head:[0,.45]}),0,0,0],[1.6,mk({head:[.02,-.12]}),0,0,0]])},blink:[.5,1.9],cam:mv(orb(0,2.2,1.6,[0,1.52,0],34),orb(-5,1.75,1.6,[0,1.54,0],34)),sfx:[[0,'breath']]},
 {s:T0('night')-.15,name:'desk',set:'room',hero:'crew',cast:{crew:st(desk,-.2,.0,8)},seat:1,blink:[1.1],cam:mv(orb(16,5.4,1.5,[.05,1.45,0],38),orb(8,4.4,1.4,[.15,1.35,0],38)),sfx:[[0,'hum'],[.3,'static']]},
 {s:T0('night')+1.55,name:'clock',scr:'clock',set:'room',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[.0,'tick'],[1.0,'tick'],[1.9,'powerdown']]},
 {s:T0('nothing')-.05,name:'dark',set:'room',ledOff:1,dim:.35,cast:{crew:track([[0,mk({...desk,head:[0,0]}),-.2,0,8],[1.4,mk({...desk,head:[0,0]}),-.2,0,8],[2.1,mk({...desk,head:[-.05,-.6]}),-.2,0,8]])},blink:[1.2],cam:mv(orb(4,3.6,1.4,[.1,1.3,0],38),orb(2,3.0,1.35,[.12,1.28,0],38)),sfx:[]},
 {s:T0('spoke')-.1,name:'spoke',set:'room',ledOff:t=>t<1.55?1:0,dim:.3,cast:{crew:track([[0,mk({...desk,lean:.4,head:[.5,0]}),-.2,0,8],[1.5,mk({...desk,lean:.4,head:[.5,0]}),-.2,0,8],[1.75,mk({...desk,lean:.05,head:[-.05,-.5]}),-.2,0,8]])},shut:t=>t<1.5,cam:mv(orb(20,3.3,1.35,[.08,1.2,.2],38),orb(16,2.9,1.3,[.1,1.22,.2],38)),sfx:[[1.5,'staticburst'],[1.55,'hit']]},
 {s:T0('whisper')-.55,name:'whisper',scr:'voice',set:'room',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[0,'static']]},
 {s:T0('words')-.5,name:'shock',set:'room',dim:.2,wide:1,cast:{crew:st({...desk,lean:.1,head:[.03,-.1]},0,0,0)},cam:mv(orb(-4,2.4,1.42,[0,1.2,.1],36),orb(3,1.45,1.38,[0,1.24,.1],36)),sfx:[[0,'heart'],[.9,'heart'],[1.8,'heart']]},
 {s:T0('mine')-.15,name:'match',scr:'match',set:'room',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[.1,'scan'],[1.2,'hit']]},
 {s:T0('traced')-.35,name:'radar',scr:'radar',set:'room',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[.1,'ping'],[1.1,'ping']]},
 {s:T0('traced')+1.8,name:'storm1',set:'storm',lamp:1,cast:{cole:walker(.2,-3.4,10,.75,4.6,{lean:.2})},cam:mv(orb(10,7,1.0,[.2,1.7,-1],38),orb(4,6,.8,[.3,1.5,-1],38)),sfx:[[0,'wind'],[.2,'step'],[.9,'step'],[1.6,'step'],[2.2,'step']]},
 {s:T0('noone')-.1,name:'storm2',set:'storm',lamp:1,cast:{cole:walker(-1.3,0,82,.62,4.4,{lean:.32,hl:[-.1,.2,.4],head:[.15,0]})},cam:mv(orb(-4,6.4,1.1,[-.4,1.5,0],38),orb(4,6.2,1.1,[.2,1.5,0],38)),sfx:[[0,'wind'],[.3,'step'],[1.0,'step'],[1.7,'step']]},
 {s:T0('prints')-.45,name:'crouch',set:'prints',lamp:1,cast:{cole:track([[0,mk({hip:[0,-.1,0],lean:.2,head:[.35,0]}),-.75,1.0,55],[.9,mk({hip:[0,-.48,0],lean:.42,fl:[.14,0,.32],fr:[-.12,.05,-.42],hr:[.12,-.42,.4],hl:[-.14,-.4,.3],head:[.4,0]}),-.75,1.0,55]])},cam:mv(orb(-14,4.6,1.5,[-.25,.8,.9],38),orb(-22,3.6,1.5,[-.2,.55,.9],38)),sfx:[[0,'wind'],[.75,'step'],[.9,'hit']]},
 {s:T0('away')-.1,name:'track',set:'prints',cast:{},cam:(t,d)=>{const k=ss(.1,.9,t/d);return{p:[.1,lerp(1.5,1.9,k),lerp(4.1,3.6,k)],l:[lerp(0,.35,k),lerp(.1,1.75,k),lerp(1.4,-8,k)],fov:lerp(40,30,k)}},sfx:[[0,'wind'],[2.6,'boom']]},
 {s:T0('back')-.4,name:'ship',set:'ship',lamp:1,cast:{cole:walker(-.95,.4,174,.5,4.2)},cam:mv(orb(-5,8.2,.8,[-.1,2.0,-1],42),orb(3,10.5,1.0,[.1,2.4,-1],42)),bolt:[1.9,2.05,4.3],sfx:[[0,'wind'],[.3,'step'],[1.05,'step'],[1.8,'step'],[1.95,'thunder'],[4.35,'thunder']]},
 {s:T0('hull')-.15,name:'hull',scr:'hull',set:'ship',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[0,'wind'],[.4,'metal'],[2.45,'boom']]},
 {s:T0('body')-.55,name:'body',set:'pit',beam:1,cast:{dead:st({hip:[0,-.4,-.12],lean:-.06,side:.1,fl:[.15,0,.36],fr:[-.15,0,.32],hr:[.2,-.44,.18],hl:[-.2,-.44,.16],head:[.3,.18]},0,0,0)},cam:mv(orb(-14,5,1.6,[0,1.3,0],38),orb(-4,3.3,1.5,[0,1.2,0],38)),sfx:[[0,'creak'],[.6,'hit']]},
 {s:T0('wiped')-.05,name:'tag',scr:'tag',set:'pit',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[.4,'wipe'],[1.0,'wipe'],[1.6,'wipe'],[T0('cole')-T0('wiped')+.05,'boom']]},
 {s:T0('myname')-.12,name:'face2',set:'pit',wide:1,cast:{cole:st({head:[.03,0],lean:.1},0,.6,0)},cam:mv(orb(4,2.1,1.55,[0,1.5,.6],34),orb(0,1.5,1.52,[0,1.52,.6],34)),sfx:[[0,'breath'],[1.2,'heart'],[2.1,'heart']]},
 {s:T0('radio')+1.15,name:'radio',scr:'incoming',set:'pit',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[0,'beep'],[.45,'beep'],[.9,'beep'],[1.3,'static']]},
 {s:T0('ai')-.1,name:'lock',set:'lock',cast:{other:t=>walker(0,-3.4,0,.62,4.3,{},.8)(Math.max(0,t-.2))},door:t=>ss(.05,.8,t),cam:mv(orb(0,6.2,1.15,[0,1.6,-1],38),orb(0,4.6,1.15,[0,1.5,-1],38)),sfx:[[0,'door'],[.2,'alarm'],[.9,'step'],[1.6,'step'],[2.3,'step'],[2.9,'step']]},
 {s:T1('ai')+.25,name:'still',set:'ship',wide:1,lamp:1,cast:{cole:st({head:[-.02,.0]},0,2.2,0)},cam:mv(orb(0,2.3,1.5,[0,1.55,2.2],36),orb(0,6.4,1.2,[0,1.9,1],40)),bolt:[2.35],sfx:[[0,'wind'],[.75,'heart'],[1.5,'heart'],[2.3,'thunder']]},
 {s:END+.55,name:'end',scr:'end',set:'ship',cast:{},cam:()=>orb(0,5,1.5,[0,1.5,0]),sfx:[[0,'boom'],[.1,'static'],[1.4,'hit']]},
];
export const TOTAL=END+4.2;
L.forEach((x,i)=>{x.t0=Math.round(x.s*30)/30;});L.forEach((x,i)=>x.d=(i<L.length-1?L[i+1].t0:TOTAL)-x.t0);
export const SHOTS=L;
