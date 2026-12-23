// EXAMPLE — Rook builds a house in seconds; a Creeper comes to visit.
import { cam } from '../engine/cams.js';
import { B } from '../blocks.js';
import { box, merge } from './worlds.js';

const roof = [0, 1, 2, 3].flatMap((k) => box(-4 + k, 25 + k, -4, 4 - k, 25 + k, 4, B.DARK));
const house = merge(
  box(-3, 21, -3, 3, 24, 3, B.PLANKS, { hollow: true }),
  [[-3, -3], [3, -3], [-3, 3], [3, 3]].flatMap(([x, z]) => box(x, 21, z, x, 24, z, B.LOG)),
  [[-2, 3], [2, 3], [3, 0], [-3, 0]].flatMap(([x, z]) => box(x, 22, z, x, 23, z, B.GLASS)),
  [[0, 21, 3, B.DOORB], [0, 22, 3, B.DOORT]], roof,
);
export default {
  world: 'plains', duration: 20,
  sun: [[0, 38, 5], [8, 30, 0], [20, 12, 0]], exposure: 1.55,
  build: [{ t: [1.6, 7.4], blocks: house }],
  cast: [
    { id: 'rook', type: 'rook', at: [2.5, 9], faceTo: [0, 0], ops: [
      { emote: [0, 1.6], e: 'determined' }, { act: [1.5, 7.4], name: 'point' }, { emote: [7.4, 11], e: 'grin' }, { act: [7.8, 9.8], name: 'cheer' },
      { face: 11.6, to: 'creeper' }, { emote: [11.6, 16], e: 'fear' }, { walk: [12.6, 15.0], to: [8.5, 13], back: true },
      { emote: [16, 20], e: 'sad' }, { face: 16.6, to: [0, 0] }, { act: [18, 20], name: 'shrug' } ] },
    { id: 'creeper', type: 'creeper', at: [-14, 8], visible: false, ops: [
      { show: 9 }, { walk: [9.4, 13.2], to: [-0.5, 5.2] }, { face: 13.2, to: [0, 0] }, { fuse: [13.6, 15.4], r: 4.6, fireFor: 30 } ] },
  ],
  shots: [
    { t: [0, 1.6], cam: cam.rel('rook', { back: -2.6, side: 0.5, up: 1.7, lookUp: 1.6, fov: 46 }) },
    { t: [1.6, 7.4], shadow: 26, cam: cam.orbit([0, 23, 0], { a0: 70, a1: 25, r0: 19, r1: 21, h0: 6, h1: 9, fov: 58 }) },
    { t: [7.4, 9.4], cam: cam.rel('rook', { back: -3.2, side: -0.6, up: 1.6, lookUp: 1.5, fov: 48 }) },
    { t: [9.4, 11.6], cam: cam.rel('creeper', { back: 4.2, side: 0.6, up: 2.6, look: [-1, 22.6, 2], fov: 56 }) },
    { t: [11.6, 13.6], cam: cam.rel('rook', { back: -2.2, side: 0.4, up: 1.75, lookUp: 1.65, fov: 42 }) },
    { t: [13.6, 15.2], cam: cam.rel('creeper', { back: -3.0, side: 1.2, up: 1.5, lookUp: 1.1, fov: 42, fixedYaw: 1.2 }) },
    { t: [15.2, 17.6], shadow: 30, cam: cam.dolly([10, 25, 19], [10.6, 25.6, 19.7], [0, 23, 0], undefined, { fov: 56 }) },
    { t: [17.6, 20], shadow: 30, cam: cam.dolly([11.6, 23.6, 16.6], [12.4, 23.8, 17.4], [3, 22.9, 6], undefined, { fov: 56 }) },
  ],
  music: [{ t: [0, 9.4], mood: 'pastoral', i: 0.9 }, { t: [9.4, 13.6], mood: 'eerie', i: 0.8 }, { t: [13.4, 15.4], mood: 'riser' }, { t: [16.4, 20], mood: 'sad' }],
  captions: {
    hook: [0.2, 2.6, 'I built a house in 6 seconds'],
    lines: [[7.8, 9.3, 'Finally. A home.', 'ROOK'], [11.8, 13.4, 'No. No no no no.', 'ROOK'], [18, 19.4, '...I liked that door.', 'ROOK']],
  },
};
