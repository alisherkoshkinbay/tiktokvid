// The Forgotten Island: everything is built by the script in the open ocean in front of the player.
// Route frame: u = distance forward from the start, w = sideways (to the right), y = world height.
//
//   u -40 .. 84   open ocean (the flight)
//   u 84 .. 136   the lagoon between two arms of the island, a wooden jetty on its left
//   u 136 .. 166  beach, then the jungle trail
//   u 166 .. 196  the abandoned village
//   u 196 .. 221  dark jungle, then a notch cut into the hill: the vine-covered gate at u = 222
//   u 222 .. 263  corridor, stairs, and the underground chamber inside the hill
import { v, safe, dim, rng, cmd } from './core.js';

export const R = {
  o: v(0, 0, 0),
  f: { x: 0, z: 1 },
  r: { x: -1, z: 0 },
  SW: 62,           // y of the top water block of the ocean
  GY: 65,           // y of the island's ground blocks (you stand at GY + 1)
  makeSea: false,   // no ocean here: the script makes its own sea around the island
};
export const U = {
  island: 185, au: 100, aw: 50,
  bayEnd: 136, jetty: [118, 135], plane: 124,
  jungleA: 138, villageA: 166, villageB: 196, notchA: 206, gate: 222, corridorB: 229,
  stairsA: 230, chamberA: 230, chamberB: 262, pedestal: 250, pit: 240, hill: 250,
};
const U0 = 84, U1 = 296, WM = 56;

export function P(u, w, y) { return v(R.o.x + R.f.x * u + R.r.x * w, y, R.o.z + R.f.z * u + R.r.z * w); }
/** Block cell (u, w) centre at height y: building and standing agree in every direction. */
export function B(u, w, y) { return P(u + 0.5, w + 0.5, y); }
/** Standing position on the trail. */
export function T(u, w = 0, up = 0) { return P(u + 0.5, w + 0.5, trailY(u) + up); }
export function yawForward() { return Math.atan2(-R.f.x, R.f.z) * 180 / Math.PI; }
export function yawRight() { return Math.atan2(-R.r.x, R.r.z) * 180 / Math.PI; }

/** Height you stand at on the route (jetty, beach, trail, corridor, stairs, chamber floor). */
export function trailY(u) {
  u = Math.round(u);
  const SW = R.SW, GY = R.GY;
  if (u <= U.bayEnd) return SW + 2;
  if (u === U.bayEnd + 1) return SW + 3;
  if (u <= U.corridorB) return GY + 1;
  const k = u - U.corridorB;                  // stairs: half a block per step
  if (k <= 8) return GY + 1 - k / 2;
  return GY - 3;
}

export function setupFrame(player) {
  const l = player.location;
  R.o = v(Math.floor(l.x), Math.floor(l.y), Math.floor(l.z));
  const yaw = player.getRotation().y;
  const fx = -Math.sin(yaw * Math.PI / 180), fz = Math.cos(yaw * Math.PI / 180);
  R.f = Math.abs(fx) > Math.abs(fz) ? { x: Math.sign(fx), z: 0 } : { x: 0, z: Math.sign(fz) || 1 };
  R.r = { x: -R.f.z, z: R.f.x };
}

// ---------- chunk loading and the ocean check ----------
export const AREAS = [[-30, -36], [-30, 36], [60, -36], [60, 36], [150, -36], [150, 36], [240, -36], [240, 36], [300, 0]];
export const SEA = { u0: -60, u1: 300, w: 56, up: 90 };
export function loadAreas(add) {
  AREAS.forEach(([u, w], i) => {
    const p = B(u, w, 64);
    cmd(add ? `tickingarea add circle ${Math.floor(p.x)} 64 ${Math.floor(p.z)} 4 fi_ep1_${i}` : `tickingarea remove fi_ep1_${i}`);
  });
}

/** Surface block at (x, z) after the chunk is loaded: { water, y } or undefined if not loaded yet. */
function surface(x, z) {
  const top = safe(() => dim().getTopmostBlock({ x, z }));
  if (!top) return undefined;
  let y = top.location.y;
  let b = safe(() => dim().getBlock(v(x, y, z)));
  if (!b) return undefined;
  // whichever way the engine counts liquids, climb to the top of the water column
  for (let i = 0; i < 64; i++) {
    const above = safe(() => dim().getBlock(v(x, y + 1, z)));
    if (!above || !above.isLiquid) break;
    y++; b = above;
  }
  return { water: b.isLiquid || /water|kelp|seagrass/.test(b.typeId), y };
}

