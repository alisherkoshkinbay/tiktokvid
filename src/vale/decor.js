// THE VALE — animated props and atmosphere: lamp posts (pooled point lights), glowing windows, windmill,
// the old bronze bell, fences, market awnings, bunting, chimney smoke, bog mist, butterflies and sun motes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hr } from '../particles.js';
import { G, HOUSES, STALLS, PEN, BOG, riverX, MILL, CRYPT, TRAIL, STONES, CAVE } from './world.js';
import { lerp, clamp01, seg, ease, V, n1, pulse } from '../engine/util.js';

export const LAMPS = [
  [6.8, -5.6], [-3.9, -6.3], [7.6, 2.7], [-6.9, 6.1], [2.4, 7.7], [14, 2.9], [20.5, -0.7], [25.2, -1.7], [37.6, 3.9],
  [2.2, 16.5], [-1.9, 20.2], [-8.6, -12.6], [-16.2, -22.6],
];
const BUNTING = [
  [[-10.2, G + 5.6, -11.6], [8.0, G + 5.6, -11.6], 1.1],
  [[-4.2, G + 5.4, 10.8], [10.8, G + 4.8, 8.6], 0.9],
  [[-10.8, G + 5.8, 6.8], [-12.8, G + 4.9, -0.8], 0.6],
  [[12.8, G + 4.6, -6.2], [7.8, G + 5.6, -11.8], 0.6],
];
const kf = (keys, t, def) => { if (!keys || !keys.length) return def; if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (t <= b[0]) return lerp(a[1], b[1], ease((t - a[0]) / (b[0] - a[0]))); } return keys[keys.length - 1][1]; };

function canvasTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  fn(x, w, h); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

