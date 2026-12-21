// node thumbrender.js cfg.json out.png
const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
(async()=>{const cfgs=JSON.parse(fs.readFileSync(process.argv[2]));
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}}); p.on('pageerror',e=>console.log('E',e.message));
 await p.goto('file://'+__dirname+'/thumb.html'); await p.waitForFunction('window.ready',null,{timeout:180000});
 for(const [name,cfg] of Object.entries(cfgs)){const d=await p.evaluate(c=>window.thumb(c),cfg);
  fs.writeFileSync(process.argv[3]+name+'.png',Buffer.from(d.split(',')[1],'base64'));}
 await b.close();})();
