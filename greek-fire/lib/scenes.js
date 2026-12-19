import * as THREE from 'three';
import { createSharedMaterials, hash, clamp, lerp, smoothstep, easeOut, easeInOut } from './pbr.js';
import {
  createSkyDome,
  createInteractiveOcean3D,
  createVolumetricFlameJet,
  createSurfaceFireWall,
  createFloatingOilPatch3D,
  createAmbientParticles,
  createPouringWaterStream3D,
  createCutawayWaterVolume3D,
  createOilSmokePlume,
  makeRadialTex,
} from './shaders.js';
import {
  createHeroDromon3D,
  createEnemyGalley3D,
  createConstantinopleSkyline3D,
  createConstantinoplePeninsula3D,
  createMiniWarship3D,
  createWaterlineAquariumRig3D,
} from './models_ships.js';
import {
  createHaldonSiphonDiorama3D,
  createSecretVaultTower3D,
  createForensicsLabDiorama3D,
  createByzantineRuinDiorama3D,
  createDualComparisonStage3D,
} from './models_machinery.js';

function checkNoOverlap(boxes) {
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (boxes[i].intersectsBox(boxes[j])) return false;
    }
  }
  return true;
}

// 24 visual shots mapped onto the 8 shared 3D worlds:
//   0..2  -> s0 (Hook: muzzle, enemy impact, wide skyline)
//   3..5  -> s1 (Physics: pour, cutaway density, burning klivanion armor)
//   6..8  -> s2 (Siege: Constantinople flyover, battle line, aerial retreat)
//   9..12 -> s3 (Siphon: overview, cauldron, pump/pipe, dragon nozzle)
//  13..14 -> s4 (Secret: descending chambers, full 3-tier tower)
//  15..17 -> s5 (Chem: naphtha+resin, sulfur+quicklime, mystery droplet)
//  18..20 -> s6 (Lost 1204: intact colonnade, shatter, burning scroll)
//  21..23 -> s7 (Modern: ancient dragon, WWII M2-2+M47, dual comparison)
const SHOT_TO_WORLD = [
  0, 0, 0,
  1, 1, 1,
  2, 2, 2,
  3, 3, 3, 3,
  4, 4,
  5, 5, 5,
  6, 6, 6,
  7, 7, 7,
];

