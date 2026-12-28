// Narration timing for THE BOTTOM. words.json: [start, end, [[time, word]…]] per phrase of voice/ocean/n.mp3 (local forced alignment).
const P=await(await fetch('/ocean/words.json')).json();
const D='sink:.35 breath:.3 d40:1.0 turn:.3 dont:.35 d200:1.1 dying:.35 d332:1.1 scuba:.3 down15:.45 up:.4 hrs:.3 d1000:1.2 dark:.55 lights:.9 alive:.5 d3800:1.75 titanic:.45 third:.6 d8300:1.35 fish:.4 below:.5 alone:.35 d8800:1.25 everest:.35 d9000:1.2 y1960:.35 window:.2 kept:1.3 d10900:1.4 bottom:.45 press:.5 nothing:.9 found:.8 lying:.25 bag:1.1'.split(' ').map(x=>x.split(':'));
if(D.length!=P.length)throw Error('phrase count '+D.length+' '+P.length);
let t=0;export const SEG=P.map(([a,b,w],i)=>{const [id,g]=D[i];a=Math.max(0,a-.04);b+=.1;t+=+g;const s={id,file:'n',a,b,t,d:b-a};t+=b-a;s.end=t;s.words=w.map(q=>[s.t+q[0]-a,q[1]]);return s});
{const e=SEG.find(s=>s.id=='everest');SEG.peak={t:e.words.find(w=>w[1]=='its')[0]}}
export const at=id=>id=='peak'?SEG.peak:SEG.find(s=>s.id==id);export const END=t;
