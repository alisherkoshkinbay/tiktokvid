// Story clock (minutes after 7:00) and height model h = 1.8 * 1.1^min.
import { TL, S, E, Wd, clamp, lerp, easeIO } from "./lib.js";
let K = null;
function keys() {
  if (K) return K;
  K = [
    [0, 90.3], [S("vo1", 1) + 2.5, 90.6],            // teaser (8:30)
    [S("vo1", 2) - 0.01, 0], [S("vo1", 5), 0.3], [Wd("vo1", 5, "bonk") - 0.05, 2.3], [S("vo1", 8), 2.6], [E("vo1", 13), 5.8],
    [S("vo2", 0), 7.0], [E("vo2", 7), 8.0], [E("vo2", 18), 13.5],
    [S("vo3", 0), 15.0], [S("vo3", 6), 15.6], [Wd("vo3", 6, "eleven"), 19.0], [E("vo3", 10), 21.5],
    [S("vo3", 11), 25.0], [S("vo3", 13), 25.7], [E("vo3", 17) + 1, 26.0], [E("vo3", 23), 30],
    [S("vo4", 0), 37.0], [E("vo4", 5), 39.0],
    [S("vo4", 6), 66.0], [E("vo4", 11), 68.0],
    [S("vo5", 0), 90.0], [E("vo5", 5), 90.8], [S("vo5", 6), 91.0], [E("vo5", 14) + 0.5, 92.0],
    [S("vo6", 0), 92.5], [S("vo6", 3), 100.0], [E("vo6", 5), 101.5], [S("vo6", 6), 115.0], [E("vo6", 12), 119.0],
    [Wd("vo6", 13, "stops"), 120.0],
  ];
  return K;
}
export function storyMin(t) {
  const k = keys();
  if (t >= k[k.length - 1][0]) {
    const ts = S("vo7", 0) + 1.2;
    return t < ts ? 120 : 120 - 0.5 * (t - ts) - 0.02 * (t - ts) ** 2;
  }
  for (let i = 0; i < k.length - 1; i++) {
    const [t0, v0] = k[i], [t1, v1] = k[i + 1];
    if (t <= t1) return v0 + (v1 - v0) * clamp((t - t0) / Math.max(1e-6, t1 - t0));
  }
  return k[0][1];
}
export const H = (min) => 1.8 * Math.pow(1.1, min);
export const height = (t) => H(storyMin(t));
export const SC = (h) => h / 1.95;   // model scale for a person of height h
export function clockStr(min) {
  const tot = Math.max(0, 7 * 60 + min);
  return String(Math.floor(tot / 60)).padStart(2, "0") + ":" + String(Math.floor(tot % 60)).padStart(2, "0");
}
export function hStr(h) {
  if (h < 10) return h.toFixed(2) + " m";
  if (h < 1000) return Math.round(h) + " m";
  if (h < 100000) return (h / 1000).toFixed(1) + " km";
  return Math.round(h / 1000) + " km";
}
