// Validating mock of @minecraft/server with a small voxel world and simple physics (for the EP1 pack).
import fs from 'fs';
const IDS = JSON.parse(fs.readFileSync(new URL('./ids.json', import.meta.url)));
const has = (list, id) => list.includes(id.replace(/^minecraft:/, ''));
export const R = { errors: [], cmds: 0, cams: 0, particles: new Set(), sounds: new Set(), spawns: {}, booms: 0, events: [], tick: 0, fills: 0, track: [], fog: [] };
const err = m => R.errors.push(`[t=${(R.tick / 20).toFixed(2)}] ${m}`);
export const EasingType = { Linear: 'Linear' };
export const HudVisibility = { Hide: 0, Reset: 1 };
export const HudElement = { PaperDoll: 0, Armor: 1, ToolTips: 2, TouchControls: 3, Crosshair: 4, Hotbar: 5, Health: 6, ProgressBar: 7, Hunger: 8, AirBubbles: 9, HorseHealth: 10, StatusEffects: 11, ItemText: 12 };
export const InputPermissionCategory = { Movement: 1, Camera: 2 };
export const GameMode = { Adventure: 'adventure', Creative: 'creative', Spectator: 'spectator' };
export const EntityDamageCause = { entityAttack: 'entityAttack', entityExplosion: 'entityExplosion' };
const GAMERULES = ['sendcommandfeedback', 'commandblockoutput', 'dodaylightcycle', 'domobspawning', 'doweathercycle', 'falldamage', 'dofiretick', 'tntexplodes', 'showcoordinates', 'mobgriefing', 'naturalregeneration'];

// ---- world: rolling hills + overrides ----
export const ground = (x, z) => process.env.HILL
  ? Math.round(70 + Math.max(0, Math.min(34, (z - 5) * 1.3 - Math.abs(x - 10) * 0.25)) + 1.5 * Math.sin(x / 3) + Math.cos(z / 4))
  : Math.round(70 + (process.env.FLAT ? 0 : 1) * (14 * Math.sin(x / 31) + 11 * Math.cos(z / 27) + 3 * Math.sin((x + z) / 7)));