/** 'wait' (chunks still loading) or 'ok' (sea level found, or makeSea set when there is no open ocean ahead). */
export function scanOcean() {
  const levels = [];
  let n = 0, wet = 0;
  for (let u = SEA.u0; u <= SEA.u1; u += 15) for (let w = -SEA.w; w <= SEA.w; w += 28) {
    const p = B(u, w, 0), s = surface(Math.floor(p.x), Math.floor(p.z));
    if (!s) return 'wait';
    n++;
    if (s.water) { wet++; levels.push(s.y); }
  }
  if (wet < n * 0.8) { R.makeSea = true; R.SW = 62; R.GY = R.SW + 3; return 'ok'; }
  R.makeSea = false;
  levels.sort((a, b) => a - b);
  R.SW = levels[Math.floor(levels.length / 2)];
  R.GY = R.SW + 3;
  return 'ok';
}

// ---------- build queue ----------
const queue = [];
export function queued() { return queue.length; }
export function runQueue(perTick = 150) { for (let i = 0; i < perTick && queue.length; i++) cmd(queue.shift()); }
export function clearQueue() { queue.length = 0; }
const xyz = p => `${Math.floor(p.x)} ${Math.floor(p.y)} ${Math.floor(p.z)}`;
export function setB(u, w, y, block) { queue.push(`setblock ${xyz(B(u, w, y))} ${block}`); }
export function fillB(u0, u1, w0, w1, y0, y1, block) {
  const ua = Math.min(u0, u1), ub = Math.max(u0, u1), wa = Math.min(w0, w1), wb = Math.max(w0, w1);
  const ya = Math.min(y0, y1), yb = Math.max(y0, y1);
  const area = (ub - ua + 1) * (wb - wa + 1);
  const step = Math.max(1, Math.floor(32000 / area));
  for (let y = ya; y <= yb; y += step)
    queue.push(`fill ${xyz(B(ua, wa, y))} ${xyz(B(ub, wb, Math.min(yb, y + step - 1)))} ${block}`);
}
/** A command run later (during the story), not queued. */
export function fillNow(u0, u1, w0, w1, y0, y1, block) { const n = queue.length; fillB(u0, u1, w0, w1, y0, y1, block); return queue.splice(n); }
export function setNow(u, w, y, block) { return `setblock ${xyz(B(u, w, y))} ${block}`; }

/** Vine attached to the block next to it in route direction (du, dw). */
export function vine(du, dw) {
  const dx = R.f.x * du + R.r.x * dw, dz = R.f.z * du + R.r.z * dw;
  const bits = dz === 1 ? 1 : dx === -1 ? 2 : dz === -1 ? 4 : 8;
  return `vine ["vine_direction_bits"=${bits}]`;
}
const LEAVES = 'jungle_leaves ["persistent_bit"=true]';

// ---------- the island's shape ----------
function bayHalf(u) {
  if (u < U0 || u > U.bayEnd) return -1;
  if (u <= 118) return 16;
  const t = (u - 118) / 18;
  return 16 * Math.sqrt(Math.max(0, 1 - t * t));
}
const inBay = (u, w) => Math.abs(w) < bayHalf(u);
function hillH(u, w) {
  if (u >= U.notchA && u <= U.gate - 1 && Math.abs(w) <= 10) return 0;   // the notch in front of the gate
  const d = Math.hypot(u - U.hill, w * 1.1), RH = 42;
  if (d >= RH) return 0;
  return Math.max(0, Math.round(24 * (1 - (d / RH) ** 2) + 1.5 * Math.sin(u * 0.31) * Math.cos(w * 0.27)));
}
/** kind: 0 sea, 1 lagoon water, 2 land.  h: top block y.  top/sub: surface blocks. */
function cell(u, w) {
  const SW = R.SW, GY = R.GY;
  const a = (u - U.island) / U.au, b = w / U.aw;
  const rho = Math.hypot(a, b) * (1 + 0.05 * Math.sin(u * 0.21 + w * 0.13) + 0.04 * Math.cos(w * 0.27 - u * 0.07));
  if (rho > 1) return { kind: 0 };
  if (inBay(u, w)) return { kind: 1, floor: u >= 116 ? SW - 1 : SW - 4 };
  // beach around the lagoon, rising one block per step
  for (let k = 1; k <= 3; k++)
    if (inBay(u - k, w) || inBay(u, w - k) || inBay(u, w + k) || inBay(u - k, w - k) || inBay(u - k, w + k))
      return { kind: 2, h: k === 3 ? GY : SW + k, top: 'sand', sub: 'sand' };
  if (rho > 0.93) return { kind: 2, h: SW + 1, top: 'sand', sub: 'sand' };
  if (rho > 0.87) return { kind: 2, h: SW + 2, top: 'sand', sub: 'sand' };
  const flat = (u >= U.bayEnd && u <= U.gate && Math.abs(w) <= 6) ||
    (u >= U.villageA && u <= U.villageB && Math.abs(w) <= 24);
  const bump = flat ? 0 : Math.max(0, Math.round(1.3 * Math.sin(u * 0.17) * Math.cos(w * 0.19) + 0.9 * Math.sin((u + w) * 0.11)));
  return { kind: 2, h: GY + bump + hillH(u, w), top: 'grass_block', sub: 'dirt' };
}

