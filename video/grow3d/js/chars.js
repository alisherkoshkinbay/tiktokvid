// 3D characters and props, built from primitives. Units: metres. Characters face +z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clamp, lerp } from "./lib.js";
import { physical } from "./fx.js";

const D2R = Math.PI / 180;
const _mats = {};
export function mat(color, rough = 0.65, metal = 0, extra = {}) {
  const k = color + ":" + rough + ":" + metal + JSON.stringify(extra);
  if (!_mats[k]) _mats[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  return _mats[k];
}
const G = {
  sph: new THREE.SphereGeometry(1, 32, 20),
  sphLo: new THREE.SphereGeometry(1, 16, 10),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  box: new THREE.BoxGeometry(1, 1, 1),
  rbox: new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
};
export function mesh(geo, m, sx = 1, sy = sx, sz = sx, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.scale.set(sx, sy, sz);
  o.castShadow = shadow; o.receiveShadow = shadow;
  return o;
}
export const sphere = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = mesh(G.sph, m, r * sx, r * sy, r * sz); o.position.set(x, y, z); return o; };
export const box = (w, h, d, m, x = 0, y = 0, z = 0, rounded = false) => { const o = mesh(rounded ? G.rbox : G.box, m, w, h, d); o.position.set(x, y, z); return o; };
export const cyl = (r, h, m, x = 0, y = 0, z = 0) => { const o = mesh(G.cyl, m, r, h, r); o.position.set(x, y, z); return o; };
export function capsule(r, len, m) {
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), m);
  o.castShadow = o.receiveShadow = true;
  return o;
}
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

// ------------------------------------------------------------------ faces
export const EXPR = {
  happy: { brow: 0, eye: 1.0, mouth: "smile", mw: 1.0, mo: 0.5 },
  content: { brow: 0, eye: 0.8, mouth: "smile", mw: 0.8, mo: 0.2 },
  surprised: { brow: 0.18, eye: 1.25, mouth: "o", mw: 0.6, mo: 0.8 },
  shock: { brow: 0.3, eye: 1.4, mouth: "o", mw: 0.8, mo: 1.1 },
  worried: { brow: 0.22, tilt: 0.35, eye: 1.1, mouth: "frown", mw: 0.8, mo: 0.3 },
  determined: { brow: -0.12, tilt: -0.35, eye: 0.8, mouth: "flat", mw: 0.9, mo: 0.4 },
  relieved: { brow: 0.1, tilt: 0.25, eye: 0.55, mouth: "smile", mw: 1.1, mo: 0.7 },
  blank: { brow: 0, eye: 0.9, mouth: "flat", mw: 0.6, mo: 0.1 },
  grin: { brow: 0.05, eye: 0.9, mouth: "smile", mw: 1.3, mo: 1.0 },
};
const MOUTH_M = new THREE.MeshStandardMaterial({ color: 0x3a1414, roughness: 0.5 });
const EYE_W = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
const EYE_P = new THREE.MeshStandardMaterial({ color: 0x15121c, roughness: 0.15 });
const smileGeo = new THREE.TorusGeometry(0.045, 0.011, 8, 20, Math.PI);

function buildFace(head, r, hairCol, skin) {
  const f = {};
  f.eyes = []; f.pupils = []; f.brows = [];
  for (const s of [-1, 1]) {
    const e = sphere(r * 0.2, EYE_W, s * r * 0.36, r * 0.12, r * 0.86, 0.9, 1, 0.55);
    e.castShadow = false;
    head.add(e); f.eyes.push(e);
    const p = sphere(r * 0.1, EYE_P, s * r * 0.36, r * 0.12, r * 0.96, 1, 1, 0.5);
    p.castShadow = false;
    head.add(p); f.pupils.push(p);
    const b = box(r * 0.34, r * 0.07, r * 0.08, mat(hairCol, 0.8), s * r * 0.36, r * 0.42, r * 0.9, true);
    b.castShadow = false;
    head.add(b); f.brows.push(b);
  }
  f.nose = sphere(r * 0.13, mat(skin, 0.6), 0, -r * 0.08, r * 1.0, 1, 0.9, 0.8);
  head.add(f.nose);
  f.smile = new THREE.Mesh(smileGeo, MOUTH_M);
  f.smile.position.set(0, -r * 0.36, r * 0.9);
  f.smile.scale.setScalar(r / 0.16);
  head.add(f.smile);
  f.o = sphere(r * 0.13, MOUTH_M, 0, -r * 0.42, r * 0.88, 1, 1, 0.5);
  head.add(f.o);
  f.flat = box(r * 0.45, r * 0.06, r * 0.06, MOUTH_M, 0, -r * 0.4, r * 0.92, true);
  head.add(f.flat);
  f.r = r;
  return f;
}

