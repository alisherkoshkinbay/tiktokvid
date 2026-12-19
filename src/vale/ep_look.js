// scratch chapter for look-dev: the cast lined up in the plaza
import { cam } from '../engine/cams.js';
const G = 21;
export default {
  title: ['LOOK'], duration: 16, sun: [[0, 12, 150]], windows: 0, lamps: 100, exposure: 1.1,
  card: { t0: 100, t1: 101 },
  cast: [
    { id: 'rook', type: 'rook', at: [-0.2, 0.5], faceTo: [0.5, 12], ops: [{ emote: [0, 3], e: 'smile' }, { emote: [3, 6], e: 'surprise' }, { talk: [6, 8] }, { act: [8, 16], name: 'wave' }] },
    { id: 'mara', type: 'mara', at: [1.8, 0.8], faceTo: [1, 12], hold: 'lantern', ops: [{ act: [0, 16], name: 'lit' }, { emote: [0, 3], e: 'determined' }, { emote: [3, 6], e: 'worry' }, { talk: [6, 8] }, { act: [8, 16], name: 'lift' }] },
    { id: 'oswin', type: 'villager', look: 'oswin', hold: 'staff', at: [-2.2, 1.0], faceTo: [-1, 12], ops: [{ emote: [0, 16], e: 'smile' }] },
    { id: 'tilda', type: 'villager', look: 'tilda', at: [3.8, 1.0], faceTo: [3, 12], ops: [{ emote: [0, 16], e: 'happy' }, { act: [0, 16], name: 'hips' }] },
    { id: 'pip', type: 'villager', look: 'pip', scale: 0.72, at: [0.8, 2.6], faceTo: [1, 12], ops: [{ emote: [0, 16], e: 'grin' }, { act: [3, 6], name: 'cheer' }] },
    { id: 'h1', type: 'hollow', at: [6.5, -1], faceTo: [4, 12], ops: [{ walk: [12, 16], to: [6.5, 2] }] },
    { id: 'golem', type: 'bellwright', at: [-7.5, 0.5], faceTo: [0, 6], ops: [{ act: [0, 14], name: 'kneel', fout: 2.5 }, { act: [14, 16], name: 'rise' }, { act: [13, 16], name: 'eyes' }] },
    { id: 'sheep', type: 'sheep', at: [-2, 5.6], faceTo: [3, 8], ops: [{ act: [0, 16], name: 'graze' }] },
    { id: 'hen', type: 'chicken', at: [-0.6, 4.6], faceTo: [3, 12], ops: [{ act: [0, 16], name: 'peck' }] },
  ],
  shots: [
    { t: [0, 2], shadow: 14, cam: cam.dolly([0.8, G + 1.6, 9.5], [0.8, G + 1.6, 9.5], [0.8, G + 1.1, 1], [0.8, G + 1.1, 1], { fov: 50 }) },
    { t: [2, 4], shadow: 8, cam: cam.dolly([0.1, G + 1.75, 2.7], [0.1, G + 1.75, 2.7], [-0.2, G + 1.75, 0.5], [-0.2, G + 1.75, 0.5], { fov: 40 }) },
    { t: [4, 6], shadow: 8, cam: cam.dolly([1.6, G + 1.75, 3.0], [1.6, G + 1.75, 3.0], [1.8, G + 1.7, 0.8], [1.8, G + 1.7, 0.8], { fov: 40 }) },
    { t: [6, 8], shadow: 8, cam: cam.dolly([-1.6, G + 1.6, 3.3], [-1.6, G + 1.6, 3.3], [-2.2, G + 1.6, 1.0], [-2.2, G + 1.6, 1.0], { fov: 40 }) },
    { t: [8, 10], shadow: 8, cam: cam.dolly([3.5, G + 1.6, 3.3], [3.5, G + 1.6, 3.3], [3.8, G + 1.6, 1.0], [3.8, G + 1.6, 1.0], { fov: 40 }) },
    { t: [10, 12], shadow: 8, cam: cam.dolly([0.9, G + 1.15, 4.6], [0.9, G + 1.15, 4.6], [0.8, G + 1.2, 2.6], [0.8, G + 1.2, 2.6], { fov: 40 }) },
    { t: [12, 14], shadow: 12, cam: cam.dolly([-3.2, G + 2.0, 4.5], [-3.2, G + 2.0, 4.5], [-7.0, G + 1.6, 0.6], [-7.0, G + 1.6, 0.6], { fov: 50 }) },
    { t: [14, 16], shadow: 12, cam: cam.dolly([5.5, G + 1.7, 4.8], [5.5, G + 1.7, 4.8], [6.5, G + 1.5, 1.4], [6.5, G + 1.5, 1.4], { fov: 45 }) },
  ],
};
