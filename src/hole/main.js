// WHAT IF YOU FELL THROUGH THE EARTH? A glowing stickman drops through a tunnel from one side of the planet to the other. 1080x1920 canvas.
const J=async f=>await(await fetch('/hole/'+f)).json(),WD=await J('words.json'),PH=await J('phys.json');
const W=+(new URLSearchParams(location.search).get('w')||1080),H=W*16/9,FPS=30,u=W/1080;
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;let c=cv.getContext('2d');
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
// ---------- narration: natural timing with a few held breaths ----------
const HOLD={k12:.25,k35:.15,k2900:.25,then:.35,core:.5,weigh:.25,stop:.55,mins:.3,reach:.15,miss:.75,notice:1.0};
let sh=.1;export const SEG=WD.map(p=>{sh+=HOLD[p.id]||0;return{id:p.id,a:max(0,p.a-.05),t:max(0,p.a-.05)+sh,end:p.b+sh,d:p.b-p.a+.11,words:p.w.map(q=>[q[0]+sh,q[1]])}});
const S=id=>SEG.find(s=>s.id==id),T=id=>S(id).t,TOTAL=S('only').end+2.1;
// ---------- distance fallen (km) against video time ----------
const JP=T('air')+.5,KEY=[[JP,0],[JP+1.4,.8],[T('k12')-.1,7],[T('k12')+.35,12.26],[T('passed')+.9,14],[T('k35')-.05,24],[T('k35')+.35,35],[T('crust')+.6,60],[T('k2900')-.6,1100],[T('k2900')+.55,2900],[T('iron')+1.2,3700],[T('then')+.3,5600],[T('core')+.35,6370],[T('stop')-.05,6371],[T('stop')+.7,6420],[T('up')-.1,9200],[T('slow1'),11300],[T('slow2')+.3,12200],[T('mins')+.9,12640],[T('light')+.6,12728],[T('reach')+1,12741],[T('second')+.7,12742]];
const dist=t=>{if(t<=KEY[0][0])return 0;for(let i=1;i<KEY.length;i++)if(t<KEY[i][0]){const[a,x]=KEY[i-1],[b,y]=KEY[i],k=(t-a)/(b-a);return x>0&&y/x>1.6?x*pow(y/x,k):lerp(x,y,k)}return 12742};
const phys=d=>{const m=d>6371?12742-d:d;let i=1;while(i<PH.length-1&&PH[i][0]<m)i++;const[a,ta,va]=PH[i-1],[b,tb,vb]=PH[i],k=clamp((m-a)/(b-a)),ti=lerp(ta,tb,k),E=PH[PH.length-1][1];return{t:d>6371?2*E-ti:ti,v:max(0,lerp(va,vb,k))}};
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
    if(!o.flat){c.strokeStyle='#bfe6ffcc';c.lineWidth=5;c.beginPath();c.arc(hd[0],hd[1],62,0,TAU);c.stroke();c.fillStyle='#bfe6ff1e';c.fill();c.strokeStyle='#ffffffdd';c.lineWidth=6;c.beginPath();c.arc(hd[0],hd[1],51,-2.5,-1.8);c.stroke();const m=[(hip[0]+nk[0])/2,(hip[1]+nk[1])/2-16];disc(m[0],m[1],8,'#ff3b4e');glow(m[0],m[1],44,'#ff3b4e',.8)}})}