export function setFace(f, expr = "happy", look = [0, 0], blink = 0, talk = 0) {
  const e = typeof expr === "string" ? EXPR[expr] : expr;
  const r = f.r;
  const ey = Math.max(0.08, e.eye * (1 - 0.95 * blink));
  f.eyes.forEach((o) => { o.scale.set(r * 0.2 * 0.9 * (0.85 + 0.15 * e.eye), r * 0.2 * ey, r * 0.2 * 0.55); });
  f.pupils.forEach((o, i) => {
    const s = i ? 1 : -1;
    const pr = r * 0.1 * (e.mouth === "o" && e.eye > 1.2 ? 0.75 : 1);
    o.scale.set(pr, pr * (blink > 0.5 ? 0.1 : 1), pr * 0.5);
    o.position.set(s * r * 0.36 + look[0] * r * 0.08, r * 0.12 + look[1] * r * 0.07, r * 0.96);
    o.visible = blink < 0.7;
  });
  f.brows.forEach((o, i) => {
    const s = i ? 1 : -1;
    o.position.y = r * (0.42 + (e.brow || 0) * 0.5);
    o.rotation.z = -s * (e.tilt || 0) * 0.6;
  });
  const mo = (e.mo || 0) + talk * 0.4;
  f.smile.visible = f.o.visible = f.flat.visible = false;
  if (e.mouth === "smile") {
    f.smile.visible = true; f.smile.rotation.z = Math.PI;
    f.smile.scale.set((r / 0.16) * e.mw, (r / 0.16) * (0.6 + mo * 0.6), r / 0.16);
    f.smile.position.y = -r * 0.3;
  } else if (e.mouth === "frown") {
    f.smile.visible = true; f.smile.rotation.z = 0;
    f.smile.scale.set((r / 0.16) * e.mw * 0.8, (r / 0.16) * 0.5, r / 0.16);
    f.smile.position.y = -r * 0.5;
  } else if (e.mouth === "o") {
    f.o.visible = true; f.o.scale.set(r * 0.13 * e.mw * 1.4, r * 0.13 * (0.6 + mo), r * 0.065);
  } else {
    f.flat.visible = true; f.flat.scale.set(r * 0.45 * e.mw, r * 0.06 * (1 + mo * 1.5), r * 0.06);
  }
}

// ------------------------------------------------------------------ humans
export const POSES = {
  stand: { shL: [0, 8], shR: [0, 8], elL: 12, elR: 12, hipL: [0, 2], hipR: [0, 2], knL: 3, knR: 3, spine: 0 },
  hold: { shL: [0, 8], shR: [25, 10], elL: 12, elR: 95, hipL: [0, 2], hipR: [0, 2], knL: 3, knR: 3, spine: 0 },
  float: { shL: [15, 65], shR: [10, 60], elL: 35, elR: 35, hipL: [18, 8], hipR: [-12, 6], knL: 40, knR: 25, spine: 4 },
  panic: { shL: [20, 125], shR: [10, 120], elL: 50, elR: 45, hipL: [35, 10], hipR: [-20, 8], knL: 60, knR: 30, spine: -6 },
  reach: { shL: [30, 30], shR: [170, 10], elL: 30, elR: 5, hipL: [10, 6], hipR: [-10, 6], knL: 25, knR: 20, spine: -4 },
  hang: { shL: [10, 25], shR: [178, 5], elL: 40, elR: 0, hipL: [8, 4], hipR: [-4, 4], knL: 15, knR: 25, spine: 0 },
  hug: { shL: [80, 20], shR: [80, 20], elL: 80, elR: 80, hipL: [20, 4], hipR: [10, 4], knL: 30, knR: 20, spine: 0 },
  wave: { shL: [0, 8], shR: [30, 140], elL: 12, elR: 40, hipL: [0, 2], hipR: [0, 2], knL: 3, knR: 3, spine: 0 },
  sit: { shL: [30, 10], shR: [55, 10], elL: 70, elR: 100, hipL: [88, 4], hipR: [88, 4], knL: 90, knR: 90, spine: 0 },
  jump: { shL: [160, 20], shR: [160, 20], elL: 10, elR: 10, hipL: [10, 4], hipR: [-5, 4], knL: 30, knR: 10, spine: -5 },
  flag: { shL: [180, 0], shR: [170, 15], elL: 0, elR: 10, hipL: [0, 4], hipR: [0, 8], knL: 5, knR: 10, spine: 0 },
};
export function blendPose(a, b, u) {
  a = typeof a === "string" ? POSES[a] : a; b = typeof b === "string" ? POSES[b] : b;
  const o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], u)) : lerp(a[k], b[k], u);
  return o;
}
export function walkPose(ph, hold = true) {
  const s = Math.sin(ph), c = Math.cos(ph);
  const p = { ...(hold ? POSES.hold : POSES.stand) };
  p.hipL = [28 * s, 2]; p.hipR = [-28 * s, 2];
  p.knL = 8 + 30 * Math.max(0, -c); p.knR = 8 + 30 * Math.max(0, c);
  p.shL = [-22 * s, 8];
  if (!hold) p.shR = [22 * s, 8];
  return p;
}

