import * as THREE from 'three';
import { sh, beveledBox, hash, lerp } from './pbr.js';
import { createFeatheredVWake, makeRadialTex } from './shaders.js';

function addRivetRing(parent, radius, count, rSize, mat, axis = 'x', pos = 0) {
  const g = new THREE.SphereGeometry(rSize, 8, 6);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const m = new THREE.Mesh(g, mat);
    if (axis === 'x') m.position.set(pos, Math.cos(a) * radius, Math.sin(a) * radius);
    else if (axis === 'y') m.position.set(Math.cos(a) * radius, pos, Math.sin(a) * radius);
    else m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, pos);
    parent.add(m);
  }
}

// ---------------------------------------------------------------------------
// 1. Sculpted Multi-Part Gilded-Bronze Byzantine Dragon Head + muzzleNode
// ---------------------------------------------------------------------------
export function createDragonHead3D(mats, scale = 1.0) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const flange = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.095, 22), mats.bronze));
  flange.rotation.z = Math.PI / 2; flange.position.x = 0.02; root.add(flange);
  addRivetRing(root, 0.145, 12, 0.015, mats.gildedBronze, 'x', 0.068);

  for (let i = 0; i < 4; i++) {
    const nx = 0.09 + i * 0.075, nr = lerp(0.142, 0.122, i / 3);
    const seg = sh(new THREE.Mesh(new THREE.CylinderGeometry(nr * 0.94, nr * 1.06, 0.095, 18), mats.gildedBronze));
    seg.rotation.z = Math.PI / 2 - 0.05; seg.position.set(nx, i * 0.012, 0); root.add(seg);
    // Ring scale plates around neck
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + (i % 2) * 0.5;
      const sc = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), mats.bronze);
      sc.scale.set(1.2, 0.55, 0.85);
      sc.position.set(nx, Math.cos(a) * nr + i * 0.012, Math.sin(a) * nr);
      root.add(sc);
    }
    const spine = sh(new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 6), mats.bronze));
    spine.position.set(nx, nr + 0.035 + i * 0.012, 0); spine.rotation.z = 0.55; root.add(spine);
  }

  const skull = sh(new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 16), mats.gildedBronze));
  skull.scale.set(1.26, 0.92, 0.96); skull.position.set(0.42, 0.08, 0); root.add(skull);

  const snoutShape = new THREE.Shape();
  snoutShape.moveTo(0, -0.02); snoutShape.lineTo(0.32, -0.01);
  snoutShape.quadraticCurveTo(0.40, 0.04, 0.36, 0.11);
  snoutShape.quadraticCurveTo(0.24, 0.14, 0.04, 0.13); snoutShape.closePath();
  const snoutGeo = new THREE.ExtrudeGeometry(snoutShape, { depth: 0.19, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.022, bevelSegments: 3 });
  snoutGeo.translate(0, 0, -0.095);
  const snout = sh(new THREE.Mesh(snoutGeo, mats.gildedBronze));
  snout.position.set(0.44, 0.055, 0); root.add(snout);

  for (const side of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 0.17, side * 0.09),
      new THREE.Vector3(0.26, 0.28, side * 0.16),
      new THREE.Vector3(0.06, 0.33, side * 0.20),
    ]);
    root.add(sh(new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.022, 8, false), mats.bronze)));
    const brow = sh(new THREE.Mesh(beveledBox(0.14, 0.042, 0.05, 0.012), mats.bronze));
    brow.position.set(0.50, 0.165, side * 0.115); brow.rotation.z = -0.18; root.add(brow);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffb84c, emissive: 0xe86414, emissiveIntensity: 1.5, roughness: 0.2 }));
    eye.position.set(0.50, 0.125, side * 0.125); root.add(eye);
    const nos = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 12), mats.bronze);
    nos.position.set(0.76, 0.135, side * 0.072); nos.rotation.y = Math.PI * 0.42 * side; root.add(nos);
    const fangU = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.075, 6), mats.brass);
    fangU.position.set(0.73, 0.032, side * 0.068); fangU.rotation.z = Math.PI + 0.12; root.add(fangU);
    const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.058, 6), mats.brass);
    fangL.position.set(0.71, -0.095, side * 0.062); fangL.rotation.z = -0.16; root.add(fangL);
  }

  const jawShape = new THREE.Shape();
  jawShape.moveTo(0, 0); jawShape.lineTo(0.32, -0.03); jawShape.lineTo(0.34, -0.085);
  jawShape.quadraticCurveTo(0.16, -0.13, 0, -0.085); jawShape.closePath();
  const jawGeo = new THREE.ExtrudeGeometry(jawShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 2 });
  jawGeo.translate(0, 0, -0.08);
  const jaw = sh(new THREE.Mesh(jawGeo, mats.gildedBronze));
  jaw.position.set(0.42, -0.03, 0); jaw.rotation.z = -0.20; root.add(jaw);

  const boreOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.28, 16), mats.iron);
  boreOuter.rotation.z = Math.PI / 2; boreOuter.position.set(0.55, 0.02, 0); root.add(boreOuter);
  const boreInner = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 14), mats.boreDark);
  boreInner.rotation.z = Math.PI / 2; boreInner.position.set(0.68, 0.02, 0); root.add(boreInner);

  const muzzleNode = new THREE.Object3D();
  muzzleNode.position.set(0.71, 0.02, 0);
  root.add(muzzleNode);
  return { group: root, muzzleNode };
}

