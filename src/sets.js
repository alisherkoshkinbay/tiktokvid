import {T,V,mesh,rng,lerp,clamp,sph,toon} from './engine.js';
const lathe=(pts,s=28)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),s);
const N={noOutline:1};
function yurt(o={}){const g=new T.Group(),w=o.wall||'#d9cbb4',c=o.trim||'#a5383a',r=o.roof||w;
  const a=mesh(lathe([[2,0],[2,1.35]]),w,N);g.add(a);const b=mesh(lathe([[2.08,1.3],[1.75,1.75],[1.1,2.3],[.55,2.58],[.5,2.7],[0,2.75]]),r,N);g.add(b);
  for(const y of[.35,1.18]){const t=mesh(new T.CylinderGeometry(2.03,2.03,.16,28,1,true),c,N);t.position.y=y;g.add(t)}
  const n=16;for(let i=0;i<n;i++){const q=i/n*6.283+.2;const d=mesh(new T.CircleGeometry(.17,4),c,{noOutline:1});d.position.set(Math.sin(q)*2.03,.77,Math.cos(q)*2.03);d.rotation.y=q;g.add(d)}
  for(let i=0;i<8;i++){const q=i/8*6.283+.39;const d=mesh(new T.CylinderGeometry(.03,.03,1.35,5),c,N);d.position.set(Math.sin(q)*1.42,1.98,Math.cos(q)*1.42);d.rotation.set(0,q,0);d.rotateX(-.95);g.add(d)}
  const cr=mesh(new T.TorusGeometry(.5,.06,8,20).rotateX(Math.PI/2),o.crown||c,N);cr.position.y=2.68;g.add(cr);
  const dr=mesh(new T.BoxGeometry(.95,1.3,.12),o.door||'#7b2b2b',N);dr.position.set(0,.65,1.98);g.add(dr);const fr=mesh(new T.BoxGeometry(1.15,1.42,.1),o.crown||'#5b3320',N);fr.position.set(0,.7,1.96);g.add(fr);
  if(o.light){const l=mesh(new T.BoxGeometry(.7,1.1,.02),o.light,{noOutline:1,unlit:1});l.position.set(0,.6,2.06);g.add(l)}
  g.rotation.y=o.ry||0;g.scale.setScalar(o.s||1);g.position.set(o.x||0,0,o.z||0);return g}
function flame(g,anim,x,y,z,w,h,seed,rot=0){[['#d9431e',1,0],['#f4782b',.74,.03],['#ffd35e',.44,.06]].forEach(([c,k,dz],li)=>{const n=7;const geo=new T.BufferGeometry();const p=new Float32Array((n*2+1)*3+3);const idx=[];
   for(let i=0;i<n;i++)idx.push(i*2,i*2+1,i*2+2);geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(p.length).fill(.57),3));geo.setIndex(idx);
   const m=mesh(geo,c,{noOutline:1,unlit:1});m.position.set(x,y,z);m.rotation.y=rot;g.add(m);const r=rng(seed+li*7),ph=[...Array(n)].map(()=>r()*6.28);
   anim.push(t=>{for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;p.set([(i/n*2-1)*w*k,0,dz],i*6);const H=h*k*(1-u*u*.75)*(.72+.3*Math.sin(t*9+ph[i])+.16*Math.sin(t*17+ph[i]*2));p.set([u*w*k+.07*w*Math.sin(t*7+ph[i]),H,dz],i*6+3)}p.set([w*k,0,dz],n*6);geo.attributes.position.needsUpdate=true})})}
