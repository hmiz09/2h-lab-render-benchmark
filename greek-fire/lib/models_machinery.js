import * as THREE from 'three';
import { sh, beveledBox, hash, clamp, lerp } from './pbr.js';
import { createCurvedBurningScroll, makeRadialTex } from './shaders.js';
import { createDragonHead3D } from './models_ships.js';

function at(obj, x, y, z) { obj.position.set(x, y, z); return obj; }

// ---------------------------------------------------------------------------
// 1. Shot 4: Super-Detailed Unified Haldon & Byrne (1977) Siphon Cutaway
// ---------------------------------------------------------------------------
export function createHaldonSiphonDiorama3D(mats) {
  const root = new THREE.Group();

  const backWall = sh(new THREE.Mesh(beveledBox(5.2, 2.55, 0.14, 0.02), mats.darkOak));
  backWall.position.set(-0.20, -0.32, -0.62); root.add(backWall);
  const keel = sh(new THREE.Mesh(beveledBox(5.35, 0.24, 0.96, 0.03), mats.darkOak));
  keel.position.set(-0.18, -1.46, -0.15); root.add(keel);
  for (let i = 0; i < 7; i++) {
    const rib = sh(new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.30, 0.14), mats.oak));
    rib.position.set(-2.45 + i * 0.80, -0.34, -0.48); root.add(rib);
  }
  const deckLeft = sh(new THREE.Mesh(beveledBox(1.88, 0.11, 0.88, 0.02), mats.oak)); deckLeft.position.set(-1.74, 0.58, -0.14); root.add(deckLeft);
  const deckRight = sh(new THREE.Mesh(beveledBox(1.62, 0.11, 0.88, 0.02), mats.oak)); deckRight.position.set(1.42, 0.58, -0.14); root.add(deckRight);

  // Storage barrels & coiled rope on left deck for authentic warship clutter
  const brl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.36, 14), mats.oak));
  brl.position.set(-2.35, 0.82, -0.22); root.add(brl);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 18), mats.rope);
  coil.rotation.x = Math.PI / 2; coil.position.set(-2.35, 0.66, 0.10); root.add(coil);

  // Iron-riveted boukolia heat shield behind dragon head (rivets attached in local space!)
  const shield = sh(new THREE.Mesh(beveledBox(0.085, 1.08, 0.94, 0.02), mats.iron));
  shield.position.set(1.62, 1.12, -0.05); root.add(shield);
  for (const ry of [-0.42, -0.14, 0.14, 0.42]) {
    for (const rz of [-0.36, 0.36]) {
      const rv = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mats.bronze);
      rv.position.set(-0.048, ry, rz); shield.add(rv);
    }
  }

  // (1) Brick Brazier Furnace + Riveted Spherical Copper Cauldron + Brass Dial
  const fX = -1.52;
  const brazier = sh(new THREE.Mesh(beveledBox(1.22, 0.60, 0.74, 0.02), mats.brick));
  brazier.position.set(fX, -1.04, -0.08); root.add(brazier);
  const archFrame = sh(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.048, 8, 18, Math.PI), mats.iron));
  archFrame.position.set(fX, -1.16, 0.29); root.add(archFrame);
  const recess = new THREE.Mesh(new THREE.CircleGeometry(0.27, 18, 0, Math.PI), mats.boreDark);
  recess.position.set(fX, -1.16, 0.285); root.add(recess);
  const coalBed = new THREE.Mesh(beveledBox(0.42, 0.08, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: 0x3c150a, emissive: 0x9c2804, emissiveIntensity: 0.95, roughness: 0.95 }));
  coalBed.position.set(fX, -1.14, 0.26); root.add(coalBed);
  for (let ci = -2; ci <= 2; ci++) {
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), new THREE.MeshStandardMaterial({ color: 0x2c120a, emissive: 0xff5a10, emissiveIntensity: 1.3 + (ci % 2) * 0.7, roughness: 0.85 }));
    cr.position.set(fX + ci * 0.085, -1.09, 0.29); root.add(cr);
  }

  const cauldron = sh(new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 24), mats.agedCopper));
  cauldron.position.set(fX, -0.22, -0.08); root.add(cauldron);
  const eqRing = sh(new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.036, 10, 32), mats.bronze));
  eqRing.rotation.x = Math.PI / 2; eqRing.position.set(fX, -0.22, -0.08); root.add(eqRing);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mats.gildedBronze);
    b.position.set(fX + Math.cos(a) * 0.59, -0.22, -0.08 + Math.sin(a) * 0.59); root.add(b);
  }
  const sightRim = sh(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), mats.brass));
  sightRim.position.set(fX, -0.22, 0.44); root.add(sightRim);
  const sightFluid = new THREE.Mesh(new THREE.CircleGeometry(0.225, 22), mats.naphthaFluid);
  sightFluid.position.set(fX, -0.24, 0.43); root.add(sightFluid);

  const gStem = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 10), mats.brass));
  gStem.position.set(fX - 0.12, 0.44, 0.08); root.add(gStem);
  const gaugeG = new THREE.Group(); gaugeG.position.set(fX - 0.12, 0.72, 0.10);
  const gBack = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 28), mats.bronze));
  gBack.rotation.x = Math.PI / 2; gBack.position.z = -0.035;
  const gDial = new THREE.Mesh(new THREE.CircleGeometry(0.20, 28), mats.dialFace); gDial.position.z = 0.008;
  const needlePivot = new THREE.Group(); needlePivot.position.z = 0.022;
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.155, 0.012), new THREE.MeshBasicMaterial({ color: 0xb82410 })); needle.position.y = 0.055;
  const nCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), mats.gildedBronze); nCap.rotation.x = Math.PI / 2;
  needlePivot.add(needle, nCap);
  gaugeG.add(gBack, gDial, new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 10, 28), mats.brass), needlePivot);
  root.add(gaugeG);

  // (2) ONE Articulated Dual-Cylinder Brass Force Pump (Ktestibios)
  const pX = 0.05, cOff = 0.34, cBase = -0.78, cH = 0.92, cR = 0.20;
  const man = sh(new THREE.Mesh(beveledBox(1.20, 0.28, 0.46, 0.02), mats.bronze));
  man.position.set(pX, -0.94, 0); root.add(man);

  const pistons = [], fluids = [], valves = [], rods = [];
  for (let i = 0; i < 2; i++) {
    const cx = pX + (i === 0 ? -cOff : cOff);
    const gCyl = new THREE.Mesh(new THREE.CylinderGeometry(cR, cR, cH, 24, 1, true), mats.glass);
    gCyl.position.set(cx, cBase + cH * 0.5, 0); root.add(gCyl);
    const bSleeve = sh(new THREE.Mesh(new THREE.CylinderGeometry(cR + 0.012, cR + 0.012, cH, 20, 1, true, Math.PI * 0.85, Math.PI * 1.3), mats.bronze));
    bSleeve.position.set(cx, cBase + cH * 0.5, 0); root.add(bSleeve);
    for (const fy of [cBase, cBase + cH]) {
      const col = new THREE.Mesh(new THREE.TorusGeometry(cR + 0.015, 0.028, 10, 24), mats.brass);
      col.rotation.x = Math.PI / 2; col.position.set(cx, fy, 0); root.add(col);
    }
    const fCol = new THREE.Mesh(new THREE.CylinderGeometry(cR - 0.022, cR - 0.022, 1.0, 20), mats.naphthaFluid);
    fCol.position.set(cx, cBase + 0.2, 0); root.add(fCol); fluids.push(fCol);
    const vp = new THREE.Group(); vp.position.set(cx - 0.07, cBase + 0.02, 0.02);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.14), mats.gildedBronze); flap.position.x = 0.07; vp.add(flap); root.add(vp); valves.push(vp);
    const pG = new THREE.Group(); pG.position.set(cx, cBase + 0.5, 0);
    pG.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(cR - 0.016, cR - 0.016, 0.13, 20), mats.gildedBronze)));
    const st = new THREE.Mesh(new THREE.TorusGeometry(cR - 0.014, 0.016, 8, 20), mats.leather); st.rotation.x = Math.PI / 2; st.position.y = 0.036;
    const sb = st.clone(); sb.position.y = -0.036; pG.add(st, sb); root.add(pG); pistons.push(pG);
    const rod = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 10), mats.brass));
    rod.position.set(cx, 0.35, 0); root.add(rod); rods.push(rod);
  }
  const fY = 0.66;
  const stn = sh(new THREE.Mesh(new THREE.BoxGeometry(0.12, fY + 0.82, 0.16), mats.bronze));
  stn.position.set(pX, (-0.82 + fY) * 0.5, -0.14); root.add(stn);
  const rockerPivot = new THREE.Group(); rockerPivot.position.set(pX, fY, 0);
  rockerPivot.add(sh(new THREE.Mesh(beveledBox(1.22, 0.11, 0.11, 0.02), mats.gildedBronze)));
  const hub = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 16), mats.bronze)); hub.rotation.x = Math.PI / 2; rockerPivot.add(hub);
  for (const s of [-1, 1]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.15, 10), mats.brass); pin.rotation.x = Math.PI / 2; pin.position.x = s * cOff; rockerPivot.add(pin);
    const handle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), mats.darkOak)); handle.rotation.z = Math.PI / 2; handle.position.x = s * 0.68; rockerPivot.add(handle);
  }
  root.add(rockerPivot);

  // (3) Cutaway Bronze Strepton Pipe + Strictly Internal Pressurized Flow Pulses
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fX + 0.42, -0.56, 0), new THREE.Vector3(-0.72, -0.94, 0),
    new THREE.Vector3(0.05, -0.94, 0), new THREE.Vector3(0.84, -0.82, 0),
    new THREE.Vector3(1.26, -0.12, 0), new THREE.Vector3(1.48, 0.64, 0),
    new THREE.Vector3(1.74, 0.92, 0),
  ]);
  root.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 56, 0.088, 16, false), mats.glass));
  const bShell = sh(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 56, 0.098, 14, false), mats.bronze));
  bShell.position.z = -0.048; bShell.scale.z = 0.55; root.add(bShell);
  for (const fu of [0.14, 0.34, 0.58, 0.78, 0.96]) {
    const fl = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 20), mats.gildedBronze);
    fl.position.copy(pipeCurve.getPointAt(fu));
    fl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pipeCurve.getTangentAt(fu)); root.add(fl);
  }
  const slugTex = makeRadialTex([[0.0, 'rgba(255,238,170,1.0)'], [0.42, 'rgba(248,118,22,0.92)'], [1.0, 'rgba(200,40,0,0.0)']]);
  const flowSlugs = [];
  for (let i = 0; i < 24; i++) {
    const sm = new THREE.SpriteMaterial({ map: slugTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(sm); root.add(sp); flowSlugs.push({ sp, sm, phase: i / 24 });
  }

  // (4) Sculpted Dragon Head + Slow-Match Pilot Torch
  const dragon = createDragonHead3D(mats, 1.08);
  dragon.group.position.set(1.74, 0.92, 0); dragon.group.rotation.z = -0.04; root.add(dragon.group);
  const tB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.032), mats.iron); tB.position.set(2.22, 0.62, 0.06);
  const tC = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.14, 10), mats.iron); tC.position.set(2.38, 0.69, 0.06);
  const pilot = new THREE.Sprite(new THREE.SpriteMaterial({ map: slugTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pilot.position.set(2.38, 0.80, 0.06); pilot.scale.set(0.16, 0.24, 1);
  root.add(tB, tC, pilot);

  function updateEngine(t, { furnace = 1, pump = 1, pipe = 1, fire = 1 } = {}) {
    coalBed.material.emissiveIntensity = 1.2 + furnace * 1.15 + Math.sin(t * 15) * 0.25;
    sightFluid.position.y = -0.24 + Math.sin(t * 6.5) * 0.015 * furnace;
    needlePivot.rotation.z = lerp(1.9, -1.65, clamp(furnace * 0.35 + pump * 0.65 + Math.sin(t * 6.4) * 0.06 * pump));
    const speed = 1.5 + pump * 2.8, phase = t * speed;
    const theta = Math.sin(phase) * (0.21 * (0.28 + pump * 0.72) / cOff);
    rockerPivot.rotation.z = theta;
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? -1 : 1;
      const beamEndY = fY + sign * Math.sin(theta) * cOff;
      const pY = cBase + cH * 0.5 + sign * Math.sin(theta) * cOff;
      pistons[i].position.y = pY;
      const rTop = beamEndY, rBot = pY + 0.06, rLen = Math.max(0.15, rTop - rBot);
      rods[i].scale.y = rLen / 0.92; rods[i].position.y = (rTop + rBot) * 0.5;
      const flH = Math.max(0.08, (pY - 0.06) - (cBase + 0.03));
      fluids[i].scale.y = flH; fluids[i].position.y = cBase + 0.03 + flH * 0.5;
      const vel = sign * Math.cos(phase);
      valves[i].rotation.z = vel > 0 ? lerp(0, 0.45, vel) : 0.0;
    }
    const pBoost = 0.65 + 0.35 * Math.abs(Math.cos(phase));
    for (let i = 0; i < flowSlugs.length; i++) {
      const k = flowSlugs[i], u = (t * (0.48 + pump * 0.34) + k.phase) % 1.0;
      const pt = pipeCurve.getPointAt(u);
      k.sp.position.set(pt.x, pt.y, 0.02);
      const sc = 0.145 * pBoost * (0.25 + pipe * 0.75);
      k.sp.scale.set(sc * 1.15, sc * 0.92, 1); k.sm.opacity = Math.sin(u * Math.PI) * 0.92 * (0.20 + pipe * 0.80);
    }
    pilot.scale.set(0.14 + Math.sin(t * 21) * 0.025, 0.22 + Math.cos(t * 17) * 0.04, 1);
    pilot.material.opacity = 0.75 + 0.25 * fire;
  }
  return { group: root, dragon, muzzleNode: dragon.muzzleNode, updateEngine };
}

// ---------------------------------------------------------------------------
// 2. Shot 5: 3-Tier Vaulted Byzantine Stone Workshop Tower + 3D Padlocks
// ---------------------------------------------------------------------------
export function createSecretVaultTower3D(mats) {
  const root = new THREE.Group();
  const tierY = [1.85, 0.0, -1.85];
  const lights = [], locks = [];

  for (let i = 0; i < 3; i++) {
    const cy = tierY[i];
    const ch = new THREE.Group(); ch.position.y = cy;

    // Vaulted stone chamber shell + rear archways
    const back = sh(new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.72, 0.18), mats.byzWall)); back.position.z = -0.82; ch.add(back);
    for (const side of [-1, 1]) {
      const sw = sh(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.72, 1.65), mats.stone)); sw.position.set(side * 1.58, 0, -0.05); ch.add(sw);
      const pil = sh(new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.62, 0.24), mats.marble)); pil.position.set(side * 0.78, 0, -0.68); ch.add(pil);
    }
    const floor = sh(new THREE.Mesh(beveledBox(3.45, 0.14, 1.78, 0.02), mats.stone)); floor.position.y = -0.86; ch.add(floor);
    const trim = sh(new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.04, 1.80), mats.bronze)); trim.position.y = -0.78; ch.add(trim);

    // Distinct interior workbench & props per secret stage!
    const tbl = sh(new THREE.Mesh(beveledBox(2.2, 0.09, 0.76, 0.015), mats.darkOak)); tbl.position.set(-0.18, -0.32, -0.15); ch.add(tbl);
    for (const [lx, lz] of [[-1.12, -0.4], [0.76, -0.4], [-1.12, 0.1], [0.76, 0.1]]) {
      const leg = sh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), mats.darkOak)); leg.position.set(lx, -0.56, lz); ch.add(leg);
    }
    if (i === 0) {
      // Chamber 1: Oil Distillation Alembic & Barrels
      const still = sh(new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 14), mats.agedCopper)); still.position.set(-0.52, -0.02, -0.16); ch.add(still);
      const neck = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.52, 0.22, -0.16), new THREE.Vector3(-0.18, 0.42, -0.16), new THREE.Vector3(0.18, 0.04, -0.16)]), 16, 0.032, 8, false), mats.bronze)); ch.add(neck);
      const flask = sh(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mats.glass)); flask.position.set(0.20, -0.12, -0.16); ch.add(flask);
      const brl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.52, 14), mats.oak)); brl.position.set(-1.18, -0.54, -0.25); ch.add(brl);
    } else if (i === 1) {
      // Chamber 2: Resin Cauldron & Apothecary Jars
      const pot = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.36, 18), mats.bronze)); pot.position.set(-0.35, -0.10, -0.18); ch.add(pot);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(0.29, 18), mats.naphthaFluid); glow.rotation.x = -Math.PI / 2; glow.position.set(-0.35, 0.085, -0.18); ch.add(glow);
      for (let j = 0; j < 4; j++) {
        const jar = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24 + (j % 2) * 0.06, 12), mats.glass));
        jar.position.set(0.15 + j * 0.20, -0.14, -0.14); ch.add(jar);
      }
    } else {
      // Chamber 3: Bronze Foundry, Anvil & Glowing Hearth
      const anvil = sh(new THREE.Mesh(beveledBox(0.55, 0.22, 0.24, 0.02), mats.iron)); anvil.position.set(-0.72, -0.18, -0.12); ch.add(anvil);
      const dragMini = createDragonHead3D(mats, 0.55); dragMini.group.position.set(-0.08, -0.18, -0.12); ch.add(dragMini.group);
      const forgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.32, 0.12), new THREE.MeshStandardMaterial({ color: 0xff5a12, emissive: 0xff4204, emissiveIntensity: 1.9 }));
      forgeGlow.position.set(-1.05, -0.22, -0.72); ch.add(forgeGlow);
    }

    // Flickering wall torch sconces
    for (const side of [-1, 1]) {
      const tg = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffbb55 }));
      tg.position.set(side * 1.18, 0.28, -0.58); ch.add(tg);
    }
    // Severed vertical copper conduit stub emphasizing isolation
    if (i < 2) {
      const stub = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), mats.agedCopper));
      stub.position.set(-1.12, -0.92, 0.36); ch.add(stub);
    }

    // 3D Gilded Byzantine Padlock & Imperial Wax Seal
    const lock = new THREE.Group(); lock.position.set(1.06, -0.32, 0.62);
    const shackle = sh(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 10, 20, Math.PI), mats.iron)); shackle.position.y = 0.11; lock.add(shackle);
    const lBody = sh(new THREE.Mesh(beveledBox(0.28, 0.26, 0.09, 0.025), mats.gildedBronze)); lBody.position.y = -0.02; lock.add(lBody);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.028, 18), mats.crimsonWax); seal.rotation.x = Math.PI / 2; seal.position.set(0, -0.02, 0.05); lock.add(seal);
    lock.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.10, 0.036), mats.gildedBronze), 0, -0.02, 0.055));
    lock.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.036), mats.gildedBronze), 0, -0.02, 0.055));
    ch.add(lock); locks.push({ group: lock, shackle });

    const tl = new THREE.PointLight(i === 0 ? 0xf2b052 : (i === 1 ? 0xe88b38 : 0xff6a2b), 12, 6, 1.2);
    tl.position.set(0, 0.35, 1.45); ch.add(tl); lights.push(tl);
    root.add(ch);
  }
  const topCap = sh(new THREE.Mesh(beveledBox(3.45, 0.16, 1.78, 0.02), mats.stone)); topCap.position.y = tierY[0] + 0.88; root.add(topCap);
  return { group: root, lights, locks };
}

