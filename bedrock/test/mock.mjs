import fs from 'fs';
const IDS = JSON.parse(fs.readFileSync(new URL('./ids.json', import.meta.url)));
const has = (list, id) => list.includes(id.replace(/^minecraft:/, ''));
export const R = { errors: [], cmds: 0, cams: 0, particles: new Set(), sounds: new Set(), spawns: {}, booms: 0, events: [], tick: 0 };
const err = m => R.errors.push(`[t=${(R.tick/20).toFixed(2)}] ${m}`);
export const EasingType = { Linear: 'Linear', InOutSine: 'InOutSine', InOutCubic: 'InOutCubic' };
export const HudVisibility = { Hide: 0, Reset: 1 };
export const InputPermissionCategory = { Movement: 1, Camera: 2 };
export const GameMode = { Adventure: 'adventure', Creative: 'creative' };
const GAMERULES = ['sendcommandfeedback','commandblockoutput','dodaylightcycle','domobspawning','doweathercycle','falldamage','dofiretick','tntexplodes','showcoordinates'];
function checkCmd(c) {
  R.cmds++;
  const t = c.split(' ');
  const num = x => /^-?\d+$/.test(x);
  switch (t[0]) {
    case 'fill': {
      if (t.length !== 8 || !t.slice(1, 7).every(num)) return err(`bad fill: ${c}`);
      if (!has(IDS.blocks, t[7])) err(`unknown block: ${t[7]}`);
      const [x0,y0,z0,x1,y1,z1] = t.slice(1,7).map(Number);
      const vol = (Math.abs(x1-x0)+1)*(Math.abs(y1-y0)+1)*(Math.abs(z1-z0)+1);
      if (vol > 32768) err(`fill too big (${vol}): ${c}`);
      if (Math.min(y0,y1) < -64 || Math.max(y0,y1) > 319) err(`fill out of world height: ${c}`);
      return;
    }
    case 'setblock':
      if (t.length !== 5 || !t.slice(1, 4).every(num)) return err(`bad setblock: ${c}`);
      if (!has(IDS.blocks, t[4])) err(`unknown block: ${t[4]}`);
      return;
    case 'gamerule': if (!GAMERULES.includes(t[1]) || !['true','false'].includes(t[2])) err(`bad gamerule: ${c}`); return;
    case 'time': if (t[1] !== 'set' || !num(t[2])) err(`bad time: ${c}`); return;
    case 'weather': if (!['clear','rain','thunder'].includes(t[1])) err(`bad weather: ${c}`); return;
    case 'tickingarea':
      if (t[1] === 'add' && t[2] === 'circle' && t.length === 8 && t.slice(3,7).every(num) && +t[6] <= 4) return;
      if (t[1] === 'remove' && t.length === 3) return;
      return err(`bad tickingarea: ${c}`);
    default: err(`unchecked command: ${c}`);
  }
}
let tick = 0; const timers = []; let nextId = 0;
export const system = {
  afterEvents: { scriptEventReceive: { subscribe(fn) { globalThis.__fire = fn; } } },
  runInterval(fn, n) { const id = nextId++; timers.push({ id, fn, every: n, at: tick + n }); return id; },
  runTimeout(fn, n) { if (!(n >= 1)) err(`bad timeout ${n}`); const id = nextId++; timers.push({ id, fn, once: true, at: tick + n }); return id; },
  clearRun(id) { const t = timers.find(x => x.id === id); if (t) t.dead = true; },
};
const props = {};
export const world = { afterEvents: { playerSpawn: { subscribe() {} } }, setDynamicProperty(k, v) { props[k] = v; }, getDynamicProperty(k) { return props[k]; } };
const all = [];
class Ent {
  constructor(id, loc) { this.typeId = id; this.location = { ...loc }; this.isValid = true; this.tags = []; this.nameTag = ''; all.push(this); }
  addTag(t) { this.tags.push(t); }
  addEffect(id, d, o) { if (!has(IDS.effects, id)) err(`unknown effect ${id}`); if (!(d >= 1)) err(`bad effect duration ${d}`);
    if (['minecraft:tnt','minecraft:lightning_bolt','minecraft:fireworks_rocket','minecraft:ender_crystal'].includes(this.typeId)) throw new Error('no effects on ' + this.typeId); }
  removeEffect() {} teleport(l, o) { this.location = { ...l }; }
  applyImpulse(v) { if (this.typeId === 'minecraft:player') throw new Error('applyImpulse on player'); }
  applyKnockback(h, up) { if (typeof h !== 'object') err('knockback signature'); }
  triggerEvent(e) { R.events.push(e); } remove() { this.isValid = false; }
}
const dimension = {
  runCommand(c) { checkCmd(c); return { successCount: 1 }; },
  spawnEntity(id, l) { if (!has(IDS.entities, id)) err(`unknown entity ${id}`); R.spawns[id] = (R.spawns[id] || 0) + 1; return new Ent(id, l); },
  spawnParticle(id, l) { R.particles.add(id); },
  playSound(id, l, o) { R.sounds.add(id); },
  createExplosion(l, r, o) { R.booms++; return true; },
  getEntities(q) { return all.filter(e => e.isValid && q.tags.every(t => e.tags.includes(t))); },
};
export class Player extends Ent {
  constructor() { super('minecraft:player', { x: 100.3, y: -60, z: -40.7 }); this.dimension = dimension;
    this.camera = {
      setCamera(p, o) { if (!has(IDS.presets, p)) err(`unknown preset ${p}`); R.cams++;
        if (p === 'minecraft:free') { if (!o || !o.facingLocation || !o.location) err('free camera needs location+facing');
          for (const k of ['x','y','z']) if (!Number.isFinite(o.location[k]) || !Number.isFinite(o.facingLocation[k])) err('NaN camera'); } },
      fade(o) { const f = o.fadeTime; if (!(f.fadeInTime >= 0 && f.holdTime >= 0 && f.fadeOutTime >= 0)) err('bad fade'); },
      clear() { R.cleared = true; } };
    this.onScreenDisplay = { setHudVisibility() {} }; this.inputPermissions = { setPermissionCategory() {} }; }
  setGameMode() {} playSound(id) { R.sounds.add(id); } sendMessage(m) { R.messages = (R.messages || []).concat(m); }
}
export function runTicks(n) { for (let i = 0; i < n; i++) { tick++; R.tick = tick; for (const t of [...timers]) if (!t.dead && t.at <= tick) { t.fn(); if (t.once) t.dead = true; else t.at += t.every; } } }
