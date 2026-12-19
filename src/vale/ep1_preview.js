// EPISODE 1 — THE VALE · preview montage (design / world / animation / quality review)
import { cam } from '../engine/cams.js';
import { V } from '../engine/util.js';

const G = 21; // walk surface in the village
const gy = (x, z, up) => (X) => V(x, X.ground(x, z) + up, z);
const mid = (a, b, k = 0.5) => (X) => X.head(a).lerp(X.head(b), k);

export default {
  title: ['THE', 'VALE'], number: 1, duration: 22,
  sun: [[0, 26, 40], [4.19, 25, 40], [4.2, 22, 200], [7.99, 21, 200], [8, 20, 40], [11.95, 19, 40], [12, -20, 205], [22, -22, 205]],
  windows: 0, lamps: 11.95, lampStagger: 0, exposure: 1.08, fogScale: 1.5,
  mist: [[0, 0.3], [11.95, 0.3], [12, 1.4], [16, 1.4], [16.05, 0.5]],
  bell: [[15.0, 20.5, 0.65]],
  millSpeed: 0.45,
  card: { t0: 19.0, t1: 21.8 },
  cast: [
    // ---- the explorers arrive over the bridge ----
    { id: 'rook', type: 'rook', at: [37.2, 2.2], faceTo: [20, 2.2], ops: [
      { walk: [4.2, 8.4], to: [31.2, 2.2] }, { emote: [4.2, 6.2], e: 'smile' }, { talk: [5.0, 6.4], voice: 1.0 },
      { lookAt: [5.0, 6.6], to: 'mara' }, { emote: [6.2, 8.4], e: 'grin' }, { act: [6.5, 7.9], name: 'point' }, { hide: 8.4 } ] },
    { id: 'mara', type: 'mara', hold: 'lantern', at: [37.9, 0.8], faceTo: [20, 0.8], ops: [
      { walk: [4.2, 8.4], to: [31.9, 0.8] }, { emote: [4.2, 6.4], e: 'determined' }, { lookAt: [5.6, 7.2], to: 'rook' }, { emote: [6.4, 8.4], e: 'smirk' },
      { talk: [6.9, 7.8], voice: 1.35 }, { act: [6.6, 7.6], name: 'shake' }, { hide: 8.4 } ] },
    // ---- village life ----
    { id: 'pip', type: 'villager', look: 'pip', scale: 0.72, voice: 1.8, at: [0.6, 3.6], visible: false, ops: [
      { show: 8 }, { path: [8.2, 10.6], pts: [[-1.4, 2.0], [-4.4, 0.0]], run: true }, { face: 10.5, to: 'golem' }, { act: [10.6, 12], name: 'look' }, { emote: [8, 12], e: 'happy' }, { talk: [9.6, 10.6] }, { hide: 12 } ] },
    { id: 'oswin', type: 'villager', look: 'oswin', hold: 'staff', voice: 0.75, at: [-2.0, -0.4], faceTo: [3, 1.5], visible: false, ops: [
      { show: 8 }, { lookAt: [8.2, 12], to: 'pip' }, { emote: [8, 12], e: 'smile' }, { act: [9.6, 11], name: 'nod' }, { talk: [10.2, 11.2] }, { hide: 12 } ] },
    { id: 'tilda', type: 'villager', look: 'tilda', voice: 1.25, at: [-3.0, 2.6], faceTo: [-2.0, -0.4], visible: false, ops: [
      { show: 8 }, { act: [8, 12], name: 'hips' }, { emote: [8, 12], e: 'happy' }, { act: [9.2, 10.6], name: 'laugh' }, { talk: [9.0, 9.9] }, { hide: 12 } ] },
    { id: 'farmer', type: 'villager', look: 'farmer', hold: 'pitchfork', voice: 0.9, at: [-1.0, -6.0], visible: false, ops: [
      { show: 8 }, { walk: [8, 12], to: [-6.5, -4.5] }, { hide: 12 } ] },
    { id: 'hen1', type: 'chicken', at: [1.3, 1.4], faceTo: [3, 4], visible: false, ops: [{ show: 8 }, { act: [8, 12], name: 'peck' }, { hide: 12 }, { sfx: 9.3, type: 'cluck' }] },
    { id: 'hen2', type: 'chicken', at: [0.5, 2.2], faceTo: [-2, 2], feathers: [176, 110, 60], visible: false, ops: [{ show: 8 }, { act: [8, 9.6], name: 'peck' }, { walk: [9.6, 10.6], to: [-0.2, 1.8] }, { act: [10.6, 12], name: 'peck' }, { hide: 12 }] },
    { id: 'hen3', type: 'chicken', at: [0.1, 1.0], faceTo: [1, 0], visible: false, ops: [{ show: 8 }, { act: [8.5, 12], name: 'peck' }, { hide: 12 }] },
    { id: 'sheep1', type: 'sheep', at: [-0.9, -0.4], faceTo: [6, 2], visible: false, ops: [{ show: 8 }, { act: [8, 12], name: 'graze' }, { hide: 12 }, { sfx: 10.8, type: 'baa' }] },
    // ---- the Hollowed leave the crypt ----
    { id: 'h1', type: 'hollow', at: [-38.3, -38.6], faceTo: [-36, -30], visible: false, ops: [{ show: 12 }, { walk: [12, 16], to: [-37.0, -33.8] }, { sfx: 13.0, type: 'groan', dur: 1.8, pitch: 0.9 }, { hide: 16 }] },
    { id: 'h2', type: 'hollow', at: [-35.4, -35.2], faceTo: [-33, -29], visible: false, ops: [{ show: 12 }, { walk: [12, 16], to: [-34.2, -31.0] }, { sfx: 14.4, type: 'groan', dur: 1.4, pitch: 1.15 }, { hide: 16 }] },
    { id: 'h3', type: 'hollow', at: [-41.2, -34.6], faceTo: [-38, -28], visible: false, ops: [{ show: 12 }, { walk: [12, 16], to: [-39.8, -31.2] }, { hide: 16 }] },
    { id: 'h4', type: 'hollow', at: [-32.6, -37.4], faceTo: [-31, -30], visible: false, ops: [{ show: 12 }, { walk: [12.4, 16], to: [-31.6, -34.0] }, { sfx: 12.6, type: 'groan', dur: 2.0, pitch: 0.8 }, { hide: 16 }] },
    // ---- Bellwright wakes ----
    { id: 'golem', type: 'bellwright', at: [-7.5, 0.5], faceTo: [0, 0.5], ops: [
      { act: [0, 17.4], name: 'kneel', fout: 2.6 }, { act: [16.4, 22], name: 'eyes', fin: 0.7 }, { act: [17.2, 22], name: 'rise' }, { act: [15.2, 22], name: 'ring', fin: 1.0 },
      { act: [20.0, 22], name: 'look' }, { sfx: 16.4, type: 'ignite' }, { sfx: 17.2, t1: 19.6, type: 'rumble' } ] },
  ],
  shots: [
    // 1. golden-hour drone over the fields towards the village, windmill turning, smoke rising
    { t: [0, 4.2], shadow: 70, cam: cam.dolly([36, 58, 66], [22, 42, 42], [-6, 24, 4], [-8, 23, 0], { fov: 50, ease: 'out' }) },
    // 2. Rook & Mara cross the bridge, talking (camera walks backwards ahead of them)
    { t: [4.2, 8], shadow: 12, cam: cam.rel('rook', { back: -4.6, back0: -5.4, side: 0.75, up: 1.55, look: (X) => mid('rook', 'mara', 0.5)(X).add(V(0, -0.25, 0)), fov: 40, hand: 1.5 }) },
    // 3. the plaza: Pip runs past the dormant guardian, the elder nods, Tilda laughs at her stall
    { t: [8, 12], shadow: 18, cam: cam.dolly([3.2, G + 1.75, 2.0], [2.5, G + 1.55, 1.7], [-7.0, G + 1.3, 0.5], [-7.0, G + 1.15, 0.6], { fov: 50 }) },
    // 4. night — the Hollowed shamble out of the crypt and the bog mist, eyes glowing
    { t: [12, 16], shadow: 20, cam: cam.track(gy(-34.0, -27.6, 0.75), gy(-34.6, -28.6, 0.8), 'h1:head', { fov: 44, lookUp: -0.2, hand: 1.3 }) },
    // 5. the bell tolls; Bellwright's eyes ignite and the guardian rises
    { t: [16, 22], shadow: 14, cam: cam.track([-1.0, G + 0.6, 3.6], [-1.8, G + 0.55, 3.0], 'golem:head', { fov: 46, lookUp: -0.5, ease: 'out' }) },
  ],
  music: [
    { t: [0, 12.2], mood: 'pastoral', i: 0.9 }, { t: 12, mood: 'hit' }, { t: [12, 16.4], mood: 'eerie', i: 0.9 }, { t: [14.4, 16.4], mood: 'riser' },
    { t: 16.4, mood: 'stinger', i: 0.9 }, { t: [16.6, 22], mood: 'hero' },
  ],
  sfx: [{ t: 19.0, type: 'whoosh_title' }],
};
