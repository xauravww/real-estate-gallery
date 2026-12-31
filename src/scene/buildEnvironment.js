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

// Sculpted multi-order botanical tree with curved TubeGeometry limbs and instanced alpha-cutout leaf cards
function addBotanicalTree(parent, mats, x, z, scale, rng, cardCollector) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  addContactShadow(g, 4.4, 4.4, mats.shadowDisc, 0, 0.02, 0);

  // Tapered organic main trunk with slight natural bend
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rng() - 0.5) * 0.22, 1.15, (rng() - 0.5) * 0.22),
    new THREE.Vector3((rng() - 0.5) * 0.3, 2.35, (rng() - 0.5) * 0.3),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 8, 0.19, 8, false), mats.trunk);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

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
    g.add(branch);
    tips.push(tip);
  }

  parent.add(g);

  // Collect alpha-cutout leaf card transforms in world space for single fast InstancedMesh!
  const cardCountPerTip = 14;
  tips.forEach((tip, ti) => {
    for (let c = 0; c < cardCountPerTip; c++) {
      const r = 0.25 + rng() * 0.92;
      const theta = rng() * Math.PI * 2;
      const phi = (rng() - 0.38) * Math.PI * 0.85;
      const lx = x + (tip.x + Math.cos(theta) * Math.cos(phi) * r) * scale;
      const ly = (tip.y + Math.sin(phi) * r * 0.72 + (ti === 0 ? 0.2 : 0)) * scale;
      const lz = z + (tip.z + Math.sin(theta) * Math.cos(phi) * r) * scale;
      const cs = (1.1 + rng() * 0.68) * scale;
      // Brighter warm olive on top, deeper cooler green inside canopy
      const lum = THREE.MathUtils.clamp(0.72 + (Math.sin(phi) * 0.25) + (rng() - 0.5) * 0.2, 0.52, 1.15);
      cardCollector.push({ x: lx, y: ly, z: lz, s: cs, rx: (rng() - 0.5) * 1.1, ry: rng() * Math.PI * 2, rz: (rng() - 0.5) * 1.1, lum });
    }
  });
}

// Organic alpha-card hedge row (replaces solid green Minecraft brick hedges!)
function addLeafHedge(x1, z1, x2, z2, height, rng, cardCollector) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(8, Math.round(len * 4.6));
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const px = THREE.MathUtils.lerp(x1, x2, t) + (rng() - 0.5) * 0.38;
    const pz = THREE.MathUtils.lerp(z1, z2, t) + (rng() - 0.5) * 0.38;
    const layers = 2;
    for (let l = 0; l < layers; l++) {
      const py = 0.32 + l * (height * 0.42) + (rng() - 0.5) * 0.14;
      const lum = l === 1 ? 0.92 + rng() * 0.2 : 0.6 + rng() * 0.2;
      cardCollector.push({
        x: px,
        y: py,
        z: pz,
        s: 0.72 + rng() * 0.34,
        rx: (rng() - 0.5) * 0.9,
        ry: rng() * Math.PI * 2,
        rz: (rng() - 0.5) * 0.9,
        lum,
      });
    }
  }
}

