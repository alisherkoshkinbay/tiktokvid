// Camera preview for datapacks made with java/film.py: approximate blocks, vertical frame, the builder shown as a white pillar.
import { B } from '../blocks.js';
import { V } from '../engine/util.js';
const MAP = [[/^water/, B.WATER], [/lantern|torch|candle|shroom/, B.LITWIN], [/leaves|azalea$/, B.LEAVES], [/^glass/, B.GLASS], [/bed\[|cake/, B.WOOL], [/tulip|poppy|allium|flowering/, B.POPPY], [/dandelion|daisy|cornflower|fern|azalea/, B.DANDE], [/short_grass/, B.TGRASS],
  [/moss/, B.MOSSB], [/dark_oak|spruce_planks|spruce_stairs/, B.DARK], [/stripped|_log/, B.LOG], [/fence/, B.BEAM], [/gravel|path|coarse/, B.GRAVEL], [/sand/, B.SAND], [/copper/, B.BRICK], [/gold/, B.HAY], [/coral|prismarine/, B.SLATE], [/stone|anvil/, B.SBRICK], [/furnace|smoker|cauldron|barrel|chest/, B.FURN], [/crafting|enchant|loom|table|bookshelf|jukebox|composter/, B.CRAFT]];
const id = (n) => (n === 'air' ? 0 : (MAP.find(([r]) => r.test(n)) ?? [0, B.PLANKS])[1]);
const HIDE = /light\[|carpet|trapdoor|ladder|chain/;
export function preview(D) {
  const T = D.total / 20, blocks = D.blocks.filter((b) => !HIDE.test(b[4]));
  const events = blocks.map(([t, x, y, z, n]) => ({ t: [t / 20, t / 20], blocks: [[x, y + 21, z, id(n)]] }));
  D.starts.forEach((s, i) => [0.45, 0.95].forEach((u) => { // where the builder stands in the middle and at the end of each shot
    const e = D.starts[i + 1] ?? D.total, k = Math.floor(s + (e - s) * u), p = D.steve[k].slice(0, 3).map(Math.round);
    for (const dy of [0, 1]) events.push({ t: [k / 20, k / 20], blocks: [[p[0], p[1] + 21 + dy, p[2], B.WOOL]] }, { t: [(k + 1) / 20, (k + 1) / 20], blocks: [[p[0], p[1] + 21 + dy, p[2], 0]] });
  }));
  return {
    world: 'plains', duration: T, exposure: 1.5, sun: [[0, 45, 60]], fogScale: 1.6, build: events, cast: [], sampleTimes: D.starts.flatMap((s, i) => [0.45, 0.95].map((u) => (Math.floor(s + ((D.starts[i + 1] ?? D.total) - s) * u) + 0.5) / 20)),
    setup(w) {
      for (let x = -60; x <= 60; x++) for (let z = -62; z <= 40; z++) for (let y = 21; y < 63; y++) w.set(x, y, z, 0);
      for (let x = -60; x <= 60; x++) for (let z = -62; z <= 40; z++) w.set(x, 20, z, B.GRASS);
      for (const [x, z, h] of D.hills ?? []) for (let y = 0; y < h; y++) w.set(x, 21 + y, z, y === h - 1 ? B.GRASS : B.DIRT);
      let s = 1; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (const [x, y, z] of D.trees ?? []) w.tree(x, y + 20, z, R, false);
    },
    shots: [{ t: [0, T], shadow: 34, cam: (u, t) => { const c = D.cam[Math.min(D.total - 1, Math.floor(t * 20))]; return { pos: V(c[0] + 0.5, c[1] + 21, c[2] + 0.5), look: V(c[3] + 0.5, c[4] + 21, c[5] + 0.5), fov: 70, roll: 0, hand: 0 }; } }],
  };
}
