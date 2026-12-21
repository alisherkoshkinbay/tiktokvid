// math helpers + story clock (port of gravity/timeline.py)
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
export const easeOut = (x) => { x = clamp(x); return 1 - (1 - x) ** 3; };
export const easeIn = (x) => { x = clamp(x); return x ** 3; };
export const eob = (x) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
export const noise = (x, s = 0) => Math.sin(x * 1.7 + s) * 0.5 + Math.sin(x * 2.9 + s * 2.3) * 0.3 + Math.sin(x * 5.3 + s * 0.7) * 0.2;
export const smooth = (t, a, b) => ease((t - a) / (b - a));

// keyframes: [[t, v], ...] where v is number or array
export function kf(t, keys, fn = easeIO) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) {
      const u = t1 > t0 ? fn((t - t0) / (t1 - t0)) : 1;
      if (Array.isArray(v0)) return v0.map((a, j) => lerp(a, v1[j], u));
      return lerp(v0, v1, u);
    }
  }
  return keys[keys.length - 1][1];
}

export let TL = null;
const LINEMAP = {};
export function initTimeline(d) {
  TL = d;
  for (const L of d.LINES) LINEMAP[L.seg + ":" + L.i] = L;
}
export const line = (seg, i) => LINEMAP[seg + ":" + i];
export const S = (seg, i) => LINEMAP[seg + ":" + i].start;
export const E = (seg, i) => LINEMAP[seg + ":" + i].end;
export function Wd(seg, i, word, n = 1) {
  const k = word.toLowerCase().replace(/[.,?!:;"']/g, "");
  let c = 0;
  for (const [w, tt] of LINEMAP[seg + ":" + i].words) {
    if (w.toLowerCase().replace(/[.,?!:;"']/g, "").startsWith(k)) { c++; if (c === n) return tt; }
  }
  throw new Error("word " + seg + i + word);
}
export function currentLine(t) {
  for (const L of TL.LINES) if (t >= L.start - 0.05 && t <= L.end + 0.25) return L;
  return null;
}

export function tau(t) {
  const K = TL.TAU_KEYS;
  if (t < TL.T0) return -1;
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, v0] = K[i], [t1, v1] = K[i + 1];
    if (t <= t1) return v0 + (v1 - v0) * (t - t0) / (t1 - t0);
  }
  return 60 + (t - TL.T60);
}
export const A_C = 0.01696;
export const rise = (tu) => (tu <= 0 ? 0 : A_C * Math.min(tu, 60) ** 2);
export const fallP = (t) => (t <= TL.T_FALL ? 0 : easeIn(clamp((t - TL.T_FALL) / (TL.CRASH - TL.T_FALL))));

// vertical position of a loose object (base = resting height); extra_v: extra upward speed after t_start (story s)
export function looseY(t, base, extraV = 0, tStart = 0, ground = null) {
  const tu = tau(t);
  if (ground === null) ground = base;
  if (tu < 0) return base;
  const tt = Math.min(tu, 60);
  let y = base + rise(tt) + extraV * Math.max(0, tt - tStart);
  if (t > TL.T60) {
    const y60 = base + rise(60) + extraV * Math.max(0, 60 - tStart);
    y = lerp(y60, ground, fallP(t));
  }
  return y;
}

// deterministic random
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