/** Everything, in build order. */
export function buildAll(ep = 1) {
  clearQueue();
  const SW = R.SW, GY = R.GY, BASE = SW - 12;
  // no ocean here: clear the land and lay a sea (shallow water on sand) the island stands in
  if (R.makeSea) for (let u = SEA.u0; u <= SEA.u1; u++) {
    fillB(u, u, -SEA.w, SEA.w, SW + 1, SW + SEA.up, 'air');
    fillB(u, u, -SEA.w, SEA.w, SW - 3, SW, 'water');
    fillB(u, u, -SEA.w, SEA.w, SW - 5, SW - 4, 'sand');
  }
  // ---- terrain (run-length fills per row) ----
  const map = new Map();
  for (let u = U0; u <= U1; u++) for (let w = -WM; w <= WM; w++) map.set(u * 1000 + w, cell(u, w));
  const at = (u, w) => map.get(u * 1000 + w) || { kind: 0 };
  // steep ground shows rock
  for (let u = U0; u <= U1; u++) for (let w = -WM; w <= WM; w++) {
    const c = at(u, w);
    if (c.kind !== 2 || c.top !== 'grass_block') continue;
    let m = 0;
    for (const [du, dw] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(u + du, w + dw); m = Math.max(m, n.kind === 2 ? c.h - n.h : 0); }
    if (m >= 3) { c.top = (u * 7 + w * 3) % 4 === 0 ? 'mossy_cobblestone' : 'stone'; c.sub = 'stone'; }
  }
  for (let u = U0; u <= U1; u++) {
    let w = -WM;
    while (w <= WM) {
      const c = at(u, w);
      const sig = c.kind === 0 ? 's' : c.kind === 1 ? `b${c.floor}` : `l${c.h}${c.top}${c.sub}`;
      let e = w;
      while (e + 1 <= WM) { const n = at(u, e + 1); const s2 = n.kind === 0 ? 's' : n.kind === 1 ? `b${n.floor}` : `l${n.h}${n.top}${n.sub}`; if (s2 !== sig) break; e++; }
      if (c.kind === 1) { fillB(u, u, w, e, BASE, c.floor, 'sand'); fillB(u, u, w, e, c.floor + 1, SW, 'water'); }
      else if (c.kind === 2) {
        fillB(u, u, w, e, BASE, c.h - 3, 'stone');
        fillB(u, u, w, e, c.h - 2, c.h - 1, c.sub);
        fillB(u, u, w, e, c.h, c.h, c.top);
        fillB(u, u, w, e, c.h + 1, c.h + 3, 'air');  // whatever floated there before (ice, kelp tips)
      }
      w = e + 1;
    }
  }
  const R1 = rng(1234);
  const landAt = (u, w) => { const c = at(u, w); return c.kind === 2 ? c : undefined; };

  // ---- the jetty ----
  fillB(U.jetty[0], U.jetty[1], -4, -3, SW + 1, SW + 1, 'jungle_planks');
  for (let u = U.jetty[0]; u <= U.jetty[1]; u += 4) {
    if (R1() < 0.5) setB(u + 1, -4, SW + 1, 'air');      // a few missing boards (not where he walks)
    fillB(u, u, -5, -5, SW - 3, SW + 2, 'jungle_log');
    setB(u, -5, SW + 3, 'jungle_fence');
  }
  setB(U.jetty[0] + 2, -4, SW + 2, 'barrel');
  setB(U.jetty[0] + 9, -4, SW + 2, 'lantern');

  // ---- the trail ----
  for (let u = U.jungleA; u <= U.gate - 1; u++) for (let w = -1; w <= 1; w++) {
    const r = R1();
    setB(u, w, GY, r < 0.55 ? 'grass_path' : r < 0.8 ? 'coarse_dirt' : 'podzol');
  }

  // ---- jungle trees ----
  const clear = (u, w) =>
    (u >= U.bayEnd - 4 && u <= U.gate && Math.abs(w) <= 5) ||
    (u >= U.villageA - 1 && u <= U.villageB && Math.abs(w) <= 24) ||
    (u >= U.notchA - 2 && u <= U.gate + 1 && Math.abs(w) <= 12) ||
    (u >= U.chamberA - 2 && u <= U.chamberB + 3 && Math.abs(w) <= 17);
  const tree = (u, w, height, big) => {
    const c = landAt(u, w); if (!c || c.top !== 'grass_block') return;
    const s = big ? 1 : 0, y0 = c.h + 1, top = c.h + height;
    fillB(u, u + s, w, w + s, y0, top, 'jungle_log');
    fillB(u - 3, u + 3 + s, w - 3, w + 3 + s, top - 1, top, `${LEAVES} keep`);
    fillB(u - 2, u + 2 + s, w - 2, w + 2 + s, top + 1, top + 1, `${LEAVES} keep`);
    fillB(u - 1, u + 1 + s, w - 1, w + 1 + s, top + 2, top + 2, `${LEAVES} keep`);
    if (big) { fillB(u - 3, u - 1, w + 2, w + 4, top - 5, top - 4, `${LEAVES} keep`); fillB(u + 2, u + 4, w - 3, w - 1, top - 7, top - 6, `${LEAVES} keep`); }
    // vines down the trunk (held by the log, so they never drop)
    const vl = Math.min(height - 2, 4 + Math.floor(R1() * 6));
    fillB(u - 1, u - 1, w, w, top - vl, top - 2, `${vine(1, 0)} keep`);
    if (R1() < 0.6) fillB(u, u, w + s + 1, w + s + 1, top - vl + 1, top - 2, `${vine(0, -1)} keep`);
    // roots / bushes at the foot
    if (R1() < 0.5) setB(u + s + 1, w, y0, `${LEAVES} keep`);
  };
  for (let u = U0 + 4; u <= U1 - 4; u += 5) for (let w = -WM + 4; w <= WM - 4; w += 5) {
    const tu = u + Math.floor(R1() * 4) - 2, tw = w + Math.floor(R1() * 4) - 2;
    if (clear(tu, tw) || clear(tu + 1, tw + 1)) continue;
    const c = landAt(tu, tw);
    if (!c || c.top !== 'grass_block') continue;
    if (R1() < (c.h > GY + 12 ? 0.55 : 0.18)) continue;
    const big = Math.abs(tw) > 9 && R1() < 0.35;
    tree(tu, tw, 8 + Math.floor(R1() * (big ? 9 : 6)), big);
  }
  // the trunks the shadow passes between (scene 4)
  for (const [u, w, h] of [[205, 8, 13], [210, 9, 15], [214, 7, 12], [197, 17, 16], [203, 18, 14], [209, 17, 15], [196, -11, 14]]) tree(u, w, h, false);

  // ---- ground cover ----
  for (let u = U0; u <= U1; u++) for (let w = -WM; w <= WM; w++) {
    const c = landAt(u, w);
    if (!c || c.top !== 'grass_block') continue;
    if (u >= U.jungleA && u <= U.gate && Math.abs(w) <= 1) continue;
    if (u >= U.notchA - 2 && u <= U.gate && Math.abs(w) <= 10) continue;
    if (u >= 192 && u <= 218 && w >= 2 && w <= 22) { if (R1() < 0.15) setB(u, w, c.h + 1, 'short_grass keep'); continue; }   // open view to the shadow   // the gate's forecourt stays clear for the camera
    const r = R1(), y = c.h + 1, village = u >= U.villageA && u <= U.villageB && Math.abs(w) <= 24;
    if (r < 0.14) setB(u, w, y, 'short_grass keep');
    else if (r < 0.19) setB(u, w, y, 'fern keep');
    else if (r < 0.215 && !village) { setB(u, w, y, 'large_fern keep'); setB(u, w, y + 1, 'large_fern ["upper_block_bit"=true] keep'); }
    else if (r < 0.235) { setB(u, w, y, 'tall_grass keep'); setB(u, w, y + 1, 'tall_grass ["upper_block_bit"=true] keep'); }
    else if (r < 0.265 && !village && Math.abs(w) > 3) setB(u, w, y, `${LEAVES} keep`);
    else if (r < 0.272 && !village && Math.abs(w) > 4) fillB(u, u, w, w, y, y + 2 + Math.floor(R1() * 4), 'bamboo keep');
    else if (r < 0.29 && village) setB(u, w, y, 'moss_carpet keep');
  }

  buildVillage(R1);
  buildGate(R1);
  buildChamber(R1);
  if (ep === 2) afterEpisode1();
}

