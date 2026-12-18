// CHAPTER 6 — DAWN. The sun rises and the Skeleton begins to burn. The Enderman steps into the light so its long
// shadow shields its old rival, walking it home to the forest. Then it lays the last block of the cabin wall.
import { cam } from '../engine/cams.js';

export default {
  title: ['DAWN'],
  duration: 100,
  sun: [[0, -8, 0], [16, 1.2, 0], [30, 4, 0], [70, 8, 0], [100, 14, 0]],
  torches: true,
  fireflies: false,
  cast: [
    { id: 'skel', type: 'skeleton', at: [9.0, -1.0], faceTo: [40, -1], ops: [
      { lookAt: [6, 15], to: [60, 25, -1], pitch: -0.15 }, { walk: [12, 14], to: [10.2, -1.2], back: true },
      { burn: [16.2, 25.8] }, { scream: [16.5, 17.5] },
      { path: [16.9, 23.2], pts: [[2, -8], [-6, -10]], run: true },
      { face: 24.0, to: 'ender', dur: 0.5 },
      { lookAt: [26, 33], to: 'ender', pitch: -0.35 },
      { face: 34.2, to: [-16, -10], dur: 0.6 },
      { path: [35, 58], pts: [[-16, -10], [-20, -13]] },
      { face: 58.6, to: 'ender', dur: 0.8 }, { wave: [60.6, 64.4] },
    ] },
    { id: 'ender', type: 'enderman', at: [6.6, 2.0], faceTo: [12, 0], ops: [
      { lookAt: [8, 15], to: 'skel' },
      { tp: 23.3, to: [-3.5, -10], face: [-6, -10] },
      { lookAt: [26, 33], to: 'skel', pitch: 0.35 },
      { path: [35.2, 58.2], pts: [[-13.5, -10], [-17.5, -13]] },
      { face: 58.8, to: 'skel', dur: 0.8 }, { look: [61.6, 63], pitch: 0.35 },
      { tp: 66.0, to: [9.0, -2.6], face: [9, -4] }, { pick: 68.0, block: [9, -4] },
      { walk: [69.4, 72.0], to: [6.4, 1.6] }, { face: 72.2, to: [3, 0.5], dur: 0.4 },
      { place: 73.4, block: [3, 0] },
      { face: 76.5, to: [40, 0], dur: 1.2 },
    ] },
  ],
  shots: [
    { t: [0, 3.4], cam: cam.rel('skel', { back: -1.7, back0: -2.3, side: 0.35, up: 1.75, lookUp: 1.72, fov: 38 }) },
    { t: [3.4, 6], shadow: 60, cam: cam.dolly([-9, 30, 2], [-6, 29, 1], [40, 26, 0], [40, 27, 0], { fov: 46 }) },
    { t: [6, 12], cam: cam.rel('skel', { back: 2.4, side: 0.9, up: 2.0, lookUp: 1.9, ahead: 6, fov: 44 }) },
    { t: [12, 16.2], cam: cam.rel('skel', { back: -2.0, side: 0.4, up: 1.7, lookUp: 1.7, fov: 40 }) },
    { t: [16.2, 20], cam: cam.rel('skel', { back: -4.4, side: 1.1, up: 1.4, lookUp: 1.3, fov: 46 }) },
    { t: [20, 23.3], cam: cam.rel('skel', { back: 0.4, side: 4.4, up: 1.4, lookUp: 1.2, fov: 46 }) },
    { t: [23.3, 27], shadow: 26, cam: cam.dolly([-5.0, 26.0, -5.0], [-5.3, 26.4, -5.6], [-5.0, 21.4, -10], [-5.0, 21.6, -10], { fov: 46 }) },
    { t: [27, 31], cam: cam.rel('skel', { back: 1.8, side: 0.6, up: 1.6, look: 'ender:head', fov: 40 }) },
    { t: [31, 35], cam: cam.rel('ender', { back: 1.4, side: 1.5, up: 2.7, look: 'skel:head', fov: 40 }) },
    { t: [35, 44], cam: cam.rel('skel', { back: 0.5, side: 5.0, up: 1.6, lookUp: 1.3, lookMix: ['ender:head', 0.25], fov: 42 }) },
    { t: [44, 51], cam: cam.rel('skel', { back: -4.4, side: 1.5, up: 1.4, lookUp: 1.4, lookMix: ['ender:head', 0.3], fov: 46 }) },
    { t: [51, 58.4], shadow: 40, cam: cam.dolly([-12, 30, -2], [-14, 31, -3], [-17, 21.5, -12], [-19, 21.5, -13], { fov: 46 }) },
    { t: [58.4, 61.6], cam: cam.rel('ender', { back: 1.2, side: -1.5, up: 2.6, look: 'skel:head', fov: 38 }) },
    { t: [61.6, 66], cam: cam.rel('skel', { back: 0.4, side: -1.6, up: 1.55, look: 'ender:head', fov: 36 }) },
    { t: [66, 72], cam: cam.rel('ender', { back: -3.0, side: 1.0, up: 2.3, lookUp: 1.8, fov: 44 }) },
    { t: [72, 76.4], cam: cam.dolly([7.8, 22.6, 5.8], [7.5, 22.5, 5.4], [3.5, 21.8, 0.6], [3.5, 21.8, 0.6], { fov: 42 }) },
    { t: [76.4, 84], cam: cam.rel('ender', { back: -3.4, back0: -4.0, side: 0.6, up: 4.0, lookUp: 2.7, fov: 42, fixedYaw: 1.62 }) },
    { t: [84, 100], shadow: 60, cam: cam.dolly([10, 24, 12], [34, 44, 40], [6, 22, 1], [0, 27, -12], { fov: 50, ease: 'io3' }) },
  ],
  texts: [
    { t0: 87, t1: 92.5, lines: ['THE END'], px: [20], y: 0.22 },
    { t0: 93, t1: 99.4, lines: ['SURVIVE', 'THE NIGHT'], px: [21, 15], gap: 160, y: 0.24, gold: [false, true] },
  ],
  music: [
    { t: [0, 3.4], mood: 'eerie', i: 0.5 }, { t: 3.4, mood: 'hit' }, { t: [3.4, 16], mood: 'dusk', i: 0.5 }, { t: 16.2, mood: 'stinger', i: 0.6 }, { t: [16.2, 23.3], mood: 'action', i: 0.8 },
    { t: 23.4, mood: 'hit' }, { t: [24, 58], mood: 'dawn' }, { t: [58, 100], mood: 'dawn', final: true },
  ],
  sfx: [{ t: 0.6, t1: 1.2, type: 'rattle' }, { t: 3.5, type: 'whoosh_title' }],
  card: { t0: 3.7, t1: 8.4 },
};
