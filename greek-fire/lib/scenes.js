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

export function buildGreekFireScenes(scene) {
  const mats = createSharedMaterials();
  const tmpFire = new THREE.Vector3();
  const tmpImp = new THREE.Vector3();
  const tmpLip = new THREE.Vector3();

  // =========================================================================
  // SCENE 0: HOOK — Full 3D Dusk Constantinople + 24-Oar Dromon + Interactive Ocean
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

  const s0Enemy = createEnemyGalley3D(mats);
  s0Enemy.group.position.set(3.25, 0.04, -0.35); s0Enemy.group.rotation.y = -0.32; s0.add(s0Enemy.group);
  const s0WaterFire = createSurfaceFireWall(2.1, 0.92, 121); s0WaterFire.group.position.set(2.35, 0.02, 0.12); s0.add(s0WaterFire.group);
  const s0Embers = createAmbientParticles(54, 0xff9b40, 131, [4.8, 3.0, 1.6]); s0Embers.group.position.set(1.2, 0.25, 0.25); s0.add(s0Embers.group);

  const s0FireL = new THREE.PointLight(0xff7d28, 18, 18, 1.2); s0FireL.position.set(1.6, 0.9, 1.1);
  const s0Sun = new THREE.DirectionalLight(0xffcca0, 2.1); s0Sun.position.set(-6, 9, 8);
  s0Sun.castShadow = true; s0Sun.shadow.mapSize.set(1024, 1024); s0Sun.shadow.bias = -0.0005;
  s0.add(s0FireL, s0Sun, new THREE.HemisphereLight(0x88a8cc, 0x221810, 0.95));

  // =========================================================================
  // SCENE 1: PHYSICS — Realistic Water Pour, Oil Splash & Clinging Armor Fire
  // =========================================================================
  const s1 = new THREE.Group(); scene.add(s1);
  s1.add(createSkyDome(0x0c1b2a, 0x2a3b48, 0xa8764a, new THREE.Vector3(-0.4, 0.16, -0.9), 0xffcb92));
  const s1Rig = createWaterlineAquariumRig3D(mats); s1.add(s1Rig.group);
  const s1Cutaway = createCutawayWaterVolume3D({ width: 9.8, depth: 3.6, height: 2.25 }); s1.add(s1Cutaway.group);

  // Flowing glossy pouring water stream + splash crown + concentric ripple rings
  const s1WaterStream = createPouringWaterStream3D(245); s1.add(s1WaterStream.group);
  const s1ImpactPt = new THREE.Vector3(-0.28, 0.02, 0.16);

  // Floating burning oil patch spreading rightward across wavy water toward oak hull
  const s1Oil = createFloatingOilPatch3D(1.55); s1Oil.mesh.position.set(-0.28, 0.03, 0.16); s1.add(s1Oil.mesh);
  const s1FireWater = createSurfaceFireWall(2.15, 0.96, 222); s1FireWater.group.position.set(-0.22, -0.02, 0.22); s1.add(s1FireWater.group);

  // Clinging flames licking directly UP the oak hull planks
  const s1FireHull = createSurfaceFireWall(1.05, 0.88, 255); s1FireHull.group.position.set(0.62, 0.04, 0.30); s1.add(s1FireHull.group);

  // Intense clinging flames burning DIRECTLY ON & RISING OFF the bronze klivanion armor & pauldron!
  const s1FireArmor = createSurfaceFireWall(1.18, 1.08, 266); s1FireArmor.group.position.set(1.06, 0.56, 0.58); s1.add(s1FireArmor.group);
  const s1FirePauldron = createSurfaceFireWall(0.68, 0.62, 277); s1FirePauldron.group.position.set(0.84, 1.08, 0.54); s1.add(s1FirePauldron.group);

  // Dark rising oily combustion smoke curling up from burning armor & hull
  const s1Smoke = createOilSmokePlume(24, 295, 1.25, 1.85); s1Smoke.group.position.set(0.88, 0.95, 0.42); s1.add(s1Smoke.group);

  // Parabolic splashing incandescent burning oil droplets arcing from water -> hull & armor!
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
  // SCENE 2: SIEGE — Full 3D Aerial Constantinople City + Open-Water Fleet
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
  for (let i = 0; i < 4; i++) { const fw = createSurfaceFireWall(0.75, 0.46, 370 + i * 13); s2.add(fw.group); s2Fires.push(fw); }
  const s2Sun = new THREE.DirectionalLight(0xffe0b8, 2.1); s2Sun.position.set(-8, 12, 9);
  s2Sun.castShadow = true; s2Sun.shadow.mapSize.set(1024, 1024);
  s2.add(s2Sun, new THREE.HemisphereLight(0x98bdd9, 0x261d14, 1.0));

  // =========================================================================
  // SCENE 3: SIPHON — Unified Haldon & Byrne 3D Cutaway Engine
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
  // SCENE 4: SECRET — 3-Tier Vaulted Byzantine Stone Workshop Tower
  // =========================================================================
  const s4 = new THREE.Group(); scene.add(s4);
  const s4Tower = createSecretVaultTower3D(mats); s4.add(s4Tower.group);
  const s4Dust = createAmbientParticles(38, 0xe89b4a, 505, [2.8, 5.4, 1.0]); s4Dust.group.position.set(0, -1.6, 0.45); s4.add(s4Dust.group);
  s4.add(new THREE.HemisphereLight(0x8ba2bd, 0x1e1510, 0.85));

  // =========================================================================
  // SCENE 5: CHEM LAB — Full 3D Forensics Room + 4 Glass/Brass Vessels
  // =========================================================================
  const s5 = new THREE.Group(); scene.add(s5);
  const s5Lab = createForensicsLabDiorama3D(mats); s5.add(s5Lab.group);
  const s5Vapor = createAmbientParticles(26, 0xd8ecf5, 616, [0.48, 0.88, 0.32]); s5Vapor.group.position.set(0.88, -0.45, 0.62); s5.add(s5Vapor.group);
  const s5Key = new THREE.DirectionalLight(0xfff2e0, 1.65); s5Key.position.set(2, 5, 5); s5Key.castShadow = true;
  const s5Lamp = new THREE.PointLight(0xffcf88, 12, 8, 1.2); s5Lamp.position.set(0, 1.35, 0.1);
  const s5Cool = new THREE.PointLight(0x5ba4cf, 8, 9, 1.2); s5Cool.position.set(-2.4, 1.4, 2.0);
  s5.add(s5Key, s5Lamp, s5Cool, new THREE.HemisphereLight(0xaad0e6, 0x1a1512, 0.85));

  // =========================================================================
  // SCENE 6: LOST 1204 — Golden-Hour Ruined Marble Colonnade + Burning Scroll
  // =========================================================================
  const s6 = new THREE.Group(); scene.add(s6);
  s6.add(createSkyDome(0x1f191a, 0x6b4532, 0xe09552, new THREE.Vector3(-0.45, 0.22, -0.85), 0xffd092));
  const s6Ruin = createByzantineRuinDiorama3D(mats); s6.add(s6Ruin.group);
  const s6Embers = createAmbientParticles(96, 0xff7b24, 720, [2.5, 2.6, 0.8]); s6Embers.group.position.set(0.15, -0.65, 0.45); s6.add(s6Embers.group);
  const s6Dust = createAmbientParticles(40, 0xf4d06f, 755, [4.6, 4.0, 1.6]); s6Dust.group.position.set(0, 0.4, -0.6); s6.add(s6Dust.group);
  const s6Sun = new THREE.DirectionalLight(0xffb874, 2.1); s6Sun.position.set(-5, 5, 5); s6Sun.castShadow = true;
  s6.add(s6Sun, new THREE.HemisphereLight(0x9c7c66, 0x1c1410, 0.82));

  // =========================================================================
  // SCENE 7: MODERN — Dual-Lit 3D Museum Comparison (674 AD vs 1944 WWII)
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

  function renderScene(idx, t, dur, camera) {
    for (let i = 0; i < roots.length; i++) roots[i].visible = i === idx;
    const u = clamp(t / Math.max(0.01, dur));

    if (idx === 0) {
      scene.background = new THREE.Color('#0c1724');
      scene.fog = new THREE.FogExp2(0x28242e, 0.018);
      s0Dromon.update(t);
      s0Enemy.group.position.y = 0.04 + Math.sin(t * 2.1 + 1.1) * 0.04;
      s0Enemy.group.rotation.z = Math.sin(t * 1.7 + 0.8) * 0.022;
      const jp = smoothstep(0.06, 0.45, t);
      s0Jet.update(t, jp * 0.96);
      s0WaterFire.update(t, 0.56 + 0.36 * smoothstep(0.35, 1.3, t), lerp(0.85, 1.25, easeOut(u)));
      s0Embers.update(t, 0.85);
      s0FireL.intensity = 14 + Math.sin(t * 19) * 3;
      s0Dromon.muzzleNode.getWorldPosition(tmpFire); tmpImp.set(1.98, 0, 0.12);
      const pull = easeInOut(smoothstep(0.08, 0.65, u));
      camera.fov = lerp(42, 40, pull); camera.updateProjectionMatrix();
      camera.position.set(lerp(0.65, 0.15, pull) + Math.sin(t * 0.4) * 0.08, lerp(1.55, 2.35, pull), lerp(7.4, 9.8, pull));
      camera.lookAt(lerp(0.55, 0.25, pull), lerp(0.52, 0.88, pull), 0);
      s0Ocean.update(t, camera, tmpFire, tmpImp, jp * 0.42, 1.0);
    } else if (idx === 1) {
      scene.background = new THREE.Color('#0c1a26');
      scene.fog = new THREE.FogExp2(0x0d1f2e, 0.018);

      const pour = smoothstep(0.55, 1.30, t) * (1 - smoothstep(5.8, 6.6, t));
      s1Rig.bucketPivot.rotation.z = lerp(0.08, -0.82, pour);
      s1Rig.group.updateMatrixWorld(true);
      s1Rig.bucketLipNode.getWorldPosition(tmpLip);

      // Continuous glossy curved water stream + splash crown + ripple rings
      s1WaterStream.update(t, tmpLip, s1ImpactPt, pour);

      // Parabolic burning oil droplets splashing FROM water impact ONTO hull & bronze klivanion armor!
      const splashActive = smoothstep(1.3, 2.1, t) * (1 - smoothstep(6.2, 7.2, t));
      for (let i = 0; i < s1OilSplash.length; i++) {
        const d = s1OilSplash[i];
        d.sp.visible = splashActive > 0.04;
        if (d.sp.visible) {
          const cyc = (t * d.speed + d.phase) % 1.0;
          const sx = lerp(s1ImpactPt.x, d.tx, cyc);
          const sy = lerp(s1ImpactPt.y + 0.04, d.ty, cyc) + Math.sin(cyc * Math.PI) * d.arcH;
          const sz = lerp(s1ImpactPt.z, d.tz, cyc);
          d.sp.position.set(sx, sy, sz);
          const sc = d.size * (1.25 - cyc * 0.45);
          d.sp.scale.set(sc * 1.35, sc * 0.95, 1);
          d.sm.opacity = Math.sin(cyc * Math.PI) * 0.95 * splashActive;
        }
      }

      // Gently swaying multi-blade underwater kelp fronds
      for (let i = 0; i < s1Rig.kelps.length; i++) {
        s1Rig.kelps[i].rotation.z = Math.sin(t * 1.45 + i * 0.9) * 0.14;
      }

      const spread = smoothstep(1.3, 7.8, t);
      const hullIgnite = smoothstep(2.0, 4.2, t);
      const armorIgnite = smoothstep(2.8, 5.6, t);

      // Opaque charred glowing ember patches clinging tight to hull & bronze scales!
      for (let i = 0; i < s1Rig.oilDrips.length; i++) {
        const dr = s1Rig.oilDrips[i];
        const ig = i < 2 ? hullIgnite : armorIgnite;
        dr.mesh.visible = ig > 0.08;
        dr.mat.emissiveIntensity = ig * (1.7 + 0.6 * Math.sin(t * 19 + i * 2.1));
        const sc = lerp(0.15, 1.05, ig);
        dr.mesh.scale.set(dr.baseRx * sc, dr.baseRy * sc, 0.018 * sc);
      }

      s1Cutaway.update(t, new THREE.Vector3(lerp(-0.34, 0.35, spread), 0.05, 0.16), 0.58 + spread * 0.55);
      s1Oil.update(t, lerp(0.24, 0.94, easeOut(spread)), pour);
      s1FireWater.update(t, lerp(0.62, 0.96, spread), lerp(0.72, 1.32, easeOut(spread)));
      s1FireHull.update(t, hullIgnite * 0.94, lerp(0.68, 1.08, hullIgnite));
      s1FireArmor.update(t, armorIgnite * 0.98, lerp(0.62, 1.06, armorIgnite));
      s1FirePauldron.update(t, smoothstep(3.4, 6.2, t) * 0.88, 1.0);
      s1Smoke.update(t, Math.max(hullIgnite * 0.55, armorIgnite * 0.95));
      s1Bubbles.update(t, 0.72);

      s1FireL.intensity = 10 + spread * 4 + Math.sin(t * 17) * 1.6;
      s1ArmorFireL.intensity = armorIgnite * (16 + Math.sin(t * 21) * 3.2);

      camera.fov = 39; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.18, 0.30, easeInOut(u)), lerp(0.52, 0.40, u), lerp(8.75, 7.95, u));
      camera.lookAt(lerp(0.08, 0.36, u), 0.18, 0);
    } else if (idx === 2) {
      scene.background = new THREE.Color('#132838');
      scene.fog = new THREE.FogExp2(0x1a3345, 0.015);
      const fireOn = smoothstep(0.24, 0.44, u), push = smoothstep(0.32, 0.88, u);
      for (let i = 0; i < s2Dromons.length; i++) {
        const d = s2Dromons[i];
        d.sh.group.position.set(d.base[0] + lerp(0, 0.65, smoothstep(0.08, 0.55, u)), 0.02 + Math.sin(t * 2.2 + i) * 0.02, d.base[1]);
        d.sh.group.rotation.y = 0.25;
        d.jet.update(t + i * 0.18, fireOn * (0.82 + 0.15 * Math.sin(t * 11 + i)));
      }
      for (let i = 0; i < s2Enemies.length; i++) {
        const e = s2Enemies[i];
        const adv = smoothstep(0.0, 0.34, u) * -0.45;
        const ret = push * (0.85 + (e.idx % 3) * 0.25);
        e.sh.group.position.set(e.base[0] + adv + ret, 0.02 + Math.sin(t * 1.9 + i) * 0.02, e.base[1] + push * 0.35);
        e.sh.group.rotation.y = lerp(Math.PI * 0.9, -0.25 + (i % 2) * 0.35, smoothstep(0.35, 0.65, u));
      }
      for (let i = 0; i < s2Fires.length; i++) { s2Fires[i].group.position.set(2.15 + (i % 2) * 0.9, 0.06, 0.85 + i * 1.05); s2Fires[i].update(t, fireOn * 0.88, 0.95); }
      const ang = lerp(-0.22, 0.18, easeInOut(u));
      camera.fov = lerp(40, 36, smoothstep(0.65, 1.0, u)); camera.updateProjectionMatrix();
      camera.position.set(Math.sin(ang) * 4.5 + 1.2, lerp(8.8, 7.6, u), lerp(11.4, 9.6, u));
      camera.lookAt(0.85, 0.0, 1.25);
      s2Sea.update(t, camera, new THREE.Vector3(1.5, 0.6, 2.5), new THREE.Vector3(2.8, 0.0, 2.5), fireOn * 0.34, 0.45);
    } else if (idx === 3) {
      scene.background = new THREE.Color('#110e0c');
      scene.fog = new THREE.FogExp2(0x110e0c, 0.018);
      const sf = smoothstep(0.05, 0.24, u), sp = smoothstep(0.26, 0.46, u), spi = smoothstep(0.45, 0.68, u), sfi = smoothstep(0.64, 0.78, u);
      s3Eng.updateEngine(t, { furnace: sf, pump: sp, pipe: spi, fire: sfi });
      s3Glow.update(t, 0.65 + sf * 0.85);
      s3Jet.update(t, sfi);
      s3HeatL.intensity = 8 + sf * 6 + Math.sin(t * 14) * 1.2;
      s3MuzL.intensity = 3 + sfi * 14 + Math.sin(t * 18) * 2.0;
      let cx, cy, cz;
      if (u < 0.28) { const k = easeInOut(u / 0.28); cx = lerp(-1.72, -1.42, k); cy = -0.14; cz = lerp(6.15, 5.85, k); }
      else if (u < 0.58) { const k = easeInOut((u - 0.28) / 0.30); cx = lerp(-1.42, 0.10, k); cy = lerp(-0.14, -0.05, k); cz = lerp(5.85, 6.05, k); }
      else { const k = easeInOut((u - 0.58) / 0.42); cx = lerp(0.10, 2.25, k); cy = lerp(-0.05, 0.62, k); cz = lerp(6.05, 6.85, k); }
      camera.fov = 36; camera.updateProjectionMatrix();
      camera.position.set(cx, cy, cz); camera.lookAt(cx * 0.94, cy, 0);
    } else if (idx === 4) {
      scene.background = new THREE.Color('#120e0b');
      scene.fog = new THREE.FogExp2(0x120e0b, 0.025);
      for (let i = 0; i < 3; i++) {
        const foc = 1.0 - clamp(Math.abs(u * 2.1 - i) * 0.7);
        s4Tower.lights[i].intensity = 4.2 + foc * 4.5;
        s4Tower.locks[i].shackle.position.y = lerp(0.17, 0.11, smoothstep(0.12 + i * 0.18, 0.20 + i * 0.18, u));
      }
      s4Dust.update(t, 0.72);
      const pull = smoothstep(0.55, 1.0, u);
      const tY = lerp(1.75, -1.65, easeInOut(smoothstep(0.0, 0.55, u))) * (1 - pull);
      camera.fov = 37; camera.updateProjectionMatrix();
      camera.position.set(lerp(0.15, 0.0, u), tY + 0.12, lerp(4.8, 9.4, pull)); camera.lookAt(0, tY, 0);
    } else if (idx === 5) {
      scene.background = new THREE.Color('#141210');
      scene.fog = new THREE.FogExp2(0x141210, 0.022);
      s5Lab.drop.position.y = 0.12 + Math.sin(t * 2.2) * 0.05; s5Lab.drop.rotation.y = t * 0.75;
      s5Lab.ringA.position.y = s5Lab.drop.position.y; s5Lab.ringB.position.y = s5Lab.drop.position.y;
      s5Lab.ringA.rotation.set(t * 0.8, t * 0.6, 0); s5Lab.ringB.rotation.set(-t * 0.5, t * 0.9, 0.5);
      s5Vapor.update(t, 0.68);
      camera.fov = 40; camera.updateProjectionMatrix();
      camera.position.set(Math.sin(lerp(-0.20, 0.20, u)) * 6.8, lerp(0.92, 0.58, u), lerp(7.85, 7.15, u));
      camera.lookAt(0, -0.35, 0);
    } else if (idx === 6) {
      scene.background = new THREE.Color('#231812');
      scene.fog = new THREE.FogExp2(0x281b12, 0.022);
      const burn = smoothstep(0.30, 0.98, u) * 0.72;
      s6Ruin.scrollMat.uniforms.uBurn.value = burn; s6Ruin.scrollMat.uniforms.uTime.value = t;
      s6Embers.update(t, 0.3 + burn * 1.15); s6Dust.update(t, 0.68);
      const brk = easeOut(smoothstep(0.24, 0.62, u));
      for (let i = 0; i < s6Ruin.shards.length; i++) {
        const s = s6Ruin.shards[i]; s.mesh.visible = brk > 0.02;
        s.mesh.position.set(s.vx * brk, 0.68 + s.vy * brk - brk * brk * 0.45, 0.25 + s.vz * brk);
        s.mesh.rotation.set(t * s.spin, t * s.spin * 0.7, 0);
      }
      camera.fov = 37; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.25, 0.22, u), lerp(0.45, 0.62, u), lerp(6.25, 6.85, u));
      camera.lookAt(0, 0.0, 0);
    } else if (idx === 7) {
      scene.background = new THREE.Color('#110e0c');
      scene.fog = new THREE.FogExp2(0x110e0c, 0.02);
      const ig = smoothstep(0.18, 0.42, u);
      s7JetTop.update(t, ig); s7JetBot.update(t + 0.35, ig);
      s7Warm.intensity = 10 + ig * 6 + Math.sin(t * 17) * 1.5;
      s7Cool.intensity = 9 + Math.sin(t * 6) * 0.8;
      camera.fov = 39; camera.updateProjectionMatrix();
      camera.position.set(lerp(-0.18, 0.18, easeInOut(u)), lerp(0.12, 0.02, u), lerp(9.4, 9.8, u));
      camera.lookAt(0.0, 0.0, 0.0);
    }
  }

  return { renderScene, box3Pass };
}