// ---------- the abandoned village ----------
function hut(u0, w0, door, opts, R1) {
  const GY = R.GY, u1 = u0 + 6, w1 = w0 + 6, wallTop = GY + 4;
  fillB(u0, u1, w0, w1, GY, GY, 'jungle_planks');
  fillB(u0, u1, w0, w1, GY + 1, wallTop + 2, 'air');
  // walls (mossy, cracked), log corners
  for (const [a, b, c, d] of [[u0, u1, w0, w0], [u0, u1, w1, w1], [u0, u0, w0, w1], [u1, u1, w0, w1]]) fillB(a, b, c, d, GY + 1, wallTop, 'jungle_planks');
  for (const [u, w] of [[u0, w0], [u0, w1], [u1, w0], [u1, w1]]) fillB(u, u, w, w, GY + 1, wallTop + 1, 'jungle_log');
  fillB(u0 + 1, u1 - 1, w0 + 1, w1 - 1, GY + 1, wallTop, 'air');
  // door gap
  fillB(door[0], door[0], door[1], door[1], GY + 1, GY + 2, 'air');
  // windows (some panes broken)
  for (const [u, w, broken] of opts.windows) fillB(u, u, w, w, GY + 2, GY + 3, broken ? 'air' : 'glass_pane');
  // half-collapsed roof, overgrown
  for (let u = u0; u <= u1; u++) for (let w = w0; w <= w1; w++) {
    const r = R1();
    if (r < opts.roof) setB(u, w, wallTop + 1, 'jungle_slab');
    else if (r < opts.roof + 0.2) setB(u, w, wallTop + 1, `${LEAVES}`);
  }
  if (opts.ruin) for (let u = u0 + 1; u <= u1; u += 2) fillB(u, u, w0, w0, GY + 2 + Math.floor(R1() * 2), wallTop, 'air');
  // inside: cobwebs, moss, old things
  fillB(u0 + 1, u1 - 1, w0 + 1, w1 - 1, GY + 1, GY + 1, 'moss_carpet keep');
  for (const [u, w, y] of [[u0 + 1, w0 + 1, wallTop], [u1 - 1, w1 - 1, wallTop], [u0 + 1, w1 - 1, wallTop], [u1 - 1, w0 + 1, GY + 1]]) setB(u, w, y, 'web');
  for (const [du, dw, b] of opts.things) setB(u0 + du, w0 + dw, GY + 1, b);
  // vines on the outside walls
  fillB(u0 - 1, u0 - 1, w0 + 1, w0 + 2, GY + 2, wallTop, `${vine(1, 0)} keep`);
  fillB(u1 + 1, u1 + 1, w1 - 2, w1 - 1, GY + 1, wallTop, `${vine(-1, 0)} keep`);
}
function buildVillage(R1) {
  const GY = R.GY;
  // A: left, door to the path
  hut(171, -15, [174, -9], { roof: 0.55, windows: [[172, -9, false], [176, -9, true]], things: [[1, 1, 'barrel'], [5, 1, 'chest'], [1, 5, 'flower_pot'], [3, 1, 'crafting_table']] }, R1);
  // B: right; the broken window at (181, 9) faces the path (the "looking inside" shot)
  hut(178, 9, [183, 9], { roof: 0.45, windows: [[181, 9, true], [179, 9, false]], things: [[1, 5, 'barrel'], [5, 5, 'chest'], [1, 1, 'flower_pot'], [4, 4, 'lectern'], [2, 5, 'decorated_pot']] }, R1);
  setB(181, 9, GY + 2, 'air'); setB(181, 9, GY + 3, 'air');
  // C and D: ruins
  hut(189, -14, [192, -8], { roof: 0.2, ruin: true, windows: [[190, -8, true]], things: [[2, 2, 'barrel'], [4, 3, 'web']] }, R1);
  fillB(190, 195, 8, 13, GY, GY, 'mossy_cobblestone');
  fillB(190, 190, 8, 13, GY + 1, GY + 2, 'jungle_planks'); fillB(190, 190, 8, 8, GY + 1, GY + 4, 'jungle_log');
  fillB(191, 195, 13, 13, GY + 1, GY + 1, 'jungle_planks'); setB(193, 10, GY + 1, 'web'); setB(194, 11, GY + 1, 'barrel');
  // well
  fillB(185, 187, -5, -3, GY - 3, GY + 1, 'mossy_cobblestone');
  fillB(186, 186, -4, -4, GY - 3, GY + 1, 'water');
  for (const [u, w] of [[185, -5], [187, -3]]) fillB(u, u, w, w, GY + 2, GY + 3, 'jungle_fence');
  fillB(185, 187, -5, -3, GY + 4, GY + 4, 'jungle_slab'); setB(186, -4, GY + 4, 'air');
  // bell on a post, an old campfire, scattered things
  setB(186, 4, GY + 1, 'mossy_cobblestone'); setB(186, 4, GY + 2, 'bell');
  setB(179, -4, GY + 1, 'campfire ["extinguished"=true]');
  for (const [u, w, b] of [[177, 4, 'barrel'], [176, 5, 'barrel'], [182, -6, 'jungle_fence'], [183, -6, 'jungle_fence'], [184, -6, 'web'],
    [168, 6, 'jungle_fence'], [169, 6, 'jungle_fence'], [188, 6, 'flower_pot'], [174, 6, 'mossy_cobblestone'], [193, 3, 'gravel'], [170, -5, 'coarse_dirt']])
    setB(u, w, b === 'gravel' || b === 'coarse_dirt' ? GY : GY + 1, b);
}

