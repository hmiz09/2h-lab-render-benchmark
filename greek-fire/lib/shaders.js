import * as THREE from 'three';
import { hash, clamp, lerp } from './pbr.js';

export function makeRadialTex(stops = [
  [0.0, 'rgba(255,228,165,1.0)'],
  [0.32, 'rgba(232,126,38,0.82)'],
  [0.65, 'rgba(180,48,12,0.28)'],
  [1.0, 'rgba(0,0,0,0.0)'],
]) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  for (const [p, col] of stops) g.addColorStop(p, col);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. Atmospheric Gradient Sky Dome + Soft Sunset Glow (Zero empty sky voids!)
// ---------------------------------------------------------------------------
export function createSkyDome(topHex = 0x101c2d, midHex = 0x3b3544, horizonHex = 0xd98a52, sunDir = new THREE.Vector3(-0.35, 0.22, -0.9), sunCol = 0xffcb88) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uHor: { value: new THREE.Color(horizonHex) },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunCol: { value: new THREE.Color(sunCol) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uTop, uMid, uHor, uSunDir, uSunCol;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.30, h));
        col = mix(col, uTop, smoothstep(0.24, 0.85, h));
        // Soft dusk horizon clouds
        float cl = sin(vDir.x * 9.0 + sin(vDir.z * 7.0) * 1.4) * cos(vDir.z * 6.0) * 0.5 + 0.5;
        float clMask = smoothstep(0.06, 0.22, h) * (1.0 - smoothstep(0.32, 0.62, h)) * smoothstep(0.45, 0.88, cl);
        col = mix(col, uHor * 1.15, clMask * 0.28);
        // Sun disc & halo
        float s = max(dot(normalize(vDir), uSunDir), 0.0);
        col += uSunCol * (pow(s, 14.0) * 0.38 + pow(s, 160.0) * 1.15);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(75, 32, 20), mat);
}

