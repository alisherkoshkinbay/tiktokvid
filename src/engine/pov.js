// First-person ("POV") mode: the camera rides an invisible actor's eyes, a held torch and arm sit in the bottom-right
// of the frame, and an original HUD (health bar, stamina bar, item bar, crosshair, damage flash) is drawn on top.
// Chapter config:  pov: { id, eye: 1.55, swings: [t...], hits: [[t, dmg]...], hp: 10, items: [...], sel: 0, hudFrom, hudTo }
import * as THREE from 'three';
import { V, seg, n1, clamp01, ease } from './util.js';

// small pixel textures painted on a canvas (nearest filtering keeps the block look)
function pixTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  let s = 1234567; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, gg, b] = paint(x, y, rnd); g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`; g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const jit = (c, r, k) => c.map((v) => v * (1 - k + 2 * k * r));

export function makePov(scene, camera, CH) {
  const P = CH.pov; if (!P) return null;
  scene.add(camera);
  const vm = new THREE.Group(); vm.scale.setScalar(P.armScale ?? 1); camera.add(vm);

  // sleeve: dark green wool with a leather cuff; hand: warm skin; torch: oak stick with a glowing coal head
  const sleeveT = pixTex(8, 16, (x, y, r) => (y < 3 ? jit([96, 62, 38], r(), 0.12) : jit([58, 86, 62], r(), 0.1).map((v, i) => v * (x === 0 || x === 7 ? 0.8 : 1))));
  const skinT = pixTex(8, 8, (x, y, r) => jit([214, 164, 128], r(), 0.05).map((v) => v * (y === 7 ? 0.88 : 1)));
  const stickT = pixTex(4, 16, (x, y, r) => jit([116, 82, 48], r(), 0.12).map((v) => v * (x === 0 ? 0.8 : 1)));
  const coalT = pixTex(4, 4, (x, y, r) => [255, 150 + 90 * r(), 40 + 50 * r()]);
  const vmMats = [];
  const lam = (map) => { const m = new THREE.MeshBasicMaterial({ map, color: 0x6a5a50 }); vmMats.push(m); return m; }; // self-lit: a point light this close would blow it out
  const arm = new THREE.Group(); vm.add(arm);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.46), lam(sleeveT)); sleeve.position.set(0, 0, 0.16); arm.add(sleeve);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.13), lam(skinT)); hand.position.set(0, 0.005, -0.12); arm.add(hand);
  const torch = new THREE.Group(); torch.position.set(0, 0.03, -0.13); torch.rotation.x = 0.25; arm.add(torch);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.045), lam(stickT)); stick.position.y = 0.08; torch.add(stick);
  const coalM = new THREE.MeshBasicMaterial({ map: coalT, color: 0xffffff });
  const coal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), coalM); coal.position.y = 0.26; torch.add(coal);
  const flames = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd070 : 0xff8a30, transparent: true, opacity: 0.9, depthWrite: false })); torch.add(m); flames.push(m); }
  const light = new THREE.PointLight(0xff9a48, 0, 16, 1.3); light.position.set(0, 0.4, 0); torch.add(light);
  // other held items: a wooden sword and a loaf of bread (original pixel textures)
  const bladeT = pixTex(4, 16, (x, y, r) => jit([196, 160, 104], r(), 0.08).map((v) => v * (x === 0 ? 0.78 : x === 3 ? 1.08 : 1) * (y === 0 ? 0.85 : 1)));
  const guardT = pixTex(8, 2, (x, y, r) => jit([92, 62, 36], r(), 0.1));
  const crustT = pixTex(8, 8, (x, y, r) => jit(y < 2 ? [150, 86, 34] : (x + y) % 5 === 0 ? [214, 160, 86] : [186, 116, 48], r(), 0.08));
  const sword = new THREE.Group(); sword.position.set(0, 0.03, -0.13); sword.rotation.x = 0.35; arm.add(sword);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), lam(stickT)); grip.position.y = 0.02; sword.add(grip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.05), lam(guardT)); guard.position.y = 0.095; sword.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.025), lam(bladeT)); blade.position.y = 0.32; sword.add(blade);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.025), lam(bladeT)); tip.position.y = 0.555; sword.add(tip);
  const bread = new THREE.Group(); bread.position.set(-0.02, 0.07, -0.16); bread.rotation.set(0.2, 0.5, 0); arm.add(bread);
  const loaf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.11), lam(crustT)); bread.add(loaf);
  const HELD = { torch, sword, bread };
  vm.traverse((o) => { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 10; });
  vm.traverse((o) => { o.frustumCulled = false; });
  // keyed values: a constant, or [[t, value], ...] (value holds from its time on)
  const key = (v, t, d) => { if (v === undefined) return d; if (!Array.isArray(v) || !Array.isArray(v[0])) return v; let out = v[0][1]; for (const [kt, kv] of v) if (t >= kt) out = kv; return out; };
  const lastSwitch = (t) => { if (!Array.isArray(P.sel)) return -1e9; let last = -1e9; for (const [kt] of P.sel) if (kt <= t && kt > 0) last = kt; return last; };
  const itemsAt = (t) => key(P.items, t, ['torch']);
  const heldAt = (t) => itemsAt(t)[key(P.sel, t, 0)] || 'hand';
  const NAMES = { torch: 'Torch', sword: 'Wooden Sword', bread: 'Bread', rope: 'Rope', map: 'Map', key: 'Old Key', hand: '' };

  const hits = (P.hits || []).map((h) => (Array.isArray(h) ? h : [h, 2]));
  const hpAt = (t) => { let hp = P.hp0 ?? P.hp ?? 10; for (const [ht, d] of hits) hp -= d * ease(seg(t, ht, ht + 0.35)); for (const [ht, d] of P.heals || []) hp += d * ease(seg(t, ht, ht + 1)); return Math.max(0, Math.min(P.hp ?? 10, hp)); };
  const hurtAt = (t) => { let k = 0; for (const [ht] of hits) if (t >= ht && t < ht + 0.7) k = Math.max(k, Math.pow(1 - (t - ht) / 0.7, 1.6)); return k; };

  return {
    // camera for a pov shot: eye position on the actor, look from its yaw + head yaw/pitch, walking bob
    cam: (X, t, o = {}) => {
      const s = X.A(P.id); const f = X.feet(P.id); const run = s.run ? 1.5 : 1;
      const bob = s.walkAmt * run;
      const yaw = s.yaw + s.headYaw + (o.yaw ?? 0), pitch = -s.headPitch + (o.pitch ?? 0) + Math.abs(Math.cos(s.phase)) * 0.012 * bob;
      const fw = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const side = V(Math.cos(yaw), 0, -Math.sin(yaw));
      const pos = V(f.x, f.y + (P.eye ?? 1.55) * (s.crouchK ?? 1) - Math.abs(Math.sin(s.phase)) * 0.055 * bob, f.z).addScaledVector(side, Math.sin(s.phase) * 0.03 * bob);
      return { pos, look: pos.clone().addScaledVector(fw, 4), fov: o.fov ?? P.fov ?? 62, roll: Math.sin(s.phase) * 0.008 * bob + (o.roll ?? 0), hand: o.hand ?? 0.6 };
    },
    update(t, X) {
      const s = X.A(P.id); const bob = s.walkAmt * (s.run ? 1.5 : 1);
      let sw = 0; for (const st of P.swings || []) if (t >= st && t < st + 0.42) { const u = (t - st) / 0.42; sw = Math.sin(Math.PI * Math.min(1, u * 1.6)) * (u < 0.62 ? 1 : 1 - (u - 0.62) / 0.38); }
      const raise = P.raise ? Math.max(...P.raise.map(([a, b]) => (t < a || t > b ? 0 : Math.min(1, (t - a) / 0.4, (b - t) / 0.4)))) : 0;
      const hurt = hurtAt(t);
      const held = heldAt(t); for (const k in HELD) HELD[k].visible = k === held;
      const ls = lastSwitch(t); const dip = t - ls < 0.4 ? Math.sin(Math.PI * (t - ls) / 0.4) : 0;
      let eat = 0; for (const [a, b] of P.eat || []) if (t >= a && t < b) eat = Math.min(1, (t - a) / 0.3, (b - t) / 0.3);
      const chew = eat * Math.abs(Math.sin(t * 9)) ;
      const day = key(P.shade, t, 1 - 0.58 * (X.nightRaw ?? 0)); for (const m of vmMats) m.color.setScalar(0.42 + 0.5 * day);
      arm.position.set((P.armX ?? 0.24) + Math.sin(s.phase) * 0.018 * bob, (P.armY ?? -0.2) + Math.abs(Math.cos(s.phase)) * 0.022 * bob + raise * 0.035 - sw * 0.05 - hurt * 0.04 - dip * 0.22 + eat * 0.1 + chew * 0.03, -0.4 - sw * 0.1 + eat * 0.08);
      arm.position.x -= eat * 0.2;
      arm.rotation.set(0.12 - sw * 1.05 + raise * 0.12 + n1(t * 0.7, 3) * 0.02, -0.12 + sw * 0.35, -0.05 - sw * 0.25 + hurt * 0.12);
      const on = (1 - seg(t, P.out ?? 1e9, (P.out ?? 1e9) + 0.3)) * (held === 'torch' ? 1 : 0);
      const fl = 1 + 0.18 * n1(t * 9, 1) + 0.1 * n1(t * 23, 2);
      light.intensity = on * (2.2 + 0.8 * raise) * fl; coalM.color.setScalar(0.4 + 0.6 * on * fl);
      flames.forEach((m, i) => { const ph = (t * (1.6 + i * 0.23) + i * 0.37) % 1; m.visible = on > 0.05; m.position.set(Math.sin(i * 2.1 + t * 3) * 0.018, 0.29 + ph * 0.11, Math.cos(i * 1.7 + t * 2.4) * 0.018); m.scale.setScalar(1.2 * (1 - ph)); m.material.opacity = 0.9 * (1 - ph) * on; });
    },
    // HUD drawn in screen space after the 3D frame (W x H canvas)
    hud(g, t, W, H, rect) {
      const R = rect || { x: 0, y: 0, w: W, h: H }; const game = R.h < H * 0.9 || W > H;
      const k = game ? R.h / 1080 * 0.95 : W / 1080; const a = seg(t, P.hudFrom ?? 0, (P.hudFrom ?? 0) + 0.5) * (1 - seg(t, P.hudTo ?? 1e9, (P.hudTo ?? 1e9) + 0.5)); if (a <= 0) return;
      const hurt = hurtAt(t);
      const cx = R.x + R.w / 2, cy = R.y + R.h / 2, D = Math.max(R.w, R.h);
      if (hurt > 0) { const gr = g.createRadialGradient(cx, cy, D * 0.2, cx, cy, D * 0.65); gr.addColorStop(0, 'rgba(160,0,0,0)'); gr.addColorStop(1, `rgba(170,8,8,${0.62 * hurt})`); g.fillStyle = gr; g.fillRect(R.x, R.y, R.w, R.h); }
      g.save(); g.globalAlpha = a;
      // crosshair: four short ticks
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (const [dx, dy, w, h] of [[-14, -1.5, 9, 3], [5, -1.5, 9, 3], [-1.5, -14, 3, 9], [-1.5, 5, 3, 9]]) g.fillRect(cx + dx * k, cy + dy * k, w * k, h * k);
      // item bar
      const items = itemsAt(t), selI = key(P.sel, t, 0), n = 5, sz = 132 * k, gap = 14 * k, bw = n * sz + (n - 1) * gap, bx = cx - bw / 2, by = game ? R.y + R.h - sz - 14 * k : H * 0.79;
      for (let i = 0; i < n; i++) {
        const x = bx + i * (sz + gap); const sel = i === selI;
        g.fillStyle = 'rgba(16,14,22,0.62)'; rr(g, x, by, sz, sz, 16 * k); g.fill();
        g.lineWidth = (sel ? 6 : 3) * k; g.strokeStyle = sel ? '#ffd28a' : 'rgba(220,214,200,0.45)'; rr(g, x, by, sz, sz, 16 * k); g.stroke();
        if (items[i]) {
          let since = 1e9; if (Array.isArray(P.items) && Array.isArray(P.items[0])) for (const [kt, kv] of P.items) if (kt <= t && kt > 0 && kv[i] && (!itemsAt(kt - 0.01)[i])) since = t - kt;
          const pop = since < 0.6 ? 1 + 0.5 * Math.sin(Math.PI * since / 0.6) : 1;
          if (since < 1.2) { g.fillStyle = `rgba(255,220,140,${0.5 * (1 - since / 1.2)})`; rr(g, x, by, sz, sz, 16 * k); g.fill(); }
          icon(g, items[i], x + sz / 2, by + sz / 2, 8 * k * pop, t);
        }
      }
      // item name shown briefly after switching
      const sinceSel = t - lastSwitch(t); const nm = NAMES[heldAt(t)] ?? '';
      if (nm && sinceSel < 2.2) { g.save(); g.globalAlpha *= Math.min(1, (2.2 - sinceSel) / 0.5); g.font = `800 ${Math.round(34 * k)}px Inter, sans-serif`; g.textAlign = 'center'; g.lineWidth = 6 * k; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.fillStyle = '#fff'; const ny = by - 140 * k; g.strokeText(nm, cx, ny); g.fillText(nm, cx, ny); g.restore(); }
      // health: segmented bar with an ember icon; stamina below it
      const hp = hpAt(t), max = P.hp ?? 10, segW = 53 * k, segH = 26 * k, sg = 6 * k, hx = bx + 72 * k, hy = by - 84 * k;
      ember(g, bx + 26 * k, hy + segH / 2, 6 * k, t, hurt);
      const shake = hurt * 6 * k;
      for (let i = 0; i < max; i++) {
        const fill = clamp01(hp - i); const x = hx + i * (segW + sg) + (hurt ? n1(t * 40, i) * shake : 0);
        g.fillStyle = 'rgba(16,10,12,0.7)'; g.fillRect(x - 2 * k, hy - 2 * k, segW + 4 * k, segH + 4 * k);
        if (fill > 0) { g.fillStyle = hp < 3.5 ? (Math.sin(t * 14) > 0 ? '#ff4a3a' : '#b81e1e') : '#e0392e'; g.fillRect(x, hy, segW * fill, segH); g.fillStyle = 'rgba(255,190,170,0.55)'; g.fillRect(x, hy, segW * fill, 5 * k); }
      }
      const stam = clamp01(1 - (P.stamina ? P.stamina(t) : 0));
      g.fillStyle = 'rgba(16,10,12,0.7)'; g.fillRect(hx - 2 * k, hy + segH + 10 * k, max * (segW + sg) - sg + 4 * k, 12 * k);
      g.fillStyle = '#f2c14e'; g.fillRect(hx, hy + segH + 12 * k, (max * (segW + sg) - sg) * stam, 8 * k);
      g.restore();
    },
  };
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// tiny pixel-art icons (p = one art pixel)
const ICONS = {
  torch: ['....YY..', '...YOOY.', '...OOO..', '....B...', '...B....', '..B.....', '.B......', 'B.......'],
  bread: ['........', '..TTTT..', '.TLLLLT.', 'TLTLTLLT', 'TLLLLLLT', '.TTTTTT.', '........', '........'],
  rope: ['..RRRR..', '.R....R.', 'R..RR..R', 'R.R..R.R', 'R.R..R.R', 'R..RR..R', '.R....R.', '..RRRR..'],
  map: ['PPPPPPP.', 'P.G..GP.', 'PG.GG.P.', 'P..XG.P.', 'PGG..GP.', 'P.G.G.P.', 'PPPPPPP.', '........'],
  sword: ['......SS', '.....SWS', '....SWS.', '...SWS..', 'B.SWS...', '.BBS....', '.HB.....', 'H.B.....'],
  key: ['..KKK...', '.K...K..', '.K...K..', '..KKK...', '...K....', '...KK...', '...K....', '...KK...'],
};
const PAL = { S: '#8a6a3a', W: '#e0c48a', H: '#6a4424', Y: '#ffe07a', O: '#ff8a30', B: '#8a5a30', T: '#9a5a22', L: '#e0a85a', R: '#c8a46a', P: '#e8dcc0', G: '#5a8a4a', X: '#d03030', K: '#e0c040' };
function icon(g, name, cx, cy, p, t) {
  const art = ICONS[name]; if (!art) return; const x0 = cx - 4 * p, y0 = cy - 4 * p;
  art.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch === '.') return; g.fillStyle = PAL[ch]; g.fillRect(x0 + x * p, y0 + y * p, p + 0.5, p + 0.5); }));
}
function ember(g, cx, cy, p, t, hurt) {
  const art = ['..R.R...', '.RORR...', 'RYYOR...', 'RYYOR...', '.ROR....', '..R.....'];
  const x0 = cx - 2.5 * p, y0 = cy - 3 * p; const fl = 0.85 + 0.15 * Math.sin(t * 11);
  art.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch === '.') return; g.fillStyle = { R: hurt > 0.3 ? '#ff3030' : '#d8402a', O: '#ff8a30', Y: '#ffe07a' }[ch]; g.globalAlpha *= 1; g.fillRect(x0 + x * p, y0 + y * p * fl + (1 - fl) * 3 * p, p + 0.5, p + 0.5); }));
}
