// EPISODE 1 — THE VALE
// Rook & Mara arrive in a quiet farming village. At dusk the Hollowed crawl out of the bog crypt and overrun the
// plaza; little Pip rings the old bell and the moss-covered statue — Bellwright — wakes and drives them off.
// In the quiet afterwards a hooded figure with ember eyes watches from the northern forest. Wolves howl.
// Rook runs after him into the dark — cliffhanger into Episode 2: Wolfsong.
import { cam } from '../engine/cams.js';
import { V } from '../engine/util.js';

const G = 21;
const gy = (x, z, up) => (X) => V(x, X.ground(x, z) + up, z);
const mid = (a, b, k = 0.5) => (X) => X.head(a).lerp(X.head(b), k);
const NW = [-8.5, -6], NORTH = [6, -33], CEN = [-3.0, -1.0];

export default {
  title: ['THE', 'VALE'], number: 1, duration: 106,
  sun: [[0, 14, 40], [4.59, 14, 40], [4.6, 28, 40], [33.5, 21, 40], [38, -9, 40], [38.01, -20, 205], [106, -22, 205]],
  windows: 34.6, lamps: 35.2, lampStagger: 0.22, exposure: 1.08, fogScale: 1.5,
  mist: [[0, 0.7], [4.59, 0.7], [4.6, 0.25], [38, 0.3], [38.01, 1.4], [42, 1.4], [52, 1.0], [106, 0.8]],
  mistCreep: [[0, 0], [42, 0], [52, 0.75], [80, 0.75], [92, 0.3]],
  bell: [[61.6, 66.6, 0.65]],
  millSpeed: 0.45,
  shake: [[68.9, 70.6, 0.03], [71.1, 71.9, 0.28], [72.2, 75, 0.025], [75.4, 76.0, 0.1], [64.8, 67.4, 0.025]],
  card: { t0: 100.4, t1: 104.2 },
  texts: [{ t0: 104.2, t1: 105.95, lines: ['NEXT EPISODE', 'WOLFSONG'], px: [8, 16], gap: 120, y: 0.22, gold: [false, true] }],
  cast: [
    // ---------------- the Lantern Man ----------------
    { id: 'lantern', type: 'villager', look: 'lantern', scale: 1.12, hold: 'lantern', at: [-36.2, -34.6], faceTo: [-33, -31], ops: [
      { act: [0, 4.6], name: 'lit' }, { act: [1.6, 4.6], name: 'lift', fin: 0.8 }, { hide: 4.6 },
      { show: 88.2, at: NORTH }, { face: 88.21, to: [6, 0], dur: 0.01 }, { act: [88.2, 106], name: 'lit', fin: 0.6 }, { act: [89.6, 93.6], name: 'lift', fin: 0.9 },
      { walk: [94.6, 98.2], to: [5.2, -39] }, { face: 98.6, to: [6, -10], dur: 1.2 } ] },
    { id: 'h0', type: 'hollow', at: [-38.3, -38.4], faceTo: [-35, -32], ops: [{ act: [2.6, 4.6], name: 'reach' }, { sfx: 3.0, type: 'groan', dur: 1.6, pitch: 0.85 }, { hide: 4.6 }] },

    // ---------------- Rook ----------------
    { id: 'rook', type: 'rook', at: [37.2, 2.2], faceTo: [20, 2.2], ops: [
      { walk: [9, 16.5], to: [27.0, 2.2] }, { emote: [9, 13.4], e: 'smile' }, { talk: [10.2, 11.8] }, { lookAt: [10.2, 12.2], to: 'mara' },
      { emote: [13.4, 16.5], e: 'grin' }, { act: [14.2, 15.6], name: 'point' }, { talk: [14.0, 15.0] }, { hide: 16.5 },
      { show: 16.6, at: [9.5, 1.4] }, { walk: [17, 21], to: [3.2, 1.4] }, { emote: [19.0, 20.8], e: 'surprise' }, { lookAt: [19.4, 25], to: 'pip' },
      { act: [21, 25], name: 'crouch' }, { emote: [20.8, 25], e: 'happy' }, { talk: [21.6, 23.0] },
      { lookAt: [25.4, 29], to: 'oswin' }, { emote: [25, 29.2], e: 'smile' },
      { walk: [29.2, 31.6], to: [-4.9, -0.4] }, { face: 31.7, to: 'golem' }, { act: [31.8, 33.6], name: 'look' }, { emote: [31.8, 33.6], e: 'awe' },
      // night
      { hide: 38 }, { show: 41.9, at: [-1.6, -0.6] }, { face: 41.95, to: NW, dur: 0.01 }, { emote: [43, 49.6], e: 'worry' }, { lookAt: [42.6, 49.6], to: NW },
      { hold: 49.8, item: 'torch' }, { sfx: 49.8, type: 'ignite' }, { emote: [49.6, 55.6], e: 'determined' },
      { act: [52.0, 52.9], name: 'swing' }, { knock: 55.7, dir: [0.15, 1], dist: 1.6 }, { act: [55.7, 56.9], name: 'stagger' }, { emote: [55.7, 57], e: 'fear' },
      { walk: [57, 59.6], to: [0.6, 3.0], back: true }, { emote: [57, 64], e: 'determined' }, { act: [57, 64], name: 'brace' },
      { emote: [64, 70], e: 'awe' }, { act: [65, 68], name: 'look' },
      { walk: [77, 79.4], to: [-1.0, -1.0] }, { face: 79.6, to: 'mara' }, { lookAt: [79.6, 84], to: 'mara' }, { emote: [77, 86], e: 'happy' }, { act: [80.6, 82.4], name: 'laugh' }, { talk: [80.8, 82.0] },
      { lookAt: [86, 94], to: NORTH }, { emote: [88.6, 91.4], e: 'surprise' }, { emote: [91.4, 106], e: 'determined' },
      { path: [94.6, 103], pts: [[3.0, -1.8], [6, -4], [6, -26]], run: true }, { hide: 104.6 } ] },

    // ---------------- Mara ----------------
    { id: 'mara', type: 'mara', hold: 'lantern', at: [37.9, 0.8], faceTo: [20, 0.8], ops: [
      { walk: [9, 16.5], to: [27.7, 0.8] }, { emote: [9, 13.6], e: 'determined' }, { lookAt: [11.8, 13.6], to: 'rook' }, { emote: [13.6, 16.5], e: 'smirk' },
      { talk: [15.0, 15.9], voice: 1.35 }, { act: [14.8, 15.8], name: 'shake' }, { hide: 16.5 },
      { show: 16.6, at: [10.0, 2.9] }, { walk: [17, 21], to: [3.6, 2.9] }, { emote: [20, 25], e: 'happy' }, { lookAt: [20, 25], to: 'pip' }, { talk: [23.2, 24.4], voice: 1.35 },
      { lookAt: [25, 27.5], to: 'oswin' }, { lookAt: [27.5, 29.5], to: 'golem' }, { emote: [27.6, 29.2], e: 'awe' },
      { walk: [29, 31.4], to: [-4.7, 1.9] }, { face: 31.6, to: 'golem' }, { act: [31.6, 33.6], name: 'look' }, { emote: [31.6, 33.6], e: 'awe' },
      // night
      { hide: 38 }, { show: 41.9, at: [-0.2, 0.6] }, { face: 41.95, to: NW, dur: 0.01 }, { emote: [42.6, 49.6], e: 'worry' },
      { act: [49.6, 106], name: 'lit', fin: 0.5 }, { emote: [49.6, 56], e: 'determined' }, { act: [50.6, 53.4], name: 'lift', fin: 0.5 },
      { walk: [57.2, 59.6], to: [2.0, 3.4], back: true }, { emote: [58.6, 61.6], e: 'shout' }, { talk: [58.8, 59.6], voice: 1.35, rate: 12 }, { lookAt: [58.4, 62], to: 'pip' },
      { emote: [64, 70], e: 'awe' }, { act: [65, 68], name: 'look' },
      { walk: [77.4, 79.6], to: [0.6, -0.8] }, { face: 79.8, to: 'rook' }, { emote: [79.6, 86], e: 'happy' }, { act: [81.2, 82.6], name: 'laugh' },
      { lookAt: [86, 96], to: NORTH }, { emote: [86, 96.4], e: 'worry' },
      { emote: [96.4, 98.8], e: 'shout' }, { talk: [96.6, 97.6], voice: 1.35, rate: 12 }, { act: [96.6, 98.4], name: 'point' },
      { walk: [98.4, 102.6], to: [6.0, -12.5], run: true }, { emote: [98.8, 106], e: 'fear' } ] },

    // ---------------- villagers ----------------
    { id: 'pip', type: 'villager', look: 'pip', scale: 0.72, voice: 1.8, at: [-5.0, 2.6], faceTo: [-7.5, 0.5], ops: [
      { face: 17.2, to: [3, 2] }, { path: [17.6, 19.6], pts: [[1.8, 2.2]], run: true }, { emote: [17, 25], e: 'happy' }, { act: [19.6, 21], name: 'cheer' }, { talk: [20, 21.4] },
      { lookAt: [21, 25], to: 'rook' }, { talk: [23.0, 24.0] }, { lookAt: [25, 29], to: 'oswin' },
      { path: [29.2, 31.0], pts: [[-3.6, 3.0]], run: true }, { face: 31.1, to: 'golem' }, { act: [31.2, 33.6], name: 'look' },
      // night
      { hide: 38 }, { show: 41.9, at: [-2.0, 2.2] }, { face: 41.95, to: NW, dur: 0.01 }, { emote: [43, 61], e: 'fear' }, { act: [44, 54], name: 'scared' }, { act: [54.2, 57], name: 'cower' },
      { walk: [57, 58.3], to: [-0.2, 4.0], back: true },
      { path: [58.4, 61.4], pts: [[3.4, 1.8], [5.0, -2.0], [4.4, -4.8], [1.6, -6.2]], run: true }, { face: 61.4, to: [1.3, -7.6], dur: 0.25 },
      { act: [61.6, 66.4], name: 'pull' }, { emote: [61, 67], e: 'determined' },
      { emote: [67, 76], e: 'fear' }, { act: [72.6, 76], name: 'cower' },
      { walk: [77, 78], to: [1.2, -4.6] }, { face: 78.1, to: 'golem' }, { act: [78.2, 81.4], name: 'cheer' }, { emote: [76.4, 90], e: 'happy' }, { talk: [78.4, 79.6] },
      { lookAt: [88, 96], to: NORTH }, { emote: [90, 106], e: 'worry' } ] },
    { id: 'oswin', type: 'villager', look: 'oswin', hold: 'staff', voice: 0.75, at: [-3.2, -2.4], faceTo: [3, 1.4], ops: [
      { walk: [24.6, 26.6], to: [0.4, 0.2] }, { emote: [25, 29.6], e: 'smile' }, { talk: [26.4, 28.6] }, { act: [27.8, 28.8], name: 'nod' }, { lookAt: [26.6, 29.4], to: 'rook' },
      { walk: [29.6, 31.8], to: [-2.6, 0.9] }, { face: 31.9, to: 'golem' }, { talk: [31.8, 33.4] },
      { hide: 38 }, { show: 41.9, at: [-2.8, 0.8] }, { face: 41.95, to: [2, 2], dur: 0.01 }, { face: 42.6, to: NW, dur: 0.8 }, { emote: [42.6, 54], e: 'worry' },
      { walk: [53.8, 54.3], to: [-3.2, 1.4] }, { act: [54.3, 56.4], name: 'brace' }, { emote: [54, 57], e: 'angry' },
      { walk: [57, 59.8], to: [-0.2, 4.8], back: true }, { emote: [60, 70], e: 'awe' },
      { walk: [77.6, 80], to: [-2.2, -0.4] }, { emote: [80, 84], e: 'happy' }, { act: [80.4, 81.6], name: 'nod' },
      { face: 84.4, to: NORTH, dur: 0.8 }, { emote: [84.2, 106], e: 'worry' }, { talk: [84.6, 87.0] }, { act: [85.2, 87.6], name: 'point' } ] },
    { id: 'tilda', type: 'villager', look: 'tilda', voice: 1.25, at: [3.0, -3.9], faceTo: [3, 5], ops: [
      { emote: [0, 34], e: 'smile' }, { act: [18, 22], name: 'hips' },
      { face: 42.2, to: [3, -14], dur: 0.6 }, { emote: [42.6, 64], e: 'fear' }, { act: [43, 44.6], name: 'scared' },
      { path: [44.6, 47.6], pts: [[4.8, -2.2], [4.0, 1.8], [1.6, 5.2]], run: true }, { face: 47.8, to: NW }, { act: [48, 64], name: 'cower' },
      { act: [78, 82], name: 'cheer' }, { emote: [76, 86], e: 'happy' } ] },
    { id: 'farmer', type: 'villager', look: 'farmer', hold: 'pitchfork', at: [3.4, 6.0], faceTo: [0, 0], ops: [
      { act: [50, 60], name: 'brace' }, { emote: [48, 64], e: 'determined' }, { act: [78, 82], name: 'cheer' }, { emote: [76, 86], e: 'happy' } ] },
    { id: 'hen1', type: 'chicken', at: [0.4, 3.6], faceTo: [3, 4], ops: [{ act: [0, 38], name: 'peck' }, { sfx: 22.4, type: 'cluck' }, { hide: 38 }] },
    { id: 'hen2', type: 'chicken', at: [1.2, 4.6], faceTo: [-2, 2], feathers: [176, 110, 60], ops: [{ act: [0, 26], name: 'peck' }, { walk: [26, 27.4], to: [0.2, 5.0] }, { act: [27.4, 38], name: 'peck' }, { hide: 38 }] },
    { id: 'hen3', type: 'chicken', at: [-0.6, 4.2], faceTo: [1, 0], ops: [{ act: [0, 38], name: 'peck' }, { hide: 38 }] },
    { id: 'sheep1', type: 'sheep', at: [5.8, 4.6], faceTo: [6, 2], ops: [{ act: [0, 38], name: 'graze' }, { sfx: 27.0, type: 'baa' }, { hide: 38 }] },

    // ---------------- the Hollowed leave the crypt (bog shot) ----------------
    { id: 'h1', type: 'hollow', at: [-38.3, -38.6], faceTo: [-36, -30], visible: false, ops: [{ show: 38 }, { walk: [38, 42.4], to: [-37.0, -33.6] }, { sfx: 39.0, type: 'groan', dur: 1.8, pitch: 0.9 }, { hide: 42.4 }] },
    { id: 'h2', type: 'hollow', at: [-35.4, -35.2], faceTo: [-33, -29], visible: false, ops: [{ show: 38 }, { walk: [38, 42.4], to: [-34.2, -30.8] }, { sfx: 40.4, type: 'groan', dur: 1.4, pitch: 1.15 }, { hide: 42.4 }] },
    { id: 'h3', type: 'hollow', at: [-41.2, -34.6], faceTo: [-38, -28], visible: false, ops: [{ show: 38 }, { walk: [38, 42.4], to: [-39.8, -31.0] }, { hide: 42.4 }] },
    { id: 'h4', type: 'hollow', at: [-32.6, -37.4], faceTo: [-31, -30], visible: false, ops: [{ show: 38 }, { walk: [38.4, 42.4], to: [-31.6, -33.8] }, { sfx: 38.6, type: 'groan', dur: 2.0, pitch: 0.8 }, { hide: 42.4 }] },

    // ---------------- the Hollowed in the village ----------------
    { id: 'hA', type: 'hollow', at: [-12.5, -7.8], visible: false, faceTo: [-3, -2], ops: [
      { show: 45.6 }, { walk: [45.6, 51.8], to: [-3.8, -2.6] }, { sfx: 46.4, type: 'groan', dur: 1.8, pitch: 0.95 }, { act: [51.8, 52.4], name: 'lunge' },
      { knock: 52.6, dir: [-0.8, -0.6], dist: 2.0 }, { act: [52.6, 54], name: 'stagger' }, { walk: [54.4, 60.5], to: [-3.4, -0.6] }, { act: [60.5, 71], name: 'reach' },
      { sfx: 62.4, type: 'groan', dur: 1.5, pitch: 1.05 }, { knock: 71.15, dir: [-0.7, 0.7], dist: 2.4 }, { die: 71.5 } ] },
    { id: 'hB', type: 'hollow', at: [5, -12.5], visible: false, faceTo: [1, -3], ops: [
      { show: 45.8 }, { walk: [45.8, 50.6], to: [1.0, -3.2] }, { act: [50.9, 53], name: 'stagger' }, { knock: 51.1, dir: [0.3, -1], dist: 1.4 }, { sfx: 51.2, type: 'groan', dur: 1.0, pitch: 1.3 },
      { walk: [53.6, 60.5], to: [0.8, -1.2] }, { act: [60.5, 72], name: 'reach' }, { face: 72.4, to: [5, -13] }, { walk: [72.6, 76], to: [5, -12.5], run: true }, { hide: 76.2 },
      { show: 88.2, at: [7.6, -25] }, { walk: [88.2, 94], to: [9.4, -35.5] }, { hide: 94.3 } ] },
    { id: 'hC', type: 'hollow', at: [-12.8, -8.8], visible: false, faceTo: [-4, 0], ops: [
      { show: 47 }, { walk: [47, 54.2], to: [-4.4, 0.2] }, { act: [54.2, 54.8], name: 'lunge' }, { sfx: 54.2, type: 'groan', dur: 1.2, pitch: 1.2 },
      { walk: [56, 60.5], to: [-4.4, 0.6] }, { act: [60.5, 71], name: 'reach' }, { knock: 71.15, dir: [-0.85, 0.5], dist: 2.6 }, { die: 71.6 } ] },
    { id: 'hD', type: 'hollow', at: [5, -12.5], visible: false, faceTo: [0, -2], ops: [
      { show: 48 }, { walk: [48, 55.2], to: [-0.2, -2.4] }, { act: [55.2, 55.8], name: 'lunge' }, { sfx: 55.2, type: 'groan', dur: 1.0, pitch: 0.9 },
      { walk: [56.2, 60.5], to: [-0.8, -1.2] }, { act: [60.5, 71], name: 'reach' }, { knock: 71.15, dir: [0.95, -0.3], dist: 2.2 }, { die: 71.7 } ] },
    { id: 'hE', type: 'hollow', at: [-12.8, -8.0], visible: false, faceTo: [-2, -2], ops: [
      { show: 49.5 }, { walk: [49.5, 60.5], to: [-2.2, -1.8] }, { act: [60.5, 71], name: 'reach' }, { sfx: 58.0, type: 'groan', dur: 1.6, pitch: 0.75 },
      { knock: 71.15, dir: [0.6, -0.8], dist: 2.0 }, { die: 71.6 } ] },
    { id: 'hF', type: 'hollow', at: [5, -12.5], visible: false, faceTo: [3, -4], ops: [
      { show: 52 }, { walk: [52, 61], to: [2.8, -3.6] }, { walk: [61.6, 66.8], to: [2.4, -5.2] }, { act: [66.8, 75.5], name: 'reach' }, { sfx: 63.0, type: 'groan', dur: 1.6, pitch: 1.0 },
      { knock: 75.5, dir: [0.9, -0.45], dist: 3.4 }, { die: 76.0 } ] },

    // ---------------- Bellwright ----------------
    { id: 'golem', type: 'bellwright', at: [-7.5, 0.5], faceTo: [0, 0.5], ops: [
      { act: [0, 67.4], name: 'kneel', fout: 2.6 }, { act: [64.2, 106], name: 'eyes', fin: 0.7 }, { act: [64.8, 106], name: 'rise' }, { act: [61.6, 106], name: 'ring', fin: 1.0 },
      { sfx: 64.2, type: 'ignite' }, { sfx: 64.8, t1: 67.2, type: 'rumble' },
      { act: [67.4, 68.8], name: 'roar' }, { sfx: 67.4, t1: 68.8, type: 'roar' },
      { walk: [68.9, 70.6], to: [-5.6, -0.8] }, { act: [70.4, 72], name: 'smash' }, { sfx: 71.13, type: 'slam' },
      { walk: [72.2, 75], to: [0, -3.8] }, { act: [74.9, 76.4], name: 'swipe' }, { sfx: 75.4, type: 'whoosh' },
      { lookAt: [77, 86], to: 'pip', pitch: 0.45 }, { act: [78.8, 80.4], name: 'nod' }, { lookAt: [95, 106], to: 'rook' }, { act: [96, 98], name: 'flare' } ] },
  ],
  shots: [
    // ===== ACT 1 — the Vale =====
    // cold open: a hooded figure with a lantern at the crypt; pale eyes open in the dark behind him
    { t: [0, 4.6], shadow: 20, cam: cam.track(gy(-31.4, -28.6, 0.9), gy(-32.2, -29.6, 0.9), (X) => X.head('lantern').lerp(V(-38.3, X.ground(-38.3, -38.4) + 1.6, -38.4), 0.4), { fov: 46, hand: 1.3 }) },
    // golden-hour drone over the fields and the village
    { t: [4.6, 9], shadow: 70, cam: cam.dolly([36, 58, 66], [22, 42, 42], [-6, 24, 4], [-8, 23, 0], { fov: 50, ease: 'out' }) },
    // Rook & Mara on the bridge — profile tracking
    { t: [9, 13.4], shadow: 12, cam: cam.rel('rook', { back: -3.8, back0: -3.2, side: -3.4, up: 1.25, look: (X) => mid('rook', 'mara', 0.5)(X).add(V(0, -0.3, 0)), fov: 40 }) },
    // front walking two-shot: Rook points at the village, Mara shakes her head
    { t: [13.4, 16.5], shadow: 12, cam: cam.rel('rook', { back: -4.4, back0: -5.0, side: -1.4, up: 1.55, look: (X) => mid('rook', 'mara', 0.5)(X).add(V(0, -0.25, 0)), fov: 40, hand: 1.5 }) },
    // the plaza: Pip sprints to meet the strangers
    { t: [16.5, 21], shadow: 16, cam: cam.rel('pip', { back: 3.8, back0: 3.2, up: 1.6, side: 0.9, look: (X) => mid('rook', 'mara')(X).add(V(0, -0.5, 0)), fov: 46 }) },
    // Rook crouches to Pip's height
    { t: [21, 25], shadow: 10, cam: cam.track([2.6, G + 1.0, 6.4], [2.5, G + 0.95, 6.1], (X) => mid('rook', 'pip', 0.5)(X).add(V(0, -0.15, 0)), { fov: 50 }) },
    // the elder arrives and tells them about the old stone guardian
    { t: [25, 29], shadow: 12, cam: cam.rel('oswin', { back: 2.0, side: -0.6, up: 1.75, look: mid('rook', 'mara'), fov: 40 }) },
    // they walk to the statue and look up
    { t: [29, 33.5], shadow: 14, cam: cam.rel('mara', { back: 2.6, back0: 3.4, side: 0.8, up: 1.4, look: 'golem:head', fov: 44 }) },
    // dusk timelapse — lamps light one after another
    { t: [33.5, 38], shadow: 40, cam: cam.dolly([-12, G + 8, -9.6], [-10.5, G + 7, -8.6], [4, G + 1, 4], [4, G + 1.5, 4], { fov: 52 }) },
    // ===== ACT 2 — the Hollowed =====
    { t: [38, 42.4], shadow: 20, cam: cam.track(gy(-34.0, -27.6, 0.75), gy(-34.6, -28.6, 0.8), 'h1:head', { fov: 44, lookUp: -0.2, hand: 1.3 }) },
    // Tilda turns: mist is rolling into the plaza
    { t: [42.4, 45.6], shadow: 10, cam: cam.rel('tilda', { back: -2.6, side: 0.7, up: 1.6, lookUp: 1.5, fov: 42 }) },
    // shapes in the mist between the houses
    { t: [45.6, 49.6], shadow: 16, cam: cam.track(gy(-9.6, -2.4, 0.9), gy(-9.8, -2.6, 0.85), 'hA:head', { fov: 42, lookUp: -0.25, hand: 1.3 }) },
    // Mara lights her lantern; Rook grabs a torch
    { t: [49.6, 52], shadow: 10, cam: cam.rel('mara', { back: -3.6, side: -2.0, up: 1.6, lookUp: 1.4, fov: 44 }) },
    // the fight: torch swing, lantern light drives them back
    { t: [52, 55.2], shadow: 18, cam: cam.track([2.2, G + 2.4, 3.8], [1.6, G + 2.2, 3.2], (X) => mid('rook', 'mara', 0.5)(X).add(V(-1.2, -0.6, -1.4)), { fov: 50, hand: 1.6 }) },
    // Rook is thrown back; the elder shields Pip
    { t: [55.2, 58.4], shadow: 12, cam: cam.rel('rook', { back: -3.0, side: 1.4, up: 1.4, lookUp: 1.1, fov: 46, hand: 1.6 }) },
    // Pip breaks away and sprints for the bell
    { t: [58.4, 61.4], shadow: 12, cam: cam.rel('pip', { back: 3.0, up: 1.7, lookUp: 0.6, ahead: 3, fov: 52, hand: 1.6 }) },
    // the rope, the bell
    { t: [61.4, 64.2], shadow: 14, cam: cam.track([5.2, G + 1.0, -3.0], [4.9, G + 1.0, -3.3], [1.0, G + 2.6, -7.0], { fov: 50 }) },
    // ===== ACT 3 — Bellwright =====
    { t: [64.2, 68.8], shadow: 14, cam: cam.track([-1.0, G + 0.6, 3.6], [-1.8, G + 0.55, 3.0], 'golem:head', { fov: 46, lookUp: -0.5, ease: 'out' }) },
    // it strides at them — low, behind the Hollowed
    { t: [68.8, 70.5], shadow: 16, cam: cam.track(gy(-0.8, -3.4, 0.5), gy(-1.0, -3.2, 0.5), 'golem:head', { fov: 54, lookUp: -0.4 }) },
    // the smash
    { t: [70.5, 73.4], shadow: 18, cam: cam.track([-0.6, G + 1.4, 4.2], [-0.4, G + 1.5, 4.6], 'golem:head', { fov: 60, lookUp: -1.5 }) },
    // the last one goes for Pip — Bellwright swats it away
    { t: [73.4, 76.6], shadow: 14, cam: cam.track([-5.0, G + 1.6, -3.4], [-5.3, G + 1.6, -3.2], [1.4, G + 1.8, -5.4], { fov: 56 }) },
    // Pip cheers; the guardian looks down and nods
    { t: [76.6, 80.4], shadow: 12, cam: cam.track([-0.8, G + 1.0, -8.4], [-0.9, G + 1.0, -8.6], mid('pip', 'golem', 0.4), { fov: 60 }) },
    // relief: Rook laughs, Mara stares up in awe
    { t: [80.4, 84.2], shadow: 10, cam: cam.track([-0.6, G + 1.6, 4.6], [-0.5, G + 1.55, 4.2], mid('rook', 'mara'), { fov: 44 }) },
    // the elder: "They were called."
    { t: [84.2, 88.2], shadow: 10, cam: cam.rel('oswin', { back: -2.6, side: -0.8, up: 1.6, lookUp: 1.55, fov: 40 }) },
    // the reveal — a figure with a lantern at the edge of the northern forest; a Hollowed slinks past him
    { t: [88.2, 94.4], shadow: 20, cam: cam.track([6.4, G + 1.7, 0.6], [6.4, G + 1.72, 0.0], 'lantern:head', { fov: 14, lookUp: -0.6 }) },
    // Rook decides
    { t: [94.4, 96.4], shadow: 10, cam: cam.rel('rook', { back: -3.0, side: 0.6, up: 1.5, lookUp: 1.5, fov: 42 }) },
    // Mara: "Rook — wait!"
    { t: [96.4, 99.8], shadow: 10, cam: cam.rel('mara', { back: -1.9, side: 0.3, up: 1.7, lookUp: 1.6, fov: 38 }) },
    // the torch dwindles into the dark; ember eyes wait in the trees
    { t: [99.8, 106], shadow: 18, cam: cam.dolly([5.5, G + 1.6, 0.8], [5.5, G + 1.75, -0.6], [5.8, G + 1.4, -36], [5.6, G + 1.6, -36], { fov: 34 }) },
  ],
  music: [
    { t: [0, 4.8], mood: 'eerie', i: 0.7 }, { t: [4.6, 33.6], mood: 'pastoral', i: 0.9 }, { t: [33.5, 38.2], mood: 'dusk', i: 0.6 },
    { t: 38, mood: 'hit' }, { t: [38, 49.8], mood: 'eerie', i: 1.0 }, { t: [46, 49.6], mood: 'riser' }, { t: [49.6, 61.6], mood: 'action', i: 0.85 },
    { t: [58.6, 61.4], mood: 'riser' }, { t: 61.4, mood: 'stinger', i: 0.9 }, { t: [61.6, 68.9], mood: 'tension', i: 0.6 }, { t: 64.2, mood: 'hit' },
    { t: [68.8, 76.6], mood: 'action', i: 1.0 }, { t: [76.4, 86.2], mood: 'hero' }, { t: [86, 94.6], mood: 'eerie', i: 0.85 }, { t: 88.4, mood: 'stinger', i: 0.9 },
    { t: [94.4, 100.6], mood: 'tension', i: 0.75 }, { t: [100.4, 106], mood: 'dawn', final: true },
  ],
  sfx: [
    { t: 89.4, type: 'howl', gain: 0.8, pan: -0.4 }, { t: 91.2, type: 'howl', gain: 0.6, pan: 0.5, pitch: 1.12 }, { t: 92.6, type: 'howl', gain: 0.5, pan: 0.1, pitch: 0.92 },
    { t: 101.6, type: 'howl', gain: 0.9, pan: 0.2 }, { t: 100.3, type: 'whoosh_title' },
  ],
};
