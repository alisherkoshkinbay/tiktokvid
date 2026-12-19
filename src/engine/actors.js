// Timeline-driven actor evaluator. An actor is { id, type, at:[x,z], yaw?, visible?, carry?, ops:[...] }.
// Ops (times are chapter-local seconds):
//   { walk:[t0,t1], to:[x,z], run?, back? }        move in a straight line (back = backpedal, keeps facing)
//   { path:[t0,t1], pts:[[x,z],...], run? }         polyline at constant speed
//   { face:t, to:[x,z]|'actorId'|{yaw}, dur? }      turn body
//   { watch:[t0,t1], to:'actorId'|[x,z] }           keep facing a target
//   { look:[t0,t1], yaw?, pitch? }                  head offset
//   { tp:t, to:[x,z], yaw?|face? }                  enderman teleport (squash out/in + particles)
//   { show:t, at?:[x,z], fx? } { hide:t, fx? }      visibility (fx:'tp' adds teleport effect)
//   { aim:[t0,t1], at:target, fire:[times], stick?:[[x,y,z],...], miss?:bool }   skeleton archery
//   { pick:t, block:[x,z] }  { place:t, block:[x,z] } enderman block carrying
//   { scream:[t0,t1] }                              enderman rage / skeleton rattle
//   { fuse:[t0,t1], explode?:true, r?, slowmo?, fireFor? }  creeper
//   { burn:[t0,t1] } { wave:[t0,t1] } { knock:t, dir:[x,z], dist }
import { lerp, clamp01, ease, ease2, seg, V, angLerp, yawTo, pulse } from './util.js';

// per-type metrics; a series can register more through series.types
export const TYPES = { skeleton: { height: 2.0, stride: 1.6 }, creeper: { height: 1.65, stride: 1.4 }, enderman: { height: 2.9, stride: 2.0, headOff: 0.28 } };
const ARROW_SPEED = 30;

export class Cast {
  constructor(specs, ground, terrain) {
    this.ground = ground; this.terrain = terrain || ground; this.map = new Map();
    for (const s of specs) this.map.set(s.id, new Actor(s, this));
    for (const a of this.map.values()) a.prepare();
  }
  get(id) { return this.map.get(id); }
  all() { return [...this.map.values()]; }
  resolve(target, t) { // -> {x, z, y?}
    if (typeof target === 'string') { const a = this.get(target); const p = a.pos(t); return { x: p[0], z: p[1], y: this.ground(p[0], p[1]) + a.height * 0.55 }; }
    if (target && target.yaw !== undefined) return null;
    return { x: target[0], z: target.length === 3 ? target[2] : target[1], y: target.length === 3 ? target[1] : undefined };
  }
}

