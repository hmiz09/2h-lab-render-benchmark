import * as THREE from 'three';

export const hash = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / Math.max(1e-6, b - a));
export const smoothstep = (a, b, x) => {
  const u = invLerp(a, b, x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

// Shadow helper
export function sh(o) {
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

// Offline replacement for RoundedBoxGeometry using built-in ExtrudeGeometry
export function beveledBox(w, h, d, r = 0.02, segs = 2) {
  const rr = Math.min(r, w * 0.22, h * 0.22, d * 0.22);
  const hw = w * 0.5 - rr;
  const hh = h * 0.5 - rr;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - rr);
  shape.lineTo(hw, -hh - rr);
  shape.quadraticCurveTo(hw + rr, -hh - rr, hw + rr, -hh);
  shape.lineTo(hw + rr, hh);
  shape.quadraticCurveTo(hw + rr, hh + rr, hw, hh + rr);
  shape.lineTo(-hw, hh + rr);
  shape.quadraticCurveTo(-hw - rr, hh + rr, -hw - rr, hh);
  shape.lineTo(-hw - rr, -hh);
  shape.quadraticCurveTo(-hw - rr, -hh - rr, -hw, -hh - rr);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, d - rr * 2),
    bevelEnabled: true,
    bevelThickness: rr,
    bevelSize: rr,
    bevelSegments: segs,
  });
  geo.translate(0, 0, -(d - rr * 2) * 0.5);
  return geo;
}

// Seeded canvas PBR texture pair generator (cached)
function makePair(size = 512) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const b = document.createElement('canvas'); b.width = size; b.height = size;
  return { c, b, ctx: c.getContext('2d'), bctx: b.getContext('2d') };
}

function finalizePBR(c, b, rx = 1, ry = 1) {
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.anisotropy = 8;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(rx, ry);
  bump.anisotropy = 4;
  return { map, bump };
}

function makeRng(seedStart) {
  let sd = seedStart;
  return () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  };
}

function speckle(ctx, w, h, sr, n, cols, aMax = 0.16, sMax = 2.6) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = cols[(sr() * cols.length) | 0];
    ctx.globalAlpha = 0.04 + sr() * aMax;
    ctx.fillRect(sr() * w, sr() * h, 0.8 + sr() * sMax, 0.8 + sr() * sMax);
  }
  ctx.globalAlpha = 1;
}

export function makeOakWoodPBR(rx = 2, ry = 2, base = '#694326', dark = '#362010', seed = 101) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * ph;
    const tone = (sr() - 0.5) * 26;
    ctx.fillStyle = tone > 0 ? `rgba(255,220,175,${tone / 255})` : `rgba(18,10,4,${-tone / 255})`;
    ctx.fillRect(0, py, 512, ph);
    ctx.fillStyle = '#180d06'; ctx.fillRect(0, py, 512, 3);
    bctx.fillStyle = '#1c1c1c'; bctx.fillRect(0, py, 512, 4);
    // Butt joint & iron nail heads
    const jx = (sr() * 0.65 + 0.18) * 512;
    ctx.fillStyle = '#180d06'; ctx.fillRect(jx, py, 2.5, ph);
    bctx.fillStyle = '#242424'; bctx.fillRect(jx, py, 3, ph);
    for (const dy of [12, ph - 12]) {
      for (const dx of [-10, 10]) {
        ctx.fillStyle = '#241c18';
        ctx.beginPath(); ctx.arc(jx + dx, py + dy, 3.2, 0, Math.PI * 2); ctx.fill();
        bctx.fillStyle = '#d4d4d4';
        bctx.beginPath(); bctx.arc(jx + dx, py + dy, 3.2, 0, Math.PI * 2); bctx.fill();
      }
    }
  }
  for (let i = 0; i < 320; i++) {
    const y = sr() * 512;
    ctx.strokeStyle = i % 3 === 0 ? dark : '#865a38';
    ctx.globalAlpha = 0.12 + sr() * 0.18;
    ctx.lineWidth = 0.9 + sr() * 2.1;
    bctx.strokeStyle = i % 3 === 0 ? '#585858' : '#a8a8a8';
    bctx.globalAlpha = 0.18; bctx.lineWidth = ctx.lineWidth;
    const d1 = (sr() - 0.5) * 14, d2 = (sr() - 0.5) * 14;
    for (const t of [ctx, bctx]) {
      t.beginPath(); t.moveTo(0, y); t.bezierCurveTo(170, y + d1, 340, y + d2, 512, y); t.stroke();
    }
  }
  ctx.globalAlpha = 1; bctx.globalAlpha = 1;
  return finalizePBR(c, b, rx, ry);
}