function spruce(x,z,s,col='#1f4a45',tr='#3b2a2a'){const g=new T.Group();const t=mesh(new T.CylinderGeometry(.07,.1,.7,7),tr,N);t.position.y=.35;g.add(t);for(let i=0;i<4;i++){const c=mesh(new T.ConeGeometry(.85-.17*i,1.1,9),col,N);c.position.y=1+i*.62;c.rotation.y=i;g.add(c)}g.position.set(x,0,z);g.scale.setScalar(s);return g}
function birch(x,z,s,r,tint='#cfe0d2',mark='#1b3a36'){const g=new T.Group();const h=9;const t=mesh(new T.CylinderGeometry(.09,.17,h,10),tint,N);t.position.y=h/2;g.add(t);
  for(let i=0;i<11;i++){const m=mesh(new T.BoxGeometry(.14+r()*.1,.035+r()*.05,.02),mark,{noOutline:1,unlit:1});const a=(r()-.5)*2;const y=.3+i*.62+r()*.3,R=.17-.08*y/h;m.position.set(Math.sin(a)*R,y,Math.cos(a)*R);m.rotation.y=a;g.add(m)}
  for(let i=0;i<5;i++){const b=mesh(new T.CylinderGeometry(.015,.035,1.5,5).translate(0,.75,0),tint,N);b.position.y=3.4+i*.8;b.rotation.set(0,r()*6,0);b.rotateZ(.9);g.add(b)}
  g.position.set(x,0,z);g.rotation.z=(r()-.5)*.09;g.scale.setScalar(s);return g}
function grass(g,anim,n,col,area,h,seed,hole=1.2){const r=rng(seed);const geo=new T.BufferGeometry(),p=[],nn=[];const bl=[];for(let i=0;i<n;i++){const x=(r()-.5)*area[0],z=area[1]+r()*(area[2]-area[1]);if(Math.abs(x)<hole&&z>-1.5&&z<3)continue;const H=h*(.5+r()*.8);bl.push([x,z,H,r()*6,(r()-.5)*.14]);const w=.016+.008*r();p.push(x-w,0,z,x+w,0,z,x,H,z);for(let k=0;k<3;k++)nn.push(.5,.8,.6)}
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.add(mesh(geo,col,{noOutline:1,unlit:1}));const a=geo.attributes.position;
  anim.push(t=>{bl.forEach((b,i)=>a.setX(i*3+2,b[0]+b[4]+.09*b[2]/h*Math.sin(t*2+b[0]*.8+b[3]*.2)));a.needsUpdate=true})}
function patches(g,n,col,seed,sz=.5,area=14){const r=rng(seed);for(let i=0;i<n;i++){const m=mesh(new T.CircleGeometry(1,18).rotateX(-Math.PI/2),col[i%col.length],{noOutline:1,unlit:1});const s=sz*(.3+r());m.scale.set(s*2.2,1,s*.8);m.position.set((r()-.5)*area,.002+i*.00015,6-r()*area);g.add(m)}}
function tulips(g,n,seed,area=[14,-9,5],col=['#d8323c','#ef6a4a']){const r=rng(seed);for(let i=0;i<n;i++){const x=(r()-.5)*area[0],z=lerp(area[1],area[2],r());if(Math.abs(x)<1&&z>-2)continue;const h=.2+r()*.16;const s=mesh(new T.CylinderGeometry(.008,.01,h,4),'#3f3a4a',{noOutline:1,unlit:1});s.position.set(x,h/2,z);g.add(s);const b=mesh(lathe([[0,0],[.045,.03],[.05,.07],[.03,.13]],6),col[i%2],N);b.position.set(x,h,z);g.add(b)}}
function balbal(x,z,s,ry){const g=new T.Group();const b=mesh(new T.CylinderGeometry(.22,.3,1.3,8),'#5b4668',{hi:'#8a6680',noOutline:1});b.position.y=.6;g.add(b);const h=mesh(sph(.23,10,8),'#5b4668',{hi:'#8a6680',noOutline:1});h.position.y=1.42;g.add(h);g.position.set(x,0,z);g.rotation.set(0,ry,.08);g.scale.setScalar(s);return g}
function tug(x,z,h,col='#b3262e'){const g=new T.Group();const p=mesh(new T.CylinderGeometry(.04,.05,h,7),'#3a2430',N);p.position.y=h/2;g.add(p);const c=mesh(new T.ConeGeometry(.2,.75,9),'#e8dcc8',N);c.position.y=h-.45;g.add(c);const b=mesh(sph(.1,10,8),'#e2a93a',N);b.position.y=h;g.add(b);
  const f=mesh(new T.PlaneGeometry(1.1,.7,8,1).translate(.55,0,0),col,N);f.position.y=h-1.2;g.add(f);g.userData.f=f;g.position.set(x,0,z);return g}