// ---------------------------------------------------------------------------
// 3. Shot 6: Full 3D Forensics Lab Room + 4 Distinct Glass/Brass Vessels
// ---------------------------------------------------------------------------
export function createForensicsLabDiorama3D(mats) {
  const root = new THREE.Group();
  // Lab room shell + wooden reagent shelves + pendant lamp
  const backW = sh(new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 0.2), mats.brick)); backW.position.set(0, 0.9, -2.4); root.add(backW);
  const shelf = sh(new THREE.Mesh(beveledBox(4.8, 0.08, 0.55, 0.015), mats.darkOak)); shelf.position.set(0, 1.05, -2.05); root.add(shelf);
  for (let i = 0; i < 8; i++) {
    const fl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.32 + (i % 3) * 0.10, 12), i % 2 === 0 ? mats.glass : mats.agedCopper));
    fl.position.set(-1.75 + i * 0.50, 1.28, -2.05); root.add(fl);
  }
  const bench = sh(new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.24, 3.6), mats.slate)); bench.position.set(0, -0.99, 0); root.add(bench);
  const apron = sh(new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 3.4), mats.darkOak)); apron.position.set(0, -1.52, -0.1); root.add(apron);

  // Overhead copper pendant lamp
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 6), mats.iron); cord.position.set(0, 2.35, 0); root.add(cord);
  const shade = sh(new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.34, 20, 1, true), mats.agedCopper)); shade.position.set(0, 1.52, 0); root.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe4aa })); bulb.position.set(0, 1.44, 0); root.add(bulb);

  // Central spectrometer pedestal + glowing molten droplet + rings
  const ped = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.09, 32), mats.bronze)); ped.position.set(0, -0.825, 0); root.add(ped);
  const dropGeo = new THREE.LatheGeometry([new THREE.Vector2(0, -0.22), new THREE.Vector2(0.18, -0.14), new THREE.Vector2(0.21, 0), new THREE.Vector2(0.10, 0.18), new THREE.Vector2(0, 0.34)], 28);
  const drop = new THREE.Mesh(dropGeo, mats.naphthaFluid); drop.position.set(0, 0.12, 0); root.add(drop);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 8, 40), new THREE.MeshBasicMaterial({ color: 0xf4d06f, transparent: true, opacity: 0.85 }));
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.010, 8, 40), new THREE.MeshBasicMaterial({ color: 0x5ba4cf, transparent: true, opacity: 0.65 }));
  ringA.position.copy(drop.position); ringB.position.copy(drop.position); root.add(ringA, ringB);

  // 4 distinct physical-glass & brass vessels resting strictly on y=-0.87
  const vessels = [];
  const v0 = new THREE.Group();
  v0.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.07, 24), mats.bronze)), 0, 0.035, 0));
  v0.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.50, 22), new THREE.MeshPhysicalMaterial({ color: 0x1a0e08, roughness: 0.08, clearcoat: 1.0 })), 0, 0.32, 0));
  v0.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.68, 24), mats.glass), 0, 0.41, 0));
  v0.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24), mats.brass)), 0, 0.77, 0));
  vessels.push(v0);

  const v1 = new THREE.Group();
  v1.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.07, 24), mats.bronze)), 0, 0.035, 0));
  const rMat = new THREE.MeshPhysicalMaterial({ color: 0xe68418, emissive: 0x5c2604, emissiveIntensity: 0.48, roughness: 0.18, clearcoat: 0.9 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, nug = sh(new THREE.Mesh(new THREE.DodecahedronGeometry(0.105, 0), rMat));
    nug.position.set(Math.cos(a) * 0.09, 0.20 + (i % 3) * 0.11, Math.sin(a) * 0.09); v1.add(nug);
  }
  v1.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 24), mats.glass), 0, 0.35, 0));
  v1.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.10, 20), mats.gildedBronze)), 0, 0.67, 0));
  vessels.push(v1);

  const v2 = new THREE.Group();
  v2.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.10, 24), mats.bronze)), 0, 0.05, 0));
  const sMat = new THREE.MeshStandardMaterial({ color: 0xeed432, emissive: 0x4a3c00, emissiveIntensity: 0.25, roughness: 0.38 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = i === 0 ? 0 : 0.13 + (i % 2) * 0.04;
    const cry = sh(new THREE.Mesh(new THREE.OctahedronGeometry(0.085 + (i === 0 ? 0.04 : 0), 0), sMat));
    cry.scale.set(0.85, 1.45, 0.85); cry.position.set(Math.cos(a) * r, 0.18 + (i === 0 ? 0.06 : 0), Math.sin(a) * r); v2.add(cry);
  }
  vessels.push(v2);

  const v3 = new THREE.Group();
  v3.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.26, 22), mats.slate)), 0, 0.13, 0));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 24), mats.brass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.26; v3.add(rim);
  const limeMat = new THREE.MeshStandardMaterial({ color: 0xeee9df, roughness: 0.96 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, r = i === 0 ? 0 : 0.11;
    const c = sh(new THREE.Mesh(new THREE.DodecahedronGeometry(0.085 + hash(9 + i) * 0.03, 0), limeMat));
    c.position.set(Math.cos(a) * r, 0.30 + (i === 0 ? 0.06 : 0), Math.sin(a) * r); v3.add(c);
  }
  vessels.push(v3);

  const coords = [[-0.95, -0.87, -0.52], [0.95, -0.87, -0.52], [-0.88, -0.87, 0.62], [0.88, -0.87, 0.62]];
  for (let i = 0; i < 4; i++) { vessels[i].position.set(...coords[i]); root.add(vessels[i]); }
  return { group: root, ped, vessels, drop, ringA, ringB };
}

