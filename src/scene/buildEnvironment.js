import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addRounded(parent, w, h, d, r, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addContactShadow(parent, w, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI * 0.5;
  m.position.set(x, y, z);
  parent.add(m);
}

// Subdivided organic lawn strip with continuous world-space UVs (zero tile seams between strips),
// subtle Normiepedia §7 terrain micro-undulation (1.5-3.2 cm, flattened along hardscape edges),
// and restrained sunlit/shaded grass tonal modulation via vertex colors.
function addLawnStrip(parent, x1, x2, z1, z2, mat, ownedGeos) {
  const w = x2 - x1;
  const d = z2 - z1;
  const cx = (x1 + x2) * 0.5;
  const cz = (z1 + z2) * 0.5;
  const segX = Math.max(4, Math.min(28, Math.round(w * 1.1)));
  const segZ = Math.max(4, Math.min(24, Math.round(d * 1.1)));

  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx;
    const wz = pos.getZ(i) + cz;

    // Continuous world-space UVs (~2.2 m per scan tile) so adjacent strips blend seamlessly
    uv.setXY(i, wx / 2.2, wz / 2.2);

    // Flatten strictly under driveway, entry stepping path, pool deck, pool rim, villa footprint & plot edge
    const nearDriveway = wx < -6.7 && wz > -6.8;
    const nearEntryWalk = wx > -6.0 && wx < -3.2 && wz > -1.2;
    const nearDeckOrPool = wx > -3.1 && wx < 10.1 && wz > -1.1 && wz < 8.4;
    const nearVilla = wx > -6.9 && wx < 6.0 && wz > -8.1 && wz < -0.5;
    const edgeDist = Math.min(Math.abs(wx - x1), Math.abs(x2 - wx), Math.abs(wz - z1), Math.abs(z2 - wz));
    const edgeFade = THREE.MathUtils.clamp(edgeDist / 0.85, 0, 1);

    const wave =
      Math.sin(wx * 0.48 + wz * 0.31) * 0.014 +
      Math.cos(wx * 0.92 - wz * 0.67) * 0.008 +
      Math.sin(wx * 0.22 - wz * 0.27) * 0.01;
    const yOff = (nearDriveway || nearEntryWalk || nearDeckOrPool || nearVilla) ? 0 : wave * edgeFade;
    pos.setY(i, yOff);

    // Rich multi-octave organic lawn tone variation (lush sunlit green + shaded clover + warm dry soil patches)
    const patch =
      Math.sin(wx * 0.37 + wz * 0.41) * 0.42 +
      Math.cos(wx * 0.83 - wz * 0.52) * 0.30 +
      Math.sin(wx * 1.45 + wz * 1.18) * 0.18 +
      Math.cos(wx * 2.7 - wz * 2.1) * 0.10;
    const lush = THREE.MathUtils.clamp(0.5 + patch * 0.65, 0, 1);
    const drySoil = THREE.MathUtils.clamp((patch - 0.18) * 0.16, 0, 0.12);
    colors[i * 3] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(0.58, 0.86, lush) + drySoil * 0.9, 0.45, 0.96);
    colors[i * 3 + 1] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(0.72, 1.02, lush) - drySoil * 0.15, 0.55, 1.04);
    colors[i * 3 + 2] = THREE.MathUtils.clamp(THREE.MathUtils.lerp(0.46, 0.68, lush) - drySoil * 0.55, 0.35, 0.78);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  ownedGeos.push(geo);

  const m = new THREE.Mesh(geo, mat);
  m.position.set(cx, 0.0, cz);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const HEDGE_ASPECT = 4.24 / 2.13;

function addHedgeRun(parent, anchors, x1, z1, x2, z2, height) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const unitLen = HEDGE_ASPECT * height;
  const count = Math.max(1, Math.round(len / unitLen));
  const step = len / count;
  const rotY = -Math.atan2(z2 - z1, x2 - x1);
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const g = new THREE.Group();
    g.name = `anchor_gardenHedge_${anchors.length}`;
    g.position.set(THREE.MathUtils.lerp(x1, x2, t), 0.02, THREE.MathUtils.lerp(z1, z2, t));
    g.userData = { rotY, scale: height };
    parent.add(g);
    anchors.push(g);
  }
  return step;
}