// ---------------------------------------------------------------------------
// 2. Super-Detailed 24-Oar Twin-Mast Byzantine Hero Dromon Warship
// ---------------------------------------------------------------------------
export function createHeroDromon3D(mats) {
  const root = new THREE.Group();

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.15, 0.46);
  hullShape.quadraticCurveTo(-1.68, -0.26, -0.98, -0.36);
  hullShape.lineTo(1.02, -0.36);
  hullShape.quadraticCurveTo(1.68, -0.24, 1.98, 0.42);
  hullShape.lineTo(1.76, 0.48); hullShape.lineTo(1.48, 0.16);
  hullShape.lineTo(-1.66, 0.16); hullShape.lineTo(-1.94, 0.46); hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.78, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.06, bevelSegments: 3 });
  hullGeo.translate(0, 0, -0.39);
  root.add(sh(new THREE.Mesh(hullGeo, mats.oak)));

  for (const side of [-1, 1]) {
    const wale = sh(new THREE.Mesh(beveledBox(3.25, 0.075, 0.065, 0.015), mats.darkOak));
    wale.position.set(-0.08, 0.12, side * 0.49); root.add(wale);
    const wetBand = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 0.032), mats.wetOak);
    wetBand.position.set(-0.08, -0.10, side * 0.495); root.add(wetBand);
    // 10 bronze-rimmed shields lining each gunwale
    for (let i = 0; i < 10; i++) {
      const s = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.026, 14), i % 2 === 0 ? mats.bronze : mats.gildedBronze));
      s.rotation.x = Math.PI / 2; s.position.set(-1.35 + i * 0.24, 0.30, side * 0.49); root.add(s);
    }
  }

  const deck = sh(new THREE.Mesh(beveledBox(3.38, 0.08, 0.86, 0.02), mats.oak));
  deck.position.set(-0.08, 0.19, 0); root.add(deck);

  // Iron-shod bow spur ram above waterline
  const spur = sh(new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.76, 8), mats.iron));
  spur.rotation.z = -Math.PI / 2 + 0.08; spur.position.set(2.05, 0.08, 0); root.add(spur);

  // Raised 2-story Xylokastron forecastle with crenellations & bracing
  const castle = new THREE.Group(); castle.position.set(0.72, 0.23, 0);
  for (const [lx, lz] of [[-0.40, -0.34], [0.40, -0.34], [-0.40, 0.34], [0.40, 0.34]]) {
    const post = sh(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.62, 0.085), mats.darkOak));
    post.position.set(lx, 0.31, lz); castle.add(post);
  }
  const plat = sh(new THREE.Mesh(beveledBox(0.94, 0.08, 0.82, 0.015), mats.oak));
  plat.position.y = 0.62; castle.add(plat);
  for (const side of [-1, 1]) {
    const wall = sh(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.055), mats.oak));
    wall.position.set(0, 0.75, side * 0.39); castle.add(wall);
    for (let m = -1; m <= 1; m++) {
      const mer = sh(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.06), mats.darkOak));
      mer.position.set(m * 0.30, 0.90, side * 0.39); castle.add(mer);
    }
  }
  const frontW = sh(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.80), mats.oak));
  frontW.position.set(0.45, 0.76, 0); castle.add(frontW);
  root.add(castle);

  // Aft gilded stern aplustre & canvas canopy awning
  const sternPost = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.98, 0.38, 0), new THREE.Vector3(-2.22, 0.86, 0), new THREE.Vector3(-1.98, 1.18, 0),
  ]), 12, 0.055, 8, false), mats.gildedBronze));
  root.add(sternPost);
  const awning = sh(new THREE.Mesh(beveledBox(0.86, 0.04, 0.78, 0.01), mats.sail));
  awning.position.set(-1.46, 0.74, 0); awning.rotation.z = 0.08; root.add(awning);
  for (const [ax, az] of [[-1.82, -0.34], [-1.82, 0.34], [-1.12, -0.34], [-1.12, 0.34]]) {
    const p = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.52, 6), mats.darkOak));
    p.position.set(ax, 0.48, az); root.add(p);
  }

  // Twin Masts + Diagonal Lateen Yards + Billowing Sails + Shroud Rigging
  const flags = [];
  for (const [mx, mh, sc, tilt] of [[-0.25, 2.75, 1.0, -0.05], [-1.18, 2.15, 0.72, 0.04]]) {
    const mast = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.044 * sc, 0.068 * sc, mh, 10), mats.darkOak));
    mast.position.set(mx, mh * 0.5 + 0.14, 0); mast.rotation.z = tilt; root.add(mast);
    const yard = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.026 * sc, 0.036 * sc, 2.85 * sc, 8), mats.darkOak));
    yard.position.set(mx + 0.06, mh * 0.74, 0.13); yard.rotation.z = 0.56; root.add(yard);
    const sailGeo = new THREE.PlaneGeometry(1.95 * sc, 1.55 * sc, 16, 12);
    const sp = sailGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const u = (sp.getX(i) / (1.95 * sc)) + 0.5;
      const v = (sp.getY(i) / (1.55 * sc)) + 0.5;
      sp.setXYZ(i, lerp(-0.92, 0.90, u) * lerp(0.55, 1.0, v) * sc, lerp(-0.70, 0.80, v) * sc + u * 0.42 * v * sc, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.30 * sc);
    }
    sailGeo.computeVertexNormals();
    const sMesh = sh(new THREE.Mesh(sailGeo, mats.sail));
    sMesh.position.set(mx - 0.04, mh * 0.58, 0.15); root.add(sMesh);
    // Shroud rigging ropes
    for (const side of [-1, 1]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, mh * 0.78, 4), mats.rope);
      rope.position.set(mx - 0.15, mh * 0.46, side * 0.25);
      rope.rotation.x = side * 0.22; rope.rotation.z = -0.14; root.add(rope);
    }
    const fGeo = new THREE.PlaneGeometry(0.68 * sc, 0.20 * sc, 10, 2); fGeo.translate(0.34 * sc, 0, 0);
    const flag = new THREE.Mesh(fGeo, mats.imperialPurple);
    flag.position.set(mx + 0.06, mh + 0.10, 0); root.add(flag); flags.push(fGeo);
  }

  // 24 Articulated Rowing Oars (12 port + 12 starboard)
  const oars = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(-1.38 + i * 0.23, 0.06, side * 0.48);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.98, 6), mats.oak);
      shaft.position.set(0, -0.34, side * 0.28); shaft.rotation.x = side * 0.68;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.22), mats.darkOak);
      blade.position.set(0, -0.68, side * 0.56); blade.rotation.x = side * 0.68;
      pivot.add(shaft, blade); root.add(pivot);
      oars.push({ pivot, side, idx: i });
    }
  }

  // Riveted bronze prow siphon pipe projecting clear into sculpted dragon head
  const prowPipe = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.88, 16), mats.bronze));
  prowPipe.rotation.z = Math.PI / 2 - 0.06; prowPipe.position.set(1.72, 0.42, 0); root.add(prowPipe);
  const dragon = createDragonHead3D(mats, 0.74);
  dragon.group.position.set(2.08, 0.44, 0); dragon.group.rotation.z = -0.04; root.add(dragon.group);

  // Foam wake hugging waterline
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.0), new THREE.MeshBasicMaterial({
    map: makeRadialTex([[0.0, 'rgba(220,242,250,0.0)'], [0.54, 'rgba(218,238,248,0.68)'], [1.0, 'rgba(140,190,220,0.0)']]),
    transparent: true, opacity: 0.74, depthWrite: false,
  }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(-0.22, -0.015, 0); root.add(wake);

  function update(t) {
    for (let i = 0; i < oars.length; i++) {
      const o = oars[i], ph = t * 2.8 + o.idx * 0.14;
      o.pivot.rotation.y = Math.sin(ph) * 0.28 * o.side;
      o.pivot.rotation.z = Math.cos(ph) * 0.10;
    }
    for (const fg of flags) {
      const p = fg.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 8.0 - t * 6.5) * 0.045 * p.getX(i));
      p.needsUpdate = true;
    }
    root.position.y = 0.05 + Math.sin(t * 1.85) * 0.048;
    root.rotation.z = Math.sin(t * 1.50) * 0.025;
    root.rotation.x = Math.cos(t * 1.25) * 0.016;
  }
  return { group: root, dragon, muzzleNode: dragon.muzzleNode, update };
}

