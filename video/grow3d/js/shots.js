// Shot list for "What If You Kept Growing and Couldn't Stop?"
import * as THREE from "three";
import * as C from "./chars.js";
import * as O from "./overlay.js";
import { panel, txt, growthChart, voicePanel, seismo, radar, o2, commentBox, rrect } from "./ov2.js";
import { clamp, lerp, ease, easeIO, easeOut, easeIn, eob, noise, kf, TL, S, E, Wd } from "./lib.js";
import { storyMin, H, height, SC, hStr } from "./grow.js";
import { DOOR } from "./home.js";
import { TOWN, EVEREST } from "./high.js";
import { ER, llLocal } from "./sets.js";
import { KM, SPOT, spotWorld, spotNormal, spotNorth } from "./space2.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const A = (v) => [v.x, v.y, v.z];
const L3 = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
const orbit = (c, r, h, a) => [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)];
const fadeIn = (t, t0, d = 0.4) => clamp((t - t0) / d);
const fadeOut = (t, t1, d = 0.4) => clamp((t1 - t) / d);
const blinkAt = (t, k = 0) => ((t * 0.31 + k) % 1 < 0.035 ? 1 : 0);
export function proj(v, cam) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * O.W, (1 - p.y) / 2 * O.H, p.z < 1]; }
const wp = (o) => o.getWorldPosition(new THREE.Vector3());

// sun-facing spin for the space spot
const SUN = new THREE.Vector3(-0.75, 0.25, 0.6).normalize();
const spotSpin = (() => { const p = llLocal(SPOT.lat, SPOT.lon); return (Math.atan2(SUN.x, SUN.z) - Math.atan2(p.x, p.z)) * 180 / Math.PI + 25; })();

