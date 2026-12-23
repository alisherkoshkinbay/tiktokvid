// Extra 2D overlays for the growing story.
import { ctx, W, H, BAR, dotText, label, title } from "./overlay.js";
import { clamp, lerp, ease, easeOut, easeIO, rng, noise } from "./lib.js";

export function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
export function panel(x, y, w, h, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "rgba(18,14,24,0.84)"; ctx.strokeStyle = "rgba(255,174,52,0.55)"; ctx.lineWidth = 2.5; rrect(x, y, w, h, 18); ctx.fill(); ctx.stroke(); ctx.restore();
}
// HUD: clock (left) + height (right)
export function hud2(clock, hs, a = 1, dir = "^") {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(30,18,6,0.85)"; ctx.strokeStyle = "rgba(255,174,52,0.45)"; ctx.lineWidth = 2;
  rrect(60, 26, 270, 86, 14); ctx.fill(); ctx.stroke();
  dotText(clock, 195, 44, 7, "#ffae34", "center");
  const txt = dir + hs; const w = txt.length * 42 + 50;
  rrect(W - 60 - w, 26, w, 86, 14); ctx.fill(); ctx.stroke();
  dotText(txt, W - 60 - w / 2, 44, 7, dir === "v" ? "#7fd3ff" : "#ffae34", "center");
  ctx.restore();
}
const txt = (s, x, y, size, col = "#fff", align = "left", weight = 800, a = 1) => { ctx.save(); ctx.globalAlpha *= a; ctx.font = `${weight} ${size}px Inter`; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); ctx.restore(); };
export { txt };

// exponential growth chart. prog: 0..1 x-extent drawn (minutes 0..60*prog), mode: doubling marks alpha
export function growthChart(x, y, w, h, a, prog, marks = 0, maxMin = 42, zoomOut = 0) {
  if (a <= 0) return;
  panel(x, y, w, h, a);
  ctx.save(); ctx.globalAlpha = a;
  const px = x + 90, py = y + h - 70, pw = w - 130, ph = h - 140;
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py - ph); ctx.lineTo(px, py); ctx.lineTo(px + pw, py); ctx.stroke();
  const yMax = lerp(12, 1.8 * Math.pow(1.1, maxMin) * 1.05, zoomOut);
  txt("HEIGHT", px - 10, y + 40, 22, "rgba(255,255,255,0.7)", "left", 700);
  txt("MINUTES", px + pw, py + 38, 22, "rgba(255,255,255,0.7)", "right", 700);
  for (let m = 0; m <= maxMin; m += 7) txt(String(m), px + pw * m / maxMin, py + 18, 20, "rgba(255,255,255,0.6)", "center", 600);
  const ym = (v) => py - ph * Math.min(1.25, v / yMax);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y + 10, w, h - 20); ctx.clip();
  ctx.strokeStyle = "#ffae34"; ctx.lineWidth = 6; ctx.shadowColor = "#ffae34"; ctx.shadowBlur = 14; ctx.beginPath();
  const end = maxMin * prog;
  for (let m = 0; m <= end; m += 0.25) { const X = px + pw * m / maxMin, Y = ym(1.8 * Math.pow(1.1, m)); m === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }
  ctx.stroke(); ctx.shadowBlur = 0;
  // doubling markers
  for (let k = 1; k <= 5; k++) {
    const m = 7.27 * k; if (m > end) break;
    const al = clamp(marks * 5 - (k - 1)); if (al <= 0) continue;
    const X = px + pw * m / maxMin, Y = ym(1.8 * Math.pow(2, k));
    ctx.globalAlpha = a * al; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(X, Y, 8, 0, 7); ctx.fill();
    txt("×" + Math.pow(2, k), X - 14, Y - 30, 30, "#fff", "right", 800);
    ctx.globalAlpha = a;
  }
  ctx.restore();
  ctx.restore();
}

// waveform + Hz readout. hz current freq, a alpha
export function voicePanel(t, hz, a, scream = 1) {
  if (a <= 0) return;
  const x = 1160, y = 190, w = 680, h = 360;
  panel(x, y, w, h, a);
  ctx.save(); ctx.globalAlpha = a;
  txt("YOUR VOICE", x + 30, y + 40, 24, "rgba(255,255,255,0.7)", "left", 700);
  const audible = hz >= 20;
  dotText(String(Math.round(hz)).padStart(3, " ") + " Hz".replace("Hz", "") , x + w - 210, y + 22, 6, audible ? "#ffae34" : "#ff5a5a", "center");
  txt("Hz", x + w - 60, y + 46, 34, audible ? "#ffae34" : "#ff5a5a", "right", 800);
  const mx = x + 30, my = y + 200, mw = w - 60;
  ctx.strokeStyle = audible ? "#ffae34" : "#ff5a5a"; ctx.lineWidth = 4; ctx.beginPath();
  for (let i = 0; i <= 300; i++) { const u = i / 300; const ph = u * 6 * hz / 30 * Math.PI * 2 - t * 12; const amp = 70 * scream * (0.7 + 0.3 * Math.sin(u * 9 + t * 3)); const Y = my + amp * Math.sin(ph); i ? ctx.lineTo(mx + u * mw, Y) : ctx.moveTo(mx, Y); }
  ctx.stroke();
  // hearing bar
  const bx = x + 30, by = y + h - 60, bw = w - 60;
  ctx.fillStyle = "rgba(255,255,255,0.12)"; rrect(bx, by, bw, 18, 9); ctx.fill();
  const lx = (f) => bx + bw * clamp(Math.log(f / 10) / Math.log(200 / 10));
  ctx.fillStyle = "rgba(127,211,255,0.5)"; rrect(lx(20), by, bx + bw - lx(20), 18, 9); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillRect(lx(20) - 2, by - 14, 4, 46);
  txt("20 Hz · human hearing limit", lx(20) + 12, by - 18, 20, "#7fd3ff", "left", 700);
  ctx.fillStyle = audible ? "#ffae34" : "#ff5a5a"; ctx.beginPath(); ctx.arc(lx(hz), by + 9, 13, 0, 7); ctx.fill();
  ctx.restore();
}

