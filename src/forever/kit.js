// Drawing kit for the 16:9 film: canvas, helpers and the glowing stickman.
const W=+(new URLSearchParams(location.search).get('w')||1080)*16/9,H=W*9/16,FPS=30,u=W/1920;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
const {sin,cos,abs,max,min,floor,PI,exp,hypot,atan2,pow}=Math,TAU=PI*2,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const h1=n=>{let t=Math.imul(n^n>>>15,2246822519);t=Math.imul(t^t>>>13,3266489917);return((t^t>>>16)>>>0)/4294967296},hh=(a,b)=>h1((a*374761393+b*668265263+1013904223)|0);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>{const x=hex(a),y=hex(b);return'#'+x.map((v,i)=>Math.round(lerp(v,y[i],clamp(k))).toString(16).padStart(2,'0')).join('')};
const al=(h,a)=>h+Math.round(clamp(a)*255).toString(16).padStart(2,'0');
const sans=(s,w=900)=>`${w} ${s}px Inter Display, Inter, DejaVu Sans`;
const txt=(s,x,y,f,col,a='center')=>{c.font=f;c.textAlign=a;c.fillStyle=col;c.fillText(s,x,y)};
const at_=(x,y,s,r,f)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);f();c.restore()};
const poly=(p,col)=>{c.fillStyle=col;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.closePath();c.fill()};
const line=(p,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()};
const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const glow=(x,y,r,col,a=1)=>{if(a<=0)return;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=clamp(a);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.35,col+'66');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()};
const lin=(y0,y1,...s)=>{const g=c.createLinearGradient(0,y0,0,y1);s.forEach(([k,v])=>g.addColorStop(k,v));return g};
// ---------- the glowing stickman: joint angles from straight down, + is towards the right ----------
const FALLP=(t,w=1)=>({lean:.1*sin(t*2.1),la:[-2.2+.3*sin(t*5*w),-2.75+.4*sin(t*6*w)],ra:[2.15+.3*sin(t*5.3*w+1),2.8+.4*sin(t*6.4*w+2)],ll:[-.55+.22*sin(t*4*w),-.05+.35*sin(t*4.6*w+1)],rl:[.62+.22*sin(t*4.3*w+2),1.25+.3*sin(t*5*w)]});
const DIVE=t=>({lean:0,la:[-.35,-.12],ra:[.35,.12],ll:[-.12,-.1],rl:[.14,.05+.06*sin(t*20)]});
const FLOAT=t=>({lean:.05*sin(t),la:[-1.75+.12*sin(t*1.2),-1.35+.15*sin(t*1.5)],ra:[1.8+.12*sin(t*1.1+1),1.4+.15*sin(t*1.4)],ll:[-.4+.08*sin(t),-.25],rl:[.45,.7+.1*sin(t*1.3)]});
const REACH=k=>({lean:0,la:[lerp(-.6,-2.3,k),lerp(-.8,-2.42,k)],ra:[lerp(.6,1.0,k),lerp(.8,.6,k)],ll:[-.2,-.05],rl:[.25,.75]});
const LOOK=t=>({lean:.2+.02*sin(t*2),la:[-.35,-.1],ra:[.45+.03*sin(t*2),.15],ll:[-.13,-.1],rl:[.2,.1]});
const LEAP=k=>({lean:.25*k,la:[-1.4-.9*k,-1.8-k],ra:[1.4+.9*k,1.8+k],ll:[-.5*k-.1,.6*k],rl:[.9*k+.1,-.2*k]});
const mixP=(a,b,k)=>{const o={lean:lerp(a.lean,b.lean,k)};for(const n of['la','ra','ll','rl'])o[n]=a[n].map((v,i)=>lerp(v,b[n][i],k));return o};
function man(x,y,s,r,p,o={}){const col=o.col||'#ffffff',g=o.glow??1,gc=o.gc||'#8fd0ff';if(g)glow(x,y,330*s,gc,.42*g);
  at_(x,y,s,r,()=>{const dir=(q,a,l)=>[q[0]+sin(a)*l,q[1]+cos(a)*l],hip=[0,62],nk=dir(hip,PI-p.lean,118),sh=dir(hip,PI-p.lean,98),hd=dir(nk,PI-p.lean*1.3-(o.nod||0),44);
    const limb=(q,[a,b],l1,l2)=>{const k=dir(q,a,l1);return[q,k,dir(k,b,l2)]};
    const parts=[[limb(hip,p.ll,66,70),27],[limb(sh,p.la,56,58),23],[[hip,nk],34],[limb(hip,p.rl,66,70),27],[limb(sh,p.ra,56,58),23]];
    if(g){c.shadowColor=gc;c.shadowBlur=26*g*s*u}
    for(const[q,w]of parts)line(q,w+9,o.edge||'#0b1424');c.shadowBlur=0;disc(hd[0],hd[1],50,o.edge||'#0b1424');
    parts.forEach(([q,w],i)=>line(q,w,i<2&&!o.flat?mix(col,'#6d8bb0',.38):col));disc(hd[0],hd[1],44,col);
    // face looks along (ex,ey)
    const e=o.eye||[0,0],bl=o.blink?.12:1,ec=o.ec||'#0b1424',E=o.big||1;for(const d of[-15,15]){c.fillStyle=ec;c.beginPath();c.ellipse(hd[0]+d+e[0]*13,hd[1]-2+e[1]*13,6.5*E,10*E*bl,0,0,TAU);c.fill();if(o.ec)glow(hd[0]+d+e[0]*13,hd[1]-2+e[1]*13,15,o.ec,.7)}
    if(o.mouth){c.fillStyle=ec;c.beginPath();c.ellipse(hd[0]+e[0]*13,hd[1]+20+e[1]*13,7,9*o.mouth,0,0,TAU);c.fill()}
    // the suit: a clear helmet and a small red pack light
    if(o.extra)o.extra(hd,hip,nk);if(o.helm){c.strokeStyle='#bfe6ffcc';c.lineWidth=5;c.beginPath();c.arc(hd[0],hd[1],62,0,TAU);c.stroke();c.fillStyle='#bfe6ff1e';c.fill();c.strokeStyle='#ffffffdd';c.lineWidth=6;c.beginPath();c.arc(hd[0],hd[1],51,-2.5,-1.8);c.stroke();const m=[(hip[0]+nk[0])/2,(hip[1]+nk[1])/2-16];disc(m[0],m[1],8,'#ff3b4e');glow(m[0],m[1],44,'#ff3b4e',.8)}})}