// Sculpted Modern Luxury SUV (ExtrudeGeometry side profile + sloped glass greenhouse + spoked alloys)
function buildModernSUV(mats, tailLightMat, x, z) {
  const car = new THREE.Group();
  car.position.set(x, 0.04, z);
  addContactShadow(car, 2.55, 5.1, mats.shadowDisc, 0, 0.025, 0);

  // Side silhouette extruded along X axis (smooth hood, raked windshield, fastback tailgate)
  const shape = new THREE.Shape();
  shape.moveTo(-2.05, 0.28);
  shape.lineTo(2.05, 0.28);
  shape.quadraticCurveTo(2.18, 0.32, 2.15, 0.62);
  shape.quadraticCurveTo(2.12, 0.86, 1.9, 0.92);
  shape.lineTo(1.02, 0.98); // Hood slope
  shape.lineTo(0.45, 1.5); // Raked windshield
  shape.lineTo(-1.42, 1.52); // Roofline
  shape.quadraticCurveTo(-1.72, 1.48, -1.96, 1.0); // Rear hatch slope
  shape.quadraticCurveTo(-2.14, 0.88, -2.14, 0.48);
  shape.quadraticCurveTo(-2.14, 0.3, -2.05, 0.28);

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.86);
  bodyGeo.rotateY(Math.PI * 0.5); // Nose faces +Z toward gate
  const body = new THREE.Mesh(bodyGeo, mats.carPaint);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Dark tinted greenhouse window wraps
  addRounded(car, 1.68, 0.44, 2.02, 0.08, mats.carGlass, 0, 1.24, -0.34);
  // Roof rails
  [-0.64, 0.64].forEach((rx) => {
    addBox(car, 0.045, 0.045, 1.75, mats.chrome, rx, 1.61, -0.45);
  });
  // Wing mirrors
  [-1.02, 1.02].forEach((mx) => {
    addRounded(car, 0.22, 0.11, 0.14, 0.03, mats.carPaint, mx, 1.04, 0.66);
  });
  // Front grille + slim LED DRL blade
  addBox(car, 1.24, 0.26, 0.08, mats.rubber, 0, 0.6, 2.18);
  addBox(car, 1.2, 0.028, 0.09, mats.chrome, 0, 0.68, 2.18);
  addBox(car, 1.68, 0.065, 0.08, mats.interiorCeilingGlow, 0, 0.84, 2.13, { cast: false, receive: false });
  // Rear lightbar
  addBox(car, 1.62, 0.065, 0.08, tailLightMat, 0, 0.9, -2.14, { cast: false, receive: false });

  // 4 alloy wheels with flared wheel arches & multi-spoke rims
  [[-0.93, 1.32], [0.93, 1.32], [-0.93, -1.3], [0.93, -1.3]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.37, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.25, 22), mats.rubber);
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.27, 16), mats.chrome);
    rim.rotation.z = Math.PI * 0.5;
    wg.add(tire, rim);
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.035), mats.bronzeFrame);
      sp.rotation.x = (s * Math.PI) / 5;
      wg.add(sp);
    }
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
  // Rolled teal resort towel accent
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

  // Outer terrain apron (sits cleanly at y = -0.09)
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mats.grassOuter);
  outer.rotation.x = -Math.PI * 0.5;
  outer.position.y = -0.09;
  outer.receiveShadow = true;
  env.add(outer);

  // ---- Real Upscale Front Street & Stone Curb outside plot (Z: 13.4..21.4) ----
  const road = new THREE.Mesh(new THREE.BoxGeometry(120, 0.08, 7.6), mats.asphalt);
  road.position.set(0, -0.05, 18.0);
  road.receiveShadow = true;
  env.add(road);
  // Concrete street curbs + sidewalk apron
  addBox(env, 120, 0.14, 0.3, mats.concrete, 0, -0.01, 14.1, { cast: false, receive: true });
  addBox(env, 120, 0.14, 0.3, mats.concrete, 0, -0.01, 21.9, { cast: false, receive: true });
  addBox(env, 5.2, 0.08, 1.3, mats.paver, -9.7, -0.02, 13.65, { cast: false, receive: true });

  // Inner manicured lawn split cleanly around recessed pool basin (X: 1.8..9.2, Z: 3.0..7.4)
  addLawnStrip(env, -14.0, 14.0, -11.0, 3.0, mats.grass);
  addLawnStrip(env, -14.0, 1.8, 3.0, 7.4, mats.grass);
  addLawnStrip(env, 9.2, 14.0, 3.0, 7.4, mats.grass);
  addLawnStrip(env, -14.0, 14.0, 7.4, 13.0, mats.grass);

  // ---- Swimming Pool (Mosaic Basin + Real Planar-Reflective Three.js Water.js!) ----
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

  // Underwater cyan LED strips
  addBox(env, poolW - 0.6, 0.06, 0.04, mats.poolLed, poolCX, -0.26, 3.2, { cast: false, receive: false });
  addBox(env, poolW - 0.6, 0.06, 0.04, mats.poolLed, poolCX, -0.26, 7.2, { cast: false, receive: false });

  // Beveled travertine pool coping rim (top y = 0.24)
  addRounded(env, 8.2, 0.24, 0.42, 0.025, mats.copingStone, poolCX, 0.12, 2.79, { cast: false, receive: true });
  addRounded(env, 8.2, 0.24, 0.42, 0.025, mats.copingStone, poolCX, 0.12, 7.61, { cast: false, receive: true });
  addRounded(env, 0.42, 0.24, 4.4, 0.025, mats.copingStone, 1.59, 0.12, poolCZ, { cast: false, receive: true });
  addRounded(env, 0.42, 0.24, 4.4, 0.025, mats.copingStone, 9.41, 0.12, poolCZ, { cast: false, receive: true });

  // Real planar mirror + FBM normal wave Water shader (reflects actual villa, pergola, clouds & sun!)
  const waterGeo = new THREE.PlaneGeometry(poolW - 0.04, poolD - 0.04);
  const water = new Water(waterGeo, {
    textureWidth: 512,
    textureHeight: 512,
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

  // ---- Oiled Teak Patio Deck (top y = 0.22) ----
  addRounded(env, 12.2, 0.22, 3.2, 0.02, mats.woodDeck, 3.5, 0.11, 1.0, { cast: false, receive: true });
  addRounded(env, 4.0, 0.22, 5.2, 0.02, mats.woodDeck, -0.6, 0.11, 5.2, { cast: false, receive: true });

  env.add(buildPoolLounger(mats, 3.6, 1.35, 0));
  env.add(buildPoolLounger(mats, 5.4, 1.35, 0));
  addRounded(env, 0.56, 0.42, 0.56, 0.025, mats.woodDark, 4.5, 0.43, 1.35);
  // Glass carafe on poolside side table
  const carafe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.22, 10), mats.balustradeGlass);
  carafe.position.set(4.5, 0.75, 1.35);
  env.add(carafe);
  env.add(buildPatioUmbrella(mats, 4.5, 0.72));

  // Minimalist outdoor lounge sofa on west deck apron
  addRounded(env, 1.95, 0.34, 0.92, 0.06, mats.fabricTaupe, -0.9, 0.4, 4.2);
  addRounded(env, 1.95, 0.38, 0.22, 0.05, mats.fabricTaupe, -0.9, 0.68, 3.85);
  addRounded(env, 1.04, 0.28, 0.68, 0.03, mats.woodDark, -0.9, 0.36, 5.2);

  // ---- Driveway & Sculpted Luxury SUV (X: -12.3..-7.1, Z: -6.5..13.1) ----
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  addBox(env, 5.2, 0.1, 19.6, mats.paver, -9.7, 0.01, 3.3, { cast: false, receive: true });
  env.add(buildModernSUV(mats, tailLightMat, -9.5, -3.2));

  // Stepping stone walkway from pedestrian gate to villa entrance
  for (let i = 0; i < 9; i++) {
    addRounded(env, 1.48, 0.08, 0.78, 0.02, mats.paver, -4.6, 0.04, 11.4 - i * 1.25, { cast: false, receive: true });
  }

  // ---- Boundary Walls with Travertine Gate Pillars, Brass Plaque & Slatted Gate ----
  const wallH = 1.65;
  addBox(env, 28.4, wallH, 0.34, mats.concrete, 0, wallH * 0.5, -11.0);
  addBox(env, 0.34, wallH, 24.0, mats.concrete, -14.0, wallH * 0.5, 1.0);
  addBox(env, 0.34, wallH, 24.0, mats.concrete, 14.0, wallH * 0.5, 1.0);
  addBox(env, 1.7, wallH, 0.34, mats.concrete, -13.15, wallH * 0.5, 13.0);
  addBox(env, 1.5, wallH, 0.34, mats.concrete, -6.35, wallH * 0.5, 13.0);
  addBox(env, 17.6, wallH, 0.34, mats.concrete, 5.2, wallH * 0.5, 13.0);
  addBox(env, 17.7, 0.08, 0.4, mats.bronzeFrame, 5.2, wallH + 0.04, 13.0);

  // Travertine hero gate pillars + brushed-brass house address plaque ("A-14 AURA VILLA")
  addRounded(env, 0.9, 1.98, 0.58, 0.03, mats.travertine, -6.45, 0.99, 13.05);
  addRounded(env, 0.9, 1.98, 0.58, 0.03, mats.travertine, -3.1, 0.99, 13.05);
  addBox(env, 0.96, 0.08, 0.64, mats.bronzeFrame, -6.45, 2.02, 13.05);
  addBox(env, 0.96, 0.08, 0.64, mats.bronzeFrame, -3.1, 2.02, 13.05);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.3), mats.plaque);
  plaque.position.set(-3.1, 1.38, 13.35);
  env.add(plaque);
  // Subtle warm downlight glow above address plaque
  addBox(env, 0.42, 0.04, 0.09, mats.soffitGlow, -3.1, 1.62, 13.35, { cast: false, receive: false });

  // Modern slatted driveway gate (partially open)
  const gate = new THREE.Group();
  gate.position.set(-12.3, 0, 12.95);
  addBox(gate, 0.1, 1.48, 0.08, mats.bronzeFrame, 0.05, 0.78, 0);
  addBox(gate, 0.1, 1.48, 0.08, mats.bronzeFrame, 3.6, 0.78, 0);
  for (let i = 0; i < 9; i++) {
    addBox(gate, 3.55, 0.07, 0.05, mats.woodSlat, 1.82, 0.24 + i * 0.145, 0);
  }
  env.add(gate);

  // ---- Organic Botanical Trees (Instanced Alpha-Cutout Foliage!) + Hedges ----
  [
    [11.6, 0.4, 1.18],
    [11.5, -7.8, 1.08],
    [-11.6, -8.5, 1.24],
    [2.8, -9.2, 0.98],
    [11.6, 10.6, 0.92],
    [-17.5, 5.5, 1.35],
    [18.2, 4.2, 1.28],
    [17.5, -13.5, 1.4],
    [-15.5, -15.5, 1.42],
    [-2.5, -17.5, 1.36],
  ].forEach(([tx, tz, sc]) => addBotanicalTree(env, mats, tx, tz, sc, rng, cardCollector));

  // Distant perimeter tree belt for real horizon depth (replaces empty grey horizon!)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = 36 + rng() * 14;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad - 4;
    if (tz > 12 && tz < 25) continue; // Keep front road view completely clear
    addBotanicalTree(env, mats, tx, tz, 1.45 + rng() * 0.45, rng, cardCollector);
  }

  // Natural alpha-card leaf hedges along pool & perimeter walls
  addLeafHedge(2.8, 12.1, 12.5, 12.1, 0.9, rng, cardCollector);
  addLeafHedge(13.0, 1.5, 13.0, 7.8, 0.85, rng, cardCollector);
  addLeafHedge(13.0, -5.8, 13.0, -1.0, 0.78, rng, cardCollector);
  addLeafHedge(-2.4, 8.85, 2.5, 8.85, 0.65, rng, cardCollector);

  // Build ONE fast InstancedMesh for ALL alpha-cutout botanical cards!
  const cardGeo = new THREE.PlaneGeometry(1, 1);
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

  // Pathway Bollards
  [
    [-6.0, 10.8], [-6.0, 7.8], [-6.0, 4.8], [-6.0, 1.8],
    [1.8, 8.6], [5.5, 8.6], [9.2, 8.6],
    [-12.8, 8.2], [-12.8, 3.2],
  ].forEach(([bx, bz]) => env.add(buildBollard(mats, bx, bz)));

  // Soft muted neighboring architectural silhouettes deep in fog
  const ghostMass = new THREE.MeshStandardMaterial({ color: 0xbdb7ac, roughness: 0.96 });
  [
    [-38, -26, 14, 7.2, 10],
    [36, -28, 15, 7.8, 10],
    [-40, 29, 12, 6.2, 9],
    [38, 28, 13, 6.6, 9],
  ].forEach(([nx, nz, w, h, d]) => {
    addBox(env, w, h, d, ghostMass, nx, h * 0.5 - 0.09, nz, { cast: false, receive: false });
  });

  function update(elapsed) {
    water.material.uniforms.time.value = elapsed * 0.42;
    water.material.uniforms.sunDirection.value.copy(lighting.getSunDirection());
    water.material.uniforms.sunColor.value.copy(lighting.getSunColor());
    water.material.uniforms.waterColor.value.lerp(lighting.getWaterColor(), 0.08);
  }

  return {
    group: env,
    update,
    dispose() {
      water.dispose();
      ghostMass.dispose();
      tailLightMat.dispose();
    },
  };
}