// ---------- the hill gate ----------
export const SYMBOLS = [];   // [u, w, y] cells that light up, bottom to top
export const DOOR_W = [0, 1, 2];
function buildGate(R1) {
  const GY = R.GY, g = U.gate;
  // notch walls: rock with moss
  for (const side of [-1, 1]) for (let u = U.notchA; u <= g - 1; u++) {
    const w = side * 11;
    fillB(u, u, w, w + side * 2, GY + 1, GY + 3 + Math.round((u - U.notchA) * 0.7), R1() < 0.4 ? 'mossy_cobblestone' : 'stone');
    fillB(u, u, w - side, w - side, GY + 1, GY + 2 + Math.round((u - U.notchA) * 0.5), `${vine(0, side)} keep`);
  }
  // the gate face
  for (let w = -10; w <= 10; w++) for (let y = GY + 1; y <= GY + 13; y++) {
    const r = R1();
    setB(g, w, y, r < 0.45 ? 'mossy_stone_bricks' : r < 0.7 ? 'cracked_stone_bricks' : 'stone_bricks');
  }
  fillB(g, g, -3, -3, GY + 1, GY + 8, 'chiseled_stone_bricks');
  fillB(g, g, 3, 3, GY + 1, GY + 8, 'chiseled_stone_bricks');
  fillB(g, g, -3, 3, GY + 8, GY + 8, 'chiseled_stone_bricks');
  // the sealed door
  fillB(g, g, -2, 2, GY + 1, GY + 7, 'polished_blackstone_bricks');
  fillB(g, g, 0, 0, GY + 1, GY + 7, 'crying_obsidian');
  // carved symbols (they light up later)
  SYMBOLS.length = 0;
  for (const [w, y] of [[-5, 2], [5, 2], [-7, 3], [7, 3], [-5, 4], [5, 4], [-7, 5], [7, 5], [-5, 6], [5, 6], [-2, 10], [0, 10], [2, 10]]) {
    setB(g, w, GY + y, 'chiseled_tuff'); SYMBOLS.push([g, w, GY + y]);
  }
  // behind the face: corridor
  fillB(g + 1, U.corridorB, -3, 3, GY - 1, GY + 8, 'deepslate_tiles');
  fillB(g + 1, U.corridorB, -2, 2, GY + 1, GY + 7, 'air');
  fillB(g + 1, U.corridorB, -2, 2, GY, GY, 'polished_deepslate');
  for (let u = g + 2; u <= U.corridorB; u += 3) setB(u, 0, GY + 7, 'light_block_4');
  // the curtain of vines hiding it all
  fillB(g - 1, g - 1, -9, 9, GY + 1, GY + 12, `${vine(1, 0)} keep`);
  for (let w = -9; w <= 9; w++) if (R1() < 0.4) fillB(g - 1, g - 1, w, w, GY + 1, GY + 1 + Math.floor(R1() * 3), 'air');
  fillB(g - 1, g - 1, -1, 1, GY + 1, GY + 12, `${vine(1, 0)}`);
}

