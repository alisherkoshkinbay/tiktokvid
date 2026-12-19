// POV: YOUR FIRST DAY IN THE VALE — a five-minute first-person "gameplay" episode in daylight (1920x1080).
// You arrive on the east road, Pip drags you into the village, Oswin gives you a wooden sword and Tilda some bread,
// you lose a chicken chase, eat, ring the old bell and wake Bellwright, raid the bog crypt and flee the Hollowed into
// the northern forest, tame the white alpha with your bread, follow the Lantern Man to the Howling Stones and into the
// crag — where the Listener wakes. Cliffhanger into part 2.
const YOU = 'you';
const SEL = (pairs) => pairs; // readability

export default {
  title: ['POV'], number: 0, duration: 300,
  card: { t0: 999, t1: 1000 }, frame: 'landscape', raw: true,
  sun: [[0, 38, 40], [200, 30, 55], [262, 22, 65], [300, 10, 75]],
  windows: 0, lamps: 0, exposure: 1.0, fogScale: 1.6, millSpeed: 0.45,
  mist: [[0, 0.25]], forestMist: [[0, 0.5], [300, 0.6]],
  bell: [[106.2, 112.4, 0.7]],
  runes: { t: 207.0, stagger: 0.3 },
  shake: [[111.2, 113.6, 0.02], [113.8, 115.2, 0.06], [148.6, 149.0, 0.05], [256.8, 258.4, 0.07], [258.4, 262, 0.03], [270.2, 271.6, 0.05]],
  pov: {
    id: YOU, eye: 1.55, fov: 70, armScale: 0.8, armX: 0.34, armY: -0.26, hp: 10,
    items: [[0, []], [34.4, ['sword']], [46.0, ['sword', 'bread']], [127.6, ['sword', 'bread', 'torch']], [183.0, ['sword', null, 'torch']]],
    sel: SEL([[0, 0], [34.6, 0], [81.0, 1], [87.0, 0], [128.4, 0], [173.6, 1], [229.0, 2], [259.2, 0]]),
    eat: [[82.0, 85.4]],
    swings: [36.2, 36.9, 57.2, 65.6, 73.8, 75.6, 106.0, 107.4, 146.4, 147.2, 149.6, 150.4],
    raise: [[175.0, 183.0], [236.0, 256.0]],
    hp0: 6, hits: [[148.6, 3]], heals: [[83.0, 4], [190, 3]],
    stamina: (t) => Math.max(0, Math.min(0.92, (t < 51 ? 0 : t < 76 ? (t - 51) / 27 : Math.max(0, 0.92 - (t - 76) / 8)) + (t > 129 && t < 170 ? Math.min(0.7, (t - 129) / 40) : 0) + (t > 259 && t < 272 ? (t - 259) / 16 : 0))),
  },
  cast: [
    // ---------------- you ----------------
    { id: YOU, type: 'rook', at: [34, 2.0], faceTo: [20, 2], ops: [
      ...[[113.8, 115.2], [130.4, 132.2], [151.4, 152.8], [166.4, 167.8], [174.0, 175.6], [204.6, 206.0], [228.4, 229.8], [252.4, 254.2], [258.6, 259.8], [271.0, 273.0], [286.4, 288.6]].map(([a, b]) => ({ talk: [a, b], voice: 1.1 })),
      { lookAt: [0.6, 2.8], to: [28, -10], pitch: -0.12 }, { lookAt: [2.8, 5.0], to: [28, 14], pitch: -0.05 },
      { walk: [5.0, 13.0], to: [22, 2] }, { lookAt: [9.6, 16.8], to: 'pip', pitch: 0.32 },
      { path: [17.6, 26.6], pts: [[16, 1.9], [10, 1.8], [4.6, 1.4]] }, { lookAt: [17.6, 25.8], to: 'pip', pitch: 0.2 },
      { face: 26.4, to: 'oswin', dur: 0.6 }, { lookAt: [26.8, 37.8], to: 'oswin', pitch: 0.02 },
      { face: 38.2, to: 'tilda', dur: 0.6 }, { lookAt: [38.6, 47.2], to: 'tilda', pitch: 0.02 },
      { face: 47.6, to: 'pip', dur: 0.5 }, { lookAt: [47.8, 51.0], to: 'pip', pitch: 0.3 },
      // the chicken chase
      { lookAt: [51.0, 79.6], to: 'hen1', pitch: 0.3 },
      { path: [51.8, 58.6], pts: [[3.0, 2.6], [6.0, 1.6], [8.0, 0.2], [7.6, -1.6]], run: true },
      { path: [59.8, 66.6], pts: [[5.6, -1.2], [2.2, -0.8], [-0.4, 0.8], [0.4, 2.6]], run: true },
      { path: [67.8, 74.6], pts: [[2.4, 2.2], [6.2, 1.6], [7.8, -0.2], [6.8, -0.6]], run: true },
      { walk: [75.0, 75.8], to: [6.6, -0.4] },
      { face: 79.8, to: [2.0, 2.2], dur: 0.6 }, { lookAt: [80.4, 87.6], to: 'tilda', pitch: 0.05 },
      // Bellwright
      { walk: [88.2, 91.8], to: [-3.4, 1.8] }, { face: 92.0, to: 'golem', dur: 0.6 }, { lookAt: [92.0, 98.0], to: 'golem', pitch: -0.22 },
      { face: 97.8, to: 'pip', dur: 0.5 }, { lookAt: [98.2, 100.2], to: 'pip', pitch: 0.32 },
      { path: [100.4, 105.0], pts: [[-1.0, -3.2], [1.5, -6.0]] }, { face: 105.1, to: [1.0, -7.6], dur: 0.4 }, { lookAt: [105.2, 108.8], to: [1.0, -7.6], pitch: -0.95 },
      { face: 109.2, to: 'golem', dur: 0.8 }, { lookAt: [110.0, 125.0], to: 'golem', pitch: -0.32 },
      { walk: [114.0, 115.6], to: [2.6, -5.0], back: true },
      { face: 125.0, to: 'oswin', dur: 0.6 }, { lookAt: [125.4, 128.8], to: 'oswin', pitch: 0.0 }, { lookAt: [126.6, 128.4], to: 'pip', pitch: 0.3 },
      // the crypt
      { path: [129.2, 141.0], pts: [[5.4, -8], [5.0, -21.4], [-8, -21.2], [-22, -21.6], [-27, -22.2], [-29.6, -25.4], [-31.4, -28.4], [-33.4, -31.4]], run: true },
      { face: 141.2, to: [-37, -36], dur: 0.5 }, { lookAt: [141.6, 153.0], to: 'h1', pitch: 0.0 },
      { walk: [148.6, 149.2], to: [-33.0, -30.6], back: true },
      { face: 153.2, to: [-20, -34], dur: 0.4 },
      { path: [153.6, 168.0], pts: [[-22, -34.6], [-10, -35.4], [0, -35.2], [4.6, -38.2], [5.0, -44.0], [5.4, -46.0]], run: true },
      // the wolves
      { lookAt: [167.0, 171.0], to: 'w1', pitch: 0.12 }, { lookAt: [171.0, 176.0], to: 'alpha', pitch: -0.1 },
      { walk: [170.2, 171.6], to: [5.3, -44.8], back: true },
      { lookAt: [176.0, 193.0], to: 'alpha', pitch: 0.2 },
      // the Howling Stones
      { path: [194.0, 204.4], pts: [[6.0, -51.4], [6.2, -55.6], [6.0, -58.0]] },
      { lookAt: [204.6, 228.0], to: 'lantern', pitch: -0.05 }, { lookAt: [208.8, 212.0], to: [6.5, -63], pitch: 0.12 },
      // the cave
      { path: [229.6, 244.2], pts: [[6.2, -66], [6.0, -74], [6.0, -80.4], [6.0, -84.4], [6.3, -86.2]] },
      { lookAt: [244.4, 247.0], to: [2.0, -89], pitch: -0.25 }, { lookAt: [247.0, 258.2], to: 'lis', pitch: -0.45 },
      { walk: [248.0, 250.4], to: [6.3, -86.6] },
      { face: 258.4, to: [6, -70], dur: 0.35 },
      { path: [258.8, 266.8], pts: [[6.0, -84], [6.0, -80.4], [6.0, -74], [6.2, -66], [6.4, -59.0]], run: true },
      { face: 267.0, to: [6, -82], dur: 0.6 }, { lookAt: [267.6, 284.0], to: 'lis', pitch: -0.04 },
      { lookAt: [284.0, 288.0], to: 'alpha', pitch: 0.3 }, { face: 288.4, to: [30, -40], dur: 1.6 }, { lookAt: [289.0, 300], to: [40, -30], pitch: -0.18 },
    ] },

    // ---------------- the village ----------------
    { id: 'pip', type: 'villager', look: 'pip', scale: 0.72, voice: 1.8, at: [12, 2.6], faceTo: [20, 2], ops: [
      { act: [0, 9.4], name: 'look' }, { path: [9.5, 12.0], pts: [[19.4, 2.4]], run: true }, { face: 12.0, to: YOU, dur: 0.3 }, { emote: [9, 30], e: 'happy' },
      { act: [12.2, 13.6], name: 'cheer' }, { talk: [12.4, 14.0] }, { act: [14.0, 15.6], name: 'wave' }, { talk: [15.0, 16.6] },
      { face: 16.8, to: [3, 1.5], dur: 0.4 }, { path: [17.2, 24.0], pts: [[10, 1.4], [2.2, 3.0]], run: true }, { face: 24.2, to: YOU, dur: 0.4 },
      { act: [36.4, 37.8], name: 'cheer' },
      { walk: [46.6, 48.0], to: [3.4, 3.6] }, { face: 48.1, to: YOU, dur: 0.3 }, { talk: [48.6, 50.6] }, { act: [48.8, 50.6], name: 'point' }, { emote: [48, 52], e: 'grin' },
      { act: [58.4, 61.4], name: 'laugh' }, { act: [74.8, 79.6], name: 'laugh' }, { talk: [75.6, 77.0] }, { emote: [74, 80], e: 'happy' },
      { path: [88.6, 91.4], pts: [[-1.8, 3.4]], run: true }, { face: 91.5, to: 'golem', dur: 0.4 }, { face: 97.8, to: YOU, dur: 0.4 },
      { act: [98.2, 99.8], name: 'cheer' }, { talk: [98.2, 99.8] }, { emote: [98, 110], e: 'grin' },
      { path: [100.6, 103.4], pts: [[0.4, -3.0]], run: true }, { face: 103.5, to: 'golem', dur: 0.4 }, { act: [110.4, 114], name: 'scared' }, { emote: [110, 116], e: 'fear' },
      { act: [120.4, 124], name: 'cheer' }, { emote: [116, 130], e: 'happy' },
      { walk: [125.2, 126.4], to: [1.6, -3.6] }, { face: 126.5, to: YOU, dur: 0.3 }, { talk: [126.6, 128.2] }, { act: [126.8, 128.4], name: 'reach' },
    ] },
    { id: 'oswin', type: 'villager', look: 'oswin', hold: 'staff', voice: 0.75, at: [-1.2, -1.8], faceTo: [4.6, 1.4], ops: [
      { walk: [25.0, 27.4], to: [2.2, 0.0] }, { face: 27.5, to: YOU, dur: 0.4 }, { emote: [25, 34], e: 'smile' }, { lookAt: [27.6, 38], to: YOU },
      { talk: [27.6, 30.2] }, { act: [29.0, 30.0], name: 'nod' }, { talk: [31.0, 33.6] }, { emote: [31, 33.6], e: 'worry' }, { act: [33.0, 34.6], name: 'reach' },
      { walk: [88.0, 91.0], to: [-4.6, -1.2] }, { face: 91.1, to: 'golem', dur: 0.5 }, { talk: [91.4, 94.4] }, { act: [91.6, 93.4], name: 'point' }, { talk: [95.0, 97.6] },
      { lookAt: [93.6, 98], to: YOU }, { emote: [110, 116], e: 'surprise' }, { emote: [116, 124], e: 'smile' },
      { walk: [122.0, 124.6], to: [-0.6, -3.8] }, { face: 124.7, to: YOU, dur: 0.4 }, { talk: [125.2, 127.4] }, { emote: [125, 128], e: 'worry' }, { act: [125.6, 127.6], name: 'point' },
    ] },
    { id: 'tilda', type: 'villager', look: 'tilda', voice: 1.25, at: [3.0, -3.9], faceTo: [3, 5], ops: [
      { emote: [0, 40], e: 'smile' }, { act: [18, 22], name: 'hips' },
      { walk: [38.0, 40.4], to: [4.4, -0.8] }, { face: 40.5, to: YOU, dur: 0.4 }, { lookAt: [40.6, 47], to: YOU },
      { talk: [40.6, 42.6] }, { emote: [40.6, 47], e: 'happy' }, { talk: [43.2, 45.2] }, { act: [44.6, 46.2], name: 'reach' }, { walk: [48.0, 50.0], to: [1.0, -3.6] }, { face: 50.1, to: [4, 1], dur: 0.4 },
      { act: [58.0, 61.0], name: 'laugh' }, { act: [74.8, 79.4], name: 'laugh' }, { emote: [56, 80], e: 'grin' }, { act: [80.4, 84], name: 'hips' },
    ] },
    { id: 'farmer', type: 'villager', look: 'farmer', hold: 'pitchfork', at: [7.6, 7.2], faceTo: [4, 3], ops: [
      { act: [74.8, 78.6], name: 'laugh' }, { emote: [74, 80], e: 'grin' }, { emote: [110, 116], e: 'surprise' } ] },
    { id: 'hen1', type: 'chicken', at: [1.2, 4.8], faceTo: [3, 6], ops: [
      { act: [0, 51.0], name: 'peck' }, { sfx: 49.0, type: 'cluck' },
      { path: [51.2, 57.9], pts: [[2.2, 2.6], [6.0, 1.8], [8.6, 0.6], [8.4, -2.0]], run: true }, { act: [51.2, 52.2], name: 'flap' }, { sfx: 51.2, type: 'flap' }, { sfx: 51.3, type: 'cluck' },
      { act: [56.6, 57.8], name: 'flap' }, { sfx: 57.0, type: 'flap' }, { sfx: 57.3, type: 'cluck' },
      { path: [58.6, 65.6], pts: [[5.6, -1.6], [2.0, -1.4], [-1.2, 0.4], [0.0, 3.0]], run: true }, { act: [65.0, 66.4], name: 'flap' }, { sfx: 65.4, type: 'flap' }, { sfx: 65.6, type: 'cluck' },
      { path: [66.6, 73.6], pts: [[3.0, 1.8], [6.6, 1.2], [8.4, -0.8], [5.8, -0.9]], run: true }, { act: [73.2, 74.6], name: 'flap' }, { sfx: 73.6, type: 'flap' }, { sfx: 73.9, type: 'cluck' },
      { act: [74.6, 75.4], name: 'peck' }, { walk: [75.3, 76.6], to: [4.8, -0.2], run: true }, { act: [75.3, 76.6], name: 'flap' }, { sfx: 75.7, type: 'cluck' }, { act: [76.6, 300], name: 'peck' },
    ] },
    { id: 'hen2', type: 'chicken', at: [-0.4, 5.4], faceTo: [-2, 2], feathers: [176, 110, 60], ops: [{ act: [0, 300], name: 'peck' }, { sfx: 22.4, type: 'cluck' }] },
    { id: 'sheep1', type: 'sheep', at: [10.2, 6.4], faceTo: [6, 2], ops: [{ act: [0, 300], name: 'graze' }, { sfx: 30.0, type: 'baa' }, { sfx: 77.0, type: 'baa' }] },

    // ---------------- Bellwright ----------------
    { id: 'golem', type: 'bellwright', at: [-7.5, 0.5], faceTo: [0, 0.5], ops: [
      { act: [0, 113.6], name: 'kneel', fout: 2.6 }, { act: [110.6, 300], name: 'eyes', fin: 0.7 }, { act: [111.2, 300], name: 'rise' }, { act: [106.2, 300], name: 'ring', fin: 1.0 },
      { sfx: 110.6, type: 'ignite' }, { sfx: 111.2, t1: 113.6, type: 'rumble' },
      { act: [113.8, 115.2], name: 'roar' }, { sfx: 113.8, t1: 115.2, type: 'roar' },
      { walk: [116.2, 119.6], to: [-2.4, -3.2] }, { face: 119.7, to: YOU, dur: 0.5 }, { lookAt: [119.8, 128], to: YOU, pitch: 0.4 },
      { act: [120.2, 122.6], name: 'wave' }, { act: [122.8, 124.0], name: 'nod' } ] },

    // ---------------- the bog crypt ----------------
    { id: 'h1', type: 'hollow', at: [-37.6, -36.4], faceTo: [-33.4, -31.4], visible: false, ops: [
      { show: 142.6 }, { act: [142.6, 143.8], name: 'stagger' }, { sfx: 142.8, type: 'groan', dur: 1.6, pitch: 0.9 }, { walk: [143.8, 146.2], to: [-34.4, -32.6] },
      { act: [145.6, 146.4], name: 'reach' }, { knock: 147.3, dir: [-0.7, -0.7], dist: 1.6 }, { die: 147.5 } ] },
    { id: 'h2', type: 'hollow', at: [-35.0, -37.2], faceTo: [-33.4, -31.4], visible: false, ops: [
      { show: 144.0 }, { sfx: 144.2, type: 'groan', dur: 1.4, pitch: 1.15 }, { walk: [144.6, 148.2], to: [-33.6, -32.4] }, { act: [148.0, 148.7], name: 'lunge' },
      { act: [148.7, 150], name: 'reach' }, { knock: 150.5, dir: [-0.3, -1], dist: 1.6 }, { die: 150.7 } ] },
    { id: 'h3', type: 'hollow', at: [-39.6, -34.4], faceTo: [-33.4, -31.4], visible: false, ops: [
      { show: 150.8 }, { sfx: 151.0, type: 'groan', dur: 1.8, pitch: 0.8 }, { walk: [151.0, 156], to: [-35.6, -32.6] }, { act: [154, 158], name: 'reach' }, { hide: 170 } ] },
    { id: 'h4', type: 'hollow', at: [-36.8, -38.6], faceTo: [-33.4, -31.4], visible: false, ops: [
      { show: 151.2 }, { sfx: 151.6, type: 'groan', dur: 1.4, pitch: 1.05 }, { walk: [151.4, 156], to: [-34.8, -34.0] }, { act: [154, 158], name: 'reach' }, { hide: 170 } ] },
    { id: 'h5', type: 'hollow', at: [-33.0, -37.8], faceTo: [-33.4, -31.4], visible: false, ops: [
      { show: 151.6 }, { walk: [151.6, 156], to: [-32.8, -34.2] }, { act: [154, 158], name: 'reach' }, { hide: 170 } ] },

    // ---------------- the pack ----------------
    { id: 'w1', type: 'wolf', coat: 'grey', at: [5.0, -50.0], faceTo: [5.4, -46.0], visible: false, ops: [
      { show: 166.0 }, { act: [166, 186], name: 'crouch' }, { act: [166.6, 183], name: 'growl' }, { sfx: 167.0, type: 'snarl', dur: 2.0, pitch: 1.0 },
      { act: [186, 300], name: 'sit' }, { act: [190, 196], name: 'wag' } ] },
    { id: 'w2', type: 'wolf', coat: 'dark', at: [2.6, -48.4], faceTo: [5.4, -46.0], visible: false, ops: [
      { show: 166.0 }, { act: [166, 186], name: 'crouch' }, { act: [167.2, 183], name: 'growl' }, { sfx: 168.0, type: 'snarl', dur: 1.6, pitch: 0.9 }, { act: [186, 300], name: 'sit' } ] },
    { id: 'w3', type: 'wolf', coat: 'tawny', at: [8.0, -49.6], faceTo: [5.4, -46.0], visible: false, ops: [
      { show: 166.0 }, { act: [166, 186], name: 'crouch' }, { act: [167.8, 183], name: 'growl' }, { act: [186, 300], name: 'sit' }, { act: [187, 192], name: 'wag' } ] },
    { id: 'alpha', type: 'wolf', coat: 'alpha', scale: 1.3, at: [10, -48], faceTo: [5.4, -46.0], visible: false, ops: [
      { show: 166.0 }, { act: [170.6, 173.4], name: 'howl', fin: 0.4 }, { sfx: 170.8, type: 'howl', pitch: 0.92 }, { act: [173.6, 176], name: 'growl' },
      { walk: [177.0, 180.4], to: [6.4, -47.2] }, { face: 180.5, to: YOU, dur: 0.3 }, { act: [180.6, 183.0], name: 'sniff' }, { lookAt: [180.6, 193], to: YOU, pitch: 0.25 },
      { sfx: 183.0, type: 'eat', t1: 184.6 }, { act: [184.6, 192], name: 'wag' }, { act: [186.4, 189], name: 'tilt' }, { sfx: 185.0, type: 'whine', pitch: 1.25 }, { sfx: 186.0, type: 'pop' },
      { path: [193.2, 203.6], pts: [[6.6, -52.0], [6.6, -56.6], [7.2, -59.4]] }, { face: 203.8, to: 'lantern', dur: 0.5 }, { act: [206.0, 212], name: 'alert' },
      { path: [228.6, 236.0], pts: [[6.6, -66], [6.4, -74]] }, { act: [236.2, 244], name: 'whine' }, { sfx: 237, type: 'whine', pitch: 1.1 },
      { walk: [260.2, 266.6], to: [7.4, -60.2], run: true }, { face: 266.8, to: [6, -82], dur: 0.4 }, { act: [267.2, 276], name: 'growl' }, { sfx: 267.6, type: 'snarl', dur: 2.4, pitch: 0.75 },
      { act: [278.4, 283.6], name: 'howl', fin: 0.5 }, { sfx: 278.6, type: 'howl', pitch: 0.95 }, { face: 284.2, to: YOU, dur: 0.5 }, { act: [285, 300], name: 'wag' } ] },

    // ---------------- the Lantern Man ----------------
    { id: 'lantern', type: 'villager', look: 'lantern', scale: 1.12, hold: 'lantern', at: [6.4, -66.4], faceTo: [6, -58], visible: false, ops: [
      { act: [0, 300], name: 'lit' }, { show: 204.4, fx: 'tp' }, { act: [207.0, 211.4], name: 'lift', fin: 0.8 },
      { face: 213.0, to: [6, -80], dur: 0.8 }, { act: [213.8, 216.6], name: 'point' }, { face: 217.0, to: YOU, dur: 0.6 }, { lookAt: [217.4, 220], to: YOU },
      { path: [220.4, 228.4], pts: [[6.6, -72], [6.0, -79.4], [6.0, -82.4]] }, { hide: 228.5 } ] },

    // ---------------- the Listener ----------------
    { id: 'lis', type: 'listener', scale: 1.3, at: [6.6, -90.4], faceTo: [1.0, -88.4], ops: [
      { act: [0, 300], name: 'crouch' }, { act: [249.0, 300], name: 'glow', fin: 3.0 }, { act: [252.0, 262], name: 'listen', fin: 1.2 },
      { lookAt: [252.4, 262], to: YOU }, { sfx: 246.0, type: 'breath', dur: 3.4 }, { sfx: 250.6, type: 'breath', dur: 2.6 },
      { act: [256.8, 258.4], name: 'roar' }, { sfx: 256.8, t1: 258.6, type: 'roar' },
      { walk: [259.4, 268.0], to: [6.0, -80.8] }, { act: [268.0, 276.0], name: 'reach' }, { act: [270.2, 271.6], name: 'roar' }, { sfx: 270.2, t1: 271.8, type: 'roar' },
      { act: [262, 300], name: 'listen', fin: 1.0 }, { lookAt: [268, 282], to: YOU },
      { walk: [278.0, 286.0], to: [6.6, -90.0], back: true } ] },
  ],
  shots: [
    { t: [0, 300], shadow: 18, cam: (u, t, X) => X.pov.cam(X, t) },
  ],
  music: [
    { t: [0, 26], mood: 'pastoral', i: 0.8 }, { t: [26, 50.6], mood: 'dawn', i: 0.6 },
    { t: [50.6, 76], mood: 'action', i: 0.7 }, { t: [76, 100], mood: 'pastoral', i: 0.7 },
    { t: [100, 110.4], mood: 'tension', i: 0.6 }, { t: 110.6, mood: 'hit' }, { t: [113.6, 120], mood: 'eerie', i: 0.7 }, { t: [119.8, 129], mood: 'dawn', i: 0.8 },
    { t: [129, 142], mood: 'tension', i: 0.7 }, { t: 142.6, mood: 'stinger', i: 0.8 }, { t: [142.4, 166], mood: 'action', i: 1.0 },
    { t: 166.2, mood: 'hit' }, { t: [166, 180], mood: 'eerie', i: 0.9 }, { t: [180, 204], mood: 'forest', i: 0.9 },
    { t: [204, 229], mood: 'eerie', i: 0.8 }, { t: 207.0, mood: 'stinger', i: 0.6 }, { t: [229, 252], mood: 'tension', i: 0.5 }, { t: [252, 256.6], mood: 'riser' }, { t: 256.8, mood: 'hit' },
    { t: [256.8, 270], mood: 'action', i: 1.0 }, { t: [270, 286], mood: 'eerie', i: 0.8 }, { t: [286, 300], mood: 'dawn', final: true },
  ],
  sfx: [
    { t: 34.4, type: 'pop' }, { t: 36.2, type: 'swoosh' }, { t: 36.9, type: 'swoosh' }, { t: 46.0, type: 'pop' },
    { t: 57.2, type: 'swoosh' }, { t: 65.6, type: 'swoosh' }, { t: 73.8, type: 'swoosh' }, { t: 75.6, type: 'swoosh' },
    { t: 82.0, t1: 85.4, type: 'eat' }, { t: 83.2, type: 'pop', gain: 0.6 },
    { t: 106.0, type: 'creak' }, { t: 107.4, type: 'creak' }, { t: 127.6, type: 'pop' },
    { t: 146.4, type: 'swoosh' }, { t: 147.2, type: 'swoosh' }, { t: 148.6, type: 'hurt', gain: 0.8 }, { t: 149.6, type: 'swoosh' }, { t: 150.4, type: 'swoosh' },
    { t: 158.0, type: 'twig', gain: 0.7 },
    ...[57, 60, 62, 64, 67, 69, 72, 74, 76].map((m, k) => ({ t: +(207.0 + k * 0.3 + 0.15).toFixed(2), type: 'rune', m, gain: 0.7, pan: Math.sin(k * 0.7) * 0.5 })),
    { t: 238.0, type: 'drip', gain: 0.8, pan: 0.3 }, { t: 241.6, type: 'drip', gain: 0.7, pan: -0.4 }, { t: 245.2, type: 'drip', gain: 0.8 },
    { t: 256.8, t1: 260.4, type: 'rumble' }, { t: 270.2, t1: 272, type: 'rumble' },
  ],
};