const edits = new Map();
const key = (x, y, z) => `${x},${y},${z}`;
export function blockAt(x, y, z) {
  const k = key(x, y, z);
  if (edits.has(k)) return edits.get(k);
  if (process.env.OCEAN) { if (y <= 40) return 'stone'; if (y <= 45) return 'sand'; if (y <= 62) return 'water'; return 'air'; }
  const g = ground(x, z);
  if (y < g - 3) return 'stone'; if (y < g) return 'dirt'; if (y === g) return 'grass_block';
  if (y === g + 1 && ((x * 7 + z * 13) % 5 === 0)) return 'short_grass';
  return 'air';
}
const LIQ = new Set(['water', 'lava']);
const PASS = /air|short_grass|tall_grass|fern|vine|light_block|carpet|ladder|lantern|web|fence|torch|campfire/;
const isSolid = b => !PASS.test(b) && !LIQ.has(b) || b === 'oak_fence' && false;
function blockArg(s) {
  const m = s.match(/^([a-z0-9_:]+)(?: \[(.*)\])?(?: (keep|replace|destroy))?(?: ([a-z0-9_:]+))?$/);
  if (m && m[4] && (m[3] !== 'replace' || !has(IDS.blocks, m[4]))) err(`bad replace: ${s}`);
  ONLY = m && m[4] ? m[4] : null;
  if (!m) { err(`bad block arg: ${s}`); return 'air'; }
  if (m[3] === 'keep') KEEP = true;
  if (!has(IDS.blocks, m[1])) err(`unknown block: ${m[1]}`);
  if (m[2] !== undefined && !/^"(minecraft:)?[a-z_]+"=(\d+|true|false|"[a-z_]+")(,"(minecraft:)?[a-z_]+"=(\d+|true|false|"[a-z_]+"))*$/.test(m[2])) err(`bad block states: ${s}`);
  return m[1].replace('minecraft:', '');
}
const num = x => /^-?\d+$/.test(x);
let KEEP = false, ONLY = null;
const put = (x, y, z, b) => { if (KEEP && blockAt(x, y, z) !== 'air') return; if (ONLY && blockAt(x, y, z) !== ONLY) return; edits.set(key(x, y, z), b); };
function checkCmd(c) {
  R.cmds++; KEEP = false;
  const t = c.split(' ');
  switch (t[0]) {
    case 'fill': {
      if (t.length < 8 || !t.slice(1, 7).every(num)) return err(`bad fill: ${c}`);
      const b = blockArg(t.slice(7).join(' '));
      const [x0, y0, z0, x1, y1, z1] = t.slice(1, 7).map(Number);
      const vol = (Math.abs(x1 - x0) + 1) * (Math.abs(y1 - y0) + 1) * (Math.abs(z1 - z0) + 1);
      if (vol > 32768) err(`fill too big (${vol}): ${c}`);
      if (Math.min(y0, y1) < -64 || Math.max(y0, y1) > 319) err(`fill out of world height: ${c}`);
      R.fills++;
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) put(x, y, z, b);
      return;
    }
    case 'setblock': {
      if (t.length < 5 || !t.slice(1, 4).every(num)) return err(`bad setblock: ${c}`);
      const b = blockArg(t.slice(4).join(' '));
      put(+t[1], +t[2], +t[3], b); return;
    }
    case 'replaceitem':
      if (!(t[1] === 'entity' && t[2] === '@s' && /^slot\.(weapon\.mainhand|weapon\.offhand|armor\.(head|chest|legs|feet))$/.test(t[3]) && t[4] === '0' && t.length === 6)) return err(`bad replaceitem: ${c}`);
      if (t[5] !== 'air' && !has(IDS.items, t[5])) err(`unknown item: ${t[5]}`);
      R.items = (R.items || []).concat(t[5]); return;
    case 'gamerule': if (!GAMERULES.includes(t[1]) || !['true', 'false'].includes(t[2])) err(`bad gamerule: ${c}`); return;
    case 'time': if (t[1] !== 'set' || !num(t[2])) err(`bad time: ${c}`); return;
    case 'weather': if (!['clear', 'rain', 'thunder'].includes(t[1])) err(`bad weather: ${c}`); return;
    case 'difficulty': if (!['peaceful', 'easy', 'normal', 'hard'].includes(t[1]) || t.length !== 2) err(`bad difficulty: ${c}`); return;
    case 'fog':
      if (t[1] === '@a' && t[2] === 'push' && /^[a-z_]+:[a-z_]+$/.test(t[3]) && t.length === 5) { R.fog.push('push ' + t[3]); return; }
      if (t[1] === '@a' && t[2] === 'remove' && t.length === 4) { R.fog.push('remove'); return; }
      return err(`bad fog: ${c}`);
    case 'tickingarea':
      if (t[1] === 'add' && t[2] === 'circle' && t.length === 8 && t.slice(3, 7).every(num) && +t[6] <= 4) return;
      if (t[1] === 'remove' && t.length === 3) return;
      return err(`bad tickingarea: ${c}`);
    default: err(`unchecked command: ${c}`);
  }
}
let tick = 0; const timers = []; let nextId = 0;
export const system = {
  afterEvents: { scriptEventReceive: { subscribe(fn) { globalThis.__fire = fn; } } },
  runInterval(fn, n) { const id = nextId++; timers.push({ id, fn, every: n, at: tick + n }); return id; },
  runTimeout(fn, n) { if (!(n >= 1) || !Number.isInteger(n)) err(`bad timeout ${n}`); const id = nextId++; timers.push({ id, fn, once: true, at: tick + n }); return id; },
  clearRun(id) { const t = timers.find(x => x.id === id); if (t) t.dead = true; },
};
const props = {};
export const world = { afterEvents: { playerSpawn: { subscribe() {} } }, setDynamicProperty(k, v) { if (typeof v === 'string' && v.length > 32000) err('prop too long'); props[k] = v; }, getDynamicProperty(k) { return props[k]; } };
const all = [];
const finite = l => ['x', 'y', 'z'].every(k => Number.isFinite(l[k]));
const NOFX = ['minecraft:lightning_bolt'];
class Ent {
  constructor(id, loc) { if (!finite(loc)) err(`NaN spawn ${id}`); this.typeId = id; this.location = { ...loc }; this.vel = { x: 0, y: 0, z: 0 }; this.isValid = true; this.tags = []; this.fx = {}; this.rot = { x: 0, y: 0 }; this.isOnGround = false; all.push(this); }
  get isInWater() { return false; }
  addTag(t) { this.tags.push(t); }
  runCommand(c) { checkCmd(c); return { successCount: 1 }; }
  addEffect(id, d, o) { if (!has(IDS.effects, id)) err(`unknown effect ${id}`); if (!(d >= 1) || !Number.isInteger(d)) err(`bad effect duration ${d}`); if (o && !(o.amplifier >= 0 && o.amplifier <= 255)) err('bad amplifier');
    if (NOFX.includes(this.typeId)) throw new Error('no effects on ' + this.typeId); this.fx[id] = { until: tick + d, amp: o ? o.amplifier : 0 }; }
  removeEffect(id) { delete this.fx[id]; }
  teleport(l, o) { if (!finite(l)) err('NaN teleport'); if (o && o.rotation && !(Number.isFinite(o.rotation.x) && Number.isFinite(o.rotation.y))) err('NaN tp rotation'); this.location = { ...l }; }
  applyImpulse(v) { if (this.typeId === 'minecraft:player') throw new Error('applyImpulse on player'); if (!finite(v)) err('NaN impulse'); this.vel.x += v.x; this.vel.y += v.y; this.vel.z += v.z; }
  clearVelocity() { this.vel = { x: 0, y: 0, z: 0 }; }
  getVelocity() { return { ...this.vel }; }
  setRotation(r) { if (!Number.isFinite(r.x) || !Number.isFinite(r.y)) err('NaN rotation'); this.rot = { ...r }; }
  getRotation() { return { ...this.rot }; }
  applyDamage(a, o) { if (!o || !o.cause) err('damage without cause'); return true; }
  setProperty(k, v) { if (!(this.typeId === 'fi:explorer' && k === 'fi:skin' && Number.isInteger(v) && v >= 0 && v <= 3) && (this.typeId !== 'fi:plane' || !(k === 'fi:spin' && typeof v === 'boolean' || k === 'fi:pitch' && v >= -30 && v <= 30))) err(`bad property ${k}=${v} on ${this.typeId}`); R.props = (R.props || 0) + 1; }
  playAnimation(n, o) { if (!/^animation\.(gv_steve|fi_explorer)\.(swing|climb|brace|run|stand|air|walk|sit|reach)$/.test(n)) err(`unknown animation ${n}`); if (o && typeof o.controller !== 'string') err('anim controller'); R.events.push(n.split('.').pop()); }
  triggerEvent(e) { if (e !== 'minecraft:start_exploding_forced' || this.typeId !== 'minecraft:creeper') err(`event ${e} on ${this.typeId}`); R.events.push('fuse'); }
  remove() { this.isValid = false; }
  physics() {
    if (this.typeId === 'minecraft:player' || this.typeId === 'minecraft:lightning_bolt' || /^(gv|fi):/.test(this.typeId) || this.typeId === 'minecraft:ender_crystal') return;
    if (this.typeId === 'minecraft:bat' || this.typeId === 'minecraft:parrot') return;
    const lev = this.fx.levitation && this.fx.levitation.until > tick ? this.fx.levitation.amp : -1;
    if (lev >= 0) this.vel.y += (0.05 * (lev + 1) - this.vel.y) * 0.2; else this.vel.y -= this.fx.slow_falling && this.fx.slow_falling.until > tick ? 0.01 : 0.08;
    const l = this.location, nx = l.x + this.vel.x, nz = l.z + this.vel.z;
    // horizontal: blocked by solid blocks at feet or head
    const fb = blockAt(Math.floor(nx), Math.floor(l.y + 0.1), Math.floor(nz)), hb = blockAt(Math.floor(nx), Math.floor(l.y + 1.1), Math.floor(nz));
    if (!isSolid(fb) && !isSolid(hb)) { l.x = nx; l.z = nz; } else { this.vel.x = 0; this.vel.z = 0; }
    let ny = l.y + this.vel.y;
    this.isOnGround = false;
    if (this.vel.y <= 0 && isSolid(blockAt(Math.floor(l.x), Math.floor(ny), Math.floor(l.z)))) { ny = Math.floor(ny) + 1; this.vel.y = 0; this.isOnGround = true; }
    if (this.vel.y > 0 && isSolid(blockAt(Math.floor(l.x), Math.floor(ny + 1.8), Math.floor(l.z)))) { ny = l.y; this.vel.y = 0; }
    l.y = ny;
    this.vel.x *= 0.55; this.vel.z *= 0.55; this.vel.y *= 0.98;
    if (l.y < -64) err(`${this.typeId} fell out of the world`);
  }
}
const dimension = {
  runCommand(c) { checkCmd(c); return { successCount: 1 }; },
  spawnEntity(id, l) { if (!['gv:steve', 'fi:explorer', 'fi:plane'].includes(id) && !has(IDS.entities, id)) err(`unknown entity ${id}`); R.spawns[id] = (R.spawns[id] || 0) + 1; return new Ent(id, l); },
  spawnParticle(id, l) { if (!finite(l)) err('NaN particle'); R.particles.add(id); },
  playSound(id, l, o) { if (!finite(l)) err('NaN sound'); R.sounds.add(id); },
  createExplosion(l, r, o) { if (!finite(l) || !(r > 0)) err('bad explosion'); R.booms++;
    if (o && o.breaksBlocks) for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) edits.set(key(Math.floor(l.x) + x, Math.floor(l.y) + y, Math.floor(l.z) + z), 'air');
    return true; },
  getEntities(q) { return all.filter(e => e.isValid && q.tags.every(t => e.tags.includes(t))); },
  getTopmostBlock({ x, z }) { if (!Number.isInteger(x) || !Number.isInteger(z)) err('non-integer topmost'); if (!globalThis.__loaded) return undefined; for (let y = 200; y > -64; y--) if (blockAt(x, y, z) !== 'air') return blk(x, y, z); return undefined; },
  getBlock(p) { if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || !Number.isInteger(p.z)) err('non-integer getBlock'); return blk(p.x, p.y, p.z); },
  placeFeature(f, l, t) { if (t !== false) err('placeFeature should not throw'); return false; },
};
function blk(x, y, z) { const b = blockAt(x, y, z); return { typeId: 'minecraft:' + b, isAir: b === 'air', isLiquid: LIQ.has(b), location: { x, y, z } }; }
export class Player extends Ent {
  constructor(loc, yaw) { super('minecraft:player', loc); this.rot = { x: 0, y: yaw }; this.dimension = dimension; this.mode = 'creative';
    this.camera = {
      setCamera(p, o) { if (!has(IDS.presets, p)) err(`unknown preset ${p}`); R.cams++; R.lastCam = o;
        if (!o || !o.facingLocation || !o.location) err('free camera needs location+facing');
        else if (!finite(o.location) || !finite(o.facingLocation)) err('NaN camera');
        else if (isSolid(blockAt(Math.floor(o.location.x), Math.floor(o.location.y), Math.floor(o.location.z)))) { R.camInBlock = (R.camInBlock || 0) + 1; R.camInBlockAt = (R.camInBlockAt || new Set()).add((tick / 20).toFixed(0)); if (process.env.CAMDBG) console.log('CAM', (tick/20).toFixed(1), blockAt(Math.floor(o.location.x), Math.floor(o.location.y), Math.floor(o.location.z)), 'look', blockAt(Math.floor(o.facingLocation.x), Math.floor(o.facingLocation.y), Math.floor(o.facingLocation.z)), JSON.stringify(o.location), JSON.stringify(o.facingLocation)); } },
      fade(o) { const f = o.fadeTime; if (!(f.fadeInTime >= 0 && f.holdTime >= 0 && f.fadeOutTime >= 0 && f.fadeInTime + f.holdTime + f.fadeOutTime <= 10)) err('bad fade'); },
      clear() { R.cleared = true; } };
    this.onScreenDisplay = { setHudVisibility(v, els) { if (els && !els.every(e => Number.isInteger(e))) err('bad hud element'); }, setTitle(t, o) { if (typeof t !== 'string' || (o && !(Number.isInteger(o.fadeInDuration) && Number.isInteger(o.stayDuration) && Number.isInteger(o.fadeOutDuration)))) err('bad title'); R.titles = (R.titles || []).concat(`${(tick/20).toFixed(1)}:${(o && o.subtitle) || t}`); } }; this.inputPermissions = { setPermissionCategory() {} }; }
  setGameMode(m) { this.mode = m; } sendMessage(m) { R.messages = (R.messages || []).concat(m); }
}
export function runTicks(n, each) {
  for (let i = 0; i < n; i++) {
    tick++; R.tick = tick;
    for (const t of [...timers]) if (!t.dead && t.at <= tick) { t.fn(); if (t.once) t.dead = true; else t.at += t.every; }
    for (const e of all) if (e.isValid) e.physics();
    if (each) each(tick);
  }
}
export { blockAt as _blockAt, all as _all };
