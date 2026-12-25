// Camera preview of java/steve_house.py. Shapes are approximate (stairs, fences and furniture appear as full blocks).
import { B } from '../blocks.js';
import { V } from '../engine/util.js';
import D from './steve_house_data.js';
const MAP = [[/water$/, B.WATER], [/lantern|torch|campfire/, B.LITWIN], [/leaves/, B.LEAVES], [/glass/, B.GLASS], [/carpet|bed\[|cake|terracotta/, B.WOOL], [/tulip|poppy|bluet|orchid/, B.POPPY], [/dandelion|daisy|cornflower|fern|lily|flower_pot/, B.DANDE], [/wheat|carrots/, B.WHEAT],
  [/dark_oak_(stairs|slab|planks)/, B.DARK], [/_log/, B.LOG], [/dark_oak_fence/, B.BEAM], [/farmland/, B.FARM], [/gravel/, B.GRAVEL], [/sand/, B.SAND], [/cobble/, B.COBBLE], [/brick_slab|^bricks/, B.BRICK], [/stone/, B.SBRICK], [/furnace|smoker|cauldron|iron/, B.FURN], [/crafting|enchant|loom|table|bookshelf|jukebox/, B.CRAFT]];
const id = (n) => /door.*lower/.test(n) ? B.DOORB : /door.*upper/.test(n) ? B.DOORT : (MAP.find(([r]) => r.test(n)) ?? [0, B.PLANKS])[1];
const skip = /carpet/;
const T = D.total / 20;
export default {
  world: 'plains', duration: T, frame: 'landscape', exposure: 1.55, sun: [[0, 40, 60], [T - 11, 40, 60], [T, 6, 60]],
  setup(world) { for (let x = -32; x <= 32; x++) for (let z = -32; z <= 32; z++) for (let y = 21; y < 50; y++) world.set(x, y, z, 0); },
  build: D.blocks.filter((b) => !skip.test(b[4])).map(([t, x, y, z, n]) => ({ t: [t / 20, t / 20], blocks: [[x, y + 21, z, id(n)]] })),
  cast: [{ id: 'steve', type: 'rook', at: [D.steve[0][0] + 0.5, D.steve[0][2] + 0.5], ops: D.steve.flatMap((p, i) => (i && i % 4 === 0 ? [{ walk: [(i - 4) / 20, i / 20], to: [p[0] + 0.5, p[2] + 0.5] }] : [])) }],
  // the engine keeps actors on the ground, so his height is not shown here
  shots: [{ t: [0, T], shadow: 40, cam: (u, t) => { const c = D.cam[Math.min(D.total - 1, Math.floor(t * 20))]; return { pos: V(c[0] + 0.5, c[1] + 21, c[2] + 0.5), look: V(c[3] + 0.5, c[4] + 21, c[5] + 0.5), fov: 70, roll: 0, hand: 0 }; } }],
};
