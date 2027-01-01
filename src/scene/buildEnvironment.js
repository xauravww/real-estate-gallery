import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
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

function addLawnStrip(parent, x1, x2, z1, z2, mat) {
  const w = x2 - x1;
  const d = z2 - z1;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), mat);
  m.position.set((x1 + x2) * 0.5, -0.1, (z1 + z2) * 0.5);
  m.receiveShadow = true;
  parent.add(m);
}

// Self-contained tree slot group (trunk + local instanced leaf cards) so dropping `tree.glb`
// automatically hides both the procedural trunk and foliage cleanly.
function createBotanicalTreeSlot(mats, cardGeo, x, z, scale, rng) {
  const slot = new THREE.Group();
  slot.name = 'anchor_heroTree';
  slot.position.set(x, 0, z);
  slot.userData = { scale, rotY: rng() * Math.PI * 2 };

  const treeGroup = new THREE.Group();
  treeGroup.scale.setScalar(scale);
  addContactShadow(treeGroup, 4.4, 4.4, mats.shadowDisc, 0, 0.02, 0);

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rng() - 0.5) * 0.22, 1.15, (rng() - 0.5) * 0.22),
    new THREE.Vector3((rng() - 0.5) * 0.3, 2.35, (rng() - 0.5) * 0.3),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 8, 0.19, 8, false), mats.trunk);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  const fork = trunkCurve.getPoint(1);
  const tips = [fork.clone().add(new THREE.Vector3(0, 1.65, 0))];

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + (rng() - 0.5) * 0.45;
    const reach = 1.1 + rng() * 0.55;
    const rise = 1.1 + rng() * 0.65;
    const tip = new THREE.Vector3(
      fork.x + Math.cos(a) * reach,
      fork.y + rise,
      fork.z + Math.sin(a) * reach
    );
    const mid = fork.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.25, 0));
    const bCurve = new THREE.CatmullRomCurve3([fork, mid, tip]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 6, 0.075, 6, false), mats.trunk);
    branch.castShadow = true;
    treeGroup.add(branch);
    tips.push(tip);
  }

  // Local InstancedMesh of alpha-cutout leaf cards per hero tree slot
  const cards = [];
  tips.forEach((tip, ti) => {
    for (let c = 0; c < 14; c++) {
      const r = 0.25 + rng() * 0.92;
      const theta = rng() * Math.PI * 2;
      const phi = (rng() - 0.38) * Math.PI * 0.85;
      cards.push({
        x: tip.x + Math.cos(theta) * Math.cos(phi) * r,
        y: tip.y + Math.sin(phi) * r * 0.72 + (ti === 0 ? 0.2 : 0),
        z: tip.z + Math.sin(theta) * Math.cos(phi) * r,
        s: 1.1 + rng() * 0.68,
        rx: (rng() - 0.5) * 1.1,
        ry: rng() * Math.PI * 2,
        rz: (rng() - 0.5) * 1.1,
        lum: THREE.MathUtils.clamp(0.72 + Math.sin(phi) * 0.25 + (rng() - 0.5) * 0.2, 0.52, 1.15),
      });
    }
  });
  const im = new THREE.InstancedMesh(cardGeo, mats.leafCard, cards.length);
  im.castShadow = true;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  cards.forEach((c, idx) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(c.rx, c.ry, c.rz);
    dummy.scale.setScalar(c.s);
    dummy.updateMatrix();
    im.setMatrixAt(idx, dummy.matrix);
    col.setRGB(c.lum, c.lum * 1.02, c.lum * 0.94);
    im.setColorAt(idx, col);
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  treeGroup.add(im);

  slot.add(treeGroup);
  return slot;
}