const DAN = { hoodie: 0xe0a526, hoodie2: 0xc58b12, pants: 0x2f4d7a, shoe: 0xf4f4f4, sole: 0x333333, hair: 0x5a3720, skin: 0xf0c29c };
export const PAL = {
  dan: DAN,
  courier: { hoodie: 0xd62839, hoodie2: 0xa31d2c, pants: 0x2b2d42, shoe: 0x222222, sole: 0x111111, hair: 0x1d1d1d, skin: 0xc68e65, cap: 0xd62839 },
  neighbor: { hoodie: 0xe98aa6, hoodie2: 0xc96d89, pants: 0xe98aa6, shoe: 0xffffff, sole: 0xdddddd, hair: 0x8b4a2b, skin: 0xf2c6a0, bun: true },
  scientist: { hoodie: 0xef6c00, hoodie2: 0xc75a00, pants: 0x37474f, shoe: 0x263238, sole: 0x111111, hair: 0x6d4c41, skin: 0xf2c6a0, parka: true },
  driver: { hoodie: 0x6c757d, hoodie2: 0x495057, pants: 0x343a40, shoe: 0x222222, sole: 0x111111, hair: 0x222222, skin: 0xe0ac69 },
};

export function human(P = DAN) {
  const root = grp();
  const body = grp(0, 0, 0); root.add(body);       // rotates for floating tumbles (pivot at hips via offset)
  const hips = grp(0, 0.95, 0); body.add(hips);
  const spine = grp(0, 0, 0); hips.add(spine);
  const mH = physical(P.hoodie, { roughness: 0.88, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(P.hoodie).lerp(new THREE.Color(0xffffff), 0.45) }), mH2 = physical(P.hoodie2, { roughness: 0.9, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(P.hoodie2).lerp(new THREE.Color(0xffffff), 0.4) }), mP = physical(P.pants, { roughness: 0.82, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x8fb0e0) }), mS = physical(P.skin, { roughness: 0.48, sheen: 0.35, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xffb59a), clearcoat: 0.08, clearcoatRoughness: 0.5 });
  // torso
  const torso = capsule(0.19, 0.36, mH); torso.position.set(0, 0.3, 0); torso.scale.set(1.12, 1, 0.78); spine.add(torso);
  const pocket = box(0.26, 0.1, 0.05, mH2, 0, 0.18, 0.14, true); spine.add(pocket);
  if (P.parka) {
    const p2 = capsule(0.21, 0.34, mH); p2.position.set(0, 0.25, 0); p2.scale.set(1.12, 1.05, 0.85); spine.add(p2);
  } else {
    // hood folded at the back + strings
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 10, 20), mH2);
    hood.position.set(0, 0.58, -0.06); hood.rotation.x = Math.PI / 2.4; hood.castShadow = true; spine.add(hood);
    for (const s of [-1, 1]) { const st = cyl(0.008, 0.16, mat(0xffffff), s * 0.05, 0.47, 0.15); spine.add(st); }
  }
  const pelvis = capsule(0.17, 0.08, mP); pelvis.rotation.z = Math.PI / 2; pelvis.scale.set(0.8, 1.0, 0.85); pelvis.position.y = 0.02; hips.add(pelvis);
  // head
  const neck = grp(0, 0.62, 0); spine.add(neck);
  neck.add(cyl(0.055, 0.12, mS, 0, 0.02, 0));
  const head = grp(0, 0.2, 0.01); neck.add(head);
  const r = 0.165;
  const skull = sphere(r, mS, 0, 0, 0, 0.95, 1.04, 0.98); head.add(skull);
  for (const s of [-1, 1]) head.add(sphere(r * 0.22, mS, s * r * 0.95, -0.01, 0, 0.6, 1, 1));
  const mHair = mat(P.hair, 0.9);
  const hair = sphere(r * 1.06, mHair, 0, r * 0.3, -r * 0.12, 1.0, 0.75, 1.0); head.add(hair);
  for (let i = 0; i < 5; i++) {
    const a = -0.8 + i * 0.4;
    head.add(sphere(r * 0.3, mHair, Math.sin(a) * r * 0.62, r * 0.82, Math.cos(a) * r * 0.5, 1.2, 0.6, 1));
  }
  if (P.bun) head.add(sphere(r * 0.45, mHair, 0, r * 0.95, -r * 0.45));
  if (P.cap) {
    const c = sphere(r * 1.06, mat(P.cap, 0.7), 0, r * 0.42, -r * 0.08, 1, 0.62, 1); head.add(c);
    const brim = box(r * 1.3, r * 0.07, r * 0.8, mat(P.cap, 0.7), 0, r * 0.6, r * 0.85, true); brim.rotation.x = -0.15; head.add(brim);
  }
  if (P.parka) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 15) * Math.PI * 1.15 - 0.08;
      head.add(sphere(r * 0.32, mat(0xf3ece4, 1), Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.15 - r * 0.15, r * 0.25));
    }
    const hood = sphere(r * 1.22, mH, 0, 0.01, -0.1, 1, 1.05, 0.8); head.add(hood);
    const gog = box(r * 1.5, r * 0.32, r * 0.2, mat(0x455a64, 0.4), 0, r * 0.75, r * 0.6, true); head.add(gog);
    for (const s of [-1, 1]) head.add(sphere(r * 0.2, mat(0x90caf9, 0.1, 0.2), s * r * 0.35, r * 0.78, r * 0.72, 1, 1, 0.5));
  }
  const face = buildFace(head, r, P.hair, P.skin);
  // arms
  const arms = {};
  for (const [side, s] of [["L", 1], ["R", -1]]) {
    const sh = grp(s * 0.25, 0.52, 0); spine.add(sh);
    const up = capsule(0.065, 0.2, side === "L" ? mH : mH); up.position.y = -0.14; sh.add(up);
    const el = grp(0, -0.29, 0); sh.add(el);
    const lo = capsule(0.058, 0.18, mH); lo.position.y = -0.12; el.add(lo);
    const cuff = cyl(0.062, 0.04, mH2, 0, -0.22, 0); el.add(cuff);
    const hand = grp(0, -0.28, 0); el.add(hand);
    hand.add(sphere(0.058, mS, 0, 0, 0, 0.9, 1.05, 0.8));
    hand.add(sphere(0.025, mS, s * -0.04, 0.0, 0.03));
    arms[side] = { sh, el, hand };
  }
  // legs
  const legs = {};
  for (const [side, s] of [["L", 1], ["R", -1]]) {
    const hp = grp(s * 0.1, 0, 0); hips.add(hp);
    const th = capsule(0.085, 0.3, mP); th.position.y = -0.2; hp.add(th);
    const kn = grp(0, -0.43, 0); hp.add(kn);
    const sh = capsule(0.072, 0.3, mP); sh.position.y = -0.2; kn.add(sh);
    const ft = grp(0, -0.44, 0); kn.add(ft);
    const shoe = box(0.13, 0.09, 0.26, mat(P.shoe, 0.5), 0, -0.02, 0.05, true); ft.add(shoe);
    const sole = box(0.135, 0.03, 0.27, mat(P.sole, 0.7), 0, -0.065, 0.05, true); ft.add(sole);
    legs[side] = { hp, kn, ft };
  }
  const h = { root, body, hips, spine, neck, head, face, arms, legs, P };
  setPose(h, "stand"); setFace(face, "happy");
  return h;
}