function buildBollard(mats, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addRounded(g, 0.13, 0.58, 0.13, 0.015, mats.bronzeFrame, 0, 0.29, 0);
  addBox(g, 0.136, 0.1, 0.136, mats.bollardGlow, 0, 0.46, 0, { cast: false, receive: false });
  return g;
}

export function buildEnvironment(mats, textures, lighting) {
  const env = new THREE.Group();
  env.name = 'VillaEnvironment';
  const rng = createRng(4207);
  const ownedGeos = [];
  const ownedMats = [];

  // Enable subtle vertex-color tonal variation on the lawn material (keeps real scanned PBR texture active)
  mats.grass.vertexColors = true;
  mats.grass.roughness = 0.96;
  mats.grass.envMapIntensity = 0.58;
  mats.grass.needsUpdate = true;

  // Muted architectural wood-slat & stone-paver tone variants (Normiepedia §7 randomness — never identical grids!)
  // Register on parent material's derivedMats so scanned PBR overrides propagate to every variant too.
  mats.woodSlat.userData.derivedMats = mats.woodSlat.userData.derivedMats || [];
  mats.paver.userData.derivedMats = mats.paver.userData.derivedMats || [];
  const slatTones = [0xb98657, 0xc39162, 0xaa794d, 0x9e6f46].map((hex) => {
    const m = mats.woodSlat.clone();
    m.color.setHex(hex);
    m.roughness = 0.58 + rng() * 0.1;
    m.userData = { worldTileSize: mats.woodSlat.userData.worldTileSize };
    mats.woodSlat.userData.derivedMats.push(m);
    ownedMats.push(m);
    return m;
  });
  const paverTones = [0xffffff, 0xf2ece2, 0xe6dfd4].map((hex) => {
    const m = mats.paver.clone();
    m.color.setHex(hex);
    m.roughness = 0.84 + rng() * 0.08;
    m.userData = { worldTileSize: mats.paver.userData.worldTileSize };
    mats.paver.userData.derivedMats.push(m);
    ownedMats.push(m);
    return m;
  });

  const outer = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mats.grassOuter);
  outer.rotation.x = -Math.PI * 0.5;
  outer.position.y = -0.09;
  outer.receiveShadow = true;
  env.add(outer);

  const road = new THREE.Mesh(new THREE.BoxGeometry(160, 0.08, 7.6), mats.asphalt);
  road.position.set(0, -0.05, 18.0);
  road.receiveShadow = true;
  env.add(road);
  // Subtle road centerline dashes + finished curb edges
  // Road centre-line paint (was wrongly sharing the woven-linen cloth material)
  const roadPaintMat = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.84, metalness: 0.0 });
  for (let dx = -56; dx <= 56; dx += 6) {
    addBox(env, 2.6, 0.012, 0.14, roadPaintMat, dx, -0.004, 18.0, { cast: false, receive: false });
  }
  addBox(env, 160, 0.14, 0.3, mats.concrete, 0, -0.01, 14.1, { cast: false, receive: true });
  addBox(env, 160, 0.14, 0.3, mats.concrete, 0, -0.01, 21.9, { cast: false, receive: true });
  // Opposite street tree-belt sidewalk (softly fades into fog instead of abrupt road edge)
  addBox(env, 160, 0.1, 2.8, mats.concrete, 0, -0.04, 23.4, { cast: false, receive: true });
  addBox(env, 5.2, 0.08, 1.3, mats.paver, -9.7, -0.02, 13.65, { cast: false, receive: true });

  addLawnStrip(env, -14.0, 14.0, -11.0, 3.0, mats.grass, ownedGeos);
  addLawnStrip(env, -14.0, 1.8, 3.0, 7.4, mats.grass, ownedGeos);
  addLawnStrip(env, 9.2, 14.0, 3.0, 7.4, mats.grass, ownedGeos);
  addLawnStrip(env, -14.0, 14.0, 7.4, 13.0, mats.grass, ownedGeos);

  // Clean honed-stone garden edging curbs separating driveway & lawn beds logically
  addBox(env, 0.12, 0.09, 19.6, mats.copingStone, -7.05, 0.045, 3.3, { cast: false, receive: true });
  addBox(env, 0.12, 0.09, 19.6, mats.copingStone, -12.35, 0.045, 3.3, { cast: false, receive: true });
  // Subtle gravel bed borders along entry walk sides so stepping stones feel landscaped, not floating on grass
  addBox(env, 2.05, 0.03, 11.4, mats.concreteDark, -4.6, 0.015, 6.2, { cast: false, receive: true });
  addBox(env, 0.09, 0.07, 11.5, mats.copingStone, -5.65, 0.035, 6.2, { cast: false, receive: true });
  addBox(env, 0.09, 0.07, 11.5, mats.copingStone, -3.55, 0.035, 6.2, { cast: false, receive: true });

  const poolW = 7.4;
  const poolD = 4.4;
  const poolCX = 5.5;
  const poolCZ = 5.2;
  const poolDepth = 1.3;

  addBox(env, poolW, 0.14, poolD, mats.poolTile, poolCX, -poolDepth, poolCZ, { cast: false, receive: true });
  addBox(env, poolW, poolDepth, 0.18, mats.poolTile, poolCX, -poolDepth * 0.5, 3.0 + 0.09, { cast: false, receive: true });
  addBox(env, poolW, poolDepth, 0.18, mats.poolTile, poolCX, -poolDepth * 0.5, 7.4 - 0.09, { cast: false, receive: true });
  addBox(env, 0.18, poolDepth, poolD, mats.poolTile, 1.8 + 0.09, -poolDepth * 0.5, poolCZ, { cast: false, receive: true });
  addBox(env, 0.18, poolDepth, poolD, mats.poolTile, 9.2 - 0.09, -poolDepth * 0.5, poolCZ, { cast: false, receive: true });
  addBox(env, 0.55, 0.25, 1.8, mats.poolTile, 2.25, -0.18, 4.1, { cast: false, receive: true });
  addBox(env, 0.55, 0.5, 1.8, mats.poolTile, 2.8, -0.35, 4.1, { cast: false, receive: true });

  addBox(env, poolW - 0.6, 0.06, 0.04, mats.poolLed, poolCX, -0.26, 3.2, { cast: false, receive: false });
  addBox(env, poolW - 0.6, 0.06, 0.04, mats.poolLed, poolCX, -0.26, 7.2, { cast: false, receive: false });

  addRounded(env, 8.2, 0.24, 0.42, 0.025, mats.copingStone, poolCX, 0.12, 2.79, { cast: false, receive: true });
  addRounded(env, 8.2, 0.24, 0.42, 0.025, mats.copingStone, poolCX, 0.12, 7.61, { cast: false, receive: true });
  addRounded(env, 0.42, 0.24, 4.4, 0.025, mats.copingStone, 1.59, 0.12, poolCZ, { cast: false, receive: true });
  addRounded(env, 0.42, 0.24, 4.4, 0.025, mats.copingStone, 9.41, 0.12, poolCZ, { cast: false, receive: true });

  const waterNormalA = textures.waterNormals;
  waterNormalA.wrapS = THREE.RepeatWrapping;
  waterNormalA.wrapT = THREE.RepeatWrapping;
  waterNormalA.repeat.set(3.2, 2.0);
  const waterMat = new THREE.MeshStandardMaterial({
    color: lighting.getWaterColor().clone(),
    normalMap: waterNormalA,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.08,
    metalness: 0.14,
    envMapIntensity: 1.85,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const waterGeo = new THREE.PlaneGeometry(poolW - 0.04, poolD - 0.04);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.name = 'PoolWaterMesh';
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(poolCX, 0.08, poolCZ);
  water.receiveShadow = true;
  env.add(water);

  addRounded(env, 12.2, 0.22, 3.2, 0.02, mats.woodDeck, 3.5, 0.11, 1.0, { cast: false, receive: true });
  addRounded(env, 4.0, 0.22, 5.2, 0.02, mats.woodDeck, -0.6, 0.11, 5.2, { cast: false, receive: true });

  // Poolside loungers, umbrella & garden sofa: real GLBs land on these anchors during the loader.
  const poolLoungerAnchors = [[3.6, 1.35, 0.03], [5.4, 1.35, -0.04]].map(([lx, lz, ry], i) => {
    const g = new THREE.Group();
    g.name = `anchor_poolLounger_${i}`;
    g.position.set(lx, 0.22, lz);
    g.userData = { rotY: ry };
    env.add(g);
    return g;
  });

  const poolUmbrellaAnchor = new THREE.Group();
  poolUmbrellaAnchor.name = 'anchor_poolUmbrella';
  poolUmbrellaAnchor.position.set(4.5, 0.22, 0.72);
  poolUmbrellaAnchor.userData = { rotY: Math.PI * 0.06 };
  env.add(poolUmbrellaAnchor);

  addRounded(env, 0.56, 0.42, 0.56, 0.025, mats.woodDark, 4.5, 0.43, 1.35);
  const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.22, 10), mats.balustradeGlass);
  carafe.position.set(4.5, 0.75, 1.35);
  env.add(carafe);

  const gardenSofaAnchor = new THREE.Group();
  gardenSofaAnchor.name = 'anchor_gardenSofa';
  gardenSofaAnchor.position.set(-0.9, 0.22, 4.2);
  gardenSofaAnchor.userData = { rotY: Math.PI };
  addRounded(gardenSofaAnchor, 1.95, 0.34, 0.92, 0.06, mats.fabricTaupe, 0, 0.18, 0);
  addRounded(gardenSofaAnchor, 1.95, 0.38, 0.22, 0.05, mats.fabricTaupe, 0, 0.46, -0.35);
  env.add(gardenSofaAnchor);
  addRounded(env, 1.04, 0.28, 0.68, 0.03, mats.woodDark, -0.9, 0.36, 5.2);

  // Driveway & SUV anchor (real `public/models/suv.glb` loads during startup)
  addBox(env, 5.2, 0.1, 19.6, mats.paver, -9.7, 0.01, 3.3, { cast: false, receive: true });
  const suvAnchor = new THREE.Group();
  suvAnchor.name = 'anchor_suv';
  suvAnchor.position.set(-9.5, 0.06, -3.2);
  addContactShadow(suvAnchor, 2.65, 5.2, mats.shadowDisc, 0, 0.025, 0);
  env.add(suvAnchor);

  // Entry stepping stone pavers with Normiepedia §7 subtle tilt (±0.25°), height (±2 mm) & stone shade variance
  for (let i = 0; i < 9; i++) {
    const toneMat = paverTones[Math.floor(rng() * paverTones.length)];
    const slab = addRounded(
      env,
      1.48 + (rng() - 0.5) * 0.016,
      0.08,
      0.78 + (rng() - 0.5) * 0.012,
      0.02,
      toneMat,
      -4.6 + (rng() - 0.5) * 0.012,
      0.042 + (rng() - 0.5) * 0.004,
      11.4 - i * 1.25 + (rng() - 0.5) * 0.01,
      { cast: false, receive: true }
    );
    slab.rotation.set((rng() - 0.5) * 0.008, (rng() - 0.5) * 0.009, (rng() - 0.5) * 0.008);
  }

  const wallH = 1.65;
  addBox(env, 28.4, wallH, 0.34, mats.concrete, 0, wallH * 0.5, -11.0);
  addBox(env, 0.34, wallH, 24.0, mats.concrete, -14.0, wallH * 0.5, 1.0);
  addBox(env, 0.34, wallH, 24.0, mats.concrete, 14.0, wallH * 0.5, 1.0);
  addBox(env, 1.7, wallH, 0.34, mats.concrete, -13.15, wallH * 0.5, 13.0);
  addBox(env, 1.5, wallH, 0.34, mats.concrete, -6.35, wallH * 0.5, 13.0);
  addBox(env, 17.6, wallH, 0.34, mats.concrete, 5.2, wallH * 0.5, 13.0);
  // Crisp bronze coping cap across ALL perimeter walls (was missing on north/west/east/front-west)
  addBox(env, 28.5, 0.08, 0.42, mats.bronzeFrame, 0, wallH + 0.04, -11.0, { cast: false, receive: false });
  addBox(env, 0.42, 0.08, 24.2, mats.bronzeFrame, -14.0, wallH + 0.04, 1.0, { cast: false, receive: false });
  addBox(env, 0.42, 0.08, 24.2, mats.bronzeFrame, 14.0, wallH + 0.04, 1.0, { cast: false, receive: false });
  addBox(env, 1.8, 0.08, 0.42, mats.bronzeFrame, -13.15, wallH + 0.04, 13.0, { cast: false, receive: false });
  addBox(env, 1.6, 0.08, 0.42, mats.bronzeFrame, -6.35, wallH + 0.04, 13.0, { cast: false, receive: false });
  addBox(env, 17.7, 0.08, 0.42, mats.bronzeFrame, 5.2, wallH + 0.04, 13.0, { cast: false, receive: false });

  // Architectural privacy louver fence along the rear & side walls (Normiepedia §7 natural wood variance)
  for (let i = 0; i < 42; i++) {
    const sm = slatTones[Math.floor(rng() * slatTones.length)];
    const slat = addBox(
      env,
      0.08 + (rng() - 0.5) * 0.004,
      0.72 + (rng() - 0.5) * 0.014,
      0.06,
      sm,
      -13.4 + i * 0.65,
      wallH + 0.42 + (rng() - 0.5) * 0.005,
      -11.0 + (rng() - 0.5) * 0.004,
      { cast: false, receive: false }
    );
    slat.rotation.z = (rng() - 0.5) * 0.006;
  }
  for (let i = 0; i < 36; i++) {
    const smL = slatTones[Math.floor(rng() * slatTones.length)];
    const smR = slatTones[Math.floor(rng() * slatTones.length)];
    const sL = addBox(env, 0.06, 0.72 + (rng() - 0.5) * 0.012, 0.08, smL, -14.0 + (rng() - 0.5) * 0.004, wallH + 0.42, -10.5 + i * 0.65, { cast: false, receive: false });
    const sR = addBox(env, 0.06, 0.72 + (rng() - 0.5) * 0.012, 0.08, smR, 14.0 + (rng() - 0.5) * 0.004, wallH + 0.42, -10.5 + i * 0.65, { cast: false, receive: false });
    sL.rotation.x = (rng() - 0.5) * 0.006;
    sR.rotation.x = (rng() - 0.5) * 0.006;
  }
  // Horizontal top rails uniting the louver slats into finished architectural screens
  addBox(env, 27.6, 0.055, 0.1, mats.bronzeFrame, -0.05, wallH + 0.8, -11.0, { cast: false, receive: false });
  addBox(env, 0.1, 0.055, 23.4, mats.bronzeFrame, -14.0, wallH + 0.8, 0.85, { cast: false, receive: false });
  addBox(env, 0.1, 0.055, 23.4, mats.bronzeFrame, 14.0, wallH + 0.8, 0.85, { cast: false, receive: false });

  addRounded(env, 0.9, 1.98, 0.58, 0.03, mats.travertine, -6.45, 0.99, 13.05);
  addRounded(env, 0.9, 1.98, 0.58, 0.03, mats.travertine, -3.1, 0.99, 13.05);
  addBox(env, 0.96, 0.08, 0.64, mats.bronzeFrame, -6.45, 2.02, 13.05);
  addBox(env, 0.96, 0.08, 0.64, mats.bronzeFrame, -3.1, 2.02, 13.05);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.3), mats.plaque);
  plaque.position.set(-3.1, 1.38, 13.35);
  env.add(plaque);
  addBox(env, 0.42, 0.04, 0.09, mats.soffitGlow, -3.1, 1.62, 13.35, { cast: false, receive: false });

  // Matching Gate Intercom / Video Doorbell mounted below the A-14 Yasar Villa plaque
  const gateBell = new THREE.Group();
  gateBell.name = 'GateDoorbell';
  gateBell.position.set(-3.1, 1.02, 13.36);
  addRounded(gateBell, 0.1, 0.2, 0.044, 0.012, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
  const gbLens = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.016, 12), mats.carGlass);
  gbLens.rotation.x = Math.PI * 0.5;
  gbLens.position.set(0, 0.052, 0.02);
  const gbHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.012, 16), mats.soffitGlow);
  gbHalo.rotation.x = Math.PI * 0.5;
  gbHalo.position.set(0, -0.042, 0.02);
  const gbBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 16), mats.brass);
  gbBtn.rotation.x = Math.PI * 0.5;
  gbBtn.position.set(0, -0.042, 0.023);
  gateBell.add(gbLens, gbHalo, gbBtn);
  env.add(gateBell);

  // Full-width driveway sliding gate spanning -12.3 .. -7.1 (closes the previous 1.6m visual gap)
  const gate = new THREE.Group();
  gate.position.set(-12.3, 0, 12.95);
  addBox(gate, 0.1, 1.56, 0.08, mats.bronzeFrame, 0.05, 0.78, 0);
  addBox(gate, 0.1, 1.56, 0.08, mats.bronzeFrame, 2.6, 0.78, 0);
  addBox(gate, 0.1, 1.56, 0.08, mats.bronzeFrame, 5.15, 0.78, 0);
  addBox(gate, 5.2, 0.09, 0.09, mats.bronzeFrame, 2.6, 1.54, 0);
  addBox(gate, 5.2, 0.08, 0.09, mats.bronzeFrame, 2.6, 0.12, 0);
  for (let i = 0; i < 9; i++) {
    addBox(gate, 5.05, 0.07, 0.05, mats.woodSlat, 2.6, 0.24 + i * 0.145, 0);
  }
  env.add(gate);

  // Curated minimal residential trees — 3 real Common Fig trees + 2 poolside Palms (5 total)
  const makeTreeAnchor = (name, tx, tz, sc, rotY) => {
    const slot = new THREE.Group();
    slot.name = name;
    slot.position.set(tx, 0, tz);
    slot.userData = { scale: sc, rotY };
    addContactShadow(slot, 3.8 * sc, 3.8 * sc, mats.shadowDisc, 0, 0.02, 0);
    env.add(slot);
    return slot;
  };
  const heroTreeSpecs = [
    [11.4, -7.2, 1.06, 0.45],
    [-14.8, -8.5, 1.15, 2.35],
    [12.2, 1.6, 0.96, 4.1],
  ];
  const heroTreeSlots = heroTreeSpecs.map(([tx, tz, sc, ry]) =>
    makeTreeAnchor('anchor_heroTree', tx, tz, sc, ry)
  );
  const palmTreeSpecs = [
    [11.2, 10.2, 1.02, 0.8],
    [-13.4, 5.2, 0.95, 3.6],
  ];
  const palmTreeSlots = palmTreeSpecs.map(([tx, tz, sc, ry]) =>
    makeTreeAnchor('anchor_palmTree', tx, tz, sc, ry)
  );
  const bgTreeSlots = [];

  // Neighbor villa footprints used for distant luxury architectural context
  const neighborSpecs = [
    [-28, -22, 11.5, 6.8, 8.2, 0.12, 'light'],
    [27, -20, 12.2, 7.6, 8.6, -0.18, 'light'],
    [0, -30, 13.0, 8.2, 9.0, 0.0, 'light'],
    [-29, 2.5, 10.0, 6.4, 11.0, Math.PI * 0.5, 'warm'],
    [28, 1.5, 10.8, 7.2, 10.2, -Math.PI * 0.5, 'light'],
    [-24, 34, 11.0, 6.2, 8.0, Math.PI, 'light'],
    [22, 35, 12.5, 7.4, 8.5, Math.PI - 0.1, 'warm'],
  ];

  // Clipped hedges: real `garden_hedge.glb` units tiled along each run (leaf-card hedges removed).
  const hedgeAnchors = [];
  addHedgeRun(env, hedgeAnchors, 2.8, 12.1, 12.5, 12.1, 0.92);
  addHedgeRun(env, hedgeAnchors, 13.0, 1.5, 13.0, 7.8, 0.86);
  addHedgeRun(env, hedgeAnchors, 13.0, -5.8, 13.0, -1.0, 0.8);
  addHedgeRun(env, hedgeAnchors, -2.4, 8.85, 2.5, 8.85, 0.68);

  [
    [-6.0, 10.8], [-6.0, 7.8], [-6.0, 4.8], [-6.0, 1.8],
    [1.8, 8.6], [5.5, 8.6], [9.2, 8.6],
    [-12.8, 8.2], [-12.8, 3.2],
  ].forEach(([bx, bz]) => env.add(buildBollard(mats, bx, bz)));

  // Logical real GLB garden planting: Bermuda grass tufts & ornamental border shrubs clustered
  // organically around tree bases, fence corners, and hedge feet (never blocking walkways or pool deck).
  const grassTuftCoords = [
    // Around the 3 Fig trees & 2 Palms
    [10.8, -6.5, 1.05], [12.1, -7.8, 0.92], [10.6, -7.9, 0.85],
    [11.5, 2.3, 0.98], [12.8, 1.0, 0.88], [11.6, 0.8, 0.82],
    [10.4, 9.6, 1.0], [12.0, 10.7, 0.9], [11.3, 11.1, 0.86],
    [-12.8, 4.6, 1.05], [-13.1, 6.0, 0.92],
    // Along front & east garden borders / hedge bases
    [3.4, 11.4, 0.82], [5.8, 11.5, 0.95], [8.6, 11.4, 0.88], [11.9, 11.5, 0.9],
    [12.4, 3.6, 0.9], [12.3, 6.4, 0.84], [12.3, -2.6, 0.92], [12.4, -4.8, 0.86],
    // Softly accenting entry walk outer lawn & garden lounge border
    [-2.1, 9.4, 0.85], [0.4, 9.45, 0.92], [2.4, 9.3, 0.78],
    [-6.3, 11.4, 0.86], [-6.4, 8.6, 0.8], [-6.4, 5.5, 0.84], [-6.35, 2.6, 0.82],
    // Rear courtyard corners
    [9.4, -9.8, 0.95], [-12.6, -9.6, 1.0], [-12.8, -2.4, 0.88],
  ];
  const grassTuftAnchors = grassTuftCoords.map(([gx, gz, sc], i) => {
    const g = new THREE.Group();
    g.name = `anchor_gardenGrassTuft_${i}`;
    g.position.set(gx + (rng() - 0.5) * 0.16, 0.0, gz + (rng() - 0.5) * 0.16);
    g.userData = { rotY: rng() * Math.PI * 2, scale: sc * (0.88 + rng() * 0.24) };
    env.add(g);
    return g;
  });

  const shrubCoords = [
    [12.5, -8.8, 1.05],
    [12.6, -0.1, 0.95],
    [12.4, 9.2, 1.02],
    [1.4, 11.8, 0.86],
    [-2.5, 11.6, 0.82],
    [-12.8, 10.6, 0.96],
    [-12.9, 1.2, 0.92],
    [-12.7, -8.8, 1.08],
    [7.8, -9.9, 0.94],
  ];
  const shrubAnchors = shrubCoords.map(([sx, sz, sc], i) => {
    const g = new THREE.Group();
    g.name = `anchor_gardenShrub_${i}`;
    g.position.set(sx + (rng() - 0.5) * 0.14, 0.0, sz + (rng() - 0.5) * 0.14);
    g.userData = { rotY: rng() * Math.PI * 2, scale: sc * (0.9 + rng() * 0.2) };
    env.add(g);
    return g;
  });

  // Clipped topiary balls (real `garden_topiary.glb`) framing the entry walk and pool corners
  const topiaryAnchors = [
    [-5.7, 10.2, 0.9], [-5.7, 7.2, 0.9], [-5.7, 4.2, 0.9],
    [-2.65, 11.9, 0.78], [1.2, 2.4, 0.86], [9.9, 2.6, 0.82], [9.9, 8.2, 0.86],
  ].map(([tx, tz, h], i) => {
    const g = new THREE.Group();
    g.name = `anchor_gardenTopiary_${i}`;
    g.position.set(tx, 0.03, tz);
    g.userData = { rotY: (i * 1.37) % (Math.PI * 2), scale: h };
    env.add(g);
    return g;
  });

  // Soft architectural neighboring residences (replaces bare grey boxes with layered luxury context)
  const nbLight = new THREE.MeshStandardMaterial({ color: 0xcbc3b7, roughness: 0.92 });
  const nbWarm = new THREE.MeshStandardMaterial({ color: 0xbcae9a, roughness: 0.92 });
  const nbDark = new THREE.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.72 });
  const nbGlass = new THREE.MeshStandardMaterial({
    color: 0x26323c,
    emissive: 0xffd59c,
    emissiveIntensity: 0.22,
    roughness: 0.35,
  });
  const addNeighborVilla = (nx, nz, w, h, d, rotY, wallMat) => {
    const g = new THREE.Group();
    g.position.set(nx, -0.09, nz);
    g.rotation.y = rotY;
    // Lower mass
    addBox(g, w, h * 0.52, d, wallMat, 0, h * 0.26, 0, { cast: false, receive: false });
    // Slightly offset upper volume + overhanging dark roof fascia
    addBox(g, w * 0.86, h * 0.48, d * 0.84, nbWarm, w * 0.05, h * 0.76, -d * 0.04, { cast: false, receive: false });
    addBox(g, w * 0.94, 0.28, d * 0.92, nbDark, w * 0.05, h + 0.06, -d * 0.04, { cast: false, receive: false });
    addBox(g, w * 1.04, 0.22, d * 1.02, nbDark, 0, h * 0.52, 0, { cast: false, receive: false });
    // Subtle recessed window strips on both levels facing plot
    addBox(g, w * 0.58, h * 0.22, 0.08, nbGlass, 0, h * 0.28, d * 0.5 + 0.01, { cast: false, receive: false });
    addBox(g, w * 0.46, h * 0.2, 0.08, nbGlass, w * 0.05, h * 0.78, d * 0.38 + 0.01, { cast: false, receive: false });
    env.add(g);
  };
  neighborSpecs.forEach(([nx, nz, w, h, d, ry, tone]) =>
    addNeighborVilla(nx, nz, w, h, d, ry, tone === 'warm' ? nbWarm : nbLight)
  );

  function update(elapsed) {
    waterNormalA.offset.set(elapsed * 0.022, elapsed * 0.015);
    waterMat.color.lerp(lighting.getWaterColor(), 0.08);
  }

  return {
    group: env,
    anchors: {
      suv: suvAnchor,
      heroTrees: heroTreeSlots,
      palmTrees: palmTreeSlots,
      bgTrees: bgTreeSlots,
      gardenHedge: hedgeAnchors,
      gardenTopiary: topiaryAnchors,
      gardenGrassTufts: grassTuftAnchors,
      gardenShrubs: shrubAnchors,
      poolLoungers: poolLoungerAnchors,
      poolUmbrella: poolUmbrellaAnchor,
      gardenSofa: gardenSofaAnchor,
    },
    update,
    dispose() {
      waterGeo.dispose();
      waterMat.dispose();
      roadPaintMat.dispose();
      nbLight.dispose();
      nbWarm.dispose();
      nbDark.dispose();
      nbGlass.dispose();
      ownedGeos.forEach((g) => g.dispose());
      ownedMats.forEach((m) => m.dispose());
    },
  };
}