export function buildShots() {
  const sh = [];
  const add_ = (t0, t1, o) => sh.push({ t0, t1, ...o });
  const tBonk = Wd("vo1", 5, "bonk");
  const tLie0 = Wd("vo5", 12, "lie") - 0.2, tLie1 = E("vo5", 14) + 0.3;
  const hLie = H(storyMin(tLie1));
  const tStop = Wd("vo6", 13, "stops");

  // ---- giant in the high set
  const stand = (t, extra = {}) => ({ x: 0, y: 0, z: 0, h: height(t), pose: "stand", expr: "content", blink: blinkAt(t), ...extra });
  const lie = (t, extra = {}) => {
    const h = height(t), s = h / 1.95;
    const u = easeIO(clamp((t - tLie0) / (tLie1 - tLie0)));
    const zf = t > tLie1 ? h - hLie : 0;
    return { x: 0, y: 0.16 * s * u, z: zf, rx: -Math.PI / 2 * u, h, pose: C.blendPose("stand", { ...C.POSES.stand, shL: [10, 30], shR: [10, 30] }, u), expr: "content", blink: blinkAt(t), ...extra };
  };
  const headStand = (t) => { const h = height(t); return V(0, 1.77 * h / 1.95, 0); };
  const headLie = (t) => { const d = lie(t); const s = d.h / 1.95; return V(0, d.y + 0.02 * s, d.z - 1.77 * s); };

  // ================================================================ TEASER (8:30, 9.8 km)
  add_(0, S("vo1", 1), { set: "high", hudA: (t) => fadeIn(t, 0.6),
    state: (t, u) => { const h = height(t); const s = h / 1.95; return { dan: stand(t, { expr: "surprised", look: [0.6, 0] }), plane: { x: lerp(700, -900, u), y: 1.79 * s + 60, z: 0.165 * s + 1150, ry: Math.PI, trail: 700 }, fog: [30000, 400000], focus: [0, 1.7 * s, 0, 1.2 * s] }; },
    cam: (t, u) => { const s = height(t) / 1.95; return { p: [120 - 100 * u, 1.79 * s + 110, 0.165 * s + 1420], l: [-60, 1.79 * s + 10, 0.1 * s], fov: 40 }; },
    post: (t) => ({ fade: fadeIn(t, 0, 0.6) }) });
  add_(S("vo1", 1), 7.9, { set: "high",
    state: (t, u) => { const h = height(t); const s = h / 1.95; return { dan: stand(t, { expr: "surprised", look: [-0.6, 0], headRy: -0.3 }), plane: { x: -3600 - 600 * u, y: 1.79 * s + 40, z: 0.165 * s + 900, ry: Math.PI, trail: 2000 }, fog: [30000, 400000], focus: [0, 0.6 * s, 0, 1.4 * s] }; },
    cam: (t, u) => { const h = height(t); return { p: [lerp(9000, 13000, u), h * 0.62, lerp(15000, 22000, easeOut(u))], l: [0, h * 0.55, 0], fov: 40 }; },
    post: (t) => ({ fade: fadeOut(t, 7.9, 0.6) }) });
  // ================================================================ TITLE
  add_(7.9, S("vo1", 2) - 0.1, { set: "city", hud: false, state: () => ({ clockMin: 0, dan: null, focus: [8, 5, 0, 40] }),
    cam: (t, u) => ({ p: [lerp(-34, -30, u), lerp(7, 9, u), 9.5], l: [30, lerp(11, 13, u), 5], fov: 42 }),
    post: (t) => ({ fade: fadeIn(t, 7.9, 0.5) * fadeOut(t, S("vo1", 2) - 0.1, 0.3), tint: "rgba(10,12,30,0.35)" }),
    ov: (t) => {
      const a = fadeIn(t, 8.3, 0.5) * fadeOut(t, 12.0, 0.3);
      O.title("What if you kept growing", O.W / 2, 500, 96, a);
      O.title("…and couldn't stop?", O.W / 2, 620, 96, fadeIn(t, 9.0, 0.5) * fadeOut(t, 12.0, 0.3), { italic: true, color: "#ffae34" });
    } });

  // ================================================================ HOME
  const homeDan = (P, t) => {
    const h = height(t), s = h / 1.95, d = P.dan;
    d.root.scale.setScalar(s);
    let z = -2.8, pose = "hold", expr = "content", headRx = 0, ry = 0, look = [0, 0];
    const tw0 = S("vo1", 5) + 0.3, zStop = 2.9 - 0.16 * s;
    if (t < tw0) { pose = (t % 6) < 1.6 && t > 14 ? { ...C.POSES.hold, shR: [55, 10], elR: 135 } : "hold"; expr = t > S("vo1", 4) ? "happy" : "content"; }
    else if (t < tBonk) { const u = (t - tw0) / (tBonk - tw0); z = lerp(-2.8, zStop, u); pose = C.walkPose(u * 13); expr = "happy"; }
    else { const k = t - tBonk; z = zStop - 0.3 * easeOut(clamp(k / 0.35)); expr = k < 0.6 ? "shock" : "worried"; headRx = k < 0.25 ? -0.35 * Math.sin(k / 0.25 * Math.PI) : -0.25 * ease(clamp((k - 1) / 0.6));
      pose = k < 0.5 ? { ...C.POSES.hold, spine: -8 } : { ...C.POSES.hold, shL: [150, 25], elL: 115 }; look = k > 1 ? [0, 1] : [0, 0]; }
    d.root.position.set(0, 0, z); d.root.rotation.set(0, ry, 0);
    C.setPose(d, pose); C.setFace(d.face, expr, look, blinkAt(t)); d.head.rotation.set(headRx, 0, 0);
    d.root.updateMatrixWorld(true);
    const hd = C.handWorld(d, "R"); P.mug.position.set(hd.x, hd.y + 0.02 * s, hd.z + 0.05 * s); P.mug.scale.setScalar(s); P.mug.rotation.set(0, 0, 0);
    // stars
    const k = t - tBonk; const hw = wp(d.head);
    P.stars.forEach((st, i) => { st.visible = k > 0.05 && k < 2.6; const a = k * 3 + i * 1.256; st.position.set(hw.x + Math.cos(a) * 0.22, hw.y + 0.25 + 0.03 * Math.sin(a * 2), hw.z + Math.sin(a) * 0.22); st.material.opacity = clamp((2.6 - k) / 0.5); });
  };
  add_(S("vo1", 2) - 0.1, S("vo1", 5) + 0.3, { set: "home", home: homeDan,
    cam: (t, u) => ({ p: [lerp(0.9, 0.6, u), 1.55, lerp(-0.4, -0.9, u)], l: [-0.05, 1.3, -2.8], fov: 36 }),
    post: (t) => ({ fade: fadeIn(t, S("vo1", 2) - 0.1, 0.4) }),
    ov: (t, u, P, cam) => {
      const a = fadeIn(t, S("vo1", 3) + 0.1) * fadeOut(t, S("vo1", 5));
      const b = proj(V(-0.5, 0, -2.6), cam), tp = proj(V(-0.5, 1.8, -2.6), cam);
      O.ruler(b[0], tp[1], b[1], 18, "#ffae34", a, "1.80 m");
    } });
  add_(S("vo1", 5) + 0.3, tBonk - 0.6, { set: "home", home: homeDan,
    cam: (t, u) => ({ p: [lerp(-1.1, -0.9, u), 1.75, lerp(-3.85, -1.6, easeIO(u))], l: [0.1, 1.4, lerp(-0.6, 2.6, u)], fov: 48 }) });
  add_(tBonk - 0.6, E("vo1", 5) + 0.4, { set: "home", home: homeDan, shake: (t) => (t > tBonk ? 0.25 * Math.exp(-(t - tBonk) * 4) : 0),
    cam: (t, u) => ({ p: [1.35, 1.75, 2.35], l: [0, 1.95, 2.85], fov: 40 }) });
  add_(E("vo1", 5) + 0.4, E("vo1", 6) + 0.2, { set: "home", home: homeDan,
    cam: (t, u) => ({ p: [0.35, 1.95, lerp(4.6, 4.3, u)], l: [0, 1.95, 2.5], fov: 34 }) });

  // ================================================================ STREET + CHART
  const streetDan = (t, x = 3.2, z = 1.6, extra = {}) => ({ x, z, h: height(t), pose: "stand", expr: "worried", blink: blinkAt(t), ...extra });
  add_(E("vo1", 6) + 0.2, S("vo1", 11), { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 3.2, 1.6, { look: [-0.5, -0.4], headRx: 0.25, pose: { ...C.POSES.stand, shL: [35, 30], shR: [35, 30], elL: 40, elR: 40 } }), crowd: null }),
    cam: (t, u) => ({ p: [lerp(9.5, 8.8, u), 1.9, lerp(8.5, 7.6, u)], l: [lerp(1.0, 1.3, u), 1.7, 1.6], fov: 36 }),
    ov: (t, u) => growthChart(110, 190, 760, 590, fadeIn(t, S("vo1", 8) - 0.2), 0.08 + clamp((t - S("vo1", 8)) / 9) * 0.42, 0, 42, 0) });
  add_(S("vo1", 11), S("vo2", 0) - 0.3, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 3.2, 1.6, { expr: t > S("vo1", 13) ? "shock" : "worried", look: [0.2, 0.3] }) }),
    cam: (t, u) => ({ p: [lerp(6.5, 5.6, u), 0.5, lerp(7.0, 6.0, u)], l: [3.4, 2.4, 1.4], fov: 38 }),
    ov: (t, u) => { const pr = lerp(0.5, 1, easeIO(clamp((t - S("vo1", 11)) / 3))); growthChart(120, 200, 720, 560, 1, pr, clamp((t - S("vo1", 11) - 0.5) / 2.5), 42, easeIO(clamp((t - S("vo1", 12) - 0.5) / 3.5)) * 0.04); } });

  // ================================================================ 3.5 m
  add_(S("vo2", 0) - 0.3, S("vo2", 2), { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 6.0, 1.6, { expr: "surprised" }), crowd: "up", dog: { x: 6.3, z: 3.4, ry: Math.PI / 2, look: 0.5, bark: 0 } }),
    cam: (t, u) => ({ p: [lerp(2.5, 3.5, u), 2.2, 12.5], l: [6.5, 2.2, 2], fov: 36 }),
    post: (t) => ({ fade: fadeIn(t, S("vo2", 0) - 0.3, 0.4) }),
    ov: (t, u, W, cam) => { const b = proj(V(4.9, 0, 1.6), cam), tp = proj(V(4.9, height(t), 1.6), cam); O.ruler(b[0], tp[1], b[1], 35, "#ffae34", fadeIn(t, S("vo2", 1)), hStr(height(t))); } });
  add_(S("vo2", 2), S("vo2", 3) - 0.2, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 6.0, 1.6, { expr: "worried", look: [0, -1], headRx: 0.45 }), dog: { x: 6.3, z: 3.5, ry: Math.PI / 2, look: 0.55, bark: Math.max(0, Math.sin(t * 13)) }, focus: [6, 1, 2, 6] }),
    cam: (t, u) => ({ p: [6.75, 0.32, lerp(5.0, 4.8, u)], l: [6.0, 1.9, 1.6], fov: 52 }),
    ov: (t, u, W, cam) => { const p = proj(V(6.0, 3.0, 1.6), cam); O.label("BUILDING?", p[0] + 160, p[1] - 80, fadeIn(t, Wd("vo2", 2, "building") - 0.2, 0.3), { size: 32 }); } });
  add_(S("vo2", 3) - 0.2, S("vo2", 5) - 0.2, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 6.0, 1.6, { expr: t > S("vo2", 4) ? "blank" : "surprised", look: [0, -1], headRx: 0.45, pose: t > S("vo2", 4) ? { ...C.POSES.stand, shL: [30, 50], shR: [30, 50], elL: 90, elR: 90 } : { ...C.POSES.stand, shL: [60, 25], shR: [20, 15], elL: 50, elR: 20 } }) }),
    cam: (t, u) => { const h = height(t); return { p: [lerp(4.2, 4.5, u), h * 0.7, 7.2], l: [6.0, h * 0.62, 1.6], fov: 34 }; },
    ov: (t, u, W, cam) => { const h = height(t); const p = proj(V(6.6, h * 0.62, 1.8), cam); O.label("CLOTHES: GROWING TOO ✓", p[0] + 120, p[1] + 40, fadeIn(t, Wd("vo2", 3, "clothes"), 0.3), { size: 32, align: "left", line: [p[0], p[1]] }); } });
  add_(S("vo2", 5) - 0.2, S("vo2", 8) - 0.3, { set: "city", shake: (t) => { const k = (t - S("vo2", 5)) % 1.6; return k > 0 && k < 0.3 ? 0.08 : 0; },
    state: (t, u) => { const ph = (t - S("vo2", 5)) / 1.6 * Math.PI; return { clockMin: storyMin(t), dan: streetDan(t, lerp(5.5, 9.0, u), 1.6, { ry: Math.PI / 2, expr: "worried", pose: { ...C.walkPose(ph, false), spine: 18, knL: 25 + 10 * Math.max(0, Math.sin(ph)), knR: 25 + 10 * Math.max(0, -Math.sin(ph)), shL: [5, 15], shR: [5, 15] } }), crowd: "up" }; },
    cam: (t, u) => ({ p: [lerp(13.5, 14.5, u), 0.8, 6.5], l: [7, 2.0, 1.6], fov: 36 }) });

  // ================================================================ STUDIO: square-cube
  add_(S("vo2", 8) - 0.3, S("vo2", 11) - 0.2, { set: "studio", hud: false,
    state: (t, u) => ({ cubes: clamp((t - Wd("vo2", 8, "double") - 0.1) / 6.5), cubesX: 0 }),
    cam: (t, u) => ({ p: orbit([0.2, 1.0, 0], 7.6, 1.8, 0.5 - 0.3 * u), l: [0.3, 0.9, 0], fov: 38 }),
    post: (t) => ({ fade: fadeIn(t, S("vo2", 8) - 0.3, 0.3) }),
    ov: (t, u, P, cam) => {
      const p1 = proj(V(-2.2, 1.3, 0), cam); O.label("YOU", p1[0], p1[1], fadeIn(t, S("vo2", 8)), { size: 28 });
      const items = [["×2 HEIGHT", Wd("vo2", 8, "height")], ["×2 WIDTH", Wd("vo2", 8, "width")], ["×2 DEPTH", Wd("vo2", 8, "depth")]];
      items.forEach(([s, tt], i) => O.label(s, 1460, 300 + i * 90, fadeIn(t, tt - 0.1, 0.25), { size: 34, align: "left" }));
      const tb = Wd("vo2", 10, "eight"); const a = fadeIn(t, tb - 0.1, 0.3);
      if (a > 0) O.title("= 8× heavier", O.W / 2, 860, 90, a, { color: "#ffae34" });
    } });
  add_(S("vo2", 11) - 0.2, S("vo2", 14) - 0.2, { set: "studio", hud: false,
    state: (t, u) => ({ cols: clamp((t - Wd("vo2", 12, "two") + 0.2) / 2.2), colsX: 0, colH: 1 }),
    cam: (t, u) => ({ p: orbit([0, 1.0, 0], 6.4, 2.6, 0.35 + 0.2 * u), l: [0, 0.9, 0], fov: 38 }),
    ov: (t, u, P, cam) => {
      const p1 = proj(V(-1.6, 2.3, 0), cam); O.label("BONE", p1[0], p1[1], fadeIn(t, S("vo2", 11) + 0.3), { size: 28 });
      const a = fadeIn(t, Wd("vo2", 13, "four") - 0.1, 0.3); if (a > 0) O.title("= 4× stronger", O.W / 2, 860, 90, a, { color: "#7fe0c8" });
    } });
  add_(S("vo2", 14) - 0.2, S("vo2", 16) - 0.2, { set: "studio", hud: false,
    state: (t, u) => ({ bars: { w: clamp((t - S("vo2", 14)) / 1.2) * 8, s: clamp((t - S("vo2", 15)) / 0.8) * 4 }, barsX: 0 }),
    cam: (t, u) => ({ p: [lerp(0.6, 0.3, u), 2.0, 10.0], l: [0, 1.65, 0], fov: 36 }),
    ov: (t, u, P, cam) => {
      const a = proj(V(-1.2, 3.5, 0), cam), b = proj(V(1.2, 2.0, 0), cam);
      O.label("WEIGHT ×8", a[0], a[1], fadeIn(t, S("vo2", 14)), { size: 34, col: "#e63946" });
      O.label("STRENGTH ×4", b[0], b[1], fadeIn(t, S("vo2", 15)), { size: 34, col: "#2a9d8f" });
    } });
  add_(S("vo2", 16) - 0.2, S("vo2", 17), { set: "city", shake: (t) => { const k = (t - S("vo2", 16)) % 1.5; return k > 0.6 && k < 0.85 ? 0.1 : 0; },
    state: (t, u) => { const ph = (t - S("vo2", 16)) / 1.5 * Math.PI; return { clockMin: storyMin(t), dan: streetDan(t, lerp(9, 11.5, u), 1.6, { ry: Math.PI / 2, expr: "worried", pose: { ...C.walkPose(ph, false), spine: 15 } }), focus: [10, 1, 1.6, 6] }; },
    cam: (t, u) => ({ p: [lerp(5.5, 6.5, u), 1.3, 9.5], l: [lerp(10, 11.5, u), 2.2, 1.6], fov: 40 }),
    ov: (t, u, W, cam) => { const p = proj(wp(W.dan.legs.L.kn), cam); O.label("LOAD ×2", p[0] - 260, p[1] - 60, fadeIn(t, Wd("vo2", 16, "twice") - 0.2, 0.3), { size: 34, col: "#e63946", line: [p[0], p[1]] }); } });
  add_(S("vo2", 17), S("vo3", 0) - 0.3, { set: "studio", hud: false,
    state: (t, u) => ({ cubes: 1, cubesX: -1.6, cols: 1, colsX: 3.4, colH: 1, keyX: 0 }),
    cam: (t, u) => ({ p: [lerp(1.0, 0.8, u), lerp(2.6, 2.2, u), lerp(10.5, 7.5, easeIO(u))], l: [0.4, 1.0, 0], fov: 40 }),
    post: (t, u) => ({ vignette: 1 + u }),
    ov: (t, u) => {
      O.title("The Square–Cube Law", O.W / 2, 290, 84, fadeIn(t, Wd("vo2", 17, "square") - 0.2, 0.4));
      txt("WEIGHT  ∝  SIZE³", 560, 860, 40, "#ffae34", "center", 800, fadeIn(t, Wd("vo2", 17, "law"), 0.4));
      txt("STRENGTH  ∝  SIZE²", 1360, 860, 40, "#7fe0c8", "center", 800, fadeIn(t, Wd("vo2", 17, "law") + 0.3, 0.4));
    } });

  // ================================================================ 7.5 m giraffe + voice
  add_(S("vo3", 0) - 0.3, S("vo3", 3) - 0.2, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 2.5, 1.4, { expr: "worried", ry: 0.25 }), giraffe: { x: 9.2, z: 6.0, ry: Math.PI - 0.3 }, crowd: "up", focus: [6, 3, 4, 14] }),
    cam: (t, u) => ({ p: [lerp(2.5, 4.5, u), 3.8, 25], l: [5.8, 3.8, 3.5], fov: 38 }),
    post: (t) => ({ fade: fadeIn(t, S("vo3", 0) - 0.3, 0.4) }),
    ov: (t, u, W, cam) => {
      const g = proj(V(10.4, 6.0, 6.0), cam); O.label("GIRAFFE · 5.5 m", g[0] + 40, g[1] - 50, fadeIn(t, Wd("vo3", 2, "giraffe") - 0.2), { size: 30, line: [g[0], g[1]] });
      const y = proj(V(2.5, height(t) + 0.3, 1.4), cam); O.label("YOU · " + hStr(height(t)), y[0], y[1] - 40, fadeIn(t, S("vo3", 1)), { size: 30 });
      // heart
      const a = fadeIn(t, Wd("vo3", 2, "heart") - 0.2); if (a <= 0) return;
      const ch = proj(V(2.6, height(t) * 0.72, 2.0), cam); const beat = 1 + 0.25 * Math.max(0, Math.sin(t * 13)) ** 8;
      const c = O.ctx; c.save(); c.globalAlpha = a; c.translate(ch[0], ch[1]); c.scale(beat, beat); c.fillStyle = "#ff3b5c"; c.shadowColor = "#ff3b5c"; c.shadowBlur = 30;
      c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-60, -20, -30, -60, 0, -30); c.bezierCurveTo(30, -60, 60, -20, 0, 22); c.fill(); c.restore();
    } });
  const shout = { ...C.POSES.stand, shL: [95, 25], shR: [95, 25], elL: 135, elR: 135 };
  add_(S("vo3", 3) - 0.2, S("vo3", 5), { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 2.5, 1.4, { expr: t > S("vo3", 4) ? "worried" : "shock", pose: t < S("vo3", 4) ? shout : "stand", ry: 0.2 }), crowd: "confused" }),
    cam: (t, u) => { const h = height(t); return { p: [lerp(5.0, 4.6, u), h * 0.55, 15], l: [2.6, h * 0.88, 1.4], fov: 30 }; } });
  add_(S("vo3", 5), S("vo3", 8) - 0.3, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 2.5, 1.4, { expr: "shock", pose: shout, ry: 0.2, talk: 0.5 + 0.5 * Math.sin(t * 9) }), crowd: "confused" }),
    cam: (t, u) => { const h = height(t); return { p: [-3.5, h * 0.75, 14], l: [2.4, h * 0.85, 1.4], fov: 32 }; },
    ov: (t) => { const hz = 110 * 1.8 / height(t); voicePanel(t, hz, fadeIn(t, S("vo3", 5)) * fadeOut(t, S("vo3", 8) - 0.3), 1); } });
  add_(S("vo3", 8) - 0.3, S("vo3", 11) - 0.3, { set: "city", shake: 0.06,
    state: (t, u) => ({ clockMin: storyMin(t), dan: streetDan(t, 2.5, 1.4, { expr: "shock", pose: shout, ry: 0.3, talk: 0.5 + 0.5 * Math.sin(t * 9) }), crowd: "confused", focus: [2, 5, 6, 18] }),
    cam: (t, u) => ({ p: [lerp(-14, -11, u), 1.3, 12.6], l: [3, lerp(7, 9, u), 2], fov: 54 }),
    ov: (t, u, W, cam) => { const p = proj(V(-6, 9, -1), cam); O.label("~ RATTLE ~", p[0], p[1], fadeIn(t, Wd("vo3", 10, "rattle") - 0.3) * (0.7 + 0.3 * Math.sin(t * 30)), { size: 30 }); } });
  // ================================================================ neighbor (20 m)
  const peek = (t) => ({ x: 7.5, z: 4.8, h: height(t), ry: Math.PI, pose: { ...C.POSES.stand, spine: 8, shL: [20, 15], shR: [20, 15] }, headRx: 0.1, expr: "surprised", look: [0, 0], blink: blinkAt(t, 0.4) });
  add_(S("vo3", 11) - 0.3, S("vo3", 14), { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: peek(t), focus: [7.5, 12, 3, 16] }),
    cam: (t, u) => { const e = easeIO(u); return { p: [lerp(16, 17, e), lerp(2, 21, e), lerp(16, 4.5, e)], l: [7.5, lerp(6, 19.4, e), lerp(2, 0.5, e)], fov: 42 }; },
    ov: (t, u, W, cam) => { const p = proj(V(9, 19.5, -1), cam); O.label("6TH FLOOR", p[0] + 140, p[1], fadeIn(t, Wd("vo3", 13, "sixth") - 0.2), { size: 28, line: [p[0], p[1]] }); } });
  add_(S("vo3", 14), S("vo3", 17) + 0.2, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: peek(t), neighbor: { expr: "blank", look: [0.9, 0.1] }, focus: [7.5, 19, -2, 5] }),
    cam: (t, u) => ({ p: [lerp(8.7, 8.6, u), 19.55, -4.6], l: [7.4, 19.3, -1.0], fov: 46 }) });
  add_(S("vo3", 17) + 0.2, S("vo3", 18) - 0.4, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: { ...peek(t), expr: t > Wd("vo3", 17, "curtains") + 0.6 ? "blank" : "surprised" }, curtains: easeIO(clamp((t - Wd("vo3", 17, "slowly")) / 2.4)), neighbor: { expr: "blank", look: [0.9, 0], pose: { ...C.POSES.sit, shR: [120, 30], elR: 30 } }, focus: [7.5, 19, 0, 8] }),
    cam: (t, u) => ({ p: [lerp(12.8, 12.4, u), 20.3, 3.0], l: [7.4, 19.4, -1.0], fov: 40 }) });

  // ================================================================ femur
  add_(S("vo3", 18) - 0.4, S("vo3", 21) - 0.3, { set: "studio", hud: false, shake: (t) => { const k = t - Wd("vo3", 20, "snap"); return k > 0 && k < 0.4 ? 0.3 : 0; },
    state: (t, u) => ({ femur: { x: 0, rot: t * 0.25, crack: clamp((t - Wd("vo3", 20, "snap")) / 0.25), tilt: 0.12 } }),
    cam: (t, u) => ({ p: [lerp(0.8, 0.4, u), 1.7, lerp(8.0, 6.8, u)], l: [0, 1.65, 0], fov: 36 }),
    post: (t) => { const k = t - Wd("vo3", 20, "snap"); return { fade: fadeIn(t, S("vo3", 18) - 0.4, 0.3), tint: k > 0 && k < 0.6 ? `rgba(255,30,30,${0.35 * (1 - k / 0.6)})` : null }; },
    ov: (t) => {
      O.label("×10 HEIGHT", 1500, 330, fadeIn(t, Wd("vo3", 20, "ten") - 0.1), { size: 34 });
      O.label("= ×1000 WEIGHT", 1500, 420, fadeIn(t, Wd("vo3", 20, "weight") - 0.1), { size: 34, col: "#e63946" });
      O.label("= ×100 STRENGTH", 1500, 510, fadeIn(t, Wd("vo3", 20, "weight") + 0.4), { size: 34, col: "#2a9d8f" });
      const k = t - Wd("vo3", 20, "snap"); if (k > 0) O.title("SNAP.", O.W / 2, 860, 110, clamp(k / 0.15) * fadeOut(t, S("vo3", 21) - 0.3), { color: "#ff5a5a" });
    } });
  add_(S("vo3", 21) - 0.3, S("vo4", 0) - 0.4, { set: "studio", hud: false,
    state: (t, u) => { const up = easeIO(clamp((t - S("vo3", 22)) / 1.6)); return { femur: { x: 0, rot: t * 0.6, crack: 1 - up, upgrade: up, tilt: 0.12 } }; },
    cam: (t, u) => ({ p: [0.3, 1.8, lerp(7.2, 6.4, u)], l: [0, 1.65, 0], fov: 36 }),
    post: (t) => ({ flash: Math.max(0, 0.6 - Math.abs(t - S("vo3", 22) - 0.8) * 2) * 0.6, fade: fadeOut(t, S("vo4", 0) - 0.4, 0.4) }),
    ov: (t) => { O.label("BONES: UPGRADED ✓", O.W / 2, 860, fadeIn(t, S("vo3", 22) + 1.4, 0.3), { size: 44, col: "#7fd3ff" }); O.title("(let's cheat)", O.W / 2 - 420, 330, 60, fadeIn(t, S("vo3", 21)) * fadeOut(t, S("vo3", 22) + 1), { italic: true }); } });

  // ================================================================ 60 m
  const walk60 = (t, x0, x1, t0, dur) => { const u = clamp((t - t0) / dur); const ph = u * dur / 2.6 * Math.PI; return { x: lerp(x0, x1, u), z: 8.0, h: height(t), ry: Math.PI / 2, pose: C.walkPose(ph, false), expr: "content", blink: blinkAt(t) }; };
  add_(S("vo4", 0) - 0.4, S("vo4", 3) - 0.3, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: { x: 60, z: 8, h: height(t), ry: 0.2, pose: "stand", expr: "surprised", look: [0.5, 0], headRy: 0.5, blink: blinkAt(t) }, crowd: "up", focus: [65, 30, 0, 60] }),
    cam: (t, u) => ({ p: [lerp(-75, -62, u), lerp(8, 12, u), 9.5], l: [62, 32, 5], fov: 40 }),
    post: (t) => ({ fade: fadeIn(t, S("vo4", 0) - 0.4, 0.4) }),
    ov: (t, u, W, cam) => {
      const tw = proj(V(80.5, 61, -7), cam); O.label("TALLEST BUILDING · 60 m", tw[0] + 30, tw[1] - 50, fadeIn(t, Wd("vo4", 2, "tallest") - 0.2), { size: 28, line: [tw[0], tw[1]] });
    } });
  add_(S("vo4", 3) - 0.3, S("vo4", 4) - 0.2, { set: "city",
    state: (t, u) => ({ clockMin: storyMin(t), dan: { x: 60, z: 8, h: height(t), ry: 0.2, pose: "stand", expr: "content", blink: blinkAt(t) }, focus: [60, 10, 8, 40] }),
    cam: (t, u) => ({ p: [lerp(80, 78, u), lerp(46, 42, u), 13], l: [58, 2, 8], fov: 50 }),
    ov: (t) => { const a = fadeIn(t, S("vo4", 3)); panel(1300, 200, 540, 220, a); txt("≈ 3,000 TONNES", 1570, 270, 50, "#ffae34", "center", 800, a); txt("= 2,000 CARS", 1570, 350, 50, "#fff", "center", 800, fadeIn(t, Wd("vo4", 3, "thousand"))); } });
  const stepT = (t0) => [0, 1, 2, 3, 4, 5].map((i) => t0 + 0.65 + i * 1.3);
  const dustOf = (x0, x1, t0, dur) => stepT(t0).map((ts, i) => { const sc = height(ts) / 1.95; return [ts, lerp(x0, x1, clamp((ts - t0) / dur)) + (i % 2 ? 0.12 : -0.12) * sc, 0.1, 8 + (i % 2 ? 0.1 : -0.1) * sc, sc]; });
  const s4 = S("vo4", 4) - 0.2, s5 = S("vo4", 5) - 0.2;
  add_(s4, s5, { set: "city", shake: (t) => { for (const h of stepT(s4)) { const k = t - h; if (k > 0 && k < 0.35) return 0.22 * (1 - k / 0.35); } return 0; },
    state: (t, u) => ({ clockMin: storyMin(t), dan: walk60(t, 30, 52, s4, s5 - s4), crowd: "up", alarm: true, focus: [45, 10, 8, 50], dust: dustOf(30, 52, s4, s5 - s4) }),
    cam: (t, u) => ({ p: [lerp(-8, -2, u), 3, 10.5], l: [lerp(36, 50, u), 30, 7], fov: 52 }),
    ov: (t) => seismo(t, 1180, 190, 680, 260, fadeIn(t, s4 + 0.2), stepT(s4)) });
  add_(s5, S("vo4", 6) - 0.4, { set: "city", shake: (t) => { for (const h of stepT(s5)) { const k = t - h; if (k > 0 && k < 0.3) return 0.15 * (1 - k / 0.3); } return 0; },
    state: (t, u) => ({ clockMin: storyMin(t), dan: walk60(t, 92, 106, s5, S("vo4", 6) - s5), alarm: true, flashScale: 1.6, focus: [55, 3, 8, 30], dust: dustOf(92, 106, s5, S("vo4", 6) - s5) }),
    cam: (t, u) => ({ p: [lerp(40, 44, u), 1.4, lerp(9.0, 8.6, u)], l: [98, 9, 6], fov: 44 }),
    post: (t) => ({ fade: fadeOut(t, S("vo4", 6) - 0.4, 0.4) }) });

  // ================================================================ 1 km (high set)
  add_(S("vo4", 6) - 0.4, S("vo4", 9) - 0.3, { set: "high",
    state: (t, u) => ({ dan: stand(t, { expr: "surprised", look: [0, -0.6], headRx: 0.25, pose: { ...C.POSES.stand, shL: [10, 35], shR: [10, 35] } }), fog: [6000, 90000], focus: [0, 500, 0, 900] }),
    cam: (t, u) => ({ p: orbit([0, 0, 0], 2700, 520 + 80 * u, 0.9 - 0.4 * u), l: [0, 560, 0], fov: 42 }),
    post: (t) => ({ fade: fadeIn(t, S("vo4", 6) - 0.4, 0.5) }) });
  add_(S("vo4", 9) - 0.3, S("vo5", 0) - 0.3, { set: "high",
    state: (t, u) => { const hd = headStand(t); return { dan: stand(t, { expr: "worried", pose: { ...C.POSES.stand, shL: [60, 40], shR: [60, 40], elL: 120, elR: 120 } }), snow: { x: hd.x, y: hd.y, z: hd.z + 60, r: 260, alpha: fadeIn(t, S("vo4", 9)) }, fog: [6000, 90000], focus: [0, 500, 0, 900] }; },
    cam: (t, u) => ({ p: [lerp(1500, 1300, u), lerp(620, 560, u), lerp(2400, 2200, u)], l: [0, 520, 0], fov: 44 }),
    post: (t) => ({ fade: fadeOut(t, S("vo5", 0) - 0.3, 0.4) }),
    ov: (t, u, P, cam) => {
      const hd = proj(headStand(t), cam), ft = proj(V(0, 0, 0), cam);
      const a1 = fadeIn(t, Wd("vo4", 11, "head") - 0.2), a2 = fadeIn(t, Wd("vo4", 11, "feet") - 0.2);
      const h = height(t), dT = 6.5 * h / 1000;
      O.label(`HEAD: ${(15 - dT).toFixed(0)}°C  ❄`, hd[0] + 190, hd[1], a1 || fadeIn(t, Wd("vo4", 10, "six")), { size: 32, align: "left", col: "#7fd3ff", line: [hd[0] + 40, hd[1]] });
      O.label("FEET: 15°C  ☀", ft[0] + 160, ft[1] - 60, a2 || fadeIn(t, Wd("vo4", 10, "kilometer")), { size: 32, align: "left", col: "#ffae34", line: [ft[0] + 30, ft[1] - 20] });
    } });

  // ================================================================ 9.5 km
  add_(S("vo5", 0) - 0.3, S("vo5", 3) - 0.2, { set: "high",
    state: (t, u) => ({ dan: stand(t, { ry: -0.5, expr: "surprised", look: [-0.7, -0.2], headRy: -0.4 }), fog: [40000, 400000], focus: [0, 5000, 0, 9000] }),
    cam: (t, u) => ({ p: [lerp(15000, 13000, u), 4500, lerp(27000, 24000, u)], l: [-9000, 5500, -4000], fov: 42 }),
    post: (t) => ({ fade: fadeIn(t, S("vo5", 0) - 0.3, 0.4) }),
    ov: (t, u, P, cam) => {
      const ev = proj(V(EVEREST.x, 8849, EVEREST.z), cam), hd = proj(V(0, height(t), 0), cam);
      const a = fadeIn(t, Wd("vo5", 2, "everest") - 0.4);
      const c = O.ctx; c.save(); c.globalAlpha = a; c.setLineDash([16, 12]); c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.moveTo(hd[0], hd[1]); c.lineTo(ev[0] - 200, hd[1]); c.stroke(); c.restore();
      O.label("EVEREST · 8,849 m", ev[0], ev[1] + 80, a, { size: 28, line: [ev[0], ev[1]] });
      O.label("YOUR HEAD · " + hStr(height(t)), hd[0] + 60, hd[1] - 60, fadeIn(t, S("vo5", 1)), { size: 28, align: "left" });
    } });
  add_(S("vo5", 3) - 0.2, S("vo5", 6) - 0.3, { set: "high",
    state: (t, u) => ({ dan: stand(t, { expr: t > S("vo5", 5) ? "shock" : "worried", look: [0.3, 0], blink: blinkAt(t), headRx: 0.05 * Math.sin(t * 2) }), snow: { ...headStand(t), z: 700, r: 1400, alpha: 0.6 }, fog: [40000, 400000], focus: [0, 8000, 0, 3000] }),
    cam: (t, u) => { const s = height(t) / 1.95; return { p: [lerp(0.55, 0.45, u) * s, 1.8 * s, lerp(1.6, 1.25, u) * s], l: [0, 1.74 * s, 0.1 * s], fov: 34 }; },
    post: (t) => ({ vignette: 1.3 + 0.5 * Math.sin(t * 2.5) * fadeIn(t, S("vo5", 4)), tint: `rgba(60,0,0,${0.12 * fadeIn(t, S("vo5", 4)) * (0.5 + 0.5 * Math.sin(t * 2.5))})` }),
    ov: (t) => o2(lerp(1.0, 0.3, easeIO(clamp((t - Wd("vo5", 3, "every")) / 3))), fadeIn(t, S("vo5", 3) + 0.4), t) });
  const planeX = (t) => lerp(900, -1100, clamp((t - S("vo5", 6) - 0.2) / 4.6));
  add_(S("vo5", 6) - 0.3, S("vo5", 8) - 0.1, { set: "high",
    state: (t, u) => { const s = height(t) / 1.95; return { dan: stand(t, { expr: "surprised", look: [0.8 * Math.sign(planeX(t)) * -1, 0] }), plane: { x: planeX(t), y: 1.79 * s + 50, z: 0.165 * s + 1100, ry: Math.PI, trail: 800 }, fog: [40000, 400000], focus: [0, 1.7 * s, 0, 1.2 * s] }; },
    cam: (t, u) => { const s = height(t) / 1.95; return { p: [lerp(-150, -250, u), 1.79 * s - 60, 0.165 * s + 1450], l: [lerp(150, -250, u), 1.79 * s + 60, 0.12 * s], fov: 42 }; } });
  add_(S("vo5", 8) - 0.1, S("vo5", 9) - 0.6, { set: "high",
    state: (t, u) => { const s = height(t) / 1.95; const x = lerp(-300, -700, u); const k = t - Wd("vo5", 8, "waves") + 0.2; return { dan: stand(t, { expr: "grin", look: [-0.6, 0] }), plane: { x, y: 1.79 * s + 30, z: 0.165 * s + 700, ry: Math.PI, roll: k > 0 ? 0.42 * Math.sin(k * 5.5) * Math.exp(-k * 0.4) : 0, trail: 600 }, fog: [40000, 400000], focus: [0, 1.7 * s, 0, 1.2 * s] }; },
    cam: (t, u) => { const s = height(t) / 1.95; const x = lerp(-300, -700, u); return { p: [x + 70, 1.79 * s + 45, 0.165 * s + 820], l: [x - 30, 1.79 * s + 10, 0.165 * s + 650], fov: 40 }; },
    ov: (t, u) => O.label("*waves*", O.W / 2 + 200, 360, fadeIn(t, Wd("vo5", 8, "waves") - 0.1, 0.2) * fadeOut(t, S("vo5", 9) - 0.6), { size: 50 }) });
  add_(S("vo5", 9) - 0.6, S("vo5", 10) - 0.3, { set: "high",
    state: (t, u) => { const hd = headStand(t); return { dan: stand(t, { expr: "blank", look: [0, 0] }), ring: { x: 0, y: hd.y, z: 0, r: 4200, alpha: fadeIn(t, S("vo5", 9)) * 0.9 }, fog: [40000, 400000], focus: [0, 5000, 0, 9000] }; },
    cam: (t, u) => ({ p: [lerp(-14000, -12000, u), 30000, lerp(9000, 8000, u)], l: [0, 6000, 0], fov: 44 }),
    ov: (t, u) => radar(t, fadeIn(t, S("vo5", 9) - 0.2), clamp((t - S("vo5", 9)) / 3)) });
  add_(S("vo5", 10) - 0.3, S("vo6", 0) - 0.6, { set: "high",
    state: (t, u) => ({ dan: t < tLie0 ? stand(t, { expr: "worried", headRx: 0.3, look: [0, -1] }) : lie(t, { expr: t < tLie1 ? "determined" : "relieved" }), fog: [40000, 400000], focus: [0, 3000, -5000, 9000] }),
    cam: (t, u) => ({ p: [lerp(34000, 30000, u), lerp(5200, 4200, u), lerp(9000, 4000, u)], l: [0, lerp(5000, 1500, easeIO(clamp((t - tLie0) / (tLie1 - tLie0)))), lerp(-1500, -6000, u)], fov: 42 }),
    post: (t) => ({ fade: fadeOut(t, S("vo6", 0) - 0.6, 0.5) }) });

  // ================================================================ lying
  add_(S("vo6", 0) - 0.6, S("vo6", 2) - 0.3, { set: "high",
    state: (t, u) => ({ dan: lie(t, { expr: "relieved", blink: t < S("vo6", 1) ? 1 : blinkAt(t) }), fog: [20000, 300000], focus: [0, 500, -9000, 4000] }),
    cam: (t, u) => { const hd = headLie(t), s = height(t) / 1.95; return { p: [hd.x + 0.7 * s, hd.y + 0.55 * s, hd.z + 0.7 * s], l: [hd.x, hd.y + 0.1 * s, hd.z], fov: 36 }; },
    post: (t) => ({ fade: fadeIn(t, S("vo6", 0) - 0.6, 0.5) }),
    ov: (t) => o2(lerp(0.3, 1, easeOut(clamp((t - S("vo6", 0) - 0.5) / 2.5))), fadeOut(t, S("vo6", 2) - 0.4), t) });
  add_(S("vo6", 2) - 0.3, S("vo6", 6) - 0.4, { set: "high",
    state: (t, u) => ({ dan: lie(t, { expr: "content" }), fog: [60000, 500000], focus: [0, 0, 0, 20000] }),
    cam: (t, u) => ({ p: [lerp(32000, 30000, u), lerp(26000, 30000, u), lerp(24000, 28000, u)], l: [0, 0, lerp(-1000, 2000, u)], fov: 42 }),
    ov: (t, u, P, cam) => { const f = proj(V(TOWN.x, 0, TOWN.z), cam); O.label("NEXT TOWN", f[0] + 60, f[1] + 60, fadeIn(t, Wd("vo6", 5, "town") - 0.3), { size: 30, line: [f[0], f[1]] }); } });

  // ================================================================ space
  add_(S("vo6", 6) - 0.4, S("vo6", 10) - 0.5, { set: "space",
    state: (t, u) => ({ spin: spotSpin, dan: { h: height(t) }, ghost: t > S("vo6", 9) ? { h: height(t), alpha: fadeIn(t, S("vo6", 9), 0.8) } : null, karman: fadeIn(t, Wd("vo6", 8, "edge") - 0.3), atmScale: 1.02 / 1.06, atmK: 1.4 }),
    cam: (t, u, P) => { const p = spotWorld(P), n = spotNormal(P), no = spotNorth(P); const e = new THREE.Vector3().crossVectors(no, n);
      const c = p.clone().addScaledVector(n, lerp(0.16, 0.12, u)).addScaledVector(e, lerp(-1.2, -1.0, u)).addScaledVector(no, -0.15);
      const l = p.clone().addScaledVector(n, 0.12); return { p: A(c), l: A(l), fov: 36 }; },
    post: (t) => ({ fade: fadeIn(t, S("vo6", 6) - 0.4, 0.5) }),
    ov: (t, u, P, cam) => { const k = proj(spotWorld(P, 100).addScaledVector(spotNorth(P), 0.0).add(new THREE.Vector3()), cam); O.label("EDGE OF SPACE · 100 km", k[0] + 260, k[1] - 120, fadeIn(t, Wd("vo6", 8, "edge") - 0.2), { size: 28, line: [k[0], k[1]] }); } });
  add_(S("vo6", 10) - 0.5, S("vo6", 13) - 0.4, { set: "space",
    state: (t, u) => ({ spin: spotSpin, dan: { h: height(t), expr: "content" } }),
    cam: (t, u, P) => { const p = spotWorld(P), n = spotNormal(P), no = spotNorth(P); const e = new THREE.Vector3().crossVectors(no, n);
      const c = p.clone().addScaledVector(n, lerp(0.16, 0.14, u)).addScaledVector(e, lerp(-0.12, -0.08, u)).addScaledVector(no, lerp(-0.62, -0.55, u));
      return { p: A(c), l: A(p.clone().addScaledVector(no, 0.25).addScaledVector(n, 0.02)), fov: 40, iss: [4.8, -3.4, -11], issRy: 0.9 + 0.1 * u }; },
    ov: (t, u, P, cam) => { const k = proj(spotWorld(P), cam); O.label("≈ A SMALL COUNTRY", k[0] - 300, k[1] - 200, fadeIn(t, Wd("vo6", 12, "size") - 0.2), { size: 30, line: [k[0], k[1]] }); } });
  // ================================================================ 9:00 stop
  add_(S("vo6", 13) - 0.4, S("vo6", 15) - 0.3, { set: "high", hudA: (t) => (t > tStop && t < tStop + 1.5 ? (Math.sin((t - tStop) * 12) > 0 ? 1 : 0.3) : 1),
    state: (t, u) => ({ dan: lie(t, { expr: t > tStop + 0.5 ? "surprised" : "worried", look: [0, 0] }), fog: [40000, 600000], focus: [0, 0, -hLie, 20000] }),
    cam: (t, u) => { const hd = headLie(t), s = height(t) / 1.95; return { p: [hd.x + 0.35 * s, hd.y + 1.3 * s, hd.z - 0.15 * s], l: [hd.x, hd.y, hd.z], fov: lerp(36, 30, u), roll: 0 }; } });
  add_(S("vo6", 15) - 0.3, S("vo7", 0) - 0.4, { set: "space", 
    state: (t, u) => ({ spin: spotSpin + 4 * u, dan: { h: height(t) } }),
    cam: (t, u, P) => { const p = spotWorld(P), n = spotNormal(P), no = spotNorth(P); const e = new THREE.Vector3().crossVectors(no, n);
      return { p: A(p.clone().addScaledVector(n, lerp(2.2, 2.6, u)).addScaledVector(no, -2.2).addScaledVector(e, 0.6)), l: A(p.clone().addScaledVector(n, 0.3)), fov: 40 }; },
    post: (t) => ({ fade: fadeOut(t, S("vo7", 0) - 0.4, 0.6) }) });
  // ================================================================ shrinking
  add_(S("vo7", 0) - 0.4, S("vo7", 2) - 0.2, { set: "high", clock: (t) => storyMin(t),
    state: (t, u) => ({ dan: lie(t, { expr: t > S("vo7", 1) ? "shock" : "surprised", look: [0.6, 0], pose: { ...C.POSES.stand, shL: [10, 30], shR: [40, 50], elR: 60 } }), fog: [40000, 600000], focus: [0, 0, -hLie, 20000] }),
    cam: (t, u, P) => { P.dan.root.updateMatrixWorld(true); const hw = wp(P.dan.arms.R.el), s = height(t) / 1.95; return { p: [hw.x - 0.5 * s, hw.y + 0.55 * s, hw.z + 0.2 * s], l: A(hw), fov: 38 }; },
    post: (t) => ({ fade: fadeIn(t, S("vo7", 0) - 0.4, 0.5) }) });
  add_(S("vo7", 2) - 0.2, TL.TOTAL + 1, { set: "high",
    state: (t, u) => ({ dan: lie(t, { expr: t > S("vo7", 3) ? "grin" : "surprised", look: [0, 0], blink: blinkAt(t) }), fog: [40000, 600000], focus: [0, 0, -hLie, 20000] }),
    cam: (t, u) => { const hd = headLie(t), s = height(t) / 1.95; return { p: [hd.x + 0.1 * s, hd.y + lerp(1.1, 1.8, u) * s, hd.z + 0.05 * s], l: [hd.x, hd.y, hd.z], fov: 32 }; },
    post: (t) => ({ fade: fadeOut(t, TL.TOTAL, 1.2) }),
    ov: (t) => {
      commentBox(Wd("vo7", 4, "comment") - 0.2, t, 120, 200);
      O.subscribe(Wd("vo7", 5, "subscribe"), t, 1500, 820);
      const a = fadeIn(t, E("vo7", 5) + 0.3, 0.6);
      if (a > 0) { O.ctx.save(); O.ctx.globalAlpha = a * 0.75; O.ctx.fillStyle = "#000"; O.ctx.fillRect(0, 0, O.W, O.H); O.ctx.restore(); O.title("Part 2: Shrinking?", O.W / 2, 520, 110, a); O.title("comment “shrink”", O.W / 2, 640, 60, a, { italic: true, color: "#ffae34" }); }
    } });
  sh.sort((a, b) => a.t0 - b.t0);
  return sh;
}