export function setPose(h, pose) {
  const p = typeof pose === "string" ? POSES[pose] : pose;
  for (const side of ["L", "R"]) {
    const s = side === "L" ? 1 : -1;
    const [fw, ab] = p["sh" + side];
    const a = h.arms[side];
    a.sh.rotation.set(-fw * D2R, 0, s * ab * D2R, "ZXY");
    a.el.rotation.set(-p["el" + side] * D2R, 0, 0);
    const [hf, ha] = p["hip" + side];
    const l = h.legs[side];
    l.hp.rotation.set(-hf * D2R, 0, s * ha * D2R, "ZXY");
    l.kn.rotation.set(p["kn" + side] * D2R, 0, 0);
    l.ft.rotation.set(-p["kn" + side] * D2R * 0.4 + hf * D2R * 0.3, 0, 0);
  }
  h.spine.rotation.x = (p.spine || 0) * D2R;
}

export function handWorld(h, side = "R") {
  const v = new THREE.Vector3();
  h.arms[side].hand.getWorldPosition(v);
  return v;
}

// ------------------------------------------------------------------ animals
export function dog() {
  const root = grp(); const b = grp(); root.add(b);
  const c1 = mat(0xd98e48, 0.8), c2 = mat(0xf6e4cc, 0.8), dk = mat(0x2a1a10, 0.4);
  const body = capsule(0.16, 0.38, c1); body.rotation.z = Math.PI / 2; body.position.set(0, 0.42, 0); body.scale.set(1, 1, 0.95); b.add(body);
  const belly = sphere(0.14, c2, 0.02, 0.36, 0.0, 1.8, 0.8, 1.0); b.add(belly);
  const head = grp(0.36, 0.62, 0); b.add(head);
  head.add(sphere(0.15, c1));
  head.add(sphere(0.085, c2, 0.13, -0.04, 0, 1.2, 0.85, 0.95));
  head.add(sphere(0.035, dk, 0.23, -0.0, 0));
  const ears = [];
  for (const s of [-1, 1]) {
    const e = sphere(0.07, mat(0x9c5d2a, 0.8), -0.04, 0.12, s * 0.1, 0.6, 1.4, 0.35);
    e.rotation.x = s * 0.4; head.add(e); ears.push(e);
    head.add(sphere(0.032, EYE_W, 0.11, 0.05, s * 0.075, 1, 1, 0.8));
    head.add(sphere(0.018, EYE_P, 0.135, 0.055, s * 0.08));
  }
  const jaw = sphere(0.06, mat(0x7a2e2e, 0.5), 0.16, -0.09, 0, 1.0, 0.35, 0.75); head.add(jaw);
  const legs = [];
  for (const [x, z] of [[0.2, 0.09], [0.2, -0.09], [-0.2, 0.09], [-0.2, -0.09]]) {
    const g = grp(x, 0.36, z); b.add(g);
    const l = capsule(0.045, 0.2, c1); l.position.y = -0.17; g.add(l);
    g.add(sphere(0.05, c2, 0.02, -0.32, 0, 1.2, 0.7, 1));
    legs.push(g);
  }
  const tail = grp(-0.32, 0.5, 0); b.add(tail);
  const tl = capsule(0.03, 0.2, c1); tl.position.y = 0.12; tail.add(tl);
  tail.rotation.z = 0.6;
  // collar
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 20), mat(0x3a86ff, 0.4));
  col.position.set(0.27, 0.55, 0); col.rotation.y = Math.PI / 2; col.rotation.x = 0.5; b.add(col);
  return { root, b, head, jaw, legs, tail, ears };
}
export function animDog(d, t, { bark = 0, paddle = 0, wag = 1, look = 0 } = {}) {
  d.jaw.position.y = -0.09 - 0.05 * bark;
  d.jaw.rotation.z = -0.4 * bark;
  d.legs.forEach((g, i) => { g.rotation.z = paddle * 0.7 * Math.sin(t * 12 + i * 1.7); });
  d.tail.rotation.x = wag * 0.6 * Math.sin(t * 14);
  d.head.rotation.z = look;
  d.ears.forEach((e, i) => { e.rotation.z = paddle * 0.5 * Math.sin(t * 3 + i); });
}

