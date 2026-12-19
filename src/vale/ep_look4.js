// look-dev: wolves + the Listener (day 0-10, night 10-16)
import { cam } from '../engine/cams.js';
import { V } from '../engine/util.js';
const gy = (x, z, up) => (X) => V(x, X.ground(x, z) + up, z);
export default {
  title: ['LOOK'], duration: 16, sun: [[0, 35, 120], [9.99, 35, 120], [10, -20, 205], [16, -20, 205]], windows: 0, lamps: 0, exposure: 1.1, fogScale: 1.5,
  card: { t0: 100, t1: 101 },
  cast: [
    { id: 'w1', type: 'wolf', coat: 'grey', at: [3, -60], faceTo: [5, -57], ops: [{ act: [1, 2], name: 'growl' }, { act: [10, 12], name: 'growl' }] },
    { id: 'w2', type: 'wolf', coat: 'dark', at: [6, -61], faceTo: [9, -61], ops: [{ act: [4, 5], name: 'sit' }, { act: [5, 6], name: 'lie' }] },
    { id: 'w3', type: 'wolf', coat: 'tawny', at: [3, -57], faceTo: [12, -57], ops: [{ walk: [6.0, 6.5], to: [5, -57], run: true }, { act: [6.5, 7.25], name: 'pounce' }, { walk: [6.5, 7.25], to: [7.6, -57], run: true }, { walk: [7.25, 8], to: [10, -57], run: true }] },
    { id: 'alpha', type: 'wolf', coat: 'alpha', scale: 1.3, at: [9.5, -60], faceTo: [12, -57], ops: [{ act: [2, 3], name: 'alert' }, { act: [3, 4], name: 'howl' }, { act: [10, 16], name: 'sit' }, { act: [12, 14], name: 'howl' }] },
    { id: 'lis', type: 'listener', scale: 1.3, at: [6, -68], faceTo: [6, -50], ops: [{ act: [0, 16], name: 'glow' }, { act: [9, 10], name: 'crouch' }, { act: [9, 10], name: 'listen' }, { act: [14, 16], name: 'crouch' }, { act: [14, 16], name: 'listen' }] },
  ],
  shots: [
    { t: [0, 2], shadow: 10, cam: cam.track(gy(0.2, -57.6, 1.0), gy(0.2, -57.6, 1.0), 'w1:head', { fov: 45, lookUp: -0.25 }) },
    { t: [2, 4], shadow: 10, cam: cam.track(gy(13.2, -63.2, 1.4), gy(13.2, -63.2, 1.4), 'alpha:head', { fov: 45, lookUp: -0.45 }) },
    { t: [4, 6], shadow: 10, cam: cam.track(gy(8.8, -58.4, 1.0), gy(8.8, -58.4, 1.0), 'w2:head', { fov: 45, lookUp: -0.3 }) },
    { t: [6, 8], shadow: 10, cam: cam.track(gy(6.6, -52.4, 1.3), gy(6.6, -52.4, 1.3), 'w3:head', { fov: 50, lookUp: -0.3 }) },
    { t: [8, 9], shadow: 14, cam: cam.dolly(gy(6.0, -60.4, 3.6), gy(6.0, -60.4, 3.6), gy(6, -68, 5.0), gy(6, -68, 5.0), { fov: 55 }) },
    { t: [9, 10], shadow: 14, cam: cam.dolly(gy(9.5, -62.4, 2.6), gy(9.5, -62.4, 2.6), gy(6, -68, 3.0), gy(6, -68, 3.0), { fov: 55 }) },
    { t: [10, 12], shadow: 10, cam: cam.track(gy(4.6, -57.6, 0.9), gy(4.6, -57.6, 0.9), 'w1:head', { fov: 45 }) },
    { t: [12, 14], shadow: 10, cam: cam.track(gy(13.2, -63.2, 1.4), gy(13.2, -63.2, 1.4), 'alpha:head', { fov: 45, lookUp: -0.45 }) },
    { t: [14, 16], shadow: 14, cam: cam.dolly(gy(6.0, -61.4, 2.6), gy(6.0, -61.4, 2.6), gy(6, -68, 3.4), gy(6, -68, 3.4), { fov: 55 }) },
  ],
};
