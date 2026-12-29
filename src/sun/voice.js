// Narration timing for THE SUN IS GONE. words.json: [start, end, [[time, word]…]] per phrase of voice/sun/n.mp3 (local forced alignment).
const P=await(await fetch('/sun/words.json')).json();
const D='gone:.5 nobody:.45 blue:.45 kids:.35 because:.45 eight:.5 ghost:.35 three:.75 two:.5 one:.5 dark:.85 moon:2.3 goes:.2 then:.75 onebyone:.25 hours:.2 planets:.35 hold:.8 line:.5 into:.45 week:.95 w2:.3 month:.6 m2:.3 year:.7 y2:.35 y3:.4 air:.8 freeze:.2 falls:.55 snow:.4 deep:1.0 alive:.3 never:.45 scary:.8 look:.45 if:.6 know:.5'.split(' ').map(x=>x.split(':'));
if(D.length!=P.length)throw Error('phrase count '+D.length+' '+P.length);
let t=0;export const SEG=P.map(([a,b,w],i)=>{const [id,g]=D[i];a=Math.max(0,a-.04);b+=.1;t+=+g;const s={id,file:'n',a,b,t,d:b-a};t+=b-a;s.end=t;s.words=w.map(q=>[s.t+q[0]-a,q[1]]);return s});
// moments inside a longer phrase
const word=(id,re)=>({t:SEG.find(s=>s.id==id).words.find(w=>re.test(w[1]))[0]});
const X={speed:word('line',/^at$/),vents:word('deep',/^beside$/)};
export const at=id=>X[id]||SEG.find(s=>s.id==id);export const END=t;