export function cat() {
  const root = grp(); const b = grp(); root.add(b);
  const c = mat(0x8d99ae, 0.85), c2 = mat(0xdee2e6, 0.85);
  const body = sphere(0.17, c, 0, 0.16, 0, 1.35, 0.9, 0.95); b.add(body);
  const head = grp(0.2, 0.33, 0); b.add(head);
  head.add(sphere(0.12, c));
  head.add(sphere(0.06, c2, 0.08, -0.04, 0, 0.8, 0.7, 1.2));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), c); ear.position.set(0, 0.11, s * 0.06); ear.castShadow = true; head.add(ear);
    const lid = box(0.008, 0.012, 0.05, EYE_P, 0.11, 0.025, s * 0.05); head.add(lid);   // calm closed eyes
  }
  head.add(sphere(0.015, mat(0xe07a8f), 0.125, -0.015, 0));
  const tail = grp(-0.2, 0.15, 0); b.add(tail);
  const tl = capsule(0.03, 0.25, c); tl.position.y = 0.15; tail.add(tl); tail.rotation.z = 0.5;
  const paw = grp(0.18, 0.12, 0.08); b.add(paw);
  const pw = capsule(0.035, 0.12, c); pw.position.y = 0.06; paw.add(pw);
  for (const z of [-0.08, 0.08]) b.add(sphere(0.045, c, -0.12, 0.03, z, 1.3, 0.7, 1));
  return { root, b, head, tail, paw };
}
export function animCat(c, t, lick = 0) {
  c.tail.rotation.x = 0.3 * Math.sin(t * 1.3);
  c.paw.rotation.z = 0.4 + 1.6 * lick;
  c.head.rotation.z = -0.2 * lick;
}

export function pigeon() {
  const root = grp(); const b = grp(); root.add(b);
  const g = mat(0x9aa5b1, 0.8), g2 = mat(0x6f7d8c, 0.8);
  b.add(sphere(0.12, g, 0, 0.12, 0, 1.4, 0.85, 0.9));
  const head = grp(0.13, 0.25, 0); b.add(head);
  head.add(sphere(0.065, mat(0x7f8fa0, 0.7)));
  head.add(sphere(0.05, mat(0x6aa38a, 0.4), -0.02, -0.06, 0, 1, 0.8, 1));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 8), mat(0xe5a64a)); beak.rotation.z = -Math.PI / 2; beak.position.set(0.08, -0.005, 0); head.add(beak);
  for (const s of [-1, 1]) { head.add(sphere(0.02, mat(0xffb703, 0.3), 0.035, 0.02, s * 0.045)); head.add(sphere(0.01, EYE_P, 0.045, 0.022, s * 0.055)); }
  const wings = [];
  for (const s of [-1, 1]) {
    const w = grp(0.02, 0.17, s * 0.08); b.add(w);
    const m = sphere(0.1, g2, -0.06, 0, s * 0.08, 1.6, 0.25, 1.1); w.add(m); wings.push(w);
  }
  const tail = sphere(0.06, g2, -0.2, 0.12, 0, 1.4, 0.3, 0.9); b.add(tail);
  for (const s of [-1, 1]) b.add(cyl(0.01, 0.08, mat(0xd9777b), 0.0, 0.02, s * 0.04));
  return { root, b, head, wings };
}
export function animPigeon(p, t, flap = 0) {
  p.wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * flap * (0.2 + 0.9 * Math.sin(t * 24)); });
  p.head.rotation.y = 0.6 * Math.sin(t * 2.7) * (flap ? 1 : 0.3);
  p.head.position.x = 0.13 + 0.02 * Math.sin(t * 8);
}