// Background perimeter trees & hedges batched into a single fast InstancedMesh
// Includes contact shadows, angled tapered branches, and dense overlapping crowns
// anchored directly to the branch tips so no tree ever looks like a stick with a floating puff.
function addBackgroundTree(parent, mats, x, z, scale, rng, cardCollector) {
  const g = new THREE.Group();
  g.position.set(x, -0.08, z);
  g.scale.setScalar(scale);

  // Soft ground contact shadow so trunks feel firmly planted
  addContactShadow(g, 3.8, 3.8, mats.shadowDisc, 0, 0.015, 0);

  // Tapered main trunk rising continuously into the lower canopy
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.23, 2.85, 7), mats.trunk);
  trunk.position.y = 1.425;
  g.add(trunk);

  // 3 outward/upward secondary branches anchoring the canopy organically to the trunk
  const tips = [new THREE.Vector3(0, 3.15, 0)];
  for (let b = 0; b < 3; b++) {
    const ba = (b / 3) * Math.PI * 2 + (rng() - 0.5) * 0.55;
    const reach = 0.85 + rng() * 0.4;
    const rise = 0.85 + rng() * 0.45;
    const start = new THREE.Vector3(0, 1.95 + rng() * 0.35, 0);
    const tip = new THREE.Vector3(Math.cos(ba) * reach, start.y + rise, Math.sin(ba) * reach);
    const mid = start.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.14, 0));
    const branch = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, tip]), 5, 0.065, 5, false),
      mats.trunk
    );
    g.add(branch);
    tips.push(tip);
  }
  parent.add(g);

  // Lush multi-clustered leaf cards centered directly on the trunk crown & branch tips
  tips.forEach((tip, ti) => {
    const count = ti === 0 ? 18 : 14;
    for (let c = 0; c < count; c++) {
      const r = 0.2 + rng() * (ti === 0 ? 1.15 : 0.95);
      const theta = rng() * Math.PI * 2;
      const phi = (rng() - 0.4) * Math.PI * 0.85;
      cardCollector.push({
        x: x + (tip.x + Math.cos(theta) * Math.cos(phi) * r) * scale,
        y: -0.08 + (tip.y + Math.sin(phi) * r * 0.72) * scale,
        z: z + (tip.z + Math.sin(theta) * Math.cos(phi) * r) * scale,
        s: (1.2 + rng() * 0.7) * scale,
        rx: (rng() - 0.5) * 1.1,
        ry: rng() * Math.PI * 2,
        rz: (rng() - 0.5) * 1.1,
        lum: THREE.MathUtils.clamp(0.68 + Math.sin(phi) * 0.26 + (rng() - 0.5) * 0.18, 0.5, 1.12),
      });
    }
  });
}

// Clipped garden hedge run built from real `garden_hedge.glb` units.
// One unit is 4.24 m long -> 2.13 m tall (aspect 1.99), so the run is tiled at the exact
// proportional length for the requested height, rotated to face along the run.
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

function addLeafHedge(x1, z1, x2, z2, height, rng, cardCollector) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(8, Math.round(len * 4.6));
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const px = THREE.MathUtils.lerp(x1, x2, t) + (rng() - 0.5) * 0.38;
    const pz = THREE.MathUtils.lerp(z1, z2, t) + (rng() - 0.5) * 0.38;
    for (let l = 0; l < 2; l++) {
      cardCollector.push({
        x: px,
        y: 0.32 + l * (height * 0.42) + (rng() - 0.5) * 0.14,
        z: pz,
        s: 0.72 + rng() * 0.34,
        rx: (rng() - 0.5) * 0.9,
        ry: rng() * Math.PI * 2,
        rz: (rng() - 0.5) * 0.9,
        lum: l === 1 ? 0.92 + rng() * 0.2 : 0.6 + rng() * 0.2,
      });
    }
  }
}

