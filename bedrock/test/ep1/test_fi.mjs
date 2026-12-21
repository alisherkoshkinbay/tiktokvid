// The Forgotten Island EP1 against the validating mock (run with OCEAN=1 TEST=test_fi.mjs PACK=fi_bp).
import { Player, R, runTicks, _all, _blockAt } from './mock.mjs';
import { LENGTH as LENGTH1, BEATS as BEATS1 } from './story.js';
import { LENGTH2, BEATS2 } from './story2.js';
import { LENGTH3, BEATS3 } from './story3.js';
import { LENGTH_NPH } from './storynph.js';
import { LENGTH_HP } from './storyhp.js';
import { LENGTH_MTN } from './storymtn.js';
import { LENGTH_CABIN } from './storyhill.js';
import { LENGTH_HOUSE } from './storyhouse.js';
const EPS = process.env.EP || '1', HP = EPS === 'hp', MTN = EPS === 'mtn', CAB = EPS === 'cabin', HSE = EPS === 'house', NPH = EPS === 'nph' || HP || MTN || CAB || HSE, EP = NPH ? 9 : Number(EPS), LENGTH = HSE ? LENGTH_HOUSE : CAB ? LENGTH_CABIN : MTN ? LENGTH_MTN : HP ? LENGTH_HP : NPH ? LENGTH_NPH : EP === 3 ? LENGTH3 : EP === 2 ? LENGTH2 : LENGTH1, BEATS = NPH ? [] : EP === 3 ? BEATS3 : EP === 2 ? BEATS2 : BEATS1;
import './main.js';
import { S } from './core.js';
import { R as F, U, P, trailY } from './world.js';
import { render } from './raycast.mjs';
const SHOTS = process.env.SHOTS ? (process.env.AT ? process.env.AT.split(",").map(Number) : EP === 2 ? [0.5, 2.5, 4.5, 7, 9, 10.6, 12.5, 14, 15.6, 17.5, 19.3, 21, 23, 25, 26.8, 29, 31, 33, 35, 38.2, 40, 42, 44, 46, 48, 51, 55, 57, 60, 63, 66, 69, 72, 74, 77, 80] : [2, 5.8, 7.5, 11, 15, 19, 24, 30, 35, 38.5, 43.5, 47, 50, 54, 58, 61.5, 65.2, 69, 72.5, 77, 81, 85, 89, 93, 97, 101.5, 105.5, 110, 114, 118, 121]) : [];
const BOX = { 'fi:plane': [1.3, 2.6, [200, 50, 40]], 'fi:explorer': [0.3, 1.8, [40, 70, 200]], 'minecraft:warden': [0.45, 2.9, [20, 90, 100]], 'minecraft:enderman': [0.3, 2.9, [10, 10, 10]],
  'minecraft:ender_crystal': [0.5, 2, [230, 120, 230]], 'minecraft:parrot': [0.25, 0.6, [230, 40, 40]], 'minecraft:bat': [0.25, 0.5, [60, 40, 30]], 'minecraft:ocelot': [0.3, 0.7, [220, 190, 80]],
  'minecraft:zombie': [0.3, 1.9, [40, 160, 60]], 'minecraft:creeper': [0.3, 1.7, [90, 230, 90]], 'minecraft:iron_golem': [0.7, 2.7, [220, 220, 210]],
  'minecraft:chicken': [0.25, 0.8, [240, 240, 240]], 'minecraft:ravager': [1, 2.2, [90, 80, 70]], 'minecraft:ender_dragon': [4, 4, [30, 10, 40]], 'minecraft:wither': [0.6, 3.5, [30, 30, 30]] };