// ---------------------------------------------------------------------------
// 3. Detailed Enemy Siege Galley (for S1 Target)
// ---------------------------------------------------------------------------
export function createEnemyGalley3D(mats) {
  const root = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.72, 0.36); hullShape.quadraticCurveTo(-1.26, -0.24, -0.74, -0.34);
  hullShape.lineTo(0.80, -0.34); hullShape.quadraticCurveTo(1.36, -0.22, 1.68, 0.40);
  hullShape.lineTo(1.48, 0.42); hullShape.lineTo(1.22, 0.14);
  hullShape.lineTo(-1.26, 0.14); hullShape.lineTo(-1.48, 0.38); hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.68, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.05, bevelSegments: 2 });
  hullGeo.translate(0, 0, -0.34);
  root.add(sh(new THREE.Mesh(hullGeo, mats.darkOak)));

  // Masonry deck siege turret
  const turret = sh(new THREE.Mesh(beveledBox(0.65, 0.56, 0.62, 0.02), mats.byzWall));
  turret.position.set(0.32, 0.42, 0); root.add(turret);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const s = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.024, 12), mats.iron));
      s.rotation.x = Math.PI / 2; s.position.set(-0.98 + i * 0.25, 0.22, side * 0.41); root.add(s);
    }
  }
  const mast = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.06, 2.35, 8), mats.darkOak));
  mast.position.set(-0.18, 1.25, 0); root.add(mast);
  const sailGeo = new THREE.PlaneGeometry(1.75, 1.45, 12, 10);
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const u = sp.getX(i) / 1.75 + 0.5, v = sp.getY(i) / 1.45 + 0.5;
    sp.setXYZ(i, lerp(-0.78, 0.76, u) * lerp(0.55, 1.0, v), lerp(-0.65, 0.74, v) + u * 0.35 * v, -Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.28);
  }
  sailGeo.computeVertexNormals();
  const sMesh = sh(new THREE.Mesh(sailGeo, mats.enemySail));
  sMesh.position.set(-0.18, 1.48, -0.05); root.add(sMesh);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.65), new THREE.MeshBasicMaterial({
    map: makeRadialTex([[0.0, 'rgba(220,242,250,0.0)'], [0.55, 'rgba(218,238,248,0.58)'], [1.0, 'rgba(140,190,220,0.0)']]),
    transparent: true, opacity: 0.65, depthWrite: false,
  }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(0, -0.012, 0); root.add(wake);
  const impactNode = new THREE.Object3D(); impactNode.position.set(-0.78, 0.32, 0.28); root.add(impactNode);
  return { group: root, impactNode };
}

