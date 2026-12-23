// THE VALE — series definition: world builder, rigs, decor and the episode list.
import { buildVale, valeHeight, G } from './world.js';
import { valeDecor } from './decor.js';
import { RIGS, VALE_TYPES } from './rigs.js';
import preview from './ep1_preview.js';
import ep1 from './ep1.js';
import look3 from './ep_look3.js';
import look4 from './ep_look4.js';
import ep2 from './ep2.js';
import pov from './ep_pov.js';
import pov16 from './ep_pov16.js';
import povDay from './ep_pov_day.js';
import look from './ep_look.js';
import look2 from './ep_look2.js';

export default {
  name: 'THE VALE',
  cardLabel: 'EPISODE',
  cabinTorches: false,
  buildWorld: buildVale,
  groundCap: (base, x, z) => Math.max(G + 2, (base.hm[(Math.floor(x) + 96) * 192 + (Math.floor(z) + 96)] ?? G) + 1),
  types: VALE_TYPES,
  rigs: RIGS,
  decor: valeDecor,
  fireflies: { c: [-4, 8], r: 70, n: 140, hole: 4 },
  particles: { add: 9000, smoke: 9000, pix: 3000, mist: 3000 },
  chapters: [preview, look, look2, ep1, look3, look4, ep2, pov, pov16, povDay],
};