export function seismo(t, x, y, w, h, a, hits) {
  if (a <= 0) return;
  panel(x, y, w, h, a);
  ctx.save(); ctx.globalAlpha = a;
  txt("SEISMIC STATION · CITY CENTRE", x + 26, y + 34, 20, "rgba(255,255,255,0.7)", "left", 700);
  ctx.beginPath(); ctx.rect(x + 10, y + 50, w - 20, h - 60); ctx.clip();
  ctx.strokeStyle = "#7fd3ff"; ctx.lineWidth = 2.5; ctx.beginPath();
  const my = y + 50 + (h - 60) / 2;
  for (let i = 0; i <= 400; i++) {
    const u = i / 400, tt = t - (1 - u) * 6; let v = 0.03 * noise(tt * 40, 1);
    for (const hT of hits) { const k = tt - hT; if (k > 0) v += Math.exp(-k * 1.8) * Math.sin(k * 38) * 0.9; }
    const X = x + 10 + u * (w - 20), Y = my - v * (h - 80) / 2; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
  }
  ctx.stroke(); ctx.restore();
}

// radar: blips reroute around the head
export function radar(t, a, u) {
  if (a <= 0) return;
  const cx = 1460, cy = 470, r = 290;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(4,24,12,0.9)"; ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(80,255,140,0.35)"; ctx.lineWidth = 2;
  for (const k of [0.33, 0.66, 1]) { ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  const sw = t * 2.2; const g = ctx.createConicGradient ? ctx.createConicGradient(sw, cx, cy) : null;
  if (g) { g.addColorStop(0, "rgba(80,255,140,0.35)"); g.addColorStop(0.12, "rgba(80,255,140,0)"); g.addColorStop(1, "rgba(80,255,140,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  // head obstacle
  const hr = 60 * easeOut(clamp(u * 3));
  ctx.fillStyle = "rgba(255,80,80,0.25)"; ctx.strokeStyle = "#ff5a5a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx + 10, cy - 20, hr, 0, 7); ctx.fill(); ctx.stroke();
  if (hr > 30) txt("YOUR HEAD", cx + 10, cy - 20, 18, "#ffb3b3", "center", 800);
  const R = rng(9);
  for (let i = 0; i < 9; i++) {
    const a0 = R() * 6.28, sp = 0.05 + R() * 0.05, off = (R() - 0.5) * 1.4;
    const ph = ((t * sp + R()) % 1);
    const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
    let px = lerp(x0, -x0, ph), py = lerp(y0, -y0, ph) + off * 60;
    const dx = px - 10, dy = py + 20, d = Math.hypot(dx, dy), avoid = hr + 50;
    if (d < avoid) { px = 10 + dx / d * avoid; py = -20 + dy / d * avoid; }
    ctx.fillStyle = "#50ff8c"; ctx.beginPath(); ctx.arc(cx + px, cy + py, 6, 0, 7); ctx.fill();
    txt(["UA", "LH", "BA", "AF", "KL", "DL", "EK", "TK", "QR"][i] + (100 + i * 37), cx + px + 10, cy + py - 12, 14, "#50ff8c", "left", 700);
  }
  ctx.restore();
  txt("AIR TRAFFIC CONTROL", cx, cy + r + 50, 24, "rgba(180,255,200,0.85)", "center", 800, a);
}

// O2 bar
export function o2(level, a, t) {
  if (a <= 0) return;
  const x = 1500, y = 200, w = 340, h = 150;
  panel(x, y, w, h, a);
  ctx.save(); ctx.globalAlpha = a;
  txt("OXYGEN PER BREATH", x + 24, y + 36, 20, "rgba(255,255,255,0.75)", "left", 700);
  const bx = x + 24, by = y + 64, bw = w - 48;
  ctx.fillStyle = "rgba(255,255,255,0.12)"; rrect(bx, by, bw, 30, 15); ctx.fill();
  const col = level < 0.4 ? (Math.sin(t * 8) > 0 ? "#ff3b3b" : "#ff8080") : "#7fd3ff";
  ctx.fillStyle = col; rrect(bx, by, Math.max(30, bw * level), 30, 15); ctx.fill();
  txt(Math.round(level * 100) + "%", x + w - 24, y + 122, 34, col, "right", 800);
  if (level < 0.4) txt("DEATH ZONE", x + 24, y + 122, 30, "#ff5a5a", "left", 800);
  ctx.restore();
}

export function commentBox(t0, t, x, y) {
  const a = easeOut((t - t0) / 0.4); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = "rgba(255,255,255,0.96)"; rrect(x, y, 620, 120, 20); ctx.fill();
  ctx.fillStyle = "#ffae34"; ctx.beginPath(); ctx.arc(x + 60, y + 60, 34, 0, 7); ctx.fill();
  txt("You", x + 60, y + 60, 22, "#fff", "center", 800);
  txt("@you · just now", x + 115, y + 38, 20, "#666", "left", 600);
  const word = "shrink"; const n = Math.floor(clamp((t - t0 - 0.4) / 0.9) * word.length);
  txt(word.slice(0, n) + ((t * 2) % 1 < 0.5 ? "|" : ""), x + 115, y + 78, 40, "#111", "left", 800);
  ctx.restore();
}
