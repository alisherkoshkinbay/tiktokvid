// CHAPTER 1 — THE WANDERER. Sunset. An Enderman steals a block from the cabin garden; the Skeleton archer
// takes a warning shot; the Enderman reappears on the cabin roof. A Creeper watches from the grass.
import { cam } from '../engine/cams.js';
import { V, vl, seg } from '../engine/util.js';

const ROOF = [0.5, 0.5];
export default {
  title: ['THE', 'WANDERER'],
  duration: 100,
  sun: [[0, 6, 182], [40, 3.5, 182], [44, 1, 182], [52, -22, 182], [100, -26, 182]],
  torches: 48,
  timelapse: [[44, 52, 6]],
  cast: [
    { id: 'ender', type: 'enderman', at: [20, -2], visible: false, faceTo: [27, -0.5], ops: [
      { show: 17.6, fx: 'tp' },
      { look: [19.5, 21.5], yaw: 0.7 }, { look: [22.2, 24.6], yaw: -0.6, pitch: 0.1 },
      { walk: [26, 36], to: [4, -8.6] },
      { face: 36.4, to: [2.5, -6.5] }, { pick: 39.0, block: [2, -7] },
      { face: 41.0, to: [9, -4], dur: 0.8 },
      { lookAt: [62.6, 69], to: 'skel' }, { face: 65.6, to: 'skel', dur: 0.8 }, { growl: [66.5] },
      { tp: 73.3, to: ROOF, face: 'skel' },
      { look: [86, 93], pitch: 0.25 },
    ] },
    { id: 'skel', type: 'skeleton', at: [-20, -18], visible: false, ops: [
      { show: 52 }, { walk: [52.4, 59.6], to: [-10, -8] },
      { lookAt: [59.8, 62], to: 'ender' }, { face: 61.0, to: 'ender', dur: 0.6 },
      { aim: [69.6, 74.6], at: [15, -9.5], fire: [73.0], stick: [[15.0, 23.0, -9.5]] },
      { lookAt: [75.6, 88.5], to: ROOF, pitch: -0.55 },
      { walk: [88.6, 95.5], to: [-17, -15] },
    ] },
    { id: 'creeper', type: 'creeper', at: [5, 10.4], faceTo: [0.5, 0.5], ops: [
      { look: [0.8, 3.6], yaw: 0.25, pitch: 0.12 }, { hide: 4.4 }, { face: 94.1, to: [6, 13.6], dur: 0.01 }, { show: 94.2 }, { walk: [95.4, 99.5], to: [5.3, 11.8] },
    ] },
  ],
  shots: [
    { t: [0, 4.4], cam: cam.rel('creeper', { back: -1.9, back0: -2.7, side: 0.25, up: 1.45, lookUp: 1.3, fov: 38 }) },
    { t: [4.4, 9], shadow: 60, cam: cam.dolly([38, 34, 10], [22, 29, 4], [-9, 23.8, -1.5], [-6, 23, 0], { fov: 52 }) },
    { t: [9, 17], shadow: 30, cam: cam.dolly([-14, 22.8, 12], [-10.5, 22.5, 9], [0.5, 23, 0.5], [0.5, 22.7, 0.5], { fov: 46 }) },
    { t: [17, 22.4], cam: cam.dolly([28, 21.8, -0.4], [26.8, 21.9, -0.8], [20, 23.0, -2], [20, 23.4, -2], { fov: 42 }) },
    { t: [22.4, 26], cam: cam.rel('ender', { back: -2.1, back0: -2.5, side: 0.3, up: 2.6, lookUp: 2.62, fov: 38 }) },
    { t: [26, 32], cam: cam.rel('ender', { back: 0.6, side: 6.5, up: 1.7, lookUp: 1.9, fov: 44 }) },
    { t: [32, 36.2], cam: cam.track([6.2, 21.35, -5.2], [6.0, 21.4, -5.4], 'ender:head', { fov: 46 }) },
    { t: [36.2, 40.6], cam: cam.dolly([0.6, 21.8, -4.4], [0.9, 21.7, -4.8], (X, t) => vl(X.head('ender'), V(2.5, 21.3, -6.5), Math.sin(Math.PI * seg(t, 37.6, 40.2)) * 0.8), undefined, { fov: 50 }) },
    { t: [40.6, 44], cam: cam.rel('ender', { back: -3.8, back0: -4.4, side: 0.9, up: 1.9, lookUp: 1.8, fov: 42 }) },
    { t: [44, 52], shadow: 32, cam: cam.orbit([2, 22.4, -4], { a0: 32, a1: -38, r0: 14, r1: 13, h0: 9, h1: 7, fov: 50 }) },
    { t: [52, 56], cam: cam.track([-6.5, 22.8, -4.5], [-7, 22.6, -5], 'skel:head', { fov: 40 }) },
    { t: [56, 60], cam: cam.rel('skel', { back: -3.0, side: 0.8, up: 0.9, lookUp: 1.55, fov: 46 }) },
    { t: [60, 63], cam: cam.rel('skel', { back: -1.6, back0: -1.9, side: 0.5, up: 1.75, lookUp: 1.72, fov: 40 }) },
    { t: [63, 68], cam: cam.rel('skel', { back: 1.6, side: 0.7, up: 2.0, look: 'ender:head', fov: 30 }) },
    { t: [68, 71], cam: cam.rel('ender', { back: -1.7, back0: -2.2, up: 2.55, lookUp: 2.62, fov: 36 }) },
    { t: [71, 73], cam: cam.rel('skel', { back: 2.0, side: -0.7, up: 2.05, look: 'ender:head', fov: 40 }) },
    { t: [73, 74.1], cam: cam.arrow('skel', 0) },
    { t: [74.1, 76.2], cam: cam.rel('skel', { back: -2.6, side: -0.4, up: 1.5, lookUp: 1.65, fov: 44 }) },
    { t: [76.2, 82], shadow: 30, cam: cam.track([3.6, 23.2, -11.5], [3.2, 23.6, -10.6], 'ender:head', { fov: 26, lookUp: -0.6 }) },
    { t: [82, 88], cam: cam.rel('skel', { back: 2.3, side: 0.6, up: 1.4, look: 'ender:head', fov: 22 }) },
    { t: [88, 94.2], cam: cam.rel('ender', { back: -2.3, back0: -3.0, side: 0.4, up: 2.5, lookUp: 2.6, fov: 38 }) },
    { t: [94.2, 100], cam: cam.track([6.0, 21.38, 14.4], [5.7, 21.4, 13.9], 'creeper:head', { fov: 40, lookUp: -0.1 }) },
  ],
  texts: [{ t0: 96.4, t1: 99.6, lines: ['TO BE', 'CONTINUED'], px: [12, 12], gap: 110, y: 0.2 }],
  music: [
    { t: [0, 4.4], mood: 'eerie', i: 0.6 }, { t: 4.4, mood: 'hit' }, { t: [4.4, 22], mood: 'dusk' }, { t: [22, 44], mood: 'eerie', i: 0.6 }, { t: [44, 62], mood: 'night' },
    { t: [62, 73], mood: 'tension', i: 0.5 }, { t: [76.2, 94], mood: 'eerie', i: 0.9 }, { t: [94.2, 100], mood: 'tension', i: 0.3 },
    { t: 17.6, mood: 'stinger', i: 0.6 }, { t: 76.4, mood: 'hit' }, { t: 94.3, mood: 'stinger', i: 0.8 }, { t: [70.5, 73], mood: 'riser' },
  ],
  sfx: [{ t: 98.6, t1: 99.6, type: 'hiss', gain: 0.6 }, { t: 2.4, t1: 3.9, type: 'hiss', gain: 0.45 }, { t: 4.5, type: 'whoosh_title' }],
  card: { t0: 4.7, t1: 9.2 },
};