const IDLE=t=>({lean:.02*sin(t*2),la:[-.3,-.1],ra:[.32+.03*sin(t*2),.12],ll:[-.13,-.1],rl:[.16,.1]});
const WALK=(t,a=1)=>{const k=sin(t*6)*a;return{lean:.08,la:[k*.6,k*.6+.25],ra:[-k*.6,-k*.6+.25],ll:[-k*.55,-k*.55-.3*max(0,cos(t*6))],rl:[k*.55,k*.55-.3*max(0,-cos(t*6))]}};
const SIT=t=>({lean:.06+.02*sin(t*1.5),la:[.5,1.2],ra:[.75,1.5],ll:[1.45,.02],rl:[1.55,.12]});
const TALK=t=>({...SIT(t),ra:[1.0,2.1]});
const stand=(x,g,s,p,o,r=0)=>man(x,g-205*s,s,r,p,o);
const beard=(len,hair='#e9e4d8')=>(hd)=>{c.fillStyle=hair;c.beginPath();c.moveTo(hd[0]-36,hd[1]+12);c.quadraticCurveTo(hd[0]-34,hd[1]+44+len*.5,hd[0]+6,hd[1]+44+len);c.quadraticCurveTo(hd[0]+40,hd[1]+40+len*.4,hd[0]+40,hd[1]+10);c.quadraticCurveTo(hd[0]+4,hd[1]+34,hd[0]-36,hd[1]+12);c.fill();c.strokeStyle='#0b1424';c.lineWidth=5;c.stroke()};
function tree(x,g,s,k=1,night=0){at_(x,g,s*k,0,()=>{line([[0,6],[4,-150]],26,mix('#5b3d28','#0a1020',night));for(const[a,b,r,q]of[[-60,-190,70,0],[58,-200,74,1],[0,-260,92,2],[-20,-180,70,1],[40,-270,60,2]])disc(a,b,r,mix(['#2f6b34','#3d8240','#54a04c'][q],'#071024',night*.8))})}
function tuft(x,g,s,t,col){for(let i=-2;i<3;i++)poly([[x+i*9*s-5*s,g],[x+i*9*s+5*s,g],[x+i*15*s+3*sin(t*1.7+x),g-(26+14*hh(i+5,floor(x)))*s]],col)}
const SKY={day:['#3f8fd8','#a9d8f2','#f4e6c8'],dawn:['#39558f','#e08a6a','#ffd9a0'],dusk:['#2b2452','#b4486a','#ffb070'],night:['#03060f','#0a1530','#1a2c55'],grey:['#56687c','#8fa2b2','#c9d2d4'],green:['#4a90c0','#a8dcd8','#eef0c0'],ice:['#7fa4c4','#c4dcea','#eef6fa']};
const cloud=(x,y,s,a=.85)=>{c.save();c.globalAlpha=a;for(const[p,q,r]of[[-70,8,42],[-15,-16,62],[50,2,48],[100,14,30]])disc(x+p*s,y+q*s,r*s,'#ffffff');c.restore()};
const bubble=(s,x,y,k)=>{if(k<=0)return;at_(x,y,min(1,k*7),0,()=>{c.font=sans(50);const w=c.measureText(s).width+64;c.fillStyle='#ffffff';c.beginPath();c.roundRect(-w/2,-56,w,100,40);c.fill();poly([[-w/4,36],[-w/4+50,36],[-w/4-16,84]],'#ffffff');txt(s,0,12,sans(50),'#0b1424')})};
const blink=t=>(t*.37)%1<.04;
export {DIVE,FALLP,FLOAT,FPS,H,LEAP,LOOK,PI,REACH,TAU,W,abs,al,at_,atan2,c,clamp,cos,cv,disc,exp,floor,glow,h1,hex,hh,hypot,lerp,lin,line,man,max,min,mix,mixP,poly,pow,sans,sin,ss,txt,u,IDLE,WALK,SIT,TALK,stand,beard,tree,tuft,SKY,cloud,bubble,blink};
