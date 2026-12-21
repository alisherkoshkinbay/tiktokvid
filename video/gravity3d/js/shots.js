// Shot list: every shot = time range, set, state time, camera, overlays.
import * as THREE from "three";
import * as C from "./chars.js";
import * as O from "./overlay.js";
import { clamp, lerp, ease, easeIO, easeOut, easeIn, eob, noise, kf, tau, rise, TL, S, E, Wd } from "./lib.js";
import { ROOF, LAMP, DAN0, grabTime } from "./world.js";
import { ER, llLocal } from "./sets.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wp = (o) => o.getWorldPosition(new THREE.Vector3());
const A = (v) => [v.x, v.y, v.z];
const add = (v, x, y, z) => [v.x + x, v.y + y, v.z + z];
const L3 = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
const orbit = (c, r, h, a) => [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)];
const fadeIn = (t, t0, d = 0.4) => clamp((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => clamp((t1 - t) / d);
const looseObj = (W, kind, x) => W.loose.find((l) => l.kind === kind && l.x === x).o;

// Singapore (Dan's city) on the globe
const DAN_LL = { lat: 1.35, lon: 103.8 };
// spin (deg) that turns a longitude to face +z
const faceSpin = (lon) => { const p = llLocal(0, lon); return -Math.atan2(p.x, p.z) * 180 / Math.PI; };

export function buildShots() {
  const T0 = TL.T0, T60 = TL.T60, CRASH = TL.CRASH, TF = TL.T_FALL;
  const F0 = TF - 0.6;
  const tg = grabTime();
  const sp0 = faceSpin(DAN_LL.lon);
  const sh = [];
  const add_ = (t0, t1, o) => sh.push({ t0, t1, ...o });

  // ---------------------------------------------------------------- COLD OPEN (teaser)
  add_(0, 1.7, { set: "city", st: () => 204, shake: 0.15,
    cam: (t, u, W) => ({ p: orbit([10, 42, 0], 70, 16, 0.35 + 0.12 * u), l: [8, 40, -2], fov: 42 }),
    post: (t) => ({ fade: fadeIn(t, 0, 0.5) }) });
  add_(1.7, 3.2, { set: "city", st: (t) => 140 + (t - 1.7),
    cam: (t, u, W) => { const d = wp(W.dog.root); return { p: add(d, 1.8 + 0.4 * u, 0.2, 3.0), l: add(d, 0.2, 0.4, 0), fov: 34 }; } });
  add_(3.2, 4.7, { set: "city", st: (t) => 200 + (t - 3.2),
    cam: (t, u, W) => { const g = wp(W.grip); return { p: add(g, 3.2 - u, -0.6, 4.2), l: add(g, 0, 0.9, 0), fov: 36 }; } });
  add_(4.7, 6.2, { set: "city", st: (t) => 112 + (t - 4.7),
    cam: (t, u, W) => { const c = wp(W.car.root); return { p: add(c, -3.4 + u, 0.6, 5.6), l: add(c, 0.4, 1.0, 0), fov: 36 }; },
    ov: (t) => O.title("What if gravity disappeared...", O.W / 2, 860, 64, fadeIn(t, 4.85, 0.3) * fadeOut(t, 6.2, 0.2), { italic: true }) });
  add_(6.2, 8.0, { set: "city", st: (t) => t,
    cam: (t, u) => ({ p: L3([2, 14, 22], [4, 3.2, 15], easeOut(u)), l: [8, 2, 0], fov: 40 }),
    post: (t) => ({ flash: clamp(1 - (t - 6.2) / 0.35) }),
    ov: (t) => O.title("One minute earlier.", O.W / 2, 860, 58, fadeIn(t, 6.5) * fadeOut(t, 8.0), { italic: true }) });

  // ---------------------------------------------------------------- MORNING
  add_(8.0, 10.2, { set: "city", cam: (t, u) => ({ p: [19.95 - 0.15 * u, 4.36, 2.5 - 0.35 * u], l: [19.6, 4.3, 0.3], fov: 30 }), focus: [19.6, 4, 0, 8] });
  add_(10.2, 13.6, { set: "city", cam: (t, u, W) => { const d = wp(W.dan.hips); return { p: [d.x - 0.8, 1.5, 6.6], l: [d.x + 0.3, 1.15, 0.4], fov: 32 }; } });
  add_(13.6, 14.5, { set: "city", cam: (t, u, W) => { const m = wp(W.mug); return { p: add(m, 0.22 - 0.05 * u, 0.1, 0.5), l: add(m, 0, 0.02, 0), fov: 30 }; }, focus: [7.6, 1, 1, 5] });
  add_(14.5, 15.5, { set: "city", cam: (t, u) => ({ p: [7.15, 0.95, 2.7 - 0.1 * u], l: [7.6, 1.8, 1.0], fov: 36 }), post: () => ({ tint: "rgba(255,200,120,0.08)" }) });
  add_(15.5, 18.3, { set: "city", cam: (t, u) => ({ p: [7.3 + 0.4 * u, 0.55, 4.8 - 0.4 * u], l: [7.7, 0.55, 1.95], fov: 34 }), focus: [7.6, 0, 2, 5] });
  add_(18.3, 21.7, { set: "city", cam: (t, u) => ({ p: L3([20.0, 4.3, 3.2], [19.63, 4.3, 1.0], easeIO(u)), l: [19.6, 4.3, 0.3], fov: 30 }), focus: [19.6, 4, 0, 8],
    post: (t, u) => ({ vignette: 1 + 0.6 * u }) });
  add_(21.7, T0, { set: "city", cam: (t, u, W) => { const h = wp(W.dan.head); return { p: add(h, 0.16, 0.0, 0.78 - 0.1 * u), l: A(h), fov: 30 }; }, focus: [7.6, 1, 1, 5] });

  // ---------------------------------------------------------------- GRAVITY OFF
  add_(T0, 25.8, { set: "city", shake: (t) => 0.35 * Math.exp(-(t - T0) * 3),
    cam: (t, u) => ({ p: L3([12.8, 2.0, 12.8], [12.2, 2.3, 12.0], u), l: [8.6, 1.5, 1], fov: 38 }),
    post: (t) => ({ flash: 0.55 * Math.exp(-(t - T0) * 5), tint: `rgba(80,120,255,${0.12 * Math.exp(-(t - T0) * 1.5)})` }) });
  add_(25.8, 27.4, { set: "city", cam: (t, u) => ({ p: orbit([8.5, 0, 1.5], 6, 21, -0.2 + 0.25 * u), l: [8.5, 0, 1.5], fov: 48 }), focus: [8, 0, 1, 14] });
  add_(27.4, 28.5, { set: "city", cam: (t, u, W) => { const h = wp(W.courier.head); return { p: add(h, 0.55, -0.15, 1.05), l: A(h), fov: 32 }; }, focus: [9.7, 1, 2, 5] });
  add_(28.5, 29.7, { set: "city", cam: (t, u, W) => { const h = wp(W.cat.head); return { p: add(h, 0.7 - 0.1 * u, 0.15, 1.1), l: A(h), fov: 30 }; }, focus: [14, 3.6, 0, 5] });
  add_(29.7, 31.4, { set: "city", cam: (t, u, W) => { const m = wp(W.mug); return { p: add(m, 0.02, 0.16, 0.42), l: add(m, 0, 0.09, 0), fov: 28 }; }, focus: [7.6, 1, 1, 5] });
  add_(31.4, 34.3, { set: "city", cam: (t, u, W) => { const h = wp(W.dan.head); return { p: L3([7.7, 1.5, 4.6], [h.x + 0.05, h.y + 0.02, 2.0], easeIO(u)), l: A(h), fov: 32 }; }, focus: [7.6, 1, 1, 6],
    post: (t) => ({ fade: fadeOut(t, 34.3, 0.4) }) });

  // ---------------------------------------------------------------- TITLE
  add_(34.3, 42.72, { set: "space",
    space: (t, u) => ({ spin: sp0 - 30 + 12 * u, tilt: 23.4 }),
    cam: (t, u) => ({ p: L3([-6, 4, 36], [-2, 3, 31], easeIO(u)), l: [0, 0, 0], fov: 38 }),
    post: (t) => ({ fade: fadeIn(t, 34.3, 0.7) * fadeOut(t, 42.72, 0.35) }),
    ov: (t) => {
      const a = fadeIn(t, 35.1, 0.8) * fadeOut(t, 42.4, 0.4);
      O.title("WHAT IF", O.W / 2, 400, 54, a, { font: "Inter", spacing: 18, color: "#ffae34" });
      O.title("Gravity Disappeared", O.W / 2, 530, 128, a);
      O.title("for 60 Seconds?", O.W / 2, 660, 128, fadeIn(t, 35.7, 0.8) * fadeOut(t, 42.4, 0.4), { italic: true });
    } });

  // ---------------------------------------------------------------- SECOND ONE
  add_(42.72, 49.6, { set: "city", hud: true,
    cam: (t, u, W) => { const c = wp(W.coffee); const a = -0.5 + 0.9 * u; return { p: [c.x + 0.62 * Math.sin(a), c.y + 0.04, c.z + 0.62 * Math.cos(a)], l: A(c), fov: 30 }; }, focus: [7.6, 1, 1, 5] });
  add_(49.6, 53.0, { set: "city", hud: true, cam: (t, u) => ({ p: [8.0, 0.9, 6.4 - 0.4 * u], l: [7.6, 1.0, 1.0], fov: 32 }) });
  add_(53.0, 54.6, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.dan.head); return { p: add(h, 0.1, 0, 0.95), l: A(h), fov: lerp(36, 25, easeOut(u * 3)) }; }, focus: [7.6, 1, 1, 5] });
  add_(54.6, 58.4, { set: "city", hud: true, cam: (t, u) => ({ p: [4.2 + 0.3 * u, 1.2, 5.6 - 0.3 * u], l: [7.6, 1.1, 1.1], fov: 34 }),
    ov: (t, u, W, cam) => {
      const p = proj(cam, V(8.3, 1.4, 1.0)); const q = proj(cam, V(8.3, 0.2, 1.0));
      const cut = clamp((t - Wd("vo2", 5, "stopped")) / 0.3);
      const a = fadeIn(t, 54.9, 0.3) * (1 - 0.65 * cut);
      O.arrow(p[0] + 60, p[1] - 80, q[0] + 60, q[1], "#ff4d4d", 12, a);
      O.label("GRAVITY", p[0] + 60, p[1] - 120, a, { col: "#ff4d4d" });
      if (cut > 0) O.cross(p[0] + 60, (p[1] + q[1]) / 2 - 40, 140 * cut, "#ffffff", cut);
    } });
  add_(58.4, 61.0, { set: "city", hud: true, cam: (t, u) => ({ p: [8.25 - 0.1 * u, 0.14, 2.6], l: [7.6, 0.2, 1.0], fov: 30 }), focus: [7.6, 0, 1, 4],
    ov: (t, u, W, cam) => { const p = proj(cam, V(7.6, rise(tau(t)) / 2, 1.3)); O.label("+" + Math.round(rise(tau(t)) * 100) + " cm", p[0] + 160, p[1], fadeIn(t, 59.2, 0.3), { size: 32 }); } });

  // ---------------------------------------------------------------- THE SECRET (space)
  add_(61.0, 66.6, { set: "space", hud: true,
    space: (t, u) => ({ spin: sp0, tilt: 0, marker: { ...DAN_LL, alpha: 1, size: 0.9 } }),
    cam: (t, u, P) => { const m = wp(P.marker); const d = m.clone().normalize(); const r = lerp(ER * 1.25, ER * 3.4, easeIO(u * 1.1)); return { p: [d.x * r + 0.5, d.y * r + 1.2 * u, d.z * r], l: A(m.clone().multiplyScalar(1 - easeIO(u))), fov: 40 }; },
    post: (t) => ({ flash: clamp(1 - (t - 61) / 0.25) * 0.6 }) });
  add_(66.6, 77.4, { set: "space", hud: true,
    space: (t, u) => ({ spin: sp0 - 25 + 50 * u, tilt: 12, rings: { 0: fadeIn(t, 67.4, 0.8) }, marker: { ...DAN_LL, alpha: 1, size: 0.9 }, arrows: fadeIn(t, 69.5, 1.0), arrowsOnly: [0], arrowLon: DAN_LL.lon }),
    cam: (t, u) => ({ p: orbit([0, 0, 0], 30 - 2 * u, 7, 0.15 - 0.2 * u), l: [0, 0.5, 0], fov: 40 }),
    ov: (t, u, P, cam) => {
      const m = wp(P.marker);
      if (m.z > -2) { const p = proj(cam, m); O.label("DAN", p[0], p[1] - 70, fadeIn(t, 67.0), { size: 28, line: [p[0], p[1] - 12] }); }
      O.title("1,670 km/h", O.W / 2, 860, 96, fadeIn(t, Wd("vo2", 10, "one") - 0.2, 0.4), { font: "Inter", color: "#ffae34" });
    } });
  add_(77.4, 88.9, { set: "space", hud: true,
    space: (t, u) => ({ spin: sp0 + 25, tilt: 0, diagram: easeIO((t - 80.6) / 6.0), diagAlpha: fadeIn(t, 77.6) }),
    cam: (t, u) => ({ p: [4.6, ER + 2.2, 13.5 - 0.6 * u], l: [4.4, ER - 0.6, 0], fov: 40 }),
    ov: (t, u, P, cam) => {
      if (!P.diagA) return;
      const a = proj(cam, P.diagA), b = proj(cam, P.diagB);
      O.label("with gravity: you follow the curve", b[0] - 40, b[1] + 70, fadeIn(t, 78.2) * fadeOut(t, 81.2), { size: 28, col: "#ffae34" });
      O.label("no gravity: straight line", a[0], a[1] - 70, fadeIn(t, 81.4), { size: 28, col: "#ffffff" });
      if (t > 84.6) O.label("the ground curves away", (a[0] + b[0]) / 2 + 220, (a[1] + b[1]) / 2, fadeIn(t, 84.7), { size: 28, col: "#8ecae6" });
    } });

  // ---------------------------------------------------------------- TEN SECONDS
  add_(88.9, 93.7, { set: "city", hud: true, cam: (t, u) => ({ p: [10.6 - 0.4 * u, 1.3, 7.8 - 0.5 * u], l: [7.6, 2.3, 1.0], fov: 34 }),
    post: (t) => ({ fade: fadeIn(t, 88.9, 0.5) }) });
  add_(93.7, 98.4, { set: "city", hud: true, cam: (t, u, W) => { const d = wp(W.dog.root); return { p: add(d, -1.6, -0.5, 3.8), l: add(d, 0.3, 0.5, 0), fov: 36 }; } });
  add_(98.4, 100.0, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.dan.head); return { p: add(h, 0.35, 0.1, 0.9), l: A(h), fov: 30 }; }, focus: [7.6, 3, 1, 5] });
  add_(100.0, 103.1, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.car.drv.head); return { p: add(h, 2.0, 0.2, 0.9), l: A(h), fov: 30 }; }, focus: "car" });
  add_(103.1, 106.0, { set: "city", hud: true, cam: (t, u, W) => { const c = wp(W.car.root); return { p: add(c, -1 + u, 1.6, 11), l: add(c, 0, 0.9, 0), fov: 40 }; }, focus: "car",
    ov: (t, u, W, cam) => { const c = wp(W.car.root); const p = proj(cam, V(c.x - 1.35, c.y + 0.2, c.z + 0.9)); O.label("BRAKES: ON", p[0], p[1] - 160, fadeIn(t, 103.3) , { col: "#ff4d4d" }); O.label("SPEED: SAME", p[0] + 420, p[1] - 160, fadeIn(t, 104.1)); } });
  add_(106.0, 113.9, { set: "city", hud: true, cam: (t, u, W) => { const c = wp(W.car.root); return { p: add(c, 8.5 - 2 * u, -0.4 + 0.8 * u, 5.5), l: add(c, 0, 1.0, 0), fov: 38 }; }, focus: "car",
    ov: (t, u, W, cam) => { const c = wp(W.car.root); const p = proj(cam, V(c.x, c.y + 0.3, c.z + 0.9));
      O.label("WEIGHT: 0", p[0] - 200, p[1] + 120, fadeIn(t, Wd("vo3", 5, "weight") - 0.1)); O.label("FRICTION: 0", p[0] + 200, p[1] + 120, fadeIn(t, Wd("vo3", 5, "friction", 2) - 0.1), { col: "#ff4d4d" }); } });

  // ---------------------------------------------------------------- CANDLE
  add_(113.9, 124.6, { set: "cafe", hud: true, cam: (t, u) => ({ p: L3([0.35, 1.2, 1.45], [0.05, 1.1, 0.72], easeIO(u)), l: [0, 1.0, 0.1], fov: 30 }),
    post: (t) => ({ flash: 0 }) });

  // ---------------------------------------------------------------- FOUNTAIN
  add_(124.6, 129.6, { set: "city", hud: true, cam: (t, u, W) => { const y = rise(tau(t)); return { p: orbit([38, 0, 0.6], 8.5, 1.4, -0.5 + 0.4 * u), l: [38, lerp(1.5, y * 0.8 + 2, easeIO(u)), 0.6], fov: 44 }; }, focus: "fountain" });
  add_(129.6, 133.8, { set: "city", hud: true, cam: (t, u, W) => { const p = wp(W.pigeon.root); return { p: add(p, 0.75 - 0.2 * u, 0.15, 1.5), l: add(p, 0, 0.25, 0), fov: 34 }; }, focus: "fountain" });

  // ---------------------------------------------------------------- PLANES
  add_(133.8, 144.8, { set: "city", hud: true, plane: true, cam: (t, u, W) => { const p = wp(W.plane.root); return { p: add(p, -34 + 8 * u, -4 + 2 * u, 44), l: add(p, 6, 2, 0), fov: 34, roll: 0.06 * Math.sin(t * 0.5) }; },
    focus: "plane",
    ov: (t, u, W, cam) => {
      const p = proj(cam, wp(W.plane.root));
      const a1 = fadeIn(t, Wd("vo3", 12, "lift") - 0.1), a2 = fadeIn(t, Wd("vo3", 12, "weight") - 0.1);
      O.arrow(p[0], p[1] - 40, p[0], p[1] - 220, "#7bd389", 12, a1); O.label("LIFT", p[0], p[1] - 260, a1, { col: "#7bd389" });
      O.arrow(p[0] + 140, p[1] + 40, p[0] + 140, p[1] + 200, "#ff4d4d", 12, a2 * 0.5); O.label("WEIGHT: 0", p[0] + 140, p[1] + 240, a2, { col: "#ff4d4d" }); if (a2 > 0) O.cross(p[0] + 140, p[1] + 120, 110 * a2, "#ffffff", a2);
    } });

  // ---------------------------------------------------------------- 30 SECONDS
  add_(144.8, 150.9, { set: "city", hud: true, cam: (t, u, W) => { const d = wp(W.dan.hips); return { p: L3([12.5, 1.5, 12.5], [11.5, d.y + 1.0, 8.5], easeIO(u)), l: L3([7.6, 2.5, 0], [7.6, d.y + 0.3, 0], easeIO(u)), fov: 42 }; }, focus: "dan",
    post: (t) => ({ fade: fadeIn(t, 144.8, 0.3) }),
    ov: (t, u, W, cam) => { const p = proj(cam, V(9.3, 15, -1)); O.label("15 m", p[0] + 80, p[1], fadeIn(t, Wd("vo4", 1, "fifteen") - 0.1), { size: 32 }); } });
  add_(150.9, 153.3, { set: "city", hud: true, cam: (t, u) => ({ p: [10.6 - 0.3 * u, 21.6, 4.8], l: [7.5, 19.4, -1.5], fov: 40 }), focus: [7.5, 19, 0, 8] });
  add_(153.3, 156.6, { set: "city", hud: true, cam: (t, u) => ({ p: [8.75, 19.9, -4.75], l: [7.0, 19.25, -1.2], fov: 52 }), focus: [7.5, 19, -2, 8] });
  add_(156.6, 160.8, { set: "city", hud: true, cam: (t, u) => ({ p: [15.5 - 2 * u, 10, 14.6], l: [12, 19, -1], fov: 55 }), focus: [12, 10, 0, 25] });
  add_(160.8, 162.0, { set: "city", hud: true, cam: (t, u) => ({ p: [-3, 1.5, 10], l: [-3, lerp(6, 24, easeIO(u)), -1], fov: 46 }), focus: [-3, 10, 0, 20],
    ov: (t, u, W, cam) => O.label("BOLTED", O.W / 2, 300, fadeIn(t, 160.9, 0.2), { col: "#7bd389" }) });
  add_(162.0, 162.7, { set: "city", hud: true, cam: (t, u) => ({ p: [21.5, 2.2, 7.5], l: [24.5, 3.8, 2.4], fov: 40 }), focus: [24, 2, 2, 8],
    ov: () => O.label("BOLTED", O.W / 2, 300, 1, { col: "#7bd389" }) });
  add_(162.7, 165.5, { set: "city", hud: true, cam: (t, u) => ({ p: [13.2 - 0.6 * u, 1.6, 7.6], l: [9.9, 2.7, 2.5], fov: 36 }), focus: [10, 2, 2, 8],
    ov: (t, u, W, cam) => { const p = proj(cam, V(LAMP.x, 3.6, LAMP.z)); O.label("BOLTED", p[0] - 130, p[1], 1, { col: "#7bd389" }); const q = proj(cam, wp(W.courier.hips)); O.label("NOT BOLTED", q[0] + 120, q[1] + 120, fadeIn(t, 164.0), { col: "#ff4d4d" }); } });
  add_(165.5, 167.6, { set: "city", hud: true, cam: (t, u) => { const y = rise(tau(t)); return { p: [14.2, y + 1.2, 7.5 - 0.6 * u], l: [14.2, y + 0.4, 1.0], fov: 42 }; }, focus: "loose",
    ov: () => O.label("LOOSE", O.W / 2, 300, 1, { col: "#ff4d4d" }) });
  add_(167.6, 170.6, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.dan.head); return { p: add(h, 0.05, -0.2, 0.9 - 0.15 * u), l: A(h), fov: 30 }; }, focus: "dan" });
  add_(170.6, 176.3, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.dan.head); return { p: add(h, 0.25, 0.15, 1.1), l: [7.6, lerp(ROOF + 2, ROOF + 6, easeIO(u)), -1.2], fov: 46 }; }, focus: [7.6, ROOF, -1, 14] });
  add_(176.3, 179.7, { set: "city", hud: true, cam: (t, u, W) => { const d = wp(W.dan.hips); return { p: [-1, ROOF + 1.6, -4.5], l: A(d), fov: 34 }; }, focus: [5, ROOF, -2, 14] });
  add_(179.7, 182.0, { set: "city", hud: true, cam: (t, u, W) => { const g = wp(W.grip); return { p: add(g, 3.6, -2.4 + 0.4 * u, 3.6), l: add(g, 0, -1.3, 0), fov: 36 }; }, focus: [7.6, ROOF + 6, 0, 10] });
  add_(182.0, 183.6, { set: "city", hud: true, cam: (t, u, W) => { const g = wp(W.grip); return { p: add(g, 1.1, -0.1, 1.4), l: add(g, 0, -0.3, 0), fov: 30 }; }, focus: [7.6, ROOF + 6, 0, 10] });
  add_(183.6, 188.1, { set: "city", hud: true, shake: (t) => (t > tg ? 0.12 * Math.exp(-(t - tg) * 4) : 0), cam: (t, u, W) => { const g = wp(W.grip); return { p: add(g, 5.8, 0.4, 4.6), l: add(g, 0, 0.2, 0), fov: 40 }; }, focus: [7.6, ROOF + 6, 0, 10] });

  // ---------------------------------------------------------------- FIFTY SECONDS
  add_(188.1, 194.4, { set: "city", hud: true, cam: (t, u, W) => { const g = wp(W.grip); const e = easeIO(u); return { p: L3(add(g, 4, 2, 6), [60, 78, 105], e), l: L3(add(g, 0, 1, 0), [10, 30, 0], e), fov: 40 }; }, focus: [10, 30, 0, 40] });
  add_(194.4, 195.8, { set: "city", hud: true, cam: (t, u, W) => { const c = wp(looseObj(W, "car", -16)); return { p: add(c, 6 - u, 2, 9), l: add(c, 0, 0.8, 0), fov: 38 }; }, focus: "redcar" });
  add_(195.8, 196.8, { set: "city", hud: true, cam: (t, u, W) => { const c = wp(W.coffee); return { p: add(c, 0.5, 0.1, 0.8), l: A(c), fov: 32 }; }, focus: "dan" });
  add_(196.8, 199.8, { set: "city", hud: true, cam: (t, u, W) => { return { p: [LAMP.x + 3.2 - 0.4 * u, 2.4, LAMP.z + 4.6], l: [LAMP.x + 0.6, 4.2 + 2 * u, LAMP.z], fov: 56 }; }, focus: "courier" });
  add_(199.8, 203.0, { set: "city", hud: true, cam: (t, u, W) => { const c = wp(W.cat.root); return { p: add(c, -1.3 + 0.2 * u, 0.6, 2.0), l: add(c, 0, 0.3, 0), fov: 34 }; }, focus: "cat" });
  add_(203.0, 207.3, { set: "city", hud: true, cam: (t, u) => ({ p: [22 - 4 * u, 100, 42], l: [10, 42 + 5 * u, 0], fov: 50 }), focus: [10, 45, 0, 40],
    ov: (t) => O.label("+2 m every second", O.W / 2, 860, fadeIn(t, Wd("vo5", 6, "two") - 0.1), { size: 36 }) });
  add_(207.3, 213.0, { set: "space", hud: true, space: (t, u) => ({ spin: sp0 + 10, tilt: 10, leak: easeIO(u * 1.4), atmK: 1 + 0.3 * u }),
    cam: (t, u) => ({ p: [1.5 + u, ER * 0.45, ER * 2.3], l: [0, ER * 0.75, 0], fov: 40 }) });
  add_(213.0, 215.4, { set: "city", hud: true, cam: (t, u) => ({ p: [8.6, 19.75, -4.4], l: [7.0, 19.25, -1.6], fov: 42 }), focus: [7.5, 19, -2, 8] });
  add_(215.4, 217.4, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.dan.head); return { p: add(h, 0.3, 0.05, 1.2 - 0.2 * u), l: A(h), fov: 32 }; }, focus: [7.6, ROOF + 7, 0, 10] });

  // ---------------------------------------------------------------- COUNTDOWN
  const cd = [[217.4, 218.8, "57", "dog"], [218.8, 219.95, "58", "courier"], [219.95, 221.2, "59", "cat"], [221.2, 222.4, "60", "dan"]];
  for (const [a, b, n, who] of cd) {
    add_(a, b, { set: "city", hud: true, shake: n === "60" ? 0.05 : 0,
      cam: (t, u, W) => {
        let c;
        if (who === "dog") c = wp(W.dog.root); else if (who === "courier") c = wp(W.courier.head); else if (who === "cat") c = wp(W.cat.root); else c = wp(W.dan.head);
        const d = who === "dan" ? 1.2 : 2.0;
        return { p: add(c, 0.4 * d, 0.15, d * (1 - 0.15 * u)), l: add(c, 0.38 * d, who === "dog" || who === "cat" ? 0.3 : 0, 0), fov: 32 };
      }, focus: who,
      ov: (t, u) => O.bigNumber(n, fadeIn(t, a, 0.08) * fadeOut(t, b, 0.15), 1 + 0.08 * u, n === "60" ? "#ff4d4d" : "#ffffff") });
  }
  add_(222.4, 225.4, { set: "city", hud: true, cam: (t, u) => ({ p: [34 - 2 * u, 58, 52], l: [10, 44, 0], fov: 46 }), focus: [10, 45, 0, 40],
    shake: (t) => (t > F0 ? 0.08 * Math.exp(-(t - F0) * 2) : 0) });
  add_(225.4, 229.0, { set: "city", hud: true, cam: (t, u) => ({ p: [12, 3, 78 - 3 * u], l: [12, 30, 0], fov: 56 }), focus: [10, 30, 0, 45],
    ov: (t, u, W, cam) => { const a = proj(cam, V(-12, 0, 0)), b = proj(cam, V(-12, 61, 0)); O.ruler(a[0], b[1], a[1], 20, "#ffae34", fadeIn(t, 225.7), "60 m"); } });
  add_(229.0, CRASH, { set: "city", hud: true, shake: (t) => 0.02 + 0.06 * clamp((t - 231) / 2), cam: (t, u) => ({ p: [13, 0.5, 9], l: [10.5, 22 - 8 * u, 1], fov: 62 }), focus: [10, 10, 1, 30] });

  // ---------------------------------------------------------------- CRASH & AFTERMATH
  add_(CRASH, 236.4, { set: "city", hud: true, shake: (t) => 1.0 * Math.exp(-(t - CRASH) * 2.2),
    cam: (t, u) => ({ p: L3([17, 2.2, 13.5], [15.5, 2.8, 12.2], u), l: [10, 1.5, 1], fov: 46 }), focus: [10, 1, 1, 22],
    post: (t) => ({ flash: 0.95 * Math.exp(-(t - CRASH) * 4) }) });
  add_(236.4, 238.2, { set: "city", hud: true, cam: (t, u) => ({ p: [13.2 + 0.4 * u, 0.8, 5.0], l: [14.2, 0.4, 1.0], fov: 38 }), focus: [14, 0, 1, 8] });
  add_(238.2, 239.9, { set: "city", hud: true, cam: (t, u, W) => { const h = wp(W.car.drv.head); return { p: add(h, 2.0, 0.3, 1.0), l: A(h), fov: 30 }; }, focus: "car" });
  add_(239.9, 245.0, { set: "city", hud: true, cam: (t, u, W) => { const g = wp(W.grip); const e = easeIO((t - 241.6) / 3.2); return { p: L3(add(g, 2.4, -1.4, 4.4), add(g, 9, -9, 22), e), l: L3(add(g, 0, -1.1, 0), add(g, 0, -8, 0), e), fov: 36 }; }, focus: [7.6, ROOF + 5, 0, 12],
    ov: (t, u, W, cam) => { const g = wp(W.grip); const p = proj(cam, V(g.x, g.y - 2.4, g.z)); O.label("still 39 m up", p[0] + 260, p[1] + 40, fadeIn(t, 243.0) , { size: 30 }); } });
  add_(245.0, 248.9, { set: "city", cam: (t, u) => ({ p: [53.2 - 0.6 * u, 1.3, 5.2], l: [52, 0.1, 0.4], fov: 34 }), focus: [52, 0, 0, 8] });
  add_(248.9, 253.9, { set: "city", cam: (t, u, W) => { const b = wp(W.pbox); return { p: add(b, -1.0, 1.1, 1.5), l: add(b, 0, 0.45, 0), fov: 34 }; }, focus: "courier" });
  add_(253.9, 256.3, { set: "city", cam: (t, u) => ({ p: [24 - u, 6, 16], l: [10, 1, 0], fov: 44 }), focus: [12, 0, 1, 24], post: () => ({ sat: 0.7 }) });
  add_(256.3, 262.2, { set: "city", cam: (t, u) => ({ p: [80.5, 1.7, 15], l: [80.5, lerp(3, 46, easeIO(u)), -1], fov: 58 }), focus: [80, 20, 0, 40],
    ov: (t, u, W, cam) => {
      const a = proj(cam, V(72.5, 0, -1)), b = proj(cam, V(72.5, 60, -1));
      const k = clamp((t - 256.6) / 3.2);
      O.ruler(a[0] - 40, lerp(a[1], b[1], k), a[1], 20, "#ffae34", fadeIn(t, 256.5));
      O.label(Math.round(60 * k) + " m  =  " + Math.round(20 * k) + " floors", O.W / 2, 860, fadeIn(t, 256.6), { size: 38 });
    } });
  add_(262.2, 266.9, { set: "city", cam: (t, u) => ({ p: [10, 62 - 10 * easeIn(u), 7], l: [10, 0, 2], fov: 50, roll: 0.1 * u }), focus: [10, 0, 2, 25], post: () => ({ sat: 0.8 }) });

  // ---------------------------------------------------------------- THE TWIST
  add_(266.9, 277.4, { set: "space", space: (t, u) => ({ spin: sp0 + 20, tilt: 23.4, rings: { 0: fadeIn(t, 268.6), 30: fadeIn(t, 271.6), 60: fadeIn(t, 272.6) }, arrows: fadeIn(t, 272.0, 2.0), arrowLon: DAN_LL.lon + 15 }),
    cam: (t, u) => ({ p: orbit([0, 0, 0], 30, 10 + 4 * u, 0.3 - 0.15 * u), l: [0, 1.5, 0], fov: 40 }),
    post: (t) => ({ flash: clamp(1 - (t - 266.9) / 0.25) * 0.5 }),
    ov: (t, u, P, cam) => {
      const al = fadeIn(t, 273.0, 0.8);
      [[0, "1,670 km/h"], [30, "1,446 km/h"], [60, "835 km/h"]].forEach(([lat, s], i) => {
        const a = P.arrows[i]; const v = wp(a); const p = proj(cam, v);
        O.label(s, p[0] - 170, p[1], al * fadeIn(t, 273.0 + i * 0.5), { size: 28, align: "right" });
      });
    } });
  add_(277.4, 282.4, { set: "space", space: (t, u) => ({ spin: sp0 + 20 + 15 * u, tilt: 23.4 * (1 - easeIO(u)), rings: { 0: 1 - u, 30: 1 - u, 60: 1 - u }, marker: { lat: 90, lon: 0, alpha: fadeIn(t, 278.6), size: 1.2 } }),
    cam: (t, u) => { const e = easeIO(u * 1.15); return { p: L3(orbit([0, 0, 0], 30, 14, 0.15), [0.5, ER * 1.6, 1.5], e), l: L3([0, 1.5, 0], [0, ER, 0], e), fov: 40 }; },
    post: (t) => ({ flash: clamp((t - 281.6) / 0.8) }),
    ov: (t, u, P, cam) => { const p = proj(cam, V(0, ER * 1.01, 0)); O.label("0 km/h", p[0] + 140, p[1] - 60, fadeIn(t, 278.9) * fadeOut(t, 281.6), { size: 32 }); } });
  add_(282.4, 286.1, { set: "arctic", arctic: (t) => ({ spill: (t - 284.0) / 0.9 }), cam: (t, u) => ({ p: L3([2.6, 1.7, 6.4], [1.8, 1.6, 4.9], easeOut(u)), l: [0.5, 1.4, 1.5], fov: 34 }),
    post: (t) => ({ flash: clamp(1 - (t - 282.4) / 0.6) }),
    ov: (t) => O.title("North Pole", 300, 300, 56, fadeIn(t, 282.8) * fadeOut(t, 285.8), { italic: true, align: "left" }) });
  add_(286.1, 289.4, { set: "arctic", arctic: (t) => ({ sciPose: { ...C.POSES.hold, shR: [25 + 55 * ease((t - 286.4) / 0.8) * (1 - ease((t - 288.4) / 0.6)), 10], elR: 95 + 40 * ease((t - 286.4) / 0.8) * (1 - ease((t - 288.4) / 0.6)) } }),
    cam: (t, u, P) => { const h = wp(P.sci.head); return { p: add(h, 0.45, 0.0, 1.2), l: A(h), fov: 30 }; } });
  add_(289.4, 295.2, { set: "arctic", cam: (t, u) => ({ p: L3([9, 3, 18], [28, 12, 52], easeIO(u)), l: [-3, 2, -3], fov: 40 }),
    post: (t) => ({ fade: fadeOut(t, 295.2, 0.4) }) });

  // ---------------------------------------------------------------- TIPS
  add_(295.2, 298.8, { set: "city", st: () => 16,
    after: (W, t) => { const d = W.dan; const k = (t * 1.6) % 1; C.setPose(d, C.blendPose("stand", { ...C.POSES.stand, hipL: [60, 4], hipR: [60, 4], knL: 90, knR: 90, shL: [-40, 10], shR: [-40, 10], spine: 25 }, clamp((t - 295.6) / 0.6))); d.root.position.y = -0.25 * clamp((t - 295.6) / 0.6); C.setFace(d.face, "grin"); },
    cam: (t, u) => ({ p: [7.9, 1.1, 5.4], l: [7.6, 1.0, 1], fov: 34 }), post: (t) => ({ fade: fadeIn(t, 295.2, 0.3) }),
    ov: (t) => { const a = fadeIn(t, Wd("vo7", 0, "jump") - 0.15, 0.2); O.cross(1450, 480, 220 * a, "#ff4d4d", a); O.label("DON'T JUMP", 1450, 680, a, { col: "#ff4d4d", size: 40 }); } });
  add_(298.8, 300.95, { set: "city", st: () => 16,
    after: (W, t) => { const d = W.dan; C.setPose(d, "hug"); d.root.position.set(LAMP.x, 0.3, LAMP.z - 0.42); d.root.rotation.set(0, 0, 0); C.setFace(d.face, "determined"); W.mug.visible = false; W.courier.root.visible = false; W.pbox.visible = false; W.slices.forEach((s) => (s.visible = false)); },
    cam: (t, u) => ({ p: [11.4, 1.5, 6.4], l: [LAMP.x, 1.3, LAMP.z], fov: 34 }), focus: [10, 1, 2, 6],
    ov: (t) => { const a = fadeIn(t, 299.0, 0.2); O.check(1450, 470, 220 * a, "#7bd389", a); O.label("GRAB SOMETHING BOLTED DOWN", 1400, 680, a, { col: "#7bd389", size: 36 }); } });
  add_(300.95, 304.3, { set: "arctic", arctic: () => ({ dan: true, danPose: "wave" }), cam: (t, u) => ({ p: [1.4, 1.5, 6.6 - 0.4 * u], l: [1.3, 1.2, 1.5], fov: 34 }),
    ov: (t) => { const a = fadeIn(t, Wd("vo7", 3, "north") - 0.15, 0.2); O.label("...OR MOVE TO THE NORTH POLE", O.W / 2, 300, a, { col: "#8ecae6", size: 36 }); } });

  // ---------------------------------------------------------------- OUTRO
  add_(304.3, 311.8, { set: "space", space: (t, u) => ({ spin: sp0 - 10 + 10 * u, tilt: 23.4, marker: { ...DAN_LL, alpha: 1, size: 0.8 } }),
    cam: (t, u) => ({ p: [-4 + 3 * u, 3, 33], l: [0, 0, 0], fov: 40 }),
    post: (t) => ({ flash: clamp(1 - (t - 304.3) / 0.3) * 0.4 }),
    ov: (t) => {
      O.title("Where would YOU have been?", O.W / 2, 330, 84, fadeIn(t, 304.6) * fadeOut(t, 308.2, 0.3));
      O.subscribe(308.4, t, O.W / 2, 860);
    } });
  add_(311.8, TL.TOTAL + 1, { set: "space", space: (t, u) => ({ spin: sp0 + 0 + 5 * u, tilt: 23.4 }),
    cam: (t, u) => ({ p: [-1 + u, 3, 33 + 3 * u], l: [0, 0, 0], fov: 40 }),
    post: (t) => ({ fade: fadeOut(t, TL.TOTAL - 0.2, 1.4) }),
    ov: (t) => {
      const a = fadeIn(t, 312.0, 0.6);
      O.title("INFINITE WHATIF", O.W / 2, 470, 44, a, { font: "Inter", spacing: 16, color: "#ffae34" });
      O.title("See you in the next What If.", O.W / 2, 590, 76, fadeIn(t, 312.6, 0.6), { italic: true });
    } });
  return sh;
}

let _cam = null;
export function setProjCam(c) { _cam = c; }
const _v = new THREE.Vector3();
export function proj(cam, v) { _v.copy(v).project(cam); return [(_v.x + 1) / 2 * O.W, (1 - _v.y) / 2 * O.H, _v.z]; }