// ---------------------------------------------------------------------------
// 2. Interactive 3D WebGL Ocean Surface with Live Firelight Reflections & Foam
// ---------------------------------------------------------------------------
const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  float waveH(vec2 p, float t) {
    float h = 0.0;
    h += sin(p.x * 1.05 + t * 1.55) * 0.075;
    h += sin(p.y * 1.38 - t * 1.28 + p.x * 0.50) * 0.062;
    h += sin((p.x * 0.78 - p.y * 0.92) * 2.35 + t * 2.30) * 0.032;
    h += sin((p.x * 1.65 + p.y * 1.25) * 3.60 - t * 2.95) * 0.015;
    return h * uWaveAmp;
  }
  void main() {
    vec3 p = position;
    vec4 wp0 = modelMatrix * vec4(p, 1.0);
    float eps = 0.10;
    float h0 = waveH(wp0.xz, uTime);
    float hx = waveH(wp0.xz + vec2(eps, 0.0), uTime);
    float hz = waveH(wp0.xz + vec2(0.0, eps), uTime);
    p.y += h0;
    vec3 n = normalize(vec3(h0 - hx, eps, h0 - hz));
    vNormalW = normalize(mat3(modelMatrix) * n);
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uFirePos;
  uniform vec3 uImpactPos;
  uniform float uFirePower;
  uniform vec3 uCamPos;
  uniform vec3 uDeepCol;
  uniform vec3 uMidCol;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;

  float trigNoise(vec2 p) {
    float v = 0.0;
    v += 0.50 * (sin(p.x * 1.13 + sin(p.y * 0.89)) * cos(p.y * 1.07 - cos(p.x * 0.71)) * 0.5 + 0.5);
    v += 0.30 * (sin(p.x * 2.17 - p.y * 1.63 + 1.4) * 0.5 + 0.5);
    v += 0.20 * (cos(p.x * 1.41 + p.y * 2.39 - 0.8) * 0.5 + 0.5);
    return v;
  }
  void main() {
    vec2 wp = vWorldPos.xz;
    float r1 = trigNoise(wp * 2.4 + vec2(uTime * 0.52, -uTime * 0.34));
    float r2 = trigNoise(wp * 5.8 + vec2(-uTime * 0.70, uTime * 0.44));
    vec3 N = normalize(vNormalW + vec3((r1 - 0.5) * 0.22, 0.0, (r2 - 0.5) * 0.22));
    vec3 V = normalize(uCamPos - vWorldPos);

    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    vec3 col = mix(uDeepCol, uMidCol, clamp(vWorldPos.y * 4.5 + 0.5, 0.0, 1.0));
    col = mix(col, vec3(0.24, 0.23, 0.26), fres * 0.50);

    float crest = smoothstep(0.068, 0.125, vWorldPos.y + (r1 - 0.42) * 0.058);
    col = mix(col, vec3(0.66, 0.76, 0.84), crest * 0.34);

    if (uFirePower > 0.01) {
      vec3 toFire = uFirePos - vWorldPos;
      float dFire = length(toFire.xz);
      vec3 L = normalize(toFire);
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 22.0);
      float wideGlow = exp(-dFire * 0.44) * (0.45 + 0.55 * r2);
      vec3 ft = mix(vec3(0.95, 0.34, 0.05), vec3(1.0, 0.76, 0.28), smoothstep(0.2, 0.85, spec + wideGlow * 0.4));
      col += ft * (wideGlow * 0.52 + spec * 0.78) * uFirePower;

      float dImp = length(vWorldPos.xz - uImpactPos.xz);
      float imp = exp(-dImp * 0.88) * (0.65 + 0.35 * sin(uTime * 11.0 + r1 * 6.0));
      col += vec3(0.98, 0.44, 0.08) * imp * 0.58 * uFirePower;
    }

    float fogT = 1.0 - smoothstep(-28.0, -7.0, vWorldPos.z);
    col = mix(col, vec3(0.16, 0.14, 0.16), fogT * 0.72);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createInteractiveOcean3D({ width = 46, depth = 38, segX = 110, segZ = 96, deep = 0x071d2c, mid = 0x0f3a52 } = {}) {
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    vertexShader: OCEAN_VERT,
    fragmentShader: OCEAN_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uWaveAmp: { value: 1.0 },
      uFirePos: { value: new THREE.Vector3(0.8, 0.8, 0.0) },
      uImpactPos: { value: new THREE.Vector3(1.6, 0.0, 0.0) },
      uFirePower: { value: 1.0 },
      uCamPos: { value: new THREE.Vector3(0, 2.0, 8.0) },
      uDeepCol: { value: new THREE.Color(deep) },
      uMidCol: { value: new THREE.Color(mid) },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  function update(t, camera, firePos, impactPos, firePower = 1.0, waveAmp = 1.0) {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uWaveAmp.value = waveAmp;
    mat.uniforms.uCamPos.value.copy(camera.position);
    if (firePos) mat.uniforms.uFirePos.value.copy(firePos);
    if (impactPos) mat.uniforms.uImpactPos.value.copy(impactPos);
    mat.uniforms.uFirePower.value = clamp(firePower);
  }
  return { mesh, mat, update };
}

// ---------------------------------------------------------------------------
// 3. Silky C-Infinity Volumetric Liquid-Fire Jet (NormalBlending, No Grid!)
// ---------------------------------------------------------------------------
const FLAME_VERT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime, uDrop, uWobble;
  void main() {
    vUv = uv;
    vec3 p = position;
    float u = uv.x;
    p.y -= uDrop * u * u;
    float wave = sin(u * 11.0 - uTime * 15.0) * 0.05 + sin(u * 23.0 - uTime * 25.0) * 0.025;
    p.y += wave * uWobble * u;
    p.y *= mix(0.24, 2.05, pow(u, 0.78));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FLAME_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime, uPower, uSeed;
  float trigNoise(vec2 p) {
    float v = 0.0;
    v += 0.50 * (sin(p.x * 1.13 + sin(p.y * 0.89)) * cos(p.y * 1.07 - cos(p.x * 0.71)) * 0.5 + 0.5);
    v += 0.30 * (sin(p.x * 2.17 - p.y * 1.63 + 1.4) * 0.5 + 0.5);
    v += 0.20 * (cos(p.x * 1.41 + p.y * 2.39 - 0.8) * 0.5 + 0.5);
    return v;
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * trigNoise(p); p = p * 2.07 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
  }
  void main() {
    float x = vUv.x;
    float y = (vUv.y - 0.5) * 2.0;
    float n1 = fbm(vec2(x * 5.0 - uTime * 7.6 + uSeed, y * 2.6 + sin(x * 3.5 - uTime * 4.2) * 0.35));
    float n2 = fbm(vec2(x * 11.5 - uTime * 13.0, y * 5.0 + n1 * 1.4));
    float taper = smoothstep(0.0, 0.03, x) * (1.0 - smoothstep(0.72, 1.0, x));
    float radial = 1.0 - abs(y) / max(0.08, 0.34 + 0.54 * n1 + 0.14 * x);
    float body = clamp(radial * 1.48 + (n2 - 0.44) * 0.78, 0.0, 1.0) * taper;
    float core = clamp(1.0 - abs(y) * (4.1 - 1.3 * x) + (n1 - 0.5) * 0.45, 0.0, 1.0)
               * smoothstep(0.0, 0.025, x) * (1.0 - smoothstep(0.32, 0.85, x));
    vec3 col = mix(vec3(0.20, 0.05, 0.02), vec3(0.70, 0.13, 0.02), smoothstep(0.04, 0.28, body));
    col = mix(col, vec3(0.95, 0.38, 0.06), smoothstep(0.24, 0.56, body));
    col = mix(col, vec3(0.99, 0.78, 0.26), smoothstep(0.54, 0.86, body));
    col = mix(col, vec3(1.00, 0.94, 0.72), smoothstep(0.40, 0.90, core));
    float a = clamp(body * 1.18, 0.0, 0.95) * uPower;
    if (a < 0.03) discard;
    gl_FragColor = vec4(col, a);
  }
`;

export function createVolumetricFlameJet({ length = 2.6, height = 0.65, drop = 0.45, seed = 101 } = {}) {
  const group = new THREE.Group();
  const mkMat = (off, wob) => new THREE.ShaderMaterial({
    vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPower: { value: 1 }, uDrop: { value: drop }, uWobble: { value: wob }, uSeed: { value: seed * 0.13 + off } },
  });
  const matA = mkMat(0, 1.0), matB = mkMat(7.3, 1.12);
  const geo = new THREE.PlaneGeometry(length, height, 32, 8);
  geo.translate(length * 0.5, 0, 0);
  const rA = new THREE.Mesh(geo, matA);
  const rB = new THREE.Mesh(geo, matB);
  rB.rotation.x = Math.PI * 0.42; rB.scale.y = 0.78;
  group.add(rA, rB);

  const flashMat = new THREE.SpriteMaterial({
    map: makeRadialTex([[0.0, 'rgba(255,228,155,0.88)'], [0.42, 'rgba(235,120,30,0.45)'], [1.0, 'rgba(180,40,0,0.0)']]),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const flash = new THREE.Sprite(flashMat);
  flash.position.set(length * 0.025, 0, 0.01); flash.scale.setScalar(height * 0.48);
  group.add(flash);

  const sparkTex = makeRadialTex([[0.0, 'rgba(255,236,170,1.0)'], [0.38, 'rgba(240,130,36,0.82)'], [1.0, 'rgba(160,40,0,0.0)']]);
  const sparks = [];
  for (let i = 0; i < 40; i++) {
    const sm = new THREE.SpriteMaterial({ map: sparkTex, color: i % 3 === 0 ? 0xffe49c : 0xe87b24, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(sm); group.add(sp);
    sparks.push({ sp, sm, phase: hash(seed + i * 3.7), speed: 1.15 + hash(seed + i * 7.3) * 1.4, spreadY: (hash(seed + i * 11.9) - 0.44) * 1.05, spreadZ: (hash(seed + i * 17.1) - 0.5) * 0.48, size: 0.032 + hash(seed + i * 23.3) * 0.048 });
  }
  const smokeTex = makeRadialTex([[0.0, 'rgba(28,20,16,0.56)'], [0.52, 'rgba(22,16,12,0.26)'], [1.0, 'rgba(14,10,8,0.0)']]);
  const smokes = [];
  for (let i = 0; i < 14; i++) {
    const sm = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(sm); group.add(sp);
    smokes.push({ sp, sm, phase: hash(seed + 400 + i * 5.9), speed: 0.36 + hash(seed + 400 + i * 13.7) * 0.28, size: height * (0.60 + hash(seed + 400 + i * 19.3) * 0.72) });
  }

  function update(t, power = 1.0, customDrop = null) {
    const p = clamp(power);
    group.visible = p > 0.015;
    if (!group.visible) return;
    matA.uniforms.uTime.value = t; matA.uniforms.uPower.value = p;
    matB.uniforms.uTime.value = t; matB.uniforms.uPower.value = p * 0.85;
    if (customDrop !== null) { matA.uniforms.uDrop.value = customDrop; matB.uniforms.uDrop.value = customDrop; }
    const effDrop = customDrop !== null ? customDrop : drop;
    flashMat.opacity = p * (0.72 + 0.28 * Math.sin(t * 24 + seed));
    for (let i = 0; i < sparks.length; i++) {
      const k = sparks[i], u = (t * k.speed + k.phase) % 1.0;
      k.sp.position.set(u * length * 1.12, -effDrop * u * u + k.spreadY * u * (height * 0.90), k.spreadZ * u);
      const sc = k.size * (1.15 - u * 0.52) * p;
      k.sp.scale.set(sc * 2.1, sc, 1); k.sm.opacity = (1.0 - Math.pow(u, 1.45)) * 0.88 * p;
    }
    for (let i = 0; i < smokes.length; i++) {
      const k = smokes[i], u = (t * k.speed + k.phase) % 1.0;
      const bx = lerp(length * 0.42, length * 1.14, u);
      k.sp.position.set(bx, -effDrop * Math.pow(clamp(bx / length), 2) + u * height * 1.50, -0.04);
      k.sp.scale.set(k.size * lerp(0.5, 1.85, u) * p, k.size * lerp(0.42, 1.55, u) * p, 1);
      k.sm.opacity = Math.sin(u * Math.PI) * 0.56 * p;
    }
  }
  return { group, update };
}

// ---------------------------------------------------------------------------
// 4. Feathered Arched-Base Surface Fire Wall (Zero Hard Horizontal Lines!)
// ---------------------------------------------------------------------------
const OIL_FIRE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime, uIntensity, uSeed;
  float trigNoise(vec2 p) {
    float v = 0.0;
    v += 0.50 * (sin(p.x * 1.13 + sin(p.y * 0.89)) * cos(p.y * 1.07 - cos(p.x * 0.71)) * 0.5 + 0.5);
    v += 0.30 * (sin(p.x * 2.17 - p.y * 1.63 + 1.4) * 0.5 + 0.5);
    v += 0.20 * (cos(p.x * 1.41 + p.y * 2.39 - 0.8) * 0.5 + 0.5);
    return v;
  }
  void main() {
    float x = (vUv.x - 0.5) * 2.0, y = vUv.y;
    float n = trigNoise(vec2(x * 4.4 + uSeed + sin(uTime * 1.7) * 0.35, y * 4.2 - uTime * 3.8)) * 0.62
            + trigNoise(vec2(x * 9.8 - uTime * 1.3 + uSeed, y * 8.6 - uTime * 7.2)) * 0.38;
    float baseCurve = 0.04 + 0.24 * x * x;
    float baseMask  = exp(-x * x * 2.65);
    float edgeFadeX = 1.0 - smoothstep(0.42, 0.98, abs(x));
    float heightLim = baseCurve + 0.80 * baseMask * (0.48 + 0.68 * n);
    float flame = (1.0 - smoothstep(heightLim - 0.38, heightLim, y)) * smoothstep(baseCurve - 0.02, baseCurve + 0.18, y) * edgeFadeX;
    float heat = clamp(flame * baseMask * (1.28 - y * 0.72) + n * 0.16, 0.0, 1.0);
    vec3 col = mix(vec3(0.18, 0.04, 0.01), vec3(0.72, 0.14, 0.02), smoothstep(0.06, 0.30, heat));
    col = mix(col, vec3(0.95, 0.40, 0.07), smoothstep(0.26, 0.56, heat));
    col = mix(col, vec3(1.00, 0.82, 0.32), smoothstep(0.56, 0.90, heat));
    float a = clamp(flame * 1.25, 0.0, 0.92) * uIntensity;
    if (a < 0.03) discard;
    gl_FragColor = vec4(col, a);
  }
`;

export function createSurfaceFireWall(width = 2.1, height = 1.0, seed = 201) {
  const group = new THREE.Group();
  const mkMat = (off, inten) => new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: OIL_FIRE_FRAG,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uIntensity: { value: inten }, uSeed: { value: seed * 0.17 + off } },
  });
  const mA = mkMat(0, 1.0), mB = mkMat(11.4, 0.86);
  const geo = new THREE.PlaneGeometry(width, height, 1, 1); geo.translate(0, height * 0.48, 0);
  const p1 = new THREE.Mesh(geo, mA), p2 = new THREE.Mesh(geo, mB);
  p2.scale.set(0.76, 0.84, 1); p2.rotation.y = 0.35; p2.position.set(0.06, 0.01, 0.05);
  group.add(p1, p2);

  const sparkTex = makeRadialTex([[0.0, 'rgba(255,232,160,1.0)'], [0.45, 'rgba(232,122,32,0.78)'], [1.0, 'rgba(0,0,0,0.0)']]);
  const sparks = [];
  for (let i = 0; i < 20; i++) {
    const sm = new THREE.SpriteMaterial({ map: sparkTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(sm); group.add(sp);
    sparks.push({ sp, sm, phase: hash(seed + i * 7.1), x: (hash(seed + i * 3.3) - 0.5) * width * 0.78, speed: 0.52 + hash(seed + i * 11.7) * 0.7, size: 0.032 + hash(seed + i * 17.3) * 0.044 });
  }
  function update(t, intensity = 1.0, spreadX = 1.0) {
    group.visible = intensity > 0.02;
    if (!group.visible) return;
    mA.uniforms.uTime.value = t; mA.uniforms.uIntensity.value = clamp(intensity);
    mB.uniforms.uTime.value = t; mB.uniforms.uIntensity.value = clamp(intensity * 0.86);
    p1.scale.x = spreadX; p2.scale.x = spreadX * 0.78;
    for (let i = 0; i < sparks.length; i++) {
      const k = sparks[i], u = (t * k.speed + k.phase) % 1.0;
      k.sp.position.set(k.x * spreadX + Math.sin(t * 2.8 + i) * 0.11, u * height * 1.48, 0.06);
      k.sp.scale.setScalar(k.size * (1.1 - u * 0.5) * intensity);
      k.sm.opacity = Math.sin(u * Math.PI) * 0.85 * intensity;
    }
  }
  return { group, update };
}

// ---------------------------------------------------------------------------
// 5. Thin Organic Floating Oil-on-Water Patch + Expanding Splash Ripples
// ---------------------------------------------------------------------------
const OIL_SLICK_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime, uSpread, uRipple;
  float trigNoise(vec2 p) {
    float v = 0.0;
    v += 0.50 * (sin(p.x * 1.13 + sin(p.y * 0.89)) * cos(p.y * 1.07 - cos(p.x * 0.71)) * 0.5 + 0.5);
    v += 0.30 * (sin(p.x * 2.17 - p.y * 1.63 + 1.4) * 0.5 + 0.5);
    v += 0.20 * (cos(p.x * 1.41 + p.y * 2.39 - 0.8) * 0.5 + 0.5);
    return v;
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * trigNoise(p); p = p * 2.06 + vec2(2.3, 1.1); a *= 0.5; }
    return v;
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float n = fbm(p * 3.1 + vec2(uTime * 0.25, -uTime * 0.18));
    float dist = length(p * vec2(1.0, 1.18)) - (n - 0.5) * 0.32;
    float edgeR = mix(0.32, 0.86, uSpread);
    float slickMask = 1.0 - smoothstep(edgeR - 0.12, edgeR + 0.04, dist);
    float rimGlow   = smoothstep(edgeR - 0.28, edgeR - 0.04, dist) * (1.0 - smoothstep(edgeR - 0.04, edgeR + 0.08, dist));
    vec3 col = mix(vec3(0.06, 0.04, 0.03), vec3(0.32, 0.16, 0.06) + vec3(0.06, 0.14, 0.18) * sin(n * 14.0 + uTime * 2.0), smoothstep(0.25, 0.78, n));
    col = mix(col, mix(vec3(0.95, 0.30, 0.04), vec3(1.0, 0.74, 0.24), 0.5 + 0.5 * sin(uTime * 11.0 + n * 10.0)), clamp(rimGlow * 1.45, 0.0, 1.0));
    float ring = sin((dist - uTime * 0.72) * 26.0) * 0.5 + 0.5;
    float ringMask = smoothstep(0.84, 0.98, ring) * (1.0 - smoothstep(0.08, edgeR + 0.16, dist)) * uRipple;
    col = mix(col, vec3(0.68, 0.90, 1.0), ringMask * 0.65);
    float alpha = clamp(slickMask * 0.92 + rimGlow * 0.85 + ringMask * 0.55, 0.0, 0.95);
    if (alpha < 0.03) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createFloatingOilPatch3D(radius = 1.55) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, 24, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    vertexShader: `uniform float uTime; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.y += sin(p.x * 4.5 + uTime * 2.6) * 0.016 + sin(p.z * 5.0 - uTime * 2.2) * 0.014; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: OIL_SLICK_FRAG,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uSpread: { value: 0.25 }, uRipple: { value: 0.0 } },
  });
  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh, mat,
    update(t, spread = 0.5, ripple = 0.0) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uSpread.value = clamp(spread);
      mat.uniforms.uRipple.value = clamp(ripple);
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Curved 3D Burning Parchment Scroll (Shot 7)
// ---------------------------------------------------------------------------
const BURN_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uBurn, uTime;
  float trigNoise(vec2 p) {
    float v = 0.0;
    v += 0.50 * (sin(p.x * 1.13 + sin(p.y * 0.89)) * cos(p.y * 1.07 - cos(p.x * 0.71)) * 0.5 + 0.5);
    v += 0.30 * (sin(p.x * 2.17 - p.y * 1.63 + 1.4) * 0.5 + 0.5);
    v += 0.20 * (cos(p.x * 1.41 + p.y * 2.39 - 0.8) * 0.5 + 0.5);
    return v;
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * trigNoise(p); p = p * 2.05 + vec2(3.1, 1.7); a *= 0.5; }
    return v;
  }
  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.04) discard;
    float diag = (1.0 - vUv.x) * 0.52 + vUv.y * 0.48;
    float n = fbm(vUv * 5.6);
    float mask = diag * 0.72 + n * 0.42;
    float edge = uBurn * 1.18;
    if (mask < edge - 0.08) discard;
    float emberZone = 1.0 - smoothstep(edge - 0.06, edge + 0.04, mask);
    float charZone  = 1.0 - smoothstep(edge + 0.01, edge + 0.16, mask);
    vec3 col = mix(tex.rgb, tex.rgb * vec3(0.28, 0.16, 0.10), charZone);
    vec3 emberCol = vec3(0.98, 0.38, 0.05) * (0.85 + 0.25 * sin(uTime * 16.0 + n * 16.0)) * 1.65;
    col = mix(col, emberCol, smoothstep(0.28, 0.90, emberZone));
    gl_FragColor = vec4(col, tex.a);
  }
`;

export function createCurvedBurningScroll(tex, width = 2.4, height = 1.65, arch = 0.14) {
  const geo = new THREE.PlaneGeometry(width, height, 36, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) / width) * 2.0;
    pos.setZ(i, Math.sin((1.0 - Math.abs(u)) * Math.PI * 0.5) * arch - Math.pow(Math.abs(u), 4) * arch * 0.75);
  }
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: BURN_FRAG,
    transparent: true, side: THREE.DoubleSide,
    uniforms: { uMap: { value: tex }, uBurn: { value: 0.0 }, uTime: { value: 0.0 } },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, mat };
}

