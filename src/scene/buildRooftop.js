import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOF_STAIR } from './walkCollision.js';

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
  addRounded(g, length, 0.44, 0.4, 0.02, mats.concreteDark, 0, 0.22, 0);
  addBox(g, length + 0.03, 0.03, 0.43, mats.bronzeFrame, 0, 0.43, 0, { cast: false, receive: true });
  addBox(g, length - 0.08, 0.02, 0.32, soilMat, 0, 0.425, 0, { cast: false, receive: true });
  const count = Math.max(4, Math.round(length * 3.4));
  for (let i = 0; i < count; i++) {
    const px = -length * 0.4 + (i / (count - 1)) * (length * 0.8);
    const stemH = 0.28 + (i % 3) * 0.09;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, stemH, 5), mats.trunk);
    stem.position.set(px, 0.44 + stemH * 0.45, (i % 2 === 0 ? -1 : 1) * 0.045);
    g.add(stem);
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), mats.leafCard);
      card.position.set(px + (k - 1) * 0.07, 0.65 + (i % 2) * 0.08 + k * 0.04, (k - 1) * 0.055);
      card.rotation.set(-0.22 + k * 0.14, i * 1.15 + k * 1.7, 0.15 - k * 0.12);
      g.add(card);
    }
  }
  parent.add(g);
}

function addLantern(parent, mats, glassMat, x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  addBox(g, 0.18, 0.024, 0.18, mats.bronzeFrame, 0, 0.012, 0);
  addBox(g, 0.19, 0.022, 0.19, mats.bronzeFrame, 0, 0.34, 0);
  [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]].forEach(([px, pz]) => {
    addBox(g, 0.014, 0.32, 0.014, mats.bronzeFrame, px, 0.176, pz, { cast: false, receive: false });
  });
  addBox(g, 0.09, 0.01, 0.01, mats.brass, 0, 0.385, 0, { cast: false, receive: false });
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.29, 0.148), glassMat);
  cage.position.set(0, 0.175, 0);
  g.add(cage);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 12), mats.soffitGlow);
  candle.position.set(0, 0.095, 0);
  g.add(candle);
  parent.add(g);
}

