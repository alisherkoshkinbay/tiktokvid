// EPISODE 2 — WOLFSONG
// Straight on from Episode 1: Rook runs into the northern forest after the Lantern Man, Mara on his heels. Ember
// footprints lead deeper in; a pack of wolves closes around them — then turns on the Hollowed that ambush the pair.
// The white alpha accepts Mara's hand and leads them to the Howling Stones, where the Lantern Man kindles the runes
// and walks into a cave in the crag. The pack sings. Inside the cave, something enormous turns its blind face
// toward their footsteps — cliffhanger into Episode 3: The Deep.
import { cam } from '../engine/cams.js';
import { V } from '../engine/util.js';

const gy = (x, z, up) => (X) => V(x, X.ground(x, z) + up, z);
const mid = (a, b, k = 0.5) => (X) => X.head(a).lerp(X.head(b), k);
const low = (f, dy) => (X) => f(X).add(V(0, dy, 0));
const FY = 23; // cave floor walk surface
const CEN = [6.5, -51.5];   // where the pack surrounds them on the trail
const SW = [1.2, -50.4];    // the dark the Hollowed come from
const NORTH = [6.0, -80];   // the cave mouth
const RUNE_T = 87.8, RUNE_S = 0.3;

export default {
  title: ['WOLF', 'SONG'], number: 2, duration: 109.4,
  sun: [[0, -14, 100], [109.4, -14, 100]],          // moon high in the north over the crag
  windows: 0, lamps: 0, exposure: 1.3, fogScale: 1.25, fovScale: 1.3,
  mist: [[0, 0.3]], forestMist: [[0, 0.9], [38, 1.1], [52, 1.2], [86, 0.8], [109.4, 0.7]],
  prints: [[23.4, 41]],
  runes: { t: RUNE_T, stagger: RUNE_S },
  shake: [[55.0, 55.6, 0.06], [63.7, 64.2, 0.05], [64.95, 65.5, 0.07], [90.6, 92.2, 0.03], [103.0, 106.5, 0.018]],
  card: { t0: 104.2, t1: 107.7 },
  texts: [{ t0: 107.7, t1: 109.35, lines: ['NEXT EPISODE', 'THE DEEP'], px: [8, 16], gap: 120, y: 0.22, gold: [false, true] }],
  cast: [
    // ---------------- Rook ----------------
    { id: 'rook', type: 'rook', hold: 'torch', at: [5.6, -33], faceTo: [5.4, -40], ops: [
      { path: [5.2, 10.6], pts: [[5.4, -38.5], [5.0, -42], [4.6, -45.2], [5.8, -48.5]], run: true }, { emote: [5.2, 14.6], e: 'determined' },
      { act: [10.8, 13.6], name: 'point' }, { act: [11.0, 13.8], name: 'look' }, { lookAt: [11.0, 14.4], to: 'lantern' },
      { face: 15.2, to: 'mara', dur: 0.6 }, { lookAt: [15.4, 21.6], to: 'mara' }, { emote: [14.6, 18.4], e: 'determined' }, { talk: [16.0, 17.6] }, { act: [16.4, 17.8], name: 'point' },
      { act: [18.9, 19.8], name: 'shake' }, { emote: [18.4, 20.4], e: 'worry' }, { emote: [20.4, 22.6], e: 'grin' },
      { path: [22.0, 28.6], pts: [[6.3, -49.6], [6.6, -51.2]] }, { emote: [22.6, 29.4], e: 'determined' },
      { act: [29.2, 33.6], name: 'kneel', fin: 0.5, fout: 0.6 }, { act: [29.8, 32.2], name: 'reach' }, { emote: [29.4, 31.6], e: 'surprise' }, { emote: [31.6, 34], e: 'determined' },
      { lookAt: [33.8, 36.2], to: 'mara' },
      // the pack
      { face: 38.6, to: [2.2, -51.6], dur: 0.5 }, { emote: [38.4, 46], e: 'fear' }, { act: [41.4, 42.3], name: 'swing' }, { act: [42.3, 46], name: 'point' },
      { walk: [42.6, 44.0], to: [6.0, -51.4], back: true }, { lookAt: [46.2, 50.6], to: 'alpha' }, { emote: [46, 50.6], e: 'awe' },
      { face: 52.2, to: 'hA', dur: 0.5 }, { emote: [50.6, 55], e: 'fear' }, { act: [52.6, 55], name: 'point' },
      { knock: 55.05, dir: [0.95, -0.3], dist: 1.1 }, { act: [55.05, 56.3], name: 'stagger' }, { act: [55.25, 109.4], name: 'douse', fin: 0.5 }, { sfx: 55.25, type: 'torch_out' },
      { act: [56.3, 64.2], name: 'kneel', fin: 0.4, fout: 0.8 }, { emote: [55, 60], e: 'fear' }, { emote: [60, 68], e: 'awe' }, { lookAt: [58.4, 63.6], to: 'alpha' },
      // the bond
      { face: 68.4, to: 'alpha', dur: 0.6 }, { act: [68.6, 71.2], name: 'brace' }, { emote: [68, 71.6], e: 'worry' }, { lookAt: [71.6, 77], to: 'mara' }, { emote: [71.6, 76.4], e: 'awe' },
      { emote: [76.4, 80], e: 'grin' }, { act: [77.8, 79.2], name: 'laugh' }, { talk: [77.9, 78.8] },
      { path: [80.6, 86], pts: [[6.6, -53.4], [6.2, -55.5], [5.7, -56.6]] },
      // the Howling Stones
      { lookAt: [86, 95.2], to: 'lantern' }, { emote: [86, 95.2], e: 'awe' }, { talk: [93.0, 93.9] }, { act: [93.2, 94.6], name: 'point' },
      { path: [95.6, 100.6], pts: [[5.0, -60.6], [4.4, -64.6], [5.2, -69.5], [5.8, -78.8]], run: true }, { emote: [95.2, 109.4], e: 'determined' },
      { walk: [101.8, 104.4], to: [5.5, -84.2] }, { lookAt: [103.6, 109.4], to: 'lis', pitch: -0.25 }, { emote: [104, 109.4], e: 'fear' } ] },

    // ---------------- Mara ----------------
    { id: 'mara', type: 'mara', hold: 'lantern', at: [5.8, -27], faceTo: [5.6, -33], ops: [
      { act: [0, 109.4], name: 'lit' },
      { path: [5.2, 15.4], pts: [[5.6, -33], [5.4, -38.5], [5.0, -42], [4.6, -45.2], [5.0, -47.0]], run: true }, { emote: [5.2, 15.2], e: 'shout' }, { talk: [6.2, 7.2], voice: 1.35, rate: 12 },
      { face: 15.2, to: 'rook', dur: 0.4 }, { act: [15.2, 16.4], name: 'reach' }, { emote: [15.2, 19.8], e: 'angry' }, { talk: [15.5, 16.3], voice: 1.35 }, { lookAt: [15.4, 21.4], to: 'rook' },
      { talk: [18.4, 19.7], voice: 1.35 }, { act: [18.6, 19.8], name: 'pointL' }, { emote: [19.8, 21.0], e: 'sad' }, { act: [20.4, 21.2], name: 'nod' }, { emote: [21.0, 23], e: 'smirk' },
      { path: [22.2, 28.8], pts: [[5.9, -49.6], [6.0, -50.4]] }, { emote: [23, 34], e: 'worry' }, { act: [30.2, 33.6], name: 'look' }, { act: [29.6, 34.4], name: 'lift', fin: 0.6 },
      { face: 34.0, to: [1.8, -51.4], dur: 1.0 }, { lookAt: [34.2, 38.2], to: [1.4, -52.2] }, { emote: [34, 37.4], e: 'worry' }, { emote: [37.4, 46], e: 'fear' },
      { walk: [39.0, 40.4], to: [7.2, -51.0], back: true }, { act: [40.0, 46], name: 'lift', fin: 0.4 }, { face: 43.2, to: [10, -52], dur: 0.7 },
      { lookAt: [46.2, 50.4], to: 'alpha' }, { emote: [46, 50.4], e: 'awe' }, { emote: [50.4, 52], e: 'surprise' }, { lookAt: [50.6, 53.2], to: SW },
      { emote: [52, 62], e: 'fear' }, { talk: [55.3, 56.2], voice: 1.35, rate: 12 }, { emote: [55.2, 56.4], e: 'shout' },
      { walk: [56.8, 58.0], to: [8.2, -51.6], back: true }, { act: [58, 64.6], name: 'lift', fin: 0.4 },
      { walk: [62.2, 63.6], to: [8.8, -52.0], back: true }, { act: [63.4, 64.8], name: 'cower' }, { emote: [62, 65], e: 'fear' }, { emote: [65, 69], e: 'awe' },
      // the bond
      { face: 68.6, to: 'alpha', dur: 0.8 }, { act: [69.6, 70.4], name: 'shake' }, { lookAt: [69.4, 70.6], to: 'rook' },
      { act: [71.0, 79], name: 'kneel', fin: 0.6, fout: 0.7 }, { act: [71.8, 76.4], name: 'reach', fin: 0.5 }, { emote: [70.6, 73.6], e: 'awe' }, { emote: [73.6, 80], e: 'happy' }, { talk: [72.2, 73.0], voice: 1.25, rate: 6 },
      { lookAt: [71, 79], to: 'alpha', pitch: 0.2 },
      { path: [81.0, 86.4], pts: [[7.4, -54.2], [6.9, -55.8], [7.1, -56.8]] },
      // the Howling Stones
      { lookAt: [86, 92.4], to: 'lantern' }, { emote: [86, 92.4], e: 'fear' }, { lookAt: [92.4, 95], to: 'rook' }, { emote: [92.4, 95], e: 'worry' }, { talk: [92.6, 93.4], voice: 1.35 },
      { path: [96.2, 101.2], pts: [[6.8, -60.4], [5.0, -64.6], [5.8, -69.5], [6.6, -78.6]], run: true }, { emote: [95, 109.4], e: 'determined' },
      { walk: [101.8, 104.4], to: [6.7, -84.0] }, { act: [102.6, 109.4], name: 'lift', fin: 0.8 }, { lookAt: [103.6, 109.4], to: 'lis', pitch: -0.25 }, { emote: [104, 109.4], e: 'fear' } ] },

    // ---------------- the Lantern Man ----------------
    { id: 'lantern', type: 'villager', look: 'lantern', scale: 1.12, hold: 'lantern', at: [6.4, -57.4], faceTo: [5.8, -48], visible: false, ops: [
      { act: [0, 109.4], name: 'lit' }, { show: 10.4 }, { face: 13.2, to: [6.5, -64], dur: 0.8 }, { walk: [13.6, 16.6], to: [6.6, -61.6] }, { hide: 16.6 },
      { show: 84, at: [6.4, -61.7] }, { face: 84.01, to: NORTH, dur: 0.01 }, { act: [87.4, 91.4], name: 'lift', fin: 0.8 },
      { face: 90.2, to: 'rook', dur: 0.9 }, { lookAt: [90.6, 92.4], to: 'rook' },
      { path: [92.6, 98.6], pts: [[6.9, -65.8], [6.4, -72], [6.0, -79.4], [6.0, -82.4]] }, { hide: 98.7 } ] },

    // ---------------- the pack ----------------
    { id: 'alpha', type: 'wolf', coat: 'alpha', scale: 1.3, at: [10, -48], faceTo: [6, -46], ops: [
      { act: [2.6, 5.2], name: 'howl', fin: 0.5 }, { sfx: 2.9, type: 'howl', pitch: 0.92 }, { hide: 5.2 },
      { show: 46.0, at: [10, -48] }, { face: 46.01, to: CEN, dur: 0.01 }, { act: [46.4, 50.2], name: 'growl' }, { sfx: 46.6, type: 'snarl', dur: 2.2, pitch: 0.75 },
      { act: [50.2, 52.6], name: 'alert' }, { lookAt: [50.4, 57.6], to: SW }, { face: 52.6, to: [4.6, -52], dur: 0.6 },
      { act: [58.0, 59.8], name: 'howl', fin: 0.3 }, { sfx: 58.2, type: 'howl', pitch: 1.0 },
      { act: [63.0, 63.75], name: 'pounce' }, { walk: [63.0, 63.75], to: [8.2, -51.6], run: true }, { sfx: 63.0, type: 'pounce' },
      { face: 63.8, to: 'hC', dur: 0.3 }, { act: [64.3, 65.05], name: 'pounce' }, { walk: [64.3, 65.05], to: [7.6, -53.6], run: true }, { sfx: 64.3, type: 'pounce' }, { act: [64.9, 65.6], name: 'snap' }, { sfx: 65.0, type: 'snap' },
      { act: [65.6, 68.4], name: 'growl' }, { sfx: 65.8, type: 'snarl', dur: 1.6, pitch: 0.8 },
      { face: 68.6, to: 'mara', dur: 0.8 }, { walk: [69.4, 71.2], to: [8.8, -53.5] }, { face: 71.3, to: 'mara', dur: 0.4 },
      { act: [72.2, 74.8], name: 'sniff' }, { act: [74.6, 79], name: 'wag' }, { lookAt: [72, 79], to: 'mara', pitch: 0.2 }, { act: [74.8, 78.6], name: 'tilt' }, { sfx: 75.0, type: 'whine', pitch: 1.2 },
      { path: [79.6, 86.0], pts: [[8.4, -55.0], [6.9, -56.2], [6.6, -58.0]] }, { lookAt: [80.2, 82.6], to: 'mara' },
      { act: [86.4, 92], name: 'growl' }, { sfx: 86.8, type: 'snarl', dur: 2.0, pitch: 0.72 },
      { act: [95.2, 99.4], name: 'howl', fin: 0.6 }, { sfx: 95.4, type: 'howl', pitch: 0.95 },
      { path: [99.6, 101.8], pts: [[6.0, -64], [5.6, -70], [6.2, -77.2]], run: true }, { act: [102.2, 109.4], name: 'whine' }, { sfx: 102.6, type: 'whine', pitch: 1.1 } ] },
    { id: 'w1', type: 'wolf', coat: 'grey', at: [2.0, -50.0], faceTo: [3.4, -49.7], ops: [
      { act: [0, 2.6], name: 'crouch' }, { act: [0.6, 2.6], name: 'growl', fin: 0.8 }, { sfx: 0.8, type: 'snarl', dur: 1.6, pitch: 1.0 }, { hide: 2.6 },
      { show: 33.8, at: [1.4, -53.4] }, { face: 33.81, to: CEN, dur: 0.01 }, { act: [33.8, 38.6], name: 'crouch' },
      { walk: [38.6, 41.4], to: [3.6, -52.6] }, { act: [38.6, 46.4], name: 'growl' }, { sfx: 39.4, type: 'snarl', dur: 1.6 }, { walk: [42.6, 45.6], to: [4.4, -54.0] }, { face: 45.8, to: CEN },
      { act: [46.6, 50.2], name: 'crouch' }, { act: [50.4, 53], name: 'alert' }, { face: 50.6, to: 'hA', dur: 0.5 },
      { act: [53.2, 59.6], name: 'growl' }, { sfx: 53.6, type: 'snarl', dur: 1.4, pitch: 1.1 },
      { act: [59.8, 60.55], name: 'pounce' }, { walk: [59.8, 60.55], to: [5.0, -51.4], run: true }, { sfx: 59.8, type: 'pounce' }, { act: [60.4, 61.2], name: 'snap' },
      { act: [61.4, 68], name: 'growl', fin: 0.5 }, { act: [69, 79.6], name: 'sit' },
      { path: [81.0, 86.4], pts: [[4.6, -54.4], [4.6, -56.6]] }, { act: [86.6, 92], name: 'growl' },
      { act: [95.8, 99.2], name: 'howl', fin: 0.5 }, { sfx: 96.0, type: 'howl', pitch: 1.12 } ] },
    { id: 'w2', type: 'wolf', coat: 'dark', at: [11.4, -50.6], faceTo: CEN, visible: false, ops: [
      { show: 33.8 }, { act: [33.8, 39], name: 'crouch' },
      { walk: [39.0, 42.0], to: [9.6, -50.0] }, { act: [39, 46.4], name: 'growl' }, { walk: [42.4, 45.4], to: [9.9, -52.4] }, { face: 45.6, to: CEN },
      { act: [46.6, 50.2], name: 'crouch' }, { act: [50.4, 53], name: 'alert' }, { face: 50.8, to: SW, dur: 0.6 },
      { walk: [56.0, 58.6], to: [6.4, -54.6], run: true }, { act: [58.6, 66], name: 'growl' }, { sfx: 61.8, type: 'snarl', dur: 1.2, pitch: 0.9 },
      { act: [69, 79.6], name: 'sit' }, { path: [81.4, 86.6], pts: [[9.4, -55], [8.6, -56.8]] }, { act: [86.6, 92], name: 'growl' },
      { act: [96.2, 99.6], name: 'howl', fin: 0.5 }, { sfx: 96.4, type: 'howl', pitch: 0.86 } ] },
    { id: 'w3', type: 'wolf', coat: 'tawny', at: [2.2, -49.0], faceTo: CEN, visible: false, ops: [
      { show: 33.8 }, { act: [33.8, 39.2], name: 'crouch' },
      { walk: [39.2, 42.2], to: [3.8, -49.6] }, { act: [39.2, 46.4], name: 'growl' }, { sfx: 42.2, type: 'snarl', dur: 1.8, pitch: 1.05 },
      { act: [46.6, 50.2], name: 'crouch' }, { act: [50.4, 53], name: 'alert' }, { face: 50.6, to: 'hB', dur: 0.5 },
      { act: [53.2, 61.2], name: 'growl' },
      { act: [61.4, 62.15], name: 'pounce' }, { walk: [61.4, 62.15], to: [4.2, -51.9], run: true }, { sfx: 61.4, type: 'pounce' }, { act: [62.0, 62.8], name: 'snap' }, { sfx: 62.1, type: 'snap' },
      { act: [62.8, 68], name: 'growl', fin: 0.5 }, { act: [69, 79.6], name: 'sit' }, { act: [77, 79.6], name: 'wag' },
      { path: [80.8, 86.2], pts: [[5.0, -54.2], [5.4, -55.6]] }, { act: [86.6, 92], name: 'growl' },
      { act: [96.6, 99.4], name: 'howl', fin: 0.5 }, { sfx: 96.8, type: 'howl', pitch: 1.24 } ] },
    { id: 'w4', type: 'wolf', coat: 'grey', at: [10.8, -55.0], faceTo: CEN, visible: false, ops: [
      { show: 33.8 }, { act: [33.8, 39.6], name: 'crouch' },
      { walk: [39.6, 42.6], to: [9.0, -54.0] }, { act: [39.6, 46.4], name: 'growl' },
      { act: [46.6, 50.2], name: 'crouch' }, { act: [50.4, 53], name: 'alert' }, { face: 50.8, to: SW, dur: 0.6 },
      { walk: [56.4, 59.0], to: [6.0, -55.6], run: true }, { act: [59.0, 66], name: 'growl' }, { act: [64.6, 65.4], name: 'snap' }, { sfx: 64.7, type: 'snap' },
      { act: [69, 79.6], name: 'sit' }, { path: [81.2, 86.4], pts: [[8.2, -55.2], [7.9, -55.6]] }, { act: [86.6, 92], name: 'growl' },
      { act: [97.0, 99.6], name: 'howl', fin: 0.5 }, { sfx: 97.2, type: 'howl', pitch: 1.05 } ] },

    // ---------------- the Hollowed ambush ----------------
    { id: 'hA', type: 'hollow', at: [-0.8, -47.8], faceTo: [5, -51], visible: false, ops: [
      { show: 51.8 }, { walk: [52.0, 54.6], to: [5.1, -50.9] }, { sfx: 52.6, type: 'groan', dur: 1.6, pitch: 0.9 }, { act: [54.5, 55.2], name: 'lunge' },
      { act: [55.2, 60.4], name: 'reach' }, { knock: 60.5, dir: [-0.1, -1], dist: 1.6 }, { die: 60.7 } ] },
    { id: 'hB', type: 'hollow', at: [0.2, -51.4], faceTo: [5, -52], visible: false, ops: [
      { show: 52.2 }, { walk: [52.4, 61.0], to: [4.4, -52.6] }, { sfx: 54.0, type: 'groan', dur: 1.4, pitch: 1.15 }, { act: [58, 61.8], name: 'reach' },
      { knock: 62.1, dir: [0.2, 1], dist: 1.5 }, { die: 62.3 } ] },
    { id: 'hC', type: 'hollow', at: [2.4, -55.8], faceTo: [8, -53], visible: false, ops: [
      { show: 52.6 }, { walk: [53.0, 63.6], to: [7.4, -54.4] }, { sfx: 57.4, type: 'groan', dur: 1.8, pitch: 0.8 }, { act: [61.6, 65], name: 'reach' }, { sfx: 63.4, type: 'groan', dur: 1.0, pitch: 1.2 },
      { knock: 65.0, dir: [-0.5, -1], dist: 1.4 }, { die: 65.2 } ] },

    // ---------------- the Listener (in the chamber below the crag) ----------------
    { id: 'lis', type: 'listener', scale: 1.3, at: [6.6, -90.4], faceTo: [1.0, -88.4], ops: [
      { act: [0, 109.4], name: 'crouch' }, { act: [99, 109.4], name: 'glow', fin: 3.0 }, { act: [102.8, 109.4], name: 'listen', fin: 1.4 },
      { lookAt: [103.0, 109.4], to: 'mara' }, { sfx: 103.2, type: 'breath', dur: 3.4 }, { sfx: 106.4, type: 'breath', dur: 2.6 } ] },
  ],
  shots: [
    // ===== cold open: eyes in the dark, the alpha calls =====
    { t: [0, 2.6], shadow: 10, cam: cam.track(gy(4.5, -49.45, 0.6), gy(4.2, -49.55, 0.58), 'w1:head', { fov: 34 }) },
    { t: [2.6, 5.2], shadow: 16, cam: cam.track(gy(6.6, -50.6, 0.5), gy(6.7, -50.5, 0.5), 'alpha:head', { fov: 44, lookUp: 0.4 }) },
    // ===== ACT 1 — the chase =====
    { t: [5.2, 10.6], shadow: 14, cam: cam.rel('rook', { back: -3.2, side: 0.4, up: 1.5, lookUp: 1.45, fov: 44, hand: 1.5 }) },
    { t: [10.6, 14.8], shadow: 14, cam: cam.track(gy(6.7, -46.8, 1.6), gy(6.6, -47.0, 1.6), 'lantern:head', { fov: 30 }) },
    { t: [14.8, 18.4], shadow: 10, cam: cam.rel('mara', { back: 1.8, side: 0.95, up: 1.7, look: 'rook:head', fov: 40 }) },
    { t: [18.4, 21.6], shadow: 10, cam: cam.rel('rook', { back: 2.2, side: -1.05, up: 1.75, look: 'mara:head', fov: 40 }) },
    { t: [21.6, 27.4], shadow: 40, cam: cam.dolly([2, 34, -42], [5.0, 27, -49], gy(6.0, -50.4, 0), gy(6.4, -51.4, 0.4), { fov: 46 }) },
    { t: [27.4, 31], shadow: 10, cam: cam.track(gy(6.5, -54.6, 0.35), gy(6.5, -54.3, 0.4), mid('rook', 'mara'), { fov: 46 }) },
    { t: [31, 34], shadow: 8, cam: cam.rel('rook', { back: -2.6, side: -1.1, up: 1.2, lookUp: 1.1, fov: 42 }) },
    // ===== ACT 2 — the pack =====
    { t: [34, 38.5], shadow: 10, cam: cam.track(gy(7.0, -48.6, 1.4), gy(6.9, -48.7, 1.38), gy(1.6, -53.2, 0.6), { fov: 40 }) },
    { t: [38.5, 42], shadow: 16, cam: cam.dolly(gy(7.6, -49.2, 4.2), gy(7.4, -49.6, 3.6), gy(6.4, -51.6, 0.2), gy(6.4, -51.6, 0.5), { fov: 56 }) },
    { t: [42, 44.4], shadow: 8, cam: cam.track(gy(7.55, -52.55, 0.75), gy(7.65, -52.65, 0.72), 'w4:head', { fov: 36 }) },
    { t: [44.4, 46], shadow: 10, cam: cam.track(gy(6.7, -48.4, 1.5), gy(6.7, -48.6, 1.5), mid('rook', 'mara'), { fov: 46 }) },
    { t: [46, 49.2], shadow: 14, cam: cam.track(gy(7.0, -50.2, 0.5), gy(7.1, -50.3, 0.5), 'alpha:head', { fov: 40, lookUp: 0.3 }) },
    { t: [49.2, 52], shadow: 8, cam: cam.rel('mara', { back: -2.6, side: 0.5, up: 1.62, lookUp: 1.5, fov: 40 }) },
    { t: [52, 55], shadow: 10, cam: cam.track(gy(9.2, -49.2, 1.5), gy(9.0, -49.4, 1.5), gy(3.6, -51.2, 1.2), { fov: 46 }) },
    { t: [55, 58], shadow: 10, cam: cam.track(gy(9.7, -49.6, 1.3), gy(9.6, -49.8, 1.25), gy(6.6, -51.6, 0.8), { fov: 50, hand: 1.6 }) },
    { t: [58, 60.2], shadow: 14, cam: cam.rel('alpha', { back: -2.6, back0: -2.9, side: -1.6, up: 0.35, look: 'alpha:head', lookUp: 0, fov: 46 }) },
    { t: [60.2, 62.6], shadow: 14, cam: cam.track(gy(8.4, -55.4, 1.3), gy(8.2, -55.2, 1.3), gy(4.8, -51.6, 0.8), { fov: 56, hand: 1.6 }) },
    { t: [62.6, 64.4], shadow: 10, cam: cam.rel('mara', { back: -2.6, side: -1.2, up: 1.4, look: mid('mara', 'hC', 0.4), fov: 46, hand: 1.6 }) },
    { t: [64.4, 68], shadow: 14, cam: cam.track(gy(9.8, -56.2, 0.5), gy(9.9, -56.4, 0.5), gy(7.4, -53.8, 0.8), { fov: 54 }) },
    // ===== ACT 3 — the bond =====
    { t: [68, 71.4], shadow: 14, cam: cam.track(gy(10.2, -54.6, 1.8), gy(10.1, -54.4, 1.7), mid('alpha', 'mara'), { fov: 50 }) },
    { t: [71.4, 77.6], shadow: 8, cam: cam.track(gy(5.1, -53.4, 0.95), gy(6.0, -53.15, 1.0), low(mid('mara', 'alpha', 0.4), -0.15), { fov: 44 }) },
    { t: [77.6, 79.2], shadow: 8, cam: cam.rel('rook', { back: -2.9, side: 0.6, up: 1.6, lookUp: 1.5, fov: 40 }) },
    { t: [79.2, 82.6], shadow: 10, cam: cam.track(gy(7.6, -52.6, 1.0), gy(7.5, -52.8, 1.0), 'alpha:head', { fov: 40 }) },
    { t: [82.6, 86], shadow: 14, cam: cam.track(gy(6.5, -60.0, 0.9), gy(6.5, -60.4, 0.9), mid('alpha', 'mara', 0.4), { fov: 46 }) },
    // ===== the Howling Stones =====
    { t: [86, 89.6], shadow: 20, cam: cam.dolly(gy(6.1, -54.6, 2.2), gy(6.1, -55.2, 2.0), gy(6.5, -63, 1.0), gy(6.5, -63, 1.2), { fov: 56 }) },
    { t: [89.6, 92.2], shadow: 10, cam: cam.track(gy(6.95, -58.6, 1.9), gy(6.9, -58.8, 1.9), 'lantern:head', { fov: 36 }) },
    { t: [92.2, 95], shadow: 10, cam: cam.track(gy(6.4, -59.4, 1.7), gy(6.4, -59.2, 1.7), mid('rook', 'mara'), { fov: 42 }) },
    { t: [95, 99.2], shadow: 24, cam: cam.track(gy(6.5, -53.4, 1.0), gy(6.5, -53.8, 1.05), gy(6.3, -70, 3.2), { fov: 54 }) },
    // ===== into the Deep =====
    { t: [99.2, 101.8], shadow: 10, cam: cam.track([6.0, FY + 1.4, -84.2], [6.0, FY + 1.4, -84.0], gy(6.2, -78, 1.4), { fov: 50 }) },
    { t: [101.8, 103.6], shadow: 10, cam: cam.track([6.2, FY + 1.5, -86.6], [6.2, FY + 1.45, -86.9], mid('rook', 'mara'), { fov: 46 }) },
    { t: [103.6, 109.4], shadow: 12, cam: cam.track([2.6, FY + 2.2, -86.4], [2.4, FY + 2.3, -86.7], 'lis:head', { fov: 50 }) },
  ],
  music: [
    { t: [0, 5.4], mood: 'eerie', i: 0.8 }, { t: [5.2, 21.8], mood: 'tension', i: 0.7 }, { t: [21.6, 34.2], mood: 'forest', i: 0.9 },
    { t: [34, 46.2], mood: 'eerie', i: 1.0 }, { t: [42, 46], mood: 'riser' }, { t: 46, mood: 'stinger', i: 0.8 }, { t: [46, 55.2], mood: 'tension', i: 0.8 },
    { t: 55.2, mood: 'hit' }, { t: [58.2, 68.2], mood: 'action', i: 1.0 }, { t: [68, 79.4], mood: 'dawn', i: 0.7 }, { t: [79.2, 86.2], mood: 'forest', i: 0.8 },
    { t: [86, 95.2], mood: 'eerie', i: 1.0 }, { t: RUNE_T, mood: 'stinger', i: 0.7 }, { t: [95, 99.6], mood: 'night', i: 0.9 },
    { t: [99.4, 104.4], mood: 'tension', i: 0.5 }, { t: 103.2, mood: 'hit' }, { t: [104.2, 109.4], mood: 'dawn', final: true },
  ],
  sfx: [
    { t: 3.8, type: 'howl', gain: 0.45, pan: -0.6, pitch: 1.1 }, { t: 4.6, type: 'howl', gain: 0.35, pan: 0.6, pitch: 0.85 },
    { t: 12.0, type: 'howl', gain: 0.3, pan: 0.7, pitch: 1.0 }, { t: 25.0, type: 'howl', gain: 0.35, pan: -0.5, pitch: 0.95 }, { t: 26.4, type: 'howl', gain: 0.28, pan: 0.4, pitch: 1.15 },
    { t: 37.6, type: 'twig', gain: 0.9, pan: -0.5 },
    ...[57, 60, 62, 64, 67, 69, 72, 74, 76].map((m, k) => ({ t: +(RUNE_T + k * RUNE_S + 0.15).toFixed(2), type: 'rune', m, gain: 0.8, pan: Math.sin(k * 0.7) * 0.5 })),
    { t: RUNE_T + 9 * RUNE_S + 0.2, t1: RUNE_T + 9 * RUNE_S + 1.8, type: 'rumble' },
    { t: 97.8, type: 'howl', gain: 0.4, pan: -0.7, pitch: 0.78 }, { t: 100.2, type: 'drip', gain: 0.8, pan: 0.2 }, { t: 101.4, type: 'drip', gain: 0.6, pan: -0.3 },
    { t: 103.4, t1: 105.4, type: 'rumble' }, { t: 104.1, type: 'whoosh_title' },
  ],
};
