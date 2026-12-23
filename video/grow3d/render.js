// node render.js f0 f1 out.mp4  -> renders frames [f0,f1) at 24fps
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const {spawn}=require('child_process');
(async()=>{const [f0,f1]=process.argv.slice(2,4).map(Number); const out=process.argv[4];
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',e=>{console.log('E',e.message);process.exit(1)});
 await p.goto('file://'+__dirname+'/index.html'); await p.waitForFunction('window.ready',null,{timeout:180000});
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-r','24',out],{stdio:['pipe','inherit','inherit']});
 const T=Date.now();
 for(let f=f0;f<f1;f++){const d=await p.evaluate(([t,f])=>window.renderFrame(t,f),[f/24,f]);
  const buf=Buffer.from(d.split(',')[1],'base64');
  if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
  if((f-f0)%120==0) console.log(out,f,((Date.now()-T)/1000/(f-f0+1)).toFixed(2),'s/f');}
 ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); console.log('DONE',out);})();
