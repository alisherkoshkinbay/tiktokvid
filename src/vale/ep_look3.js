// look-dev: the northern forest, the Howling Stones and the crag (day 0-6, night 6-12)
import { cam } from '../engine/cams.js';
import { V } from '../engine/util.js';
const gy = (x, z, up) => (X) => V(x, X.ground(x, z) + up, z);
export default {
  title: ['LOOK'], duration: 12, sun: [[0, 30, 150], [5.99, 30, 150], [6, -20, 205], [12, -20, 205]], windows: 0, lamps: 0, exposure: 1.1, fogScale: 1.5,
  card: { t0: 100, t1: 101 },
  cast: [],
  shots: [
    { t: [0, 1], shadow: 30, cam: cam.dolly([6, 50, -10], [6, 50, -10], [6, 22, -62], [6, 22, -62], { fov: 50 }) },
    { t: [1, 2], shadow: 20, cam: cam.dolly(gy(5.4, -42, 1.6), gy(5.4, -42, 1.6), gy(6.4, -56, 1.4), gy(6.4, -56, 1.4), { fov: 50 }) },
    { t: [2, 3], shadow: 20, cam: cam.dolly(gy(6.2, -54, 1.8), gy(6.2, -54, 1.8), gy(6.5, -66, 1.6), gy(6.5, -66, 1.6), { fov: 55 }) },
    { t: [3, 4], shadow: 20, cam: cam.dolly(gy(6.5, -63, 1.8), gy(6.5, -63, 1.8), gy(6, -80, 2.6), gy(6, -80, 2.6), { fov: 55 }) },
    { t: [4, 5], shadow: 20, cam: cam.dolly(gy(6, -82, 1.6), gy(6, -82, 1.6), gy(6, -90, 2.0), gy(6, -90, 2.0), { fov: 60 }) },
    { t: [5, 6], shadow: 20, cam: cam.dolly(gy(6, -88, 1.6), gy(6, -88, 1.6), gy(6, -70, 1.6), gy(6, -70, 1.6), { fov: 60 }) },
    { t: [6, 7], shadow: 30, cam: cam.dolly([6, 50, -10], [6, 50, -10], [6, 22, -62], [6, 22, -62], { fov: 50 }) },
    { t: [7, 8], shadow: 20, cam: cam.dolly(gy(5.4, -42, 1.6), gy(5.4, -42, 1.6), gy(6.4, -56, 1.4), gy(6.4, -56, 1.4), { fov: 50 }) },
    { t: [8, 9], shadow: 20, cam: cam.dolly(gy(6.2, -54, 1.8), gy(6.2, -54, 1.8), gy(6.5, -66, 1.6), gy(6.5, -66, 1.6), { fov: 55 }) },
    { t: [9, 10], shadow: 20, cam: cam.dolly(gy(6.5, -63, 1.8), gy(6.5, -63, 1.8), gy(6, -80, 2.6), gy(6, -80, 2.6), { fov: 55 }) },
    { t: [10, 11], shadow: 20, cam: cam.dolly(gy(1, -68, 9), gy(1, -68, 9), gy(6.5, -63, 0), gy(6.5, -63, 0), { fov: 60 }) },
    { t: [11, 12], shadow: 20, cam: cam.dolly(gy(-10, -50, 3), gy(-10, -50, 3), gy(6, -50, 1), gy(6, -50, 1), { fov: 60 }) },
  ],
};
