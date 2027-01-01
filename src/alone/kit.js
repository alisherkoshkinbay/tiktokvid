// Shared drawing kit: canvas, helpers and the glowing stickman.
const W=+(new URLSearchParams(location.search).get('w')||1080),H=W*16/9,FPS=30,u=W/1080;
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
export {DIVE,FALLP,FLOAT,FPS,H,LEAP,LOOK,PI,REACH,TAU,W,abs,al,at_,atan2,c,clamp,cos,cv,disc,exp,floor,glow,h1,hex,hh,hypot,lerp,lin,line,man,max,min,mix,mixP,poly,pow,sans,sin,ss,txt,u};