const warn = []; console.warn = m => warn.push(`[t=${(R.tick / 20).toFixed(2)}] ${m}`);
const p = new Player({ x: 10.4, y: 80, z: -5.6 }, Number(process.env.YAW || 0));
globalThis.__loaded = false; globalThis.__JOBDBG = !!process.env.JOBDBG;
globalThis.__fire({ id: HSE ? 'video:house' : CAB ? 'video:cabin' : MTN ? 'video:mountain' : HP ? 'video:mobs' : NPH ? 'video:nph' : EP === 3 ? 'video:ep3' : EP === 2 ? 'video:ep2' : 'video:start', sourceEntity: p });
runTicks(40); globalThis.__loaded = true;
let storyStart = 0;
const checkpoints = [], off = [];
const rel = l => { const d = { x: l.x - F.o.x, z: l.z - F.o.z }; return { u: d.x * F.f.x + d.z * F.f.z, w: d.x * F.r.x + d.z * F.r.z }; };
runTicks(20 * (LENGTH + 40), t => {
  if (!storyStart && S.steve) storyStart = t;
  if (!storyStart || !S.steve || !S.steve.isValid) return;
  const ts = (t - storyStart) / 20, l = S.steve.location, { u, w } = rel(l);
  if (SHOTS.some(x => Math.abs(x - ts) < 0.025) && R.lastCam) {
    if (process.env.AT) for (const e of _all.filter(e => e.isValid && /enderman|warden/.test(e.typeId))) { const r = rel(e.location); console.log('ENT', ts, e.typeId, r.u.toFixed(1), r.w.toFixed(1), (e.location.y - F.GY).toFixed(1), 'cam', JSON.stringify(rel(R.lastCam.location))); }
    if (process.env.CAMLOG) { const c = R.lastCam.location, r = rel(c); console.log('CAM', ts.toFixed(1), r.u.toFixed(1), r.w.toFixed(1), (c.y - F.GY).toFixed(1), 'steve', u.toFixed(1), w.toFixed(1), (l.y - F.GY).toFixed(1)); }
    const ents = _all.filter(e => e.isValid && BOX[e.typeId]).map(e => ({ location: e.location, box: BOX[e.typeId] }));
    render(`${process.env.SHOTS}/f${ts.toFixed(1).padStart(5, '0')}.ppm`, R.lastCam, _blockAt, ents, { glow: ts > 94, ...(process.env.RW ? { w: +process.env.RW, h: +process.env.RH, fov: +process.env.FOV } : {}) });
  }
  if (process.env.TRACE && ts >= +process.env.TRACE && ts < +process.env.TRACE + 1.5) console.log('TR', ts.toFixed(2), u.toFixed(2), w.toFixed(2), (l.y - F.SW).toFixed(2));
  if ((t - storyStart) % 20 === 0) {
    const plane = _all.find(e => e.typeId === 'fi:plane');
    const pr = plane ? rel(plane.location) : { u: NaN };
    checkpoints.push(`${ts.toFixed(0).padStart(4)}s u=${u.toFixed(1).padStart(6)} w=${w.toFixed(1).padStart(5)} y-GY=${(l.y - F.GY).toFixed(2).padStart(6)}  plane u=${pr.u.toFixed(1)} y-SW=${plane ? (plane.location.y - F.SW).toFixed(2) : '-'}`);
  }
  // after he leaves the plane he should stand on the planned floor (except in the jump)
  const check = EP >= 3 ? false : EP === 2 ? ts < 37.5 && !(ts > 10.4 && ts < 11.2) && !(ts > 18.9 && ts < 20) : ts > 29.5 && ts < 122;
  if (check && u > 138 && Math.abs(w) < 3) {
    const want = trailY(Math.floor(u));
    if (Math.abs(l.y - want) > 0.7) off.push(`${ts.toFixed(1)}s u=${u.toFixed(1)} y=${(l.y - F.GY).toFixed(2)} want ${(want - F.GY).toFixed(2)}`);
  }
});
if (process.env.PROBE) for (const q of process.env.PROBE.split(';')) { const [u, w, y] = q.split(',').map(Number); const p = P(u + 0.5, w + 0.5, F.GY + y); console.log('PROBE', q, _blockAt(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))); }
console.log('sea level SW:', F.SW, 'GY:', F.GY, '| prep seconds:', (storyStart / 20).toFixed(1), '| story length:', LENGTH, '| frame f =', JSON.stringify(F.f));
console.log('Explorer route (every second):'); checkpoints.forEach(c => console.log('  ' + c));
console.log('off the planned floor:', off.length, [...new Set(off.map(o => o.split('s ')[0].split('.')[0] + 's ' + o.split(' ')[1]))].slice(0, 30).join(' | '));
console.log('commands:', R.cmds, 'fills:', R.fills, 'camera calls:', R.cams, 'camera inside block:', R.camInBlock || 0, [...(R.camInBlockAt || [])].join(','), 'property sets:', R.props);
console.log('spawns:', JSON.stringify(R.spawns));
console.log('particles:', [...R.particles].join(', '));
console.log('sounds:', [...R.sounds].join(', '));
console.log('fog:', R.fog.join(', '), '| anim/events:', Object.entries(R.events.reduce((a, e) => (a[e] = (a[e] || 0) + 1, a), {})).map(x => x.join('×')).join(' '));
console.log('items:', R.items);
console.log('titles:', JSON.stringify(R.titles || []));
console.log('camera cleared:', !!R.cleared, '| player mode at end:', p.mode, '| messages:', R.messages);
// walkability of the route
const bad = [];
for (let u = U.jetty[0]; EP < 3 && u <= 247; u++) {
  const y = trailY(u), c = P(u + 0.5, 0.5, 0), x = Math.floor(c.x), z = Math.floor(c.z);
  const w0 = u <= U.bayEnd ? -3 : 0;
  const cc = P(u + 0.5, w0 + 0.5, 0), xx = Math.floor(cc.x), zz = Math.floor(cc.z);
  const below = _blockAt(xx, Math.ceil(y) - 1, zz), feet = _blockAt(xx, Math.floor(y + 0.01), zz), hd = _blockAt(xx, Math.floor(y) + 1, zz);
  const okFeet = /air|grass|fern|carpet|vine|slab/.test(feet) || (y % 1 !== 0 && /slab/.test(_blockAt(xx, Math.floor(y), zz)));
  if (/air|water|grass$|fern/.test(below) && y % 1 === 0 || !okFeet || !/air|vine|light/.test(hd)) bad.push(`${u}:${below}/${feet}/${hd}`);
}
console.log('route cells not walkable:', bad.length, bad.slice(0, 20));
globalThis.__fire({ id: 'video:reset', sourceEntity: p }); runTicks(60);
console.log('after reset:', R.messages.at(-1), '| live tagged entities:', _all.filter(e => e.isValid && e.tags.includes('fi_ep1')).length);
console.log('narration beats:', BEATS.length);
console.log('ERRORS:', R.errors.length); R.errors.slice(0, 40).forEach(e => console.log('  ' + e));
console.log('WARNINGS (caught exceptions):', warn.length); warn.slice(0, 40).forEach(e => console.log('  ' + e));