// ---------------------------------------------------------------------------
// 4. Distant 3D Constantinople Skyline (Theodosian Sea Walls + Hagia Sophia!)
// ---------------------------------------------------------------------------
export function createConstantinopleSkyline3D(mats) {
  const g = new THREE.Group();
  // Banded brick/limestone sea wall spanning horizon
  const wall = sh(new THREE.Mesh(beveledBox(24, 2.35, 1.4, 0.04), mats.byzWall));
  wall.position.set(0, 1.05, 0); g.add(wall);
  // 7 watchtowers with crenellations & flickering golden torches
  for (let i = -3; i <= 3; i++) {
    const tx = i * 3.4;
    const tw = sh(new THREE.Mesh(beveledBox(1.35, 3.65 + (i % 2 === 0 ? 0.55 : 0), 1.65, 0.04), mats.byzWall));
    tw.position.set(tx, 1.75, 0.2); g.add(tw);
    const cap = sh(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 1.82), mats.stone));
    cap.position.set(tx, 3.68 + (i % 2 === 0 ? 0.55 : 0), 0.2); g.add(cap);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffaa44 }));
    glow.position.set(tx, 3.92 + (i % 2 === 0 ? 0.55 : 0), 1.05); g.add(glow);
  }
  // Monumental Hagia Sophia rising behind the sea wall
  const hs = new THREE.Group(); hs.position.set(0.6, 2.2, -3.6);
  const base = sh(new THREE.Mesh(beveledBox(6.8, 3.2, 5.2, 0.08), mats.byzWall));
  base.position.y = 1.6; hs.add(base);
  const drum = sh(new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 1.25, 24), mats.stone));
  drum.position.y = 3.75; hs.add(drum);
  const dome = sh(new THREE.Mesh(new THREE.SphereGeometry(2.22, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.domeLead));
  dome.position.y = 4.25; dome.scale.y = 0.78; hs.add(dome);
  for (const side of [-1, 1]) {
    const semi = sh(new THREE.Mesh(new THREE.SphereGeometry(1.55, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.domeLead));
    semi.position.set(side * 2.15, 3.2, 0); semi.scale.y = 0.72; hs.add(semi);
  }
  g.add(hs);
  return g;
}

// ---------------------------------------------------------------------------
// 5. Shot 3: Full 3D Aerial Constantinople Peninsula (InstancedMesh 140 Buildings!)
// ---------------------------------------------------------------------------
export function createConstantinoplePeninsula3D(mats) {
  const g = new THREE.Group();

  // Triangular land peninsula occupying upper-left (z < 0.2 OR x < -1.0)
  // Leaving clean open Marmara Sea across lower-right (x > -0.6, z > 0.2)!
  const landShape = new THREE.Shape();
  landShape.moveTo(-7.5, -6.5);
  landShape.lineTo(5.2, -6.5);
  landShape.lineTo(5.0, -3.2);
  landShape.quadraticCurveTo(2.4, -2.5, 0.2, -1.6);
  landShape.quadraticCurveTo(-1.3, -0.5, -2.0, 1.5);
  landShape.quadraticCurveTo(-2.6, 3.2, -3.8, 4.8);
  landShape.lineTo(-7.5, 4.8);
  landShape.closePath();

  const landGeo = new THREE.ExtrudeGeometry(landShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.14, bevelSegments: 2 });
  landGeo.rotateX(Math.PI / 2); // now lies flat in XZ plane, y = 0..-0.42
  const land = sh(new THREE.Mesh(landGeo, mats.moss));
  land.position.y = 0.34; g.add(land);

  // Coastline triple banded Theodosian walls hugging the peninsula edge
  const wallPts = [
    new THREE.Vector3(-3.6, 0.46, 4.2),
    new THREE.Vector3(-2.3, 0.46, 2.2),
    new THREE.Vector3(-1.5, 0.46, 0.2),
    new THREE.Vector3(0.1, 0.46, -1.45),
    new THREE.Vector3(2.4, 0.46, -2.45),
    new THREE.Vector3(4.6, 0.46, -3.0),
  ];
  for (let i = 0; i < wallPts.length - 1; i++) {
    const a = wallPts[i], b = wallPts[i + 1];
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    const wSeg = sh(new THREE.Mesh(new THREE.BoxGeometry(len, 0.48, 0.24), mats.byzWall));
    wSeg.position.copy(a).addScaledVector(d, 0.5);
    wSeg.rotation.y = -Math.atan2(d.z, d.x);
    g.add(wSeg);
  }
  for (const p of wallPts) {
    const tw = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.72, 10), mats.byzWall));
    tw.position.set(p.x, 0.52, p.z); g.add(tw);
  }

  // Centerpiece Hagia Sophia miniature landmark on peninsula
  const hs = new THREE.Group(); hs.position.set(-0.3, 0.36, -3.1);
  const hb = sh(new THREE.Mesh(beveledBox(1.5, 0.75, 1.2, 0.03), mats.byzWall)); hb.position.y = 0.38; hs.add(hb);
  const hd = sh(new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.domeLead));
  hd.position.y = 0.75; hd.scale.y = 0.72; hs.add(hd);
  g.add(hs);

  // Aqueduct of Valens arcade
  for (let i = 0; i < 6; i++) {
    const aq = sh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.14), mats.byzWall));
    aq.position.set(-3.2 + i * 0.36, 0.62, -1.8); g.add(aq);
  }

  // InstancedMesh 140 terracotta-roofed Byzantine city buildings!
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const rGeo = new THREE.ConeGeometry(0.76, 0.42, 4); rGeo.rotateY(Math.PI / 4);
  const bCount = 135;
  const bMesh = sh(new THREE.InstancedMesh(bGeo, mats.plaster, bCount));
  const rMesh = sh(new THREE.InstancedMesh(rGeo, mats.roof, bCount));
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let i = 0; i < 420 && placed < bCount; i++) {
    const x = lerp(-5.8, 3.2, hash(100 + i * 3.7));
    const z = lerp(-5.6, 2.8, hash(200 + i * 7.3));
    // Strictly inside peninsula triangle
    const coastZ = x < -2.0 ? 3.2 : (x < 0.0 ? lerp(1.5, -1.7, (x + 2.0) / 2.0) : lerp(-1.7, -3.1, x / 4.2));
    if (z > coastZ - 0.55) continue;
    if (Math.hypot(x + 0.3, z + 3.1) < 1.25) continue;
    const bw = 0.24 + hash(300 + i) * 0.30;
    const bd = 0.24 + hash(400 + i) * 0.28;
    const bh = 0.22 + hash(500 + i) * 0.42;
    dummy.position.set(x, 0.34 + bh * 0.5, z);
    dummy.rotation.set(0, hash(600 + i) * Math.PI, 0);
    dummy.scale.set(bw, bh, bd); dummy.updateMatrix();
    bMesh.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = 0.34 + bh + 0.14;
    dummy.scale.set(bw * 1.12, 0.65, bd * 1.12); dummy.updateMatrix();
    rMesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  bMesh.count = placed; rMesh.count = placed;
  g.add(bMesh, rMesh);

  // InstancedMesh Cypress/Olive Trees
  const tCount = 55;
  const tMesh = sh(new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.48, 7), mats.foliage, tCount));
  let tp = 0;
  for (let i = 0; i < 160 && tp < tCount; i++) {
    const x = lerp(-5.5, 3.0, hash(700 + i * 5.1));
    const z = lerp(-5.2, 2.5, hash(800 + i * 2.9));
    const coastZ = x < -2.0 ? 3.2 : (x < 0.0 ? lerp(1.5, -1.7, (x + 2.0) / 2.0) : lerp(-1.7, -3.1, x / 4.2));
    if (z > coastZ - 0.38) continue;
    dummy.position.set(x, 0.58, z); dummy.rotation.set(0, i, 0);
    const s = 0.7 + hash(900 + i) * 0.6;
    dummy.scale.set(s, s, s); dummy.updateMatrix();
    tMesh.setMatrixAt(tp++, dummy.matrix);
  }
  tMesh.count = tp; g.add(tMesh);

  return g;
}