// ---------------------------------------------------------------------------
// 4. Shot 7: Full 3D Ruined Byzantine Marble Colonnade + Burning Scroll + Shards
// ---------------------------------------------------------------------------
export function createByzantineRuinDiorama3D(mats) {
  const root = new THREE.Group();
  const floor = sh(new THREE.Mesh(new THREE.BoxGeometry(11, 0.25, 9), mats.stone)); floor.position.set(0, -1.65, -1.0); root.add(floor);
  // Fluted marble Corinthian columns framing the ruined colonnade
  const colPos = [[-2.35, -2.4, 3.8], [-1.55, -2.4, 3.8], [1.55, -2.4, 3.8], [2.35, -2.4, 2.5]];
  for (const [cx, cz, ch] of colPos) {
    const base = sh(new THREE.Mesh(beveledBox(0.62, 0.26, 0.62, 0.03), mats.marble)); base.position.set(cx, -1.42, cz); root.add(base);
    const col = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, ch, 18), mats.marble)); col.position.set(cx, -1.29 + ch * 0.5, cz); root.add(col);
    const cap = sh(new THREE.Mesh(beveledBox(0.64, 0.24, 0.64, 0.03), mats.marble)); cap.position.set(cx, -1.25 + ch, cz); root.add(cap);
  }
  const arch = sh(new THREE.Mesh(beveledBox(1.55, 0.34, 0.58, 0.03), mats.marble)); arch.position.set(-1.95, 2.66, -2.4); root.add(arch);
  // Fallen column drum & mossy stones
  const drum = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.72, 16), mats.marble));
  drum.rotation.z = Math.PI / 2 - 0.12; drum.position.set(-1.2, -1.32, -0.6); root.add(drum);
  const altar = sh(new THREE.Mesh(beveledBox(2.9, 0.66, 1.45, 0.04), mats.marble)); altar.position.set(0, -1.42, 0.25); root.add(altar);

  // Arched 3D unrolled parchment scroll + turned walnut rollers (clear of altar front edge!)
  const scrollObj = createCurvedBurningScroll(mats.parchmentTex, 2.38, 1.62, 0.14);
  const scrollG = new THREE.Group(); scrollG.position.set(0, -0.02, 0.36); scrollG.rotation.x = -0.26;
  scrollG.add(scrollObj.mesh);
  for (const side of [-1, 1]) {
    const roller = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.98, 20), mats.darkOak)); roller.position.set(side * 1.20, 0, -0.02); scrollG.add(roller);
    for (const fy of [-1.02, 1.02]) {
      const fin = sh(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), mats.gildedBronze)); fin.scale.y = 1.25; fin.position.set(side * 1.20, fy, -0.02); scrollG.add(fin);
    }
  }
  root.add(scrollG);

  const shards = [];
  for (let i = 0; i < 18; i++) {
    const sm = sh(new THREE.Mesh(new THREE.TetrahedronGeometry(0.068 + hash(701 + i * 3) * 0.052, 0), mats.gildedBronze));
    root.add(sm);
    shards.push({ mesh: sm, vx: (hash(701 + i * 5.3) - 0.5) * 1.45, vy: (hash(701 + i * 7.9) - 0.12) * 1.25, vz: (hash(701 + i * 11.1) - 0.5) * 0.7, spin: (hash(701 + i * 17.3) - 0.5) * 3.8 });
  }
  return { group: root, scrollMat: scrollObj.mat, shards };
}

