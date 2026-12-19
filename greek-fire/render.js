// Offline-bundled Three.js PBR sharded cloud renderer + local 24-shot preview mode.
// Cloud usage:   node greek-fire/render.js <sceneIdx> <totalFrames> [shardIdx shardCount]
// Preview usage: node greek-fire/render.js --preview
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

const SHOT_FRAMES = [
  114, 114, 129,
  126, 144, 151,
  156, 144, 128,
  132, 111, 105, 132,
  159, 168,
  153, 132, 129,
  135, 129, 118,
  138, 132, 137,
];
const SHOT_LABELS = [
  's01_01a', 's02_01b', 's03_01c',
  's04_02a', 's05_02b', 's06_02c',
  's07_03a', 's08_03b', 's09_03c',
  's10_04a', 's11_04b', 's12_04c', 's13_04d',
  's14_05a', 's15_05b',
  's16_06a', 's17_06b', 's18_06c',
  's19_07a', 's20_07b', 's21_07c',
  's22_08a', 's23_08b', 's24_08c',
];
const SHOT_SAMPLE_U = [
  0.58, 0.58, 0.62,
  0.50, 0.55, 0.62,
  0.50, 0.58, 0.62,
  0.52, 0.58, 0.55, 0.64,
  0.52, 0.65,
  0.52, 0.52, 0.60,
  0.50, 0.62, 0.62,
  0.62, 0.62, 0.62,
];
const FPS = 30;
const isPreview = process.argv.includes('--preview');

function loadPuppeteer() {
  try { return require('puppeteer'); } catch {
    return require(path.resolve(REPO_ROOT, '..', 'emoney-explainer-2hlab', 'tools', 'node_modules', 'puppeteer-core'));
  }
}

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  const file = path.join(REPO_ROOT, p === '/' ? 'greek-fire/index.html' : p.replace(/^\/+/, ''));
  if (!file.startsWith(REPO_ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const puppeteer = loadPuppeteer();

  const launchOpts = {
    headless: true,
    protocolTimeout: 600000,
    args: isPreview
      ? ['--no-sandbox', '--disable-setuid-sandbox', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-dev-shm-usage']
      : ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--window-size=1080,1920'],
  };
  if (isPreview && process.platform === 'win32') {
    const winChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    if (fs.existsSync(winChrome)) launchOpts.executablePath = winChrome;
  }

  const browser = await puppeteer.launch(launchOpts);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => { errors.push(String(e)); console.log('[pageerror]', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('[console.error]', m.text()); } });
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/greek-fire/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction('window.__ready===true', { timeout: 60000 });

  if (isPreview) {
    const boxOk = await page.evaluate(() => window.__box3Check);
    console.log(`THREE.Box3 / Muzzle-Lock Check: ${boxOk ? 'PASS' : 'FAIL'}`);
    const pDir = path.join(__dirname, 'preview_frames');
    fs.mkdirSync(pDir, { recursive: true });
    const durs = SHOT_FRAMES.map((f) => f / FPS);
    const paths = [];
    for (let idx = 0; idx < SHOT_FRAMES.length; idx++) {
      const sec = durs[idx] * SHOT_SAMPLE_U[idx];
      await page.evaluate((i, tt, d) => window.renderScene(i, tt, d), idx, sec, durs[idx]);
      const outP = path.join(pDir, `${SHOT_LABELS[idx]}.png`);
      await page.screenshot({ path: outP });
      paths.push(outP);
    }
    const sheetPath = path.join(__dirname, 'preview_contact_sheet.jpg');
    const inputs = paths.flatMap((p) => ['-i', p]);
    const concat = paths.map((_, i) => `[${i}:v]`).join('');
    const fc = `${concat}concat=n=24:v=1:a=0,scale=270:480,tile=6x4:padding=6:margin=6:color=0x090706[out]`;
    execFileSync('ffmpeg', ['-y', ...inputs, '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', '-q:v', '3', sheetPath, '-loglevel', 'error']);
    console.log(`Saved ${sheetPath} (24 shots) | Console errors: ${errors.length}`);
    await browser.close(); server.close();
    process.exit(errors.length ? 1 : (boxOk ? 0 : 2));
  }

  const t0 = Date.now();
  const idx = +process.argv[2];
  const total = +process.argv[3];
  const shard = +(process.argv[4] || 0);
  const shards = +(process.argv[5] || 1);
  const dur = total / FPS;
  const dir = path.join(REPO_ROOT, 'footage', `scene${idx + 1}`);
  fs.mkdirSync(dir, { recursive: true });

  let n = 0;
  for (let f = 0; f < total; f++) {
    if (f % shards !== shard) continue;
    await page.evaluate((i, tt, d) => window.renderScene(i, tt, d), idx, f / FPS, dur);
    await page.screenshot({ path: path.join(dir, `frame_${String(f).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    n++;
    if (n % 60 === 0) console.log(`scene${idx + 1} shard${shard} ${n} frames ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  console.log(`scene${idx + 1} shard${shard}/${shards}: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s | errors=${errors.length}`);
  await browser.close(); server.close();
  if (errors.length) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