// Sculpted Modern Luxury Jeep / Off-Road SUV (boxed fender flares, 7-slot grille, roof rack, spare)
function buildModernSUV(mats, tailLightMat) {
  const car = new THREE.Group();
  car.position.y = 0.04;
  addContactShadow(car, 2.65, 5.2, mats.shadowDisc, 0, 0.025, 0);

  const shape = new THREE.Shape();
  shape.moveTo(-2.08, 0.34);
  shape.lineTo(2.08, 0.34);
  shape.quadraticCurveTo(2.22, 0.38, 2.2, 0.68);
  shape.lineTo(2.14, 1.02);
  shape.lineTo(1.06, 1.06); // Flat boxy Jeep hood
  shape.lineTo(0.62, 1.62); // Upright Jeep windshield
  shape.lineTo(-1.82, 1.64); // Flat expedition roof
  shape.lineTo(-2.14, 1.56);
  shape.lineTo(-2.18, 0.45);
  shape.quadraticCurveTo(-2.18, 0.34, -2.08, 0.34);

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.88);
  bodyGeo.rotateY(Math.PI * 0.5);
  const body = new THREE.Mesh(bodyGeo, mats.carPaint);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Dark greenhouse glazing & expedition roof rack
  addRounded(car, 1.72, 0.48, 2.15, 0.06, mats.carGlass, 0, 1.34, -0.58);
  addBox(car, 1.56, 0.06, 1.85, mats.bronzeFrame, 0, 1.76, -0.68);
  [-0.74, 0.74].forEach((rx) => addBox(car, 0.04, 0.08, 1.92, mats.chrome, rx, 1.79, -0.68));
  // Front 7-slot Jeep grille & round LED headlamps
  addBox(car, 1.28, 0.32, 0.09, mats.bronzeFrame, 0, 0.84, 2.24);
  for (let g = -3; g <= 3; g++) {
    addBox(car, 0.08, 0.22, 0.05, mats.chrome, g * 0.16, 0.84, 2.28, { cast: false, receive: false });
  }
  [-0.64, 0.64].forEach((hx) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), mats.interiorCeilingGlow);
    lamp.rotation.x = Math.PI * 0.5;
    lamp.position.set(hx, 0.84, 2.27);
    car.add(lamp);
  });
  // Heavy front/rear bumpers & rear LED tail lights
  addRounded(car, 1.98, 0.22, 0.22, 0.04, mats.rubber, 0, 0.48, 2.28);
  addRounded(car, 1.98, 0.22, 0.22, 0.04, mats.rubber, 0, 0.48, -2.28);
  [-0.74, 0.74].forEach((tx) => {
    addBox(car, 0.26, 0.18, 0.08, tailLightMat, tx, 0.92, -2.21, { cast: false, receive: false });
  });
  // Rear-mounted spare tire
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 18), mats.rubber);
  spare.rotation.x = Math.PI * 0.5;
  spare.position.set(0, 0.98, -2.32);
  spare.castShadow = true;
  car.add(spare);

  // 4 chunky off-road alloy wheels + flared arches
  [[-0.98, 1.35], [0.98, 1.35], [-0.98, -1.32], [0.98, -1.32]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.41, wz);
    addRounded(wg, 0.26, 0.22, 0.92, 0.05, mats.rubber, wx > 0 ? 0.04 : -0.04, 0.36, 0);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.28, 22), mats.rubber);
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 14), mats.chrome);
    rim.rotation.z = Math.PI * 0.5;
    wg.add(tire, rim);
    car.add(wg);
  });

  return car;
}

function buildPoolLounger(mats, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0.22, z);
  g.rotation.y = rotY;
  addRounded(g, 0.8, 0.08, 1.98, 0.02, mats.woodDark, 0, 0.24, 0);
  addRounded(g, 0.72, 0.1, 1.28, 0.04, mats.fabricLinen, 0, 0.33, 0.32);
  const back = addRounded(g, 0.72, 0.1, 0.72, 0.04, mats.fabricLinen, 0, 0.49, -0.54);
  back.rotation.x = 0.48;
  const towel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 10), mats.fabricTeal);
  towel.rotation.z = Math.PI * 0.5;
  towel.position.set(0, 0.43, 0.65);
  towel.castShadow = true;
  g.add(towel);
  [[-0.31, -0.78], [0.31, -0.78], [-0.31, 0.78], [0.31, 0.78]].forEach(([lx, lz]) => {
    addBox(g, 0.065, 0.22, 0.065, mats.bronzeFrame, lx, 0.11, lz);
  });
  return g;
}

