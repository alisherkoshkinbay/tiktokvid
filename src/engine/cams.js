// Camera presets. Each returns (u, t, X) => { pos, look, fov, roll } where u is shot progress 0..1 and
// X is the frame context: X.A(id) -> actor state, X.head(id) -> head position, X.P(v) resolves points.
import { V, vl, ease, ease2, lerp } from './util.js';

const E = { io: ease, io3: ease2, lin: (x) => x, out: (x) => 1 - (1 - x) * (1 - x), in: (x) => x * x };
const ez = (o, u) => (E[o.ease || 'io'])(u);
// resolve: [x,y,z] | 'actorId' (body centre) | 'actorId:head' | function(X,t)
export function P(X, v, t) {
  if (typeof v === 'function') return v(X, t);
  if (typeof v === 'string') { const [id, part] = v.split(':'); return part === 'head' ? X.head(id) : part === 'feet' ? X.feet(id) : X.body(id); }
  if (v.isVector3) return v.clone();
  return V(v[0], v[1], v[2]);
}
const out = (pos, look, o, u) => ({ pos, look, fov: o.fov0 !== undefined ? lerp(o.fov0, o.fov ?? 50, ez(o, u)) : (o.fov ?? 50), roll: o.roll0 !== undefined ? lerp(o.roll0, o.roll ?? 0, ez(o, u)) : (o.roll ?? 0), shadow: o.shadow, hand: o.hand ?? 1 });

export const cam = {
  // straight dolly between two positions, looking from look0 to look1
  dolly: (p0, p1, l0, l1 = l0, o = {}) => (u, t, X) => out(vl(P(X, p0, t), P(X, p1, t), ez(o, u)), vl(P(X, l0, t), P(X, l1, t), ez(o, u)), o, u),
  // orbit around a centre: angles in degrees (0 = +x, 90 = +z), radius and height relative to the centre
  orbit: (c, o) => (u, t, X) => {
    const k = ez(o, u); const C = P(X, c, t);
    const a = (lerp(o.a0, o.a1 ?? o.a0, k) * Math.PI) / 180, r = lerp(o.r0, o.r1 ?? o.r0, k), h = lerp(o.h0, o.h1 ?? o.h0, k);
    const look = o.look ? P(X, o.look, t) : C.clone().add(V(0, o.lookUp ?? 0, 0));
    return out(V(C.x + Math.cos(a) * r, C.y + h, C.z + Math.sin(a) * r), look, o, u);
  },
  // camera placed relative to an actor's facing: back (+ behind), side (+ to actor's right), up; looks at actor + ahead
  rel: (id, o) => (u, t, X) => {
    const k = ez(o, u); const a = X.A(id); const yaw = o.yaw !== undefined ? o.yaw : (o.fixedYaw ?? a.yaw);
    const f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(-f.z, 0, f.x);
    const back = lerp(o.back0 ?? o.back, o.back, k), side = lerp(o.side0 ?? (o.side || 0), o.side || 0, k), up = lerp(o.up0 ?? o.up, o.up, k);
    const pos = V(a.x, a.y, a.z).addScaledVector(f, -back).addScaledVector(r, side).add(V(0, up, 0));
    const look = o.look ? P(X, o.look, t) : V(a.x, a.y + (o.lookUp ?? 1.2), a.z).addScaledVector(f, o.ahead ?? 0);
    if (o.lookMix) look.lerp(P(X, o.lookMix[0], t), o.lookMix[1] * (o.lookMixEase ? ez(o, u) : 1));
    return out(pos, look, o, u);
  },
  // fixed or dollying position that keeps an actor/point framed
  track: (p0, p1, target, o = {}) => (u, t, X) => {
    const look = P(X, target, t).add(V(0, o.lookUp ?? 0, 0));
    return out(vl(P(X, p0, t), P(X, p1 ?? p0, t), ez(o, u)), look, o, u);
  },
  // follows an arrow
  arrow: (owner, idx, o = {}) => (u, t, X) => {
    const ar = X.arrow(owner, idx); const d = ar.dir; const side = V(-d.z, 0, d.x).normalize();
    return out(ar.pos.clone().addScaledVector(d, -(o.back ?? 1.1)).addScaledVector(side, o.side ?? 0.32).add(V(0, o.up ?? 0.28, 0)), ar.pos.clone().addScaledVector(d, 3), { fov: 55, ...o }, u);
  },
};
