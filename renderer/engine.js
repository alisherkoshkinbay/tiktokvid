// Small voxel engine for rendering Minecraft-style shorts frame by frame.
// Runs in the browser (headless Chromium via Playwright).
import * as THREE from './node_modules/three/build/three.module.js';

export const W = 1080, H = 1920;
const loader = new THREE.TextureLoader();
const texCache = new Map();

export function tex(name) {
  if (!texCache.has(name)) {
    const t = loader.load(`textures/${name}.png`);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    // Animated textures are vertical strips: show the first frame only.
    texCache.set(name, t);
  }
  return texCache.get(name);
}

function waitTextures() {
  return new Promise(res => {
    const check = () => {
      const pending = [...texCache.values()].filter(t => !t.image || !t.image.complete);
      if (pending.length === 0) {
        for (const t of texCache.values()) {
          const img = t.image;
          if (img.height > img.width) { // animated strip
            t.repeat.set(1, img.width / img.height);
            t.offset.set(0, 1 - img.width / img.height);
          }
          t.needsUpdate = true;
        }
        res();
      } else setTimeout(check, 30);
    };
    check();
  });
}

const GRASS_TINT = new THREE.Color(0x91bd59);
const LEAF_TINT = new THREE.Color(0x77ab2f);

// Block definitions: [px, nx, py, ny, pz, nz] texture names, plus options.
const BLOCKS = {
  grass: { faces: ['grass_block_side', 'grass_block_side', 'grass_block_top', 'dirt', 'grass_block_side', 'grass_block_side'], tintTop: GRASS_TINT },
  dirt: { all: 'dirt' },
  stone: { all: 'stone' },
  deepslate: { all: 'deepslate' },
  bedrock: { all: 'bedrock' },
  oak_planks: { all: 'oak_planks' },
  oak_log: { faces: ['oak_log', 'oak_log', 'oak_log_top', 'oak_log_top', 'oak_log', 'oak_log'] },
  oak_leaves: { all: 'oak_leaves', tint: LEAF_TINT, transparent: true },
  crafting_table: { faces: ['crafting_table_side', 'crafting_table_side', 'crafting_table_top', 'oak_planks', 'crafting_table_front', 'crafting_table_front'] },
  obsidian: { all: 'obsidian' },
  diamond_block: { all: 'diamond_block' },
  gold_block: { all: 'gold_block' },
  emerald_block: { all: 'emerald_block' },
  netherrack: { all: 'netherrack' },
  sand: { all: 'sand' },
  water: { all: 'water_still', tint: new THREE.Color(0x3f76e4), transparent: true, opacity: 0.75 },
  lava: { all: 'lava_still' },
  glass: { all: 'glass', transparent: true },
  cobblestone: { all: 'cobblestone' },
  tnt: { faces: ['tnt_side', 'tnt_side', 'tnt_top', 'tnt_bottom', 'tnt_side', 'tnt_side'] },
};

function blockMaterials(type) {
  const def = BLOCKS[type];
  const names = def.faces || Array(6).fill(def.all);
  return names.map((n, i) => {
    const m = new THREE.MeshLambertMaterial({ map: tex(`block/${n}`) });
    if (def.tint) m.color = def.tint.clone();
    if (def.tintTop && i === 2) m.color = def.tintTop.clone();
    if (def.transparent) { m.transparent = true; m.alphaTest = def.opacity ? 0 : 0.5; m.opacity = def.opacity ?? 1; }
    return m;
  });
}

export class World {
  constructor(scene) { this.scene = scene; this.blocks = new Map(); }
  key(x, y, z) { return `${x},${y},${z}`; }
  set(x, y, z, type) { if (type) this.blocks.set(this.key(x, y, z), type); else this.blocks.delete(this.key(x, y, z)); }
  get(x, y, z) { return this.blocks.get(this.key(x, y, z)); }
  fill(x0, y0, z0, x1, y1, z1, type) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, type);
  }
  // Build instanced meshes; only blocks with at least one exposed face.
  build() {
    if (this.group) this.scene.remove(this.group);
    this.group = new THREE.Group();
    const byType = new Map();
    const opaque = t => t && !BLOCKS[t].transparent;
    for (const [k, t] of this.blocks) {
      const [x, y, z] = k.split(',').map(Number);
      const exposed = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([dx,dy,dz]) => !opaque(this.get(x+dx,y+dy,z+dz)));
      if (!exposed) continue;
      if (!byType.has(t)) byType.set(t, []);
      byType.get(t).push([x, y, z]);
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const m4 = new THREE.Matrix4();
    for (const [t, list] of byType) {
      const mesh = new THREE.InstancedMesh(geo, blockMaterials(t), list.length);
      list.forEach(([x, y, z], i) => { m4.makeTranslation(x + 0.5, y + 0.5, z + 0.5); mesh.setMatrixAt(i, m4); });
      this.group.add(mesh);
    }
    this.scene.add(this.group);
  }
}