// ------------------------------------------------------------------ vehicles
export function car(color = 0x3a86ff, driver = true) {
  const root = grp(); const b = grp(); root.add(b);
  const paint = physical(color, { roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.05 }), glass = mat(0x9ec5e8, 0.05, 0.3, { transparent: true, opacity: 0.28, depthWrite: false });
  const body = box(4.2, 0.75, 1.85, paint, 0, 0.7, 0, true); b.add(body);
  b.add(box(2.3, 0.09, 1.7, paint, -0.3, 1.66, 0, true));
  for (const x of [-1.38, -0.3, 0.78]) for (const z of [-0.8, 0.8]) b.add(box(0.09, 0.6, 0.07, paint, x, 1.36, z));
  b.add(box(0.08, 0.55, 1.6, paint, -1.42, 1.36, 0));
  for (const z of [-0.83, 0.83]) b.add(box(2.05, 0.52, 0.02, glass, -0.3, 1.36, z));
  { const sw = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24), mat(0x222222)); sw.position.set(0.5, 1.12, 0.4); sw.rotation.y = Math.PI / 2; sw.rotation.x = 0.4; b.add(sw); }
  const wind = box(0.08, 0.5, 1.5, glass, 0.86, 1.33, 0); wind.rotation.z = 0.5; b.add(wind);
  for (const s of [-1, 1]) {
    b.add(box(0.06, 0.18, 0.4, mat(0xfff3b0, 0.2, 0, { emissive: 0xfff3b0, emissiveIntensity: 0.5 }), 2.1, 0.78, s * 0.6));
    b.add(box(0.06, 0.15, 0.35, mat(0xff2d2d, 0.3, 0, { emissive: 0x550000 }), -2.1, 0.8, s * 0.65));
  }
  const wheels = [];
  for (const [x, z] of [[1.35, 0.85], [1.35, -0.85], [-1.35, 0.85], [-1.35, -0.85]]) {
    const w = grp(x, 0.38, z); b.add(w);
    const tyre = cyl(0.38, 0.28, mat(0x1d1d1d, 0.9)); tyre.rotation.x = Math.PI / 2; w.add(tyre);
    const hub = cyl(0.2, 0.3, mat(0xced4da, 0.3, 0.7)); hub.rotation.x = Math.PI / 2; w.add(hub);
    const spoke = box(0.36, 0.06, 0.31, mat(0x6c757d, 0.4)); w.add(spoke);
    wheels.push(w);
  }
  let drv = null;
  if (driver) {
    drv = human(PAL.driver);
    drv.root.position.set(-0.05, -0.32, 0.4); drv.root.scale.setScalar(0.92); drv.root.rotation.y = Math.PI / 2;
    setPose(drv, { ...POSES.sit, shL: [70, 10], shR: [70, 10], elL: 30, elR: 30 });
    b.add(drv.root);
  }
  return { root, b, wheels, drv };
}

export function plane() {
  const root = grp(); const b = grp(); root.add(b);
  const w = mat(0xf8f9fa, 0.35, 0.1), blue = mat(0x2b59c3, 0.4);
  const fus = capsule(1.0, 14, w); fus.rotation.z = Math.PI / 2; b.add(fus);
  const nose = sphere(1.0, w, 7.2, 0, 0, 1.3, 0.95, 1); b.add(nose);
  b.add(box(5.0, 0.18, 16, w, -0.5, -0.4, 0, true));
  b.add(box(2.6, 0.15, 6, w, -7.5, 0.2, 0, true));
  const fin = box(2.6, 3.2, 0.2, blue, -7.6, 1.8, 0, true); fin.rotation.z = -0.35; b.add(fin);
  for (const s of [-1, 1]) { const e = cyl(0.55, 2.2, mat(0xadb5bd, 0.3, 0.4), 0.4, -0.95, s * 3.4); e.rotation.z = Math.PI / 2; b.add(e); }
  b.add(box(14, 0.25, 2.05, blue, 0, -0.35, 0));
  for (let i = 0; i < 14; i++) b.add(sphere(0.12, mat(0x1b263b, 0.1), -5 + i * 0.8, 0.35, 0.96, 1, 1, 0.3));
  b.add(box(0.5, 0.6, 1.6, mat(0x1b263b, 0.1), 6.6, 0.4, 0));
  return { root, b };
}

// ------------------------------------------------------------------ props
export function mug(color = 0xe9ecef) {
  const g = grp();
  const m = mat(color, 0.35);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.11, 24, 1, true), m); c.castShadow = true; g.add(c);
  g.add(cyl(0.042, 0.008, m, 0, -0.051, 0));
  const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), m); hdl.position.set(0.05, 0, 0); g.add(hdl);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0462, 0.0442, 0.03, 24, 1, true), mat(0xe76f51, 0.4)); g.add(stripe);
  const coffee = cyl(0.041, 0.006, mat(0x4a2c17, 0.15), 0, 0.04, 0); g.add(coffee);
  g.userData.coffee = coffee;
  return g;
}