// ---------- palette by distance from a surface ----------
const PAL=[[0,'#33415e','#0a1020','#7fb2ff',0],[30,'#4a3f4f','#120d18','#a48cff',0],[120,'#6b2f26','#1c0808','#ff6a3a',.35],[1500,'#8d3018','#270803','#ff6a24',.65],[2850,'#a83a10','#340a02','#ff7a1e',.85],[3300,'#e0560c','#5a1400','#ffa02a',1],[5000,'#ff9a1f','#8a2c00','#ffd050',1.1],[6371,'#ffe9a0','#e08a1c','#fff6d0',1.3]];
const pal=d=>{const m=d>6371?12742-d:d;let i=1;while(i<PAL.length-1&&PAL[i][0]<m)i++;const a=PAL[i-1],b=PAL[i],k=clamp((m-a[0])/(b[0]-a[0]));return{rock:mix(a[1],b[1],k),deep:mix(a[2],b[2],k),lit:mix(a[3],b[3],k),hot:lerp(a[4],b[4],k)}};
const liquid=d=>{const m=d>6371?12742-d:d;return ss(2800,2950,m)*(1-ss(5100,5400,m))};
// ---------- side view of the shaft: scroll s in px, speed v in px/frame stretches everything ----------
function shaft(s,P,v,o={}){const L=o.half||330,cx=540,lq=o.lq||0,t=o.t||0;c.fillStyle=lin(0,1920,[0,mix(P.deep,'#000000',.35)],[.5,P.deep],[1,mix(P.deep,'#000000',.35)]);c.fillRect(-60,-60,1200,2040);
  const st=abs(v)*.8,rows=(sp,k,f)=>{const o0=s*k,a=floor((o0-300-st)/sp),b=floor((o0+2220+st)/sp);for(let i=a;i<=b;i++)f(i,i*sp-o0)};
  // curved back wall
  c.save();c.globalAlpha=.55;rows(150,.55,(i,y)=>{for(let j=0;j<7;j++){const q=(j+hh(i,j)*.7)/7*2-1,x=cx+sin(q*1.45)*L,w=(26+hh(j,i+9)*70)*cos(q*1.35),h=26+hh(i+3,j)*60+st*.5;c.fillStyle=mix(P.deep,P.rock,.25+.5*hh(i+7,j+2)*cos(q));c.beginPath();c.roundRect(x-w/2,y+hh(i,j+5)*120-st*.25,w,h,12);c.fill()}});c.restore();
  if(P.hot>0)for(const q of[-1,1])glow(cx+q*L,960,720,P.lit,.16*P.hot);
  // near walls, cut away
  for(const q of[-1,1]){const n=[];const amp=lq?46:34;for(let y=-80;y<=2010;y+=30){const yy=y+s,a=lq?sin(yy*.006+t*3+q)*.6+sin(yy*.017-t*4)*.4:(hh(floor(yy/60),q+4)*(1-(yy/60-floor(yy/60)))+hh(floor(yy/60)+1,q+4)*(yy/60-floor(yy/60)))*2-1;n.push([cx+q*(L+a*amp*(st>90?.45:1)),y])}
    const ed=cx+q*700;poly([...n,[ed,2010],[ed,-80]],P.rock);c.save();c.beginPath();[...n,[ed,2010],[ed,-80]].forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.clip();
    if(lq){for(let j=0;j<9;j++)line(n.map(([x,y],i)=>[x+q*(26+j*34)+sin((y+s)*.008+j+t*2)*18,y]),9+j%3*7,al(j%2?'#ffd873':'#8d1f00',.42))}
    else rows(92,1,(i,y)=>{for(let j=0;j<4;j++){const x=cx+q*(L+20+j*62+hh(i,j+q+20)*50),w=22+hh(i,j+31)*58,h=(20+hh(i,j+41)*46)+st,z=hh(i,j+51);c.fillStyle=z>.55?mix(P.rock,'#ffffff',.1*z):mix(P.rock,P.deep,.5);c.beginPath();c.roundRect(x-w/2,y+hh(i,j+61)*70-st/2,w,h,14);c.fill()}if(P.hot>.2&&hh(i,q+77)>.45){const x=cx+q*(L+40+hh(i,q+78)*180);line([[x,y-st/2],[x+q*34,y+36],[x+q*12,y+84+st/2]],6,al(P.lit,.4+.5*P.hot))}});
    c.fillStyle=(()=>{const g=c.createLinearGradient(cx+q*L,0,cx+q*600,0);g.addColorStop(0,'#00000000');g.addColorStop(1,'#000000b0');return g})();c.fillRect(0,-80,1080,2100);c.restore();line(n,9,al(P.lit,.55+.45*min(1,P.hot)));if(P.hot>.3){c.save();c.globalCompositeOperation='lighter';line(n,34,al(P.lit,.18*P.hot));c.restore()}}
  // speed streaks and embers
  if(st>14)rows(210,1.5,(i,y)=>{const x=cx+(hh(i,90)*2-1)*(L-40);c.globalAlpha=min(.5,st/320);line([[x,y-st*1.2],[x,y+st*1.2]],2+hh(i,91)*4,P.hot>.2?P.lit:'#cfe4ff');c.globalAlpha=1});
  if(P.hot>.25)rows(120,.9,(i,y)=>{const x=cx+(hh(i,190)*2-1)*(L-20)+sin(t*2+i)*14;disc(x,y,2+hh(i,191)*5,al(P.lit,.8))})}
