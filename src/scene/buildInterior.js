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

function addIndoorPlant(parent, mats, x, y, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.44, 14), mats.concreteDark);
  pot.position.y = 0.22;
  pot.castShadow = true;
  g.add(pot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 1.05, 6), mats.trunk);
  stem.position.y = 0.85;
  g.add(stem);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), mats.leafCard);
    card.position.set(Math.cos(a) * 0.16, 1.28 + (i % 2) * 0.22, Math.sin(a) * 0.16);
    card.rotation.set(-0.2 + (i % 3) * 0.14, a, 0.2);
    g.add(card);
  }
  parent.add(g);
}

function addSplitAC(parent, mats, x, y, z, rotY = 0, width = 1.0) {
  const ac = new THREE.Group();
  ac.name = 'SplitAirConditioner';
  ac.position.set(x, y, z);
  ac.rotation.y = rotY;
  // Subtle realistic satin-polymer micro-grain on AC casing & switches
  const acWhite = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.36, metalness: 0.04 });
  const acLed = new THREE.MeshStandardMaterial({
    color: 0xdff5ff,
    emissive: 0x7fd4ff,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  // Shadow-gap rear mounting plate + sculpted matte-white curved body
  addBox(ac, width - 0.06, 0.23, 0.025, mats.bronzeFrame, 0, 0, -0.095, { cast: false, receive: false });
  addRounded(ac, width, 0.285, 0.205, 0.042, acWhite, 0, 0, 0.01, { cast: true, receive: true });
  // Recessed dark air-outlet plenum + angled louvered vane
  addBox(ac, width - 0.1, 0.042, 0.06, mats.bronzeFrame, 0, -0.105, 0.088, { cast: false, receive: false });
  const vane = addBox(ac, width - 0.12, 0.012, 0.05, acWhite, 0, -0.118, 0.112, { cast: false, receive: false });
  vane.rotation.x = 0.45;
  // Minimalist glowing temperature indicator strip on right-front corner
  addBox(ac, 0.085, 0.028, 0.01, mats.bronzeFrame, width * 0.34, 0.015, 0.112, { cast: false, receive: false });
  addBox(ac, 0.046, 0.012, 0.008, acLed, width * 0.34, 0.015, 0.116, { cast: false, receive: false });
  // Top intake grille line
  addBox(ac, width - 0.14, 0.01, 0.09, mats.bronzeFrame, 0, 0.14, -0.01, { cast: false, receive: false });
  parent.add(ac);
  return [acWhite, acLed];
}

function addBarStool(parent, mats, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addRounded(g, 0.38, 0.06, 0.34, 0.02, mats.fabricLinen, 0, 0.66, 0);
  addRounded(g, 0.36, 0.18, 0.05, 0.02, mats.fabricLinen, 0, 0.78, 0.15);
  [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]].forEach(([lx, lz]) => {
    addBox(g, 0.024, 0.64, 0.024, mats.bronzeFrame, lx, 0.32, lz);
  });
  addBox(g, 0.28, 0.02, 0.02, mats.brass, 0, 0.22, -0.12, { cast: false, receive: false });
  parent.add(g);
}

function addWallPlate(parent, mats, x, y, z, rotY = 0, type = 'switch') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.42, metalness: 0.08 });
  if (type === 'thermostat') {
    addRounded(g, 0.125, 0.125, 0.018, 0.012, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
    addBox(g, 0.095, 0.095, 0.008, mats.oledScreenMat ?? mats.bronzeFrame, 0, 0, 0.01, { cast: false, receive: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.024, 0.031, 24), mats.soffitGlow);
    ring.position.set(0, 0, 0.0155);
    g.add(ring);
  } else if (type === 'outlet') {
    addRounded(g, 0.125, 0.08, 0.012, 0.005, mats.brass, 0, 0, 0, { cast: false, receive: false });
    addBox(g, 0.112, 0.068, 0.012, plateMat, 0, 0, 0.003, { cast: false, receive: false });
    [-0.028, 0.028].forEach((sx) => {
      addBox(g, 0.028, 0.028, 0.008, mats.bronzeFrame, sx, 0, 0.009, { cast: false, receive: false });
    });
  } else {
    addRounded(g, 0.088, 0.088, 0.012, 0.005, mats.brass, 0, 0, 0, { cast: false, receive: false });
    addBox(g, 0.076, 0.076, 0.012, plateMat, 0, 0, 0.003, { cast: false, receive: false });
    [-0.015, 0.015].forEach((rx) => {
      addBox(g, 0.022, 0.044, 0.01, plateMat, rx, 0, 0.009, { cast: false, receive: false });
    });
  }
  parent.add(g);
  return plateMat;
}

function createMinimalistArtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  // Subtle fine woven canvas grain + organic paper fiber + impasto acrylic texture
  ctx.fillStyle = '#efe9de';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(90,74,58,0.032)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, y, canvas.width, 1);
  }
  for (let x = 0; x < canvas.width; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? 'rgba(90,74,58,0.028)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(x, 0, 1, canvas.height);
  }
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90,74,58,0.04)' : 'rgba(255,255,255,0.055)';
    ctx.fillRect(Math.random() * 512, Math.random() * 680, 2, 2);
  }
  // Minimalist terracotta architectural arch
  ctx.fillStyle = '#b47452';
  ctx.beginPath();
  ctx.arc(240, 290, 145, Math.PI, 0);
  ctx.lineTo(385, 565);
  ctx.lineTo(95, 565);
  ctx.closePath();
  ctx.fill();
  // Soft sage balance circle
  ctx.fillStyle = '#5c726b';
  ctx.beginPath();
  ctx.arc(345, 225, 68, 0, Math.PI * 2);
  ctx.fill();
  // Bold charcoal linework overlay
  ctx.strokeStyle = '#24201c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(255, 420, 130, 0.15 * Math.PI, 1.35 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#24201c';
  ctx.fillRect(110, 520, 290, 10);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Dedicated modular interior architecture & furnishings for both floors.
