// 2D compositing layer: letterbox, HUD, subtitles, titles, labels, grain, vignette.
import { clamp, ease, easeOut, lerp, rng, currentLine } from "./lib.js";

export const W = 1920, H = 1080, BAR = 138;
const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
export const ctx = cv.getContext("2d");
export const canvas = cv;

// grain
const grains = [];
for (let k = 0; k < 6; k++) {
  const g = document.createElement("canvas"); g.width = 960; g.height = 540;
  const c = g.getContext("2d"); const im = c.createImageData(960, 540); const R = rng(k + 3);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (R() - 0.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  c.putImageData(im, 0, 0); grains.push(g);
}
const vig = document.createElement("canvas"); vig.width = W; vig.height = H;
{ const c = vig.getContext("2d"); const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.62)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }

// ------------------------------------------------------------------ dot-matrix font (5x7)
const GL = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"], "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"], "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"], "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"], "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"], "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"], ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"], "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"], " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "^": ["00000", "00100", "01110", "11111", "11111", "00000", "00000"], "v": ["00000", "00000", "11111", "11111", "01110", "00100", "00000"],
  "m": ["00000", "00000", "11010", "10101", "10101", "10101", "10101"], "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "s": ["00000", "00000", "01111", "10000", "01110", "00001", "11110"], "k": ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"], "h": ["10000", "10000", "10110", "11001", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"], "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"], "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
};
export function dotText(text, x, y, cell, color = "#ffae34", align = "left", alpha = 1) {
  const n = text.length, w = n * 6 * cell - cell;
  let x0 = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.shadowColor = color; ctx.shadowBlur = cell * 2.2;
  ctx.fillStyle = color;
  for (const ch of text) {
    const g = GL[ch] || GL[" "];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === "1") ctx.fillRect(x0 + c * cell, y + r * cell, cell * 0.82, cell * 0.82);
    x0 += 6 * cell;
  }
  ctx.restore();
  return w;
}

function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// ------------------------------------------------------------------ HUD (top bar)
export function hud(seconds, alt, alpha = 1, extra = null) {
  if (alpha <= 0) return;
  const s = Math.max(0, Math.min(60, seconds));
  const txt = "T+" + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(30,18,6,0.85)"; ctx.strokeStyle = "rgba(255,174,52,0.45)"; ctx.lineWidth = 2;
  rrect(60, 26, 330, 86, 14); ctx.fill(); ctx.stroke();
  dotText(txt, 84, 44, 7, "#ffae34");
  if (alt != null) {
    const a = (alt >= 0 ? "^" : "v") + (Math.abs(alt) < 10 ? Math.abs(alt).toFixed(1) : Math.round(Math.abs(alt)).toString()) + " m";
    const w = a.length * 42 + 50;
    rrect(W - 60 - w, 26, w, 86, 14); ctx.fill(); ctx.stroke();
    dotText(a, W - 60 - w / 2, 44, 7, "#ffae34", "center");
  }
  if (extra) dotText(extra, W / 2, 50, 6, "#ffae34", "center");
  ctx.restore();
}