// ---------- looking along the shaft ----------
function pov(z,P,o={}){const cx=o.cx??540,cy=o.cy??860;c.fillStyle=P.deep;c.fillRect(-60,-60,1200,2040);const N=26,seg=22,fz=z-floor(z);
  for(let i=N;i>=0;i--){const d0=i+1-fz,d1=max(.16,i-fz);if(d0<=.16)continue;const r0=900/d0,r1=900/d1,id=floor(z)+i,f=exp(-d0*.13);for(let j=0;j<seg;j++){const w=(o.tw||0)*d0,w1=(o.tw||0)*d1,a=j/seg*TAU+w,b=(j+1)/seg*TAU+w,a1=j/seg*TAU+w1,b1=(j+1)/seg*TAU+w1,z0=hh(id,j);let col=mix(o.end||'#000000',z0>.6?P.rock:mix(P.rock,P.deep,.55+.4*z0),f);if(P.hot>.2&&z0>.8)col=mix(col,P.lit,.55*min(1,P.hot));poly([[cx+cos(a)*r0,cy+sin(a)*r0],[cx+cos(b)*r0,cy+sin(b)*r0],[cx+cos(b1)*r1,cy+sin(b1)*r1],[cx+cos(a1)*r1,cy+sin(a1)*r1]],col)}}
  if(o.st){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<70;i++){const a=hh(i,5)*TAU,k=(hh(i,6)+z*.45)%1,r=60+pow(k,2.2)*1200,l=20+k*k*420*o.st;c.globalAlpha=k*.6;line([[cx+cos(a)*r,cy+sin(a)*r],[cx+cos(a)*(r+l),cy+sin(a)*(r+l)]],1.5+k*6,P.lit)}c.restore()}}
// ---------- Earth sliced open ----------
function earth(cx,cy,R,t,o={}){const nx=x=>x/R;glow(cx,cy,R*1.5,'#3f8cff',.55);for(const[k,col]of[[1,'#2f6fd0'],[.985,'#5a4a45'],[.965,'#a83a1c'],[.8,'#c94a18'],[.546,'#f0851c'],[.36,'#ffb63a'],[.192,'#ffe58a']])disc(cx,cy,R*k,col);
  for(const[k,col]of[[.89,'#b8421a'],[.66,'#d9551a'],[.45,'#f7982a'],[.28,'#ffc752']]){c.save();c.globalAlpha=.5;c.strokeStyle=col;c.lineWidth=R*.03;c.setLineDash([R*.12,R*.09]);c.lineDashOffset=t*R*.03;c.beginPath();c.arc(cx,cy,R*k,0,TAU);c.stroke();c.restore()}
  c.save();c.lineWidth=R*.03;c.strokeStyle='#49a95a';for(const[a,b]of[[-1.35,-.7],[-2.6,-1.9],[.2,.75],[1.75,2.35],[2.7,3.0]]){c.beginPath();c.arc(cx,cy,R*.99,a,b);c.stroke()}c.restore();
  glow(cx,cy,R*.55,'#fff1b8',.8);const w=R*.075;c.fillStyle='#070a14';c.fillRect(cx-w,cy-R*1.03,2*w,R*2.06);for(const q of[-1,1])line([[cx+q*w,cy-R],[cx+q*w,cy+R]],R*.012,'#ffffffcc');
  if(o.trail)for(let i=1;i<9;i++)disc(cx,cy+R*o.trail(i*.02),R*.03*(1-i/10),al('#9fd4ff',.5*(1-i/9)));
  if(o.y!=null){glow(cx,cy+R*o.y,R*.22,'#bfe2ff',1);disc(cx,cy+R*o.y,R*.034,'#ffffff')}}
