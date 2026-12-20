// The seaplane: a custom model moved by the script along a smooth flight path (keyframes in the route frame).
import { S, v, safe, dim, TAG } from './core.js';
import { P, R, yawForward } from './world.js';

const PL = { e: undefined, keys: [], t0: 0, pitch: 0, sentPitch: 0, pos: v(0, 0, 0), done: false, yaw: 0 };

/** keys: [seconds, u, w, height above the sea surface] — the last key is where it stops. */
export function spawnPlane(keys) {
  PL.keys = keys; PL.t0 = S.tick; PL.done = false; PL.pitch = 0; PL.sentPitch = 0; PL.yaw = yawForward();
  PL.pos = at(0);
  PL.e = safe(() => dim().spawnEntity('fi:plane', PL.pos));
  if (PL.e) { safe(() => PL.e.addTag(TAG)); safe(() => PL.e.teleport(PL.pos, { rotation: { x: 0, y: yawForward() } })); }
  return PL.e;
}
export function spin(on) { if (PL.e && PL.e.isValid) safe(() => PL.e.setProperty('fi:spin', on)); }
export function planePos() { return PL.pos; }
/** Where the pilot sits (his feet), and which way he faces. */
export function seat() { return { pos: v(PL.pos.x, PL.pos.y + 0.9, PL.pos.z), yaw: PL.yaw }; }
/** A new flight path from where the plane is now (keys as in spawnPlane, times from now). */
export function flyPlane(keys) { PL.keys = keys; PL.t0 = S.tick; }

function hermite(t, i) {
  const k = PL.keys, n = k.length;
  const p = j => k[Math.max(0, Math.min(n - 1, j))];
  const tan = (j, c) => {
    if (j === n - 1) return 0;
    const a = p(j - 1), b = p(j + 1);
    return (b[c] - a[c]) / Math.max(0.001, b[0] - a[0]);
  };
  const a = p(i), b = p(i + 1), dt = b[0] - a[0], s = Math.max(0, Math.min(1, (t - a[0]) / dt));
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
  return [1, 2, 3].map(c => h00 * a[c] + h10 * dt * tan(i, c) + h01 * b[c] + h11 * dt * tan(i + 1, c));
}
function at(t) {
  const k = PL.keys;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const [u, w, h] = t >= k[k.length - 1][0] ? k[k.length - 1].slice(1) : hermite(t, i);
  return P(u, w, R.SW + 0.7 + h);
}

export function tickPlane() {
  const e = PL.e;
  if (!e || !e.isValid) return;
  const t = (S.tick - PL.t0) / 20;
  const prev = PL.pos, next = at(t);
  PL.pos = next;
  // nose follows the climb / descent, gently
  const dh = Math.hypot(next.x - prev.x, next.z - prev.z), dy = next.y - prev.y;
  const want = dh > 0.05 ? Math.max(-12, Math.min(10, Math.atan2(dy, dh) * 180 / Math.PI)) : 0;
  PL.pitch += (want - PL.pitch) * 0.12;
  if (Math.abs(PL.pitch - PL.sentPitch) > 0.4) { PL.sentPitch = PL.pitch; safe(() => e.setProperty('fi:pitch', Math.round(PL.pitch * 10) / 10)); }
  // a little bob on the water once it has landed
  // the nose follows the direction of travel (turns while taxiing)
  if (dh > 0.03) {
    const want = Math.atan2(-(next.x - prev.x), next.z - prev.z) * 180 / Math.PI;
    PL.yaw += ((((want - PL.yaw) % 360) + 540) % 360 - 180) * 0.25;
  }
  const bob = next.y < R.SW + 1 ? Math.sin(S.tick / 9) * 0.04 : 0;
  PL.pos = v(next.x, next.y + bob, next.z);
  safe(() => e.teleport(PL.pos, { rotation: { x: 0, y: PL.yaw } }));
}
