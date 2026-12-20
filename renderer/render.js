// Usage: node render.js <shot> [fps]  -> out/<shot>.mp4 (silent, 1080x1920)
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const shot = process.argv[2], fps = Number(process.argv[3] || 30);
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
}).listen(0);
(async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[err]', e.message));
  await page.goto(`http://localhost:${port}/index.html?shot=${shot}`);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  const duration = await page.evaluate(() => window.SHOT.duration);
  const n = Math.round(duration * fps);
  const dir = path.join(root, 'out', shot); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const stage = await page.$('#stage');
  for (let i = 0; i < n; i++) {
    await page.evaluate(t => window.SHOT.renderAt(t), i / fps);
    await stage.screenshot({ path: path.join(dir, `f${String(i).padStart(5, '0')}.png`) });
    if (i % 30 === 0) console.log(`frame ${i}/${n}`);
  }
  await browser.close(); server.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', path.join(root, 'out', `${shot}.mp4`)]);
  console.log('done', path.join(root, 'out', `${shot}.mp4`));
})();
