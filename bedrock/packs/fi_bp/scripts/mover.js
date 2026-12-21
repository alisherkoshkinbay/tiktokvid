// Scripted movement for big creatures (the warden): it walks along a list of points at a set speed,
// tick by tick, facing where it goes, and stays planted where it stops (its own AI can't move it).
import { S, safe } from './core.js';

/** @type {{e: any, path: {x:number,y:number,z:number}[], speed: number, pos: {x:number,y:number,z:number}, yaw: number, face?: {x:number,z:number}}[]} */
const M = [];
export function clearMovers() { M.length = 0; }

function entry(e) {
  let m = M.find(x => x.e === e);
  if (!m) { m = { e, path: [], speed: 0, pos: { ...e.location }, yaw: 0, face: undefined }; M.push(m); }
  return m;
}
/** Walk e through points at `speed` blocks per tick. */
export function walk(e, points, speed) { const m = entry(e); m.path = points.slice(); m.speed = speed; m.face = undefined; }
/** Put e at pos (and keep it there). */
export function plant(e, pos, yaw) { const m = entry(e); m.path = []; m.pos = { ...pos }; if (yaw !== undefined) m.yaw = yaw; }
/** Let go of e: its own physics and AI take over (a zombie falls into a pit). */
export function release(e) { const i = M.findIndex(x => x.e === e); if (i >= 0) M.splice(i, 1); }
/** Where a walker is now. */
export function moverPos(e) { const m = M.find(x => x.e === e); return m ? m.pos : undefined; }
/** Turn e toward a point while it stands. */
export function lookAt(e, p) { entry(e).face = { x: p.x, z: p.z }; }

export function tickMovers() {
  for (const m of M) {
    if (!m.e || !m.e.isValid) continue;
    let t = m.path[0];
    let left = m.speed;
    while (t && left > 0) {
      const dx = t.x - m.pos.x, dy = t.y - m.pos.y, dz = t.z - m.pos.z, d = Math.hypot(dx, dz);
      if (d <= left) { m.pos = { ...t }; left -= d; m.path.shift(); t = m.path[0]; continue; }
      const k = left / d;
      m.pos = { x: m.pos.x + dx * k, y: m.pos.y + dy * k, z: m.pos.z + dz * k };
      const want = Math.atan2(-dx, dz) * 180 / Math.PI;
      m.yaw += ((((want - m.yaw) % 360) + 540) % 360 - 180) * 0.3;
      left = 0;
    }
    if (!t && m.face) {
      const want = Math.atan2(-(m.face.x - m.pos.x), m.face.z - m.pos.z) * 180 / Math.PI;
      m.yaw += ((((want - m.yaw) % 360) + 540) % 360 - 180) * 0.15;
    }
    const e = m.e, pos = m.pos, yaw = m.yaw;
    safe(() => e.teleport(pos, { rotation: { x: 0, y: yaw } }));
  }
  void S;
}
