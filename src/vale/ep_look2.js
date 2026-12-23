import { cam } from '../engine/cams.js';
const G = 21;
export default {
  title: ['LOOK'], duration: 8, sun: [[0, 18, 150], [3.9, 18, 150], [4, -20, 150]], windows: 3.5, lamps: 3.5, lampStagger: 0, exposure: 1.1,
  card: { t0: 100, t1: 101 },
  cast: [
    { id: 'golem', type: 'bellwright', at: [-7.5, 0.5], faceTo: [0, 0.5], ops: [{ act: [0, 2], name: 'kneel', fout: 0.01 }, { act: [2, 4], name: 'eyes' }, { act: [6, 8], name: 'eyes' }, { act: [6, 8], name: 'ring' }] },
    { id: 'h1', type: 'hollow', at: [2, 3.5], faceTo: [2, 8], ops: [] },
    { id: 'h2', type: 'hollow', at: [3.6, 2.6], faceTo: [3, 8], ops: [{ act: [4, 8], name: 'reach' }] },
  ],
  shots: [
    { t: [0, 2], shadow: 12, cam: cam.dolly([-2.5, G + 1.6, 4.0], [-2.5, G + 1.6, 4.0], [-7.2, G + 1.2, 0.5], [-7.2, G + 1.2, 0.5], { fov: 50 }) },
    { t: [2, 4], shadow: 12, cam: cam.dolly([-1.5, G + 2.6, -2.5], [-1.5, G + 2.6, -2.5], [-7.2, G + 2.2, 0.5], [-7.2, G + 2.2, 0.5], { fov: 50 }) },
    { t: [4, 6], shadow: 12, cam: cam.dolly([2.6, G + 1.5, 7.6], [2.6, G + 1.5, 7.6], [2.8, G + 1.3, 3], [2.8, G + 1.3, 3], { fov: 45 }) },
    { t: [6, 8], shadow: 12, cam: cam.dolly([-2.0, G + 1.2, 1.8], [-2.0, G + 1.2, 1.8], [-7.2, G + 2.6, 0.5], [-7.2, G + 2.6, 0.5], { fov: 50 }) },
  ],
};
