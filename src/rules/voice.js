// Narration timing for FIVE RULES. words.json: [start, end, [[time, word]…]] per phrase of voice/rules/n.mp3 (local forced alignment).
const P=await(await fetch('/rules/words.json')).json();
// id and the pause inserted before each phrase
const D='hook:.12 broke:.4 found:.45 r1:.6 lock:.35 easy:.75 r2:.7 knocks:.35 count:.25 three:.55 four:1.75 isnot:.9 open:1.5 r3:.75 man:.4 move:.4 r4:.6 ifmoves:.35 lights:.4 breathe:.4 am:.9 gone:.5 off:.6 held:.55 ear:.8 else:.45 back:1.2 last:.25 r5:.55 six:.4 counted:.5 seven:1.5 room:.55 desk:.35 myback:.35 screen:.6 turned:.45 smiled:.7 hadnt:.9 reading:.8 guard:.4 left:.4'.split(' ').map(x=>x.split(':'));
let t=0;export const SEG=P.map(([a,b,w],i)=>{const [id,g]=D[i];a=Math.max(0,a-.04);b+=.1;t+=+g;const s={id,file:'n',a,b,t,d:b-a};t+=b-a;s.end=t;s.words=w.map(q=>[s.t+q[0]-a,q[1]]);return s});
export const at=id=>SEG.find(s=>s.id==id);export const END=t;
