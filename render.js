// Headless frame renderer: serves the project, drives Chromium (SwiftShader WebGL2), writes JPEG frames.
// usage: node render.js --start 0 --end 2520 [--every 1] [--scale 1] [--out frames] [--times 1,2,3]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
const ROOT = __dirname;
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/timeline.json')));
const FPS = TL.fps;
let TOTAL = Math.round(TL.duration * FPS);
const every = +(args.every ?? 1), scale = args.scale ?? '1';
const out = path.resolve(args.out ?? 'frames');
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const pagePath = args.video ? `/src/videos/index.html?video=${args.video}&scale=${scale}` : args.ch ? `/src/${args.series || 'series'}/index.html?ch=${args.ch}&scale=${scale}` : `/src/index.html?scale=${scale}`;
  await page.goto(`http://localhost:${port}${pagePath}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 300000 });
  console.log('debug', JSON.stringify(await page.evaluate(() => window.debugInfo())));
  if (args.cam) for (const t of args.cam.split(',')) console.log('cam', t, JSON.stringify(await page.evaluate((t) => window.debugCam(t), +t)));
  if (args.map) { const [x0, x1, z0, z1] = args.map.split(',').map(Number); const rows = await page.evaluate(([a, b, c, d]) => window.mapAt(a, b, c, d), [x0, x1, z0, z1]); rows.forEach((r, i) => console.log('map', String(z0 + i).padStart(4), r)); }
  if (args.scan) { const bad = await page.evaluate(() => window.scanCams(0.1)); const g = {}; for (const [t, sh, k] of bad) { const key = sh + ' ' + k; (g[key] = g[key] || []).push(t); } for (const k in g) console.log('scan shot', k, g[k][0], '-', g[k][g[k].length - 1], '(' + g[k].length + ')'); console.log('scan done', bad.length); }
  if (args.ch || args.video) TOTAL = Math.round((await page.evaluate(() => window.CH_DURATION)) * FPS);
  const start = +(args.start ?? 0), end = Math.min(TOTAL, +(args.end ?? TOTAL));
  if (args.events) {
    fs.writeFileSync(path.resolve(args.events), JSON.stringify(await page.evaluate(() => (window.getAudioCues ? window.getAudioCues() : window.getAudioEvents())), null, 1));
    console.log('events written');
  }
  const frames = args.times ? args.times.split(',').map((s) => Math.round(parseFloat(s) * FPS)) : [];
  if (!args.times) for (let f = start; f < end; f += every) frames.push(f);
  const t0 = Date.now();
  for (const f of frames) {
    const file = path.join(out, String(f).padStart(5, '0') + '.jpg');
    if (args.skip && fs.existsSync(file)) continue;
    const url = await page.evaluate((t) => window.renderFrame(t), f / FPS);
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    if (frames.length < 40 || f % 30 === 0) console.log(`frame ${f} (${(f / FPS).toFixed(2)}s) ${((Date.now() - t0) / 1000).toFixed(1)}s elapsed`);
  }
  await browser.close(); server.close();
  console.log('done', frames.length, 'frames in', ((Date.now() - t0) / 1000).toFixed(1), 's');
});