export function buildGreekFireScenes(scene) {
  const mats = createSharedMaterials();
  const tmpFire = new THREE.Vector3();
  const tmpImp = new THREE.Vector3();
  const tmpLip = new THREE.Vector3();
  const tmpMuz = new THREE.Vector3();

  // =========================================================================
  // WORLD 0 (Shots 0..2): HOOK — Dusk Constantinople + 24-Oar Dromon + Ocean
  // =========================================================================
  const s0 = new THREE.Group(); scene.add(s0);
  s0.add(createSkyDome(0x0c192b, 0x3b3545, 0xd8884c, new THREE.Vector3(-0.35, 0.16, -0.9), 0xffcf88));
  const s0Skyline = createConstantinopleSkyline3D(mats);
  s0Skyline.position.set(0, -0.1, -18.5); s0.add(s0Skyline);

  const s0Ocean = createInteractiveOcean3D({ width: 52, depth: 42, segX: 100, segZ: 88, deep: 0x071d2c, mid: 0x0f3b54 });
  s0Ocean.mesh.position.set(0, 0, -6); s0.add(s0Ocean.mesh);

  const s0Dromon = createHeroDromon3D(mats);
  s0Dromon.group.position.set(-1.55, 0.05, 0.30); s0Dromon.group.rotation.y = 0.22; s0.add(s0Dromon.group);
  const s0Jet = createVolumetricFlameJet({ length: 2.65, height: 0.60, drop: 0.44, seed: 11 });
  s0Dromon.muzzleNode.add(s0Jet.group);

  const pilotTex = makeRadialTex([[0.0, 'rgba(255,246,195,1.0)'], [0.40, 'rgba(255,140,34,0.92)'], [1.0, 'rgba(190,42,0,0.0)']]);
  const s0Pilot = new THREE.Sprite(new THREE.SpriteMaterial({ map: pilotTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s0Pilot.position.set(0.02, -0.13, 0.06);
  s0Pilot.scale.set(0.20, 0.28, 1);
  s0Dromon.muzzleNode.add(s0Pilot);

  const s0Enemy = createEnemyGalley3D(mats);
  s0Enemy.group.position.set(3.25, 0.04, -0.35); s0Enemy.group.rotation.y = -0.32; s0.add(s0Enemy.group);
  const s0WaterFire = createSurfaceFireWall(2.1, 0.92, 121); s0WaterFire.group.position.set(2.35, 0.02, 0.12); s0.add(s0WaterFire.group);
  const s0EnemyHullFire = createSurfaceFireWall(1.35, 0.85, 141); s0EnemyHullFire.group.position.set(2.55, 0.25, -0.15); s0.add(s0EnemyHullFire.group);
  const s0EnemySmoke = createOilSmokePlume(20, 151, 1.1, 1.9); s0EnemySmoke.group.position.set(2.65, 0.75, -0.25); s0.add(s0EnemySmoke.group);
  const s0Embers = createAmbientParticles(54, 0xff9b40, 131, [4.8, 3.0, 1.6]); s0Embers.group.position.set(1.2, 0.25, 0.25); s0.add(s0Embers.group);

  const s0FireL = new THREE.PointLight(0xff7d28, 18, 18, 1.2); s0FireL.position.set(1.6, 0.9, 1.1);
  const s0Sun = new THREE.DirectionalLight(0xffcca0, 2.1); s0Sun.position.set(-6, 9, 8);
  s0Sun.castShadow = true; s0Sun.shadow.mapSize.set(1024, 1024); s0Sun.shadow.bias = -0.0005;
  s0.add(s0FireL, s0Sun, new THREE.HemisphereLight(0x88a8cc, 0x221810, 0.95));

  // =========================================================================
  // WORLD 1 (Shots 3..5): PHYSICS — Water Pour, Oil Splash & Armor Fire
  // =========================================================================
  const s1 = new THREE.Group(); scene.add(s1);
  s1.add(createSkyDome(0x0c1b2a, 0x2a3b48, 0xa8764a, new THREE.Vector3(-0.4, 0.16, -0.9), 0xffcb92));
  const s1Rig = createWaterlineAquariumRig3D(mats); s1.add(s1Rig.group);
  const s1Cutaway = createCutawayWaterVolume3D({ width: 9.8, depth: 3.6, height: 2.25 }); s1.add(s1Cutaway.group);

  const s1WaterStream = createPouringWaterStream3D(245); s1.add(s1WaterStream.group);
  const s1ImpactPt = new THREE.Vector3(-0.28, 0.02, 0.16);

  const s1Oil = createFloatingOilPatch3D(1.55); s1Oil.mesh.position.set(-0.28, 0.03, 0.16); s1.add(s1Oil.mesh);
  const s1FireWater = createSurfaceFireWall(2.15, 0.96, 222); s1FireWater.group.position.set(-0.22, -0.02, 0.22); s1.add(s1FireWater.group);
  const s1FireHull = createSurfaceFireWall(1.05, 0.88, 255); s1FireHull.group.position.set(0.62, 0.04, 0.30); s1.add(s1FireHull.group);
  const s1FireArmor = createSurfaceFireWall(1.18, 1.08, 266); s1FireArmor.group.position.set(1.06, 0.56, 0.58); s1.add(s1FireArmor.group);
  const s1FirePauldron = createSurfaceFireWall(0.68, 0.62, 277); s1FirePauldron.group.position.set(0.84, 1.08, 0.54); s1.add(s1FirePauldron.group);
  const s1Smoke = createOilSmokePlume(24, 295, 1.25, 1.85); s1Smoke.group.position.set(0.88, 0.95, 0.42); s1.add(s1Smoke.group);

  const splashTex = makeRadialTex([[0.0, 'rgba(255,244,195,1.0)'], [0.38, 'rgba(255,132,32,0.92)'], [1.0, 'rgba(180,42,0,0.0)']]);
  const s1OilSplash = [];
  for (let i = 0; i < 18; i++) {
    const sm = new THREE.SpriteMaterial({ map: splashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(sm); s1.add(sp);
    s1OilSplash.push({
      sp, sm,
      phase: hash(240 + i * 3.7),
      speed: 0.92 + hash(240 + i * 5.3) * 0.42,
      tx: lerp(0.62, 1.38, hash(240 + i * 7.9)),
      ty: lerp(0.32, 1.32, hash(240 + i * 11.3)),
      tz: lerp(0.28, 0.58, hash(240 + i * 13.7)),
      arcH: 0.45 + hash(240 + i * 17.1) * 0.65,
      size: 0.08 + hash(240 + i * 19.3) * 0.075,
    });
  }

  const s1Bubbles = createAmbientParticles(36, 0x8fd6f2, 288, [5.5, 1.9, 0.8]); s1Bubbles.group.position.set(-0.4, -1.7, 0.2); s1.add(s1Bubbles.group);
  const s1FireL = new THREE.PointLight(0xff7e26, 13, 14, 1.2); s1FireL.position.set(-0.1, 0.85, 1.9);
  const s1ArmorFireL = new THREE.PointLight(0xff8424, 0, 7.5, 1.3); s1ArmorFireL.position.set(0.95, 1.05, 1.25);
  const s1WaterL = new THREE.PointLight(0x5ba4cf, 7, 12, 1.2); s1WaterL.position.set(-0.6, -1.4, 2.2);
  const s1Key = new THREE.DirectionalLight(0xffe0be, 1.65); s1Key.position.set(-4, 6, 6); s1Key.castShadow = true;
  s1.add(s1FireL, s1ArmorFireL, s1WaterL, s1Key, new THREE.HemisphereLight(0xa0c8e8, 0x16242e, 0.90));

  // =========================================================================
  // WORLD 2 (Shots 6..8): SIEGE — Constantinople Peninsula & Open-Water Fleet
  // =========================================================================
  const s2 = new THREE.Group(); scene.add(s2);
  s2.add(createSkyDome(0x162a3c, 0x3b596d, 0xd4a472, new THREE.Vector3(-0.6, 0.35, -0.7), 0xffdfa8));
  const s2Sea = createInteractiveOcean3D({ width: 32, depth: 28, segX: 72, segZ: 64, deep: 0x0b3347, mid: 0x185c75 });
  s2Sea.mesh.position.set(1.0, 0.0, 1.0); s2.add(s2Sea.mesh);
  s2.add(createConstantinoplePeninsula3D(mats));

  const s2DromonXZ = [[-0.55, 1.05], [-0.20, 2.15], [0.25, 3.25], [0.80, 4.25], [1.45, 5.05], [2.25, 5.45]];
  const s2Dromons = [];
  for (let i = 0; i < s2DromonXZ.length; i++) {
    const sh = createMiniWarship3D(mats, true);
    const jet = createVolumetricFlameJet({ length: 1.05, height: 0.22, drop: 0.04, seed: 330 + i * 17 });
    sh.prowNode.add(jet.group); s2.add(sh.group);
    s2Dromons.push({ sh, jet, base: s2DromonXZ[i] });
  }
  const s2EnemyXZ = [
    [1.65, 0.35], [2.75, 0.45], [3.85, 0.75],
    [1.95, 1.55], [3.05, 1.75], [4.15, 2.05],
    [2.35, 2.85], [3.45, 3.05], [4.45, 3.35],
    [2.85, 4.15], [3.95, 4.35], [4.85, 4.65],
  ];
  const s2Enemies = [];
  for (let i = 0; i < s2EnemyXZ.length; i++) {
    const sh = createMiniWarship3D(mats, false);
    sh.group.rotation.y = Math.PI * 0.9; s2.add(sh.group);
    s2Enemies.push({ sh, base: s2EnemyXZ[i], idx: i });
  }
  const s2Fires = [];
  for (let i = 0; i < 4; i++) {
    const fw = createSurfaceFireWall(0.75, 0.46, 370 + i * 13);
    s2.add(fw.group);
    s2Fires.push(fw);
  }
  const s2Smokes = [];
  for (let i = 0; i < 3; i++) {
    const sm = createOilSmokePlume(14, 385 + i * 11, 0.75, 1.3);
    sm.group.position.set(2.25 + (i % 2) * 0.95, 0.28, 1.05 + i * 1.15);
    s2.add(sm.group);
    s2Smokes.push(sm);
  }
  const s2Sun = new THREE.DirectionalLight(0xffe0b8, 2.1); s2Sun.position.set(-8, 12, 9);
  s2Sun.castShadow = true; s2Sun.shadow.mapSize.set(1024, 1024);
  s2.add(s2Sun, new THREE.HemisphereLight(0x98bdd9, 0x261d14, 1.0));

  // =========================================================================
  // WORLD 3 (Shots 9..12): SIPHON — Haldon & Byrne 3D Cutaway Engine
  // =========================================================================
  const s3 = new THREE.Group(); scene.add(s3);
  const gC = document.createElement('canvas'); gC.width = 512; gC.height = 512;
  const gx = gC.getContext('2d'); gx.fillStyle = '#110e0c'; gx.fillRect(0, 0, 512, 512);
  gx.strokeStyle = 'rgba(232,139,56,0.09)'; gx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) { gx.beginPath(); gx.moveTo(i, 0); gx.lineTo(i, 512); gx.moveTo(0, i); gx.lineTo(512, i); gx.stroke(); }
  gx.strokeStyle = 'rgba(232,139,56,0.20)';
  for (let i = 0; i <= 512; i += 128) { gx.beginPath(); gx.moveTo(i, 0); gx.lineTo(i, 512); gx.moveTo(0, i); gx.lineTo(512, i); gx.stroke(); }
  const gTex = new THREE.CanvasTexture(gC); gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(5, 4);
  const s3BgGrid = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshBasicMaterial({ map: gTex }));
  s3BgGrid.position.set(0, 0, -2.2); s3.add(s3BgGrid);

  const s3Eng = createHaldonSiphonDiorama3D(mats); s3.add(s3Eng.group);
  const s3Jet = createVolumetricFlameJet({ length: 2.30, height: 0.56, drop: 0.34, seed: 444 }); s3Eng.muzzleNode.add(s3Jet.group);
  const s3Glow = createAmbientParticles(34, 0xff7020, 411, [0.70, 0.45, 0.18]); s3Glow.group.position.set(-1.52, -1.04, 0.34); s3.add(s3Glow.group);
  const s3Key = new THREE.DirectionalLight(0xffe9d0, 1.9); s3Key.position.set(2, 5.5, 6); s3Key.castShadow = true;
  const s3HeatL = new THREE.PointLight(0xe88b38, 12, 10, 1.2); s3HeatL.position.set(-1.52, -0.55, 1.5);
  const s3MuzL = new THREE.PointLight(0xff9c38, 12, 10, 1.2); s3MuzL.position.set(2.85, 0.72, 1.5);
  s3.add(s3Key, s3HeatL, s3MuzL, new THREE.HemisphereLight(0x699cc2, 0x1a120d, 0.88));

  // =========================================================================
  // WORLD 4 (Shots 13..14): SECRET — 3-Tier Vaulted Byzantine Stone Tower
  // =========================================================================
  const s4 = new THREE.Group(); scene.add(s4);
  const s4Tower = createSecretVaultTower3D(mats); s4.add(s4Tower.group);
  const s4Dust = createAmbientParticles(38, 0xe89b4a, 505, [2.8, 5.4, 1.0]); s4Dust.group.position.set(0, -1.6, 0.45); s4.add(s4Dust.group);
  s4.add(new THREE.HemisphereLight(0x8ba2bd, 0x1e1510, 0.85));

  // =========================================================================
  // WORLD 5 (Shots 15..17): CHEM LAB — Forensics Room + 4 Vessels + Spotlight
  // =========================================================================
  const s5 = new THREE.Group(); scene.add(s5);
  const s5Lab = createForensicsLabDiorama3D(mats); s5.add(s5Lab.group);
  const s5Vapor = createAmbientParticles(26, 0xd8ecf5, 616, [0.48, 0.88, 0.32]); s5Vapor.group.position.set(0.88, -0.45, 0.62); s5.add(s5Vapor.group);
  const s5Key = new THREE.DirectionalLight(0xfff2e0, 1.65); s5Key.position.set(2, 5, 5); s5Key.castShadow = true;
  const s5Lamp = new THREE.PointLight(0xffcf88, 12, 8, 1.2); s5Lamp.position.set(0, 1.35, 0.1);
  const s5Cool = new THREE.PointLight(0x5ba4cf, 8, 9, 1.2); s5Cool.position.set(-2.4, 1.4, 2.0);
  const s5FocusL = new THREE.PointLight(0xffcf88, 0, 5.5, 1.4); s5FocusL.position.set(0, 0.45, 1.2);
  s5.add(s5Key, s5Lamp, s5Cool, s5FocusL, new THREE.HemisphereLight(0xaad0e6, 0x1a1512, 0.85));

  // =========================================================================
  // WORLD 6 (Shots 18..20): LOST 1204 — Ruined Marble Colonnade + Scroll
  // =========================================================================
  const s6 = new THREE.Group(); scene.add(s6);
  s6.add(createSkyDome(0x1f191a, 0x6b4532, 0xe09552, new THREE.Vector3(-0.45, 0.22, -0.85), 0xffd092));
  const s6Ruin = createByzantineRuinDiorama3D(mats); s6.add(s6Ruin.group);
  const s6Embers = createAmbientParticles(96, 0xff7b24, 720, [2.5, 2.6, 0.8]); s6Embers.group.position.set(0.15, -0.65, 0.45); s6.add(s6Embers.group);
  const s6Dust = createAmbientParticles(40, 0xf4d06f, 755, [4.6, 4.0, 1.6]); s6Dust.group.position.set(0, 0.4, -0.6); s6.add(s6Dust.group);
  const s6Sun = new THREE.DirectionalLight(0xffb874, 2.1); s6Sun.position.set(-5, 5, 5); s6Sun.castShadow = true;
  s6.add(s6Sun, new THREE.HemisphereLight(0x9c7c66, 0x1c1410, 0.82));

  // =========================================================================
  // WORLD 7 (Shots 21..23): MODERN — Dual-Lit Comparison (674 AD vs 1944)
  // =========================================================================
  const s7 = new THREE.Group(); scene.add(s7);
  const s7Stage = createDualComparisonStage3D(mats); s7.add(s7Stage.group);
  const s7JetTop = createVolumetricFlameJet({ length: 1.75, height: 0.46, drop: 0.20, seed: 811 }); s7Stage.dragonMuzzle.add(s7JetTop.group);
  const s7JetBot = createVolumetricFlameJet({ length: 1.68, height: 0.44, drop: 0.14, seed: 822 }); s7Stage.m2Muzzle.add(s7JetBot.group);
  const s7Warm = new THREE.PointLight(0xe88b38, 12, 9, 1.2); s7Warm.position.set(-0.4, 1.65, 2.4);
  const s7Cool = new THREE.PointLight(0x5ba4cf, 10, 9, 1.2); s7Cool.position.set(-0.4, -0.55, 2.4);
  s7.add(s7Warm, s7Cool, new THREE.HemisphereLight(0x88b0cc, 0x241911, 0.88));

  // Automated Box3 & Muzzle-Lock Verification
  scene.updateMatrixWorld(true);
  const s5OverlapOk = checkNoOverlap([
    new THREE.Box3().setFromObject(s5Lab.ped),
    ...s5Lab.vessels.map((v) => new THREE.Box3().setFromObject(v)),
  ]);
  const muzzleLockOk =
    s0Jet.group.parent === s0Dromon.muzzleNode &&
    s3Jet.group.parent === s3Eng.muzzleNode &&
    s7JetTop.group.parent === s7Stage.dragonMuzzle &&
    s7JetBot.group.parent === s7Stage.m2Muzzle;
  const box3Pass = Boolean(s5OverlapOk && muzzleLockOk);

  const roots = [s0, s1, s2, s3, s4, s5, s6, s7];

  function updateWorld0(tEff, uGlobal) {
    scene.background = new THREE.Color('#0c1724');
    scene.fog = new THREE.FogExp2(0x28242e, 0.018);
    s0Dromon.update(tEff);
    s0Enemy.group.position.y = 0.04 + Math.sin(tEff * 2.1 + 1.1) * 0.04;
    s0Enemy.group.rotation.z = Math.sin(tEff * 1.7 + 0.8) * 0.022;
    const jp = smoothstep(0.08, 0.85, tEff);
    s0Jet.update(tEff, jp * 0.96);
    s0Pilot.scale.set(0.18 + Math.sin(tEff * 24) * 0.03, 0.25 + Math.cos(tEff * 19) * 0.04, 1);
    const impOn = smoothstep(1.2, 3.0, tEff);
    s0WaterFire.update(tEff, 0.45 + 0.50 * impOn, lerp(0.85, 1.25, easeOut(uGlobal)));
    s0EnemyHullFire.update(tEff, 0.25 + 0.72 * smoothstep(2.2, 5.0, tEff), 1.05);
    s0EnemySmoke.update(tEff, smoothstep(2.8, 5.6, tEff) * 0.92);
    s0Embers.update(tEff, 0.75 + impOn * 0.35);
    s0FireL.intensity = 14 + jp * 4 + Math.sin(tEff * 19) * 3;
    s0Dromon.muzzleNode.getWorldPosition(tmpFire);
    tmpImp.set(1.98, 0, 0.12);
    return jp;
  }

  function updateWorld1(tEff) {
    scene.background = new THREE.Color('#0c1a26');
    scene.fog = new THREE.FogExp2(0x0d1f2e, 0.018);
    const pour = smoothstep(0.45, 1.15, tEff) * (1 - smoothstep(4.6, 5.4, tEff));
    s1Rig.bucketPivot.rotation.z = lerp(0.08, -0.82, pour);
    s1Rig.group.updateMatrixWorld(true);
    s1Rig.bucketLipNode.getWorldPosition(tmpLip);
    s1WaterStream.update(tEff, tmpLip, s1ImpactPt, pour);

    const splashActive = smoothstep(1.1, 1.9, tEff) * (1 - smoothstep(7.2, 8.6, tEff));
    for (let i = 0; i < s1OilSplash.length; i++) {
      const d = s1OilSplash[i];
      d.sp.visible = splashActive > 0.04;
      if (d.sp.visible) {
        const cyc = (tEff * d.speed + d.phase) % 1.0;
        const sx = lerp(s1ImpactPt.x, d.tx, cyc);
        const sy = lerp(s1ImpactPt.y + 0.04, d.ty, cyc) + Math.sin(cyc * Math.PI) * d.arcH;
        const sz = lerp(s1ImpactPt.z, d.tz, cyc);
        d.sp.position.set(sx, sy, sz);
        const sc = d.size * (1.25 - cyc * 0.45);
        d.sp.scale.set(sc * 1.35, sc * 0.95, 1);
        d.sm.opacity = Math.sin(cyc * Math.PI) * 0.95 * splashActive;
      }
    }
    for (let i = 0; i < s1Rig.kelps.length; i++) {
      s1Rig.kelps[i].rotation.z = Math.sin(tEff * 1.45 + i * 0.9) * 0.14;
    }

    const spread = smoothstep(1.2, 8.6, tEff);
    const hullIgnite = smoothstep(3.2, 6.4, tEff);
    const armorIgnite = smoothstep(6.2, 9.6, tEff);
    for (let i = 0; i < s1Rig.oilDrips.length; i++) {
      const dr = s1Rig.oilDrips[i];
      const ig = i < 2 ? hullIgnite : armorIgnite;
      dr.mesh.visible = ig > 0.08;
      dr.mat.emissiveIntensity = ig * (1.7 + 0.6 * Math.sin(tEff * 19 + i * 2.1));
      const sc = lerp(0.15, 1.05, ig);
      dr.mesh.scale.set(dr.baseRx * sc, dr.baseRy * sc, 0.018 * sc);
    }

    s1Cutaway.update(tEff, new THREE.Vector3(lerp(-0.34, 0.35, spread), 0.05, 0.16), 0.58 + spread * 0.55);
    s1Oil.update(tEff, lerp(0.28, 0.96, easeOut(spread)), pour);
    s1FireWater.update(tEff, lerp(0.62, 0.98, spread), lerp(0.72, 1.34, easeOut(spread)));
    s1FireHull.update(tEff, hullIgnite * 0.95, lerp(0.68, 1.08, hullIgnite));
    s1FireArmor.update(tEff, armorIgnite * 0.98, lerp(0.64, 1.08, armorIgnite));
    s1FirePauldron.update(tEff, smoothstep(7.0, 10.2, tEff) * 0.90, 1.0);
    s1Smoke.update(tEff, Math.max(hullIgnite * 0.52, armorIgnite * 0.95));
    s1Bubbles.update(tEff, 0.72);
    s1FireL.intensity = 10 + spread * 4 + Math.sin(tEff * 17) * 1.6;
    s1ArmorFireL.intensity = armorIgnite * (17 + Math.sin(tEff * 21) * 3.2);
  }

  function updateWorld2(tEff, uGlobal) {
    scene.background = new THREE.Color('#132838');
    scene.fog = new THREE.FogExp2(0x1a3345, 0.015);
    const fireOn = smoothstep(0.28, 0.44, uGlobal);
    const push = smoothstep(0.42, 0.96, uGlobal);
    for (let i = 0; i < s2Dromons.length; i++) {
      const d = s2Dromons[i];
      d.sh.group.position.set(d.base[0] + lerp(0, 0.72, smoothstep(0.08, 0.58, uGlobal)), 0.02 + Math.sin(tEff * 2.2 + i) * 0.02, d.base[1]);
      d.sh.group.rotation.y = 0.25;
      d.jet.update(tEff + i * 0.18, fireOn * (0.86 + 0.15 * Math.sin(tEff * 11 + i)));
    }
    for (let i = 0; i < s2Enemies.length; i++) {
      const e = s2Enemies[i];
      const adv = smoothstep(0.0, 0.36, uGlobal) * -0.45;
      const ret = push * (0.95 + (e.idx % 3) * 0.28);
      e.sh.group.position.set(e.base[0] + adv + ret, 0.02 + Math.sin(tEff * 1.9 + i) * 0.02, e.base[1] + push * 0.38);
      e.sh.group.rotation.y = lerp(Math.PI * 0.9, -0.25 + (i % 2) * 0.35, smoothstep(0.42, 0.72, uGlobal));
    }
    for (let i = 0; i < s2Fires.length; i++) {
      s2Fires[i].group.position.set(2.15 + (i % 2) * 0.9, 0.06, 0.85 + i * 1.05);
      s2Fires[i].update(tEff, fireOn * 0.92, 0.98);
    }
    for (let i = 0; i < s2Smokes.length; i++) {
      s2Smokes[i].update(tEff, fireOn * 0.86);
    }
    return fireOn;
  }

  function updateWorld3(tEff, sf, sp, spi, sfi) {
    scene.background = new THREE.Color('#110e0c');
    scene.fog = new THREE.FogExp2(0x110e0c, 0.018);
    s3Eng.updateEngine(tEff, { furnace: sf, pump: sp, pipe: spi, fire: sfi });
    s3Glow.update(tEff, 0.65 + sf * 0.90);
    s3Jet.update(tEff, sfi);
    s3HeatL.intensity = 8 + sf * 7 + Math.sin(tEff * 14) * 1.2;
    s3MuzL.intensity = 3 + sfi * 15 + Math.sin(tEff * 18) * 2.0;
  }

  function renderScene(idx, t, dur, camera) {
    const worldIdx = SHOT_TO_WORLD[idx];
    for (let i = 0; i < roots.length; i++) roots[i].visible = i === worldIdx;
    const u = clamp(t / Math.max(0.01, dur));

    // ---- CHAPTER 1: HOOK (0..2 -> world 0, total 11.90s) ----
    if (idx === 0) {
      // 01a_muzzle: low tight starboard bow close-up on bronze dragon head igniting
      const tEff = t;
      const jp = updateWorld0(tEff, clamp(tEff / 11.9));
      s0Dromon.muzzleNode.getWorldPosition(tmpMuz);
      camera.fov = lerp(36, 40, easeOut(u)); camera.updateProjectionMatrix();
      camera.position.set(tmpMuz.x + lerp(0.55, 0.95, easeInOut(u)), lerp(0.62, 0.84, u), lerp(4.25, 4.95, u));
      camera.lookAt(tmpMuz.x + lerp(0.28, 0.62, u), tmpMuz.y + 0.04, tmpMuz.z);
      s0Ocean.update(tEff, camera, tmpFire, tmpImp, jp * 0.48, 1.0);
    } else if (idx === 1) {
      // 01b_impact: reverse water-level angle at burning enemy galley + smoke
      const tEff = 3.8 + t;
      const jp = updateWorld0(tEff, clamp(tEff / 11.9));
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(lerp(1.45, 2.05, easeInOut(u)), lerp(0.85, 1.15, u), lerp(5.45, 6.05, u));
      camera.lookAt(lerp(2.55, 2.85, u), lerp(0.45, 0.68, u), -0.15);
      s0Ocean.update(tEff, camera, tmpFire, tmpImp, jp * 0.48, 1.0);
    } else if (idx === 2) {
      // 01c_wide: epic wide pull-back showing 24-oar Dromon, fire arc & enemy ship + dusk skyline
      const tEff = 7.6 + t;
      const jp = updateWorld0(tEff, clamp(tEff / 11.9));
      camera.fov = lerp(44, 42, easeInOut(u)); camera.updateProjectionMatrix();
      camera.position.set(lerp(0.95, 0.65, easeInOut(u)) + Math.sin(t * 0.4) * 0.06, lerp(1.85, 2.75, u), lerp(9.8, 11.8, u));
      camera.lookAt(lerp(0.85, 0.72, u), lerp(0.65, 0.95, u), -0.15);
      s0Ocean.update(tEff, camera, tmpFire, tmpImp, jp * 0.42, 1.0);

    // ---- CHAPTER 2: PHYSICS (3..5 -> world 1, total 14.03s) ----
    } else if (idx === 3) {
      // 02a_pour: medium-left framing on davit, tilted bucket & continuous stream
      const tEff = t;
      updateWorld1(tEff);
      camera.fov = 37; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.95, -0.58, easeInOut(u)), lerp(1.15, 0.92, u), lerp(6.35, 5.95, u));
      camera.lookAt(lerp(-0.68, -0.38, u), lerp(0.65, 0.46, u), 0.14);
    } else if (idx === 4) {
      // 02b_cutaway: low waterline cutaway showing floating oil vs underwater caustics/kelp
      const tEff = 4.2 + t;
      updateWorld1(tEff);
      camera.fov = 39; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.55, 0.08, easeInOut(u)), lerp(-0.18, -0.02, u), lerp(7.55, 6.85, u));
      camera.lookAt(lerp(-0.22, 0.12, u), -0.28, 0.05);
    } else if (idx === 5) {
      // 02c_armor: tight hero shot on oak clinker hull, klivanion bronze armor & shield
      const tEff = 9.0 + t;
      updateWorld1(tEff);
      camera.fov = 34; camera.updateProjectionMatrix();
      camera.position.set(lerp(0.68, 0.96, easeInOut(u)), lerp(0.72, 0.88, u), lerp(5.45, 4.95, u));
      camera.lookAt(lerp(0.95, 1.05, u), lerp(0.62, 0.72, u), 0.35);

    // ---- CHAPTER 3: SIEGE (6..8 -> world 2, total 14.27s) ----
    } else if (idx === 6) {
      // 03a_city: low golden-hour flyover across Constantinople peninsula & sea walls
      const tEff = t;
      const fireOn = updateWorld2(tEff, clamp(tEff / 14.27));
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(lerp(-2.8, 0.4, easeInOut(u)), lerp(5.8, 4.4, u), lerp(8.4, 7.2, u));
      camera.lookAt(lerp(-0.35, 0.65, u), 0.35, -0.45);
      s2Sea.update(tEff, camera, new THREE.Vector3(1.5, 0.6, 2.5), new THREE.Vector3(2.8, 0.0, 2.5), fireOn * 0.25, 0.45);
    } else if (idx === 7) {
      // 03b_battle: low tactical water-level angle behind firing Dromons
      const tEff = 5.2 + t;
      const fireOn = updateWorld2(tEff, clamp(tEff / 14.27));
      camera.fov = 38; camera.updateProjectionMatrix();
      camera.position.set(lerp(-2.15, -1.35, easeInOut(u)), lerp(2.15, 1.65, u), lerp(5.45, 6.25, u));
      camera.lookAt(lerp(2.25, 2.85, u), 0.22, lerp(2.25, 2.65, u));
      s2Sea.update(tEff, camera, new THREE.Vector3(1.2, 0.5, 2.5), new THREE.Vector3(2.9, 0.0, 2.5), fireOn * 0.42, 0.65);
    } else if (idx === 8) {
      // 03c_retreat: high ascending aerial map showing burning enemy armada retreating
      const tEff = 10.0 + t;
      const fireOn = updateWorld2(tEff, clamp(tEff / 14.27));
      camera.fov = 39; camera.updateProjectionMatrix();
      camera.position.set(lerp(0.65, 2.15, easeInOut(u)), lerp(7.4, 11.2, u), lerp(8.8, 12.6, u));
      camera.lookAt(lerp(1.45, 1.85, u), 0.0, 2.0);
      s2Sea.update(tEff, camera, new THREE.Vector3(1.5, 0.6, 2.5), new THREE.Vector3(3.1, 0.0, 2.5), fireOn * 0.36, 0.45);

    // ---- CHAPTER 4: SIPHON (9..12 -> world 3, total 16.00s) ----
    } else if (idx === 9) {
      // 04a_overview: full Haldon & Byrne cutaway blueprint zooming below deck
      const tEff = t;
      updateWorld3(tEff, 0.45, 0.32, 0.25, 0.12);
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(lerp(0.15, -0.15, easeInOut(u)), lerp(0.15, -0.05, u), lerp(11.6, 9.8, u));
      camera.lookAt(lerp(0.15, -0.15, u), lerp(0.02, -0.08, u), 0);
    } else if (idx === 10) {
      // 04b_cauldron: macro close-up on brick furnace, riveted cauldron & brass dial
      const tEff = 4.4 + t;
      const sf = smoothstep(0.0, 0.35, u);
      updateWorld3(tEff, 0.55 + sf * 0.45, 0.45, 0.38, 0.08);
      camera.fov = 33; camera.updateProjectionMatrix();
      camera.position.set(lerp(-1.68, -1.42, easeInOut(u)), lerp(-0.35, -0.12, u), lerp(4.65, 4.15, u));
      camera.lookAt(-1.52, -0.18, 0);
    } else if (idx === 11) {
      // 04c_pump: macro close-up on twin Ktestibios brass pistons & strepton pipe flow
      const tEff = 8.1 + t;
      updateWorld3(tEff, 1.0, 1.0, 0.96, 0.32);
      camera.fov = 33; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.18, 0.85, easeInOut(u)), lerp(-0.22, -0.05, u), lerp(4.55, 4.85, u));
      camera.lookAt(lerp(0.02, 0.65, u), lerp(-0.22, -0.08, u), 0);
    } else if (idx === 12) {
      // 04d_nozzle: hero close-up on iron boukolia shield, pilot torch & firing dragon nozzle
      const tEff = 11.6 + t;
      const sfi = smoothstep(0.08, 0.36, u);
      updateWorld3(tEff, 1.0, 1.0, 1.0, sfi);
      camera.fov = lerp(38, 40, easeOut(u)); camera.updateProjectionMatrix();
      camera.position.set(lerp(2.45, 3.15, easeInOut(u)), lerp(0.86, 0.76, u), lerp(6.05, 6.95, u));
      camera.lookAt(lerp(2.45, 2.85, u), 0.78, 0);

    // ---- CHAPTER 5: SECRET (13..14 -> world 4, total 10.90s) ----
    } else if (idx === 13) {
      // 05a_chambers: close descending glide Tier 1 -> Tier 2 -> Tier 3 as padlocks snap shut
      const tEff = t;
      for (let i = 0; i < 3; i++) {
        const foc = 1.0 - clamp(Math.abs(u * 2.2 - i) * 0.85);
        s4Tower.lights[i].intensity = 5.0 + foc * 5.8;
        s4Tower.locks[i].shackle.position.y = lerp(0.18, 0.11, smoothstep(0.14 + i * 0.28, 0.24 + i * 0.28, u));
      }
      s4Dust.update(tEff, 0.78);
      const tY = lerp(1.88, -1.82, easeInOut(u));
      camera.fov = 38; camera.updateProjectionMatrix();
      camera.position.set(lerp(0.18, -0.14, u), tY + 0.08, lerp(6.45, 6.65, u));
      camera.lookAt(0, tY - 0.05, 0);
    } else if (idx === 14) {
      // 05b_tower: grand pull-back showing full 3-tier isolated tower & severed conduits
      const tEff = 5.3 + t;
      for (let i = 0; i < 3; i++) {
        s4Tower.lights[i].intensity = 7.4 + Math.sin(tEff * 5 + i * 2.1) * 0.8;
        s4Tower.locks[i].shackle.position.y = 0.11;
      }
      s4Dust.update(tEff, 0.72);
      camera.fov = 38; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.22, 0.22, easeInOut(u)), lerp(-0.15, 0.12, u), lerp(6.8, 9.8, easeOut(u)));
      camera.lookAt(0, 0, 0);

    // ---- CHAPTER 6: CHEM LAB (15..17 -> world 5, total 13.80s) ----
    } else if (idx === 15) {
      // 06a_oil_resin: framed bench shot showing BOTH dark naphtha (left) & amber resin (right)
      const tEff = t;
      s5Lab.drop.position.y = 0.12 + Math.sin(tEff * 2.2) * 0.05;
      s5Lab.drop.rotation.y = tEff * 0.75;
      s5Lab.ringA.position.y = s5Lab.drop.position.y; s5Lab.ringB.position.y = s5Lab.drop.position.y;
      s5Lab.ringA.rotation.set(tEff * 0.8, tEff * 0.6, 0); s5Lab.ringB.rotation.set(-tEff * 0.5, tEff * 0.9, 0.5);
      s5Vapor.update(tEff, 0.55);
      const px = lerp(-0.35, 0.35, easeInOut(u));
      s5FocusL.intensity = 15; s5FocusL.color.setHex(u < 0.5 ? 0xe88b38 : 0xf4b242);
      s5FocusL.position.set(lerp(-0.95, 0.95, u), 0.35, 0.45);
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(px, lerp(0.55, 0.42, u), lerp(5.45, 5.15, u));
      camera.lookAt(0, -0.45, -0.52);
    } else if (idx === 16) {
      // 06b_sulfur_lime: framed low bench shot showing BOTH sulfur crystals (left) & quicklime (right)
      const tEff = 5.1 + t;
      s5Lab.drop.position.y = 0.12 + Math.sin(tEff * 2.2) * 0.05;
      s5Lab.drop.rotation.y = tEff * 0.75;
      s5Lab.ringA.position.y = s5Lab.drop.position.y; s5Lab.ringB.position.y = s5Lab.drop.position.y;
      s5Lab.ringA.rotation.set(tEff * 0.8, tEff * 0.6, 0); s5Lab.ringB.rotation.set(-tEff * 0.5, tEff * 0.9, 0.5);
      s5Vapor.update(tEff, 1.05);
      const px = lerp(-0.32, 0.32, easeInOut(u));
      s5FocusL.intensity = 16; s5FocusL.color.setHex(u < 0.5 ? 0xf4d06f : 0x7ac4e6);
      s5FocusL.position.set(lerp(-0.88, 0.88, u), 0.25, 1.65);
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(px, lerp(0.32, 0.42, u), lerp(5.85, 5.55, u));
      camera.lookAt(0, -0.55, 0.62);
    } else if (idx === 17) {
      // 06c_mystery: tight-to-wide pull-back centered on levitating molten naphtha droplet
      const tEff = 9.5 + t;
      s5Lab.drop.position.y = 0.12 + Math.sin(tEff * 2.5) * 0.06;
      s5Lab.drop.rotation.y = tEff * 0.95;
      s5Lab.ringA.position.y = s5Lab.drop.position.y; s5Lab.ringB.position.y = s5Lab.drop.position.y;
      s5Lab.ringA.rotation.set(tEff * 1.0, tEff * 0.7, 0); s5Lab.ringB.rotation.set(-tEff * 0.6, tEff * 1.1, 0.5);
      s5Vapor.update(tEff, 0.78);
      s5FocusL.intensity = 12; s5FocusL.color.setHex(0xe88b38);
      s5FocusL.position.set(0, 0.55, 1.25);
      camera.fov = lerp(35, 41, easeInOut(u)); camera.updateProjectionMatrix();
      camera.position.set(Math.sin(lerp(-0.18, 0.18, u)) * 5.2, lerp(0.32, 0.78, u), lerp(4.05, 7.65, easeOut(u)));
      camera.lookAt(0, lerp(0.08, -0.35, u), 0);

    // ---- CHAPTER 7: LOST 1204 (18..20 -> world 6, total 12.73s) ----
    } else if (idx === 18) {
      // 07a_ruins: golden-hour colonnade glide toward intact scroll
      const tEff = t;
      s6Ruin.scrollMat.uniforms.uBurn.value = 0.02;
      s6Ruin.scrollMat.uniforms.uTime.value = tEff;
      s6Embers.update(tEff, 0.22); s6Dust.update(tEff, 0.72);
      for (let i = 0; i < s6Ruin.shards.length; i++) s6Ruin.shards[i].mesh.visible = false;
      camera.fov = 38; camera.updateProjectionMatrix();
      camera.position.set(lerp(-1.15, 0.25, easeInOut(u)), lerp(0.68, 0.38, u), lerp(7.45, 5.85, u));
      camera.lookAt(0, 0.05, 0.15);
    } else if (idx === 19) {
      // 07b_fracture: dramatic 1204 shatter with gilded shards exploding & scroll catching fire
      const tEff = 4.5 + t;
      const burn = smoothstep(0.18, 0.95, u) * 0.42;
      s6Ruin.scrollMat.uniforms.uBurn.value = burn;
      s6Ruin.scrollMat.uniforms.uTime.value = tEff;
      s6Embers.update(tEff, 0.55 + burn * 1.4); s6Dust.update(tEff, 0.85);
      const brk = easeOut(smoothstep(0.08, 0.82, u));
      for (let i = 0; i < s6Ruin.shards.length; i++) {
        const s = s6Ruin.shards[i]; s.mesh.visible = brk > 0.02;
        s.mesh.position.set(s.vx * brk * 1.25, 0.68 + s.vy * brk * 1.15 - brk * brk * 0.45, 0.25 + s.vz * brk);
        s.mesh.rotation.set(tEff * s.spin, tEff * s.spin * 0.7, 0);
      }
      camera.fov = lerp(37, 40, u); camera.updateProjectionMatrix();
      camera.position.set(lerp(0.32, -0.35, easeInOut(u)) + Math.sin(t * 9) * 0.04 * (1 - u), lerp(0.42, 0.64, u), lerp(5.95, 6.65, u));
      camera.lookAt(0, 0.18, 0.18);
    } else if (idx === 20) {
      // 07c_burn: macro close-up over arched parchment scroll burning away into glowing embers
      const tEff = 8.8 + t;
      const burn = lerp(0.32, 0.62, easeInOut(u));
      s6Ruin.scrollMat.uniforms.uBurn.value = burn;
      s6Ruin.scrollMat.uniforms.uTime.value = tEff;
      s6Embers.update(tEff, 1.35); s6Dust.update(tEff, 0.55);
      for (let i = 0; i < s6Ruin.shards.length; i++) {
        const s = s6Ruin.shards[i]; s.mesh.visible = true;
        const brk = 0.82 + u * 0.35;
        s.mesh.position.set(s.vx * brk * 1.25, 0.68 + s.vy * brk * 1.15 - brk * brk * 0.45, 0.25 + s.vz * brk);
        s.mesh.rotation.set(tEff * s.spin, tEff * s.spin * 0.7, 0);
      }
      camera.fov = 36; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.22, 0.18, easeInOut(u)), lerp(0.28, 0.42, u), lerp(4.65, 4.15, u));
      camera.lookAt(0, -0.02, 0.36);

    // ---- CHAPTER 8: MODERN COMPARISON (21..23 -> world 7, total 13.57s) ----
    } else if (idx === 21) {
      // 08a_ancient: tight warm-copper hero close-up of 674 AD bronze dragon siphon firing
      const tEff = t;
      const ig = smoothstep(0.10, 0.42, u);
      s7JetTop.update(tEff, ig); s7JetBot.update(tEff + 0.35, 0.0);
      s7Warm.intensity = 14 + ig * 8 + Math.sin(tEff * 17) * 1.6;
      s7Cool.intensity = 2.5;
      camera.fov = 34; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.18, 0.18, easeInOut(u)), lerp(1.38, 1.32, u), lerp(6.85, 7.35, u));
      camera.lookAt(lerp(0.05, 0.20, u), 1.32, 0.10);
    } else if (idx === 22) {
      // 08b_ww2: tight cool-cerulean hero close-up of 1944 M2-2 flamethrower + M47 napalm bomb
      const tEff = 4.6 + t;
      const ig = smoothstep(0.12, 0.40, u);
      s7JetTop.update(tEff, 0.0); s7JetBot.update(tEff + 0.35, ig);
      s7Warm.intensity = 2.5;
      s7Cool.intensity = 14 + ig * 6 + Math.sin(tEff * 7) * 1.0;
      camera.fov = 34; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.28, 0.08, easeInOut(u)), lerp(-1.35, -1.42, u), lerp(7.25, 7.75, u));
      camera.lookAt(lerp(-0.15, 0.08, u), -1.42, 0.08);
    } else if (idx === 23) {
      // 08c_compare: full dual-tier museum pull-back with BOTH weapons firing across divider
      const tEff = 9.0 + t;
      const ig = smoothstep(0.05, 0.24, u);
      s7JetTop.update(tEff, ig * 0.96); s7JetBot.update(tEff + 0.35, ig * 0.96);
      s7Warm.intensity = 12 + ig * 6 + Math.sin(tEff * 17) * 1.5;
      s7Cool.intensity = 10 + Math.sin(tEff * 6) * 0.8;
      camera.fov = 39; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.22, 0.22, easeInOut(u)), lerp(0.12, 0.02, u), lerp(8.8, 10.1, easeOut(u)));
      camera.lookAt(0.0, 0.0, 0.0);
    }
  }

  return { renderScene, box3Pass };
}
