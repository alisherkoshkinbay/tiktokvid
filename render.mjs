// node render.mjs preview <step>   |  node render.mjs seg <k> <n>  |  node render.mjs info  |  node render.mjs at <w> <frames,...>
import http from 'http';import fs from 'fs';import path from 'path';import {spawn} from 'child_process';import {createRequire} from 'module';
let chromium;try{({chromium}=createRequire(import.meta.url)('playwright'))}catch{({chromium}=createRequire('/')('playwright'))}
const root=path.dirname(new URL(import.meta.url).pathname);const [mode,a,b]=process.argv.slice(2);const EP=process.env.EP||'';const OUT=root+'/out'+(EP?'/'+EP:'');fs.mkdirSync(OUT,{recursive:true});
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=u.startsWith('/three/')?root+'/node_modules/three/build/'+path.basename(u):root+'/src/'+(u=='/'?'index.html':u.replace(/\.\./g,'').slice(1));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('js')?'text/javascript':'text/html'});r.end(fs.readFileSync(f))}).listen(0);
const w=mode=='seg'?1080:mode=='at'?+a:360;const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const pg=await br.newPage();pg.on('pageerror',e=>console.error('ERR',e.message));pg.on('console',m=>['error','warning'].includes(m.type())&&console.error(m.text().slice(0,600)));
await pg.goto(`http://localhost:${srv.address().port}/?w=${w}&ep=${EP}`);await pg.waitForFunction('window.ready',null,{timeout:60000});
const info=await pg.evaluate('info');fs.mkdirSync(root+'/out',{recursive:true});fs.writeFileSync(OUT+'/info.json',JSON.stringify(info));
const get=async(i,q)=>Buffer.from((await pg.evaluate(([i,q])=>frame(i,q),[i,q])).split(',')[1],'base64');
if(mode=='info')console.log(info.frames/info.fps,'s');
if(mode=='preview'||mode=='at'){const d=OUT+'/preview';fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});const L=mode=='at'?b.split(',').map(Number):[...Array(Math.ceil(info.frames/+a)).keys()].map(i=>i*+a);let n=0;for(const i of L)fs.writeFileSync(`${d}/${String(n++).padStart(4,'0')}.jpg`,await get(i,.9))}
if(mode=='seg'){const N=info.frames,s=Math.floor(N*a/b),e=Math.floor(N*(+a+1)/b);const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','19','-maxrate','8M','-bufsize','16M','-pix_fmt','yuv420p',`${OUT}/seg${a}.mp4`],{stdio:['pipe','inherit','inherit']});
 for(let i=s;i<e;i++){if(!ff.stdin.write(await get(i,.96)))await new Promise(r=>ff.stdin.once('drain',r));if((i-s)%100==0)console.log(a,i-s,'/',e-s)}ff.stdin.end();await new Promise(r=>ff.on('close',r))}
await br.close();srv.close();
