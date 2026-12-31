import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addRounded(parent, w, h, d, r, mat, x, y, z, { cast = true, receive = true, segs = 2 } = {}) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segs, r), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function addTroughPlanter(parent, mats, soilMat, x, y, z, length = 1.9, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Architectural matte dark-slate planter trough + subtle lip
  addRounded(g, length, 0.44, 0.42, 0.02, mats.concreteDark, 0, 0.22, 0);
  addBox(g, length + 0.03, 0.03, 0.45, mats.bronzeFrame, 0, 0.43, 0, { cast: false, receive: true });
  // Dark organic soil bed
  addBox(g, length - 0.08, 0.02, 0.34, soilMat, 0, 0.425, 0, { cast: false, receive: true });
  // Lush layered ornamental foliage clusters along the trough
  const count = Math.max(4, Math.round(length * 3.5));
  for (let i = 0; i < count; i++) {
    const px = -length * 0.4 + (i / (count - 1)) * (length * 0.8);
    const stemH = 0.28 + (i % 3) * 0.09;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, stemH, 5), mats.trunk);
    stem.position.set(px, 0.44 + stemH * 0.45, (i % 2 === 0 ? -1 : 1) * 0.05);
    g.add(stem);
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), mats.leafCard);
      card.position.set(px + (k - 1) * 0.07, 0.64 + (i % 2) * 0.08 + k * 0.04, (k - 1) * 0.06);
      card.rotation.set(-0.22 + k * 0.14, (i * 1.1 + k * 1.7), 0.15 - k * 0.12);
      g.add(card);
    }
  }
  parent.add(g);
}

function addLantern(parent, mats, glassMat, x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  // Base plate & top cap
  addBox(g, 0.18, 0.024, 0.18, mats.bronzeFrame, 0, 0.012, 0);
  addBox(g, 0.19, 0.022, 0.19, mats.bronzeFrame, 0, 0.34, 0);
  // 4 slim corner posts
  [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]].forEach(([px, pz]) => {
    addBox(g, 0.014, 0.32, 0.014, mats.bronzeFrame, px, 0.176, pz, { cast: false, receive: false });
  });
  // Top carry loop
  addBox(g, 0.09, 0.01, 0.01, mats.brass, 0, 0.385, 0, { cast: false, receive: false });
  // Clear glass sides
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.29, 0.148), glassMat);
  cage.position.set(0, 0.175, 0);
  g.add(cage);
  // Warm glowing pillar candle core
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 12), mats.soffitGlow);
  candle.position.set(0, 0.095, 0);
  g.add(candle);
  parent.add(g);
}