let _wakeTex = null;
export function createFeatheredVWake(w = 0.72, h = 0.34, opacity = 0.72) {
  if (!_wakeTex) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(120, 32, 8, 32);
    g.addColorStop(0.0, 'rgba(220,245,255,0.82)');
    g.addColorStop(0.45, 'rgba(180,224,240,0.40)');
    g.addColorStop(1.0, 'rgba(140,190,210,0.0)');
    ctx.strokeStyle = g; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(118, 32); ctx.lineTo(10, 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(118, 32); ctx.lineTo(10, 55); ctx.stroke();
    _wakeTex = new THREE.CanvasTexture(c); _wakeTex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: _wakeTex, transparent: true, opacity, depthWrite: false }));
}

export function createAmbientParticles(count = 64, color = 0xe88b38, seed = 700, spread = [4, 3, 2]) {
  const tex = makeRadialTex([[0.0, 'rgba(255,236,185,1.0)'], [0.42, 'rgba(232,155,75,0.62)'], [1.0, 'rgba(0,0,0,0.0)']]);
  const group = new THREE.Group();
  const items = [];
  for (let i = 0; i < count; i++) {
    const sm = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(sm); group.add(sp);
    items.push({ sp, sm, ox: (hash(seed + i * 3.1) - 0.5) * spread[0], oz: (hash(seed + i * 7.7) - 0.5) * spread[2], phase: hash(seed + i * 11.3), speed: 0.14 + hash(seed + i * 17.9) * 0.26, size: 0.032 + hash(seed + i * 23.1) * 0.068 });
  }
  function update(t, intensity = 1.0) {
    group.visible = intensity > 0.02;
    if (!group.visible) return;
    for (let i = 0; i < items.length; i++) {
      const k = items[i], u = (t * k.speed + k.phase) % 1.0;
      k.sp.position.set(k.ox + Math.sin(t * 1.3 + i) * 0.15, u * spread[1] - spread[1] * 0.2, k.oz + Math.cos(t * 1.1 + i) * 0.12);
      k.sp.scale.setScalar(k.size * (0.7 + 0.45 * Math.sin(u * Math.PI)) * intensity);
      k.sm.opacity = Math.sin(u * Math.PI) * 0.72 * intensity;
    }
  }
  return { group, update };
}
