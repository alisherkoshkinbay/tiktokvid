// node thumb3d.js cfg.json outprefix  -> one PNG per mode listed in cfg.modes
const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
(async()=>{const cfg=JSON.parse(fs.readFileSync(process.argv[2]));
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}}); p.on('pageerror',e=>{console.log('E',e.message);process.exit(1)}); p.on('console',m=>{if(m.type()==='error')console.log('C',m.text())});
 await p.goto('file://'+__dirname+'/index.html'); await p.waitForFunction('window.ready',null,{timeout:300000});
 for(const mode of cfg.modes){const d=await p.evaluate(c=>window.renderThumb(c),{...cfg,mode});
  fs.writeFileSync(process.argv[3]+mode+'.png',Buffer.from(d.split(',')[1],'base64')); console.log(mode);}
 await b.close();})();