export function valeDecor(ctx) {
  const { scene, mats, groundY, CH, base } = ctx;
  const S = { lights: [] };
  const wood = new THREE.MeshLambertMaterial({ color: 0x5a3d22 });
  const woodL = new THREE.MeshLambertMaterial({ color: 0x8a6238 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2a2a2e });
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };

  // ---------- glowing windows: panes go dark glass by day, warm light at night ----------
  const glowU = { uLit: { value: 0 } };
  mats.glow.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = glowU.uLit;
    sh.fragmentShader = 'uniform float uLit;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float pane = smoothstep(0.25, 0.45, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)));
        vec3 paneCol = diffuseColor.rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.13, 0.18) + paneCol * 0.12, pane * (1.0 - uLit));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = paneCol * vec3(1.0, 0.82, 0.55) * pane * uLit * emissive;');
  };

  // ---------- lamp posts ----------
  const lamps = LAMPS.map(([x, z], i) => {
    const y = groundY(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const glass = new THREE.MeshLambertMaterial({ color: 0x3a2a10, emissive: 0xffb35a, emissiveIntensity: 0 });
    const post = mergeGeometries([box(0.22, 2.7, 0.22, 0, 1.35, 0), box(0.4, 0.25, 0.4, 0, 0.12, 0), box(0.62, 0.12, 0.12, 0.2, 2.62, 0)]);
    const pm = new THREE.Mesh(post, wood); pm.castShadow = true; g.add(pm);
    const cage = new THREE.Mesh(mergeGeometries([box(0.34, 0.06, 0.34, 0, 0.2, 0), box(0.34, 0.06, 0.34, 0, -0.2, 0), box(0.24, 0.1, 0.24, 0, 0.27, 0),
      box(0.05, 0.4, 0.05, 0.15, 0, 0.15), box(0.05, 0.4, 0.05, -0.15, 0, 0.15), box(0.05, 0.4, 0.05, 0.15, 0, -0.15), box(0.05, 0.4, 0.05, -0.15, 0, -0.15)]), iron);
    const lg = new THREE.Group(); lg.position.set(0.45, 2.3, 0); g.add(lg); lg.add(cage);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), glass); lg.add(core);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), iron); hook.position.y = 0.38; lg.add(hook);
    return { p: V(x + 0.45, y + 2.3, z), glass, lg, i, on: 0 };
  });
  const pool = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffa850, 0, 18, 1.6); scene.add(l); return l; });

  // ---------- windmill blades ----------
  const meta = base.meta || {};
  const hubP = meta.millHub ? V(...meta.millHub) : V(MILL[0] + 1.5, G + 14, MILL[1] + 4.1);
  const mill = new THREE.Group(); mill.position.copy(hubP); mill.rotation.y = Math.PI / 2; scene.add(mill);
  const sailTex = canvasTex(16, 64, (x, w, h) => { x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h); x.fillStyle = '#cbbd9c'; for (let i = 0; i < h; i += 3) x.fillRect(0, i, w, 1); x.fillStyle = '#6a4a2a'; for (let i = 0; i < h; i += 8) x.fillRect(0, i, w, 1); x.fillRect(0, 0, 1, h); x.fillRect(w - 1, 0, 1, h); });
  const sailMat = new THREE.MeshLambertMaterial({ map: sailTex, side: THREE.DoubleSide });
  const hub = new THREE.Group(); mill.add(hub);
  { const hc = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.6), wood); hc.castShadow = true; hub.add(hc); }
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2; hub.add(arm);
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 7.2, 0.2), wood); spar.position.y = 3.6; spar.castShadow = true; arm.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.3, 5.6, 0.05), sailMat); sail.position.set(0.78, 4.3, 0.05); sail.castShadow = true; arm.add(sail);
    for (let j = 0; j < 6; j++) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.08), woodL); r.position.set(0.72, 1.8 + j * 1.05, 0.1); arm.add(r); }
  }

  // ---------- the old bell ----------
  const bronze = new THREE.MeshPhongMaterial({ color: 0xa8742c, specular: 0x8a6a40, shininess: 55, emissive: 0xff9a30, emissiveIntensity: 0 });
  const bellPivot = new THREE.Group(); bellPivot.position.set(0.5, G + 6, -7.5); scene.add(bellPivot);
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.32), wood); yoke.position.y = -0.15; yoke.castShadow = true; bellPivot.add(yoke);
  const bellG = []; const prof = [[0.36, 0.14], [0.5, 0.16], [0.58, 0.16], [0.64, 0.16], [0.72, 0.14], [0.86, 0.12], [0.98, 0.1]];
  let yy = -0.3; for (const [w, h] of prof) { bellG.push(box(w, h, w, 0, yy - h / 2, 0)); yy -= h; }
  bellG.push(box(0.12, 0.12, 0.6, 0, -0.42, 0));
  const bell = new THREE.Mesh(mergeGeometries(bellG), bronze); bell.castShadow = true; bell.receiveShadow = true; bellPivot.add(bell);
  const clapPivot = new THREE.Group(); clapPivot.position.y = -0.4; bellPivot.add(clapPivot);
  const clap = new THREE.Mesh(mergeGeometries([box(0.06, 0.6, 0.06, 0, -0.3, 0), box(0.18, 0.18, 0.18, 0, -0.62, 0)]), iron); clapPivot.add(clap);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.06), new THREE.MeshLambertMaterial({ color: 0xb89a6a })); rope.castShadow = true; scene.add(rope);
  const ropeBot0 = V(1.3, G + 1.55, -6.55);

  // ---------- fences (sheep pen) ----------
  {
    const gs = []; const { x0, z0, x1, z1 } = PEN; const P = [];
    const sideLine = (ax, az, bx, bz, gapA, gapB) => { const L = Math.hypot(bx - ax, bz - az); const n = Math.ceil(L / 1.5); for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(ax, bx, u), z = lerp(az, bz, u); P.push([x, z]); } for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; const ux = (u0 + u1) / 2; if (gapA !== undefined && ux > gapA && ux < gapB) continue; const xa = lerp(ax, bx, u0), za = lerp(az, bz, u0), xb = lerp(ax, bx, u1), zb = lerp(az, bz, u1); const cx = (xa + xb) / 2, cz = (za + zb) / 2; const L2 = Math.hypot(xb - xa, zb - za); const ang = Math.atan2(zb - za, xb - xa); for (const hy of [0.45, 0.85]) { const g = new THREE.BoxGeometry(L2, 0.1, 0.08); g.rotateY(-ang); g.translate(cx, groundY(cx, cz) + hy, cz); gs.push(g); } } };
    sideLine(x0, z0, x1, z0); sideLine(x1, z0, x1, z1); sideLine(x1, z1, x0, z1); sideLine(x0, z1, x0, z0, 0.55, 0.85);
    for (const [x, z] of P) { gs.push(box(0.16, 1.05, 0.16, x, groundY(x, z) + 0.5, z)); }
    add(new THREE.Mesh(mergeGeometries(gs), woodL));
  }

  // ---------- market awnings + goods ----------
  const cloth = [canvasTex(16, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = (i >> 1) % 2 ? '#e8e0c8' : '#b8332a'; x.fillRect(i, 0, 1, 16); } }),
    canvasTex(16, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = (i >> 1) % 2 ? '#e8e0c8' : '#2f5a9a'; x.fillRect(i, 0, 1, 16); } })];
  const awnings = [];
  STALLS.forEach((s, k) => {
    const cx = Math.floor(s.x) + 0.5, cz = Math.floor(s.z) + 0.5; const y = G + 1;
    for (const [dx, dz] of [[-1.6, -0.75], [1.6, -0.75], [-1.6, 0.75], [1.6, 0.75]]) add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.45 + (dz < 0 ? 0.35 : 0), 0.12), wood)).position.set(cx + dx, y + (2.45 + (dz < 0 ? 0.35 : 0)) / 2, cz + dz);
    const aw = add(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.06, 1.9), new THREE.MeshLambertMaterial({ map: cloth[s.col % 2] })));
    aw.position.set(cx, y + 2.62, cz); aw.rotation.x = 0.18; awnings.push(aw);
    const goods = [[0xc83a2a, 0.22], [0xe0b040, 0.24], [0x6aa040, 0.2], [0xd87a2a, 0.3], [0x8a5a2a, 0.26], [0xc8c060, 0.2]];
    goods.forEach(([c, sz], i) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), new THREE.MeshLambertMaterial({ color: c }))); m.position.set(cx - 1.2 + i * 0.48, y + 1 + sz / 2, cz + (hr(i + k * 9, 3) - 0.5) * 0.4); m.rotation.y = hr(i, k) * 2; });
  });

  // ---------- bunting ----------
  const flagCols = [0xc8382a, 0xe8b830, 0x2f62b0, 0x4a9a3a, 0xf0ece0].map((c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  const ropeMat = new THREE.MeshLambertMaterial({ color: 0x6a5a40 });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.38, 0], 3)); tri.computeVertexNormals();
  const flags = [];
  for (const [a, b, sag] of BUNTING) {
    const A = V(...a), Bp = V(...b); const L = A.distanceTo(Bp); const n = Math.floor(L / 0.5);
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; const p = A.clone().lerp(Bp, u); p.y -= sag * 4 * u * (1 - u); pts.push(p); }
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1), ropeMat); m.position.copy(pts[i]).lerp(pts[i + 1], 0.5); m.scale.z = pts[i].distanceTo(pts[i + 1]); m.lookAt(pts[i + 1]); scene.add(m); }
    for (let i = 1; i < n; i++) { const u = i / n; const p = A.clone().lerp(Bp, u); p.y -= sag * 4 * u * (1 - u); const m = new THREE.Mesh(tri, flagCols[(i + flags.length) % flagCols.length]); m.position.copy(p); m.rotation.y = Math.atan2(-(Bp.z - A.z), Bp.x - A.x); m.castShadow = true; scene.add(m); flags.push({ m, ph: hr(i, flags.length) * 6 }); }
  }

  const chims = HOUSES.filter((h) => h.chimTop).map((h) => V(...h.chimTop));

  // ---------- the Howling Stones: a ring of standing stones with carved runes that kindle one by one ----------
  const RUNES = [
    ['..#..', '.###.', '#.#.#', '..#..', '..#..', '.#.#.'], ['#...#', '.#.#.', '..#..', '.#.#.', '#...#', '..#..'],
    ['.###.', '#...#', '..#..', '..#..', '#...#', '.###.'], ['#.#.#', '#.#.#', '.###.', '..#..', '.#.#.', '#...#'],
    ['..#..', '.#.#.', '#...#', '.#.#.', '..#..', '..#..'], ['##.##', '..#..', '.###.', '..#..', '##.##', '.....'],
  ];
  const stoneTex = (k, glyph) => {
    const W = 16, H = 40; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const e = document.createElement('canvas'); e.width = W; e.height = H; const ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, W, H);
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const r = hr(xx + yy * 31, k * 7 + 1); const band = Math.floor((yy + (xx >> 2)) / 6) % 2;
      let col = band ? [118, 116, 112] : [104, 102, 100]; let f = 0.86 + r * 0.22;
      if ((xx * 5 + yy * 3 + k) % 29 === 0) f *= 0.7;
      const moss = (yy > H - 9 - hr(xx, k) * 6) || (yy < 4 + hr(xx, k + 3) * 3 && hr(xx + yy, k + 9) < 0.55);
      if (moss && hr(xx * 3 + yy, k + 5) < 0.75) col = [70, 104, 50];
      if (hr(xx * 7 + yy * 13, k + 2) < 0.03) col = [168, 172, 120];
      x.fillStyle = `rgb(${col.map((v) => Math.round(v * f)).join(',')})`; x.fillRect(xx, yy, 1, 1);
    }
    if (glyph) { const g = RUNES[glyph % RUNES.length]; for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 5; gx++) if (g[gy][gx] === '#') { const px = 3 + gx * 2, py = 9 + gy * 3; x.fillStyle = '#3a3230'; x.fillRect(px, py, 2, 2); ex.fillStyle = '#ffae4a'; ex.fillRect(px, py, 2, 2); } }
    const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
    return { map: mk(c), em: mk(e) };
  };
  const stones = [];
  { const [sx, sz] = STONES.c; const n = 10;
    for (let k = 0; k < n; k++) {
      const a = Math.PI / 2 + Math.PI / 10 + (k / n) * Math.PI * 2; const x = sx + Math.cos(a) * STONES.r, z = sz + Math.sin(a) * STONES.r; // gaps due south (the trail) and north (the cave)
      const h = 2.4 + hr(k, 41) * 1.4 - (k === 4 ? 1.1 : 0), w = 0.85 + hr(k, 42) * 0.35, d = 0.55 + hr(k, 43) * 0.2;
      const T = stoneTex(k, k + 1); const plain = new THREE.MeshLambertMaterial({ map: T.map });
      const rune = new THREE.MeshLambertMaterial({ map: T.map, emissiveMap: T.em, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [plain, plain, plain, plain, rune, plain]);
      const y = groundY(x, z) - 0.3; m.position.set(x, y + h / 2, z); m.rotation.y = Math.atan2(sx - x, sz - z); m.rotation.z = (hr(k, 44) - 0.5) * 0.12; m.rotation.x = (hr(k, 45) - 0.5) * 0.1;
      m.castShadow = true; m.receiveShadow = true; scene.add(m);
      stones.push({ m, rune, a, k, p: V(x, y + h * 0.55, z).add(V(sx - x, 0, sz - z).normalize().multiplyScalar(d * 0.55)) });
    }
    // the altar: a low flat stone in the middle
    const T = stoneTex(20, 3); const alt = new THREE.MeshLambertMaterial({ map: T.map, emissiveMap: T.em, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0 });
    const am = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 1.2), alt); am.position.set(sx, groundY(sx, sz) + 0.3, sz); am.rotation.y = 0.2; am.castShadow = true; am.receiveShadow = true; scene.add(am);
    stones.altar = { m: am, mat: alt };
  }
  const runeLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff9a48, 0, 14, 1.7); scene.add(l); return l; });

  // ---------- ember footprints left by the Lantern Man (CH.prints = [[t0, t1]], positions along the trail) ----------
  const prints = [];
  { let acc = 0, side = 1; for (let i = 1; i < TRAIL.length; i++) { const [ax, az] = TRAIL[i - 1], [bx, bz] = TRAIL[i]; const L = Math.hypot(bx - ax, bz - az); const dx = (bx - ax) / L, dz = (bz - az) / L;
    for (let u = acc; u < L; u += 0.78) { const x = ax + dx * u - dz * 0.16 * side, z = az + dz * u + dx * 0.16 * side; prints.push([x, z, Math.atan2(dx, dz), side]); side = -side; } acc = (acc + L) % 0.78; } }

  // ---------- per frame ----------
  S.update = (t, X, e) => {
    const { tg, night, camPos } = e;
    // windows: lit from CH.windows (time) ramp, scaled by darkness
    const winOn = CH.windows !== undefined ? seg(t, CH.windows, CH.windows + 2) : 0;
    glowU.uLit.value = winOn * (0.35 + 0.65 * night);
    mats.glow.emissiveIntensity = 2.4;
    // lamps: CH.lamps = start time; they light one after another (staggered), flicker slightly
    const l0 = CH.lamps ?? 1e9, stag = CH.lampStagger ?? 0.35;
    const order = lamps.map((l) => l).sort((a, b) => a.p.distanceTo(V(0, G, 0)) - b.p.distanceTo(V(0, G, 0)));
    order.forEach((l, k) => { const on = seg(t, l0 + k * stag, l0 + k * stag + 0.25); l.on = on; const fl = 1 + 0.08 * n1(tg * 7, l.i) + 0.04 * n1(tg * 19, l.i + 3); l.glass.emissiveIntensity = on * 2.6 * fl; l.lg.rotation.z = Math.sin(tg * 0.9 + l.i) * 0.03; l.fl = fl; });
    const lit = lamps.filter((l) => l.on > 0).sort((a, b) => a.p.distanceTo(camPos) - b.p.distanceTo(camPos));
    pool.forEach((pl, i) => { const l = lit[i]; if (!l) { pl.intensity = 0; return; } pl.position.copy(l.p).add(V(0, -0.05, 0)); pl.intensity = l.on * 9 * l.fl * (0.4 + 0.6 * night); });
    // windmill
    let ang = 0; const sp = CH.millSpeed ?? 0.42; ang = tg * sp; for (const [a, b, m] of CH.millBoost || []) ang += Math.max(0, Math.min(t, b) - a) * m;
    hub.rotation.z = -ang;
    // bell: CH.bell = [[t0, t1, amp]] swing periods; bronze glows faintly while it rings
    let sw = 0, glow = 0;
    for (const [a, b, amp] of CH.bell || []) { if (t < a) continue; const k = pulse(t, a, b + 1.5, 0.6, 2.0); sw += Math.sin((t - a) * 2 * Math.PI / 1.6) * (amp ?? 0.6) * k; glow = Math.max(glow, k); }
    bellPivot.rotation.x = sw; clapPivot.rotation.x = -sw * 0.6 + Math.sin(t * 4.1) * 0.05 * glow;
    bronze.emissiveIntensity = glow * 0.25 * (0.6 + 0.4 * Math.abs(Math.sin((t) * Math.PI / 1.6)));
    const tb = bellPivot.localToWorld(V(0.65, -0.2, 0)); const bot = ropeBot0.clone(); bot.y -= Math.max(0, -sw) * 0.5;
    rope.position.copy(tb).lerp(bot, 0.5); rope.scale.y = tb.distanceTo(bot); rope.quaternion.setFromUnitVectors(V(0, 1, 0), tb.clone().sub(bot).normalize());
    // flags + awnings flutter
    for (const f of flags) f.m.rotation.x = Math.sin(tg * 2.3 + f.ph) * 0.35 + Math.sin(tg * 5.1 + f.ph * 2) * 0.1;
    awnings.forEach((a, i) => { a.rotation.x = 0.18 + Math.sin(tg * 1.7 + i) * 0.012; });
    S.lampOn = lamps.map((l) => l.on);
    // runes: CH.runes = { t: start, stagger, fade: [t0, t1] }; each stone kindles in turn, the altar last
    const RU = CH.runes; let runeSum = 0;
    stones.forEach((st, k) => { let on = 0; if (RU) { on = seg(t, RU.t + k * (RU.stagger ?? 0.3), RU.t + k * (RU.stagger ?? 0.3) + 0.35); if (RU.fade) on *= 1 - seg(t, RU.fade[0], RU.fade[1]); } const fl = 1 + 0.12 * n1(tg * 6, k * 3); st.rune.emissiveIntensity = on * 2.4 * fl; st.on = on; runeSum += on; });
    if (stones.altar) { const k = RU ? seg(t, RU.t + 10 * (RU.stagger ?? 0.3), RU.t + 10 * (RU.stagger ?? 0.3) + 0.6) * (RU.fade ? 1 - seg(t, RU.fade[0], RU.fade[1]) : 1) : 0; stones.altar.mat.emissiveIntensity = k * 3; stones.altar.on = k; }
    const cc = V(STONES.c[0], groundY(STONES.c[0], STONES.c[1]) + 1.2, STONES.c[1]);
    runeLights.forEach((l, i) => { const a = i * 2.1 + 0.4; l.position.copy(cc).add(V(Math.cos(a) * STONES.r * 0.7, 0.8, Math.sin(a) * STONES.r * 0.7)); l.intensity = (runeSum / 10) * 5 * (1 + 0.1 * n1(tg * 5, i)); });
  };

  // ---------- particles ----------
  S.emit = (t, X, PL, camPos) => {
    const A = PL.add, Sm = PL.smoke, Px = PL.pix, Mi = PL.mist || PL.smoke; const tg = t;
    const night = X.night ?? 0;
    // chimney smoke
    chims.forEach((c, ci) => {
      if (c.distanceTo(camPos) > 90) return;
      for (let i = 0; i < 26; i++) { const ph = (t * 0.12 + i / 26 + ci * 0.17) % 1; const id = Math.floor(t * 0.12 + i / 26 + ci * 0.17) * 53 + i + ci * 999;
        const g = lerp(0.62, 0.42, ph) * (1 - night * 0.5); Sm.push(c.x + (hr(id, 1) - 0.5) * 0.3 + ph * 3.5 + Math.sin(ph * 6 + i) * 0.3, c.y + ph * 7, c.z + (hr(id, 2) - 0.5) * 0.3 + ph * 1.2, g, g, g * 1.02, 0.35 + ph * 2.2, Math.sin(Math.min(1, ph * 5) * Math.PI / 2) * (1 - ph) * 0.42, id); }
    });
    // lamp flame motes
    for (const l of lamps) { if (l.on <= 0 || l.p.distanceTo(camPos) > 30) continue; for (let i = 0; i < 4; i++) { const ph = (t * 1.5 + i / 4 + l.i * 0.3) % 1; A.push(l.p.x + (hr(i, l.i) - 0.5) * 0.06, l.p.y - 0.06 + ph * 0.14, l.p.z, 1.0, 0.7, 0.3, 0.09 * (1 - ph), l.on * (1 - ph) * 0.8, i + l.i * 10); } }
    // bog mist (CH.mist keyframes, default thin) + valley ground mist at night
    const mist = kf(CH.mist, t, 0.25); const creep = kf(CH.mistCreep, t, 0);
    for (let i = 0; i < 700; i++) {
      const a = hr(i, 201) * Math.PI * 2, r = Math.sqrt(hr(i, 202)) * 22;
      let x = BOG[0] + Math.cos(a) * r + Math.sin(tg * 0.05 + i) * 2 + tg * 0.12 % 6, z = BOG[1] + Math.sin(a) * r + Math.cos(tg * 0.04 + i * 2) * 2;
      // creeping mist slides from the bog toward the village plaza along the north-west path
      const cr = creep * hr(i, 207); x = lerp(x, x * 0.25 - 2, cr); z = lerp(z, z * 0.25 - 4, cr);
      const y = G + 0.3 + hr(i, 203) * 1.3 + Math.sin(tg * 0.3 + i) * 0.15;
      const d = Math.hypot(x - camPos.x, z - camPos.z); if (d > 70) continue;
      const nearFade = clamp01((d - 1.5) / 5);
      const g = lerp(0.62, 0.34, night); Mi.push(x, y, z, g * 0.9, g, g * 1.08, 3.0 + hr(i, 204) * 3.0, mist * 0.12 * nearFade * (0.6 + 0.4 * Math.sin(tg * 0.2 + i)), i + 5000);
    }
    if (night > 0.2) for (let i = 0; i < 150; i++) {
      const x = (hr(i, 301) - 0.5) * 70, z = (hr(i, 302) - 0.5) * 70 + 4; const d = Math.hypot(x - camPos.x, z - camPos.z); if (d < 3) continue;
      Mi.push(x + Math.sin(tg * 0.07 + i) * 3, G + 1.0 + hr(i, 303) * 0.7, z, 0.3, 0.34, 0.42, 4 + hr(i, 304) * 3, night * 0.07 * clamp01((d - 3) / 6), i + 7000);
    }
    // ember footprints along the trail: they glow, then cool from the oldest to the newest
    for (const [a0, a1] of CH.prints || []) { if (t < a0 - 0.1 || t > a1 + 1) continue;
      const vis = seg(t, a0, a0 + 0.8) * (1 - seg(t, a1, a1 + 1));
      prints.forEach(([x, z, yaw, side], i) => {
        const d = Math.hypot(x - camPos.x, z - camPos.z); if (d > 28) return;
        const y = groundY(x, z) + 0.03; const pulse_ = 0.75 + 0.25 * Math.sin(tg * 3 + i);
        const fx = Math.sin(yaw), fz = Math.cos(yaw);
        for (const [o, sz] of [[0.08, 0.17], [-0.06, 0.15], [0.2, 0.09]]) A.push(x + fx * o, y, z + fz * o, 1.0, 0.45, 0.12, sz, vis * pulse_, i * 3);
        if (hr(i, Math.floor(tg * 2)) < 0.15) { const ph = (tg * 2) % 1; A.push(x, y + ph * 0.6, z, 1, 0.6, 0.2, 0.04, vis * (1 - ph), i + 777); }
      }); }
    // rune embers rising off the kindled stones
    for (const st of stones) { if (!(st.on > 0.05) || st.p.distanceTo(camPos) > 40) continue;
      for (let i = 0; i < 10; i++) { const ph = (tg * 0.6 + i / 10 + st.k * 0.13) % 1; const id = Math.floor(tg * 0.6 + i / 10 + st.k * 0.13) * 71 + i + st.k * 100;
        A.push(st.p.x + (hr(id, 1) - 0.5) * 0.5, st.p.y - 0.6 + ph * 2.2, st.p.z + (hr(id, 2) - 0.5) * 0.5, 1.0, 0.55, 0.18, 0.05, st.on * (1 - ph) * 0.9, id); } }
    // northern forest ground mist (CH.forestMist keyframes)
    const fm = kf(CH.forestMist, t, 0);
    if (fm > 0.01) for (let i = 0; i < 520; i++) {
      const x = -14 + hr(i, 501) * 40 + Math.sin(tg * 0.05 + i) * 1.5 + tg * 0.08 % 4, z = -88 + hr(i, 502) * 50 + Math.cos(tg * 0.04 + i * 2) * 1.5;
      const d = Math.hypot(x - camPos.x, z - camPos.z); if (d > 40 || d < 1.5) continue;
      const y = groundY(x, z) + 0.25 + hr(i, 503) * 1.1 + Math.sin(tg * 0.3 + i) * 0.12;
      const g = lerp(0.6, 0.3, night); Mi.push(x, y, z, g * 0.86, g * 0.94, g * 1.1, 2.6 + hr(i, 504) * 2.6, fm * 0.11 * clamp01((d - 1.5) / 5) * (0.6 + 0.4 * Math.sin(tg * 0.2 + i)), i + 11000);
    }
    // butterflies by day in the meadows/fields
    const day = 1 - night;
    if (day > 0.1) for (let i = 0; i < 40; i++) {
      const sp = [[-10, 24], [12, 27], [-20, 12], [20, -18], [-6, 18], [22, 12], [-24, -8], [9, -20]][i % 8];
      const x = sp[0] + Math.sin(tg * 0.37 + i * 2.1) * 3 + Math.sin(tg * 1.3 + i) * 0.5, z = sp[1] + Math.cos(tg * 0.29 + i * 1.7) * 3;
      if (Math.hypot(x - camPos.x, z - camPos.z) > 35) continue;
      const y = groundY(x, z) + 0.5 + Math.abs(Math.sin(tg * 0.9 + i)) * 0.9; const flap = Math.abs(Math.sin(tg * 14 + i * 3));
      const col = [[1, 0.95, 0.4], [1, 1, 1], [0.6, 0.75, 1], [1, 0.55, 0.25]][i % 4];
      Px.push(x, y, z, col[0], col[1], col[2], 0.07 + 0.05 * flap, day, i + 9000);
    }
    // golden-hour sun motes drifting near the camera
    const golden = clamp01(1 - Math.abs((X.sunE ?? 30) - 8) / 10) * day;
    if (golden > 0.05) for (let i = 0; i < 70; i++) {
      const x = camPos.x + (hr(i, 401) - 0.5) * 14 + Math.sin(tg * 0.2 + i) * 0.6, y = camPos.y + (hr(i, 402) - 0.5) * 6 + Math.sin(tg * 0.15 + i * 3) * 0.4, z = camPos.z + (hr(i, 403) - 0.5) * 14;
      A.push(x, y, z, 1.0, 0.85, 0.55, 0.03 + hr(i, 404) * 0.03, golden * 0.35 * (0.5 + 0.5 * Math.sin(tg * 1.3 + i)), i + 9500);
    }
  };

  // ---------- audio ----------
  S.sfx = (CHc) => { const out = []; for (const [a, b] of CHc.bell || []) for (let t = a + 0.4; t < b + 0.6; t += 1.6) out.push({ t: +t.toFixed(3), type: 'bell', pos: [0.5, G + 5, -7.5] }); return out; };
  S.bed = (t, X, camPos) => {
    let dr = 1e9; for (let z = camPos.z - 20; z <= camPos.z + 20; z += 2) dr = Math.min(dr, Math.hypot(camPos.x - riverX(z), camPos.z - z));
    return { forest: clamp01((-camPos.z - 38) / 10), cave: clamp01((CAVE.mouthZ - camPos.z + 1) / 4), river: clamp01(1 - (dr - 3) / 22), bog: clamp01(1 - (Math.hypot(camPos.x - BOG[0], camPos.z - BOG[1]) - 10) / 25), village: clamp01(1 - (Math.hypot(camPos.x, camPos.z) - 8) / 30), mill: clamp01(1 - camPos.distanceTo(hubP) / 25) };
  };
  S.lamps = lamps; S.hub = hubP; S.bellPivot = bellPivot; S.stones = stones;
  return S;
}