export function makeHammeredBronzePBR(rx = 2, ry = 2, seed = 202, baseCol = '#b57438') {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = baseCol; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 440; i++) {
    const x = sr() * 512, y = sr() * 512, rad = 6 + sr() * 18;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(246,184,104,0.24)' : 'rgba(72,40,14,0.20)');
    g.addColorStop(1, 'rgba(160,100,45,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();

    const bg = bctx.createRadialGradient(x, y, 1, x, y, rad);
    bg.addColorStop(0, 'rgba(176,176,176,0.28)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bg; bctx.beginPath(); bctx.arc(x, y, rad, 0, Math.PI * 2); bctx.fill();
  }
  // Subtle verdigris patina flecks
  for (let i = 0; i < 72; i++) {
    ctx.fillStyle = 'rgba(78,148,132,0.16)';
    ctx.beginPath(); ctx.arc(sr() * 512, sr() * 512, 2.5 + sr() * 9, 0, Math.PI * 2); ctx.fill();
  }
  // Riveted seam strips
  for (const ryPos of [24, 256, 488]) {
    ctx.fillStyle = 'rgba(42,24,10,0.45)'; ctx.fillRect(0, ryPos - 10, 512, 20);
    for (let rxPos = 32; rxPos < 512; rxPos += 64) {
      ctx.fillStyle = '#dfa056'; ctx.beginPath(); ctx.arc(rxPos, ryPos, 5.5, 0, Math.PI * 2); ctx.fill();
      bctx.fillStyle = '#ececec'; bctx.beginPath(); bctx.arc(rxPos, ryPos, 5.5, 0, Math.PI * 2); bctx.fill();
    }
  }
  return finalizePBR(c, b, rx, ry);
}

// Iconic Constantinople alternating red-brick & cream limestone Theodosian Wall bands!
export function makeByzantineWallPBR(rx = 3, ry = 1, seed = 303) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = '#c9b492'; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const isBrick = (r % 5 === 2 || r % 5 === 3);
    const cols = isBrick ? 12 : 6;
    const bw = 512 / cols;
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + off + 2, by = r * rh + 2;
      if (isBrick) {
        ctx.fillStyle = `rgb(${132 + (sr() * 34 | 0)},${60 + (sr() * 18 | 0)},${44 + (sr() * 14 | 0)})`;
      } else {
        ctx.fillStyle = `rgb(${182 + (sr() * 28 | 0)},${162 + (sr() * 24 | 0)},${132 + (sr() * 22 | 0)})`;
      }
      ctx.fillRect(bx, by, bw - 4, rh - 4);
      bctx.fillStyle = isBrick ? '#a4a4a4' : '#bebebe';
      bctx.fillRect(bx, by, bw - 4, rh - 4);
    }
  }
  speckle(ctx, 512, 512, sr, 2800, ['#3d3124', '#ece0c6', '#6b4228'], 0.14, 2.5);
  return finalizePBR(c, b, rx, ry);
}

export function makeLimestonePBR(rx = 2, ry = 2, tint = '#c2b093', seed = 404) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = tint; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);

  const rows = 8, cols = 4;
  const bh = 512 / rows, bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + off, by = r * bh;
      const sh = (sr() - 0.5) * 32;
      ctx.fillStyle = sh > 0 ? `rgba(255,244,224,${sh / 255})` : `rgba(36,28,20,${-sh / 255})`;
      ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      ctx.strokeStyle = 'rgba(48,38,28,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(bx, by, bw, bh);
      bctx.strokeStyle = '#303030'; bctx.lineWidth = 4; bctx.strokeRect(bx, by, bw, bh);
    }
  }
  speckle(ctx, 512, 512, sr, 2400, ['#483a2c', '#efe6d0'], 0.12, 3);
  return finalizePBR(c, b, rx, ry);
}