// ------------------------------------------------------------------ subtitles (bottom bar)
export function subtitles(t, alpha = 1) {
  const L = currentLine(t);
  if (!L || alpha <= 0) return;
  const a = clamp((t - L.start + 0.05) / 0.15) * clamp((L.end + 0.25 - t) / 0.15) * alpha;
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = "600 40px Inter"; ctx.textBaseline = "middle";
  const words = L.words;
  // wrap to max 1500px
  const lines = [[]]; let lw = 0;
  for (const [w] of words) { const ww = ctx.measureText(w + " ").width; if (lw + ww > 1500 && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(w); lw += ww; }
  const lh = 50; const y0 = H - BAR / 2 - (lines.length - 1) * lh / 2;
  let wi = 0;
  lines.forEach((ln, li) => {
    const full = ln.join(" ");
    let x = W / 2 - ctx.measureText(full).width / 2;
    for (const w of ln) {
      const tw = words[wi][1];
      const spoken = t >= tw - 0.02;
      ctx.fillStyle = spoken ? "#ffffff" : "rgba(255,255,255,0.45)";
      ctx.fillText(w, x, y0 + li * lh);
      x += ctx.measureText(w + " ").width; wi++;
    }
  });
  ctx.restore();
}

// ------------------------------------------------------------------ text helpers
export function title(text, x, y, size, alpha = 1, opts = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `${opts.italic ? "italic " : ""}${size}px ${opts.font || "'DM Serif'"}`;
  ctx.textAlign = opts.align || "center"; ctx.textBaseline = "alphabetic";
  if (opts.shadow !== false) { ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = size * 0.25; ctx.shadowOffsetY = size * 0.04; }
  ctx.fillStyle = opts.color || "#fffaf0";
  if (opts.spacing) ctx.letterSpacing = opts.spacing + "px";
  ctx.fillText(text, x, y);
  ctx.restore();
}
export function label(text, x, y, alpha = 1, opts = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const size = opts.size || 34;
  ctx.font = `${opts.weight || 800} ${size}px Inter`;
  const w = ctx.measureText(text).width + size * 1.0, h = size * 1.6;
  const bx = opts.align === "left" ? x : opts.align === "right" ? x - w : x - w / 2, by = y - h / 2;
  if (opts.line) { ctx.strokeStyle = opts.col || "#ffae34"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(opts.line[0], opts.line[1]); ctx.lineTo(x, y + (opts.line[1] > y ? h / 2 : -h / 2)); ctx.stroke(); ctx.fillStyle = opts.col || "#ffae34"; ctx.beginPath(); ctx.arc(opts.line[0], opts.line[1], 7, 0, 7); ctx.fill(); }
  ctx.fillStyle = opts.bg || "rgba(18,14,24,0.82)"; rrect(bx, by, w, h, h / 2.6); ctx.fill();
  ctx.strokeStyle = opts.col || "#ffae34"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = opts.fg || "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, bx + w / 2, y + 1);
  ctx.restore();
}
export function bigNumber(text, alpha, scale = 1, color = "#ffffff") {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `${Math.round(300 * scale)}px 'DM Serif'`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 40;
  ctx.fillStyle = color; ctx.fillText(text, W / 2, H / 2 + 10);
  ctx.restore();
}
export function arrow(x0, y0, x1, y1, col, w = 10, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.lineCap = "round";
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(a) * w * 2, y1 - Math.sin(a) * w * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - Math.cos(a - 0.45) * w * 4, y1 - Math.sin(a - 0.45) * w * 4); ctx.lineTo(x1 - Math.cos(a + 0.45) * w * 4, y1 - Math.sin(a + 0.45) * w * 4); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function cross(x, y, s, col, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = s * 0.18; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - s / 2, y - s / 2); ctx.lineTo(x + s / 2, y + s / 2); ctx.moveTo(x + s / 2, y - s / 2); ctx.lineTo(x - s / 2, y + s / 2); ctx.stroke(); ctx.restore();
}
export function check(x, y, s, col, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = s * 0.18; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(x - s / 2, y); ctx.lineTo(x - s / 8, y + s * 0.38); ctx.lineTo(x + s / 2, y - s * 0.4); ctx.stroke(); ctx.restore();
}
export function ruler(x, yTop, yBot, ticks, col, alpha, lbl) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, yBot); ctx.stroke();
  for (let i = 0; i <= ticks; i++) { const y = lerp(yBot, yTop, i / ticks); const l = i % 5 === 0 ? 28 : 14; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x, y); ctx.stroke(); }
  ctx.restore();
  if (lbl) label(lbl, x + 30, yTop, alpha, { align: "left", size: 36 });
}

export function subscribe(t0, t, x, y) {
  const a = easeOut((t - t0) / 0.5);
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const s = lerp(0.6, 1, Math.min(1, (t - t0) / 0.35)) * (1 + 0.04 * Math.sin((t - t0) * 6) * clamp(1 - (t - t0) / 1.5));
  ctx.translate(x, y); ctx.scale(s, s);
  const pressed = t - t0 > 1.4;
  ctx.fillStyle = pressed ? "#3a3a44" : "#e62117"; rrect(-190, -46, 380, 92, 46); ctx.fill();
  ctx.font = "800 40px Inter"; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(pressed ? "SUBSCRIBED" : "SUBSCRIBE", 0, 2);
  // bell
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(250, -6, 26, Math.PI, 0); ctx.lineTo(276, 16); ctx.lineTo(224, 16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(250, 24, 8, 0, 7); ctx.fill();
  // cursor
  const ct = clamp((t - t0 - 0.5) / 0.8);
  const cx = lerp(220, 40, easeOut(ct)), cy = lerp(160, 20, easeOut(ct));
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 48); ctx.lineTo(cx + 13, cy + 36); ctx.lineTo(cx + 24, cy + 58); ctx.lineTo(cx + 32, cy + 54); ctx.lineTo(cx + 21, cy + 32); ctx.lineTo(cx + 38, cy + 32); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ final pass
export function finish(frame, o = {}) {
  ctx.save();
  if (o.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${clamp(o.flash)})`; ctx.fillRect(0, 0, W, H); }
  if (o.tint) { ctx.fillStyle = o.tint; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = o.vignette ?? 1; ctx.drawImage(vig, 0, 0); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = o.grain ?? 0.16;
  ctx.drawImage(grains[frame % grains.length], 0, 0, W, H);
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  if (o.fade != null && o.fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - clamp(o.fade)})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
export function bars(alpha = 1) {
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, BAR); ctx.fillRect(0, H - BAR, W, BAR);
}