// Exposes named anchor groups (`livingSofa`, `masterBed`) so real .glb files
// can auto-replace the procedural placeholders without modifying room geometry.
export function buildInterior(mats) {
  const interior = new THREE.Group();
  interior.name = 'AuraVillaInterior';

  // Scanned CC0 Poly Haven engineered oak floor PBR maps (warm indoor planks vs outdoor teak deck)
  const texLoader = new THREE.TextureLoader();
  const oakMaps = [];
  const loadOakMap = (url, isColor) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3.2, 2.2);
    t.anisotropy = 4;
    oakMaps.push(t);
    return t;
  };
  const oakColor = loadOakMap('/textures/oak_floor_color.jpg', true);
  const oakNormal = loadOakMap('/textures/oak_floor_normal.jpg', false);
  const oakRough = loadOakMap('/textures/oak_floor_roughness.jpg', false);

  // Real scanned CC0 Poly Haven raw limewash plaster (white_plaster_02) matching the bathroom's raw plaster look
  // + real micro-grain rolled plaster (painted_plaster_wall) for wainscoting insets & ceiling
  const loadPlasterMap = (url, isColor, rx, ry, ox = 0, oy = 0) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.offset.set(ox, oy);
    t.anisotropy = 4;
    oakMaps.push(t);
    return t;
  };
  const bpCol = loadPlasterMap('/textures/bedroom_plaster_color.jpg', true, 2.2, 1.35, 0.13, 0.27);
  const bpNor = loadPlasterMap('/textures/bedroom_plaster_normal.jpg', false, 2.2, 1.35, 0.13, 0.27);
  const bpRgh = loadPlasterMap('/textures/bedroom_plaster_roughness.jpg', false, 2.2, 1.35, 0.13, 0.27);

  // Shifted repeat/offset variant so east/west/partition walls NEVER repeat the same mark as north wall
  const bpAltCol = bpCol.clone();
  bpAltCol.needsUpdate = true;
  bpAltCol.repeat.set(1.55, 1.25);
  bpAltCol.offset.set(0.57, 0.41);
  const bpAltNor = bpNor.clone();
  bpAltNor.needsUpdate = true;
  bpAltNor.repeat.set(1.55, 1.25);
  bpAltNor.offset.set(0.57, 0.41);
  const bpAltRgh = bpRgh.clone();
  bpAltRgh.needsUpdate = true;
  bpAltRgh.repeat.set(1.55, 1.25);
  bpAltRgh.offset.set(0.57, 0.41);
  oakMaps.push(bpAltCol, bpAltNor, bpAltRgh);

  const cpCol = loadPlasterMap('/textures/ceiling_plaster_color.jpg', true, 2.6, 1.85, 0.31, 0.19);
  const cpNor = loadPlasterMap('/textures/ceiling_plaster_normal.jpg', false, 2.6, 1.85, 0.31, 0.19);
  const cpRgh = loadPlasterMap('/textures/ceiling_plaster_roughness.jpg', false, 2.6, 1.85, 0.31, 0.19);

  // 100% physical raw Venetian limewash plaster (ZERO fake emissive self-glow!)
  const bedPlasterMat = new THREE.MeshStandardMaterial({
    color: 0xece0d2,
    map: bpCol,
    normalMap: bpNor,
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: bpRgh,
    roughness: 0.96,
    metalness: 0.0,
  });
  const bedPlasterAltMat = new THREE.MeshStandardMaterial({
    color: 0xe6d9c9,
    map: bpAltCol,
    normalMap: bpAltNor,
    normalScale: new THREE.Vector2(1.12, 1.12),
    roughnessMap: bpAltRgh,
    roughness: 0.96,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bedCeilingMat = new THREE.MeshStandardMaterial({
    color: 0xf7f4ef,
    map: cpCol,
    normalMap: cpNor,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: cpRgh,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.82,
  });

  const oakFloorMat = new THREE.MeshStandardMaterial({
    color: 0xe6d7c3,
    map: oakColor,
    normalMap: oakNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: oakRough,
    roughness: 0.56,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const artTex = createMinimalistArtTexture();
  // Re-use subtle linen weave canvas bump for authentic acrylic-on-canvas gallery feel
  const artMat = new THREE.MeshStandardMaterial({
    map: artTex,
    bumpMap: artTex,
    bumpScale: 0.008,
    roughness: 0.86,
    metalness: 0.0,
  });
  const extraPlateMats = [];
  extraPlateMats.push(bedPlasterMat, bedPlasterAltMat, bedCeilingMat);

  // Real scanned CC0 Poly Haven walnut veneer 1K PBR for ALL bedroom wood furniture, slats, doors & frames
  const wnCol = loadPlasterMap('/textures/walnut_wood_color.jpg', true, 1.0, 2.2, 0.11, 0.07);
  const wnNor = loadPlasterMap('/textures/walnut_wood_normal.jpg', false, 1.0, 2.2, 0.11, 0.07);
  const wnRgh = loadPlasterMap('/textures/walnut_wood_roughness.jpg', false, 1.0, 2.2, 0.11, 0.07);
  const realWalnutMat = new THREE.MeshStandardMaterial({
    color: 0xc89a70,
    map: wnCol,
    normalMap: wnNor,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: wnRgh,
    roughness: 0.56,
    metalness: 0.02,
  });
  const realWalnutDarkMat = new THREE.MeshStandardMaterial({
    color: 0x6b472f,
    map: wnCol,
    normalMap: wnNor,
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: wnRgh,
    roughness: 0.52,
    metalness: 0.03,
  });
  extraPlateMats.push(realWalnutMat, realWalnutDarkMat);

  // Realistic veined Calacatta/Carrara honed cream marble canvas texture (for East mirror console top!)
  const mbC = document.createElement('canvas');
  mbC.width = 512; mbC.height = 512;
  const mctx = mbC.getContext('2d');
  mctx.fillStyle = '#ece6dc';
  mctx.fillRect(0, 0, 512, 512);
  // Soft mineral clouding + organic diagonal veins
  for (let i = 0; i < 6; i++) {
    mctx.strokeStyle = i % 2 === 0 ? 'rgba(130,122,110,0.20)' : 'rgba(176,154,122,0.16)';
    mctx.lineWidth = i % 3 === 0 ? 4.5 : 1.8;
    mctx.beginPath();
    let vx = (i * 97) % 512;
    let vy = 0;
    mctx.moveTo(vx, vy);
    for (let s = 1; s <= 18; s++) {
      vx += Math.sin(s * 0.9 + i * 2.1) * 26 + 10;
      vy = (s / 18) * 512;
      mctx.lineTo(vx, vy);
    }
    mctx.stroke();
  }
  const mbTex = new THREE.CanvasTexture(mbC);
  mbTex.colorSpace = THREE.SRGBColorSpace;
  mbTex.anisotropy = 4;
  oakMaps.push(mbTex);
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mbTex,
    roughness: 0.24,
    metalness: 0.04,
    envMapIntensity: 1.18,
  });
  const oledScreenMat = new THREE.MeshStandardMaterial({
    color: 0x0c1015,
    roughness: 0.12,
    metalness: 0.45,
  });
  const cabinetMat = new THREE.MeshStandardMaterial({
    color: 0x4b4640,
    roughness: 0.58,
    metalness: 0.06,
  });
  const wardrobeMat = new THREE.MeshStandardMaterial({
    color: 0xbcb3a7,
    roughness: 0.72,
    metalness: 0.02,
  });
  const bookMats = [
    new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x355e66, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0xb89668, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0xdfd8cb, roughness: 0.85 }),
  ];

  // =========================================================================
  // 1. GROUND FLOOR — LIVING LOUNGE, DINING AREA & OPEN KITCHEN (Photoreal Pass)
  // Bounds: X [-5.94, 5.14], Z [-7.20, -1.25], Floor y = 0.28, Ceiling y = 3.40
  // =========================================================================
  const gfY = 0.28;
  const gfFloorTop = gfY + 0.02; // 0.30
  const gfH = 3.3;
  const gfMid = gfY + gfH * 0.5;
  const gf = new THREE.Group();
  gf.name = 'GroundFloorInterior';

  // Warm scanned oak interior flooring + soft perimeter & furniture contact AO overlay
  const gfFloor = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.02, 6.02), oakFloorMat);
  gfFloor.position.set(-0.4, gfY + 0.01, -4.26);
  gfFloor.receiveShadow = true;
  gf.add(gfFloor);

  const gfAoC = document.createElement('canvas');
  gfAoC.width = 512;
  gfAoC.height = 288;
  const gfAoCtx = gfAoC.getContext('2d');
  gfAoCtx.clearRect(0, 0, 512, 288);
  const gfEdge = (x0, y0, x1, y1, a) => {
    const g = gfAoCtx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(18,14,10,${a})`);
    g.addColorStop(1, 'rgba(18,14,10,0)');
    gfAoCtx.fillStyle = g;
    gfAoCtx.fillRect(0, 0, 512, 288);
  };
  gfEdge(0, 0, 0, 32, 0.32); // north wall
  gfEdge(0, 0, 32, 0, 0.32); // west wall
  const gfSpot = (wx, wz, rx, rz, a) => {
    const cx = ((wx + 5.95) / 11.1) * 512;
    const cy = ((wz + 7.27) / 6.02) * 288;
    const prx = (rx / 11.1) * 512;
    const pry = (rz / 6.02) * 288;
    gfAoCtx.save();
    gfAoCtx.translate(cx, cy);
    gfAoCtx.scale(1, pry / prx);
    const g = gfAoCtx.createRadialGradient(0, 0, prx * 0.22, 0, 0, prx);
    g.addColorStop(0, `rgba(16,12,9,${a})`);
    g.addColorStop(0.65, `rgba(16,12,9,${a * 0.45})`);
    g.addColorStop(1, 'rgba(16,12,9,0)');
    gfAoCtx.fillStyle = g;
    gfAoCtx.beginPath();
    gfAoCtx.arc(0, 0, prx, 0, Math.PI * 2);
    gfAoCtx.fill();
    gfAoCtx.restore();
  };
  gfSpot(-0.15, -4.95, 1.85, 0.95, 0.42); // sofa
  gfSpot(-0.15, -3.72, 0.80, 0.52, 0.30); // coffee table
  gfSpot(1.75, -5.25, 0.38, 0.38, 0.3); // floor lamp
  gfSpot(2.7, -6.5, 0.72, 0.72, 0.36); // glass lift shaft
  gfSpot(4.52, -3.2, 0.85, 1.65, 0.34); // staircase footprint
  gfSpot(-5.66, -2.95, 0.48, 1.25, 0.38); // media console
  gfSpot(-4.99, -5.35, 1.2, 0.62, 0.42); // kitchen peninsula
  gfSpot(-4.94, -6.88, 1.2, 0.48, 0.4); // rear kitchen counter
  gfSpot(-5.45, -1.75, 0.48, 0.48, 0.32); // monstera plant
  gfSpot(0.0, -6.65, 0.48, 0.48, 0.32); // palm plant
  const gfAoTex = new THREE.CanvasTexture(gfAoC);
  gfAoTex.colorSpace = THREE.SRGBColorSpace;
  oakMaps.push(gfAoTex);
  const gfAoMat = new THREE.MeshBasicMaterial({
    map: gfAoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  extraPlateMats.push(gfAoMat);
  const gfFloorAo = new THREE.Mesh(new THREE.PlaneGeometry(11.1, 6.02), gfAoMat);
  gfFloorAo.rotation.x = -Math.PI * 0.5;
  gfFloorAo.position.set(-0.4, gfFloorTop + 0.003, -4.26);
  gf.add(gfFloorAo);

  // Scanned limewash plaster North wall (1-2.4mm wave, continuous around powder doorway, ZERO emissive!)
  const addGfNorthPlaster = (w, h, xCenter, yCenter) => {
    const geo = new THREE.PlaneGeometry(w, h, Math.max(4, Math.round(w * 2)), 8);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const wx = xCenter + pos.getX(i);
      const wy = yCenter + pos.getY(i);
      pos.setZ(i, Math.sin(wx * 1.4 + wy * 0.8) * 0.002 + Math.cos(wx * 3.1 - wy * 2.2) * 0.001);
      uv.setXY(i, (wx + 5.95) / 3.4, (wy - gfY) / 2.6);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, bedPlasterMat);
    m.position.set(xCenter, yCenter, -7.2);
    m.receiveShadow = true;
    gf.add(m);
  };
  addGfNorthPlaster(2.3, gfH - 0.18, -4.8, gfMid); // behind kitchen (x = -5.95..-3.65)
  addGfNorthPlaster(7.9, gfH - 0.18, 1.2, gfMid); // main living/dining wall (x = -2.75..5.15)
  addGfNorthPlaster(0.92, 0.94, -3.2, gfY + 2.66); // continuous lintel over powder doorway

  // Shifted scanned plaster West wall (zero repeating mark!) + walnut slat TV accent panel
  const gfWestGeo = new THREE.PlaneGeometry(6.0, gfH - 0.18, 12, 8);
  const gfWestPos = gfWestGeo.attributes.position;
  for (let i = 0; i < gfWestPos.count; i++) {
    gfWestPos.setZ(i, Math.sin(gfWestPos.getX(i) * 1.6 + gfWestPos.getY(i) * 0.7) * 0.0016);
  }
  gfWestGeo.computeVertexNormals();
  const gfWestWall = new THREE.Mesh(gfWestGeo, bedPlasterAltMat);
  gfWestWall.rotation.y = Math.PI * 0.5;
  gfWestWall.position.set(-5.93, gfMid, -4.26);
  gfWestWall.receiveShadow = true;
  gf.add(gfWestWall);

  // Scanned Venetian limewash plaster East wall behind the staircase (1-2 mm organic wave, zero flat grey wall)
  const gfEastGeo = new THREE.PlaneGeometry(6.0, gfH - 0.18, 12, 8);
  const gfEastPos = gfEastGeo.attributes.position;
  for (let i = 0; i < gfEastPos.count; i++) {
    gfEastPos.setZ(i, Math.sin(gfEastPos.getX(i) * 1.45 - gfEastPos.getY(i) * 0.85) * 0.0018);
  }
  gfEastGeo.computeVertexNormals();
  const gfEastWall = new THREE.Mesh(gfEastGeo, bedPlasterAltMat);
  gfEastWall.rotation.y = -Math.PI * 0.5;
  gfEastWall.position.set(5.13, gfMid, -4.26);
  gfEastWall.receiveShadow = true;
  gf.add(gfEastWall);

  // Scanned micro-grain plaster ceiling + matte-bronze perimeter baseboards
  const gfCeil = new THREE.Mesh(new THREE.PlaneGeometry(11.1, 6.0), bedCeilingMat);
  gfCeil.rotation.x = Math.PI * 0.5;
  gfCeil.position.set(-0.4, gfY + gfH - 0.16, -4.26);
  gfCeil.receiveShadow = true;
  gf.add(gfCeil);

  addBox(gf, 2.3, 0.09, 0.024, mats.bronzeFrame, -4.8, gfFloorTop + 0.045, -7.188, { cast: false, receive: true });
  addBox(gf, 7.9, 0.09, 0.024, mats.bronzeFrame, 1.2, gfFloorTop + 0.045, -7.188, { cast: false, receive: true });
  addBox(gf, 0.024, 0.09, 5.96, mats.bronzeFrame, -5.918, gfFloorTop + 0.045, -4.26, { cast: false, receive: true });
  addBox(gf, 0.024, 0.09, 5.96, mats.bronzeFrame, 5.118, gfFloorTop + 0.045, -4.26, { cast: false, receive: true });

  // Framed woven-canvas minimalist gallery artwork on north wall behind sofa (replaces flat stretched mural!)
  addBox(gf, 1.62, 1.98, 0.036, mats.bronzeFrame, -0.15, gfY + 1.88, -7.18, { cast: false, receive: true });
  const gfArt = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.86), artMat);
  gfArt.position.set(-0.15, gfY + 1.88, -7.158);
  gf.add(gfArt);

  // Flush brushed-brass light switches (powder doorway latch side & front glass entry)
  extraPlateMats.push(addWallPlate(gf, mats, -2.55, gfY + 1.18, -7.188, 0, 'switch'));
  extraPlateMats.push(addWallPlate(gf, mats, -5.916, gfY + 1.18, -1.62, Math.PI * 0.5, 'switch'));

  // ---- Living Lounge (real GLB rug, sofa, Noguchi coffee table, floor lamp, vase, books & candle!) ----
  const gfRugAnchor = new THREE.Group();
  gfRugAnchor.name = 'anchor_gfLivingRug';
  gfRugAnchor.position.set(-0.15, gfFloorTop + 0.002, -4.35);
  gfRugAnchor.userData = { rotY: 0.015, scale: 1.0 };
  addRounded(gfRugAnchor, 4.3, 0.02, 3.1, 0.01, mats.fabricTaupe, 0, 0.01, 0, { cast: false, receive: true });
  gf.add(gfRugAnchor);

  const livingSofaAnchor = new THREE.Group();
  livingSofaAnchor.name = 'anchor_livingSofa';
  livingSofaAnchor.position.set(-0.15, gfFloorTop, -4.95);
  addRounded(livingSofaAnchor, 3.25, 0.4, 1.0, 0.08, mats.fabricLinen, 0, 0.22, -0.15);
  addRounded(livingSofaAnchor, 3.25, 0.48, 0.26, 0.07, mats.fabricLinen, 0, 0.62, -0.52);
  gf.add(livingSofaAnchor);

  // Real sculptural Noguchi glass & walnut coffee table (`coffee_table.glb`) centered with wide front walkway (>= 1.9 m clear to glass wall)
  const coffeeTableAnchor = new THREE.Group();
  coffeeTableAnchor.name = 'anchor_coffeeTable';
  coffeeTableAnchor.position.set(-0.15, gfFloorTop, -3.72);
  addRounded(coffeeTableAnchor, 1.15, 0.04, 0.82, 0.02, realWalnutDarkMat, 0, 0.35, 0);
  gf.add(coffeeTableAnchor);

  const gfVaseAnchor = new THREE.Group();
  gfVaseAnchor.name = 'anchor_gfCeramicVase';
  gfVaseAnchor.position.set(0.08, gfFloorTop + 0.355, -3.72);
  gfVaseAnchor.userData = { rotY: 0.5, scale: 1.0 };
  gf.add(gfVaseAnchor);

  const gfBooksAnchor = new THREE.Group();
  gfBooksAnchor.name = 'anchor_gfBooks';
  gfBooksAnchor.position.set(-0.38, gfFloorTop + 0.355, -3.69);
  gfBooksAnchor.userData = { rotY: -0.22, scale: 1.15 };
  gf.add(gfBooksAnchor);

  // Real tripod floor lamp (`floor_lamp.glb`, reuses existing GLB — 0 KB extra!)
  const gfFloorLampAnchor = new THREE.Group();
  gfFloorLampAnchor.name = 'anchor_gfFloorLamp';
  gfFloorLampAnchor.position.set(1.75, gfFloorTop, -5.25);
  gfFloorLampAnchor.userData = { rotY: -0.45, scale: 1.0 };
  gf.add(gfFloorLampAnchor);

  // West Wall Scanned-Walnut Media Console (3 misaligned doors + brass pulls + marble top) + OLED TV + soundbar + backlit halo
  const tvCon = new THREE.Group();
  tvCon.name = 'LivingMediaConsole';
  tvCon.position.set(-5.67, gfFloorTop, -2.95);
  addBox(tvCon, 0.36, 0.08, 1.9, mats.bronzeFrame, -0.02, 0.04, 0, { cast: false, receive: true });
  addRounded(tvCon, 0.42, 0.36, 2.0, 0.008, realWalnutDarkMat, 0, 0.26, 0, { cast: true, receive: true });
  addRounded(tvCon, 0.44, 0.032, 2.04, 0.006, marbleMat, 0, 0.456, 0, { cast: true, receive: true });
  [-0.64, 0, 0.64].forEach((dz, i) => {
    const dx = i === 1 ? -0.0016 : i === 0 ? 0.0018 : -0.0008;
    const door = addRounded(tvCon, 0.022, 0.32, 0.62, 0.004, realWalnutMat, 0.214 + dx, 0.26, dz, { cast: false, receive: true });
    door.rotation.y = (i - 1) * 0.002;
    addRounded(tvCon, 0.016, 0.016, 0.16, 0.004, mats.brass, 0.236 + dx, 0.34, dz, { cast: false, receive: false });
  });
  // Slim matte-black Dolby Atmos soundbar centered on console top
  addRounded(tvCon, 0.09, 0.056, 0.92, 0.01, mats.bronzeFrame, 0.04, 0.5, 0, { cast: false, receive: true });
  gf.add(tvCon);

  // Real scented candle on console top (`scented_candle.glb`)
  const gfCandleAnchor = new THREE.Group();
  gfCandleAnchor.name = 'anchor_gfScentedCandle';
  gfCandleAnchor.position.set(-5.64, gfFloorTop + 0.472, -3.62);
  gfCandleAnchor.userData = { rotY: 0.4, scale: 1.05 };
  gf.add(gfCandleAnchor);

  // Vertical walnut acoustic slat feature panel behind wall-mounted OLED TV
  for (let i = 0; i < 16; i++) {
    const sz = -3.88 + i * 0.124;
    const dx = ((i % 3) - 1) * 0.002;
    addBox(gf, 0.032, 2.02, 0.068, i % 2 === 0 ? realWalnutMat : realWalnutDarkMat, -5.908 + dx, gfY + 1.44, sz, { cast: false, receive: true });
  }
  // Wall-mounted OLED TV + warm backlit LED halo
  addBox(gf, 0.018, 0.98, 1.66, mats.soffitGlow, -5.885, gfY + 1.38, -2.95, { cast: false, receive: false });
  addBox(gf, 0.048, 0.96, 1.62, mats.bronzeFrame, -5.855, gfY + 1.38, -2.95, { cast: false, receive: false });
  addBox(gf, 0.052, 0.9, 1.56, oledScreenMat, -5.845, gfY + 1.38, -2.95, { cast: false, receive: false });

  // Living Room real GLB Split Inverter AC (`split_ac.glb`) mounted flush above TV
  const splitAcAnchors = [];
  const gfAcAnchor = new THREE.Group();
  gfAcAnchor.name = 'anchor_splitAC_living';
  gfAcAnchor.position.set(-5.812, gfY + 2.58, -2.95);
  gfAcAnchor.rotation.y = Math.PI * 0.5;
  gfAcAnchor.userData = { rotY: 0, scale: 1.08 };
  const gfAcFallback = new THREE.Group();
  extraPlateMats.push(...addSplitAC(gfAcFallback, mats, 0, 0.16, 0, 0, 1.1));
  gfAcAnchor.add(gfAcFallback);
  gf.add(gfAcAnchor);
  splitAcAnchors.push(gfAcAnchor);

  // Scanned 3-tone walnut slat privacy screen east of powder doorway + bronze top/bottom channels
  addBox(gf, 0.09, 0.032, 0.88, mats.bronzeFrame, -2.28, gfFloorTop + 0.016, -6.7, { cast: false, receive: true });
  addBox(gf, 0.09, 0.032, 0.88, mats.bronzeFrame, -2.28, gfY + gfH - 0.18, -6.7, { cast: false, receive: true });
  for (let i = 0; i < 4; i++) {
    const dx = ((i % 3) - 1) * 0.002;
    addBox(gf, 0.06, gfH - 0.22, 0.135, i % 2 === 0 ? realWalnutMat : realWalnutDarkMat, -2.28 + dx, gfMid - 0.02, -7.02 + i * 0.215, {
      cast: true,
      receive: true,
    });
  }

  // ---- Open Kitchen Peninsula (3-tone fluted walnut, marble waterfall w/ REAL sink cutout, `kitchen_sink.glb`, 3 real `bar_stool.glb`!) ----
  const pHoleX0 = -5.19;
  const pHoleX1 = -4.51;
  const pHoleZ0 = -5.56;
  const pHoleZ1 = -5.14;
  // Recessed dark bronze toe-kick + warm under-lip LED strip
  addBox(gf, 1.82, 0.09, 0.64, mats.bronzeFrame, -4.99, gfFloorTop + 0.045, -5.35, { cast: false, receive: true });
  addBox(gf, 1.76, 0.018, 0.018, mats.soffitGlow, -4.99, gfFloorTop + 0.085, -5.02, { cast: false, receive: false });
  // Split walnut carcass cleanly beneath the hollow stainless sink bowl (zero wood clipping!)
  addRounded(gf, pHoleX0 - -5.94, 0.81, 0.76, 0.01, realWalnutDarkMat, (-5.94 + pHoleX0) * 0.5, gfFloorTop + 0.495, -5.35);
  addRounded(gf, -4.04 - pHoleX1, 0.81, 0.76, 0.01, realWalnutDarkMat, (pHoleX1 + -4.04) * 0.5, gfFloorTop + 0.495, -5.35);
  addRounded(gf, pHoleX1 - pHoleX0, 0.54, 0.76, 0.01, realWalnutDarkMat, (pHoleX0 + pHoleX1) * 0.5, gfFloorTop + 0.36, -5.35);
  addBox(gf, pHoleX1 - pHoleX0, 0.27, 0.04, realWalnutDarkMat, (pHoleX0 + pHoleX1) * 0.5, gfFloorTop + 0.765, -4.99, { cast: false, receive: true });
  // Fluted vertical walnut slats along the south bar-facing front
  for (let i = 0; i < 18; i++) {
    const sx = -5.88 + i * 0.104;
    const dz = ((i % 3) - 1) * 0.0018;
    addBox(gf, 0.042, 0.76, 0.026, i % 2 === 0 ? realWalnutMat : realWalnutDarkMat, sx, gfFloorTop + 0.48, -4.96 + dz, {
      cast: false,
      receive: true,
    });
  }
  // Calacatta marble waterfall slab cut cleanly around the real stainless double-bowl sink!
  const kpTopY = gfY + 0.94;
  const kpH = 0.056;
  addBox(gf, pHoleX0 - -5.97, kpH, 0.84, marbleMat, (-5.97 + pHoleX0) * 0.5, kpTopY, -5.35);
  addBox(gf, -4.01 - pHoleX1, kpH, 0.84, marbleMat, (pHoleX1 + -4.01) * 0.5, kpTopY, -5.35);
  addBox(gf, pHoleX1 - pHoleX0, kpH, pHoleZ0 - -5.77, marbleMat, (pHoleX0 + pHoleX1) * 0.5, kpTopY, (-5.77 + pHoleZ0) * 0.5);
  addBox(gf, pHoleX1 - pHoleX0, kpH, -4.93 - pHoleZ1, marbleMat, (pHoleX0 + pHoleX1) * 0.5, kpTopY, (pHoleZ1 + -4.93) * 0.5);
  addBox(gf, 0.07, 0.94, 0.84, marbleMat, -4.01, gfY + 0.49, -5.35);

  // REAL `kitchen_sink.glb` (82 KB stainless double-bowl sink w/ faucet facing South over bowl!)
  const gfSinkAnchor = new THREE.Group();
  gfSinkAnchor.name = 'anchor_gfKitchenSink';
  gfSinkAnchor.position.set(-4.85, kpTopY + kpH * 0.5, -5.35);
  gfSinkAnchor.userData = { rotY: -Math.PI * 0.5, scale: 0.94 };
  gf.add(gfSinkAnchor);

  // 3 REAL `bar_stool.glb` stools facing North (-Z) toward the peninsula overhang (organic slight angle!)
  const gfBarStoolAnchors = [-5.35, -4.82, -4.29].map((sx, i) => {
    const g = new THREE.Group();
    g.name = `anchor_gfBarStool_${i}`;
    g.position.set(sx, gfFloorTop, -4.7);
    g.userData = { rotY: Math.PI * 0.5 + (i - 1) * 0.06, scale: 0.98 };
    gf.add(g);
    return g;
  });

  // ---- Architectural Scanned-Walnut & Glass Staircase + Marble Landing + Glass Lift Shaft ----
  const stairGroup = new THREE.Group();
  stairGroup.name = 'VillaStairsAndLift';

  // Subtle walnut tone variant for Normiepedia §7 tread-to-tread grain & shade realism
  const stairWalnutWarmMat = realWalnutMat.clone();
  stairWalnutWarmMat.color.setHex(0xb4845a);
  stairWalnutWarmMat.roughness = 0.5;
  extraPlateMats.push(stairWalnutWarmMat);
  const stairTreadMats = [realWalnutMat, stairWalnutWarmMat, realWalnutDarkMat];

  // Lower flight: 8 solid scanned-walnut treads (x = 3.96..5.12, cleanly behind the x = 3.84 glass balustrade)
  const lowerSteps = 8;
  for (let s = 0; s < lowerSteps; s++) {
    const t = s / (lowerSteps - 1);
    const sy = gfFloorTop + 0.14 + t * 1.66;
    const sz = THREE.MathUtils.lerp(-2.22, -4.32, t);
    const jitterX = ((s % 3) - 1) * 0.0014;
    const treadMat = stairTreadMats[s % stairTreadMats.length];

    // Sculpted overhanging walnut tread with 1.8 cm architectural nosing
    const tread = addRounded(stairGroup, 1.16, 0.068, 0.34, 0.009, treadMat, 4.54 + jitterX, sy, sz);
    tread.rotation.z = ((s % 2) * 2 - 1) * 0.002;
    // Slim brushed-brass inlay strip recessed beneath nosing edge
    addBox(stairGroup, 1.12, 0.012, 0.012, mats.brass, 4.54, sy - 0.036, sz + 0.155, {
      cast: false,
      receive: false,
    });
    // Crisp closed limewash-plaster riser & structural step body (replaces blue-streaked solid bronze blocks)
    const riserH = Math.max(0.14, sy - gfFloorTop - 0.034);
    addBox(stairGroup, 1.12, riserH, 0.28, bedPlasterAltMat, 4.55, gfFloorTop + riserH * 0.5, sz - 0.03, {
      cast: false,
      receive: true,
    });
  }

  // Mid-level honed-marble architectural landing (x = 3.92..5.12 — flush behind x = 3.84 glass, ZERO protrusion!)
  addRounded(stairGroup, 1.2, 0.12, 1.08, 0.014, marbleMat, 4.52, 2.08, -4.88);
  addBox(stairGroup, 1.21, 0.032, 1.09, mats.bronzeFrame, 4.52, 2.01, -4.88, { cast: false, receive: true });
  // Structural plastered pedestal supporting landing cleanly to floor
  addBox(stairGroup, 1.14, 1.72, 1.02, bedPlasterAltMat, 4.54, gfFloorTop + 0.86, -4.88, {
    cast: false,
    receive: true,
  });
  addBox(stairGroup, 1.12, 0.016, 0.022, mats.soffitGlow, 4.52, 1.988, -4.35, { cast: false, receive: false });

  // Upper flight: 8 scanned-walnut treads ascending cleanly from landing (y = 2.20..3.38)
  const upperSteps = 8;
  for (let s = 0; s < upperSteps; s++) {
    const t = s / (upperSteps - 1);
    const sy = 2.2 + t * 1.16;
    const sz = THREE.MathUtils.lerp(-5.48, -6.96, t);
    const treadMat = stairTreadMats[(s + 1) % stairTreadMats.length];
    const tread = addRounded(stairGroup, 1.16, 0.068, 0.31, 0.009, treadMat, 4.54, sy, sz);
    tread.rotation.z = ((s % 2) * 2 - 1) * 0.0018;
    // Closed plastered riser + structural soffit step beneath each upper tread
    addBox(stairGroup, 1.12, 0.175, 0.25, bedPlasterAltMat, 4.55, sy - 0.115, sz - 0.02, {
      cast: false,
      receive: true,
    });
  }

  // Open transparent low-iron glass balustrade with SLIM dark bronze perimeter rails ONLY (no opaque wall!)
  const balX = 3.84;
  const balZCenter = -4.58;
  const balLen = 5.04;
  const balH = 3.12;
  const balMidY = gfFloorTop + balH * 0.5;
  const stairGlass = new THREE.Mesh(new THREE.PlaneGeometry(balLen - 0.08, balH - 0.1), mats.balustradeGlass);
  stairGlass.rotation.y = Math.PI * 0.5;
  stairGlass.position.set(balX, balMidY, balZCenter);
  stairGroup.add(stairGlass);
  // Slim bottom bronze floor shoe channel + top ceiling channel + 3 vertical structural mullions
  addBox(stairGroup, 0.056, 0.075, balLen, mats.bronzeFrame, balX, gfFloorTop + 0.0375, balZCenter, { cast: false, receive: true });
  addBox(stairGroup, 0.056, 0.056, balLen, mats.bronzeFrame, balX, gfFloorTop + balH - 0.028, balZCenter, { cast: false, receive: false });
  [-2.08, -4.58, -7.08].forEach((mz) => {
    addBox(stairGroup, 0.048, balH, 0.048, mats.bronzeFrame, balX, balMidY, mz, { cast: true, receive: true });
  });
  // Angled scanned-walnut handrail + brass standoffs along lower flight inside the glass
  const railLen = Math.hypot(2.2, 1.72);
  const railAngle = Math.atan2(1.72, 2.2);
  const lowerRail = addRounded(stairGroup, 0.046, 0.042, railLen, 0.012, realWalnutDarkMat, balX + 0.07, gfFloorTop + 1.88, -3.28, {
    cast: false,
    receive: true,
  });
  lowerRail.rotation.x = railAngle;
  [-2.45, -3.28, -4.1].forEach((rz, idx) => {
    const ry = gfFloorTop + 1.24 + idx * 0.64;
    addBox(stairGroup, 0.06, 0.022, 0.022, mats.brass, balX + 0.035, ry, rz, { cast: false, receive: false });
  });

  // Glass Home Elevator / Lift shaft built into the Master East wing (Ground -> Master -> Rooftop)
  const lift = new THREE.Group();
  lift.name = 'GlassHomeLift';
  const liftX = 2.7;
  const liftZ = -6.5;
  const liftW = 1.08;
  const liftD = 1.1;
  const liftZFront = liftZ + liftD / 2;
  const liftY0 = gfY;
  const liftYTop = 7.02;
  const liftH = liftYTop - liftY0;
  const liftCorners = [
    [-liftW / 2, -liftD / 2],
    [liftW / 2, -liftD / 2],
    [-liftW / 2, liftD / 2],
    [liftW / 2, liftD / 2],
  ];
  liftCorners.forEach(([dx, dz]) => {
    addBox(lift, 0.06, liftH, 0.06, mats.bronzeFrame, liftX + dx, liftY0 + liftH / 2, liftZ + dz);
  });
  // Floor / roof landing plates at ground, master & top
  [gfY + 0.04, 3.98 + 0.04, liftYTop - 0.03].forEach((fy) => {
    addBox(lift, liftW + 0.04, 0.06, liftD + 0.04, mats.bronzeFrame, liftX, fy, liftZ);
  });
  // Glazed shaft enclosure on the sides and back
  addBox(lift, liftW - 0.08, liftH - 0.12, 0.03, mats.balustradeGlass, liftX, liftY0 + liftH / 2, liftZ - liftD / 2, {
    cast: false,
    receive: false,
  });
  addBox(lift, 0.03, liftH - 0.12, liftD - 0.08, mats.balustradeGlass, liftX - liftW / 2, liftY0 + liftH / 2, liftZ, {
    cast: false,
    receive: false,
  });
  addBox(lift, 0.03, liftH - 0.12, liftD - 0.08, mats.balustradeGlass, liftX + liftW / 2, liftY0 + liftH / 2, liftZ, {
    cast: false,
    receive: false,
  });
  // South front: glazed lift doors + transoms + bronze floor band
  const frontZ = liftZFront + 0.02;
  addBox(lift, 0.88, 2.12, 0.035, mats.balustradeGlass, liftX, gfY + 1.11, frontZ, { cast: false, receive: false });
  addBox(lift, 0.88, 1.1, 0.035, mats.balustradeGlass, liftX, 3.02, frontZ, { cast: false, receive: false });
  addBox(lift, 0.88, 2.12, 0.035, mats.balustradeGlass, liftX, 3.98 + 1.07, frontZ, { cast: false, receive: false });
  addBox(lift, 0.88, 0.84, 0.035, mats.balustradeGlass, liftX, 6.58, frontZ, { cast: false, receive: false });
  // Fluted scanned-walnut luxury cabin rear panel + brushed-brass handrail (replaces flat white slab)
  [gfY + 1.1, 3.98 + 1.07].forEach((cy) => {
    addBox(lift, 0.86, 2.02, 0.035, realWalnutDarkMat, liftX, cy, liftZ - liftD / 2 + 0.08, {
      cast: false,
      receive: true,
    });
    for (let r = -3; r <= 3; r++) {
      addBox(lift, 0.032, 1.96, 0.018, realWalnutMat, liftX + r * 0.11, cy, liftZ - liftD / 2 + 0.105, {
        cast: false,
        receive: true,
      });
    }
    addBox(lift, 0.72, 0.026, 0.032, mats.brass, liftX, cy - 0.14, liftZ - liftD / 2 + 0.135, {
      cast: false,
      receive: false,
    });
  });
  addBox(lift, liftW, 0.1, 0.08, mats.bronzeFrame, liftX, 2.48, liftZFront + 0.02);
  addBox(lift, liftW, 0.1, 0.08, mats.bronzeFrame, liftX, 6.17, liftZFront + 0.02);
  addBox(lift, liftW, 0.4, 0.08, mats.bronzeFrame, liftX, 3.78, liftZFront + 0.02);
  // Double-door center mullions + brushed-brass vertical pulls
  [gfY + 1.11, 3.98 + 1.07].forEach((dy) => {
    addBox(lift, 0.035, 2.08, 0.055, mats.bronzeFrame, liftX, dy, liftZFront + 0.05, {
      cast: false,
      receive: false,
    });
    [-0.06, 0.06].forEach((ox) => {
      addBox(lift, 0.016, 0.34, 0.022, mats.brass, liftX + ox, dy, liftZFront + 0.065, {
        cast: false,
        receive: false,
      });
    });
  });
  // Framed architectural floor indicator bezel + call panel beside each door
  [gfY, 3.98].forEach((fy) => {
    addBox(lift, 0.46, 0.095, 0.045, mats.bronzeFrame, liftX, fy + 2.38, liftZFront + 0.04, {
      cast: false,
      receive: false,
    });
    addBox(lift, 0.36, 0.036, 0.02, mats.soffitGlow, liftX, fy + 2.38, liftZFront + 0.062, {
      cast: false,
      receive: false,
    });
    addBox(lift, 0.08, 0.2, 0.04, mats.bronzeFrame, liftX + 0.46, fy + 1.18, liftZFront + 0.055, {
      cast: false,
      receive: false,
    });
    addBox(lift, 0.028, 0.028, 0.02, mats.brass, liftX + 0.46, fy + 1.18, liftZFront + 0.08, {
      cast: false,
      receive: false,
    });
  });
  // Slim brushed-brass vertical guide rail inside the glazed shaft
  addBox(lift, 0.032, 5.6, 0.028, mats.brass, liftX, 3.62, liftZ - liftD / 2 + 0.06, {
    cast: false,
    receive: false,
  });
  gf.add(lift);

  // Full-height walk-in rooftop lift landing penthouse (y = 7.60..10.22, matching GF & Master doors!)
  const rtFloorY = 7.6;
  const pentH = 2.6;
  const liftRoof = new THREE.Group();
  liftRoof.name = 'LiftRoofBulkhead';
  // Rear, west & east glazed shaft walls
  addBox(liftRoof, liftW - 0.08, pentH - 0.06, 0.03, mats.balustradeGlass, liftX, rtFloorY + pentH * 0.5, liftZ - liftD / 2, {
    cast: false,
    receive: false,
  });
  addBox(liftRoof, 0.03, pentH - 0.06, liftD - 0.08, mats.balustradeGlass, liftX - liftW / 2, rtFloorY + pentH * 0.5, liftZ, {
    cast: false,
    receive: false,
  });
  addBox(liftRoof, 0.03, pentH - 0.06, liftD - 0.08, mats.balustradeGlass, liftX + liftW / 2, rtFloorY + pentH * 0.5, liftZ, {
    cast: false,
    receive: false,
  });
  // 4 full-height bronze structural corner columns
  liftCorners.forEach(([dx, dz]) => {
    addBox(liftRoof, 0.06, pentH, 0.06, mats.bronzeFrame, liftX + dx, rtFloorY + pentH * 0.5, liftZ + dz);
  });
  // South front glazed double elevator doors (2.12m clear height so a person walks right in!)
  addBox(liftRoof, 0.88, 2.12, 0.035, mats.balustradeGlass, liftX, rtFloorY + 1.08, frontZ, { cast: false, receive: false });
  addBox(liftRoof, 0.88, 0.34, 0.035, mats.balustradeGlass, liftX, rtFloorY + 2.4, frontZ, { cast: false, receive: false });
  addBox(liftRoof, liftW, 0.1, 0.08, mats.bronzeFrame, liftX, rtFloorY + 2.19, liftZFront + 0.02);
  addBox(liftRoof, 0.035, 2.1, 0.055, mats.bronzeFrame, liftX, rtFloorY + 1.08, liftZFront + 0.05, {
    cast: false,
    receive: false,
  });
  // Brushed-brass door pull strips flanking center mullion
  [-0.08, 0.08].forEach((ox) => {
    addBox(liftRoof, 0.016, 0.36, 0.02, mats.brass, liftX + ox, rtFloorY + 1.12, liftZFront + 0.065, {
      cast: false,
      receive: false,
    });
  });
  // Warm backlit cabin interior wall + glowing floor indicator + ergonomic call button panel
  addBox(liftRoof, 0.78, 1.98, 0.03, mats.interiorCeilingGlow, liftX, rtFloorY + 1.08, liftZ - liftD / 2 + 0.09, {
    cast: false,
    receive: false,
  });
  addBox(liftRoof, 0.06, pentH - 0.2, 0.04, mats.soffitGlow, liftX, rtFloorY + pentH * 0.5, liftZ - liftD / 2 + 0.08, {
    cast: false,
    receive: false,
  });
  addBox(liftRoof, 0.42, 0.07, 0.05, mats.soffitGlow, liftX, rtFloorY + 2.38, liftZFront + 0.04, {
    cast: false,
    receive: false,
  });
  addBox(liftRoof, 0.08, 0.2, 0.05, mats.bronzeFrame, liftX + 0.46, rtFloorY + 1.18, liftZFront + 0.06, {
    cast: false,
    receive: false,
  });
  addBox(liftRoof, 0.035, 0.035, 0.03, mats.soffitGlow, liftX + 0.46, rtFloorY + 1.18, liftZFront + 0.095, {
    cast: false,
    receive: false,
  });
  // Sleek bronze penthouse roof coping cap
  addBox(liftRoof, liftW + 0.14, 0.09, liftD + 0.14, mats.bronzeFrame, liftX, rtFloorY + pentH + 0.035, liftZ);
  gf.add(liftRoof);
  gf.add(stairGroup);

  // Ground floor linear ceiling lamp (`ceiling_linear_lamp.glb`)
  const gfCeilingLampAnchor = new THREE.Group();
  gfCeilingLampAnchor.name = 'anchor_gfCeilingLamp';
  gfCeilingLampAnchor.position.set(-0.1, gfY + gfH - 0.17, -3.55);
  gfCeilingLampAnchor.userData = { rotY: 0, scale: 1.0 };
  addBox(gfCeilingLampAnchor, 2.2, 0.05, 0.14, mats.interiorCeilingGlow, 0, -0.025, 0, { cast: false, receive: false });
  gf.add(gfCeilingLampAnchor);

  // NW Rear Kitchen Wall (scanned walnut lower & upper cabinets, Calacatta marble top/backsplash,
  // REAL `gas_cooktop.glb`, detailed range hood w/ baffles & task LEDs, REAL `espresso_machine.glb`!)
  addRounded(gf, 1.96, 0.88, 0.62, 0.012, realWalnutDarkMat, -4.94, gfY + 0.46, -6.88);
  [-5.6, -4.94, -4.28].forEach((dx, i) => {
    const df = addRounded(gf, 0.62, 0.78, 0.022, 0.004, realWalnutMat, dx, gfY + 0.48, -6.56 + (i === 1 ? 0.002 : -0.001), {
      cast: false,
      receive: true,
    });
    df.rotation.y = (i - 1) * 0.002;
    addRounded(gf, 0.18, 0.016, 0.016, 0.004, mats.brass, dx, gfY + 0.78, -6.54, { cast: false, receive: false });
  });
  addBox(gf, 2.0, 0.052, 0.66, marbleMat, -4.94, gfY + 0.925, -6.88);
  addBox(gf, 2.0, 0.72, 0.022, marbleMat, -4.94, gfY + 1.31, -7.186, { cast: false, receive: true });

  // REAL `gas_cooktop.glb` (horrd CC0 brushed steel 4-burner w/ cast-iron grates!)
  const gfCooktopAnchor = new THREE.Group();
  gfCooktopAnchor.name = 'anchor_gfGasCooktop';
  gfCooktopAnchor.position.set(-5.28, gfY + 0.952, -6.88);
  gfCooktopAnchor.userData = { rotY: -Math.PI * 0.5, scale: 1.0 };
  gf.add(gfCooktopAnchor);

  // REAL `espresso_machine.glb` (191 KB matte-black & chrome home espresso maker!)
  const espressoAnchor = new THREE.Group();
  espressoAnchor.name = 'anchor_espressoMachine';
  espressoAnchor.position.set(-4.36, gfY + 0.952, -6.86);
  gf.add(espressoAnchor);

  // Upgraded architectural range hood (baffle grease filters + warm task LEDs + duct to ceiling)
  addBox(gf, 0.96, 0.12, 0.52, mats.bronzeFrame, -5.28, gfY + 2.26, -6.92);
  addBox(gf, 0.84, 0.02, 0.4, mats.chrome, -5.28, gfY + 2.2, -6.92, { cast: false, receive: false });
  [-5.56, -5.0].forEach((lx) => {
    addBox(gf, 0.14, 0.012, 0.06, mats.soffitGlow, lx, gfY + 2.195, -6.8, { cast: false, receive: false });
  });
  addBox(gf, 0.32, 0.88, 0.28, mats.bronzeFrame, -5.28, gfY + 2.74, -7.02);

  // Overhead scanned-walnut wall cabinet flanking hood + warm under-cabinet LED strip
  addRounded(gf, 0.82, 0.86, 0.34, 0.008, realWalnutDarkMat, -4.34, gfY + 2.48, -7.01);
  addBox(gf, 0.78, 0.016, 0.022, mats.soffitGlow, -4.34, gfY + 2.044, -6.92, { cast: false, receive: false });

  // REAL potted plant GLBs replacing flat paper `addIndoorPlant()` leaf cards (§9 #3!)
  const gfMonsteraAnchor = new THREE.Group();
  gfMonsteraAnchor.name = 'anchor_gfPlantMonstera';
  gfMonsteraAnchor.position.set(-5.45, gfFloorTop, -1.75);
  gfMonsteraAnchor.userData = { rotY: 0.75, scale: 1.05 };
  gf.add(gfMonsteraAnchor);

  const gfPalmAnchor = new THREE.Group();
  gfPalmAnchor.name = 'anchor_gfPottedPalm';
  gfPalmAnchor.position.set(0.0, gfFloorTop, -6.65);
  gfPalmAnchor.userData = { rotY: -0.4, scale: 1.08 };
  gf.add(gfPalmAnchor);
  interior.add(gf);

  // =========================================================================
  // 2. UPPER FLOOR — MASTER BEDROOM SUITE
  // Bounds: X [-3.87, 3.27], Z [-7.08, -2.08], Floor y = 3.98, Ceiling y = 7.10
  // =========================================================================
  const ufY = 3.98;
  const ufH = 3.24;
  const ufMid = ufY + ufH * 0.5;
  const uf = new THREE.Group();
  uf.name = 'MasterSuiteInterior';

  const ufFloor = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.02, 5.0), oakFloorMat);
  ufFloor.position.set(-0.44, ufY + 0.01, -4.58);
  ufFloor.receiveShadow = true;
  uf.add(ufFloor);

  // Hand-troweled plaster north wall with subtle 1-3mm organic wave (catches raking golden-hour sunlight!)
  const plasterGeo = new THREE.PlaneGeometry(7.4, ufH - 0.25, 24, 12);
  const pPos = plasterGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    const wave =
      Math.sin(px * 1.9 + py * 0.7) * 0.0022 +
      Math.cos(px * 4.3 - py * 2.8) * 0.0012 +
      Math.sin(px * 8.1 + py * 6.4) * 0.0005;
    pPos.setZ(i, wave);
  }
  plasterGeo.computeVertexNormals();
  const bedWallPlaster = new THREE.Mesh(plasterGeo, bedPlasterMat);
  bedWallPlaster.position.set(-0.44, ufMid, -7.07);
  bedWallPlaster.receiveShadow = true;
  uf.add(bedWallPlaster);
  addBox(uf, 7.4, 0.09, 0.025, mats.bronzeFrame, -0.44, ufY + 0.065, -7.055, { cast: false, receive: true });

  // Continuous world-space UVs across West/Bathroom wall so ZERO hairline seam appears over the door jambs!
  const addWestPlasterPanel = (w, h, zCenter, yCenter) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // Plane local X maps along world -Z after rotation.y = +PI/2
      const wz = zCenter - pos.getX(i);
      const wy = yCenter + pos.getY(i);
      uv.setXY(i, (wz + 7.1) / 3.4, (wy - ufY) / 2.6);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, bedPlasterAltMat);
    mesh.rotation.y = Math.PI * 0.5;
    mesh.position.set(-4.122, yCenter, zCenter);
    mesh.receiveShadow = true;
    uf.add(mesh);
  };
  addWestPlasterPanel(2.91, ufH - 0.2, -5.605, ufY + 0.02 + (ufH - 0.2) * 0.5);
  addWestPlasterPanel(1.11, ufH - 0.2, -2.695, ufY + 0.02 + (ufH - 0.2) * 0.5);
  addWestPlasterPanel(0.92, 0.8, -3.7, ufY + 2.64);

  // Scanned micro-grain plaster ceiling lining across the bedroom (split cleanly around stair opening)
  const cY = ufY + ufH - 0.19;
  const cParts = [
    [-2.23, 3.82, 4.94, -4.6],
    [2.59, 1.34, 4.94, -4.6],
    [0.8, 2.24, 3.71, -5.215],
    [0.8, 2.24, 0.19, -2.225],
  ];
  cParts.forEach(([cx, cw, cd, cz]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(cw, cd), bedCeilingMat);
    p.rotation.x = Math.PI * 0.5;
    p.position.set(cx, cY, cz);
    p.receiveShadow = true;
    uf.add(p);
  });

  // Soft floor AO & realistic room wear overlay (darkens wall corners, bed perimeter & doorway traffic zone)
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 256;
  aoCanvas.height = 192;
  const aoCtx = aoCanvas.getContext('2d');
  aoCtx.clearRect(0, 0, 256, 192);
  // Subtle perimeter wall-to-floor contact shadow around north, east & west walls
  const drawEdgeGrad = (x0, y0, x1, y1, alpha) => {
    const g = aoCtx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(22,17,12,${alpha})`);
    g.addColorStop(1, 'rgba(22,17,12,0)');
    aoCtx.fillStyle = g;
    aoCtx.fillRect(0, 0, 256, 192);
  };
  drawEdgeGrad(0, 0, 0, 34, 0.3);
  drawEdgeGrad(256, 0, 214, 0, 0.32);
  drawEdgeGrad(0, 0, 36, 0, 0.28);
  // Soft contact AO shadow directly under the master bed & nightstands
  const bedGrad = aoCtx.createRadialGradient(135, 62, 18, 135, 62, 68);
  bedGrad.addColorStop(0, 'rgba(18,14,10,0.42)');
  bedGrad.addColorStop(0.65, 'rgba(18,14,10,0.18)');
  bedGrad.addColorStop(1, 'rgba(18,14,10,0)');
  aoCtx.fillStyle = bedGrad;
  aoCtx.fillRect(0, 0, 256, 192);
  // Subtle contact AO under East mirror console & wardrobe footprints
  const conGrad = aoCtx.createRadialGradient(242, 128, 4, 242, 128, 30);
  conGrad.addColorStop(0, 'rgba(18,14,10,0.34)');
  conGrad.addColorStop(1, 'rgba(18,14,10,0)');
  aoCtx.fillStyle = conGrad;
  aoCtx.fillRect(0, 0, 256, 192);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  aoTex.colorSpace = THREE.SRGBColorSpace;
  oakMaps.push(aoTex);
  const floorAoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  extraPlateMats.push(floorAoMat);
  const ufFloorAo = new THREE.Mesh(new THREE.PlaneGeometry(7.36, 4.96), floorAoMat);
  ufFloorAo.rotation.x = -Math.PI * 0.5;
  ufFloorAo.position.set(-0.44, ufY + 0.023, -4.58);
  uf.add(ufFloorAo);

  // Subtle ceiling-to-wall corner crevice AO shadow line along north wall top
  const covAoCanvas = document.createElement('canvas');
  covAoCanvas.width = 64;
  covAoCanvas.height = 64;
  const cCtx = covAoCanvas.getContext('2d');
  const cGrad = cCtx.createLinearGradient(0, 0, 0, 64);
  cGrad.addColorStop(0, 'rgba(18,14,10,0.30)');
  cGrad.addColorStop(1, 'rgba(18,14,10,0)');
  cCtx.fillStyle = cGrad;
  cCtx.fillRect(0, 0, 64, 64);
  const covAoTex = new THREE.CanvasTexture(covAoCanvas);
  oakMaps.push(covAoTex);
  const covAoMat = new THREE.MeshBasicMaterial({ map: covAoTex, transparent: true, depthWrite: false });
  extraPlateMats.push(covAoMat);
  const northCovAo = new THREE.Mesh(new THREE.PlaneGeometry(7.36, 0.34), covAoMat);
  northCovAo.position.set(-0.44, ufY + ufH - 0.35, -7.06);
  uf.add(northCovAo);

  // 3D backlit fluted walnut headboard feature wall spanning the bed + both nightstands
  const slatWall = new THREE.Group();
  slatWall.name = 'HeadboardFlutedWall';
  // Real ribbed charcoal acoustic felt canvas texture (replaces flat solid feltMat)
  const fC = document.createElement('canvas');
  fC.width = 128; fC.height = 128;
  const fctx = fC.getContext('2d');
  fctx.fillStyle = '#241f1b';
  fctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 2) {
    fctx.fillStyle = x % 4 === 0 ? 'rgba(0,0,0,0.28)' : 'rgba(255,244,230,0.06)';
    fctx.fillRect(x, 0, 1, 128);
  }
  const fTex = new THREE.CanvasTexture(fC);
  fTex.wrapS = fTex.wrapT = THREE.RepeatWrapping;
  fTex.repeat.set(16, 4);
  oakMaps.push(fTex);
  const feltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: fTex,
    bumpMap: fTex,
    bumpScale: 0.012,
    roughness: 0.97,
    metalness: 0.0,
  });
  extraPlateMats.push(feltMat);
  const swW = 4.24;
  const swH = 2.86;
  const swCx = -0.25;
  const swCy = ufY + 0.02 + swH * 0.5;
  // Subtle recessed warm LED cove frame behind the slats
  addBox(slatWall, swW + 0.04, 0.03, 0.02, mats.soffitGlow, swCx, ufY + 0.02 + swH + 0.005, -7.055, { cast: false, receive: false });
  addBox(slatWall, 0.025, swH - 0.04, 0.02, mats.soffitGlow, swCx - swW * 0.5 - 0.01, swCy, -7.055, { cast: false, receive: false });
  addBox(slatWall, 0.025, swH - 0.04, 0.02, mats.soffitGlow, swCx + swW * 0.5 + 0.01, swCy, -7.055, { cast: false, receive: false });
  // Dark acoustic felt backing
  addBox(slatWall, swW, swH, 0.03, feltMat, swCx, swCy, -7.045, { cast: false, receive: true });
  // Crisp 3D vertical scanned-walnut slats with subtle human-crafted randomness (depth, width, tilt & wood tone!)
  const slatTones = [0.88, 0.94, 1.0, 1.05, 1.1].map((mul) => {
    const m = realWalnutMat.clone();
    m.color.multiplyScalar(mul);
    extraPlateMats.push(m);
    return m;
  });
  const slatCount = 34;
  const slatPitch = (swW - 0.08) / (slatCount - 1);
  const hash01 = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  for (let i = 0; i < slatCount; i++) {
    const sx = swCx - (swW - 0.08) * 0.5 + i * slatPitch;
    const h1 = hash01(i);
    const h2 = hash01(i + 41);
    const h3 = hash01(i + 89);
    const sW = 0.07 + (h1 - 0.5) * 0.0028; // ±1.4 mm natural width tolerance
    const sD = 0.052 + (h2 - 0.5) * 0.0044; // ±2.2 mm depth variation catching raking light
    const toneMat = slatTones[Math.floor(h3 * slatTones.length) % slatTones.length];
    const slat = addRounded(slatWall, sW, swH - 0.02, sD, 0.006, toneMat, sx, swCy, -7.008 + (h2 - 0.5) * 0.003, {
      cast: true,
      receive: true,
      segs: 1,
    });
    slat.rotation.y = (h1 - 0.5) * 0.006; // subtle ±0.17° imperfect hand installation
    slat.rotation.z = (h3 - 0.5) * 0.0025;
  }
  // Thin matte-bronze top cap & bottom plinth rail framing the feature panel
  addBox(slatWall, swW + 0.04, 0.035, 0.08, mats.bronzeFrame, swCx, ufY + 0.02 + swH, -7.02, { cast: false, receive: true });
  addBox(slatWall, swW + 0.04, 0.08, 0.08, mats.bronzeFrame, swCx, ufY + 0.06, -7.02, { cast: false, receive: true });
  uf.add(slatWall);

  // Architectural east privacy partition wall beside the hanging stair (grounded floor-to-ceiling
  // with matte-bronze steel channel trim + baseboard; stopped short of south glass curtain to avoid flicker)
  const finGroup = new THREE.Group();
  finGroup.name = 'EastPrivacyPartition';
  const finX = 2.05;
  const finZ = -2.88;
  const finD = 1.32;
  const finTop = ufY + ufH - 0.185;
  const finBot = ufY + 0.02;
  const finH = finTop - finBot;
  const finMidY = finBot + finH * 0.5;
  addBox(finGroup, 0.14, finH, finD, bedPlasterAltMat, finX, finMidY, finZ);
  // Matte-bronze floor baseboard shoe, ceiling head channel & vertical steel edge trims
  addBox(finGroup, 0.175, 0.095, finD + 0.03, mats.bronzeFrame, finX, finBot + 0.0475, finZ, { cast: false, receive: true });
  addBox(finGroup, 0.17, 0.045, finD + 0.03, mats.bronzeFrame, finX, finTop - 0.0225, finZ, { cast: false, receive: true });
  addBox(finGroup, 0.165, finH, 0.032, mats.bronzeFrame, finX, finMidY, finZ - finD * 0.5, { cast: false, receive: true });
  addBox(finGroup, 0.165, finH, 0.032, mats.bronzeFrame, finX, finMidY, finZ + finD * 0.5, { cast: false, receive: true });
  uf.add(finGroup);

  // Swappable anchor for `bedroom_rug.glb`
  const bedroomRugAnchor = new THREE.Group();
  bedroomRugAnchor.name = 'anchor_bedroomRug';
  bedroomRugAnchor.position.set(-0.25, ufY + 0.02, -5.58);
  addRounded(bedroomRugAnchor, 3.9, 0.026, 2.75, 0.012, mats.fabricTaupe, 0, 0.013, 0, { cast: false, receive: true });
  uf.add(bedroomRugAnchor);

  // Swappable anchor for `master_bed.glb` (nudged slightly north against the 3D fluted wall)
  const masterBedAnchor = new THREE.Group();
  masterBedAnchor.name = 'anchor_masterBed';
  masterBedAnchor.position.set(-0.25, ufY + 0.02, -5.66);
  // Low walnut platform base
  addRounded(masterBedAnchor, 2.38, 0.28, 2.24, 0.04, mats.woodDark, 0, 0.14, 0);
  // Mattress + layered duvet + folded teal runner
  addRounded(masterBedAnchor, 2.18, 0.28, 2.02, 0.08, mats.fabricLinen, 0, 0.42, -0.04);
  addRounded(masterBedAnchor, 2.22, 0.12, 0.72, 0.04, mats.fabricTeal, 0, 0.54, 0.62);
  // Upholstered tall headboard + 4 stacked pillows
  addRounded(masterBedAnchor, 2.52, 1.12, 0.16, 0.06, mats.fabricTaupe, 0, 0.62, -1.08);
  [-0.56, 0.56].forEach((px) => {
    addRounded(masterBedAnchor, 0.68, 0.18, 0.34, 0.05, mats.fabricLinen, px, 0.62, -0.82);
    addRounded(masterBedAnchor, 0.5, 0.16, 0.24, 0.04, mats.fabricTaupe, px, 0.64, -0.6);
  });
  uf.add(masterBedAnchor);

  // Swappable anchors for twin nightstands + bedside lamps + micro-props
  const nsTopY = ufY + 0.02 + 0.48; // tuned after checking nightstand.glb real height
  const nightstandAnchors = [-1.88, 1.38].map((bx, i) => {
    const g = new THREE.Group();
    g.name = `anchor_nightstand_${i}`;
    g.position.set(bx, ufY + 0.02, -6.68);
    g.userData = { rotY: 0 };
    addRounded(g, 0.54, 0.44, 0.44, 0.02, mats.woodDark, 0, 0.22, 0);
    uf.add(g);
    return g;
  });

  const bedsideLampAnchors = [-1.98, 1.48].map((bx, i) => {
    const g = new THREE.Group();
    g.name = `anchor_bedsideLamp_${i}`;
    g.position.set(bx, nsTopY, -6.74);
    g.userData = { rotY: 0 };
    const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 12), mats.interiorCeilingGlow);
    lShade.position.set(0, 0.13, 0);
    g.add(lShade);
    uf.add(g);
    return g;
  });

  // Bedside lamp shades use warm emissive glow (saves 2 PointLights in fragment shaders)

  // Bedside styling micro-props (alarm clock left, scented candle & books right)
  const alarmClockAnchor = new THREE.Group();
  alarmClockAnchor.name = 'anchor_alarmClock';
  alarmClockAnchor.position.set(-1.72, nsTopY, -6.58);
  addBox(alarmClockAnchor, 0.1, 0.08, 0.05, mats.bronzeFrame, 0, 0.04, 0);
  uf.add(alarmClockAnchor);

  const scentedCandleAnchor = new THREE.Group();
  scentedCandleAnchor.name = 'anchor_scentedCandle';
  scentedCandleAnchor.position.set(1.21, nsTopY, -6.58);
  const cFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 10), mats.fabricLinen);
  cFallback.position.y = 0.045;
  scentedCandleAnchor.add(cFallback);
  uf.add(scentedCandleAnchor);

  const bedsideBooksAnchor = new THREE.Group();
  bedsideBooksAnchor.name = 'anchor_bedsideBooks';
  bedsideBooksAnchor.position.set(1.44, nsTopY, -6.55);
  addBox(bedsideBooksAnchor, 0.2, 0.035, 0.15, bookMats[1], 0, 0.0175, 0);
  uf.add(bedsideBooksAnchor);

  // ---- Bespoke Floor-to-Ceiling Custom Italian Master Wardrobe (West Wall, x = -4.11..-3.50, z = -7.05..-4.48) ----
  // Replaces the low-poly wardrobe.glb with scanned walnut_veneer, anisotropic brushed bronze/brass,
  // smoked-glass display bay, warm shelf LEDs, hanging garments, linen boxes, misaligned drawers,
  // ceiling shadow-gap bulkhead (zero white gap above!), and real folded_clothes.glb stacks!
  const wardrobeAnchor = new THREE.Group();
  wardrobeAnchor.name = 'CustomItalianMasterWardrobe';
  const wFloorY = ufY + 0.02; // 4.00
  const wCeilY = ufY + ufH - 0.19; // 7.03 (strictly flush to scanned plaster ceiling -> ZERO gap!)
  const wH = wCeilY - wFloorY; // 3.03 m
  const wDepth = 0.58; // front face at x = -4.11 + 0.58 = -3.53
  const wZ0 = -7.05; // flush into north wall
  const wZ1 = -4.48; // stops cleanly 33 cm north of bathroom doorway casing (-4.15)
  const wLen = wZ1 - wZ0; // 2.57 m
  const wCz = (wZ0 + wZ1) * 0.5;
  const wBackX = -4.11;
  const wFrontX = wBackX + wDepth; // -3.53
  const wCx = wBackX + wDepth * 0.5;

  const smokedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b352f,
    roughness: 0.06,
    metalness: 0.18,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.34,
    envMapIntensity: 1.65,
    depthWrite: false,
  });
  // Real scanned CC0 Poly Haven cotton textile normal/roughness for woven linen storage boxes
  const linenNor = loadPlasterMap('/textures/towel_normal.jpg', false, 3.0, 3.0, 0.1, 0.1);
  const linenRgh = loadPlasterMap('/textures/towel_roughness.jpg', false, 3.0, 3.0, 0.1, 0.1);
  const closetLinenMat = new THREE.MeshStandardMaterial({
    color: 0x9b8e7e,
    normalMap: linenNor,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: linenRgh,
    roughness: 0.96,
    metalness: 0.0,
  });
  const closetBackMat = new THREE.MeshStandardMaterial({
    color: 0x3b332c,
    map: wnCol,
    normalMap: wnNor,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.88,
    metalness: 0.0,
  });
  const darkSmokedMirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0x5a5752,
    metalness: 0.94,
    roughness: 0.04,
    reflectivity: 1.0,
    clearcoat: 1.0,
    envMapIntensity: 1.75,
  });
  extraPlateMats.push(smokedGlassMat, closetLinenMat, closetBackMat, darkSmokedMirrorMat);

  // Recessed brushed-bronze floor toe-kick plinth + full-width ceiling shadow-gap bulkhead (NO white corner gap!)
  addBox(wardrobeAnchor, wDepth - 0.06, 0.08, wLen, mats.bronzeFrame, wCx - 0.02, wFloorY + 0.04, wCz, { cast: false, receive: true });
  addBox(wardrobeAnchor, wDepth + 0.02, 0.14, wLen + 0.02, realWalnutDarkMat, wCx, wCeilY - 0.07, wCz, { cast: true, receive: true });
  addBox(wardrobeAnchor, 0.024, 0.024, wLen + 0.02, mats.bronzeFrame, wFrontX + 0.004, wCeilY - 0.145, wCz, { cast: false, receive: false });
  // Solid warm dark-walnut back panel (completely kills the old flat white empty backing!)
  const wBodyBot = wFloorY + 0.08; // 4.08
  const wBodyTop = wCeilY - 0.14; // 6.89
  const wBodyH = wBodyTop - wBodyBot; // 2.81 m
  const wBodyCy = wBodyBot + wBodyH * 0.5;
  addBox(wardrobeAnchor, 0.03, wBodyH, wLen, closetBackMat, wBackX + 0.015, wBodyCy, wCz, { cast: false, receive: true });
  // Outer north & south end panels + bottom base deck
  addBox(wardrobeAnchor, wDepth, wBodyH, 0.036, realWalnutDarkMat, wCx, wBodyCy, wZ0 + 0.018);
  addBox(wardrobeAnchor, wDepth, wBodyH, 0.036, realWalnutDarkMat, wCx, wBodyCy, wZ1 - 0.018);
  addBox(wardrobeAnchor, wDepth, 0.032, wLen, realWalnutDarkMat, wCx, wBodyBot + 0.016, wCz);

  // 4 architectural bay dividers:
  // Bay 4 (North closed, z=-7.01..-6.38), Bay 3 (North closed, z=-6.38..-5.74),
  // Bay 2 (Smoked-glass hanging coats + 3 drawers, z=-5.74..-5.11), Bay 1 (Open lit display shelves, z=-5.11..-4.52)
  const bayZs = [-6.38, -5.74, -5.11];
  bayZs.forEach((bz) => {
    addBox(wardrobeAnchor, wDepth - 0.03, wBodyH, 0.028, realWalnutDarkMat, wCx - 0.01, wBodyCy, bz);
  });

  // ---- Bay 1 (South Open Lit Display Niche, z = -5.11 .. -4.52, width 0.59m) ----
  const b1Cz = (-5.11 + -4.52) * 0.5; // -4.815
  const b1W = 0.56;
  const shelfYs = [wBodyBot + 0.44, wBodyBot + 0.92, wBodyBot + 1.4, wBodyBot + 1.88, wBodyBot + 2.34];
  const foldedClothesAnchors = [];
  const wickerCrateAnchors = [];
  let designerHandbagAnchor = null;
  let ceramicVaseAnchor = null;
  shelfYs.forEach((sy, idx) => {
    addBox(wardrobeAnchor, wDepth - 0.05, 0.028, b1W, realWalnutMat, wCx - 0.01, sy, b1Cz);
    // Warm recessed LED strip tucked under every shelf front lip
    addBox(wardrobeAnchor, 0.016, 0.01, b1W - 0.06, mats.soffitGlow, wFrontX - 0.06, sy - 0.016, b1Cz, { cast: false, receive: false });
    if (idx === 1 || idx === 2) {
      // Real folded_clothes.glb stacks (66 KB CC-BY) with organic slight shift & angle
      const fc = new THREE.Group();
      fc.name = `anchor_foldedClothes_${idx}`;
      fc.position.set(wCx + (idx === 1 ? 0.04 : 0.01), sy + 0.014, b1Cz + (idx === 1 ? -0.04 : 0.05));
      fc.userData = { rotY: idx === 1 ? Math.PI * 0.44 : Math.PI * 0.56, scale: idx === 1 ? 1.0 : 0.94 };
      uf.add(fc);
      foldedClothesAnchors.push(fc);
    } else if (idx === 0) {
      // Real 3D-scanned woven wicker storage crates with hinged lids (`wicker_crate.glb`, subtle asymmetry!)
      [-0.138, 0.138].forEach((oz, bi) => {
        const wc = new THREE.Group();
        wc.name = `anchor_wickerCrate_${bi}`;
        wc.position.set(wCx + 0.02 + (bi === 0 ? 0.008 : -0.005), sy + 0.014, b1Cz + oz);
        wc.userData = { rotY: Math.PI * 0.5 + (bi === 0 ? 0.045 : -0.035), scale: bi === 0 ? 1.0 : 0.94 };
        const fb = addRounded(wc, 0.32, 0.2, 0.22, 0.01, closetLinenMat, 0, 0.1, 0, { cast: false, receive: true });
        fb.rotation.y = bi === 0 ? 0.03 : -0.02;
        uf.add(wc);
        wickerCrateAnchors.push(wc);
      });
    } else if (idx === 3) {
      // Real sculpted black leather designer handbag (`designer_handbag.glb`) under shelf LED spotlight!
      designerHandbagAnchor = new THREE.Group();
      designerHandbagAnchor.name = 'anchor_designerHandbag';
      designerHandbagAnchor.position.set(wCx + 0.05, sy + 0.014, b1Cz - 0.01);
      uf.add(designerHandbagAnchor);
    } else if (idx === 4) {
      // Real 3D-scanned ceramic vase (`ceramic_vase.glb`) + subtle stacked hardcovers
      ceramicVaseAnchor = new THREE.Group();
      ceramicVaseAnchor.name = 'anchor_ceramicVase';
      ceramicVaseAnchor.position.set(wCx + 0.03, sy + 0.014, b1Cz + 0.12);
      uf.add(ceramicVaseAnchor);
      addRounded(wardrobeAnchor, 0.22, 0.036, 0.18, 0.005, bookMats[0], wCx + 0.02, sy + 0.032, b1Cz - 0.11, { cast: false, receive: true });
      addRounded(wardrobeAnchor, 0.2, 0.032, 0.16, 0.005, bookMats[3], wCx + 0.02, sy + 0.066, b1Cz - 0.1, { cast: false, receive: true });
    }
  });
  // Recessed vertical warm LED strip lining Bay 1's north stile
  addBox(wardrobeAnchor, 0.014, wBodyH - 0.12, 0.014, mats.soffitGlow, wFrontX - 0.05, wBodyCy, -5.085, { cast: false, receive: false });

  // ---- Bay 2 (Center-South: 3 Misaligned Drawers + Smoked-Glass Hanging Coats, z = -5.74 .. -5.11) ----
  const b2Cz = (-5.74 + -5.11) * 0.5; // -5.425
  const b2W = 0.6;
  // 3 stacked luxury flush drawers with realistic 1-2 mm human misalignment & brass edge pulls
  [
    { dy: wBodyBot + 0.15, dx: 0.0018, tilt: 0.0022 },
    { dy: wBodyBot + 0.4, dx: -0.0008, tilt: -0.0014 },
    { dy: wBodyBot + 0.65, dx: 0.0021, tilt: 0.0012 },
  ].forEach(({ dy, dx, tilt }) => {
    const df = addRounded(wardrobeAnchor, 0.028, 0.22, b2W - 0.016, 0.004, realWalnutMat, wFrontX - 0.016 + dx, dy, b2Cz, { cast: false, receive: true });
    df.rotation.y = tilt;
    const dh = addRounded(wardrobeAnchor, 0.018, 0.018, 0.2, 0.004, mats.brass, wFrontX + 0.01 + dx, dy + 0.02, b2Cz, { cast: false, receive: false });
    dh.rotation.y = tilt;
    [-0.072, 0.072].forEach((hz) => {
      addBox(wardrobeAnchor, 0.028, 0.014, 0.014, mats.brass, wFrontX - 0.004 + dx, dy + 0.02, b2Cz + hz, { cast: false, receive: false });
    });
  });
  // Shelf cap above drawers + hanging brass closet rod + 6 tailored coats/shirts on dark walnut hangers
  const hangDeckY = wBodyBot + 0.8;
  addBox(wardrobeAnchor, wDepth - 0.05, 0.028, b2W, realWalnutDarkMat, wCx - 0.01, hangDeckY, b2Cz);
  const rodY = wBodyTop - 0.18;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, b2W - 0.02, 12), mats.brass);
  rod.rotation.x = Math.PI * 0.5;
  rod.position.set(wCx + 0.01, rodY, b2Cz);
  wardrobeAnchor.add(rod);
  // Subtle vertical interior warm LED strip illuminating the hanging coats
  addBox(wardrobeAnchor, 0.014, wBodyTop - hangDeckY - 0.1, 0.014, mats.soffitGlow, wFrontX - 0.06, (hangDeckY + wBodyTop) * 0.5, -5.71, { cast: false, receive: false });
  // Real draped cloth hanging shirts on wooden hangers (`hanging_shirt.glb`, logo stripped + matte fabric tints + natural randomness!)
  const shirtSpecs = [
    { z: b2Cz - 0.23, tint: 0x2a2d32, rotY: 0.06, scale: 1.02 },
    { z: b2Cz - 0.14, tint: 0x9f8b76, rotY: -0.05, scale: 0.96 },
    { z: b2Cz - 0.05, tint: 0x2c3b48, rotY: 0.08, scale: 1.04 },
    { z: b2Cz + 0.04, tint: 0xe3ddd2, rotY: -0.07, scale: 0.98 },
    { z: b2Cz + 0.13, tint: 0x566057, rotY: 0.04, scale: 1.01 },
    { z: b2Cz + 0.22, tint: 0x6b5a4d, rotY: -0.06, scale: 0.95 },
  ];
  const hangingShirtAnchors = shirtSpecs.map((spec, idx) => {
    const sg = new THREE.Group();
    sg.name = `anchor_hangingShirt_${idx}`;
    sg.position.set(wCx + 0.01, rodY + 0.025, spec.z);
    sg.userData = { rotY: spec.rotY, scale: spec.scale, tint: spec.tint };
    uf.add(sg);
    return sg;
  });
  // Framed smoked-bronze glass hinged door enclosing the hanging section (slim brushed-bronze frame + long brass handle)
  const gdH = wBodyTop - hangDeckY - 0.04;
  const gdCy = hangDeckY + 0.02 + gdH * 0.5;
  addBox(wardrobeAnchor, 0.026, gdH, 0.032, mats.bronzeFrame, wFrontX + 0.008, gdCy, -5.724);
  addBox(wardrobeAnchor, 0.026, gdH, 0.032, mats.bronzeFrame, wFrontX + 0.008, gdCy, -5.126);
  addBox(wardrobeAnchor, 0.026, 0.032, b2W - 0.004, mats.bronzeFrame, wFrontX + 0.008, gdCy + gdH * 0.5 - 0.016, b2Cz);
  addBox(wardrobeAnchor, 0.026, 0.032, b2W - 0.004, mats.bronzeFrame, wFrontX + 0.008, gdCy - gdH * 0.5 + 0.016, b2Cz);
  const gdGlass = new THREE.Mesh(new THREE.PlaneGeometry(b2W - 0.068, gdH - 0.064), smokedGlassMat);
  gdGlass.rotation.y = Math.PI * 0.5;
  gdGlass.position.set(wFrontX + 0.01, gdCy, b2Cz);
  wardrobeAnchor.add(gdGlass);
  // Sleek long brushed-brass pull bar on smoked-glass door
  addRounded(wardrobeAnchor, 0.018, 0.42, 0.016, 0.004, mats.brass, wFrontX + 0.036, hangDeckY + 0.48, -5.165, { cast: false, receive: false });

  // ---- Bay 3 & Bay 4 (North Closed Floor-to-Ceiling Twin Luxury Doors, z = -7.01 .. -5.74) ----
  [
    { z0: -6.38, z1: -5.74, dx: 0.0016, tilt: -0.0018, handleZ: -5.81, hasMirrorStrip: false },
    { z0: -7.01, z1: -6.38, dx: -0.0014, tilt: 0.0014, handleZ: -6.31, hasMirrorStrip: true },
  ].forEach(({ z0, z1, dx, tilt, handleZ, hasMirrorStrip }) => {
    const dw = z1 - z0 - 0.014;
    const dcz = (z0 + z1) * 0.5;
    const door = addRounded(wardrobeAnchor, 0.032, wBodyH - 0.02, dw, 0.006, realWalnutDarkMat, wFrontX - 0.004 + dx, wBodyCy, dcz);
    door.rotation.y = tilt;
    // Recessed brushed-bronze perimeter framing stiles
    addBox(wardrobeAnchor, 0.036, wBodyH - 0.02, 0.018, mats.bronzeFrame, wFrontX - 0.002 + dx, wBodyCy, dcz - dw * 0.5 + 0.009, { cast: false, receive: true });
    addBox(wardrobeAnchor, 0.036, wBodyH - 0.02, 0.018, mats.bronzeFrame, wFrontX - 0.002 + dx, wBodyCy, dcz + dw * 0.5 - 0.009, { cast: false, receive: true });
    // Sleek vertical architectural mirror accent strip on the north door panel
    if (hasMirrorStrip) {
      const mStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, wBodyH - 0.16), darkSmokedMirrorMat);
      mStrip.rotation.y = Math.PI * 0.5;
      mStrip.position.set(wFrontX + 0.015 + dx, wBodyCy, dcz - 0.16);
      wardrobeAnchor.add(mStrip);
    }
    // Tall luxury brushed-brass architectural handle pull (1.12m) with 2 standoffs
    addRounded(wardrobeAnchor, 0.02, 1.12, 0.018, 0.005, mats.brass, wFrontX + 0.034 + dx, wFloorY + 1.24, handleZ, { cast: false, receive: false });
    [-0.42, 0.42].forEach((hy) => {
      addBox(wardrobeAnchor, 0.032, 0.016, 0.014, mats.brass, wFrontX + 0.016 + dx, wFloorY + 1.24 + hy, handleZ, { cast: false, receive: false });
    });
  });

  uf.add(wardrobeAnchor);

  // Balcony lounge vignette tucked tightly into the recessed SW corner against the glass & walnut wall
  // so a full ~1.9m promenade stays open straight west past the bathroom-side gallery!
  const readingChairAnchor = new THREE.Group();
  readingChairAnchor.name = 'anchor_readingChair';
  readingChairAnchor.position.set(-3.15, ufY + 0.02, -1.12);
  addRounded(readingChairAnchor, 0.76, 0.34, 0.74, 0.06, mats.fabricLinen, 0, 0.28, 0);
  addRounded(readingChairAnchor, 0.76, 0.4, 0.16, 0.05, mats.fabricLinen, 0, 0.56, -0.32);
  addBox(readingChairAnchor, 0.05, 0.14, 0.05, mats.woodDark, -0.28, 0.07, -0.26);
  addBox(readingChairAnchor, 0.05, 0.14, 0.05, mats.woodDark, 0.28, 0.07, -0.26);
  addBox(readingChairAnchor, 0.05, 0.14, 0.05, mats.woodDark, -0.28, 0.07, 0.26);
  addBox(readingChairAnchor, 0.05, 0.14, 0.05, mats.woodDark, 0.28, 0.07, 0.26);
  uf.add(readingChairAnchor);

  // Round oak side table tucked cleanly beside the recessed armchair
  const sideTableAnchor = new THREE.Group();
  sideTableAnchor.name = 'anchor_sideTable';
  sideTableAnchor.position.set(-2.35, ufY + 0.02, -1.28);
  uf.add(sideTableAnchor);

  // Drum tripod floor lamp tucked cleanly in the corner behind the armchair
  const floorLampAnchor = new THREE.Group();
  floorLampAnchor.name = 'anchor_floorLamp';
  floorLampAnchor.position.set(-3.78, ufY + 0.02, -1.48);
  uf.add(floorLampAnchor);

  // Swappable anchor for `ceiling_linear_lamp.glb` (aligned flush to ceiling bottom y = 7.04)
  const ceilingLampAnchor = new THREE.Group();
  ceilingLampAnchor.name = 'anchor_ceilingLinearLamp';
  ceilingLampAnchor.position.set(-0.25, ufY + ufH - 0.18, -4.75);
  addBox(ceilingLampAnchor, 2.2, 0.05, 0.14, mats.interiorCeilingGlow, 0, -0.025, 0, { cast: false, receive: false });
  uf.add(ceilingLampAnchor);

  // Closed architectural stair-down gate flush against East wall paneling (solid leaf + mullions + handle)
  const stairDownGate = new THREE.Group();
  stairDownGate.name = 'MasterStairDownGate';
  stairDownGate.position.set(3.215, ufY, -4.65);
  stairDownGate.rotation.y = -Math.PI * 0.5;
  addBox(stairDownGate, 0.08, 2.34, 0.08, mats.bronzeFrame, -0.58, 1.17, 0);
  addBox(stairDownGate, 0.08, 2.34, 0.08, mats.bronzeFrame, 0.58, 1.17, 0);
  addBox(stairDownGate, 1.24, 0.09, 0.08, mats.bronzeFrame, 0, 2.3, 0);
  // Solid real-walnut door leaf + frosted glass panel + mullions + brushed-brass lever handle, lock & hinges
  addBox(stairDownGate, 1.06, 2.16, 0.05, realWalnutDarkMat, 0, 1.12, 0.01);
  const downGateGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.65), mats.glass);
  downGateGlass.position.set(0, 1.24, 0.042);
  stairDownGate.add(downGateGlass);
  [-0.24, 0.24].forEach((mx) => {
    addBox(stairDownGate, 0.035, 1.66, 0.04, mats.bronzeFrame, mx, 1.24, 0.048, { cast: false, receive: false });
  });
  addBox(stairDownGate, 1.04, 0.05, 0.06, mats.bronzeFrame, 0, 1.24, 0.05, { cast: false, receive: false });
  addBox(stairDownGate, 0.88, 0.05, 0.07, mats.soffitGlow, 0, 1.02, 0.055, { cast: false, receive: false });
  // Brushed-brass door handle rosette, lever bar, privacy lock escutcheon & thumb-turn
  const sgRosette = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16), mats.brass);
  sgRosette.rotation.x = Math.PI * 0.5;
  sgRosette.position.set(-0.42, 1.02, 0.056);
  const sgNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.048, 12), mats.brass);
  sgNeck.rotation.x = Math.PI * 0.5;
  sgNeck.position.set(-0.42, 1.02, 0.078);
  addRounded(stairDownGate, 0.145, 0.024, 0.02, 0.006, mats.brass, -0.355, 1.02, 0.102, { cast: false, receive: false });
  const sgLockEsc = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16), mats.brass);
  sgLockEsc.rotation.x = Math.PI * 0.5;
  sgLockEsc.position.set(-0.42, 0.91, 0.056);
  addBox(stairDownGate, 0.014, 0.038, 0.022, mats.bronzeFrame, -0.42, 0.91, 0.072, { cast: false, receive: false });
  // Vertical brushed-brass architectural pull bar along latch edge
  addRounded(stairDownGate, 0.022, 0.58, 0.022, 0.005, mats.brass, -0.46, 1.16, 0.095, { cast: false, receive: false });
  [-0.22, 0.22].forEach((py) => {
    addBox(stairDownGate, 0.018, 0.018, 0.046, mats.brass, -0.46, 1.16 + py, 0.068, { cast: false, receive: false });
  });
  // 3 brushed-brass butt hinges on the right jamb side
  [0.34, 1.12, 1.88].forEach((hy) => {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 10), mats.brass);
    h.position.set(0.535, hy, 0.046);
    stairDownGate.add(h);
  });
  stairDownGate.add(sgRosette, sgNeck, sgLockEsc);
  uf.add(stairDownGate);

  // Full-perimeter matte-bronze baseboards seated tightly flush against each plaster wall (zero gap, zero Z-fighting)
  addBox(uf, 0.024, 0.09, 3.74, mats.bronzeFrame, 3.225, ufY + 0.065, -4.0, { cast: false, receive: true });
  addBox(uf, 0.025, 0.09, 2.866, mats.bronzeFrame, -4.11, ufY + 0.065, -5.617, { cast: false, receive: true });
  addBox(uf, 0.025, 0.09, 1.076, mats.bronzeFrame, -4.11, ufY + 0.065, -2.678, { cast: false, receive: true });

  // Nightstand dual switches & USB/AC power outlets flanking the fluted slat wall
  extraPlateMats.push(addWallPlate(uf, mats, -2.46, 4.74, -7.05, 0, 'switch'));
  extraPlateMats.push(addWallPlate(uf, mats, -2.46, 4.58, -7.05, 0, 'outlet'));
  extraPlateMats.push(addWallPlate(uf, mats, 1.98, 4.74, -7.05, 0, 'switch'));
  extraPlateMats.push(addWallPlate(uf, mats, 1.98, 4.58, -7.05, 0, 'outlet'));
  // Doorway switch mounted flush against west limewash wall (x = -4.122) + east wall switch & thermostat
  extraPlateMats.push(addWallPlate(uf, mats, -4.116, 5.2, -4.34, Math.PI * 0.5, 'switch'));
  extraPlateMats.push(addWallPlate(uf, mats, 3.204, 5.2, -3.86, -Math.PI * 0.5, 'switch'));
  extraPlateMats.push(addWallPlate(uf, mats, 3.204, 5.38, -5.56, -Math.PI * 0.5, 'thermostat'));
  // Master Bedroom real GLB Split Inverter AC (`split_ac.glb`) mounted flush above en-suite doorway
  const ufAcAnchor = new THREE.Group();
  ufAcAnchor.name = 'anchor_splitAC_bedroom';
  ufAcAnchor.position.set(-3.994, ufY + 2.52, -3.7);
  ufAcAnchor.rotation.y = Math.PI * 0.5;
  ufAcAnchor.userData = { rotY: 0, scale: 0.96 };
  const ufAcFallback = new THREE.Group();
  extraPlateMats.push(...addSplitAC(ufAcFallback, mats, 0, 0.16, 0, 0, 0.98));
  ufAcAnchor.add(ufAcFallback);
  uf.add(ufAcAnchor);
  splitAcAnchors.push(ufAcAnchor);

  // Flush ceiling linear AC supply/return diffuser grille + 4 recessed downlights
  const acGroup = new THREE.Group();
  acGroup.position.set(-0.25, ufY + ufH - 0.186, -6.5);
  addBox(acGroup, 1.48, 0.016, 0.13, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
  [-0.036, 0, 0.036].forEach((vz) => {
    addBox(acGroup, 1.42, 0.012, 0.014, feltMat, 0, -0.006, vz, { cast: false, receive: false });
  });
  uf.add(acGroup);
  [[-2.15, -4.65], [1.65, -4.65], [-2.15, -6.1], [1.65, -6.1]].forEach(([dx, dz]) => {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.02, 16), mats.bronzeFrame);
    bezel.position.set(dx, ufY + ufH - 0.185, dz);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.024, 14), mats.soffitGlow);
    lens.position.set(dx, ufY + ufH - 0.19, dz);
    uf.add(bezel, lens);
  });

  // Framed minimalist earth-tone artwork mounted on the bedroom-facing side of the east privacy fin
  const artFrame = new THREE.Group();
  artFrame.position.set(1.97, 5.62, -2.82);
  artFrame.rotation.y = -Math.PI * 0.5;
  addRounded(artFrame, 0.88, 1.14, 0.036, 0.006, realWalnutDarkMat, 0, 0, 0, { cast: false, receive: true });
  const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.03), artMat);
  artCanvas.position.set(0, 0, 0.02);
  artFrame.add(artCanvas);
  uf.add(artFrame);

  // Architectural east wall paneling (luxury recessed shadow-gap plaster molding + crown trim +
  // slim brass inlay strips behind the thermostat, stair-down door, switch & leaning mirror).
  // Strictly offset >= 1.5 cm forward of the structural stucco wall (x=3.27) and stopped at z=-2.14
  // to guarantee zero Z-fighting against the south column & balcony corner.
  const eastPanelGroup = new THREE.Group();
  eastPanelGroup.name = 'EastWallArchitecturalPaneling';
  const eastPanelMat = new THREE.MeshStandardMaterial({
    color: 0xe6d9c9,
    map: bpAltCol,
    normalMap: bpAltNor,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: bpAltRgh,
    roughness: 0.96,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  extraPlateMats.push(eastPanelMat);
  // Subtle recessed architectural backing plaster across the visible east wall (strictly below ceiling 7.04)
  addBox(eastPanelGroup, 0.02, ufH - 0.22, 3.72, eastPanelMat, 3.245, ufY + 0.02 + (ufH - 0.22) * 0.5, -4.0, {
    cast: false,
    receive: true,
  });
  // Framed wainscoting panel boxes (front face at x=3.209 -> crisp 2.6 cm physical reveal)
  [
    { z: -3.48, w: 0.9, h: 2.08, y: ufY + 1.24 },
    { z: -5.6, w: 0.56, h: 2.08, y: ufY + 1.24 },
  ].forEach(({ z, w, h, y }) => {
    addBox(eastPanelGroup, 0.026, h, w, eastPanelMat, 3.222, y, z, { cast: false, receive: true });
    // Slim beveled scanned-walnut molding border
    addBox(eastPanelGroup, 0.032, 0.032, w + 0.04, realWalnutMat, 3.214, y + h * 0.5, z, { cast: false, receive: true });
    addBox(eastPanelGroup, 0.032, 0.032, w + 0.04, realWalnutMat, 3.214, y - h * 0.5, z, { cast: false, receive: true });
    addBox(eastPanelGroup, 0.032, h + 0.03, 0.032, realWalnutMat, 3.214, y, z - w * 0.5, { cast: false, receive: true });
    addBox(eastPanelGroup, 0.032, h + 0.03, 0.032, realWalnutMat, 3.214, y, z + w * 0.5, { cast: false, receive: true });
  });
  // Vertical slim brass accent inlay between door & mirror + subtle ceiling crown cove strip
  addBox(eastPanelGroup, 0.016, ufH - 0.28, 0.016, mats.brass, 3.228, ufY + (ufH - 0.2) * 0.5, -3.99, {
    cast: false,
    receive: false,
  });
  addBox(eastPanelGroup, 0.045, 0.055, 3.74, mats.bronzeFrame, 3.215, ufY + ufH - 0.205, -4.0, {
    cast: false,
    receive: true,
  });
  addBox(eastPanelGroup, 0.02, 0.02, 3.68, mats.soffitGlow, 3.208, ufY + ufH - 0.242, -4.0, {
    cast: false,
    receive: false,
  });
  uf.add(eastPanelGroup);

  // Sleek 3-drawer walnut dresser console flush against East wall beneath the mirror (with real brass handles)
  const dresserGroup = new THREE.Group();
  dresserGroup.name = 'EastMirrorDrawerConsole';
  dresserGroup.position.set(3.01, ufY + 0.02, -3.52);
  // Matte-bronze recessed plinth base
  addBox(dresserGroup, 0.34, 0.08, 0.82, mats.bronzeFrame, 0.01, 0.04, 0, { cast: true, receive: true });
  // Real scanned-walnut carcass + veined honed marble top slab
  addRounded(dresserGroup, 0.38, 0.66, 0.88, 0.008, realWalnutDarkMat, 0, 0.41, 0, { cast: true, receive: true });
  addRounded(dresserGroup, 0.4, 0.032, 0.91, 0.006, marbleMat, 0, 0.756, 0, { cast: true, receive: true });
  // 3 stacked chamfered drawer fronts with realistic 1-2mm human misalignment & brass pulls
  [
    { dy: 0.19, dx: -0.0018, tilt: 0.0024 },
    { dy: 0.41, dx: 0.0005, tilt: -0.0012 },
    { dy: 0.63, dx: -0.0022, tilt: 0.0016 },
  ].forEach(({ dy, dx, tilt }) => {
    const face = addRounded(dresserGroup, 0.024, 0.19, 0.82, 0.004, realWalnutMat, -0.194 + dx, dy, 0, { cast: false, receive: true });
    face.rotation.y = tilt;
    // Slim brushed-brass handle bar + two standoffs matching drawer micro-offset
    const bar = addRounded(dresserGroup, 0.018, 0.018, 0.24, 0.004, mats.brass, -0.232 + dx, dy + 0.015, 0, { cast: false, receive: false });
    bar.rotation.y = tilt;
    [-0.085, 0.085].forEach((hz) => {
      addBox(dresserGroup, 0.03, 0.014, 0.014, mats.brass, -0.214 + dx, dy + 0.015, hz, { cast: false, receive: false });
    });
  });
  // Small decorative tray & amber diffuser bottle resting cleanly on top
  addRounded(dresserGroup, 0.16, 0.018, 0.24, 0.006, mats.bronzeFrame, -0.02, 0.781, -0.22, { cast: false, receive: true });
  const diffuserBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.09, 12), mats.glass);
  diffuserBottle.position.set(-0.02, 0.835, -0.22);
  const diffuserCap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 10), mats.brass);
  diffuserCap.position.set(-0.02, 0.892, -0.22);
  dresserGroup.add(diffuserBottle, diffuserCap);
  uf.add(dresserGroup);

  // Wall-mounted bronze-framed reflective mirror centered cleanly above the walnut drawer console
  const mirrorAnchor = new THREE.Group();
  mirrorAnchor.name = 'anchor_fullLengthMirror';
  mirrorAnchor.position.set(3.182, ufY + 0.92, -3.52);
  mirrorAnchor.rotation.y = -Math.PI * 0.5;
  const mirrorGroup = new THREE.Group();
  // Subtle warm backlit halo strip recessed behind mirror frame
  addBox(mirrorGroup, 0.7, 1.38, 0.014, mats.soffitGlow, 0, 0.7, -0.012, { cast: false, receive: false });
  addRounded(mirrorGroup, 0.68, 1.36, 0.034, 0.008, mats.bronzeFrame, 0, 0.7, 0.006, { cast: true, receive: true });
  const realMirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfd7de,
    metalness: 0.96,
    roughness: 0.03,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.85,
  });
  extraPlateMats.push(realMirrorMat);
  const mirrorPane = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 1.29), realMirrorMat);
  mirrorPane.position.set(0, 0.7, 0.026);
  mirrorGroup.add(mirrorPane);
  mirrorAnchor.add(mirrorGroup);
  uf.add(mirrorAnchor);

  // Swappable anchors for two distinct potted indoor plants (monstera tucked neatly in SW corner clear of stairs)
  const plantMonsteraAnchor = new THREE.Group();
  plantMonsteraAnchor.name = 'anchor_plantMonstera';
  plantMonsteraAnchor.position.set(-3.72, ufY + 0.02, -2.35);
  addIndoorPlant(plantMonsteraAnchor, mats, 0, 0, 0, 0.74);
  uf.add(plantMonsteraAnchor);

  const plantFiddleAnchor = new THREE.Group();
  plantFiddleAnchor.name = 'anchor_plantFiddle';
  plantFiddleAnchor.position.set(2.68, ufY + 0.02, -2.62);
  addIndoorPlant(plantFiddleAnchor, mats, 0, 0, 0, 0.82);
  uf.add(plantFiddleAnchor);
  interior.add(uf);

  return {
    group: interior,
    anchors: {
      livingSofa: livingSofaAnchor,
      coffeeTable: coffeeTableAnchor,
      espressoMachine: espressoAnchor,
      masterBed: masterBedAnchor,
      bedroomRug: [bedroomRugAnchor, gfRugAnchor],
      nightstands: nightstandAnchors,
      bedsideLamps: bedsideLampAnchors,
      alarmClock: alarmClockAnchor,
      scentedCandle: [scentedCandleAnchor, gfCandleAnchor],
      bedsideBooks: [bedsideBooksAnchor, gfBooksAnchor],
      ceilingLinearLamp: [ceilingLampAnchor, gfCeilingLampAnchor],
      wardrobe: wardrobeAnchor,
      foldedClothes: foldedClothesAnchors,
      hangingShirts: hangingShirtAnchors,
      designerHandbag: designerHandbagAnchor,
      ceramicVase: [ceramicVaseAnchor, gfVaseAnchor],
      wickerCrates: wickerCrateAnchors,
      splitACs: splitAcAnchors,
      readingChair: readingChairAnchor,
      sideTable: sideTableAnchor,
      floorLamp: [floorLampAnchor, gfFloorLampAnchor],
      plantMonstera: [plantMonsteraAnchor, gfMonsteraAnchor],
      pottedPalm: [gfPalmAnchor],
      barStools: gfBarStoolAnchors,
      gasCooktop: [gfCooktopAnchor],
      kitchenSink: [gfSinkAnchor],
      plantFiddle: plantFiddleAnchor,
      fullLengthMirror: mirrorAnchor,
    },
    dispose() {
      oakMaps.forEach((t) => t.dispose());
      artTex.dispose();
      artMat.dispose();
      extraPlateMats.forEach((m) => m.dispose());
      feltMat.dispose();
      oakFloorMat.dispose();
      marbleMat.dispose();
      oledScreenMat.dispose();
      cabinetMat.dispose();
      wardrobeMat.dispose();
      bookMats.forEach((m) => m.dispose());
    },
  };
}
