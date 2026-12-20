// Part 3, "The Sunken Gate": the set, built by the script in the open sea in front of the player
// (same route frame as the island: u forward, w to the right).
//
//   u -40 .. 118  open sea (the night flight, the landing)
//   u 118 .. 137  an old stone pier on the left (w -5 .. -3)
//   u 137 .. 163  the ring: a round wall flush with the sea, a bridge to a central pillar with a beacon;
//                 inside, a shaft 20 blocks deep (full of water) with a spiral stair along its wall
//   w 12 .. 36    at the bottom (u 149 .. 151), a sealed door and a tunnel behind it
import { v } from './core.js';
import { R, P, fillB, setB, fillNow, setNow, clearQueue } from './world.js';

export const C3 = { u: 150, w: 0, RO: 13.5, RI: 11.5, DEPTH: 20, STAIR_R: 10.5, STEPS: 20, DOOR_W: 12, TUN_END: 35 };
const SEA3 = { u0: -60, u1: 190, w: 50, up: 60 };
const STEP_ANG = 2 / C3.STAIR_R;                 // two blocks of stair per block of drop
/** Angle of step k (1 at the bridge … STEPS at the bottom), radians in the route frame. */
const stepAng = k => Math.PI + k * STEP_ANG;
const rr = (u, w) => Math.hypot(u - C3.u, w - C3.w);
/** Lowest standing height in the shaft. */
export const floorY = () => R.SW - C3.DEPTH;
/** The ring's pillars (angles in degrees) whose tops light up. */
export const PILLARS = [22.5, 67.5, 112.5, 157.5, 247.5, 292.5, 337.5];
const pillarCell = a => [C3.u + Math.round(12.5 * Math.cos(a * Math.PI / 180)), C3.w + Math.round(12.5 * Math.sin(a * Math.PI / 180))];
/** Where the rim pours water back in (degrees: away from the door at 90°). */
export const POURS = [150, 180, 210, 240, 270, 300, 330, 0];

/** Row spans of a disc of radius r (cells whose centre is closer than r to the centre). */
function discRows(r, cb) {
  for (let du = -Math.ceil(r); du <= Math.ceil(r); du++) {
    const h = Math.sqrt(r * r - du * du);
    if (!(h >= 0)) continue;
    let a = Math.ceil(-h), b = Math.floor(h);
    if (rr(C3.u + du, C3.w + a) >= r) a++;
    if (rr(C3.u + du, C3.w + b) >= r) b--;
    if (a <= b) cb(C3.u + du, C3.w + a, C3.w + b);
  }
}