export function createMiniWarship3D(mats, isByzantine = true) {
  const root = new THREE.Group();
  const wake = createFeatheredVWake(0.82, 0.38, 0.74);
  wake.rotation.x = -Math.PI / 2; wake.position.set(-0.28, 0.02, 0); root.add(wake);

  const hullSh = new THREE.Shape();
  hullSh.moveTo(-0.30, 0); hullSh.quadraticCurveTo(-0.12, 0.11, 0.16, 0.09);
  hullSh.quadraticCurveTo(0.28, 0.04, 0.34, 0); hullSh.quadraticCurveTo(0.28, -0.04, 0.16, -0.09);
  hullSh.quadraticCurveTo(-0.12, -0.11, -0.30, 0);
  const hullGeo = new THREE.ExtrudeGeometry(hullSh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
  hullGeo.rotateX(-Math.PI / 2);
  root.add(sh(new THREE.Mesh(hullGeo, isByzantine ? mats.oak : mats.darkOak)));

  if (isByzantine) {
    const prow = sh(new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 8), mats.gildedBronze));
    prow.rotation.z = -Math.PI / 2; prow.position.set(0.36, 0.075, 0); root.add(prow);
  }
  const mast = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.32, 6), mats.darkOak));
  mast.position.set(0.02, 0.22, 0); root.add(mast);
  const sShape = new THREE.Shape(); sShape.moveTo(-0.16, 0); sShape.lineTo(0.16, 0); sShape.lineTo(-0.04, 0.26); sShape.closePath();
  const sail = sh(new THREE.Mesh(new THREE.ShapeGeometry(sShape), isByzantine ? mats.sail : mats.enemySail));
  sail.position.set(0.02, 0.14, 0.02); sail.rotation.y = 0.22; root.add(sail);
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const oar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.010, 0.14), mats.rope);
      oar.position.set(i * 0.075, 0.04, side * 0.13); oar.rotation.y = side * 0.35; root.add(oar);
    }
  }
  const prowNode = new THREE.Object3D(); prowNode.position.set(0.41, 0.085, 0); root.add(prowNode);
  return { group: root, prowNode };
}

