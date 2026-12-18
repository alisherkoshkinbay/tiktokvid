// CHAPTER 5 — THE BLAST. The last Creeper detonates against the cabin. In the smoking ruins the Enderman
// gives up the block it stole and begins to rebuild — one block at a time — as the sky starts to pale.
import { cam } from '../engine/cams.js';
import { V } from '../engine/util.js';

export default {
  title: ['THE', 'BLAST'],
  duration: 105,
  sun: [[0, -26, 182], [80, -24, 0], [105, -9, 0]],
  torches: true,
  cast: [
    { id: 'c4', type: 'creeper', at: [5.5, 1.5], faceTo: [9.5, -2.5], ops: [
      { fuse: [-7.6, 8.5], slowmo: true, r: 3.6, fires: 10, fireFor: 600 },
    ] },
    { id: 'skel', type: 'skeleton', at: [9.5, -2.5], faceTo: [5.5, 1.5], ops: [
      { aim: [0.3, 7.6], at: 'c4', fire: [3.4, 5.8] },
      { walk: [6.0, 7.6], to: [8.6, -1.6], back: true },
      { knock: 8.6, dir: [0.7, -0.7], dist: 3.4 },
      { crouch: [8.7, 26] },
      { lookAt: [27, 32], to: [3, 22, 1.5], pitch: -0.1 },
      { walk: [44, 47.5], to: [9.6, 0.6] },
      { lookAt: [92, 101], to: [60, 30, 0], pitch: -0.2 }, { scream: [98.5, 99.5] },
      { walk: [101, 104.5], to: [9.0, -1.0], back: true },
    ] },
    { id: 'ender', type: 'enderman', at: [11, -1.4], carry: true, faceTo: [5.5, 1.5], ops: [
      { tp: 4.6, to: [7.4, 3.6], face: [5.5, 1.5] },
      { scream: [5.0, 8.3] },
      { hide: 8.45, fx: 'tp' },
      { show: 33.2, at: [8.2, 6.6], fx: 'tp' }, { face: 33.25, to: [5.5, 1.5], dur: 0.01 },
      { walk: [35.5, 39.5], to: [7.0, 3.4] },
      { look: [40, 46], pitch: 0.45 },
      { place: 61.0, block: [4, 2] },
      { tp: 63.5, to: [17.6, -4.6], face: [17, -6] }, { pick: 65.6, block: [17, -6] },
      { tp: 67.6, to: [6.7, 3.2], face: [4, 1] }, { place: 69.2, block: [4, 1] },
      { tp: 71.2, to: [-14.4, 3.0], face: [-14, 5] }, { pick: 73.4, block: [-14, 5] },
      { tp: 75.4, to: [6.6, 2.0], face: [3, 1] }, { place: 77.0, block: [3, 1] },
      { face: 80, to: 'skel', dur: 1 }, { lookAt: [93, 101], to: [60, 30, 0] },
    ] },
  ],
  shots: [
    { t: [0, 3.4], cam: cam.rel('c4', { back: -2.0, side: 0.3, up: 1.45, lookUp: 1.38, fov: 40, roll: 0.12 }) },
    { t: [3.4, 4.6], cam: cam.rel('skel', { back: 2.0, side: 0.7, up: 2.0, look: 'c4:head', fov: 40 }) },
    { t: [4.6, 6.0], cam: cam.rel('ender', { back: -1.6, up: 2.5, lookUp: 2.6, fov: 40 }) },
    { t: [6.0, 8.5], cam: cam.dolly([10.0, 22.6, 6.4], [8.6, 22.4, 4.6], [5.5, 22.6, 1.5], [5.5, 22.8, 1.5], { fov: 44, ease: 'in', roll: 0.08 }) },
    { t: [8.5, 13.5], shadow: 34, cam: cam.dolly([18, 26.8, 15.5], [17.1, 26.2, 14.6], [4.5, 23.2, 1], [4.5, 23.2, 1], { fov: 52 }) },
    { t: [13.5, 20], cam: cam.dolly([15.5, 27, 13.5], [12.5, 25.5, 10.5], [5, 21.3, 1.5], [5, 21.3, 1.5], { fov: 48 }) },
    { t: [20, 27], cam: cam.rel('skel', { back: -3.0, side: 1.2, up: 0.8, lookUp: 1.1, fov: 44, fixedYaw: -2.2 }) },
    { t: [27, 33], cam: cam.rel('skel', { back: 2.4, side: 0.9, up: 2.0, look: [3, 22.5, 1.5], fov: 42 }) },
    { t: [33, 40], cam: cam.rel('ender', { back: 3.4, side: 1.2, up: 3.0, look: [5, 21, 1.6], fov: 44 }) },
    { t: [40, 46], cam: cam.rel('ender', { back: -2.0, side: 0.4, up: 2.3, lookUp: 2.5, fov: 38 }) },
    { t: [46, 58], shadow: 60, cam: cam.dolly([24, 42, 30], [36, 54, 22], [2, 21, -1], [-4, 21, 0], { fov: 50, ease: 'io3' }) },
    { t: [58, 63.5], cam: cam.rel('ender', { back: -3.4, side: 1.4, up: 1.6, lookUp: 1.4, fov: 44 }) },
    { t: [63.5, 67.6], cam: cam.rel('ender', { back: -3.2, side: -1.0, up: 1.4, lookUp: 1.3, fov: 46 }) },
    { t: [67.6, 71.2], cam: cam.track([10.5, 22.4, 7.5], [10.2, 22.4, 7.2], [4.5, 21.6, 1.8], { fov: 44 }) },
    { t: [71.2, 75.4], cam: cam.rel('ender', { back: -3.4, side: 1.0, up: 1.5, lookUp: 1.4, fov: 46 }) },
    { t: [75.4, 82], cam: cam.dolly([9.6, 23.6, 6.2], [9.2, 23.4, 5.4], [3.6, 21.2, 1.3], [3.8, 21.3, 1.4], { fov: 42 }) },
    { t: [82, 92], shadow: 34, cam: cam.dolly([7.5, 26, 14.5], [5, 25, 12.5], [3.5, 21.6, 1.5], [3.0, 21.6, 1.0], { fov: 46 }) },
    { t: [92, 99], cam: cam.rel('skel', { back: 2.6, side: 0.9, up: 2.0, lookUp: 1.9, ahead: 5, fov: 44 }) },
    { t: [99, 105], cam: cam.rel('skel', { back: -2.0, side: 0.4, up: 1.7, lookUp: 1.7, fov: 40 }) },
  ],
  texts: [{ t0: 100.8, t1: 104.6, lines: ['TO BE', 'CONTINUED'], px: [12, 12], gap: 110, y: 0.2 }],
  music: [
    { t: [0, 8.2], mood: 'riser' }, { t: [0, 8.2], mood: 'action', i: 1 }, { t: [9, 20], mood: 'silence' },
    { t: [20, 46], mood: 'sad', i: 1 }, { t: [46, 58], mood: 'hero' }, { t: [58, 82], mood: 'night' },
    { t: [82, 99], mood: 'hero' }, { t: 98.6, mood: 'stinger', i: 0.6 }, { t: [99, 105], mood: 'tension', i: 0.3 },
  ],
  sfx: [{ t: 0.5, type: 'whoosh_title' }, { t: 9.0, t1: 14, type: 'tinnitus' }],
};