// Resort-grade upper balcony & east pergola terrace finishing:
// warm CC0 Poly Haven wood decking, pergola cafe string lights, trough planters,
// outdoor woven rugs, lanterns, under-handrail LED glow, and patio sofa set anchor.
export function buildBalcony(mats) {
  const ufY = 3.98;
  const deckY = ufY + 0.01; // 3.99 (top surface y = 4.00 -> strictly proud of concrete slab 3.98)
  const balc = new THREE.Group();
  balc.name = 'ResortBalconyAndTerrace';

  const texLoader = new THREE.TextureLoader();
  const maps = [];
  const loadTex = (url, isColor, rx, ry) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    maps.push(t);
    return t;
  };

  const deckColor = loadTex('/textures/balcony_deck_color.jpg', true, 1, 1);
  const deckNormal = loadTex('/textures/balcony_deck_normal.jpg', false, 1, 1);
  const deckRough = loadTex('/textures/balcony_deck_roughness.jpg', false, 1, 1);

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xe6cbb0,
    map: deckColor,
    normalMap: deckNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: deckRough,
    roughness: 0.62,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2a211a, roughness: 0.98 });

  // Subtle woven bouclé/jute outdoor rug canvas texture so rugs look tactile, never flat cream
  const rugCanvas = document.createElement('canvas');
  rugCanvas.width = 256;
  rugCanvas.height = 256;
  const rctx = rugCanvas.getContext('2d');
  rctx.fillStyle = '#c8beae';
  rctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    rctx.fillStyle = y % 8 === 0 ? 'rgba(92,80,66,0.12)' : 'rgba(255,250,242,0.10)';
    rctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 6) {
    rctx.fillStyle = x % 12 === 0 ? 'rgba(84,72,58,0.09)' : 'rgba(255,248,238,0.08)';
    rctx.fillRect(x, 0, 2, 256);
  }
  const rugTex = new THREE.CanvasTexture(rugCanvas);
  rugTex.colorSpace = THREE.SRGBColorSpace;
  rugTex.wrapS = THREE.RepeatWrapping;
  rugTex.wrapT = THREE.RepeatWrapping;
  rugTex.repeat.set(3.5, 2.5);
  maps.push(rugTex);

  const outdoorRugMat = new THREE.MeshStandardMaterial({
    color: 0xd5cab8,
    map: rugTex,
    roughness: 0.95,
    metalness: 0.0,
  });
  const lanternGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5e0,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.7 });
  const extraMats = [deckMat, soilMat, outdoorRugMat, lanternGlassMat, wireMat];

  // Helper that scales top-face UVs proportionally in world meters so every plank stays uniform
  const addDeckSlab = (w, d, x, z, rotatePlanks = false) => {
    const geo = new THREE.BoxGeometry(w, 0.02, d);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const tileM = 1.65;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(norm.getY(i)) > 0.5) {
        const px = pos.getX(i) + w * 0.5;
        const pz = pos.getZ(i) + d * 0.5;
        if (rotatePlanks) uv.setXY(i, pz / tileM, px / tileM);
        else uv.setXY(i, px / tileM, pz / tileM);
      }
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, deckMat);
    mesh.position.set(x, deckY, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    balc.add(mesh);
    return mesh;
  };

  // ---- 1. Full Clean Coated Wood Decking (plank_flooring_04, zero knots/nail dots!) ----
  addDeckSlab(19.56, 1.86, -2.78, 0.49, false);
  addDeckSlab(3.38, 7.34, 5.31, -4.11, false);
  addDeckSlab(7.72, 1.26, -0.26, -1.07, false);
  addDeckSlab(3.32, 7.34, -10.9, -4.11, false);

  // ---- 2. Subtle Warm Under-Handrail LED Glow Strip (Front Glass Balustrade) ----
  addBox(balc, 19.4, 0.018, 0.022, mats.soffitGlow, -2.8, ufY + 0.975, 1.445, { cast: false, receive: false });

  // ---- 3. Outdoor Woven Area Rugs with Subtle Bound Border (Front-West Lounge + East Pergola) ----
  const addWovenRug = (w, d, x, z) => {
    addRounded(balc, w + 0.06, 0.016, d + 0.06, 0.01, mats.bronzeFrame, x, ufY + 0.026, z, { cast: false, receive: true });
    addRounded(balc, w, 0.018, d, 0.008, outdoorRugMat, x, ufY + 0.03, z, { cast: false, receive: true });
  };
  // West side front lounge rug (completely clear of bedroom exit at x=-1.2 & pergola path to east!)
  addWovenRug(1.92, 1.44, -3.05, -0.32);
  addWovenRug(2.38, 1.72, 5.8, -2.55);

  // Side table styling (2 frosted tumblers + amber candle on balcony side table at -2.42, -0.78)
  const stTopY = ufY + 0.02 + 0.518;
  [-0.06, 0.065].forEach((ox, i) => {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, i === 0 ? 0.095 : 0.082, 12), lanternGlassMat);
    gl.position.set(-2.42 + ox, stTopY + (i === 0 ? 0.048 : 0.041), -0.78 + (i === 0 ? -0.04 : 0.05));
    balc.add(gl);
  });
  const miniCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.062, 12), mats.soffitGlow);
  miniCandle.position.set(-2.48, stTopY + 0.031, -0.7);
  balc.add(miniCandle);

  // ---- 4. Architectural Dark-Slate Trough Planters + Lush Greenery ----
  addTroughPlanter(balc, mats, soilMat, -5.65, ufY + 0.02, 1.12, 1.9, 0);
  addTroughPlanter(balc, mats, soilMat, -8.45, ufY + 0.02, 1.12, 1.95, 0);
  addTroughPlanter(balc, mats, soilMat, 5.22, ufY + 0.02, -4.85, 2.3, 0);

  // ---- 5. Matte-Black Architectural Outdoor Pillar Lanterns (out of walkway) ----
  addLantern(balc, mats, lanternGlassMat, 1.15, ufY + 0.02, 0.96, 1.0);
  addLantern(balc, mats, lanternGlassMat, -2.05, ufY + 0.02, 0.96, 0.92);
  addLantern(balc, mats, lanternGlassMat, 6.28, ufY + 0.02, 0.72, 1.08);
  const frontLanternGlow = new THREE.PointLight(0xffc985, 0.55, 4.4, 2);
  frontLanternGlow.position.set(-2.05, ufY + 0.55, 0.85);
  balc.add(frontLanternGlow);

  // ---- 6. East Pergola Warm Edison Cafe String Lights ----
  const strandZs = [-4.4, -3.1, -1.8, -0.5, 0.7];
  strandZs.forEach((sz, row) => {
    const start = new THREE.Vector3(3.62, ufY + 3.08, sz);
    const mid = new THREE.Vector3(5.22, ufY + 2.86 - (row % 2) * 0.05, sz);
    const end = new THREE.Vector3(6.82, ufY + 3.08, sz);
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.008, 6, false), wireMat);
    balc.add(wire);
    for (let b = 1; b <= 6; b++) {
      const pt = curve.getPoint(b / 7);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), mats.soffitGlow);
      bulb.position.set(pt.x, pt.y - 0.042, pt.z);
      balc.add(bulb);
    }
  });
  const pergolaGlow = new THREE.PointLight(0xffcb88, 0.85, 6.2, 2);
  pergolaGlow.position.set(5.2, ufY + 2.55, -2.0);
  balc.add(pergolaGlow);

  // ---- 7. Swappable Anchors: East Pergola Outdoor Sofa Set + Terrace Plant ----
  const patioSofaAnchor = new THREE.Group();
  patioSofaAnchor.name = 'anchor_patioSofaSet';
  patioSofaAnchor.position.set(5.8, ufY + 0.02, -2.55);
  // Minimal fallback (replaced by patio_sofa_set.glb)
  addRounded(patioSofaAnchor, 1.4, 0.36, 0.72, 0.06, mats.fabricLinen, 0, 0.18, 0);
  balc.add(patioSofaAnchor);

  const terracePlantAnchor = new THREE.Group();
  terracePlantAnchor.name = 'anchor_terracePlant';
  terracePlantAnchor.position.set(6.28, ufY + 0.02, -4.15);
  balc.add(terracePlantAnchor);

  return {
    group: balc,
    anchors: {
      patioSofaSet: patioSofaAnchor,
      terracePlant: terracePlantAnchor,
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