function stars(t,n=130,a=1){for(let i=0;i<n;i++){const x=hh(i,1)*1080,y=hh(i,2)*1500;disc(x,y,1.2+hh(i,3)*2.6,al('#dfeaff',a*(.35+.45*hh(i,4)+.2*sin(t*3+i))))}}
// ---------- rim of the hole ----------
function rim(t,o={}){c.fillStyle=lin(0,1300,[0,'#040816'],[.6,'#12244a'],[1,'#35588e']);c.fillRect(-60,-60,1200,2040);stars(t);glow(840,690,330,'#cfe0ff',.6);disc(840,690,92,'#eef4ff');disc(810,665,18,'#cdd9ee');disc(865,720,26,'#d3def1');
  for(let L=0;L<3;L++){const p=[[-80,1300]];for(let x=-80;x<=1160;x+=40)p.push([x,1010+L*60-90*pow(abs(sin(x*.0042*(1+L*.4)+L*2)),1.4)-24*hh(floor(x/40),L)]);p.push([1160,1300]);poly(p,['#24406f','#1a3059','#122345'][L])}
  c.fillStyle=lin(1080,1920,[0,'#1c2f52'],[.4,'#0e1a33'],[1,'#070d1c']);c.fillRect(-60,1130,1200,900);
  const cy=1330,rx=350,ry=100;c.fillStyle='#2f4877';c.beginPath();c.ellipse(540,cy,rx+44,ry+20,0,0,TAU);c.fill();c.fillStyle='#02040a';c.beginPath();c.ellipse(540,cy,rx,ry,0,0,TAU);c.fill();
  c.save();c.beginPath();c.ellipse(540,cy,rx,ry,0,0,TAU);c.clip();for(let i=0;i<34;i++){const a=PI+i/33*PI,x=540+cos(a)*rx,y=cy+sin(a)*ry;c.fillStyle=mix('#1c2c50','#0a1122',hh(i,8));c.fillRect(x-22,y,44,60+hh(i,9)*90)}glow(540,cy+130,330,'#ff4a24',.55+.15*sin(t*3));c.restore();c.strokeStyle='#7fa8e8';c.lineWidth=5;c.beginPath();c.ellipse(540,cy,rx,ry,0,0,TAU);c.stroke();
  for(let i=0;i<16;i++){const x=hh(i,60)*1080,y=1480+hh(i,61)*400;c.fillStyle='#16264a';c.beginPath();c.ellipse(x,y,20+hh(i,62)*50,10+hh(i,63)*18,0,0,TAU);c.fill()}
  return cy}
// ---------- text ----------
const HOT=new Set(['k12','k35','k2900','core','nothing','speed','halt','miss','forever','only']);
const CH=[];for(const s of SEG){let g=[];s.words.forEach((w,i)=>{g.push(w);const n=g.reduce((a,x)=>a+x[1].length+1,0),nx=s.words[i+1];if(!nx||n+nx[1].length>13||g.length>=3){CH.push({w:g,id:s.id,a:g[0][0]-.03,b:nx?nx[0]-.03:s.end+.12});g=[]}})}
function captions(t){const x=CH.find(x=>t>=x.a&&t<x.b);if(!x)return;const L=x.w.map(w=>w[1].toUpperCase());let f=108;const tot=()=>{c.font=sans(f);return L.reduce((s,w)=>s+c.measureText(w).width,0)+26*(L.length-1)};while(tot()>880)f-=2;const p=1+.12*exp(-(t-x.a)*16);let X=-tot()/2;at_(540,1430,p,0,()=>{c.textAlign='left';c.lineJoin='round';L.forEach((w,i)=>{const on=t>=x.w[i][0]-.03&&(i==L.length-1||t<x.w[i+1][0]-.03);c.strokeStyle='#050810';c.lineWidth=26;c.strokeText(w,X,0);c.fillStyle=on?(HOT.has(x.id)?'#ff4d5e':'#ffd83a'):'#ffffff';c.fillText(w,X,0);X+=c.measureText(w).width+26})})}
const fmt=n=>floor(n).toString().replace(/\B(?=(\d{3})+$)/g,',');
function hud(t,d,a=1){if(a<=0)return;const p=phys(d);c.save();c.globalAlpha=a;const x=74,y0=330,h=800;
  // planet scale on the left
  const Y=k=>y0+h*k/12742;for(const[k0,k1,col]of[[0,35,'#9aa6bd'],[35,2900,'#c94a18'],[2900,5150,'#ff9a2a'],[5150,7592,'#fff0a8'],[7592,9842,'#ff9a2a'],[9842,12707,'#c94a18'],[12707,12742,'#9aa6bd']]){c.fillStyle=al(col,.95);c.fillRect(x-7,Y(k0),14,max(4,Y(k1)-Y(k0)))}
  c.strokeStyle='#050810';c.lineWidth=5;c.strokeRect(x-9,y0-2,18,h+4);glow(x,Y(d),60,'#bfe2ff',.9);disc(x,Y(d),17,'#050810');disc(x,Y(d),12,'#ffffff');
  // counters
  const T0=(s,X,Y,f,col,A)=>{c.font=f;c.textAlign=A;c.lineJoin='round';c.strokeStyle='#050810e0';c.lineWidth=16;c.strokeText(s,X,Y);c.fillStyle=col;c.fillText(s,X,Y)};
  T0((d<100?d.toFixed(1):fmt(d))+' KM',540,262,sans(118),'#ffffff','center');const mm=floor(p.t/60),sc=floor(p.t%60);T0(`${String(mm).padStart(2,'0')}:${String(sc).padStart(2,'0')}`,400,340,sans(52,800),'#9fd4ff','center');T0(p.v.toFixed(1)+' KM/S',680,340,sans(52,800),p.v>9?'#ff4d5e':'#ffd83a','center');c.restore()}
