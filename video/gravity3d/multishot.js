const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const [page,out,shots]=process.argv.slice(2);
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 p.on('pageerror',e=>console.log('E',e.message)); p.on('console',m=>{if(!m.text().includes('GPU stall'))console.log('C',m.text())});
 await p.goto('file://'+__dirname+'/'+page+'#'+encodeURIComponent(shots)); await p.waitForFunction('window.ready',null,{timeout:120000});
 const n=await p.evaluate('window.n');
 for(let i=0;i<n;i++){const t0=Date.now();const d=await p.evaluate(i=>window.shot(i),i);
 require('fs').writeFileSync(out+i+'.jpg',Buffer.from(d.split(',')[1],'base64')); console.log(i,Date.now()-t0,'ms');}
 await b.close();})();