// Flat textured quad (signs, item frames, maps, particles...).
export function quad(texName, w, h, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ map: tex(texName), transparent: true, alphaTest: 0.1, side: THREE.DoubleSide });
  if (opts.color) m.color = new THREE.Color(opts.color);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// Player model with a 64x64 skin (wide arms). 1 unit = 1 block, 16 px per block.
function skinBox(w, h, d, u, v, mat) {
  const g = new THREE.BoxGeometry(w / 16, h / 16, d / 16);
  const S = 64;
  const rect = (x, y, rw, rh) => [x / S, (x + rw) / S, 1 - y / S, 1 - (y + rh) / S];
  // three.js face order: +x, -x, +y, -y, +z, -z
  const faces = [
    rect(u + d + w, v + d, d, h),   // +x : character's left
    rect(u, v + d, d, h),           // -x : character's right
    rect(u + d, v, w, d),           // +y : top
    rect(u + d + w, v, w, d),       // -y : bottom
    rect(u + d, v + d, w, h),       // +z : front
    rect(u + 2 * d + w, v + d, w, h)// -z : back
  ];
  const uv = g.attributes.uv;
  faces.forEach(([u0, u1, vt, vb], f) => {
    const i = f * 4;
    uv.setXY(i, u0, vt); uv.setXY(i + 1, u1, vt); uv.setXY(i + 2, u0, vb); uv.setXY(i + 3, u1, vb);
  });
  return new THREE.Mesh(g, mat);
}

export function makePlayer(skin = 'entity/player/wide/steve') {
  const mat = new THREE.MeshLambertMaterial({ map: tex(skin), transparent: true, alphaTest: 0.5 });
  const root = new THREE.Group();
  const pivot = (mesh, px, py, pz, oy) => { const p = new THREE.Group(); p.position.set(px, py, pz); mesh.position.y = oy; p.add(mesh); root.add(p); return p; };
  const p = 1 / 16;
  const parts = {
    head: pivot(skinBox(8, 8, 8, 0, 0, mat), 0, 24 * p, 0, 4 * p),
    body: pivot(skinBox(8, 12, 4, 16, 16, mat), 0, 18 * p, 0, 0),
    rightArm: pivot(skinBox(4, 12, 4, 40, 16, mat), -6 * p, 22 * p, 0, -4 * p),
    leftArm: pivot(skinBox(4, 12, 4, 32, 48, mat), 6 * p, 22 * p, 0, -4 * p),
    rightLeg: pivot(skinBox(4, 12, 4, 0, 16, mat), -2 * p, 12 * p, 0, -6 * p),
    leftLeg: pivot(skinBox(4, 12, 4, 16, 48, mat), 2 * p, 12 * p, 0, -6 * p),
  };
  root.userData.parts = parts;
  root.userData.walk = (phase, amount = 0.8) => {
    const s = Math.sin(phase) * amount;
    parts.rightArm.rotation.x = s; parts.leftArm.rotation.x = -s;
    parts.rightLeg.rotation.x = -s; parts.leftLeg.rotation.x = s;
  };
  return root;
}

export function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById('stage').prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x78a7ff);
  scene.fog = new THREE.Fog(0x9ec3ff, 40, 90);
  const camera = new THREE.PerspectiveCamera(70, W / H, 0.05, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(0.6, 1, 0.35);
  scene.add(sun);
  return { renderer, scene, camera, ready: () => waitTextures() };
}

// Caption overlay: words in *stars* are drawn yellow.
export function setCaption(text) {
  const el = document.getElementById('caption');
  if (!text) { el.innerHTML = ''; return; }
  el.innerHTML = text.replace(/\*(.+?)\*/g, '<span class="hl">$1</span>');
}

export const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = t => Math.max(0, Math.min(1, t));
export { THREE };
