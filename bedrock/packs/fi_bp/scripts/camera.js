// Cinematic camera on the vanilla free camera: tracking shots relative to Steve, dollies, orbits,
// crane moves, camera shake, and a guard that keeps the lens out of blocks.
import { EasingType } from '@minecraft/server';
import { S, v, add, lerpV, lerp, clamp01, smooth, safe, dim } from './core.js';
import { R } from './world.js';

const C = { fn: undefined, start: 0, sent: false, shakeUntil: 0, shakeAmp: 0, lastPos: undefined };

export function shot(fn) { C.fn = fn; C.start = S.tick; C.sent = false; }
export function clearShot() { C.fn = undefined; }
/** Where the lens is now (the operator is kept there so sounds and chunks follow the camera). */
export function camPos() { return C.lastPos; }

/** Offset in Steve's route frame: fwd (along the route), up, side (to the right). */
export function rel(fwd, up, side = 0) { return v(R.f.x * fwd + R.r.x * side, up, R.f.z * fwd + R.r.z * side); }
const steveAt = () => (S.steve && S.steve.isValid ? S.steve.location : S.player.location);

/** Tracking shot: camera rides along with Steve. */
export function track(fwd, up, side = 0, lookUp = 1.3, lookFwd = 0) {
  shot(() => { const s = steveAt(); return { pos: add(s, rel(fwd, up, side)), look: add(s, rel(lookFwd, lookUp, 0)) }; });
}
/** Tracking shot whose offset slides from one framing to another. */
export function trackMove(a, b, dur, lookUp = 1.3) {
  shot(t => {
    const k = smooth(clamp01(t / dur)), s = steveAt();
    return { pos: add(s, rel(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k))), look: add(s, v(0, lookUp, 0)) };
  });
}
export function dolly(p0, l0, p1, l1, dur) {
  shot(t => { const k = smooth(clamp01(t / dur)); return { pos: lerpV(p0, p1, k), look: lerpV(l0, l1, k) }; });
}
/** Fixed position that keeps Steve in frame (a "pan"). */
export function panFrom(pos, lookUp = 1.2) { shot(() => ({ pos, look: add(steveAt(), v(0, lookUp, 0)) })); }
/** Orbit around a point (degrees in the route frame). */
export function orbit(center, radius, height, a0, a1, dur, lookUp = 1) {
  shot(t => {
    const a = lerp(a0, a1, smooth(clamp01(t / dur))) * Math.PI / 180;
    return { pos: add(center, rel(Math.cos(a) * radius, height, Math.sin(a) * radius)), look: add(center, v(0, lookUp, 0)) };
  });
}
/** Orbit around Steve himself. */
export function orbitSteve(radius, height, a0, a1, dur) {
  shot(t => {
    const a = lerp(a0, a1, smooth(clamp01(t / dur))) * Math.PI / 180, s = steveAt();
    return { pos: add(s, rel(Math.cos(a) * radius, height, Math.sin(a) * radius)), look: add(s, v(0, 1.2, 0)) };
  });
}
export function shake(seconds, amp = 0.35) { C.shakeUntil = S.tick + Math.round(seconds * 20); C.shakeAmp = amp; }
export function fade(inT = 0.3, hold = 0.2, outT = 0.4) {
  safe(() => S.player.camera.fade({ fadeTime: { fadeInTime: inT, holdTime: hold, fadeOutTime: outT }, fadeColor: { red: 0, green: 0, blue: 0 } }));
}

const SEE_THROUGH = /air|light_block|glass|short_grass|tall_grass|fern|flower|vine|torch|lantern|web|fence|ladder|snow_layer|sapling|bush|carpet|water/;
function solid(p) {
  const b = safe(() => dim().getBlock(v(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))));
  return !!b && !b.isAir && !b.isLiquid && !SEE_THROUGH.test(b.typeId);
}
/** Keep the subject visible: walk from the subject towards the wanted lens position and stop just
 *  before the first wall or hill in between (the camera slides in, it never jumps into the sky). */
function unblock(look, want) {
  const d = v(want.x - look.x, want.y - look.y, want.z - look.z), dist = Math.hypot(d.x, d.y, d.z);
  if (dist < 0.5) return want;
  const n = Math.ceil(dist / 0.4);
  let ok = look;
  for (let i = 1; i <= n; i++) {
    const k = i / n, p = v(look.x + d.x * k, look.y + d.y * k, look.z + d.z * k);
    if (solid(p)) {
      const back = Math.max(0, (i - 1.5) / n);
      return v(look.x + d.x * back, look.y + d.y * back + 0.15, look.z + d.z * back);
    }
    ok = p;
  }
  return ok;
}

export function driveCamera() {
  if (!C.fn || S.tick % 2 !== 0) return;
  const r = safe(() => C.fn((S.tick - C.start) / 20));
  if (!r) return;
  // the build show frames whole buildings from outside: there the look point is inside them, so no pulling in
  let pos = S.ep === 'nph' || S.ep === 'hp' || solid(r.look) ? r.pos : unblock(r.look, r.pos);
  for (let i = 0; i < 4 && solid(pos); i++) pos = add(pos, v(0, 1, 0));
  // never let a mob fill the lens: if one is right at the camera, rise above it and come closer
  for (const e of S.enemies) {
    if (!e.isValid) continue;
    const l = e.location;
    if (Math.hypot(l.x - pos.x, l.z - pos.z) < 1.8 && pos.y > l.y - 0.5 && pos.y < l.y + 2.6) {
      const up = v(pos.x + (r.look.x - pos.x) * 0.35, Math.max(pos.y, l.y + 2.9), pos.z + (r.look.z - pos.z) * 0.35);
      if (!solid(up)) pos = up;
      break;
    }
  }
  // smooth out small corrections (a new shot is a hard cut)
  if (C.sent && C.lastPos && !r.snap) {
    const k = 0.55;
    const sm = v(C.lastPos.x + (pos.x - C.lastPos.x) * k, C.lastPos.y + (pos.y - C.lastPos.y) * k, C.lastPos.z + (pos.z - C.lastPos.z) * k);
    if (!solid(sm)) pos = sm;
  }
  C.lastPos = pos;
  let out = pos;
  if (S.tick < C.shakeUntil) {
    const k = C.shakeAmp * ((C.shakeUntil - S.tick) / 20 + 0.3);
    out = add(pos, v((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k));
  }
  const opts = { location: out, facingLocation: r.look };
  if (C.sent) opts.easeOptions = { easeTime: 0.1, easeType: EasingType.Linear };
  C.sent = true;
  safe(() => S.player.camera.setCamera('minecraft:free', opts));
}