function tag(s,x,y,k,col='#ff3b4e'){if(k<=0)return;const p=min(1,k*6),q=1+.25*exp(-k*14)-.0;at_(x,y,p*q,-.03,()=>{c.font=sans(54);const w=c.measureText(s).width+60;c.fillStyle=col;c.beginPath();c.roundRect(-w/2,-48,w,86,18);c.fill();txt(s,0,16,sans(54),'#ffffff')})}
// ---------- scroll distance in px, integrated from an artistic speed ----------
const VK=[[JP,6],[JP+1.2,46],[T('k12')-.4,95],[T('k12')+.2,26],[T('passed'),30],[T('passed')+.8,110],[T('k35')-.1,100],[T('k35')+.4,34],[T('glow'),46],[T('k2900')-.6,150],[T('k2900')+.4,60],[T('iron')+1.5,80],[T('then')-.1,170],[T('core')-.2,150],[T('core')+.35,3],[T('stop')-.1,2],[T('stop')+.5,170],[T('up'),150],[T('slow1'),80],[T('slow2'),38],[T('mins'),20],[T('light'),12],[T('reach'),7],[T('reach')+.9,0]];
const vel=t=>{if(t<=VK[0][0])return 0;for(let i=1;i<VK.length;i++)if(t<VK[i][0])return lerp(VK[i-1][1],VK[i][1],ss(VK[i-1][0],VK[i][0],t));return 0};
const SC=[0];for(let i=1;i<=TOTAL*FPS+2;i++)SC[i]=SC[i-1]+vel(i/FPS);const scr=t=>{const i=min(SC.length-2,floor(t*FPS));return lerp(SC[i],SC[i+1],t*FPS-i)};
// ---------- shots ----------
const blink=t=>(t*.37)%1<.035;
const osc=t=>-cos((t-T('back')-.1)*lerp(1.7,7.5,ss(T('back')+.6,T('forever'),t))); // cutaway bob, faster and faster
const bobPh=[0];for(let i=1;i<=TOTAL*FPS+2;i++){const t=i/FPS;bobPh[i]=bobPh[i-1]+(t<T('back')?0:lerp(3.0,26,ss(T('back')+.8,T('forever')+.3,t))/FPS)}
const bob=t=>cos(bobPh[clamp(floor(t*FPS),0,bobPh.length-1)]); // +1 bottom rim (Earth cutaway drawn upside down: the far side is at the bottom)
const SH=[
 ['rim',0,t=>{const z=1.06+.05*t;c.translate(540,1150);c.scale(z,z);c.translate(-540,-1150);const cy=rim(t);man(196,cy-262,1.22,0,LOOK(t),{eye:[.55,.9],nod:-.2,blink:blink(t+2.4),mouth:.6})}],
 ['slice',T('through')+.1,t=>{const k=t-T('through')-.1,z=lerp(2.6,1,ss(0,.55,k));c.fillStyle='#03060f';c.fillRect(-60,-60,1200,2040);stars(t);at_(540,840,z,.05*sin(t*.6)-.04,()=>{const y=-1.05+2.1*ss(.45,1.75,k);earth(0,0,400,t,{y,trail:q=>max(-1.05,-1.05+2.1*ss(.45,1.75,k-q))})})}],
 ['leap',T('air')-.12,t=>{const k=t-T('air')+.12;c.translate(540,1150);c.scale(1.1,1.1);c.translate(-540,-1150);const cy=rim(t),j=clamp((t-JP+.38)/.38),f=max(0,t-JP);const x=lerp(196,540,j),y=cy-262-sin(j*PI)*150+(f>0?f*f*2600:0);c.save();c.beginPath();c.rect(-100,-100,1300,cy+100);c.ellipse(540,cy,350,100,0,0,PI);c.clip();man(x,y,1.22,.2*j,j>0?LEAP(j):LOOK(t),{eye:[.4,.8],big:1.1});c.restore()}],
 ['drop',JP+.42,t=>{const P=pal(dist(t));shaft(scr(t),P,vel(t),{t});const top=JP+.42;glow(540,-60-(t-top)*420,620,'#8fc0ff',.8*(1-ss(0,1.4,t-top)));man(540+30*sin(t*2),850,1.32,.12*sin(t*2.3),FALLP(t),{eye:[0,.8],big:1.25,mouth:1.1});tag('NO AIR',540,560,t-T('air')-.95);tag('MELT-PROOF SUIT',540,1230,t-T('suit')-.35,'#2f7de0')}],
 ['kola',T('k12')-.12,t=>{const P=pal(12),s=scr(t),yy=lerp(1500,900,ss(T('k12')-.12,T('k12')+.7,t))-60*ss(T('k12')+.7,T('passed'),t)-(t>T('passed')?s-scr(T('passed')):0);shaft(s,P,vel(t),{t});
   // the drill string stops here
   const X=790;c.fillStyle='#8c97a8';c.fillRect(X-20,-100,40,max(0,yy+100-120));c.fillStyle='#c5cfdd';c.fillRect(X-20,-100,11,max(0,yy+100-120));for(let q=yy-330;q>-100;q-=300){c.fillStyle='#5d6878';c.fillRect(X-30,q,60,44)}
   poly([[X-46,yy-130],[X+46,yy-130],[X+58,yy-40],[X+22,yy+30],[X-22,yy+30],[X-58,yy-40]],'#d9a02c');for(let i=-1;i<2;i++)disc(X+i*32,yy-14+(i?0:22),19,'#8a5f12');
   at_(300,yy-400,1.05,-.03,()=>{c.fillStyle='#0b1220';c.beginPath();c.roundRect(-172,-96,344,186,16);c.fill();c.strokeStyle='#ffd83a';c.lineWidth=7;c.stroke();txt('DEEPEST',0,-34,sans(50),'#ffd83a');txt('DRILL HOLE',0,18,sans(50),'#ffd83a');txt('KOLA · 12.262 KM',0,68,sans(32,800),'#ffffff')});
   man(530,960+20*sin(t*2),1.25,-.1+.12*sin(t*2),FALLP(t,.8),{eye:[ss(T('deepest'),T('deepest')+.4,t)*.9,-.1],big:1.1,mouth:.8});if(t<T('passed'))tag('20 YEARS',540,1240,t-T('years')-.4);if(t>T('passed'))tag('50 SECONDS',540,1240,t-T('passed')-.9,'#2f7de0')}],
 ['crust',T('k35')-.12,t=>{const d=dist(t),y=lerp(1500,-900,(t-T('crust')-.1)/.9),A=pal(20),B=pal(max(d,150));shaft(scr(t),t>T('crust')+.6?B:A,vel(t),{t});
   if(y>-300&&y<2000){c.save();c.beginPath();c.rect(-60,y,1200,2600);c.clip();shaft(scr(t),B,vel(t),{t});c.restore();line([[-60,y],[1140,y]],16,'#ff6a3a');glow(540,y,600,'#ff6a3a',.6);at_(540,y-34,1,0,()=>{txt('END OF THE CRUST',0,0,sans(76),'#ffffff')})}
   man(540,870,1.32,.12*sin(t*2.6),FALLP(t),{eye:[sin(t*3)*.9,.2],big:1.25,mouth:.9,gc:mix('#8fd0ff','#ffb080',ss(T('crust'),T('glow')+.6,t))})}],
 ['iron',T('k2900')-.35,t=>{const d=dist(t),P=pal(max(2900,d));shaft(scr(t),P,vel(t),{t,lq:1});const k=ss(T('then'),T('core')-.1,t);man(540+16*sin(t*30)*k,lerp(840,880,k),1.28,PI+.08*sin(t*3)+0,mixP(FALLP(t),DIVE(t),ss(T('iron'),T('iron')+.7,t)),{eye:[0,-.7],big:1.2,mouth:1,gc:'#ffd0a0'});tag('LIQUID IRON',540,1190,t-T('iron')-1.5,'#c8360a')}],
 ['core',T('core')+.05,t=>{const k=t-T('core');const P=pal(6371);c.fillStyle='#ffdf86';c.fillRect(-60,-60,1200,2040);shaft(scr(t)+k*8,P,2,{t,half:400});glow(540,860,900,'#fff8dc',.9);const r=130+k*46;for(let i=0;i<3;i++){c.strokeStyle=al('#ffffff',.6*(1-((k*.45+i/3)%1)));c.lineWidth=10;c.beginPath();c.arc(540,860,120+((k*.45+i/3)%1)*760,0,TAU);c.stroke()}
   man(540,860+18*sin(t*1.4),1.5,PI-(k*.42),FLOAT(t),{eye:[.2*sin(t),.1],blink:blink(t),glow:.5,gc:'#ffffff',edge:'#7a3300',ec:'#5a2400'});tag('5,400°C',300,520,t-T('sun')-.5,'#c8360a');tag('0 KG',780,560,t-T('nothing'),'#12213d')}],
 ['fast',T('stop')-.03,t=>{const k=t-T('stop'),d=dist(t),P=pal(lerp(6371,8400,ss(0,1.6,k)));const z=k*k*5+k*4;const s=8*ss(0,.8,k);c.translate(sin(t*91)*s,cos(t*77)*s);pov(z,P,{tw:.05+.03*sin(t),st:1.2,end:'#2a0a00'});man(540+24*sin(t*5),880+18*cos(t*6),lerp(.6,.95,ss(0,1.2,k)),.15*sin(t*4),{lean:0,la:[-2.9,-3.0],ra:[2.9,3.05],ll:[-.12,-.05],rl:[.14,.08]},{eye:[0,-.8],big:1.3,mouth:1.4,gc:'#ffe0b0'});tag('35,700 KM/H',540,1190,t-T('speed')-1.35)}],
 ['rise',T('up')-.05,t=>{const d=dist(t),P=pal(d);shaft(-scr(t),P,vel(t),{t,lq:0});man(540+20*sin(t*2),870,1.28,.06*sin(t*2),mixP({lean:0,la:[-2.9,-3.0],ra:[2.9,3.05],ll:[-.12,-.05],rl:[.14,.08]},FALLP(t,.6),ss(T('slow1'),T('mins'),t)),{eye:[0,-.85],big:1.1,mouth:.7,gc:mix('#ffd0a0','#8fd0ff',ss(T('slow1'),T('mins'),t))});if(t>T('slow1')&&t<T('mins'))tag('SLOWING DOWN',540,1190,t-T('slow1')-.1,'#2f7de0')}],
 ['light',T('mins')+.75,t=>{const k=ss(T('mins')+.75,T('reach'),t);pov((t-T('mins'))*2.2,pal(12735),{end:'#05070f'});const r=lerp(26,190,k*k);glow(540,860,r*5,'#9fd4ff',.9);disc(540,860,r,'#dff1ff');man(540,1130-60*k,.8,.05*sin(t*2),FALLP(t,.5),{eye:[0,-1],mouth:.5,big:1.1})}],
 ['edge',T('reach')-.05,t=>{const mt=T('miss')+.1,up=ss(T('reach'),T('second')+.1,t),f=max(0,t-mt),fall=f*f*1500,cam=0;c.fillStyle=lin(0,760,[0,'#3f8fe0'],[1,'#bfe4ff']);c.fillRect(-60,-60,1200,2040);disc(230,470,130,'#ffffff30');disc(230,470,98,'#fff3b050');disc(230,470,68,'#fff8dc');for(const[x,y,s]of[[760,190,1],[480,330,.6]])for(const[a,b,r]of[[-70,8,42],[-15,-16,62],[50,2,48],[100,14,30]])disc(x+a*s+t*6,y+b*s,r*s,'#ffffffd8');
   const P=pal(4);c.save();c.beginPath();c.rect(-60,690,1200,1400);c.clip();shaft(-300-scr(T('reach')),P,0,{t,half:330});c.restore();for(const q of[-1,1]){const x0=540+q*318;poly([[x0,672],[x0,760],[540+q*700,780],[540+q*700,660]],'#4fae4c');for(let i=0;i<26;i++){const x=x0+q*i*11;poly([[x-7,676],[x+7,676],[x+hh(i,4)*14-7+4*sin(t*2+i),640-hh(i,3)*22]],i%2?'#5fc255':'#3f9a42')}}
   const hold=t>T('second')&&t<mt,gx=lerp(400,318,up);man(gx+f*150,lerp(1250,800,up)+fall,1.12,f*1.1,mixP(REACH(up),FALLP(t),clamp(f*3)),{eye:[-.3,-.9],big:1.15+(t>mt?.4:0),mouth:t>mt?1.6:.7,blink:hold&&(t-T('halt')>.1&&t-T('halt')<.2)});
   if(hold&&t>T('halt')){c.save();c.globalAlpha=.1*ss(T('halt'),T('halt')+.1,t);c.fillStyle='#dfefff';c.fillRect(-60,-60,1200,2040);c.restore()}tag('STOPPED',660,900,hold?t-T('halt')-.05:0,'#2f7de0')}],
 ['loop',T('back')+.35,t=>{c.fillStyle='#03060f';c.fillRect(-60,-60,1200,2040);stars(t);const i=clamp(floor(t*FPS),0,bobPh.length-1);earth(540,850,390+10*sin(t),t,{y:1.0*bob(t),trail:q=>bob(t-q)});const n=1+floor(bobPh[i]/PI),q=ss(T('forever'),T('forever')+.5,t),N=floor(lerp(n,99999,pow(q,5)));at_(540,330,1,0,()=>{txt('TRIP',0,-70,sans(56,800),'#9fd4ff');txt(q>=1?'∞':fmt(N),0,70,sans(q>=1?210:150),'#ffffff')})}],
 ['dark',T('notice')-.75,t=>{const n=T('notice'),o=T('only'),P=pal(45),k=t-n+.75,fin=ss(S('only').end-.55,S('only').end-.2,t);shaft(k*900,{rock:'#1d2438',deep:'#04060d',lit:'#33456e',hot:0},24,{t});
   c.fillStyle='#02040a88';c.fillRect(-60,-60,1200,2040);
   // they were there all along
   const G=[[250,520,.62,2.8],[850,640,.7,-2.6],[300,1190,.8,.5],[830,1230,.62,-.4],[540,360,.5,3.1],[170,850,.5,1.7],[930,930,.48,-1.8],[690,400,.42,2.2],[400,700,.36,-2.9]];G.forEach(([x,y,s,r],i)=>{const a=i==0?ss(n+.5,n+1.4,t):ss(o+.15+i*.12,o+.6+i*.12,t);if(a<=0)return;c.save();c.globalAlpha=a;man(x+12*sin(t+i),y+16*sin(t*1.3+i*2),s,r+.08*sin(t+i),FLOAT(t*.5+i),{col:'#46526c',edge:'#05070d',flat:1,glow:0,ec:t>S('only').end-.62+i*.03?'#ff2e43':'#05070d',big:1.1,eye:[clamp((540-x)/300,-1,1)*(abs(r)>1.6?-1:1)*.6,0]});c.restore()});
   const tr=ss(n+1.1,n+1.5,t);man(540,880+10*sin(t*2),1.12,.06*sin(t*2),mixP(FALLP(t,.4),FLOAT(t),tr),{eye:[lerp(0,-.95,tr),lerp(.4,-.75,tr)],big:1+.4*tr,mouth:.5+tr*.7,glow:1-.35*fin})}]];
