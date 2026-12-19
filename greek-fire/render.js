// Offline-bundled Three.js PBR sharded cloud renderer + local preview mode.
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

const SHOT_FRAMES = [357, 421, 428, 480, 327, 414, 382, 407];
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
    const snaps = [
      ['01_s1_close', 0, 1.2], ['02_s1_wide', 0, durs[0] * 0.72],
      ['03_s2_pour', 1, 3.2], ['04_s2_spread', 1, durs[1] * 0.78],
      ['05_s3_map', 2, durs[2] * 0.56],
      ['06_s4_cauldron', 3, durs[3] * 0.22], ['07_s4_pump', 3, durs[3] * 0.50], ['08_s4_dragon', 3, durs[3] * 0.85],
      ['09_s5_secret', 4, durs[4] * 0.85], ['10_s6_chem', 5, durs[5] * 0.55],
      ['11_s7_lost', 6, durs[6] * 0.68], ['12_s8_modern', 7, durs[7] * 0.62],
    ];
    const paths = [];
    for (const [lbl, idx, sec] of snaps) {
      await page.evaluate((i, tt, d) => window.renderScene(i, tt, d), idx, sec, durs[idx]);
      const outP = path.join(pDir, `${lbl}.png`);
      await page.screenshot({ path: outP });
      paths.push(outP);
    }
    const sheetPath = path.join(__dirname, 'preview_contact_sheet.jpg');
    const inputs = paths.flatMap((p) => ['-i', p]);
    const fc = paths.map((_, i) => `[${i}:v]scale=360:640[v${i}]`).join(';') + ';' +
      paths.map((_, i) => `[v${i}]`).join('') +
      'xstack=inputs=12:layout=0_0|w0_0|w0+w1_0|w0+w1+w2_0|0_h0|w0_h0|w0+w1_h0|w0+w1+w2_h0|0_h0+h4|w0_h0+h4|w0+w1_h0+h4|w0+w1+w2_h0+h4[out]';
    execFileSync('ffmpeg', ['-y', ...inputs, '-filter_complex', fc, '-map', '[out]', '-q:v', '3', sheetPath, '-loglevel', 'error']);
    console.log(`Saved ${sheetPath} | Console errors: ${errors.length}`);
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
