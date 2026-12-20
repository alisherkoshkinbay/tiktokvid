import { Player, R, runTicks, _all } from './mock.mjs';
import { LENGTH } from './story.js';
import './main.js';
import { S } from './core.js';
import { R as F, U, P, T } from './world.js';
const warn = []; console.warn = m => warn.push(`[t=${(R.tick / 20).toFixed(2)}] ${m}`);
const p = new Player({ x: 10.4, y: 80, z: -5.6 }, Number(process.env.YAW || 0));
globalThis.__loaded = false;
globalThis.__fire({ id: 'video:start', sourceEntity: p });
runTicks(40); globalThis.__loaded = true; // chunks "load" after 2 s
let storyStart = 0;
const checkpoints = [];
runTicks(20 * 140, t => {
  if (!storyStart && S.steve) storyStart = t;
  if (storyStart && (t - storyStart) % 20 === 0 && S.steve && S.steve.isValid) {
    const l = S.steve.location, d = { x: l.x - F.o.x, z: l.z - F.o.z };
    const u = d.x * F.f.x + d.z * F.f.z, w = d.x * F.r.x + d.z * F.r.z;
    checkpoints.push(`${((t - storyStart) / 20).toFixed(0).padStart(3)}s u=${u.toFixed(1).padStart(6)} w=${w.toFixed(1).padStart(5)} y=${(l.y - F.L).toFixed(1).padStart(6)} (rel L)`);
  }
});
console.log('levels L/Lr/Ls:', F.L, F.Lr, F.Ls);
console.log('prep seconds:', (storyStart / 20).toFixed(1), '| story length:', LENGTH, '| L =', F.L, '| frame f =', JSON.stringify(F.f));
console.log('Steve route (every second):'); checkpoints.forEach(c => console.log('  ' + c));
console.log('commands:', R.cmds, 'fills:', R.fills, 'camera calls:', R.cams, 'camera inside block:', R.camInBlock || 0, [...(R.camInBlockAt || [])].join(','), 'explosions:', R.booms);
console.log('spawns:', JSON.stringify(R.spawns));
console.log('particles:', [...R.particles].join(', '));
console.log('sounds:', [...R.sounds].join(', '));
console.log('fog:', R.fog.join(', '), '| anim/events:', Object.entries(R.events.reduce((a, e) => (a[e] = (a[e] || 0) + 1, a), {})).map(x => x.join('×')).join(' '));
console.log('steve items:', R.items);
console.log('titles:', (R.titles || []).join(' | '));
console.log('camera cleared:', !!R.cleared, '| player mode at end:', p.mode, '| messages:', R.messages);
globalThis.__fire({ id: 'video:reset', sourceEntity: p }); runTicks(60);
console.log('after reset:', R.messages.at(-1), '| live tagged entities:', _all.filter(e => e.isValid && e.tags.includes(S.enemies.length ? (S.enemies[0].tags[0]) : 'x')).length);
import { _blockAt } from './mock.mjs';
let floating = 0, buried = 0;
for (let u = -6; u <= 244; u++) { if (u >= U.ravineA && u <= U.ravineB) continue; if (u >= 178 && u <= 180) continue; const p = P(u + 0.5, 0.5, 0), y = F.y[u + 20];
  for (let dy = 2; dy <= 8; dy++) if (_blockAt(Math.floor(p.x), y - dy, Math.floor(p.z)) === 'air' && !(u >= U.caveA - 1 && u <= U.caveB + 1)) { floating++; R.fl = (R.fl || []).concat(u + '@' + dy); break; }
  if (_blockAt(Math.floor(p.x), y, Math.floor(p.z)) !== 'air' || _blockAt(Math.floor(p.x), y + 1, Math.floor(p.z)) !== 'air') { buried++; R.bu = (R.bu || []).concat(u); } }
console.log('trail cells with air under them:', floating, R.fl, R.bu, '| trail cells blocked above:', buried);
console.log('ERRORS:', R.errors.length); R.errors.slice(0, 40).forEach(e => console.log('  ' + e));
console.log('WARNINGS (caught exceptions):', warn.length); warn.slice(0, 40).forEach(e => console.log('  ' + e));