const FIN=S('only').end+.95;
function draw(t){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.scale(u,u);let i=SH.length-1;while(i&&t<SH[i][1])i--;const[id,t0,f]=SH[i];c.save();f(t);c.restore();
  // edge shade, cut flash
  const g=c.createRadialGradient(540,900,560,540,900,1250);g.addColorStop(0,'#00000000');g.addColorStop(1,id=='core'?'#7a2c0066':'#000000b8');c.fillStyle=g;c.fillRect(0,0,1080,1920);
  const fl={core:1,fast:.7,iron:.4,crust:.25,kola:.3,light:.2}[id]||.0;if(fl&&t-t0<.3){c.fillStyle=al('#fff6dc',fl*(1-(t-t0)/.3));c.fillRect(0,0,1080,1920)}
  if(id=='rim'){at_(540,330,1,0,()=>{for(const[s,y,z,col]of[['WHAT IF YOU',-60,104,'#ffffff'],['FELL THROUGH',52,104,'#ffffff'],['THE EARTH?',178,128,'#ffd83a']]){c.font=sans(z);c.textAlign='center';c.lineJoin='round';c.strokeStyle='#050810';c.lineWidth=26;c.strokeText(s,0,y);c.fillStyle=col;c.fillText(s,0,y)}})}
  const hudOn=!['rim','slice','leap','loop','dark'].includes(id);if(hudOn)hud(t,dist(t),id=='edge'&&t>T('miss')+.2?0:1);
  captions(t);if(t>FIN){c.fillStyle='#000';c.fillRect(0,0,1080,1920)}}
window.info={frames:floor(TOTAL*FPS),fps:FPS,seg:SEG,shots:SH.map(s=>({id:s[0],t:s[1]})),jp:JP,vk:VK,bob:bobPh.filter((_,i)=>i%1==0).map(x=>+x.toFixed(2)),fin:FIN};
window.frame=(i,q=.93)=>{draw(i/FPS);return cv.toDataURL('image/jpeg',q)};window.ready=1;
