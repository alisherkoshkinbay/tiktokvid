const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const [out,...ts]=process.argv.slice(2);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 await p.goto('file://'+__dirname+'/index.html'); await p.waitForFunction('window.ready',null,{timeout:180000});
 await p.evaluate(()=>window.CLEAN=true);
 for(const t of ts){const d=await p.evaluate(t=>window.renderFrame(t,0),parseFloat(t));
 require('fs').writeFileSync(out+t+'.jpg',Buffer.from(d.split(',')[1],'base64'));}
 await b.close();})();