export class Actor {
  constructor(spec, cast) {
    this.spec = spec; this.id = spec.id; this.type = spec.type; this.cast = cast;
    this.height = (TYPES[this.type]?.height ?? 1.8) * (spec.scale ?? 1);
    this.ops = (spec.ops || []).slice().sort((a, b) => opT(a) - opT(b));
  }
  prepare() {
    // ---- position timeline ----
    const tl = []; let p = this.spec.at.slice();
    for (const o of this.ops) {
      if (o.walk) { tl.push({ t0: o.walk[0], t1: o.walk[1], a: p, b: o.to, run: o.run, back: o.back }); p = o.to; }
      else if (o.path) {
        const pts = [p, ...o.pts]; let L = 0; const ls = [];
        for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(l); L += l; }
        let acc = 0;
        for (let i = 1; i < pts.length; i++) {
          const t0 = lerp(o.path[0], o.path[1], acc / L); acc += ls[i - 1]; const t1 = lerp(o.path[0], o.path[1], acc / L);
          tl.push({ t0, t1, a: pts[i - 1], b: pts[i], run: o.run, back: o.back, inPath: true });
        }
        p = pts[pts.length - 1];
      } else if (o.tp !== undefined) { tl.push({ jump: o.tp, b: o.to }); p = o.to; }
      else if (o.show !== undefined && o.at) { tl.push({ jump: o.show, b: o.at }); p = o.at; }
      else if (o.knock !== undefined) { const to = [p[0] + o.dir[0] * o.dist, p[1] + o.dir[1] * o.dist]; tl.push({ t0: o.knock, t1: o.knock + 0.45, a: p, b: to, knock: true }); p = to; }
    }
    this.tl = tl;
    // ---- yaw events ----
    const ye = [];
    for (const s of tl) {
      if (s.jump !== undefined || s.knock || s.back) continue;
      const y = yawTo(s.a[0], s.a[1], s.b[0], s.b[1]);
      ye.push({ t: s.t0 - (s.inPath ? 0.15 : 0.1), dur: s.inPath ? 0.3 : 0.35, y: () => y });
    }
    for (const o of this.ops) {
      if (o.face !== undefined && o.tp === undefined) ye.push({ t: o.face, dur: o.dur ?? 0.45, y: () => this.yawToward(o.to, o.face) });
      if (o.tp !== undefined && (o.yaw !== undefined || o.face)) ye.push({ t: o.tp, dur: 0.001, y: () => (o.yaw !== undefined ? o.yaw : this.yawToward(o.face, o.tp + 0.01)) });
      if (o.watch) ye.push({ t: o.watch[0], dur: 0.4, y: (t) => this.yawToward(o.to, Math.min(t, o.watch[1])), until: o.watch[1] });
      if (o.aim) ye.push({ t: o.aim[0], dur: 0.35, y: (t) => this.yawToward(o.at, Math.min(t, o.aim[1])), until: o.aim[1] });
    }
    ye.sort((a, b) => a.t - b.t); this.ye = ye;
    this.yaw0 = this.spec.yaw ?? (this.spec.faceTo ? null : 0);
    // ---- arrows ----
    this.arrows = [];
    for (const o of this.ops) if (o.aim && o.fire) o.fire.forEach((ft, i) => this.arrows.push({ t0: ft, op: o, i }));
  }
  initialYaw() {
    if (this.yaw0 !== null) return this.yaw0;
    return this.yawToward(this.spec.faceTo, 0);
  }
  yawToward(target, t) {
    if (target && target.yaw !== undefined) return target.yaw;
    const p = this.pos(t); const q = this.cast.resolve(target, t);
    return yawTo(p[0], p[1], q.x, q.z);
  }
  pos(t) {
    let p = this.spec.at;
    for (const s of this.tl) {
      if (s.jump !== undefined) { if (t >= s.jump) p = s.b; else break; continue; }
      if (t <= s.t0) break;
      if (t < s.t1) { const u = s.knock ? 1 - Math.pow(1 - seg(t, s.t0, s.t1), 3) : seg(t, s.t0, s.t1); return [lerp(s.a[0], s.b[0], u), lerp(s.a[1], s.b[1], u)]; }
      p = s.b;
    }
    return p;
  }
  motion(t) { // distance travelled, walk amount, run flag
    let dist = 0, amt = 0, run = false;
    for (const s of this.tl) {
      if (s.jump !== undefined || s.knock) continue;
      if (t <= s.t0) break;
      const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      const u = seg(t, s.t0, s.t1); dist += L * u;
      if (t < s.t1) { amt = s.inPath ? 1 : Math.min(1, (t - s.t0) * 4, (s.t1 - t) * 4); run = !!s.run; }
    }
    // smooth ends for paths
    return { dist, amt, run };
  }
  yawAt(t) {
    let y = this.initialYaw();
    for (const e of this.ye) {
      if (t < e.t) break;
      const target = e.y(e.until !== undefined ? Math.min(t, e.until) : e.t);
      y = angLerp(y, target, ease((t - e.t) / e.dur));
    }
    return y;
  }
  visibleAt(t) {
    let v = this.spec.visible !== false;
    for (const o of this.ops) {
      if (o.show !== undefined && t >= o.show) v = true;
      if (o.hide !== undefined && t >= o.hide) v = false;
      if (o.fuse && o.explode !== false && t >= o.fuse[1]) v = false;
      if (o.die !== undefined && t >= o.die + 0.95) v = false;
    }
    return v;
  }
  state(t) {
    const p = this.pos(t), m = this.motion(t);
    const s = { id: this.id, type: this.type, visible: this.visibleAt(t), x: p[0], z: p[1], yaw: this.yawAt(t), walkAmt: m.amt, phase: m.dist * Math.PI * 2 / ((TYPES[this.type]?.stride ?? 1.5) * (spec0(this).scale ?? 1) * (m.run ? 1.35 : 1)), run: m.run, t, acts: {}, actT: {}, emote: null, emoteK: 0, talk: 0, hold: this.spec.hold ?? null,
      headYaw: 0, headPitch: 0, aim: 0, pull: 0, nocked: false, burn: 0, hurt: 0, carry: !!this.spec.carry, bend: 0, mouth: 0, jitter: 0, squash: 0, swell: 0, flash: 0, sway: Math.sin(t * 1.7) * 0.04, lean: 0, wave: 0 };
    if (m.run) { s.walkAmt *= 1.35; s.lean = 0.18; }
    for (const o of this.ops) {
      if (o.look) { const k = pulse(t, o.look[0], o.look[1]); s.headYaw += (o.yaw || 0) * k; s.headPitch += (o.pitch || 0) * k; }
      if (o.lookAt && t > o.lookAt[0] - 0.5 && t < o.lookAt[1] + 0.5) {
        const k = pulse(t, o.lookAt[0], o.lookAt[1]); const q = this.cast.resolve(o.to, t);
        let d = yawTo(p[0], p[1], q.x, q.z) - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        s.headYaw += Math.max(-1.1, Math.min(1.1, d)) * k; s.headPitch += (o.pitch || 0) * k;
      }
      if (o.aim) {
        const [a, b] = o.aim; const k = ease(seg(t, a, a + 0.45)) * (1 - ease(seg(t, b - 0.4, b)));
        s.aim = Math.max(s.aim, k);
        if (t > a && t < b) {
          const fires = o.fire || []; let prev = a + 0.35;
          for (const f of fires) {
            if (t < f) { s.pull = ease(seg(t, prev + 0.1, f - 0.1)); s.nocked = t > prev; break; }
            if (t < f + 0.25) { s.pull = Math.max(0, 1 - (t - f) * 12); s.nocked = false; break; }
            prev = f + 0.25;
          }
          if (t > (fires[fires.length - 1] ?? b) + 0.25) { s.pull = 0; s.nocked = false; }
          s.headPitch += -0.06 * k;
        }
      }
      if (o.pick !== undefined) { s.bend = Math.max(s.bend, Math.sin(Math.PI * seg(t, o.pick - 1.0, o.pick + 0.9))); if (t >= o.pick) s.carry = true; }
      if (o.place !== undefined) { s.bend = Math.max(s.bend, Math.sin(Math.PI * seg(t, o.place - 0.6, o.place + 0.6)) * 0.85); if (t >= o.place) s.carry = false; }
      if (o.scream) {
        const k = pulse(t, o.scream[0], o.scream[1], 0.2, 0.3);
        if (this.type === 'enderman') { s.mouth = Math.max(s.mouth, k); s.jitter = Math.max(s.jitter, k); s.headPitch -= 0.15 * k; }
        else { s.headYaw += Math.sin(t * 40) * 0.12 * k; s.jitter = k; }
      }
      if (o.fuse) {
        const [a, b] = o.fuse;
        if (t > a && t < b + (o.explode === false ? 0.8 : 0)) {
          const u = clamp01((t - a) / (b - a));
          const ph = (t - a) * (2.2 + 9 * u * u) * Math.PI * 2;
          const deflate = o.explode === false ? 1 - seg(t, b, b + 0.8) : 1;
          s.flash = t < b && Math.sin(ph) > 0.25 ? (0.05 + 0.06 * u) : 0;
          s.swell = (u * u + 0.04 * Math.sin(ph)) * deflate;
        }
      }
      if (o.burn) { const k = pulse(t, o.burn[0], o.burn[1], 0.5, 1.2); s.burn = Math.max(s.burn, k * (0.25 + 0.25 * (0.5 + 0.5 * Math.sin(t * 37)))); s.burning = Math.max(s.burning || 0, k); }
      if (o.wave) { s.wave = pulse(t, o.wave[0], o.wave[1], 0.4, 0.4); s.wavePh = t * 7; }
      if (o.knock !== undefined && t > o.knock && t < o.knock + 0.8) { s.lean = -0.5 * Math.sin(Math.PI * seg(t, o.knock, o.knock + 0.8)); }
      if (o.die !== undefined && t > o.die) { s.fall = ease(seg(t, o.die + 0.05, o.die + 0.4)); s.hurt = Math.max(s.hurt, t < o.die + 0.95 ? 0.8 : 0); s.walkAmt = 0; }
      if (o.act) { const k = pulse(t, o.act[0], o.act[1], o.fin ?? 0.3, o.fout ?? 0.3); if (k > (s.acts[o.name] || 0)) { s.acts[o.name] = k; s.actT[o.name] = t - o.act[0]; } }
      if (o.emote) { const k = pulse(t, o.emote[0], o.emote[1], o.fin ?? 0.25, o.fout ?? 0.35); if (k > s.emoteK) { s.emoteK = k; s.emote = o.e; } }
      if (o.talk) { if (t > o.talk[0] && t < o.talk[1]) { const ph = (t - o.talk[0]) * (o.rate ?? 9); s.talk = Math.max(s.talk, clamp01(0.5 + 0.7 * Math.sin(ph * 1.0) * Math.sin(ph * 0.43 + 1.1) + 0.3 * Math.sin(ph * 2.3))); } }
      if (o.hold !== undefined && typeof o.hold === 'number' && t >= o.hold) s.hold = o.item;
      if (o.crouch) { s.lean = Math.max(s.lean, 0.25 * pulse(t, o.crouch[0], o.crouch[1])); }
    }
    // teleport squash
    for (const o of this.ops) {
      const tpT = o.tp ?? (o.fx === 'tp' ? (o.show ?? o.hide) : undefined);
      if (tpT === undefined) continue;
      const isHide = o.hide !== undefined;
      if (!isHide && t >= tpT && t < tpT + 0.3) s.squash = Math.max(s.squash, 1 - ease((t - tpT) / 0.3));
      if (o.tp !== undefined && t < tpT && t > tpT - 0.12) s.squash = Math.max(s.squash, ease((t - (tpT - 0.12)) / 0.12));
      if (isHide && t < tpT && t > tpT - 0.12) s.squash = Math.max(s.squash, ease((t - (tpT - 0.12)) / 0.12));
    }
    // hurt by arrows
    for (const a of this.cast.all()) for (const ar of a.arrowList()) if (ar.hitActor === this.id && t >= ar.t1 && t < ar.t1 + 0.35) s.hurt = Math.max(s.hurt, 1 - (t - ar.t1) / 0.35);
    s.y = this.cast.ground(s.x, s.z);
    return s;
  }
  // arrows fired by this actor: [{t0,t1,from,to,stick,hitActor}]
  arrowList() {
    if (this._arrows) return this._arrows;
    const out = [];
    for (const { t0, op, i } of this.arrows) {
      const p = this.pos(t0); const yaw = this.yawAt(t0);
      const f = [Math.sin(yaw), Math.cos(yaw)];
      const from = V(p[0] + f[0] * 0.55 + f[1] * 0.12, this.cast.ground(p[0], p[1]) + 1.42, p[1] + f[1] * 0.55 - f[0] * 0.12);
      let to, hitActor = null, stick = true;
      if (op.stick && op.stick[i]) { const q = op.stick[i]; to = V(q[0], q[1] ?? this.cast.terrain(q[0], q[2]) + 1.45, q[2]); }
      else {
        const est = this.cast.resolve(op.at, t0 + 0.4);
        to = V(est.x, est.y ?? from.y, est.z);
        if (typeof op.at === 'string') { hitActor = op.miss && op.miss[i] ? null : op.at; stick = false; }
      }
      const dist = from.distanceTo(to);
      out.push({ t0, t1: t0 + dist / ARROW_SPEED, from, to, stick: op.stick && op.stick[i] ? true : stick, hitActor, owner: this.id });
    }
    this._arrows = out;
    return out;
  }
}

const spec0 = (a) => a.spec;
function opT(o) {
  if (typeof o.hold === 'number') return o.hold;
  for (const k of ['walk', 'path', 'aim', 'scream', 'fuse', 'burn', 'watch', 'look', 'lookAt', 'wave', 'crouch', 'act', 'emote', 'talk']) if (o[k]) return o[k][0];
  for (const k of ['tp', 'show', 'hide', 'face', 'pick', 'place', 'knock', 'die']) if (o[k] !== undefined) return o[k];
  return 0;
}