// ---------- the chamber ----------
export const LAMP_WAVES = [];   // lists of commands, entrance to back
export const LAMP_OFF = [];     // the same lamps switched off again
export const LIGHTS = { dim: 'light_block_5', bright: 'light_block_15' };
function buildChamber(R1) {
  const GY = R.GY, A = U.chamberA, Bk = U.chamberB, F = GY - 4;       // F: floor block y (you stand at GY - 3)
  fillB(A, Bk + 2, -16, 16, GY - 7, GY + 12, 'deepslate_tiles');
  fillB(A, Bk, -13, 13, F + 1, GY + 9, 'air');
  fillB(A, Bk, -13, 13, F, F, 'polished_blackstone_bricks');
  // the stairs down from the corridor
  for (let k = 1; k <= 8; k++) {
    const u = U.corridorB + k;
    if (k % 2 === 0) fillB(u, u, -2, 2, F, GY - k / 2, 'polished_blackstone_bricks');
    else { fillB(u, u, -2, 2, F, GY - (k + 1) / 2, 'polished_blackstone_bricks'); fillB(u, u, -2, 2, GY - (k - 1) / 2, GY - (k - 1) / 2, 'polished_blackstone_brick_slab'); }
  }
  // inlaid floor
  fillB(A + 8, U.pedestal - 3, 0, 0, F, F, 'dark_prismarine');
  fillB(U.pedestal - 3, U.pedestal + 3, -3, 3, F, F, 'dark_prismarine');
  fillB(U.pedestal - 2, U.pedestal + 2, -2, 2, F, F, 'polished_blackstone_bricks');
  // pillars with bands that become light
  for (const u of [236, 244, 252, 258]) for (const w of [-8, 8]) {
    fillB(u, u, w, w, F + 1, GY + 9, 'polished_blackstone_bricks');
    setB(u, w, GY - 1, 'chiseled_tuff'); setB(u, w, GY + 5, 'chiseled_tuff');
  }
  // the pedestal and its glow
  fillB(U.pedestal - 1, U.pedestal + 1, -1, 1, F + 1, F + 1, 'obsidian');
  setB(U.pedestal, 0, F + 2, 'crying_obsidian');
  for (const [du, dw] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) setB(U.pedestal + du, dw, F + 2, 'crying_obsidian');
  // the machine on the back wall
  for (let w = -12; w <= 12; w++) for (let y = F + 1; y <= GY + 9; y++) {
    const r = R1(), ring = Math.abs(Math.hypot(w, y - (GY + 3)) - 4.5) < 0.7;
    setB(Bk + 1, w, y, ring ? 'crying_obsidian' : (w + y) % 4 === 0 ? 'prismarine' : r < 0.12 ? 'chiseled_tuff' : 'dark_prismarine');
  }
  // sculk around the place where the guardian sleeps
  fillB(U.pit - 2, U.pit + 2, -2, 2, F, F, 'sculk');
  for (const [u, w] of [[U.pit - 3, 1], [U.pit + 3, -1], [U.pit, 3], [U.pit + 1, -3], [U.pit - 2, -3]]) setB(u, w, F, 'sculk');
  fillB(U.pit - 1, U.pit + 1, -1, 1, F - 3, F - 1, 'air');
  // dim light now; lamps that light up later (a redstone block is put behind each)
  for (let u = A + 4; u <= Bk; u += 8) for (const w of [-9, 0, 9]) setB(u, w, GY + 6, LIGHTS.dim);
  LAMP_WAVES.length = 0; LAMP_OFF.length = 0;
  for (let u = A + 4; u <= Bk; u += 4) {
    const wave = [], off = [];
    for (const side of [-1, 1]) for (const y of [GY - 1, GY + 3, GY + 7]) {
      setB(u, side * 14, y, 'redstone_lamp');
      wave.push(setNow(u, side * 15, y, 'redstone_block')); off.push(setNow(u, side * 15, y, 'deepslate_tiles'));
    }
    if ((u - A) % 8 === 2 || (u - A) % 8 === 6) for (const w of [-6, 0, 6]) {
      setB(u, w, GY + 10, 'redstone_lamp');
      wave.push(setNow(u, w, GY + 11, 'redstone_block')); off.push(setNow(u, w, GY + 11, 'deepslate_tiles'));
    }
    LAMP_WAVES.push(wave); LAMP_OFF.push(off);
  }
}