const mk=(b)=>{const g=new T.Group(),anim=[];b(g,anim);return{g,anim}};
export const SETS={
 steppe:{sky:['#2c1f45','#8d3f5e','#f08a4b','#f7b267'],ground:['#7d3f5e','#45264a','#241733'],sun:{az:0,el:.15,r:.155,c:'#fff0c2',halo:'#ff9a5a'},
  hills:[['#b1546a',.06,.05,3],['#7c3d63',.035,.04,9]],clouds:'#f2a07a',part:'petal',shade:'#6a4f8c',shadow:'#33193b',light:[.55,.75,.5],
  ...mk((g,a)=>{patches(g,26,['#6d3657','#5b2e51','#8b4a62'],2,.7);grass(g,a,1500,'#4b2850',[16,-11,-1.5],.55,3);grass(g,a,260,'#3a1f42',[12,-1.5,3],.35,8,1.6);tulips(g,46,5);g.add(balbal(-3.1,-6,1.1,.3),balbal(3.6,-8,1.2,-.4))})},
 dawn:{sky:['#5a7fb0','#c79bb5','#ffc08a','#ffe0a3'],ground:['#b98a72','#7a6a5e','#46505a'],sun:{az:0,el:.1,r:.15,c:'#fffbe0',halo:'#ffd48a'},
  hills:[['#d99a96',.07,.05,4],['#a37a8c',.04,.04,8]],clouds:'#ffe3c4',part:'petal',shade:'#7d6f9c',shadow:'#4d4a58',light:[.45,.8,.5],
  ...mk((g,a)=>{patches(g,24,['#a67c68','#8e7a63','#c49a7c'],7,.7);grass(g,a,1500,'#6f7a55',[16,-11,-1.5],.55,3);grass(g,a,240,'#56663f',[12,-1.5,3],.32,8,1.3);tulips(g,90,6)})},
 fire:{sky:['#160f2c','#4a1c42','#b23a35','#f0702f'],ground:['#5a2738','#321b34','#1a1022'],hills:[['#5c2244',.06,.05,3],['#3a1838',.035,.03,8]],clouds:'#30173a',part:'ember',shade:'#5a3560',shadow:'#150b1c',light:[.2,.7,.75],
  ...mk((g,a)=>{patches(g,24,['#43202f','#2b1730','#6b2d33'],4,.8);const o={wall:'#8a5a58',roof:'#6b4350',trim:'#4a1c33',light:'#ff9a3a',crown:'#2e1528'};
   g.add(yurt({...o,x:0,z:-5.2,s:1.25}),yurt({...o,x:-6.2,z:-8,s:1.2,ry:.4}),yurt({...o,x:6.2,z:-8.5,s:1.2,ry:-.4}));
   flame(g,a,0,3.1,-5,1.6,2.4,1);flame(g,a,-1.9,1.5,-3.6,.9,1.7,2);flame(g,a,2,1.4,-3.6,1,1.9,3);flame(g,a,-2.7,0,-2.7,.9,1.5,4);flame(g,a,2.8,0,-2.8,.9,1.4,5);flame(g,a,-6.2,2.7,-7.6,1.8,2.6,6);flame(g,a,6.2,2.7,-8,1.8,2.7,7);flame(g,a,-4.6,0,-5,1,1.6,8);flame(g,a,4.7,0,-5.2,1,1.8,9);})},
 forest:{sky:['#0d2a33','#1c4c4c','#4b8a72','#86bd93'],ground:['#2f665a','#1b4543','#0d2529'],hills:[['#3a7566',.12,.06,4],['#28594f',.06,.05,7]],clouds:'#123640',part:'rain',shade:'#3e6a78',shadow:'#0b2226',light:[.4,.8,.5],
  ...mk((g,a)=>{patches(g,30,['#285a50','#1f4a46','#37705f'],3,.7);const r=rng(12);for(let i=0;i<34;i++){const z=-2.4-r()*10;const f=clamp((-z-2)/10);const c=new T.Color('#d5e6d2').lerp(new T.Color('#4f8d76'),f*.95);g.add(birch((r()-.5)*(9+-z),z,.9+r()*.4,r,'#'+c.getHexString(),'#1f4a45'))}
   for(let i=0;i<9;i++)g.add(spruce((r()-.5)*20,-8-r()*6,1.4+r(),'#28594f','#28594f'));grass(g,a,1300,'#1c4a42',[16,-10,-1.4],.5,3);grass(g,a,160,'#173e3a',[11,-1.4,3],.3,6,2.2)})},
 snow:{sky:['#2b3168','#66609f','#c08bb0','#f3b8a6'],ground:['#d9d2ea','#a9a4d0','#6a6ba4'],hills:[['#a996c6',.3,.16,5,1],['#7c78b4',.19,.12,8,1],['#5b5c9c',.05,.05,10]],clouds:'#a98fc0',part:'snow',shade:'#6f6ab0',shadow:'#8380ba',light:[-.45,.75,.55],
  ...mk((g,a)=>{patches(g,26,['#c8c1e0','#b9b3d8','#e6e0f2'],6,.9);const r=rng(8);for(let i=0;i<26;i++){const x=(r()-.5)*24,z=-6-r()*8;g.add(spruce(x,z,.9+r()*.9,r()>.5?'#474a86':'#3c3f78','#2d2a55'))}
   for(let i=0;i<9;i++){const m=mesh(new T.DodecahedronGeometry(.3+r()*.5),'#7f7bb2',{hi:'#efeaf8',noOutline:1});m.position.set((r()<.5?-1:1)*(2.8+r()*4),.1,-1.5-r()*4);m.rotation.set(r()*3,r()*3,0);g.add(m)}})},
 night:{sky:['#0c1234','#1c2660','#3a4590','#5b63ad'],ground:['#39448a','#232c66','#10153a'],sun:{az:0,el:.36,r:.19,c:'#fdf0c8',halo:'#8089cc',moon:1},hills:[['#2c3576',.09,.06,4],['#202860',.05,.04,8]],clouds:'#18205a',part:'petal',stars:1,shade:'#4b52a0',shadow:'#121742',light:[.45,.8,.55],
  ...mk((g,a)=>{patches(g,30,['#303a7a','#293270','#434e98'],5,.8);g.add(yurt({x:0,z:-9,s:1.45,wall:'#b9b6d4',roof:'#8d8fc0',trim:'#a5333f',crown:'#e2a93a',light:'#ffd98a',door:'#7b2b2b'}),yurt({x:-7.4,z:-9.5,s:1.3,ry:.4,wall:'#8b8cba',roof:'#6a6da6',trim:'#7c2f4a',light:'#ffc870'}),yurt({x:7.4,z:-9.5,s:1.3,ry:-.4,wall:'#8b8cba',roof:'#6a6da6',trim:'#7c2f4a',light:'#ffc870'}));
   for(const x of[-3.9,3.9]){const u=tug(x,-4.2,4.6);if(x>0)u.userData.f.scale.x=1;g.add(u);const p=u.userData.f.geometry.attributes.position;a.push(t=>{for(let i=0;i<p.count;i++){const k=p.getX(i);p.setZ(i,.16*k*Math.sin(k*5-t*6))}p.needsUpdate=true});
    const b=mesh(lathe([[.06,0],[.06,.7],[.26,.95],[.3,1.1]],10),'#3a2f55',N);b.position.set(x*.78,0,-3.6);g.add(b);flame(g,a,x*.78,1.05,-3.6,.26,.65,x>0?3:9)}
   const r=rng(5);for(let i=0;i<14;i++)g.add(spruce((r()-.5)*34,-14-r()*3,1.5+r(),'#1a2156','#141a48'));grass(g,a,420,'#1d2560',[16,-6,-1.4],.3,3,3)})},
};
export {lathe,flame,spruce,grass,patches};
