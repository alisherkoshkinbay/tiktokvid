// POV PREVIEW — the same world seen through a player's eyes: a villager girl begs you not to go,
// you run into the northern forest anyway, a Hollowed jumps you, and then the wolves find you.
const YOU = 'you';
export default {
  title: ['POV'], number: 0, duration: 17,
  card: { t0: 999, t1: 1000 }, frame: 'game',
  sun: [[0, -14, 100], [17, -14, 100]],
  windows: 0, lamps: 0, exposure: 1.6, fogScale: 1.2,
  mist: [[0, 0.3]], forestMist: [[0, 0.8], [17, 1.1]],
  shake: [[9.95, 10.4, 0.05], [10.5, 10.75, 0.02], [10.85, 11.1, 0.025], [13.7, 15.4, 0.012]],
  pov: { id: YOU, eye: 1.55, fov: 64, hp: 10, hits: [[10.0, 3]], swings: [10.45, 10.85], raise: [[12.0, 16.6]], items: ['torch', 'bread', 'rope', 'map'], sel: 0,
    stamina: (t) => Math.min(0.85, Math.max(0, (t - 3.8) / 7)) - Math.max(0, (t - 11) / 8) },
  cast: [
    { id: YOU, type: 'rook', at: [5.6, -25.6], faceTo: [5.4, -40], ops: [
      { lookAt: [0.7, 3.3], to: 'pip', pitch: 0.32 },
      { path: [3.6, 9.4], pts: [[5.4, -30], [5.4, -35], [5.4, -38.5], [5.0, -42], [5.0, -44.4], [5.4, -46.2]], run: true },
      { face: 9.45, to: 'hA', dur: 0.28 }, { lookAt: [9.5, 11.4], to: 'hA', pitch: 0.05 },
      { face: 11.5, to: 'w1', dur: 0.6 }, { lookAt: [12.3, 13.5], to: 'w1', pitch: 0.12 }, { lookAt: [13.5, 17], to: 'alpha', pitch: -0.08 },
      { walk: [14.2, 16.2], to: [5.3, -44.4], back: true },
    ] },
    { id: 'pip', type: 'villager', look: 'pip', scale: 0.72, voice: 1.8, at: [8.8, -24.6], faceTo: [6.4, -27], ops: [
      { path: [0.1, 1.0], pts: [[6.5, -27.0]], run: true }, { face: 1.0, to: YOU, dur: 0.3 }, { lookAt: [1.1, 4.4], to: YOU, pitch: -0.35 },
      { emote: [0, 5], e: 'fear' }, { talk: [1.25, 2.9] }, { act: [3.4, 4.6], name: 'cheer' }, { hide: 6 },
    ] },
    { id: 'hA', type: 'hollow', at: [8.6, -48.8], faceTo: [5.4, -46.2], visible: false, ops: [
      { show: 8.5 }, { walk: [8.6, 9.75], to: [6.7, -47.2], run: true }, { sfx: 8.8, type: 'groan', dur: 1.2, pitch: 0.85 },
      { act: [9.55, 10.1], name: 'lunge' }, { act: [9.8, 10.6], name: 'reach' }, { knock: 10.7, dir: [0.75, -0.66], dist: 1.6 }, { die: 10.95 },
    ] },
    { id: 'w1', type: 'wolf', coat: 'grey', at: [5.0, -50.0], faceTo: [5.4, -46.2], visible: false, ops: [
      { show: 11.4 }, { act: [11.4, 17], name: 'crouch' }, { act: [11.9, 17], name: 'growl' }, { sfx: 12.1, type: 'snarl', dur: 2.0, pitch: 1.0 },
      { walk: [14.4, 16.6], to: [5.1, -48.4] } ] },
    { id: 'w2', type: 'wolf', coat: 'dark', at: [3.1, -49.4], faceTo: [5.4, -46.2], visible: false, ops: [
      { show: 11.4 }, { act: [11.4, 17], name: 'crouch' }, { act: [12.4, 17], name: 'growl' }, { sfx: 12.8, type: 'snarl', dur: 1.6, pitch: 0.9 } ] },
    { id: 'w3', type: 'wolf', coat: 'tawny', at: [7.3, -50.0], faceTo: [5.4, -46.2], visible: false, ops: [
      { show: 11.4 }, { act: [11.4, 17], name: 'crouch' }, { act: [12.8, 17], name: 'growl' } ] },
    { id: 'alpha', type: 'wolf', coat: 'alpha', scale: 1.3, at: [10, -48], faceTo: [5.4, -46.2], visible: false, ops: [
      { show: 11.4 }, { act: [13.6, 15.9], name: 'howl', fin: 0.4 }, { sfx: 13.8, type: 'howl', pitch: 0.92 }, { act: [15.9, 17], name: 'growl' } ] },
  ],
  shots: [
    { t: [0, 17], shadow: 14, cam: (u, t, X) => X.pov.cam(X, t) },
  ],
  music: [
    { t: [0, 3.8], mood: 'eerie', i: 0.8 }, { t: [3.6, 9.8], mood: 'tension', i: 0.8 }, { t: 9.95, mood: 'hit' }, { t: [9.8, 12], mood: 'action', i: 0.9 },
    { t: [11.8, 17], mood: 'eerie', i: 1.0 }, { t: 13.7, mood: 'stinger', i: 0.8 },
  ],
  sfx: [
    { t: 2.0, type: 'howl', gain: 0.3, pan: -0.5, pitch: 1.1 }, { t: 6.4, type: 'twig', gain: 0.8, pan: 0.5 },
    { t: 10.0, type: 'slam', gain: 0.6 }, { t: 10.45, type: 'whoosh', gain: 0.8 }, { t: 10.85, type: 'whoosh', gain: 0.9 },
  ],
};