/** Commands that light the chamber's bands, back wall and pillars. */
export function chamberGlow() {
  const GY = R.GY;
  return [
    ...fillNow(U.chamberA, U.chamberB + 1, -13, 13, GY - 3, GY + 9, 'sea_lantern replace chiseled_tuff'),
    ...fillNow(U.chamberA, U.chamberB, -13, 13, GY + 6, GY + 6, `${LIGHTS.bright} replace ${LIGHTS.dim}`),
  ];
}

/** Commands that put the chamber back in the dark (bands and back wall off, dim light). */
export function chamberDark() {
  const GY = R.GY;
  return [
    ...fillNow(U.chamberA, U.chamberB + 1, -13, 13, GY - 3, GY + 9, 'chiseled_tuff replace sea_lantern'),
    ...fillNow(U.chamberA, U.chamberB, -13, 13, GY + 6, GY + 6, `${LIGHTS.dim} replace ${LIGHTS.bright}`),
  ];
}

// ---------- episode 2: the island as episode 1 left it, and the two beacons ----------
/** Top of the hill above the chamber, where the island's beacon waits. */
export function hillTop() { return cell(U.hill, 0).h; }
export const SEA_BEACON = { u: -50, w: 30 };
function afterEpisode1() {
  const GY = R.GY, SW = R.SW, g = U.gate;
  fillB(g - 1, g - 1, -9, 9, GY + 1, GY + 12, 'air');                  // the vines were pulled down
  fillB(g, g, -2, 2, GY + 1, GY + 7, 'air');                            // the doors are open
  for (const [u, w, y] of SYMBOLS) setB(u, w, y, 'sea_lantern');        // the symbols glow
  for (const wave of LAMP_WAVES) queue.push(...wave);                   // the chamber is lit
  queue.push(...chamberGlow());
  // the beacon on the hilltop: no iron under it yet, so no beam
  const h = hillTop();
  fillB(U.hill - 3, U.hill + 3, -3, 3, h + 1, h + 12, 'air');
  fillB(U.hill - 1, U.hill + 1, -1, 1, h, h, 'stone');
  setB(U.hill, 0, h + 1, 'beacon');
  // far out at sea, a dark rock with another beacon under purple glass
  const b = SEA_BEACON;
  fillB(b.u - 2, b.u + 2, b.w - 2, b.w + 2, SW - 6, SW + 2, 'polished_blackstone');
  fillB(b.u - 1, b.u + 1, b.w - 1, b.w + 1, SW + 3, SW + 3, 'polished_blackstone');
  fillB(b.u - 2, b.u + 2, b.w - 2, b.w + 2, SW + 4, SW + 40, 'air');
  setB(b.u, b.w, SW + 4, 'beacon');
  setB(b.u, b.w, SW + 5, 'purple_stained_glass');
}
/** Commands that put the iron under a beacon (the beam appears a few seconds later). */
export function hillBeaconOn() { const h = hillTop(); return fillNow(U.hill - 1, U.hill + 1, -1, 1, h, h, 'iron_block'); }
export function seaBeaconOn() { const b = SEA_BEACON; return fillNow(b.u - 1, b.u + 1, b.w - 1, b.w + 1, R.SW + 3, R.SW + 3, 'iron_block'); }
