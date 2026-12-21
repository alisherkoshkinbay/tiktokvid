// Core helpers shared by every module.
import { system } from '@minecraft/server';

export const TPS = 20;
export const sec = s => Math.max(1, Math.round(s * TPS));
export const v = (x, y, z) => ({ x, y, z });
export const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
export const mul = (a, k) => v(a.x * k, a.y * k, a.z * k);
export const len = a => Math.hypot(a.x, a.y, a.z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerpV = (a, b, t) => v(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
export const clamp01 = t => Math.max(0, Math.min(1, t));
export const smooth = t => t * t * (3 - 2 * t);
export const TAG = 'fi_ep1';

/** Deterministic random numbers, so every run builds the same set. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const S = {
  /** @type {import('@minecraft/server').Player | undefined} */ player: undefined,
  /** @type {import('@minecraft/server').Entity | undefined} */ steve: undefined,
  /** @type {import('@minecraft/server').Entity[]} */ enemies: [],
  /** @type {number[]} */ timers: [],
  interval: -1,
  tick: 0,
  /** @type {number|string} */ ep: 1,
};

export function safe(fn) { try { return fn(); } catch (e) { console.warn(`[fi1] ${e}`); return undefined; } }

export function dim() { return S.player.dimension; }

export function cmd(c) {
  if (!S.player) return;
  try { S.player.dimension.runCommand(c); } catch (e) { console.warn(`[fi1] command failed: ${c} :: ${e}`); }
}

/** Run fn after `seconds` (cancelled when the episode stops). */
export function after(seconds, fn) {
  const id = system.runTimeout(() => { if (S.player) safe(fn); }, sec(seconds));
  S.timers.push(id);
  return id;
}
