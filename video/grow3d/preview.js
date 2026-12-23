// node preview.js out_prefix t1 t2 ...
const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const [out,...ts]=process.argv.slice(2);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',e=>{console.log('E',e.message);process.exit(1)}); p.on('console',m=>{if(!m.text().includes('GPU stall'))console.log('C',m.text())});
 await p.goto('file://'+__dirname+'/index.html'); await p.waitForFunction('window.ready',null,{timeout:180000});
 for(const t of ts){const t0=Date.now(); const d=await p.evaluate(t=>window.renderFrame(t,0),parseFloat(t));
 require('fs').writeFileSync(out+t+'.jpg',Buffer.from(d.split(',')[1],'base64')); console.log(t,Date.now()-t0,'ms');}
 await b.close();})();