export function buildEp3() {
  clearQueue();
  const SW = R.SW, F = floorY();
  // no ocean here: lay a sea (shallow water on sand), and clear the sky over it
  if (R.makeSea) for (let u = SEA3.u0; u <= SEA3.u1; u++) {
    fillB(u, u, -SEA3.w, SEA3.w, SW + 1, SW + SEA3.up, 'air');
    fillB(u, u, -SEA3.w, SEA3.w, SW - 3, SW, 'water');
    fillB(u, u, -SEA3.w, SEA3.w, SW - 5, SW - 4, 'sand');
  }
  // ---- the ring: a solid drum, then hollowed out and flooded ----
  discRows(C3.RO + 1, (u, a, b) => fillB(u, u, a, b, SW + 1, SW + 14, 'air'));
  discRows(C3.RO, (u, a, b) => {
    fillB(u, u, a, b, F - 2, SW - 1, 'dark_prismarine');
    fillB(u, u, a, b, SW, SW, 'prismarine_bricks');
  });
  // the tunnel's shell (before the shaft is cut, so the sea can't get in anywhere)
  fillB(C3.u - 4, C3.u + 4, C3.DOOR_W, C3.TUN_END + 1, F - 2, F + 7, 'deepslate_tiles');
  discRows(C3.RI, (u, a, b) => {
    fillB(u, u, a, b, F, SW, 'water');
    for (const y of [SW - 7, SW - 14]) { fillB(u, u, a - 1, a - 1, y, y, 'prismarine_bricks'); fillB(u, u, b + 1, b + 1, y, y, 'prismarine_bricks'); }
  });
  // lights set in the shaft's wall
  for (let a = 0; a < 360; a += 30) for (const y of [SW - 4, SW - 10, SW - 16]) {
    const t = (a + (y === SW - 10 ? 15 : 0)) * Math.PI / 180;
    setB(C3.u + Math.round(12 * Math.cos(t)), C3.w + Math.round(12 * Math.sin(t)), y, 'sea_lantern');
  }
  // the spiral stair along the wall, from the bridge (180°) down and around to 38°
  for (let k = 1; k <= C3.STEPS; k++) {
    const a0 = stepAng(k) - STEP_ANG * 0.6, a1 = stepAng(k) + STEP_ANG * 0.6;
    for (let du = -12; du <= 12; du++) for (let dw = -12; dw <= 12; dw++) {
      const r = Math.hypot(du, dw);
      if (r < 9.0 || r >= C3.RI) continue;
      let ang = Math.atan2(dw, du); while (ang < a0) ang += 2 * Math.PI;
      if (ang > a1) continue;
      fillB(C3.u + du, C3.u + du, C3.w + dw, C3.w + dw, F, SW - k, k % 5 === 0 ? 'prismarine_bricks' : 'dark_prismarine');
    }
  }
  // the central pillar, its platform, the beacon under purple glass
  discRows(2.6, (u, a, b) => fillB(u, u, a, b, F, SW - 1, 'polished_blackstone_bricks'));
  discRows(3.6, (u, a, b) => fillB(u, u, a, b, SW, SW, 'polished_blackstone'));
  fillB(C3.u - 1, C3.u + 1, C3.w - 1, C3.w + 1, SW, SW, 'iron_block');
  setB(C3.u, C3.w, SW + 1, 'beacon');
  setB(C3.u, C3.w, SW + 2, 'purple_stained_glass');
  for (const [du, dw] of [[-2, -2], [-2, 2], [2, -2], [2, 2]]) setB(C3.u + du, C3.w + dw, SW + 1, 'crying_obsidian');
  // the bridge from the ring to the platform
  fillB(C3.u - 11, C3.u - 4, C3.w - 1, C3.w + 1, SW, SW, 'polished_blackstone_bricks');
  // pillars on the ring, dark tops that light up later
  for (const a of PILLARS) {
    const [u, w] = pillarCell(a);
    fillB(u, u, w, w, SW + 1, SW + 3, 'prismarine_bricks');
    setB(u, w, SW + 4, 'dark_prismarine');
  }
  // the pier he walks in on (to the left of where the plane stops)
  fillB(118, 137, -4, -3, SW + 1, SW + 1, 'prismarine_bricks');
  for (let u = 118; u <= 136; u += 4) { fillB(u, u, -5, -5, SW - 6, SW + 2, 'dark_prismarine'); setB(u, -5, SW + 3, 'sea_lantern'); }
  fillB(137, 137, -4, -3, SW + 1, SW + 1, 'air');          // step down onto the ring
  // ---- the door at the bottom (90°) and the tunnel behind it ----
  const du0 = C3.u - 1, du1 = C3.u + 1, DW = C3.DOOR_W;
  fillB(du0, du1, DW + 2, C3.TUN_END, F + 1, F + 4, 'air');                  // tunnel: floor F (stand F+1), 4 high
  fillB(du0, du1, DW + 2, C3.TUN_END, F, F, 'polished_blackstone_bricks');
  for (let w = DW + 4; w <= C3.TUN_END - 2; w += 4) {
    fillB(du0 - 1, du0 - 1, w, w, F + 1, F + 4, 'crying_obsidian');
    fillB(du1 + 1, du1 + 1, w, w, F + 1, F + 4, 'crying_obsidian');
  }
  for (let w = DW + 3; w <= C3.TUN_END; w += 3) setB(C3.u, w, F + 5, 'polished_blackstone');   // lamps, dark for now
  fillB(du0 - 1, du1 + 1, C3.TUN_END + 1, C3.TUN_END + 1, F, F + 5, 'crying_obsidian');      // the far wall glows
  fillB(du0, du1, DW, DW + 1, F, F, 'dark_prismarine');                                       // the sill
  fillB(du0, du1, DW, DW + 1, F + 1, F + 4, 'polished_blackstone');                           // the door, shut
  fillB(du0 - 1, du0 - 1, DW, DW, F, F + 5, 'crying_obsidian');                               // its frame
  fillB(du1 + 1, du1 + 1, DW, DW, F, F + 5, 'crying_obsidian');
  fillB(du0, du1, DW, DW, F + 5, F + 5, 'crying_obsidian');
}

/** One layer of the shaft's water to air (draining, top first). */
export function drainLayer(y) {
  const out = [];
  discRows(C3.RI, (u, a, b) => out.push(...fillNow(u, u, a, b, y, y, 'air replace water')));
  return out;
}
export const glassCyan = () => [setNow(C3.u, C3.w, R.SW + 2, 'light_blue_stained_glass')];
export const pillarLight = a => { const [u, w] = pillarCell(a); return [setNow(u, w, R.SW + 4, 'sea_lantern')]; };
export const doorOpen = () => fillNow(C3.u - 1, C3.u + 1, C3.DOOR_W, C3.DOOR_W + 1, floorY() + 1, floorY() + 4, 'air');
export const doorShut = () => fillNow(C3.u - 1, C3.u + 1, C3.DOOR_W, C3.DOOR_W + 1, floorY() + 1, floorY() + 4, 'polished_blackstone');
export const bridgeBreak = () => fillNow(C3.u - 10, C3.u - 4, C3.w - 1, C3.w + 1, R.SW, R.SW, 'air destroy');
export const tunnelLamp = w => [setNow(C3.u, w, floorY() + 5, 'sea_lantern')];
/** Water poured from the rim at angle a (degrees). */
export function pour(a) {
  const t = a * Math.PI / 180;
  return [setNow(C3.u + Math.round(11 * Math.cos(t)), C3.w + Math.round(11 * Math.sin(t)), R.SW, 'water')];
}
/** A point in the shaft (radius, angle in degrees, height) in world coordinates (cell centres). */
export function polar(r, a, y) { const t = a * Math.PI / 180; return P(C3.u + 0.5 + r * Math.cos(t), C3.w + 0.5 + r * Math.sin(t), y); }
/** His way down: off the bridge, round the stair, across the floor to the door. Points {x, z}. */
export function stairPath() {
  const pts = [];
  for (let k = 0.4; k <= C3.STEPS + 0.6; k += 0.5) {
    const a = stepAng(k);
    const p = P(C3.u + 0.5 + 10.2 * Math.cos(a), C3.w + 0.5 + 10.2 * Math.sin(a), 0);
    pts.push({ x: p.x, z: p.z });
  }
  for (const [r, a] of [[8, 55], [8.6, 75], [9.6, 90]]) { const p = polar(r, a, 0); pts.push({ x: p.x, z: p.z }); }
  return pts;
}
void v;
