// Headless frame renderer: serves the project, drives Chromium (SwiftShader WebGL2), writes JPEG frames.
// usage: node render.js --start 0 --end 2520 [--every 1] [--scale 1] [--out frames] [--times 1,2,3]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? a.concat([[v.slice(2), arr[i + 1]]]) : a), []));
const ROOT = __dirname;
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/timeline.json')));
const FPS = TL.fps, TOTAL = Math.round(TL.duration * FPS);
const start = +(args.start ?? 0), end = +(args.end ?? TOTAL), every = +(args.every ?? 1), scale = args.scale ?? '1';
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
  await page.goto(`http://localhost:${port}/src/index.html?scale=${scale}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 300000 });
  console.log('debug', JSON.stringify(await page.evaluate(() => window.debugInfo())));
  if (args.events) {
    fs.writeFileSync(path.resolve(args.events), JSON.stringify(await page.evaluate(() => window.getAudioEvents()), null, 1));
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
