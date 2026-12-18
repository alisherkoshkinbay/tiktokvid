import * as THREE from 'three';
import { vnoise } from '../world.js';

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ease2 = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const vl = (a, b, t) => a.clone().lerp(b, t);
export const angLerp = (a, b, t) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
export const yawTo = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
export const n1 = (x, s = 0) => vnoise(x, s * 13.7, 5) * 2 - 1;
export const pulse = (t, a, b, fin = 0.3, fout = 0.3) => (t < a || t > b ? 0 : Math.min(1, ease((t - a) / fin), ease((b - t) / fout)));