function buildPatioUmbrella(mats, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.22, z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.09, 16), mats.concreteDark);
  base.position.y = 0.045;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 2.38, 10), mats.woodDark);
  pole.position.y = 1.2;
  pole.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.78, 0.46, 8), mats.fabricLinen);
  canopy.position.y = 2.42;
  canopy.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.brass);
  finial.position.y = 2.67;
  g.add(base, pole, canopy, finial);
  return g;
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
  const rng = createRng(20261231);
  const cardCollector = [];
  const cardGeo = new THREE.PlaneGeometry(1, 1);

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

  addLawnStrip(env, -14.0, 14.0, -11.0, 3.0, mats.grass);
  addLawnStrip(env, -14.0, 1.8, 3.0, 7.4, mats.grass);
  addLawnStrip(env, 9.2, 14.0, 3.0, 7.4, mats.grass);
  addLawnStrip(env, -14.0, 14.0, 7.4, 13.0, mats.grass);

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

  const waterGeo = new THREE.PlaneGeometry(poolW - 0.04, poolD - 0.04);
  const water = new Water(waterGeo, {
    textureWidth: 256,
    textureHeight: 256,
    waterNormals: textures.waterNormals,
    sunDirection: lighting.getSunDirection().clone(),
    sunColor: lighting.getSunColor().getHex(),
    waterColor: lighting.getWaterColor().getHex(),
    distortionScale: 1.35,
    alpha: 0.82,
    fog: true,
  });
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(poolCX, 0.08, poolCZ);
  water.material.uniforms.size.value = 3.2;
  env.add(water);

  addRounded(env, 12.2, 0.22, 3.2, 0.02, mats.woodDeck, 3.5, 0.11, 1.0, { cast: false, receive: true });
  addRounded(env, 4.0, 0.22, 5.2, 0.02, mats.woodDeck, -0.6, 0.11, 5.2, { cast: false, receive: true });

  // Poolside loungers, umbrella & garden sofa: real GLBs land on these anchors and hide
  // the procedural fallback children underneath (see assetLoader anchor contract).
  const poolLoungerAnchors = [[3.6, 1.35, 0.03], [5.4, 1.35, -0.04]].map(([lx, lz, ry], i) => {
    const g = new THREE.Group();
    g.name = `anchor_poolLounger_${i}`;
    g.position.set(lx, 0.22, lz);
    g.userData = { rotY: ry };
    const fb = buildPoolLounger(mats, 0, 0, 0);
    fb.position.set(0, 0, 0);
    fb.rotation.y = 0;
    g.add(fb);
    env.add(g);
    return g;
  });

  const poolUmbrellaAnchor = new THREE.Group();
  poolUmbrellaAnchor.name = 'anchor_poolUmbrella';
  poolUmbrellaAnchor.position.set(4.5, 0.22, 0.72);
  poolUmbrellaAnchor.userData = { rotY: Math.PI * 0.06 };
  {
    const fb = buildPatioUmbrella(mats, 0, 0);
    fb.position.set(0, 0, 0);
    poolUmbrellaAnchor.add(fb);
  }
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

  // Driveway & swappable SUV anchor (drop `public/models/suv.glb` to auto-replace)
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  addBox(env, 5.2, 0.1, 19.6, mats.paver, -9.7, 0.01, 3.3, { cast: false, receive: true });
  const suvAnchor = new THREE.Group();
  suvAnchor.name = 'anchor_suv';
  suvAnchor.position.set(-9.5, 0.06, -3.2);
  suvAnchor.add(buildModernSUV(mats, tailLightMat));
  env.add(suvAnchor);

  for (let i = 0; i < 9; i++) {
    addRounded(env, 1.48, 0.08, 0.78, 0.02, mats.paver, -4.6, 0.04, 11.4 - i * 1.25, { cast: false, receive: true });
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

  // Architectural privacy louver fence along the rear & side walls with crisp top bronze rail
  for (let i = 0; i < 42; i++) {
    addBox(env, 0.08, 0.72, 0.06, mats.woodSlat, -13.4 + i * 0.65, wallH + 0.42, -11.0, { cast: false, receive: false });
  }
  for (let i = 0; i < 36; i++) {
    addBox(env, 0.06, 0.72, 0.08, mats.woodSlat, -14.0, wallH + 0.42, -10.5 + i * 0.65, { cast: false, receive: false });
    addBox(env, 0.06, 0.72, 0.08, mats.woodSlat, 14.0, wallH + 0.42, -10.5 + i * 0.65, { cast: false, receive: false });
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

  // Hero tree anchors (individually swappable for `public/models/tree.glb`)
  const heroTreeSpecs = [
    [11.6, 0.4, 1.18],
    [11.5, -7.8, 1.08],
    [-15.8, -9.8, 1.28],
    [8.6, -9.6, 0.95],
    [11.6, 10.6, 0.92],
    [-17.5, 5.5, 1.35],
    [18.2, 4.2, 1.28],
    [17.5, -13.5, 1.4],
    [-15.5, -15.5, 1.42],
    [-2.5, -17.5, 1.36],
  ];
  const heroTreeSlots = heroTreeSpecs.map(([tx, tz, sc]) => {
    const slot = createBotanicalTreeSlot(mats, cardGeo, tx, tz, sc, rng);
    env.add(slot);
    return slot;
  });

  // Neighbor villa footprints used to keep outer trees from intersecting buildings
  const neighborSpecs = [
    [-28, -22, 11.5, 6.8, 8.2, 0.12, 'light'],
    [27, -20, 12.2, 7.6, 8.6, -0.18, 'light'],
    [0, -30, 13.0, 8.2, 9.0, 0.0, 'light'],
    [-29, 2.5, 10.0, 6.4, 11.0, Math.PI * 0.5, 'warm'],
    [28, 1.5, 10.8, 7.2, 10.2, -Math.PI * 0.5, 'light'],
    [-24, 34, 11.0, 6.2, 8.0, Math.PI, 'light'],
    [22, 35, 12.5, 7.4, 8.5, Math.PI - 0.1, 'warm'],
  ];
  const isClearOfBuildingsAndRoad = (tx, tz, pad = 2.4) => {
    if (tz > 12.0 && tz < 25.0) return false;
    for (const [nx, nz, w, , d, ry] of neighborSpecs) {
      const halfX = (Math.abs(Math.sin(ry)) > 0.7 ? d : w) * 0.5 + pad;
      const halfZ = (Math.abs(Math.sin(ry)) > 0.7 ? w : d) * 0.5 + pad;
      if (Math.abs(tx - nx) < halfX && Math.abs(tz - nz) < halfZ) return false;
    }
    return true;
  };

  // Dense mid-ground privacy tree canopy ring + hedges batched into one fast InstancedMesh
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + (rng() - 0.5) * 0.12;
    const rad = 20.5 + rng() * 9.5;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad - 2;
    if (!isClearOfBuildingsAndRoad(tx, tz)) continue;
    addBackgroundTree(env, mats, tx, tz, 1.28 + rng() * 0.42, rng, cardCollector);
  }
  // Avenue trees neatly planted on the grass verge behind the opposite sidewalk (z = 26.2)
  [-17, -7, 4, 13, 25].forEach((tx) => {
    const tz = 26.4 + (rng() - 0.5) * 0.8;
    if (!isClearOfBuildingsAndRoad(tx, tz, 1.8)) return;
    addBackgroundTree(env, mats, tx, tz, 1.2 + rng() * 0.28, rng, cardCollector);
  });

  // Clipped hedges: real `garden_hedge.glb` units tiled along each run (leaf-card hedges removed).
  const hedgeAnchors = [];
  addHedgeRun(env, hedgeAnchors, 2.8, 12.1, 12.5, 12.1, 0.92);
  addHedgeRun(env, hedgeAnchors, 13.0, 1.5, 13.0, 7.8, 0.86);
  addHedgeRun(env, hedgeAnchors, 13.0, -5.8, 13.0, -1.0, 0.8);
  addHedgeRun(env, hedgeAnchors, -2.4, 8.85, 2.5, 8.85, 0.68);

  const foliageIM = new THREE.InstancedMesh(cardGeo, mats.leafCard, cardCollector.length);
  foliageIM.castShadow = true;
  foliageIM.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const colTmp = new THREE.Color();
  cardCollector.forEach((c, idx) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(c.rx, c.ry, c.rz);
    dummy.scale.setScalar(c.s);
    dummy.updateMatrix();
    foliageIM.setMatrixAt(idx, dummy.matrix);
    colTmp.setRGB(c.lum, c.lum * 1.02, c.lum * 0.94);
    foliageIM.setColorAt(idx, colTmp);
  });
  foliageIM.instanceMatrix.needsUpdate = true;
  if (foliageIM.instanceColor) foliageIM.instanceColor.needsUpdate = true;
  env.add(foliageIM);

  [
    [-6.0, 10.8], [-6.0, 7.8], [-6.0, 4.8], [-6.0, 1.8],
    [1.8, 8.6], [5.5, 8.6], [9.2, 8.6],
    [-12.8, 8.2], [-12.8, 3.2],
  ].forEach(([bx, bz]) => env.add(buildBollard(mats, bx, bz)));

  // Clipped topiary balls (real `garden_topiary.glb`) framing the entry walk and pool corners
  const topiaryAnchors = [
    [-5.7, 10.2, 0.9], [-5.7, 7.2, 0.9], [-5.7, 4.2, 0.9],
    [-3.5, 11.9, 0.78], [1.2, 2.4, 0.86], [9.9, 2.6, 0.82], [9.9, 8.2, 0.86],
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
    water.material.uniforms.time.value = elapsed * 0.42;
    water.material.uniforms.sunDirection.value.copy(lighting.getSunDirection());
    water.material.uniforms.sunColor.value.copy(lighting.getSunColor());
    water.material.uniforms.waterColor.value.lerp(lighting.getWaterColor(), 0.08);
  }

  return {
    group: env,
    anchors: {
      suv: suvAnchor,
      heroTrees: heroTreeSlots,
      gardenHedge: hedgeAnchors,
      gardenTopiary: topiaryAnchors,
      poolLoungers: poolLoungerAnchors,
      poolUmbrella: poolUmbrellaAnchor,
      gardenSofa: gardenSofaAnchor,
    },
    update,
    dispose() {
      water.dispose();
      roadPaintMat.dispose();
      nbLight.dispose();
      nbWarm.dispose();
      nbDark.dispose();
      nbGlass.dispose();
      tailLightMat.dispose();
    },
  };
}