// ---------------------------------------------------------------------------
// 5. Shot 8: Architectural Dual-Lit 3D Museum Comparison (674 AD vs 1944 WWII)
// ---------------------------------------------------------------------------
export function createDualComparisonStage3D(mats) {
  const root = new THREE.Group();
  const backPanel = sh(new THREE.Mesh(new THREE.BoxGeometry(10, 12, 0.25), mats.slate)); backPanel.position.set(0, 0, -1.65); root.add(backPanel);
  const divider = sh(new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.065, 0.34), new THREE.MeshStandardMaterial({ color: 0xe88b38, emissive: 0x6b3006, emissiveIntensity: 0.65, metalness: 0.9, roughness: 0.25 })));
  root.add(divider);

  // Upper Tier (674 AD Bronze Dragon Head on Oak Prow Bulkhead)
  const upper = new THREE.Group(); upper.position.set(-0.92, 1.02, 0.10);
  const prowB = sh(new THREE.Mesh(beveledBox(1.18, 0.76, 0.58, 0.03), mats.oak)); prowB.position.set(-0.56, -0.04, 0); upper.add(prowB);
  const pipe = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 16), mats.bronze)); pipe.rotation.z = Math.PI / 2; pipe.position.set(0.05, 0, 0); upper.add(pipe);
  const dragon = createDragonHead3D(mats, 1.05); dragon.group.position.set(0.32, 0, 0); upper.add(dragon.group);
  root.add(upper);

  // Lower Tier (1944 WWII M2-2 Flamethrower + M47 Napalm Bomb on Steel Cradle)
  const lower = new THREE.Group(); lower.position.set(-0.48, -1.06, 0.10);
  const m2 = new THREE.Group(); m2.position.set(-0.92, -0.04, 0);
  const frame = sh(new THREE.Mesh(beveledBox(0.84, 0.72, 0.08, 0.02), mats.iron)); frame.position.set(0, -0.08, -0.22); m2.add(frame);
  for (const s of [-1, 1]) {
    const cyl = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.88, 22), mats.oliveSteel)); cyl.position.set(s * 0.24, 0, 0); m2.add(cyl);
    const dt = sh(new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.oliveSteel)); dt.position.set(s * 0.24, 0.44, 0); m2.add(dt);
    const db = sh(new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), mats.oliveSteel)); db.position.set(s * 0.24, -0.44, 0); m2.add(db);
    const cap = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12), mats.brass)); cap.position.set(s * 0.24, 0.62, 0); m2.add(cap);
  }
  const n2 = sh(new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 16), mats.oliveSteel)); n2.position.set(0, -0.18, 0.18); m2.add(n2);
  const reg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 14), mats.brass)); reg.position.set(0, 0.14, 0.18); m2.add(reg);
  const hose = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.24, -0.42, 0.12), new THREE.Vector3(0.55, -0.58, 0.14), new THREE.Vector3(0.92, -0.34, 0.12), new THREE.Vector3(1.16, 0.02, 0.08)]), 24, 0.036, 10, false), mats.rubber)); m2.add(hose);
  const wand = new THREE.Group(); wand.position.set(1.12, 0.02, 0.08);
  const wb = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 1.02, 16), mats.iron)); wb.rotation.z = Math.PI / 2; wb.position.x = 0.50;
  const wg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 16), mats.oliveSteel)); wg.rotation.z = Math.PI / 2; wg.position.x = 0.90;
  const rg = sh(new THREE.Mesh(beveledBox(0.08, 0.24, 0.06, 0.015), mats.rubber)); rg.position.set(0.10, -0.14, 0); rg.rotation.z = 0.22;
  const fg = sh(new THREE.Mesh(beveledBox(0.07, 0.20, 0.06, 0.015), mats.rubber)); fg.position.set(0.52, -0.12, 0);
  const ih = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.12, 14), mats.brass)); ih.rotation.z = Math.PI / 2; ih.position.x = 1.02;
  const m2MuzzleNode = new THREE.Object3D(); m2MuzzleNode.position.set(1.09, 0, 0);
  wand.add(wb, wg, rg, fg, ih, m2MuzzleNode); m2.add(wand); lower.add(m2);

  // M47 Napalm Bomb on low cradle
  const m47 = new THREE.Group(); m47.position.set(0.18, -0.78, -0.32); m47.rotation.z = -0.05;
  const bb = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.38, 22), mats.blueGraySteel)); bb.rotation.z = Math.PI / 2;
  const bn = sh(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.blueGraySteel)); bn.rotation.z = -Math.PI / 2; bn.position.x = 0.69;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.164, 0.164, 0.11, 22), mats.yellowBand); band.rotation.z = Math.PI / 2; band.position.x = 0.42;
  for (const lx of [-0.18, 0.18]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.015, 8, 20), mats.iron); l.rotation.y = Math.PI / 2; l.position.x = lx; m47.add(l); }
  for (const fy of [-0.16, 0.16]) m47.add(at(sh(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.34), mats.blueGraySteel)), -0.82, fy, 0));
  for (const fz of [-0.16, 0.16]) m47.add(at(sh(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.02), mats.blueGraySteel)), -0.82, 0, fz));
  m47.add(bb, bn, band); lower.add(m47);
  root.add(lower);
  return { group: root, dragonMuzzle: dragon.muzzleNode, m2Muzzle: m2MuzzleNode };
}