// wobbling liquid blob (coffee, water, milk)
export function blob(r, color, opts = {}) {
  const geo = new THREE.SphereGeometry(1, 40, 28);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: opts.rough ?? 0.08, metalness: 0, transmission: opts.trans ?? 0, thickness: 0.5, clearcoat: 1, clearcoatRoughness: 0.05, transparent: !!opts.opacity, opacity: opts.opacity ?? 1 });
  const o = new THREE.Mesh(geo, m); o.castShadow = true;
  o.scale.setScalar(r);
  o.userData = { base, seed: opts.seed ?? Math.random() * 10, r };
  return o;
}
export function wobble(o, t, amt = 0.12) {
  const p = o.geometry.attributes.position, b = o.userData.base, s = o.userData.seed;
  for (let i = 0; i < p.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2];
    const d = 1 + amt * (Math.sin(3 * x + t * 3.1 + s) * 0.5 + Math.sin(4 * y - t * 4.3 + s * 2) * 0.35 + Math.sin(3 * z + t * 2.2) * 0.3);
    p.array[i * 3] = x * d; p.array[i * 3 + 1] = y * d; p.array[i * 3 + 2] = z * d;
  }
  p.needsUpdate = true; o.geometry.computeVertexNormals();
}

export function chair(color = 0x2a9d8f) {
  const g = grp(); const m = mat(color, 0.5, 0.3);
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g.add(cyl(0.02, 0.46, m, x, 0.23, z));
  g.add(box(0.48, 0.04, 0.48, m, 0, 0.47, 0, true));
  g.add(box(0.48, 0.42, 0.04, m, 0, 0.72, -0.22, true));
  return g;
}
export function table(color = 0xf1f1f1) {
  const g = grp(); const m = mat(color, 0.4, 0.3);
  g.add(cyl(0.38, 0.03, m, 0, 0.74, 0)); g.add(cyl(0.035, 0.74, m, 0, 0.37, 0)); g.add(cyl(0.22, 0.02, m, 0, 0.01, 0));
  return g;
}
export function bike() {
  const g = grp(); const fr = mat(0xe76f51, 0.4, 0.3), tyre = mat(0x222222, 0.8);
  for (const x of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 32), tyre); w.position.set(x, 0.36, 0); w.castShadow = true; g.add(w); }
  const bar = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0); const c = cyl(0.022, l, fr, (x0 + x1) / 2, (y0 + y1) / 2, 0); c.rotation.z = Math.atan2(x0 - x1, y1 - y0); g.add(c); };
  bar(-0.55, 0.36, -0.1, 0.78); bar(-0.1, 0.78, 0.45, 0.78); bar(0.45, 0.78, 0.55, 0.36); bar(-0.1, 0.78, 0.0, 0.36); bar(0.0, 0.36, -0.55, 0.36); bar(0.45, 0.78, 0.4, 0.95);
  g.add(box(0.22, 0.05, 0.1, mat(0x222222), -0.12, 0.84, 0, true));
  g.add(box(0.04, 0.04, 0.45, mat(0x222222), 0.4, 0.96, 0));
  return g;
}
export function trashcan() {
  const g = grp(); const m = mat(0x52796f, 0.6, 0.3);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.9, 20), m); c.position.y = 0.45; c.castShadow = true; g.add(c);
  g.add(cyl(0.33, 0.08, mat(0x354f52, 0.5, 0.3), 0, 0.92, 0));
  return g;
}
export function newspaper() {
  const g = grp();
  const tex = canvasTex(256, 180, (c) => {
    c.fillStyle = "#f4f1ea"; c.fillRect(0, 0, 256, 180);
    c.fillStyle = "#222"; c.font = "bold 30px serif"; c.fillText("DAILY NEWS", 20, 38);
    c.fillStyle = "#888"; for (let i = 0; i < 7; i++) c.fillRect(20, 60 + i * 16, i % 3 === 2 ? 140 : 216, 7);
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }));
  p.castShadow = true; g.add(p);
  return g;
}
export function pizzaBox() {
  const g = grp();
  const m = mat(0xe8d3a8, 0.9);
  g.add(box(0.46, 0.05, 0.46, m, 0, 0.025, 0));
  const lid = grp(0, 0.05, -0.23); g.add(lid);
  const tex = canvasTex(256, 256, (c) => {
    c.fillStyle = "#e8d3a8"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#d62839"; c.beginPath(); c.arc(128, 128, 70, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.font = "bold 38px sans-serif"; c.textAlign = "center"; c.fillText("PIZZA", 128, 142);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.46), [m, m, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), m, m, m]);
  top.position.set(0, 0, 0.23); top.castShadow = true; lid.add(top);
  g.userData.lid = lid;
  return g;
}
const sliceShape = new THREE.Shape(); sliceShape.moveTo(0, 0.2); sliceShape.lineTo(-0.11, -0.06); sliceShape.quadraticCurveTo(0, -0.1, 0.11, -0.06); sliceShape.lineTo(0, 0.2);
const sliceGeo = new THREE.ExtrudeGeometry(sliceShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
export function pizzaSlice() {
  const g = grp();
  const s = new THREE.Mesh(sliceGeo, mat(0xf4c25b, 0.6)); s.castShadow = true; g.add(s);
  for (const [x, y] of [[0, 0.07], [-0.04, -0.02], [0.045, -0.01]]) g.add(sphere(0.022, mat(0xc0392b, 0.5), x, y, 0.028, 1, 1, 0.3));
  const crust = capsule(0.022, 0.2, mat(0xc98a3a, 0.7)); crust.rotation.z = Math.PI / 2; crust.position.set(0, -0.075, 0.012); g.add(crust);
  return g;
}
export function ball() {
  const g = grp();
  const tex = canvasTex(128, 64, (c) => { c.fillStyle = "#e63946"; c.fillRect(0, 0, 128, 64); c.fillStyle = "#fff"; c.fillRect(0, 26, 128, 12); c.fillRect(60, 0, 8, 64); });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
  b.castShadow = true; g.add(b);
  return g;
}
export function lamppost(h = 5.2) {
  const g = grp(); const m = mat(0x2b2d42, 0.5, 0.5);
  g.add(cyl(0.09, h, m, 0, h / 2, 0));
  g.add(cyl(0.16, 0.5, m, 0, 0.25, 0));
  const arm = cyl(0.05, 1.0, m, 0.45, h - 0.05, 0); arm.rotation.z = Math.PI / 2; g.add(arm);
  const head = box(0.5, 0.15, 0.3, m, 0.85, h - 0.12, 0, true); g.add(head);
  g.add(box(0.4, 0.04, 0.22, mat(0xfff3b0, 0.3, 0, { emissive: 0xffe2a0, emissiveIntensity: 1.6 }), 0.85, h - 0.2, 0));
  return g;
}
export function tree(s = 1, col = 0x2f8f5b, seed = 1) {
  const g = grp();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 2.8 * s, 10), mat(0x6b4a32, 0.9)); tr.position.y = 1.4 * s; tr.castShadow = true; g.add(tr);
  const leaf = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, flatShading: true });
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pts = [[0, 3.8, 0, 1.6], [-1.0, 3.2, 0.3, 1.15], [1.0, 3.3, -0.2, 1.2], [0.3, 4.7, 0.2, 1.1], [-0.4, 4.3, -0.6, 1.0], [0.5, 3.5, 0.9, 1.0]];
  for (const [x, y, z, r] of pts) { const m = new THREE.Mesh(geo, leaf); m.position.set(x * s, y * s, z * s); m.scale.setScalar(r * s); m.rotation.set(seed + x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
}
export function candle() {
  const g = grp();
  g.add(cyl(0.035, 0.16, mat(0xfdf0d5, 0.5), 0, 0.08, 0));
  g.add(cyl(0.004, 0.02, mat(0x222222), 0, 0.17, 0));
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), flameM);
  g.add(flame);
  const coreM = new THREE.MeshBasicMaterial({ color: 0xfff6d6, transparent: true, opacity: 0.9 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), coreM); g.add(core);
  const light = new THREE.PointLight(0xffa64a, 1.5, 3, 1.5); light.position.y = 0.25; g.add(light);
  const gt = canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.3, "rgba(255,255,255,0.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
  const glowM = new THREE.SpriteMaterial({ map: gt, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const glow = new THREE.Sprite(glowM); glow.scale.setScalar(0.35); g.add(glow);
  g.userData = { flame, core, light, flameM, coreM, glow, glowM };
  return g;
}
export function animCandle(c, t, blue) {
  const { flame, core, light, flameM, coreM } = c.userData;
  const fl = 1 + 0.08 * Math.sin(t * 17) + 0.05 * Math.sin(t * 29);
  const h = lerp(0.07 * fl, 0.022, blue), w = lerp(0.018, 0.022, blue);
  flame.scale.set(w, h, w); flame.position.y = 0.18 + h * 0.75;
  core.scale.set(w * 0.5, h * 0.55, w * 0.5); core.position.y = 0.18 + h * 0.5;
  flameM.color.setRGB(lerp(1, 0.25, blue), lerp(0.7, 0.45, blue), lerp(0.28, 1, blue));
  coreM.color.setRGB(lerp(1, 0.75, blue), lerp(0.96, 0.92, blue), lerp(0.84, 1, blue));
  light.color.setRGB(lerp(1, 0.35, blue), lerp(0.65, 0.55, blue), lerp(0.29, 1, blue));
  light.intensity = lerp(1.6, 0.7, blue);
  c.userData.glow.position.y = flame.position.y; c.userData.glowM.color.copy(light.color); c.userData.glow.scale.setScalar(lerp(0.32, 0.16, blue) * fl);
}

export function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