export function makeMarbleFlutedPBR(rx = 2, ry = 1, seed = 455) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = '#dfd2bc'; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);
  const flutes = 16;
  const fw = 512 / flutes;
  for (let i = 0; i < flutes; i++) {
    const g = ctx.createLinearGradient(i * fw, 0, (i + 1) * fw, 0);
    g.addColorStop(0, '#afa088');
    g.addColorStop(0.45, '#ebe2cf');
    g.addColorStop(1, '#9d8c74');
    ctx.fillStyle = g; ctx.fillRect(i * fw, 0, fw, 512);

    const bg = bctx.createLinearGradient(i * fw, 0, (i + 1) * fw, 0);
    bg.addColorStop(0, '#444'); bg.addColorStop(0.5, '#d8d8d8'); bg.addColorStop(1, '#444');
    bctx.fillStyle = bg; bctx.fillRect(i * fw, 0, fw, 512);
  }
  speckle(ctx, 512, 512, sr, 1800, ['#726452', '#f7f0e2', '#646e52'], 0.12, 2.5);
  return finalizePBR(c, b, rx, ry);
}

export function makeTerracottaRoofPBR(rx = 2, ry = 2, seed = 505) {
  const { c, b, ctx, bctx } = makePair(256);
  const sr = makeRng(seed);
  ctx.fillStyle = '#7c3824'; ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070'; bctx.fillRect(0, 0, 256, 256);
  const tw = 32, th = 28;
  for (let y = 0; y < 10; y++) {
    for (let x = -1; x < 9; x++) {
      const ox = x * tw + (y % 2 ? tw * 0.5 : 0), oy = y * th;
      ctx.fillStyle = `rgb(${152 + (sr() * 34 | 0)},${76 + (sr() * 20 | 0)},${48 + (sr() * 14 | 0)})`;
      ctx.fillRect(ox + 1.5, oy + 1.5, tw - 3, th - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(ox, oy + th - 3, tw, 3);
      bctx.fillStyle = '#b4b4b4'; bctx.fillRect(ox + 2, oy + 2, tw - 4, th - 4);
    }
  }
  return finalizePBR(c, b, rx, ry);
}

export function makeBrickFurnacePBR(rx = 2, ry = 1, seed = 606) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = '#332720'; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#2c2c2c'; bctx.fillRect(0, 0, 512, 512);
  const rows = 10, cols = 5, bh = 512 / rows, bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const bx = col * bw + off + 4, by = r * bh + 4;
      const v = sr();
      ctx.fillStyle = `rgb(${112 + (v * 52 | 0)},${44 + (v * 24 | 0)},${28 + (v * 16 | 0)})`;
      ctx.fillRect(bx, by, bw - 8, bh - 8);
      bctx.fillStyle = `rgb(${155 + (v * 50 | 0)},${155 + (v * 50 | 0)},${155 + (v * 50 | 0)})`;
      bctx.fillRect(bx, by, bw - 8, bh - 8);
    }
  }
  const sg = ctx.createRadialGradient(256, 360, 40, 256, 320, 280);
  sg.addColorStop(0, 'rgba(12,6,4,0.56)'); sg.addColorStop(1, 'rgba(12,6,4,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 512);
  return finalizePBR(c, b, rx, ry);
}

export function makeMetalPBR(rx = 2, ry = 2, base = '#2a3036', streak = '#465058', seed = 707) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 480; i++) {
    const y = sr() * 512;
    ctx.strokeStyle = i % 3 === 0 ? '#121518' : streak;
    ctx.globalAlpha = 0.08 + sr() * 0.14;
    ctx.lineWidth = 0.8 + sr() * 1.4;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
    bctx.strokeStyle = i % 2 === 0 ? '#686868' : '#9a9a9a';
    bctx.globalAlpha = 0.14; bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(512, y); bctx.stroke();
  }
  ctx.globalAlpha = 1; bctx.globalAlpha = 1;
  return finalizePBR(c, b, rx, ry);
}

export function makeOliveSteelPBR(rx = 1, ry = 1, seed = 808) {
  const { c, b, ctx, bctx } = makePair(512);
  const sr = makeRng(seed);
  ctx.fillStyle = '#4e583c'; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = sr() * 512, y = sr() * 512, rad = 8 + sr() * 24;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(104,116,82,0.14)' : 'rgba(34,40,26,0.16)';
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 95; i++) {
    const x = sr() * 512, y = sr() * 512, len = 8 + sr() * 28, ang = (sr() - 0.5) * 1.4;
    ctx.strokeStyle = 'rgba(182,188,182,0.25)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
  }
  for (const wy of [96, 416]) {
    ctx.fillStyle = '#333b28'; ctx.fillRect(0, wy, 512, 8);
    bctx.fillStyle = '#c8c8c8'; bctx.fillRect(0, wy, 512, 6);
  }
  return finalizePBR(c, b, rx, ry);
}

