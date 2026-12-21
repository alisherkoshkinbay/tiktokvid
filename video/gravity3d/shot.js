const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const [page,out]=process.argv.slice(2);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',e=>console.log('E',e.message)); p.on('console',m=>{if(!m.text().includes('GPU stall'))console.log('C',m.text())});
 await p.goto('file://'+__dirname+'/'+page); await p.waitForFunction('window.ready',null,{timeout:60000});
 const d=await p.evaluate(()=>window.shot());
 require('fs').writeFileSync(out,Buffer.from(d.split(',')[1],'base64')); await b.close();})();