// Complete Rooftop Sky Terrace (y = 7.60):
// porcelain paver walkways, coated walnut deck platform, full-height frameless glass sky-railing
// with warm LED handrail, west timber pergola + fire-pit lounge + Edison string lights,
// NW sundeck (twin teak loungers + cantilevered parasol), east sky bar & BBQ counter + bar stools,
// architectural gravel ballast framing the solar array & skylight, planters, lanterns & lift cap.
export function buildRooftop(mats) {
  const rtY = 7.6;
  const open = ROOF_STAIR.opening;
  const rt = new THREE.Group();
  rt.name = 'RooftopSkyTerrace';

  const texLoader = new THREE.TextureLoader();
  const maps = [];
  const loadTex = (url, isColor) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    maps.push(t);
    return t;
  };

  // Reuse already-downloaded CC0 Poly Haven maps for zero extra network bloat:
  // - concrete_tiles_02 (bath_floor_*) for porcelain sky-terrace pavers
  // - plank_flooring_04 (balcony_deck_*) for warm coated teak lounge & sundeck platform
  const tileColor = loadTex('/textures/bath_floor_color.jpg', true);
  const tileNormal = loadTex('/textures/bath_floor_normal.jpg', false);
  const tileRough = loadTex('/textures/bath_floor_roughness.jpg', false);

  const deckColor = loadTex('/textures/balcony_deck_color.jpg', true);
  const deckNormal = loadTex('/textures/balcony_deck_normal.jpg', false);
  const deckRough = loadTex('/textures/balcony_deck_roughness.jpg', false);

  const paverMat = new THREE.MeshStandardMaterial({
    color: 0xd8d1c7,
    map: tileColor,
    normalMap: tileNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: tileRough,
    roughness: 0.72,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xe6cbb0,
    map: deckColor,
    normalMap: deckNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: deckRough,
    roughness: 0.62,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const gravelColor = loadTex('/textures/roof_gravel_color.jpg', true);
  const gravelNormal = loadTex('/textures/roof_gravel_normal.jpg', false);
  const gravelRough = loadTex('/textures/roof_gravel_roughness.jpg', false);

  const gravelMat = new THREE.MeshStandardMaterial({
    color: 0xc2bcb2,
    map: gravelColor,
    normalMap: gravelNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: gravelRough,
    roughness: 0.96,
    metalness: 0.0,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x3b3128,
    map: gravelColor,
    normalMap: gravelNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.98,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff9b38,
    emissive: 0xff6e18,
    emissiveIntensity: 2.2,
    roughness: 0.4,
  });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.7 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x232629, roughness: 0.32, metalness: 0.82 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.28, metalness: 0.88 });
  const stoneTopMat = new THREE.MeshStandardMaterial({
    color: 0xe6ddd0,
    normalMap: tileNormal,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughness: 0.42,
    metalness: 0.02,
  });

  // High-res realistic monocrystalline silicon solar panel canvas texture (6x10 wafer cells + busbars)
  const solC = document.createElement('canvas');
  solC.width = 512;
  solC.height = 512;
  const sctx = solC.getContext('2d');
  // White/silver outer backsheet margin
  sctx.fillStyle = '#d4dce6';
  sctx.fillRect(0, 0, 512, 512);
  const cols = 6;
  const rows = 10;
  const pad = 10;
  const gap = 4;
  const cw = (512 - pad * 2 - gap * (cols - 1)) / cols;
  const ch = (512 - pad * 2 - gap * (rows - 1)) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (cw + gap);
      const y = pad + r * (ch + gap);
      // Deep midnight-indigo silicon gradient with subtle per-cell wafer tint variation
      const grad = sctx.createLinearGradient(x, y, x + cw, y + ch);
      const shift = ((r * 7 + c * 13) % 5) * 2;
      grad.addColorStop(0, `rgb(${10 + shift},${26 + shift},${52 + shift * 2})`);
      grad.addColorStop(0.55, `rgb(${16 + shift},${42 + shift},${78 + shift * 2})`);
      grad.addColorStop(1, `rgb(${9 + shift},${23 + shift},${48 + shift * 2})`);
      sctx.fillStyle = grad;
      sctx.fillRect(x, y, cw, ch);
      // Fine horizontal silver collector fingers
      sctx.fillStyle = 'rgba(205,220,238,0.22)';
      for (let f = 1; f < 6; f++) {
        sctx.fillRect(x + 2, y + (ch / 6) * f, cw - 4, 1);
      }
      // 4 crisp vertical silver busbars per wafer
      sctx.fillStyle = 'rgba(225,235,248,0.72)';
      for (let b = 1; b <= 4; b++) {
        sctx.fillRect(x + (cw / 5) * b - 0.8, y, 1.5, ch);
      }
      // Chamfered diamond white corner marks typical of monocrystalline cells
      sctx.fillStyle = '#d4dce6';
      const cm = 4;
      [[x, y], [x + cw, y], [x, y + ch], [x + cw, y + ch]].forEach(([vx, vy]) => {
        sctx.beginPath();
        sctx.moveTo(vx, vy);
        sctx.lineTo(vx + (vx === x ? cm : -cm), vy);
        sctx.lineTo(vx, vy + (vy === y ? cm : -cm));
        sctx.closePath();
        sctx.fill();
      });
    }
  }
  const solarTex = new THREE.CanvasTexture(solC);
  solarTex.colorSpace = THREE.SRGBColorSpace;
  solarTex.anisotropy = 8;
  maps.push(solarTex);
  const solarCellMat = new THREE.MeshPhysicalMaterial({
    map: solarTex,
    roughness: 0.14,
    metalness: 0.45,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.45,
  });
  const skyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ec6da,
    roughness: 0.04,
    metalness: 0.18,
    reflectivity: 1.0,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.62,
    envMapIntensity: 1.85,
  });
  const lanternGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5e0,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  // Tactile woven outdoor rug canvas texture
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
  rugTex.repeat.set(4.5, 3.8);
  maps.push(rugTex);
  const rugMat = new THREE.MeshStandardMaterial({ color: 0xd5cab8, map: rugTex, roughness: 0.95 });

  const extraMats = [paverMat, deckMat, gravelMat, soilMat, emberMat, wireMat, steelMat, alumMat, stoneTopMat, solarCellMat, skyGlassMat, lanternGlassMat, rugMat];

  // Helper for uniform world-scaled top UVs (zero texture stretching)
  const addScaledSlab = (w, d, h, x, y, z, mat, tileM = 1.8) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(norm.getY(i)) > 0.5) {
        uv.setXY(i, (pos.getX(i) + w * 0.5) / tileM, (pos.getZ(i) + d * 0.5) / tileM);
      }
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    rt.add(mesh);
    return mesh;
  };

  // ---- 1. Full Rooftop Porcelain Paver Floor (split around stair opening!) ----
  const rMinX = -10.12;
  const rMaxX = 4.92;
  const rMinZ = -7.72;
  const rMaxZ = 0.32;
  const pY = rtY + 0.008;
  addScaledSlab(open.minX - rMinX, rMaxZ - rMinZ, 0.016, (rMinX + open.minX) * 0.5, pY, (rMinZ + rMaxZ) * 0.5, paverMat, 1.9);
  addScaledSlab(rMaxX - open.maxX, rMaxZ - rMinZ, 0.016, (open.maxX + rMaxX) * 0.5, pY, (rMinZ + rMaxZ) * 0.5, paverMat, 1.9);
  addScaledSlab(open.maxX - open.minX, open.minZ - rMinZ, 0.016, (open.minX + open.maxX) * 0.5, pY, (rMinZ + open.minZ) * 0.5, paverMat, 1.9);
  addScaledSlab(open.maxX - open.minX, rMaxZ - open.maxZ, 0.016, (open.minX + open.maxX) * 0.5, pY, (open.maxZ + rMaxZ) * 0.5, paverMat, 1.9);

  // Raised Warm Coated Wood Deck Platform for West Sky Lounge + NW Sundeck
  const deckTopY = rtY + 0.032;
  addScaledSlab(4.65, 7.52, 0.024, -7.58, rtY + 0.02, -3.72, deckMat, 1.65);
  // Crisp matte-bronze perimeter edge trim around the wood platform
  addBox(rt, 4.69, 0.028, 0.03, mats.bronzeFrame, -7.58, rtY + 0.022, 0.045, { cast: false, receive: true });
  addBox(rt, 4.69, 0.028, 0.03, mats.bronzeFrame, -7.58, rtY + 0.022, -7.485, { cast: false, receive: true });
  addBox(rt, 0.03, 0.028, 7.56, mats.bronzeFrame, -5.24, rtY + 0.022, -3.72, { cast: false, receive: true });
  addBox(rt, 0.03, 0.028, 7.56, mats.bronzeFrame, -9.91, rtY + 0.022, -3.72, { cast: false, receive: true });

  // ---- 2. Full-Height Frameless Glass Sky-Railing + Warm LED Handrail (all 4 sides) ----
  const railBaseY = 8.03;
  const gH = 0.64; // 0.42 parapet + 0.64 glass = 1.06 m total architectural railing height
  const gTopY = railBaseY + gH;
  const railX0 = -10.15;
  const railX1 = 4.95;
  const railZ0 = -7.75;
  const railZ1 = 0.35;
  const rW = railX1 - railX0;
  const rD = railZ1 - railZ0;
  const rCx = (railX0 + railX1) * 0.5;
  const rCz = (railZ0 + railZ1) * 0.5;

  // Corner & intermediate matte-bronze vertical glass posts
  [[railX0, railZ1], [railX1, railZ1], [railX1, railZ0], [railX0, railZ0]].forEach(([px, pz]) => {
    addBox(rt, 0.06, gH + 0.04, 0.06, mats.bronzeFrame, px, railBaseY + gH * 0.5, pz);
  });
  [railZ1, railZ0].forEach((bz) => {
    addBox(rt, rW + 0.06, 0.04, 0.07, mats.bronzeFrame, rCx, gTopY, bz);
    addBox(rt, rW - 0.1, 0.016, 0.02, mats.soffitGlow, rCx, gTopY - 0.024, bz + (bz > rCz ? -0.02 : 0.02), {
      cast: false,
      receive: false,
    });
    for (let sx = railX0 + 2.4; sx < railX1 - 1.0; sx += 2.5) {
      addBox(rt, 0.055, 0.14, 0.1, mats.brass, sx, railBaseY + 0.07, bz, { cast: false, receive: false });
    }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(rW - 0.08, gH - 0.04), mats.balustradeGlass);
    pane.position.set(rCx, railBaseY + gH * 0.5, bz);
    rt.add(pane);
  });
  [railX1, railX0].forEach((bx) => {
    addBox(rt, 0.07, 0.04, rD + 0.06, mats.bronzeFrame, bx, gTopY, rCz);
    addBox(rt, 0.02, 0.016, rD - 0.1, mats.soffitGlow, bx + (bx > rCx ? -0.02 : 0.02), gTopY - 0.024, rCz, {
      cast: false,
      receive: false,
    });
    for (let sz = railZ0 + 1.8; sz < railZ1 - 0.8; sz += 2.2) {
      addBox(rt, 0.1, 0.14, 0.055, mats.brass, bx, railBaseY + 0.07, sz, { cast: false, receive: false });
    }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(rD - 0.08, gH - 0.04), mats.balustradeGlass);
    pane.position.set(bx, railBaseY + gH * 0.5, rCz);
    pane.rotation.y = Math.PI * 0.5;
    rt.add(pane);
  });

  // ---- 3. West Sky Pergola Lounge + Edison Cafe Lights + Fire-Pit Coffee Table ----
  const skyPerg = new THREE.Group();
  skyPerg.name = 'RooftopSkyPergola';
  const pgX0 = -9.7;
  const pgX1 = -5.45;
  const pgZ0 = -4.05;
  const pgZ1 = -0.15;
  const pgW = pgX1 - pgX0;
  const pgD = pgZ1 - pgZ0;
  const pgCx = (pgX0 + pgX1) * 0.5;
  const pgCz = (pgZ0 + pgZ1) * 0.5;
  const pgH = 2.68;
  const pgTop = deckTopY + pgH;

  // 4 steel posts + perimeter frame beams
  [[pgX0, pgZ0], [pgX1, pgZ0], [pgX0, pgZ1], [pgX1, pgZ1]].forEach(([px, pz]) => {
    addBox(skyPerg, 0.12, pgH, 0.12, mats.bronzeFrame, px, deckTopY + pgH * 0.5, pz);
    addBox(skyPerg, 0.18, 0.04, 0.18, mats.brass, px, deckTopY + 0.02, pz, { cast: false, receive: true });
  });
  addBox(skyPerg, pgW + 0.16, 0.16, 0.14, mats.bronzeFrame, pgCx, pgTop, pgZ0);
  addBox(skyPerg, pgW + 0.16, 0.16, 0.14, mats.bronzeFrame, pgCx, pgTop, pgZ1);
  addBox(skyPerg, 0.14, 0.16, pgD + 0.16, mats.bronzeFrame, pgX0, pgTop, pgCz);
  addBox(skyPerg, 0.14, 0.16, pgD + 0.16, mats.bronzeFrame, pgX1, pgTop, pgCz);
  // Warm walnut louvers across the sky pergola roof
  for (let i = 0; i < 12; i++) {
    const lz = pgZ0 + 0.25 + (i / 11) * (pgD - 0.5);
    addBox(skyPerg, pgW - 0.08, 0.11, 0.075, mats.woodSlat, pgCx, pgTop + 0.02, lz);
  }
  // Catenary Edison cafe string lights under the sky pergola
  [-3.55, -2.55, -1.55, -0.65].forEach((sz, row) => {
    const start = new THREE.Vector3(pgX0 + 0.08, pgTop - 0.08, sz);
    const mid = new THREE.Vector3(pgCx, pgTop - 0.34 - (row % 2) * 0.04, sz);
    const end = new THREE.Vector3(pgX1 - 0.08, pgTop - 0.08, sz);
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    skyPerg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.008, 6, false), wireMat));
    for (let b = 1; b <= 6; b++) {
      const pt = curve.getPoint(b / 7);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), mats.soffitGlow);
      bulb.position.set(pt.x, pt.y - 0.042, pt.z);
      skyPerg.add(bulb);
    }
  });
  const skyPergGlow = new THREE.PointLight(0xffcb88, 1.0, 7.6, 2);
  skyPergGlow.position.set(pgCx, pgTop - 0.55, pgCz);
  skyPerg.add(skyPergGlow);
  rt.add(skyPerg);

  // Bound woven outdoor rug under the pergola sofa + fire pit
  addRounded(rt, 3.16, 0.016, 2.86, 0.01, mats.bronzeFrame, -7.58, deckTopY + 0.006, -2.08, { cast: false, receive: true });
  addRounded(rt, 3.08, 0.018, 2.78, 0.008, rugMat, -7.58, deckTopY + 0.01, -2.08, { cast: false, receive: true });

  // Real copper outdoor fire-pit bowl anchor (`fire_pit_bowl.glb` with volcanic rock & flame)
  const firePitAnchor = new THREE.Group();
  firePitAnchor.name = 'anchor_firePitBowl';
  firePitAnchor.position.set(-6.9, deckTopY + 0.01, -2.08);
  const fireGlow = new THREE.PointLight(0xff8c3a, 1.1, 4.8, 2);
  fireGlow.position.set(0, 0.72, 0);
  firePitAnchor.add(fireGlow);
  rt.add(firePitAnchor);

  // ---- 4. NW Sundeck Side Table Between Twin Loungers ----
  const lt = new THREE.Group();
  lt.position.set(-7.75, deckTopY, -5.92);
  addRounded(lt, 0.42, 0.38, 0.42, 0.02, mats.woodDark, 0, 0.19, 0);
  addRounded(lt, 0.44, 0.03, 0.44, 0.01, mats.travertine, 0, 0.395, 0);
  [-0.07, 0.07].forEach((ox, i) => {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, i === 0 ? 0.095 : 0.082, 12), lanternGlassMat);
    gl.position.set(ox, 0.455, i === 0 ? -0.04 : 0.05);
    lt.add(gl);
  });
  rt.add(lt);

  // ---- 5. East Sky Bar & BBQ Counter (clear of stair exit & lift overrun!) ----
  const bar = new THREE.Group();
  bar.name = 'RooftopSkyBar';
  const bx = 4.1;
  const bz = -3.45;
  const bDepth = 0.86;
  const bLen = 3.65;
  // Recessed bronze toe-kick + warm LED strip glow
  addBox(bar, bDepth - 0.12, 0.1, bLen - 0.12, mats.bronzeFrame, bx + 0.04, rtY + 0.05, bz, { cast: false, receive: true });
  addBox(bar, 0.02, 0.02, bLen - 0.24, mats.soffitGlow, bx - bDepth * 0.5 + 0.08, rtY + 0.09, bz, { cast: false, receive: false });
  // Dark-walnut slatted cabinet body facing the bar stools
  addRounded(bar, bDepth - 0.1, 0.88, bLen, 0.015, mats.woodDark, bx + 0.05, rtY + 0.54, bz);
  for (let i = 0; i < 24; i++) {
    const sz = bz - bLen * 0.47 + (i / 23) * (bLen * 0.94);
    addBox(bar, 0.032, 0.78, 0.042, mats.woodSlat, bx - bDepth * 0.5 + 0.09, rtY + 0.52, sz, { cast: false, receive: true });
  }
  // Seamless honed cream-stone bar countertop with generous west bar overhang
  addRounded(bar, bDepth + 0.18, 0.055, bLen + 0.12, 0.01, stoneTopMat, bx - 0.03, rtY + 1.005, bz);
  // Subtle brass counter lip strip
  addBox(bar, 0.018, 0.02, bLen + 0.06, mats.brass, bx - bDepth * 0.5 - 0.11, rtY + 0.99, bz, { cast: false, receive: false });
  // Built-in matte-black stainless grill / BBQ cooktop + brushed-brass knobs
  addRounded(bar, 0.52, 0.032, 0.72, 0.006, steelMat, bx + 0.05, rtY + 1.042, bz - 0.88);
  for (let g = -3; g <= 3; g++) {
    addBox(bar, 0.44, 0.016, 0.02, mats.bronzeFrame, bx + 0.05, rtY + 1.06, bz - 0.88 + g * 0.085, { cast: false, receive: true });
  }
  [-0.22, -0.07, 0.07, 0.22].forEach((kz) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.024, 12), mats.brass);
    knob.rotation.z = Math.PI * 0.5;
    knob.position.set(bx - 0.22, rtY + 1.045, bz - 0.88 + kz);
    bar.add(knob);
  });
  // Built-in bar prep sink + brushed-brass gooseneck faucet
  addRounded(bar, 0.44, 0.016, 0.46, 0.006, mats.bronzeFrame, bx + 0.05, rtY + 1.036, bz + 0.82, { cast: false, receive: true });
  addBox(bar, 0.36, 0.014, 0.38, steelMat, bx + 0.05, rtY + 1.042, bz + 0.82, { cast: false, receive: true });
  const faucetPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.28, 12), mats.brass);
  faucetPipe.position.set(bx + 0.28, rtY + 1.17, bz + 0.82);
  const faucetArch = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.013, 10, 18, Math.PI), mats.brass);
  faucetArch.position.set(bx + 0.19, rtY + 1.31, bz + 0.82);
  bar.add(faucetPipe, faucetArch);
  // Decorative tray with tumblers & candle in the bar center
  addRounded(bar, 0.22, 0.02, 0.36, 0.006, mats.bronzeFrame, bx + 0.02, rtY + 1.042, bz - 0.02, { cast: false, receive: true });
  [-0.08, 0.06].forEach((oz, i) => {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.11 - i * 0.015, 12), lanternGlassMat);
    gl.position.set(bx + 0.02, rtY + 1.105, bz - 0.02 + oz);
    bar.add(gl);
  });
  // Bar ambience provided by warm LED toe-kick & sky pergola light (saves fragment shader cost)
  rt.add(bar);

  // ---- 6. Solar Utility & Skylight Gravel Ballast Frame + Realistic Monocrystalline Solar Array ----
  const gravelTopY = rtY + 0.04;
  addScaledSlab(7.14, 2.86, 0.04, -1.55, rtY + 0.02, -5.22, gravelMat, 0.8);
  addBox(rt, 7.2, 0.06, 0.05, mats.bronzeFrame, -1.55, rtY + 0.03, -6.65, { cast: false, receive: true });
  addBox(rt, 7.2, 0.06, 0.05, mats.bronzeFrame, -1.55, rtY + 0.03, -3.79, { cast: false, receive: true });
  addBox(rt, 0.05, 0.06, 2.91, mats.bronzeFrame, -5.12, rtY + 0.03, -5.22, { cast: false, receive: true });
  addBox(rt, 0.05, 0.06, 2.91, mats.bronzeFrame, 2.02, rtY + 0.03, -5.22, { cast: false, receive: true });

  // 2x3 tilted monocrystalline solar panels on raised dual-rail aluminum racking & concrete ballast feet
  const solGroup = new THREE.Group();
  solGroup.name = 'RooftopSolarArray';
  const tilt = 0.28; // ~16 deg south-facing tilt
  const sinT = Math.sin(tilt);
  const pw = 1.56;
  const pd = 1.08;
  const railCenterY = gravelTopY + 0.36;
  for (let row = 0; row < 2; row++) {
    const rz = -5.85 + row * 1.38;
    // Continuous brushed-aluminum horizontal mounting rails spanning all 3 panels in the row
    [-0.3, 0.3].forEach((dz) => {
      const ry = railCenterY - dz * sinT - 0.038;
      addBox(solGroup, 5.2, 0.036, 0.042, alumMat, -2.35, ry, rz + dz, { cast: true, receive: true });
    });
    // Row conduit pipe connecting down neatly into gravel bed
    addBox(solGroup, 5.1, 0.022, 0.022, steelMat, -2.35, gravelTopY + 0.035, rz - 0.44, { cast: false, receive: true });

    for (let col = 0; col < 3; col++) {
      const px = -4.15 + col * 1.8;
      // Concrete ballast blocks + exact-height steel tripod struts touching rail underside cleanly
      [-0.56, 0.56].forEach((lx) => {
        [-0.3, 0.3].forEach((dz) => {
          const topY = railCenterY - dz * sinT - 0.054;
          const legH = Math.max(0.08, topY - (gravelTopY + 0.05));
          addBox(solGroup, 0.2, 0.06, 0.24, mats.concreteDark, px + lx, gravelTopY + 0.03, rz + dz, { cast: false, receive: true });
          addBox(solGroup, 0.036, legH, 0.036, steelMat, px + lx, gravelTopY + 0.05 + legH * 0.5, rz + dz, { cast: true, receive: true });
        });
      });

      // Properly tilted panel assembly (single Group so frame + cell glass + clamps NEVER drift apart!)
      const pGroup = new THREE.Group();
      pGroup.position.set(px, railCenterY, rz);
      pGroup.rotation.x = tilt;
      // Dark backsheet base plate
      addBox(pGroup, pw - 0.04, 0.018, pd - 0.04, steelMat, 0, -0.008, 0, { cast: true, receive: true });
      // Crisp silicon cell wafer plane strictly recessed inside the aluminum frame
      const cellPane = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.08, pd - 0.08), solarCellMat);
      cellPane.rotation.x = -Math.PI * 0.5;
      cellPane.position.set(0, 0.009, 0);
      pGroup.add(cellPane);
      // 4 extruded brushed anodized-aluminum perimeter frame rails
      const fH = 0.038;
      const fT = 0.038;
      addBox(pGroup, pw, fH, fT, alumMat, 0, 0.002, -pd * 0.5 + fT * 0.5, { cast: false, receive: true });
      addBox(pGroup, pw, fH, fT, alumMat, 0, 0.002, pd * 0.5 - fT * 0.5, { cast: false, receive: true });
      addBox(pGroup, fT, fH, pd, alumMat, -pw * 0.5 + fT * 0.5, 0.002, 0, { cast: false, receive: true });
      addBox(pGroup, fT, fH, pd, alumMat, pw * 0.5 - fT * 0.5, 0.002, 0, { cast: false, receive: true });
      // Center micro-divider bar for authentic dual-bus solar module look
      addBox(pGroup, 0.018, 0.014, pd - 0.08, alumMat, 0, 0.008, 0, { cast: false, receive: false });
      solGroup.add(pGroup);
    }
  }
  rt.add(solGroup);

  // Raised architectural skylight curb + central mullion cross-bar + sky-reflective glass
  const skyGroup = new THREE.Group();
  skyGroup.name = 'RooftopSkylight';
  skyGroup.position.set(1.2, gravelTopY, -5.75);
  addBox(skyGroup, 1.48, 0.24, 1.38, mats.bronzeFrame, 0, 0.12, 0);
  const skyPane = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.22), skyGlassMat);
  skyPane.rotation.x = -Math.PI * 0.5;
  skyPane.position.set(0, 0.245, 0);
  addBox(skyGroup, 1.38, 0.028, 0.04, alumMat, 0, 0.252, 0, { cast: false, receive: true });
  addBox(skyGroup, 0.04, 0.028, 1.28, alumMat, 0, 0.252, 0, { cast: false, receive: true });
  skyGroup.add(skyPane);
  rt.add(skyGroup);

  // Lift overrun bulkhead sleek bronze coping cap + warm threshold strip
  addBox(rt, 1.28, 0.06, 1.26, mats.bronzeFrame, 2.7, 8.48, -6.51);
  addBox(rt, 0.9, 0.02, 0.03, mats.soffitGlow, 2.7, 7.64, -5.9, { cast: false, receive: false });

  // ---- 7. Perimeter Trough Planters + Real Freestanding BBQ Grill + Real Candle Lanterns ----
  addTroughPlanter(rt, mats, soilMat, -2.75, rtY + 0.016, -0.08, 2.3, 0);
  addTroughPlanter(rt, mats, soilMat, 0.95, rtY + 0.016, -0.08, 2.2, 0);
  addTroughPlanter(rt, mats, soilMat, -2.55, rtY + 0.016, -7.25, 2.6, 0);
  addTroughPlanter(rt, mats, soilMat, -9.62, rtY + 0.016, -4.35, 1.45, Math.PI * 0.5);

  // Real steel freestanding BBQ smoker grill (`bbq_grill.glb`) beside the north end of the Sky Bar
  const bbqGrillAnchor = new THREE.Group();
  bbqGrillAnchor.name = 'anchor_bbqGrill';
  bbqGrillAnchor.position.set(4.15, rtY + 0.016, -6.38);
  rt.add(bbqGrillAnchor);

  // Real X-frame candle lantern anchors (`outdoor_lantern.glb`)
  const rooftopLanternAnchors = [
    [3.65, rtY + 0.016, -0.15],
    [-5.18, rtY + 0.016, -0.12],
    [-1.05, rtY + 0.016, -3.55],
    [-5.55, rtY + 0.016, -6.95],
  ].map(([lx, ly, lz], i) => {
    const g = new THREE.Group();
    g.name = `anchor_rooftopLantern_${i}`;
    g.position.set(lx, ly, lz);
    g.userData = { rotY: i * 0.6 };
    rt.add(g);
    return g;
  });

  // ---- 8. Swappable GLB Anchors ----
  const roofSofaBenchAnchor = new THREE.Group();
  roofSofaBenchAnchor.name = 'anchor_roofSofaBench';
  roofSofaBenchAnchor.position.set(-8.42, deckTopY + 0.01, -2.08);
  rt.add(roofSofaBenchAnchor);

  const sunLoungerAnchors = [
    [-8.55, -5.85],
    [-6.95, -5.85],
  ].map(([lx, lz], i) => {
    const g = new THREE.Group();
    g.name = `anchor_sunLounger_${i}`;
    g.position.set(lx, deckTopY, lz);
    g.userData = { rotY: 0 };
    rt.add(g);
    return g;
  });

  const patioUmbrellaAnchor = new THREE.Group();
  patioUmbrellaAnchor.name = 'anchor_patioUmbrella';
  patioUmbrellaAnchor.position.set(-8.85, deckTopY, -6.62);
  rt.add(patioUmbrellaAnchor);

  const barStoolAnchors = [-4.45, -3.45, -2.45].map((sz, i) => {
    const g = new THREE.Group();
    g.name = `anchor_barStool_${i}`;
    g.position.set(3.26, rtY + 0.016, sz);
    g.userData = { rotY: 0 };
    rt.add(g);
    return g;
  });

  const rooftopPlantAnchors = [
    [2.15, -0.35],
    [-4.85, -7.12],
  ].map(([px, pz], i) => {
    const g = new THREE.Group();
    g.name = `anchor_rooftopPlant_${i}`;
    g.position.set(px, rtY + 0.016, pz);
    g.userData = { rotY: i * 1.4 };
    rt.add(g);
    return g;
  });

  return {
    group: rt,
    anchors: {
      roofSofaBench: roofSofaBenchAnchor,
      sunLoungers: sunLoungerAnchors,
      patioUmbrella: patioUmbrellaAnchor,
      barStools: barStoolAnchors,
      rooftopPlants: rooftopPlantAnchors,
      firePitBowl: firePitAnchor,
      bbqGrill: bbqGrillAnchor,
      rooftopLanterns: rooftopLanternAnchors,
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
