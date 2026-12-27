import {mk,walk,track,lerp,clamp,ss} from '/engine.js';
import {at,END} from './voice.js';
const orb=(az,d,h,l,fov=38)=>{const a=az*Math.PI/180;return{p:[l[0]+Math.sin(a)*d,h,l[2]+Math.cos(a)*d],l,fov}};
const mc=(a,b,k)=>({p:a.p.map((v,i)=>lerp(v,b.p[i],k)),l:a.l.map((v,i)=>lerp(v,b.l[i],k)),fov:lerp(a.fov,b.fov,k)});
const mv=(a,b)=>(t,d)=>mc(a,b,ss(-.12,1.12,t/d));
const st=(p,x,z,yaw)=>track([[0,mk(p),x,z,yaw]]);
const walker=(x,z0,yaw,v,f=4.6,o={},amp=.85)=>t=>{const y=yaw*Math.PI/180;return{p:walk({...mk({hr:[.16,-.46,.1],hl:[-.16,-.46,.1]}),...o},t*f,amp),x:x+Math.sin(y)*v*t,z:z0+Math.cos(y)*v*t,yaw:y}};
const RUN={lean:.42,hip:[0,-.1,0],head:[-.2,0]},V=2.7;
const run=(x,z0,yaw)=>t=>{const s=walker(x,z0,yaw,V,10.5,RUN,1.75)(t),k=Math.sin(t*10.5);s.p.hr=[.2,-.26,.16+.26*k];s.p.hl=[-.2,-.26,.16-.26*k];return s};
const follow=(cam,z0,v)=>(t,d)=>{const k=cam(t,d);const z=z0+v*t;return{p:[k.p[0],k.p[1]+.03*Math.abs(Math.sin(t*10.5)),k.p[2]+z],l:[k.l[0],k.l[1],k.l[2]+z],fov:k.fov}};
const T0=id=>at(id).t,T1=id=>at(id).end;
const steps=(n,a=.1,q=.3)=>[...Array(n)].map((_,i)=>[a+i*q,'step']);
const S3=T0('three')-T0('knocked')+.35; // knocks land after the words "three times"
const knock=[T1('three')+.05,T1('three')+.42,T1('three')+.79];
const kArm=t0=>[[0,mk({hr:[.14,.1,.34],lean:.06}),.12,-.38,180],...knock.flatMap(k=>{const t=k-t0;return[[t-.16,mk({hr:[.12,.16,.22],lean:.02}),.12,-.38,180],[t,mk({hr:[.06,.14,.56],lean:.12}),.12,-.38,180]]}),[knock[2]-t0+.4,mk({hr:[.14,-.05,.4],lean:.08}),.12,-.38,180]];
const L=[
 {s:0,name:'enter',set:'lock',glitch:1,cast:{other:walker(0,-1.6,0,.6,4.3,{},.8)},door:()=>1,cam:mv(orb(0,3.4,1.3,[0,1.55,.0],36),orb(0,2.7,1.5,[0,1.6,.6],34)),sfx:[[0,'boom'],[.0,'alarm'],[.5,'step'],[1.25,'step'],[2,'step']]},
 {s:T0('using')-.1,name:'crewlist',scr:'crew',set:'lock',cast:{},sfx:[[.05,'scan'],[.95,'hit']]},
 {s:T0('miles')-.3,name:'run1',set:'storm',lamp:1,oxy:[40,31],cast:{cole:run(.1,-6,0)},cam:follow(mv(orb(12,6.6,.7,[0,1.5,0],40),orb(-6,5.4,.8,[0,1.45,0],40)),-6,V),sfx:steps(9)},
 {s:T0('air')-.05,name:'run2',set:'storm',wide:1,oxy:[31,18],cast:{cole:run(0,-6,0)},cam:follow(mv(orb(-4,3.0,1.35,[0,1.72,.2],38),orb(4,2.7,1.4,[0,1.72,.2],38)),-6,V),sfx:[...steps(7),[0,'breath']]},
 {s:T0('door')-.35,name:'arrive',set:'gate',oxy:[14,12],cast:{cole:track([[0,mk({lean:.25}),.12,2.6,180],[.35,walk(mk({lean:.25}),1.2,1.3),.12,1.9,180],[.7,walk(mk({lean:.2}),4.3,1.3),.12,1.0,180],[1.1,walk(mk({lean:.12}),1.2,.7),.12,.2,180],[1.5,mk({hr:[.2,.0,.4],hl:[-.2,.0,.4],lean:.16}),.12,-.3,180]])},cam:mv(orb(-9,7.4,1.3,[.2,1.8,-1],40),orb(-6,5.0,1.4,[.2,1.75,-1],40)),lit:()=>false,sfx:[...steps(4,.1,.33),[1.5,'thudmetal']]},
 {s:T0('code')-.1,name:'keypad',scr:'keypad',set:'gate',cast:{},sfx:[[.15,'key'],[.4,'key'],[.65,'key'],[.9,'key'],[T0('denied')-T0('code')+.05,'denied']]},
 {s:T0('denied')+1.35,name:'shock',set:'storm',wide:1,cast:{cole:track([[0,mk({head:[.05,0]}),0,0,0],[1.1,mk({head:[.02,-.25]}),0,0,0],[1.9,mk({head:[-.05,.1]}),0,0,0]])},cam:mv(orb(0,2.3,1.6,[0,1.5,0],36),orb(3,1.6,1.58,[0,1.54,0],34)),sfx:[[.1,'heart'],[1.0,'heart'],[1.9,'heart']]},
 {s:T0('knocked')-.25,name:'knock',set:'gate',cast:{},lit:t=>t>S3+99,cam:mv(orb(66,3.5,1.6,[.1,1.5,-.55],38),orb(60,2.9,1.6,[.1,1.52,-.6],38)),knock:1,sfx:[]},
 {s:T0('someone')-.1,name:'light',set:'gate',lit:t=>t>.75,cast:{crew:track([[0,mk({}),-.9,-2.0,30],[1.05,mk({}),-.9,-2.0,30],[1.7,mk({head:[.02,0]}),-.0,-1.62,0]])},cam:mv(orb(-10,3.2,1.65,[.05,1.62,-.9],36),orb(-5,2.0,1.62,[0,1.62,-1],36)),sfx:[[.75,'lightsw'],[1.3,'rise2']]},
 {s:T0('itwas')-.12,name:'me',set:'gate',cast:{crew:track([[0,mk({}),0,-1.55,0],[1.2,mk({head:[.02,.06]}),0,-1.52,0]])},wide:0,cam:mv(orb(0,1.5,1.62,[0,1.62,-1.2],36),orb(0,1.05,1.62,[0,1.62,-1.2],36)),sfx:[[.3,'hit']]},
 {s:T0('same')-.05,name:'compare',scr:null,set:'storm',cast:{cole:st({head:[0,.0]},0,0,0)},blink:[1.5],cam:mv(orb(0,1.7,1.58,[0,1.55,0],32),orb(0,1.55,1.58,[0,1.55,0],32)),sfx:[[0,'heart'],[1.15,'heart']]},
 {s:T0('same')+1.25,name:'compare2',set:'gate',cast:{crew:st({head:[.0,0]},0,-1.5,0)},blink:[.8],cam:mv(orb(0,1.35,1.62,[0,1.62,-1.5],30),orb(0,1.25,1.62,[0,1.62,-1.5],30)),sfx:[[.05,'tick']]},
 {s:T0('terrified')-.1,name:'fear',set:'gate',wide:1,cast:{crew:track([[0,mk({head:[.0,0]}),0,-1.5,0],[.5,mk({head:[-.05,.1],lean:-.05}),0,-1.6,0],[1.5,mk({head:[-.06,-.05],lean:-.14,hr:[.24,.05,.34],hl:[-.24,.05,.34]}),.02,-2.25,0]])},cam:mv(orb(-5,1.5,1.62,[0,1.62,-1.5],36),orb(-2,1.9,1.62,[0,1.6,-1.5],36)),sfx:[[.1,'gasp'],[1.0,'step'],[1.5,'step']]},
 {s:T0('ofme')-.12,name:'ofme',set:'storm',cast:{cole:st({head:[.12,0],lean:.08},0,0,0)},cam:mv(orb(0,2.6,1.1,[0,1.55,0],36),orb(0,2.0,1.05,[0,1.56,0],36)),sfx:[[.1,'boom']]},
 {s:T0('reached')-.25,name:'reach',set:'room',ledOff:t=>t<1.35,cast:{crew:track([[0,mk({hr:[.16,-.46,.1],hl:[-.16,-.46,.1],head:[.1,-.4]}),-.55,.05,25],[.5,mk({hr:[.16,-.3,.2],hl:[-.16,-.4,.1],lean:.15,head:[.2,-.2]}),-.3,.05,35],[1.3,mk({hr:[.02,-.24,.55],hl:[-.2,-.36,.3],lean:.34,tw:.1,head:[.15,0]}),-.02,.02,42]])},wide:1,cam:mv(orb(12,4.6,1.5,[-.12,1.45,.2],38),orb(4,3.1,1.45,[.15,1.35,.3],38)),sfx:[[.2,'step'],[.6,'step'],[1.35,'click'],[1.4,'static']]},
 {s:T0('knew')-.05,name:'knew',set:'storm',wide:1,cast:{cole:st({head:[.03,0],hr:[.22,.12,.42],hl:[-.22,.12,.42]},0,0,0)},cam:mv(orb(4,2.4,1.55,[0,1.5,0],36),orb(0,1.35,1.58,[0,1.56,0],34)),sfx:[[0,'heart'],[.8,'heart'],[1.6,'heart'],[2.0,'rise2']]},
 {s:T0('whisper')-.4,name:'say',set:'room',glitch:1,wide:1,talk:t=>t>.45&&t<1.6,cast:{crew:st({head:[.02,-.02],lean:.1,hr:[.1,.1,.3],hl:[-.2,-.3,.2]},.1,.3,0)},dim:.12,cam:mv(orb(2,2.0,1.45,[.1,1.5,.3],34),orb(0,1.45,1.5,[.1,1.52,.35],32)),sfx:[[0,'static']]},
 {s:T0('voice')-.25,name:'sent',scr:'sent',set:'room',cast:{},sfx:[[.1,'beep'],[1.15,'hit']]},
 {s:T0('never')-.1,name:'never',set:'gate',cast:{cole:st({hr:[.2,.12,.42],hl:[-.2,.12,.42],lean:.12,head:[.1,0]},.25,-.1,182),crew:st({head:[.0,.0],lean:-.05},-.05,-2.1,4)},wide:1,cam:mv(orb(-24,4.2,1.6,[.05,1.55,-.7],38),orb(-15,3.4,1.6,[0,1.58,-.8],38)),sfx:[[.4,'heart'],[1.3,'heart']]},
 {s:T0('about')-.08,name:'about',set:'gate',wide:1,cast:{crew:st({head:[-.02,.02],lean:-.05},0,-1.6,0)},cam:mv(orb(3,1.8,1.62,[0,1.62,-1.3],36),orb(0,1.1,1.62,[0,1.62,-1.3],36)),sfx:[[.95,'hit']]},
 {s:T0('wall')-.3,name:'wall',scr:'wall',set:'room',cast:{},sfx:[[0,'creak'],[T0('thirteen')-T0('wall')+.35,'hit'],...[...Array(6)].map((_,i)=>[T0('twelve')-T0('wall')+.5+i*.2,'scratch']),[T1('twelve')-T0('wall')+.1,'boom']]},
 {s:T0('oxygen')-.25,name:'oxy',scr:'oxy',set:'storm',cast:{},sfx:[[0,'denied'],[.8,'beep'],[1.6,'beep'],[2.4,'beep']]},
 {s:T0('ran')-.2,name:'run3',set:'ship',lamp:1,oxy:[1.1,.9],cast:{cole:run(-.6,3.2,176)},cam:mv(orb(-6,8.6,.9,[-.1,2.0,-1],42),orb(0,9.2,.9,[0,2.2,-1],42)),bolt:[.5],sfx:[...steps(5),[.5,'thunder']]},
 {s:T0('tank')-.08,name:'inside',set:'pit',wide:1,oxy:[.9,.7],cast:{cole:track([[0,walk(mk({lean:.2,head:[0,.4]}),1,.6),-.35,.2,10],[.6,walk(mk({lean:.18,head:[0,.3]}),4,.6),-.2,.5,8],[1.3,mk({lean:.12,head:[.05,-.35]}),0,.75,0],[1.9,mk({lean:.12,head:[.05,-.1]}),0,.75,0]])},cam:mv(orb(8,3.7,1.5,[-.1,1.72,.6],36),orb(3,3.1,1.5,[0,1.75,.6],36)),sfx:[[0,'breath'],[.1,'step'],[.65,'step']]},
 {s:T0('seat')-.65,name:'empty',set:'pit',straps:1,cast:{},cam:mv(orb(-16,5.2,1.6,[0,1.25,0],38),orb(-3,3.1,1.45,[0,1.1,0],38)),sfx:[[0,'creak'],[T0('empty')-T0('seat')+.75,'hit']]},
 {s:T0('then')-.35,name:'radio',scr:'incoming2',set:'pit',cast:{},sfx:[[.1,'beep'],[.55,'beep'],[1.0,'beep'],[1.4,'static']]},
 {s:T0('own')-.05,name:'behind',set:'pit',wide:1,cast:{cole:st({head:[.03,0],lean:.06},-.12,.9,0),dead:track([[0,mk({}),1.9,-1.45,-50],[1.55,mk({}),1.9,-1.45,-50],[2.4,walk(mk({}),1.2,.6),1.0,-1.35,-35],[3.2,walk(mk({}),4.3,.6),.6,-.8,-12],[4.1,mk({hr:[.2,-.1,.42],head:[.12,.12]}),.4,-.1,-6]])},cam:mv(orb(2,2.9,1.5,[.16,1.5,.7],38),orb(-3,2.7,1.52,[.17,1.52,.7],38)),sfx:[[.3,'heart'],[1.2,'heart'],[1.75,'step'],[2.0,'heart'],[2.6,'step'],[2.75,'heart'],[3.3,'step'],[3.4,'rise2']]},
 {s:END+.75,name:'end',scr:'end',set:'ship',cast:{},sfx:[[0,'boom'],[.1,'static'],[1.4,'hit']]},
];
const kn=L.find(x=>x.name=='knock');kn.cast.cole=track(kArm(kn.s));kn.sfx=knock.map(k=>[k-kn.s,'knock']);
export const TOTAL=END+4.5;
L.forEach(x=>{x.t0=Math.round(x.s*30)/30;x.cam??=()=>orb(0,5,1.5,[0,1.5,0])});L.forEach((x,i)=>x.d=(i<L.length-1?L[i+1].t0:TOTAL)-x.t0);
export const SHOTS=L;export const META={part:2,ask:'WHO IS BEHIND HIM?',askSize:80};
// ---- episode screens, drawn in 1080x1920 space ----
export const screens=({c,txt,mono,sans,crt,wave,crossfadeDark,rng,lerp,clamp,ss,at})=>({
 crew(t){const d=t>.95,col=d?'#ff4d4d':'#57ffc4';crt(t,col,()=>{txt('CREW ABOARD',540,560,mono(66),col);txt(d?'1':'0',540,840,mono(270),'#fff');c.strokeStyle=col;c.lineWidth=5;c.strokeRect(150,940,780,190);if(d){txt('COLE, ELIAS',540,1030,mono(76),'#fff');txt('AIRLOCK 1 · JUST NOW',540,1096,mono(40),col)}else txt('_',540,1050,mono(76),t%.4<.2?col:'#0000')})},
 keypad(t){const D=at('denied').t-at('code').t+.1,bad=t>D,col=bad?'#ff4d4d':'#57ffc4';c.save();if(bad&&t<D+.35)c.translate(Math.sin(t*90)*16,0);crt(t,col,()=>{txt(bad?'ACCESS DENIED':'ENTER CODE',540,470,mono(bad?100:76),bad&&t%.5>.36?col+'55':col);const n=clamp(Math.floor((t-.15)/.25)+1,0,4);for(let i=0;i<4;i++){c.strokeStyle=col;c.lineWidth=5;c.strokeRect(210+i*172,540,146,170);if(i<n)txt('0313'[i],283+i*172,672,mono(128),'#fff')}
   for(let i=0;i<9;i++){const x=300+i%3*170,y=790+Math.floor(i/3)*150,on=!bad&&t%.25<.12&&[2,0,2,8][clamp(n-1,0,3)]==i;c.fillStyle=on?col:col+'1c';c.beginPath();c.roundRect(x,y,140,122,20);c.fill();txt(String(i+1),x+70,y+86,mono(70),on?'#04060c':col)}
   if(bad)txt('COLE, E. IS ALREADY INSIDE',540,1320,mono(50),'#fff')});c.restore()},
 sent(t){const b=t>1.15,col='#ff5a4d';crt(t,col,()=>{txt('SENT',540,430,mono(60),col);txt('TODAY',540,540,mono(100),'#fff');txt('03:13:07',540,650,mono(100),'#fff');wave(810,95,col,1);c.globalAlpha=b?1:.12;wave(940,95,'#fff',1);txt('RECEIVED',540,1080,mono(60),col);txt(b?'YESTERDAY':'---',540,1190,mono(110),'#ffd23d');txt(b?'03:13:07':'--:--:--',540,1300,mono(100),'#ffd23d');c.globalAlpha=1})},
 oxy(t){const col='#ff4d4d';crt(t,col,()=>{txt('OXYGEN',540,520,mono(100),t%.5<.34?col:col+'55');c.strokeStyle=col;c.lineWidth=26;c.globalAlpha=.2;c.beginPath();c.arc(540,860,250,0,7);c.stroke();c.globalAlpha=1;const k=lerp(.16,.02,ss(.2,1.7,t));c.beginPath();c.arc(540,860,250,-1.571,-1.571+6.283*k);c.stroke();txt(`${Math.round(k*100)}%`,540,925,mono(190),'#fff');txt('RETURN TO STATION',540,1245,mono(54),col)})},
 incoming2(t){const on=t%.45<.27,k=t>1.35;crt(t,'#ff4d4d',()=>{txt('SUIT RADIO',540,440,mono(56),'#ff8a7acc');c.globalAlpha=on?1:.18;c.fillStyle='#ff4d4d';c.beginPath();c.arc(540,740,130,0,7);c.fill();c.globalAlpha=1;for(let i=1;i<4;i++){const p=(t*1.3+i/3)%1;c.globalAlpha=1-p;c.strokeStyle='#ff4d4d';c.lineWidth=8;c.beginPath();c.arc(540,740,130+p*230,0,7);c.stroke()}c.globalAlpha=1;txt(k?'FROM: COLE':'FROM: UNKNOWN',540,1110,mono(84),'#fff');txt(k?'DISTANCE: 2 METERS':'LOCATING...',540,1220,mono(62),k?'#ffd23d':'#ff8a7a')})},
 wall(t){const TH=at('thirteen').t-at('wall').t+.3,TW=at('twelve').t-at('wall').t+.6,z=lerp(1.75,1.0,ss(.6,TH+.3,t));c.fillStyle='#4a566f';c.fillRect(0,0,1080,1920);c.save();c.translate(540,800);c.scale(z,z);c.rotate(-.025);c.translate(-540,-800);const r=rng(4);
   for(const [x,y,w,h,k] of [[-300,-300,840,800,'#526078'],[540,-300,900,700,'#465269'],[-300,500,700,900,'#465269'],[400,400,1000,1000,'#4e5b74'],[-300,1400,1700,900,'#434e64']]){c.fillStyle=k;c.fillRect(x,y,w,h);c.strokeStyle='#262e40';c.lineWidth=8;c.strokeRect(x,y,w,h)}
   for(let i=0;i<90;i++){c.strokeStyle=i%2?'#6b7892':'#38435a';c.lineWidth=2+r()*3;const x=r()*1500-200,y=r()*2000-100,a=r()*3;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*90*r(),y+Math.sin(a)*90*r());c.stroke()}
   // thirteen carved names; twelve get struck through one after another
   const G={C:[[.9,.15,.2,.05,0,.5,.2,.95,.9,.85]],O:[[.5,0,.05,.35,.1,.8,.5,1,.92,.7,.9,.25,.5,0]],L:[[.1,0,.08,1,.85,.95]],E:[[.85,.05,.1,0,.1,1,.88,.96],[.1,.5,.7,.48]]};
   for(let i=0;i<13;i++){const last=i==12,col=i%2,row=Math.floor(i/2),x=last?300:150+col*430+(r()-.5)*40,y=last?1120:330+row*128+(r()-.5)*16,sz=last?96:74,rot=(r()-.5)*.1;c.save();c.translate(x,y);c.rotate(rot);
     for(const [ox,oy,cl,lw] of [[4,5,'#8b98b3',last?13:10],[0,0,last?'#fff2d6':'#171c2a',last?13:9]]){c.strokeStyle=cl;c.lineWidth=lw;c.lineCap=c.lineJoin='round';[...'COLE'].forEach((ch,j)=>G[ch].forEach(p=>{c.beginPath();for(let q=0;q<p.length;q+=2)c.lineTo(j*sz*1.12+p[q]*sz*.86+ox,p[q+1]*sz+oy);c.stroke()}))}
     const k=clamp((t-TW-i*.1)/.12);if(!last&&k>0){c.strokeStyle='#d3303a';c.lineWidth=13;c.beginPath();c.moveTo(-18,sz*.72);c.lineTo(lerp(-18,sz*4.5,k),lerp(sz*.72,sz*.28,k));c.stroke()}c.restore()}
   c.restore();const e=t>TW+1.3;crossfadeDark(lerp(300,540,ss(0,1.5,t))+8*Math.sin(t*2),lerp(520,e?900:760,ss(0,2,t)),lerp(620,980,ss(.6,TH,t)),.94)},
});