export function makeLateenSailTex(isEnemy = false) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const sr = makeRng(isEnemy ? 911 : 909);
  ctx.fillStyle = isEnemy ? '#8d432e' : '#e0d0b0';
  ctx.fillRect(0, 0, 512, 512);
  for (let px = 0; px < 512; px += 64) {
    ctx.strokeStyle = isEnemy ? 'rgba(54,22,14,0.38)' : 'rgba(108,86,60,0.34)';
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, 512); ctx.stroke();
  }
  if (isEnemy) {
    ctx.fillStyle = 'rgba(225,196,154,0.34)';
    for (let y = 64; y < 512; y += 128) ctx.fillRect(0, y, 512, 34);
  } else {
    // Imperial crimson Byzantine cross
    ctx.fillStyle = 'rgba(148,38,28,0.72)';
    ctx.fillRect(200, 200, 32, 160);
    ctx.fillRect(136, 264, 160, 32);
  }
  speckle(ctx, 512, 512, sr, 1800, ['#4d3822', '#f8efe0'], 0.08, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function makeBrassDialTex() {
  const S = 512, cx = 256, cy = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(cx, cy - 30, 20, cx, cy, 244);
  g.addColorStop(0, '#fcf3e0'); g.addColorStop(0.82, '#e2cca2'); g.addColorStop(1, '#a5844e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 252, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a82a14'; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.arc(cx, cy, 188, -0.45, 0.72); ctx.stroke();
  ctx.strokeStyle = '#2c1e12'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 202, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI * 0.75 + (i / 28) * Math.PI * 1.5;
    const maj = i % 4 === 0;
    ctx.strokeStyle = i >= 22 ? '#8f1e0c' : '#24170c';
    ctx.lineWidth = maj ? 6 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (maj ? 162 : 182), cy + Math.sin(a) * (maj ? 162 : 182));
    ctx.lineTo(cx + Math.cos(a) * 202, cy + Math.sin(a) * 202);
    ctx.stroke();
    if (maj) {
      ctx.fillStyle = i >= 22 ? '#8f1e0c' : '#24170c';
      ctx.font = 'bold 28px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.round((i / 28) * 100)), cx + Math.cos(a) * 130, cy + Math.sin(a) * 130);
    }
  }
  ctx.fillStyle = '#3b2614'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center';
  ctx.fillText('BAR', cx, cy + 78);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function makeParchmentDiagramTex() {
  const S = 1024;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const sr = makeRng(1204);
  const grad = ctx.createRadialGradient(512, 490, 80, 512, 512, 740);
  grad.addColorStop(0, '#f3e1bc'); grad.addColorStop(0.58, '#ddc08b');
  grad.addColorStop(0.86, '#b78e57'); grad.addColorStop(1, '#79552c');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, S, S);
  speckle(ctx, S, S, sr, 4200, ['#5c3a1c', '#fff6dc', '#82562a'], 0.08, 8);

  // Double crimson & sepia Byzantine border
  ctx.strokeStyle = '#7e2412'; ctx.lineWidth = 7; ctx.strokeRect(48, 48, S - 96, S - 96);
  ctx.strokeStyle = '#422414'; ctx.lineWidth = 3; ctx.strokeRect(66, 66, S - 132, S - 132);
  for (const [rx, ry] of [[66, 66], [S - 66, 66], [66, S - 66], [S - 66, S - 66]]) {
    ctx.fillStyle = '#8b2914'; ctx.beginPath(); ctx.arc(rx, ry, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d4a64a'; ctx.lineWidth = 3; ctx.stroke();
  }
  // Ink Haldon & Byrne siphon schematic
  ctx.strokeStyle = '#331c0d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(118, 740); ctx.quadraticCurveTo(460, 770, 795, 620); ctx.lineTo(845, 435); ctx.stroke();
  ctx.fillStyle = 'rgba(130,52,24,0.22)'; ctx.fillRect(184, 650, 176, 86); ctx.strokeRect(184, 650, 176, 86);
  ctx.fillStyle = 'rgba(184,122,48,0.22)'; ctx.beginPath(); ctx.arc(272, 558, 92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 10; ctx.strokeStyle = '#6c3e18';
  ctx.beginPath(); ctx.moveTo(352, 608); ctx.lineTo(445, 608); ctx.lineTo(445, 580); ctx.lineTo(585, 580); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = '#331c0d';
  for (const cx of [474, 560]) {
    ctx.fillStyle = 'rgba(198,148,68,0.22)'; ctx.fillRect(cx - 26, 475, 52, 175); ctx.strokeRect(cx - 26, 475, 52, 175);
    ctx.fillStyle = 'rgba(110,74,30,0.45)'; ctx.fillRect(cx - 22, 535, 44, 24);
  }
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(435, 386); ctx.lineTo(599, 424); ctx.stroke();
  ctx.lineWidth = 18; ctx.strokeStyle = '#331c0d';
  ctx.beginPath(); ctx.moveTo(585, 560); ctx.bezierCurveTo(675, 548, 695, 408, 765, 368); ctx.stroke();
  ctx.strokeStyle = '#d29c4c'; ctx.lineWidth = 11; ctx.stroke();
  ctx.strokeStyle = '#a32b12';
  for (let k = 0; k < 7; k++) {
    ctx.lineWidth = 4 - k * 0.35;
    ctx.beginPath(); ctx.moveTo(836, 366); ctx.quadraticCurveTo(895, 325 + k * 14, 948, 336 + k * 16); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(132,32,16,0.72)'; ctx.beginPath(); ctx.arc(825, 195, 44, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2dfb8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(825, 166); ctx.lineTo(825, 224); ctx.moveTo(796, 195); ctx.lineTo(854, 195); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function createSharedMaterials() {
  const oak = makeOakWoodPBR(2, 2, '#6c4424', '#382010', 101);
  const darkOak = makeOakWoodPBR(2, 2, '#3d2515', '#1a0e06', 102);
  const wetOak = makeOakWoodPBR(2, 2, '#2a221b', '#120f0c', 103);
  const bronze = makeHammeredBronzePBR(2, 2, 202, '#b9783a');
  const gilded = makeHammeredBronzePBR(2, 2, 203, '#e2b154');
  const copper = makeHammeredBronzePBR(2, 2, 204, '#b86234');
  const byzWall = makeByzantineWallPBR(3, 1, 303);
  const stone = makeLimestonePBR(2, 2, '#bfa98a', 404);
  const marble = makeMarbleFlutedPBR(2, 1, 455);
  const roof = makeTerracottaRoofPBR(2, 2, 505);
  const brick = makeBrickFurnacePBR(2, 1, 606);
  const slate = makeMetalPBR(3, 3, '#1f262d', '#37424c', 701);
  const iron = makeMetalPBR(2, 2, '#2c2f34', '#4e545b', 702);
  const olive = makeOliveSteelPBR(1, 1, 808);

  return {
    oak: new THREE.MeshStandardMaterial({ map: oak.map, bumpMap: oak.bump, bumpScale: 0.045, roughness: 0.78, metalness: 0.04 }),
    darkOak: new THREE.MeshStandardMaterial({ map: darkOak.map, bumpMap: darkOak.bump, bumpScale: 0.05, roughness: 0.82, metalness: 0.05 }),
    wetOak: new THREE.MeshStandardMaterial({ map: wetOak.map, bumpMap: wetOak.bump, bumpScale: 0.055, roughness: 0.30, metalness: 0.14 }),
    bronze: new THREE.MeshStandardMaterial({ map: bronze.map, bumpMap: bronze.bump, bumpScale: 0.04, roughness: 0.34, metalness: 0.86 }),
    gildedBronze: new THREE.MeshStandardMaterial({ map: gilded.map, bumpMap: gilded.bump, bumpScale: 0.032, roughness: 0.24, metalness: 0.92 }),
    agedCopper: new THREE.MeshStandardMaterial({ map: copper.map, bumpMap: copper.bump, bumpScale: 0.035, roughness: 0.36, metalness: 0.84 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xe0ae4c, roughness: 0.24, metalness: 0.92 }),
    byzWall: new THREE.MeshStandardMaterial({ map: byzWall.map, bumpMap: byzWall.bump, bumpScale: 0.055, roughness: 0.88, metalness: 0.02 }),
    stone: new THREE.MeshStandardMaterial({ map: stone.map, bumpMap: stone.bump, bumpScale: 0.05, roughness: 0.86, metalness: 0.02 }),
    marble: new THREE.MeshStandardMaterial({ map: marble.map, bumpMap: marble.bump, bumpScale: 0.055, roughness: 0.62, metalness: 0.04 }),
    roof: new THREE.MeshStandardMaterial({ map: roof.map, bumpMap: roof.bump, bumpScale: 0.045, roughness: 0.84, metalness: 0.02 }),
    brick: new THREE.MeshStandardMaterial({ map: brick.map, bumpMap: brick.bump, bumpScale: 0.06, roughness: 0.90, metalness: 0.02 }),
    slate: new THREE.MeshStandardMaterial({ map: slate.map, bumpMap: slate.bump, bumpScale: 0.03, roughness: 0.48, metalness: 0.38 }),
    iron: new THREE.MeshStandardMaterial({ map: iron.map, bumpMap: iron.bump, bumpScale: 0.035, roughness: 0.46, metalness: 0.82 }),
    oliveSteel: new THREE.MeshStandardMaterial({ map: olive.map, bumpMap: olive.bump, bumpScale: 0.03, roughness: 0.56, metalness: 0.35 }),
    blueGraySteel: new THREE.MeshStandardMaterial({ map: iron.map, bumpMap: iron.bump, bumpScale: 0.025, color: 0x5c7082, roughness: 0.42, metalness: 0.62 }),
    yellowBand: new THREE.MeshStandardMaterial({ color: 0xe5b832, roughness: 0.48, metalness: 0.22 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.88, metalness: 0.04 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.72, metalness: 0.06 }),
    rope: new THREE.MeshStandardMaterial({ color: 0x9e8154, roughness: 0.92 }),
    sail: new THREE.MeshStandardMaterial({ map: makeLateenSailTex(false), roughness: 0.84, side: THREE.DoubleSide }),
    enemySail: new THREE.MeshStandardMaterial({ map: makeLateenSailTex(true), roughness: 0.86, side: THREE.DoubleSide }),
    imperialPurple: new THREE.MeshStandardMaterial({ color: 0x6e1c38, roughness: 0.74, side: THREE.DoubleSide }),
    crimsonWax: new THREE.MeshStandardMaterial({ color: 0x841818, roughness: 0.42 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x2f4e2a, roughness: 0.92 }),
    oliveTree: new THREE.MeshStandardMaterial({ color: 0x4b633c, roughness: 0.90 }),
    moss: new THREE.MeshStandardMaterial({ color: 0x3e5430, roughness: 0.95 }),
    sand: new THREE.MeshStandardMaterial({ color: 0x6d614d, roughness: 0.96 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xd9f0fa, roughness: 0.07, metalness: 0.12,
      clearcoat: 1.0, clearcoatRoughness: 0.05,
      transparent: true, opacity: 0.28, depthWrite: false,
    }),
    waterDisc: new THREE.MeshPhysicalMaterial({
      color: 0x318fb5, roughness: 0.10, metalness: 0.05,
      transparent: true, opacity: 0.62, depthWrite: false,
    }),
    boreDark: new THREE.MeshStandardMaterial({ color: 0x100b08, roughness: 0.92, metalness: 0.2 }),
    dialFace: new THREE.MeshStandardMaterial({ map: makeBrassDialTex(), roughness: 0.34, metalness: 0.04 }),
    parchmentTex: makeParchmentDiagramTex(),
    naphthaFluid: new THREE.MeshPhysicalMaterial({
      color: 0xff6e18, emissive: 0xcc3c04, emissiveIntensity: 1.25,
      roughness: 0.14, clearcoat: 1.0, transparent: true, opacity: 0.92,
    }),
    barnacle: new THREE.MeshStandardMaterial({ color: 0x8e897b, roughness: 0.92 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xd6c7ae, roughness: 0.88 }),
    domeLead: new THREE.MeshStandardMaterial({ color: 0x5c666d, roughness: 0.56, metalness: 0.45 }),
  };
}