// ---------------------------------------------------------------------------
// 6. Shot 2: Cinema-Realistic Waterline Cutaway, Clinker Hull, Anatomical
//    Bronze Klivanion Armor, Shield, Clinging Molten Oil Drips & Davit Bucket
// ---------------------------------------------------------------------------
export function createWaterlineAquariumRig3D(mats) {
  const root = new THREE.Group();

  // Distant atmospheric Mediterranean harbor sea & dusk seawall silhouette
  const farSea = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 10),
    new THREE.MeshBasicMaterial({ color: 0x102736, side: THREE.DoubleSide })
  );
  farSea.rotation.x = -Math.PI / 2;
  farSea.position.set(0, -0.05, -7.0);
  root.add(farSea);

  const farWallMat = mats.byzWall.clone();
  farWallMat.color = new THREE.Color(0x8a7d6c);
  farWallMat.roughness = 0.95;
  const farWall = new THREE.Mesh(
    beveledBox(24, 0.78, 0.6, 0.03),
    farWallMat
  );
  farWall.position.set(0, 0.28, -11.5);
  root.add(farWall);
  for (let i = -4; i <= 4; i++) {
    const tw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.25 + (i % 2 === 0 ? 0.28 : 0), 0.75), farWallMat);
    tw.position.set(i * 2.8, 0.46, -11.4);
    root.add(tw);
  }

  // Sandy seafloor + WATERTIGHT jagged mossy volcanic boulders (continuous 3D trig displacement!)
  const floor = sh(new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.35, 4.4), mats.sand));
  floor.position.set(0, -2.38, -0.4);
  root.add(floor);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2c3c40, roughness: 0.94, metalness: 0.04 });
  for (let i = 0; i < 9; i++) {
    const rGeo = new THREE.SphereGeometry(0.28 + hash(i * 3.1) * 0.20, 14, 10);
    const rp = rGeo.attributes.position;
    for (let v = 0; v < rp.count; v++) {
      const vx = rp.getX(v), vy = rp.getY(v), vz = rp.getZ(v);
      const disp = 0.84 + 0.22 * Math.sin(vx * 7.5 + i * 2.1) * Math.cos(vz * 6.8 - i * 1.4) + 0.10 * Math.sin(vy * 9.0 + vx * 5.0);
      rp.setXYZ(v, vx * disp * 1.32, vy * disp * 0.58, vz * disp);
    }
    rGeo.computeVertexNormals();
    const rk = sh(new THREE.Mesh(rGeo, rockMat));
    rk.position.set(-2.65 + i * 0.62, -2.18, -0.95 + (i % 3) * 0.50);
    rk.rotation.y = hash(i * 11) * Math.PI;
    root.add(rk);
  }

  // Multi-blade curved swaying 3D kelp fronds (zero straight teal sticks!)
  const kelpMat = new THREE.MeshStandardMaterial({ color: 0x244a3b, roughness: 0.88, side: THREE.DoubleSide });
  const kelps = [];
  for (let i = 0; i < 7; i++) {
    const kGroup = new THREE.Group();
    const kx = -2.55 + i * 0.52;
    const kz = -1.15 + (i % 2) * 0.55;
    kGroup.position.set(kx, -2.20, kz);
    for (let b = 0; b < 3; b++) {
      const bh = 1.05 + hash(i * 13 + b * 7) * 0.75;
      const bGeo = new THREE.PlaneGeometry(0.11, bh, 2, 12);
      bGeo.translate(0, bh * 0.5, 0);
      const bp = bGeo.attributes.position;
      for (let v = 0; v < bp.count; v++) {
        const y = bp.getY(v), u = y / bh;
        const taper = Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.88);
        const edgeX = bp.getX(v) * (0.28 + taper * 0.95);
        const curlX = Math.sin(u * 4.5 + b) * 0.14 * u;
        const curlZ = Math.cos(u * 3.8 + b) * 0.08 * u;
        bp.setXYZ(v, edgeX + curlX, y, curlZ);
      }
      bGeo.computeVertexNormals();
      const blade = new THREE.Mesh(bGeo, kelpMat);
      blade.rotation.y = b * 1.1 + i * 0.5;
      blade.position.set((b - 1) * 0.05, 0, (b - 1) * 0.03);
      kGroup.add(blade);
    }
    root.add(kGroup);
    kelps.push(kGroup);
  }

  // Right Ship Hull: Curved Overlapping Clinker Oak Strakes (y = -2.15 .. +1.76)
  const hullG = new THREE.Group();
  hullG.position.set(1.42, 0, -0.05);

  const hullCoreLow = sh(new THREE.Mesh(beveledBox(1.88, 2.15, 0.44, 0.025), mats.wetOak));
  hullCoreLow.position.y = -1.08;
  hullG.add(hullCoreLow);

  const hullCoreUp = sh(new THREE.Mesh(beveledBox(1.92, 1.72, 0.46, 0.025), mats.oak));
  hullCoreUp.position.y = 0.86;
  hullG.add(hullCoreUp);

  // 10 overlapping clinker oak strake planks creating real horizontal shadow grooves
  for (let i = 0; i < 10; i++) {
    const py = -1.92 + i * 0.38;
    const isWet = py < 0.05;
    const plank = sh(new THREE.Mesh(beveledBox(1.96, 0.36, 0.09, 0.015), isWet ? mats.wetOak : (i % 2 === 0 ? mats.oak : mats.darkOak)));
    plank.position.set(0, py, 0.24);
    plank.rotation.x = 0.055; // classic clinker lap angle
    hullG.add(plank);
  }
  // Vertical hull structural timber knee posts & iron bolt plates
  for (const px of [-0.90, 0.90]) {
    const post = sh(new THREE.Mesh(beveledBox(0.11, 3.85, 0.14, 0.015), mats.darkOak));
    post.position.set(px, -0.18, 0.28);
    hullG.add(post);
  }
  // Top carved bulwark gunwale rail + mooring cleat + coiled rope
  const rail = sh(new THREE.Mesh(beveledBox(2.04, 0.16, 0.64, 0.025), mats.darkOak));
  rail.position.y = 1.76;
  hullG.add(rail);
  const cleat = sh(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.09), mats.iron));
  cleat.position.set(-0.62, 1.88, 0.18);
  hullG.add(cleat);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 18), mats.rope);
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-0.62, 1.86, -0.05);
  hullG.add(coil);

  // Subtle green-brown mossy waterline algae band right below y = 0
  const algaeBand = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 0.36),
    new THREE.MeshBasicMaterial({ color: 0x2a4534, transparent: true, opacity: 0.44, depthWrite: false })
  );
  algaeBand.position.set(0, -0.20, 0.295);
  hullG.add(algaeBand);

  // Natural clustered barnacle & mussel colonies hugging the waterline (NOT uniform polka dots!)
  const musselMat = new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.55, metalness: 0.18 });
  const clusterCenters = [[-0.68, -0.16], [-0.35, -0.28], [0.12, -0.18], [0.55, -0.34], [-0.52, -0.68], [0.28, -0.62]];
  for (let c = 0; c < clusterCenters.length; c++) {
    const [cx, cy] = clusterCenters[c];
    for (let m = 0; m < 6; m++) {
      const mx = cx + (hash(c * 17 + m * 3.1) - 0.5) * 0.22;
      const my = cy + (hash(c * 23 + m * 5.7) - 0.5) * 0.16;
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.026 + hash(c * 9 + m) * 0.024, 0), m % 2 === 0 ? mats.barnacle : musselMat);
      b.scale.set(1.0, 0.9, 0.55);
      b.position.set(mx, my, 0.295);
      hullG.add(b);
    }
  }

  // Anatomically Sculpted V-Tapered Byzantine Klivanion Lamellar Bronze Armor!
  const armor = new THREE.Group();
  armor.position.set(-0.34, 0.94, 0.36);

  // Wooden rack mount peg & heavy leather suspension strap
  const peg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.22, 10), mats.darkOak));
  peg.rotation.x = Math.PI / 2;
  peg.position.set(0, 0.56, -0.06);
  armor.add(peg);
  const yoke = sh(new THREE.Mesh(beveledBox(0.54, 0.08, 0.12, 0.02), mats.leather));
  yoke.position.set(0, 0.44, -0.01);
  armor.add(yoke);

  // V-tapered anatomical torso backing (narrow waist -> broad chest!)
  const torsoPts = [
    new THREE.Vector2(0.00, -0.34),
    new THREE.Vector2(0.22, -0.32),
    new THREE.Vector2(0.20, -0.10),
    new THREE.Vector2(0.26,  0.14),
    new THREE.Vector2(0.30,  0.34),
    new THREE.Vector2(0.22,  0.42),
    new THREE.Vector2(0.11,  0.44),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 24, -Math.PI * 0.5, Math.PI);
  const torso = sh(new THREE.Mesh(torsoGeo, mats.leather));
  torso.scale.set(1.05, 1.0, 0.62);
  armor.add(torso);

  // 7 curved overlapping lamellar bronze scale rows following anatomical chest taper
  const rowWidths = [0.295, 0.282, 0.258, 0.228, 0.214, 0.220, 0.232];
  for (let row = 0; row < 7; row++) {
    const ry = 0.31 - row * 0.095;
    const rad = rowWidths[row];
    const scaleCount = row <= 2 ? 10 : 8;
    for (let s = 0; s < scaleCount; s++) {
      const a = lerp(-1.12, 1.12, s / (scaleCount - 1));
      const plateMat = (row + s) % 2 === 0 ? mats.gildedBronze : mats.bronze;
      const pl = sh(new THREE.Mesh(beveledBox(0.068, 0.098, 0.022, 0.007, 1), plateMat));
      pl.position.set(Math.sin(a) * rad * 1.04, ry, Math.cos(a) * rad * 0.64);
      pl.rotation.y = a;
      pl.rotation.x = -0.10;
      armor.add(pl);
    }
    // Thin crimson leather lacing cord across each row seam
    const lace = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.03, 0.008, 6, 18, Math.PI * 0.72), mats.crimsonWax);
    lace.rotation.x = Math.PI / 2;
    lace.rotation.z = -Math.PI * 0.86;
    lace.scale.y = 0.64;
    lace.position.set(0, ry - 0.042, 0);
    armor.add(lace);
  }

  // Gorget neck guard collar
  const gorget = sh(new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 8, 22, Math.PI), mats.gildedBronze));
  gorget.rotation.x = Math.PI / 2 + 0.18;
  gorget.position.set(0, 0.43, 0.02);
  armor.add(gorget);

  // 3-lame layered curved bronze shoulder pauldrons
  for (const side of [-1, 1]) {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * 0.28, 0.34, 0.02);
    pGroup.rotation.z = -side * 0.42;
    for (let l = 0; l < 3; l++) {
      const lame = sh(new THREE.Mesh(new THREE.SphereGeometry(0.135 + l * 0.014, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), l === 0 ? mats.gildedBronze : mats.bronze));
      lame.position.set(side * l * 0.038, -l * 0.045, 0);
      lame.rotation.z = -side * l * 0.18;
      lame.scale.set(0.95, 0.78, 0.90);
      pGroup.add(lame);
    }
    armor.add(pGroup);
  }

  // Waist leather belt + gilded bronze buckle + layered pteruges skirt strips
  const belt = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.235, 0.068, 20, 1, false, -Math.PI * 0.52, Math.PI * 1.04), mats.leather));
  belt.scale.set(1.04, 1.0, 0.65);
  belt.position.y = -0.26;
  armor.add(belt);
  const buckle = sh(new THREE.Mesh(beveledBox(0.085, 0.078, 0.028, 0.008), mats.gildedBronze));
  buckle.position.set(0, -0.26, 0.16);
  armor.add(buckle);

  for (let p = -3.5; p <= 3.5; p += 1) {
    const ang = p * 0.26;
    const strip = sh(new THREE.Mesh(beveledBox(0.056, 0.22, 0.020, 0.005, 1), Math.round(p) % 2 === 0 ? mats.leather : mats.crimsonWax));
    strip.position.set(Math.sin(ang) * 0.22, -0.40, Math.cos(ang) * 0.14);
    strip.rotation.y = ang;
    strip.rotation.x = 0.08;
    armor.add(strip);
  }
  hullG.add(armor);

  // Full Visible Byzantine Round Wooden Shield angled cleanly toward camera!
  const shd = new THREE.Group();
  shd.position.set(0.32, 0.68, 0.42);
  shd.rotation.y = -0.48;
  const sDisc = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.042, 28), mats.darkOak));
  sDisc.rotation.x = Math.PI / 2;
  shd.add(sDisc);
  shd.add(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.026, 10, 30), mats.bronze));
  // Painted crimson Byzantine cross emblem on shield face
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.56, 0.048), mats.crimsonWax);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.048), mats.crimsonWax);
  shd.add(crossV, crossH);
  const boss = sh(new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), mats.gildedBronze));
  boss.scale.z = 0.55; boss.position.z = 0.025;
  shd.add(boss);
  hullG.add(shd);

  // Opaque Dark-Charred Glowing Ember Patches clinging tight to hull & bronze scales
  const oilDrips = [];
  const dripMat = new THREE.MeshStandardMaterial({
    color: 0x1a0b05, emissive: 0xff4808, emissiveIntensity: 0.0,
    roughness: 0.82, metalness: 0.08, transparent: false,
  });
  const dripCoords = [
    [-0.82, 0.22, 0.295, 0.036, 0.048],
    [-0.64, 0.44, 0.295, 0.032, 0.044],
    [-0.48, 0.86, 0.505, 0.030, 0.040],
    [-0.36, 0.98, 0.515, 0.032, 0.038],
    [-0.24, 1.08, 0.520, 0.028, 0.036],
    [-0.56, 1.22, 0.440, 0.032, 0.034],
    [-0.42, 0.72, 0.495, 0.030, 0.042],
    [ 0.10, 0.66, 0.470, 0.028, 0.038],
  ];
  for (let i = 0; i < dripCoords.length; i++) {
    const [dx, dy, dz, rx, ry] = dripCoords[i];
    const dm = dripMat.clone();
    const dGeo = new THREE.SphereGeometry(1, 10, 8);
    const dp = dGeo.attributes.position;
    for (let v = 0; v < dp.count; v++) {
      const vx = dp.getX(v), vy = dp.getY(v), vz = dp.getZ(v);
      const disp = 0.78 + 0.26 * Math.sin(vx * 5.2 + i * 1.9) * Math.cos(vy * 6.1 - i * 1.3) + 0.14 * Math.sin(vz * 7.4 + vx * 4.3);
      dp.setXYZ(v, vx * disp, vy * disp, vz * disp);
    }
    dGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(dGeo, dm);
    mesh.position.set(dx, dy, dz);
    mesh.scale.set(rx, ry, 0.018);
    mesh.visible = false;
    hullG.add(mesh);
    oilDrips.push({ mesh, mat: dm, baseRx: rx, baseRy: ry, idx: i });
  }

  root.add(hullG);

  // Grounded Left Timber Davit Boom + Pulley + Rope meeting iron bail apex + Staved Oak Bucket
  const dCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.65, -2.20, 0.08), new THREE.Vector3(-2.55, 1.35, 0.08),
    new THREE.Vector3(-1.90, 2.04, 0.12), new THREE.Vector3(-1.04, 2.14, 0.14),
  ]);
  root.add(sh(new THREE.Mesh(new THREE.TubeGeometry(dCurve, 22, 0.08, 10, false), mats.darkOak)));
  const brace = sh(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.09), mats.oak));
  brace.position.set(-2.05, 1.56, 0.10); brace.rotation.z = 0.66; root.add(brace);
  const pulley = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.045, 14), mats.iron));
  pulley.rotation.x = Math.PI / 2; pulley.position.set(-1.04, 2.06, 0.14); root.add(pulley);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), mats.rope);
  rope.position.set(-1.04, 1.84, 0.14); root.add(rope);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(-1.04, 1.46, 0.14);
  bucketPivot.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.44, 18, 1, true), mats.oak)));
  const bBot = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 18), mats.darkOak));
  bBot.position.y = -0.20; bucketPivot.add(bBot);
  for (const [hy, hr] of [[0.15, 0.268], [-0.11, 0.225]]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.016, 8, 24), mats.iron);
    hoop.rotation.x = Math.PI / 2; hoop.position.y = hy; bucketPivot.add(hoop);
  }
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.014, 6, 18, Math.PI), mats.iron);
  bail.position.y = 0.18; bucketPivot.add(bail);
  const wDisc = new THREE.Mesh(new THREE.CircleGeometry(0.245, 18), mats.waterDisc);
  wDisc.rotation.x = -Math.PI / 2; wDisc.position.y = 0.11; bucketPivot.add(wDisc);
  const bucketLipNode = new THREE.Object3D();
  bucketLipNode.position.set(0.25, 0.18, 0);
  bucketPivot.add(bucketLipNode);
  root.add(bucketPivot);

  return { group: root, bucketPivot, bucketLipNode, kelps, oilDrips };
}
