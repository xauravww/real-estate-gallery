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

function addTroughPlanter(parent, mats, planterStoneMat, soilMat, x, y, z, length = 1.9, rotY = 0, seed = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addBox(g, length - 0.08, 0.032, 0.32, mats.bronzeFrame, 0, 0.016, 0, { cast: false, receive: true });
  addRounded(g, length, 0.42, 0.4, 0.016, planterStoneMat, 0, 0.23, 0);
  addBox(g, length + 0.03, 0.028, 0.43, mats.bronzeFrame, 0, 0.435, 0, { cast: false, receive: true });
  addBox(g, length - 0.08, 0.02, 0.32, soilMat, 0, 0.425, 0, { cast: false, receive: true });
  // Organic deterministic foliage jitter (zero robotic equal spacing!)
  const rnd = (n) => {
    const s = Math.sin((n + seed * 19.7) * 12.9898) * 43758.5453;
    return s - Math.floor(s);
  };
  const count = Math.max(5, Math.round(length * 3.8));
  for (let i = 0; i < count; i++) {
    const baseT = i / (count - 1);
    const px = -length * 0.41 + baseT * (length * 0.82) + (rnd(i * 3) - 0.5) * 0.09;
    const pz = (rnd(i * 5) - 0.5) * 0.13;
    const stemH = 0.24 + rnd(i * 7) * 0.22;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.017, stemH, 5), mats.trunk);
    stem.position.set(px, 0.435 + stemH * 0.45, pz);
    stem.rotation.set((rnd(i * 11) - 0.5) * 0.15, 0, (rnd(i * 13) - 0.5) * 0.15);
    g.add(stem);
    for (let k = 0; k < 3; k++) {
      const sz = 0.4 + rnd(i * 17 + k) * 0.16;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 0.94), mats.leafCard);
      card.position.set(
        px + (rnd(i * 19 + k) - 0.5) * 0.14,
        0.58 + stemH * 0.4 + k * 0.045,
        pz + (rnd(i * 23 + k) - 0.5) * 0.12
      );
      card.rotation.set(-0.28 + rnd(i * 29 + k) * 0.48, rnd(i * 31 + k) * Math.PI * 2, (rnd(i * 37 + k) - 0.5) * 0.34);
      g.add(card);
    }
  }
  parent.add(g);
}

function addGlassSpigot(parent, mats, rubberMat, x, baseY, z, rotY = 0) {
  const sp = new THREE.Group();
  sp.position.set(x, baseY, z);
  sp.rotation.y = rotY;
  addRounded(sp, 0.11, 0.016, 0.118, 0.004, mats.bronzeFrame, 0, 0.008, 0, { cast: false, receive: true });
  [[-0.04, -0.044], [0.04, -0.044], [-0.04, 0.044], [0.04, 0.044]].forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 6), mats.brass);
    bolt.position.set(bx, 0.018, bz);
    sp.add(bolt);
  });
  addRounded(sp, 0.056, 0.056, 0.068, 0.006, mats.brass, 0, 0.044, 0, { cast: false, receive: true });
  [-0.022, 0.022].forEach((jz) => {
    addRounded(sp, 0.056, 0.095, 0.024, 0.004, mats.brass, 0, 0.115, jz, { cast: false, receive: true });
    addBox(sp, 0.052, 0.088, 0.005, rubberMat, 0, 0.115, jz * 0.42, { cast: false, receive: false });
  });
  [-0.016, 0.016].forEach((sx) => {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 6), mats.bronzeFrame);
    screw.rotation.x = Math.PI * 0.5;
    screw.position.set(sx, 0.115, -0.036);
    sp.add(screw);
  });
  parent.add(sp);
}

// Complete Rooftop Sky Terrace (y = 7.60):
// porcelain paver walkways + contact AO, coated walnut deck platform + recessed step markers,
// full-height frameless glass sky-railing w/ bolted brass spigots & LED handrail,
// west sky pergola (scanned walnut louvers w/ tone/height variation + Edison bulb sockets),
// copper fire-pit bowl GLB, NW sundeck w/ scanned-walnut & marble side table,
// east sky bar & BBQ counter (3-tone scanned walnut slats, veined Calacatta marble top,
// detailed sink & grill dials), architectural gravel ballast + monocrystalline solar array
// (mid-clamps & conduit boxes), skylight w/ flashing, organic stone planters & real GLB props.
export function buildRooftop(mats) {
  const rtY = 7.6;
  const open = ROOF_STAIR.opening;
  const rt = new THREE.Group();
  rt.name = 'RooftopSkyTerrace';

  const texLoader = new THREE.TextureLoader();
  const maps = [];
  const extraMats = [];
  const trackTex = (t) => {
    maps.push(t);
    return t;
  };
  const trackMat = (m) => {
    extraMats.push(m);
    return m;
  };

  const loadTex = (url, isColor, rx = 1, ry = 1) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    return trackTex(t);
  };

  // Reuse scanned CC0 Poly Haven sets for zero extra download bloat
  const tileColor = loadTex('/textures/bath_floor_color.jpg', true);
  const tileNormal = loadTex('/textures/bath_floor_normal.jpg', false);
  const tileRough = loadTex('/textures/bath_floor_roughness.jpg', false);

  const pStoneCol = loadTex('/textures/bath_floor_color.jpg', true, 1.4, 0.45);
  const pStoneNor = loadTex('/textures/bath_floor_normal.jpg', false, 1.4, 0.45);
  const pStoneRgh = loadTex('/textures/bath_floor_roughness.jpg', false, 1.4, 0.45);

  const deckColor = loadTex('/textures/balcony_deck_color.jpg', true);
  const deckNormal = loadTex('/textures/balcony_deck_normal.jpg', false);
  const deckRough = loadTex('/textures/balcony_deck_roughness.jpg', false);

  const gravelColor = loadTex('/textures/roof_gravel_color.jpg', true);
  const gravelNormal = loadTex('/textures/roof_gravel_normal.jpg', false);
  const gravelRough = loadTex('/textures/roof_gravel_roughness.jpg', false);

  // Scanned walnut veneer (matching Master Bedroom & Bathroom joinery!)
  const wnCol = loadTex('/textures/walnut_wood_color.jpg', true, 1.0, 2.0);
  const wnNor = loadTex('/textures/walnut_wood_normal.jpg', false, 1.0, 2.0);
  const wnRgh = loadTex('/textures/walnut_wood_roughness.jpg', false, 1.0, 2.0);

  // Veined Calacatta/Carrara honed cream marble canvas for Sky Bar countertop & sundeck table
  const mbC = document.createElement('canvas');
  mbC.width = 512;
  mbC.height = 512;
  const mctx = mbC.getContext('2d');
  mctx.fillStyle = '#ece6dc';
  mctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    mctx.strokeStyle = i % 2 === 0 ? 'rgba(130,122,110,0.22)' : 'rgba(176,154,122,0.16)';
    mctx.lineWidth = i % 3 === 0 ? 4.2 : 1.8;
    mctx.beginPath();
    let vx = (i * 97) % 512;
    mctx.moveTo(vx, 0);
    for (let s = 1; s <= 18; s++) {
      vx += Math.sin(s * 0.9 + i * 2.1) * 26 + 10;
      mctx.lineTo(vx, (s / 18) * 512);
    }
    mctx.stroke();
  }
  const marbleTex = trackTex(new THREE.CanvasTexture(mbC));
  marbleTex.colorSpace = THREE.SRGBColorSpace;
  marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping;
  marbleTex.repeat.set(1.0, 2.8);

  // Soft rooftop floor contact AO overlay
  const aoC = document.createElement('canvas');
  aoC.width = 512;
  aoC.height = 288;
  const aCtx = aoC.getContext('2d');
  aCtx.clearRect(0, 0, 512, 288);
  const spot = (wx, wz, rx, rz, a) => {
    const cx = ((wx + 10.12) / 15.04) * 512;
    const cy = ((wz + 7.72) / 8.04) * 288;
    const prx = (rx / 15.04) * 512;
    const pry = (rz / 8.04) * 288;
    aCtx.save();
    aCtx.translate(cx, cy);
    aCtx.scale(1, pry / prx);
    const g = aCtx.createRadialGradient(0, 0, prx * 0.22, 0, 0, prx);
    g.addColorStop(0, `rgba(14,10,8,${a})`);
    g.addColorStop(0.65, `rgba(14,10,8,${a * 0.45})`);
    g.addColorStop(1, 'rgba(14,10,8,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(0, 0, prx, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  };
  spot(4.1, -3.45, 0.72, 2.15, 0.42); // sky bar
  spot(4.15, -6.38, 0.8, 0.55, 0.4); // BBQ grill
  spot(-2.75, -0.08, 1.35, 0.42, 0.4); // planters
  spot(0.95, -0.08, 1.3, 0.42, 0.4);
  spot(-2.55, -7.25, 1.48, 0.42, 0.4);
  spot(-9.62, -4.35, 0.42, 0.95, 0.38);
  spot(-6.9, -2.08, 0.65, 0.65, 0.34); // fire pit
  spot(-8.55, -5.85, 0.55, 1.15, 0.32); // loungers
  spot(-6.95, -5.85, 0.55, 1.15, 0.32);
  spot(2.15, -0.35, 0.45, 0.45, 0.3); // plants
  spot(-4.85, -7.12, 0.45, 0.45, 0.3);
  const aoTex = trackTex(new THREE.CanvasTexture(aoC));
  aoTex.colorSpace = THREE.SRGBColorSpace;

  const paverMat = trackMat(
    new THREE.MeshStandardMaterial({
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
    })
  );
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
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
    })
  );
  const planterStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4c4a46,
      map: pStoneCol,
      normalMap: pStoneNor,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: pStoneRgh,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const walnutTones = [0xb98a60, 0xa2744d, 0x734d32].map((col) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: col,
        map: wnCol,
        normalMap: wnNor,
        normalScale: new THREE.Vector2(0.86, 0.86),
        roughnessMap: wnRgh,
        roughness: 0.56,
        metalness: 0.02,
      })
    )
  );
  const walnutDarkMat = walnutTones[2];
  const gravelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2bcb2,
      map: gravelColor,
      normalMap: gravelNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: gravelRough,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3128,
      map: gravelColor,
      normalMap: gravelNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.98,
    })
  );
  const wireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.72 }));
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x232629, roughness: 0.32, metalness: 0.82 }));
  const alumMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.28, metalness: 0.88 }));
  const hotTickMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc84b3e, roughness: 0.45 }));
  const spigotRubberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.88, metalness: 0.0 }));
  const stoneTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: marbleTex,
      roughness: 0.28,
      metalness: 0.04,
      envMapIntensity: 1.15,
    })
  );
  const floorAoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );

  // High-res realistic monocrystalline silicon solar panel canvas texture (6x10 wafer cells + busbars)
  const solC = document.createElement('canvas');
  solC.width = 512;
  solC.height = 512;
  const sctx = solC.getContext('2d');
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
      const grad = sctx.createLinearGradient(x, y, x + cw, y + ch);
      const shift = ((r * 7 + c * 13) % 5) * 2;
      grad.addColorStop(0, `rgb(${10 + shift},${26 + shift},${52 + shift * 2})`);
      grad.addColorStop(0.55, `rgb(${16 + shift},${42 + shift},${78 + shift * 2})`);
      grad.addColorStop(1, `rgb(${9 + shift},${23 + shift},${48 + shift * 2})`);
      sctx.fillStyle = grad;
      sctx.fillRect(x, y, cw, ch);
      sctx.fillStyle = 'rgba(205,220,238,0.22)';
      for (let f = 1; f < 6; f++) {
        sctx.fillRect(x + 2, y + (ch / 6) * f, cw - 4, 1);
      }
      sctx.fillStyle = 'rgba(225,235,248,0.72)';
      for (let b = 1; b <= 4; b++) {
        sctx.fillRect(x + (cw / 5) * b - 0.8, y, 1.5, ch);
      }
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
  const solarTex = trackTex(new THREE.CanvasTexture(solC));
  solarTex.colorSpace = THREE.SRGBColorSpace;
  solarTex.anisotropy = 4;
  const solarCellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: solarTex,
      roughness: 0.14,
      metalness: 0.45,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    })
  );
  const skyGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9ec6da,
      roughness: 0.04,
      metalness: 0.18,
      reflectivity: 1.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
      envMapIntensity: 1.85,
    })
  );
  const lanternGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff5e0,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    })
  );

  // Tactile woven bouclé outdoor rug canvas (color + bump normal!)
  const rugC = document.createElement('canvas');
  rugC.width = 256;
  rugC.height = 256;
  const rctx = rugC.getContext('2d');
  rctx.fillStyle = '#c8beae';
  rctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    rctx.fillStyle = y % 8 === 0 ? 'rgba(84,72,58,0.16)' : 'rgba(255,250,242,0.12)';
    rctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 6) {
    rctx.fillStyle = x % 12 === 0 ? 'rgba(76,64,52,0.13)' : 'rgba(255,248,238,0.1)';
    rctx.fillRect(x, 0, 2, 256);
  }
  const rugTex = trackTex(new THREE.CanvasTexture(rugC));
  rugTex.colorSpace = THREE.SRGBColorSpace;
  rugTex.wrapS = rugTex.wrapT = THREE.RepeatWrapping;
  rugTex.repeat.set(4.5, 3.8);
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd5cab8,
      map: rugTex,
      bumpMap: rugTex,
      bumpScale: 0.012,
      roughness: 0.96,
    })
  );

  // Helper for uniform world-scaled top UVs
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

  // ---- 1. Rooftop Porcelain Paver Floor + Contact AO Overlay ----
  const rMinX = -10.12;
  const rMaxX = 4.92;
  const rMinZ = -7.72;
  const rMaxZ = 0.32;
  const pY = rtY + 0.008;
  addScaledSlab(open.minX - rMinX, rMaxZ - rMinZ, 0.016, (rMinX + open.minX) * 0.5, pY, (rMinZ + rMaxZ) * 0.5, paverMat, 1.9);
  addScaledSlab(rMaxX - open.maxX, rMaxZ - rMinZ, 0.016, (open.maxX + rMaxX) * 0.5, pY, (rMinZ + rMaxZ) * 0.5, paverMat, 1.9);
  addScaledSlab(open.maxX - open.minX, open.minZ - rMinZ, 0.016, (open.minX + open.maxX) * 0.5, pY, (rMinZ + open.minZ) * 0.5, paverMat, 1.9);
  addScaledSlab(open.maxX - open.minX, rMaxZ - open.maxZ, 0.016, (open.minX + open.maxX) * 0.5, pY, (open.maxZ + rMaxZ) * 0.5, paverMat, 1.9);

  const rtAo = new THREE.Mesh(new THREE.PlaneGeometry(15.04, 8.04), floorAoMat);
  rtAo.rotation.x = -Math.PI * 0.5;
  rtAo.position.set(-2.6, rtY + 0.019, -3.7);
  rt.add(rtAo);

  // Raised Warm Coated Wood Deck Platform + Bronze Trim + Subtle Deck Step Marker Lights
  const deckTopY = rtY + 0.032;
  addScaledSlab(4.65, 7.52, 0.024, -7.58, rtY + 0.02, -3.72, deckMat, 1.65);
  addBox(rt, 4.69, 0.028, 0.03, mats.bronzeFrame, -7.58, rtY + 0.022, 0.045, { cast: false, receive: true });
  addBox(rt, 4.69, 0.028, 0.03, mats.bronzeFrame, -7.58, rtY + 0.022, -7.485, { cast: false, receive: true });
  addBox(rt, 0.03, 0.028, 7.56, mats.bronzeFrame, -5.24, rtY + 0.022, -3.72, { cast: false, receive: true });
  addBox(rt, 0.03, 0.028, 7.56, mats.bronzeFrame, -9.91, rtY + 0.022, -3.72, { cast: false, receive: true });
  // Subtle recessed warm LED deck-edge step marker bars along the east lip
  [-5.8, -3.8, -1.8].forEach((mz) => {
    addBox(rt, 0.01, 0.012, 0.14, mats.soffitGlow, -5.222, rtY + 0.022, mz, { cast: false, receive: false });
  });

  // ---- 2. Full-Height Frameless Glass Sky-Railing + Bolted Brass Spigots + LED Handrail ----
  const railBaseY = 8.03;
  const gH = 0.64;
  const gTopY = railBaseY + gH;
  const railX0 = -10.15;
  const railX1 = 4.95;
  const railZ0 = -7.75;
  const railZ1 = 0.35;
  const rW = railX1 - railX0;
  const rD = railZ1 - railZ0;
  const rCx = (railX0 + railX1) * 0.5;
  const rCz = (railZ0 + railZ1) * 0.5;

  [[railX0, railZ1], [railX1, railZ1], [railX1, railZ0], [railX0, railZ0]].forEach(([px, pz]) => {
    addBox(rt, 0.06, gH + 0.04, 0.06, mats.bronzeFrame, px, railBaseY + gH * 0.5, pz);
    addBox(rt, 0.1, 0.018, 0.1, mats.bronzeFrame, px, railBaseY + 0.009, pz, { cast: false, receive: true });
  });
  [railZ1, railZ0].forEach((bz) => {
    addBox(rt, rW + 0.06, 0.04, 0.07, mats.bronzeFrame, rCx, gTopY, bz);
    addBox(rt, rW - 0.1, 0.016, 0.02, mats.soffitGlow, rCx, gTopY - 0.024, bz + (bz > rCz ? -0.02 : 0.02), {
      cast: false,
      receive: false,
    });
    for (let sx = railX0 + 2.4; sx < railX1 - 1.0; sx += 2.5) {
      addGlassSpigot(rt, mats, spigotRubberMat, sx, railBaseY, bz, 0);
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
      addGlassSpigot(rt, mats, spigotRubberMat, bx, railBaseY, sz, Math.PI * 0.5);
    }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(rD - 0.08, gH - 0.04), mats.balustradeGlass);
    pane.position.set(bx, railBaseY + gH * 0.5, rCz);
    pane.rotation.y = Math.PI * 0.5;
    rt.add(pane);
  });

  // ---- 3. West Sky Pergola Lounge (Scanned-Walnut Louvers w/ Variation + Edison Bulb Sockets) ----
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

  [[pgX0, pgZ0], [pgX1, pgZ0], [pgX0, pgZ1], [pgX1, pgZ1]].forEach(([px, pz]) => {
    addBox(skyPerg, 0.12, pgH, 0.12, mats.bronzeFrame, px, deckTopY + pgH * 0.5, pz);
    addBox(skyPerg, 0.18, 0.036, 0.18, mats.brass, px, deckTopY + 0.018, pz, { cast: false, receive: true });
    [[-0.068, -0.068], [0.068, -0.068], [-0.068, 0.068], [0.068, 0.068]].forEach(([bx, bz]) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 6), mats.bronzeFrame);
      bolt.position.set(px + bx, deckTopY + 0.04, pz + bz);
      skyPerg.add(bolt);
    });
  });
  addBox(skyPerg, pgW + 0.16, 0.16, 0.14, mats.bronzeFrame, pgCx, pgTop, pgZ0);
  addBox(skyPerg, pgW + 0.16, 0.16, 0.14, mats.bronzeFrame, pgCx, pgTop, pgZ1);
  addBox(skyPerg, 0.14, 0.16, pgD + 0.16, mats.bronzeFrame, pgX0, pgTop, pgCz);
  addBox(skyPerg, 0.14, 0.16, pgD + 0.16, mats.bronzeFrame, pgX1, pgTop, pgCz);
  // 12 individually tone/depth-varied scanned walnut pergola louvers
  for (let i = 0; i < 12; i++) {
    const lz = pgZ0 + 0.25 + (i / 11) * (pgD - 0.5);
    const dy = ((i % 3) - 1) * 0.0018;
    const mat = walnutTones[i % walnutTones.length];
    addBox(skyPerg, pgW - 0.08, 0.11, 0.075, mat, pgCx, pgTop + 0.02 + dy, lz);
  }
  [-3.55, -2.55, -1.55, -0.65].forEach((sz, row) => {
    const start = new THREE.Vector3(pgX0 + 0.08, pgTop - 0.08, sz);
    const mid = new THREE.Vector3(pgCx, pgTop - 0.34 - (row % 2) * 0.05, sz);
    const end = new THREE.Vector3(pgX1 - 0.08, pgTop - 0.08, sz);
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    skyPerg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.008, 6, false), wireMat));
    for (let b = 1; b <= 6; b++) {
      const pt = curve.getPoint(b / 7);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.026, 8), wireMat);
      sock.position.set(pt.x, pt.y - 0.014, pt.z);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 10), mats.brass);
      collar.position.set(pt.x, pt.y - 0.028, pt.z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), mats.soffitGlow);
      bulb.position.set(pt.x, pt.y - 0.056, pt.z);
      skyPerg.add(sock, collar, bulb);
    }
  });
  const skyPergGlow = new THREE.PointLight(0xffcb88, 1.0, 7.6, 2);
  skyPergGlow.position.set(pgCx, pgTop - 0.55, pgCz);
  skyPerg.add(skyPergGlow);
  rt.add(skyPerg);

  // Tactile woven outdoor rug under the pergola sofa + fire pit (subtle organic angle)
  const pRug = new THREE.Group();
  pRug.position.set(-7.58, deckTopY, -2.08);
  pRug.rotation.y = 0.012;
  addRounded(pRug, 3.16, 0.014, 2.86, 0.01, mats.bronzeFrame, 0, 0.007, 0, { cast: false, receive: true });
  addRounded(pRug, 3.08, 0.016, 2.78, 0.008, rugMat, 0, 0.01, 0, { cast: false, receive: true });
  rt.add(pRug);

  // Real copper outdoor fire-pit bowl anchor (`fire_pit_bowl.glb`)
  const firePitAnchor = new THREE.Group();
  firePitAnchor.name = 'anchor_firePitBowl';
  firePitAnchor.position.set(-6.9, deckTopY + 0.01, -2.08);
  const fireGlow = new THREE.PointLight(0xff8c3a, 1.1, 4.8, 2);
  fireGlow.position.set(0, 0.72, 0);
  firePitAnchor.add(fireGlow);
  rt.add(firePitAnchor);

  // ---- 4. NW Sundeck Side Table (Scanned Walnut + Veined Marble Top + Tumblers & Candle) ----
  const lt = new THREE.Group();
  lt.position.set(-7.75, deckTopY, -5.92);
  lt.rotation.y = 0.04;
  addRounded(lt, 0.42, 0.38, 0.42, 0.018, walnutDarkMat, 0, 0.19, 0);
  addRounded(lt, 0.44, 0.032, 0.44, 0.008, stoneTopMat, 0, 0.396, 0);
  const ltTray = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.012, 18), mats.brass);
  ltTray.position.set(0, 0.418, 0);
  lt.add(ltTray);
  [-0.044, 0.048].forEach((ox, i) => {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, i === 0 ? 0.092 : 0.078, 12), lanternGlassMat);
    gl.position.set(ox, 0.468, i === 0 ? -0.028 : 0.034);
    lt.add(gl);
  });
  rt.add(lt);

  // ---- 5. East Sky Bar & BBQ Counter (3-Tone Scanned Walnut Slats + Calacatta Marble Top + Brass Hardware) ----
  const bar = new THREE.Group();
  bar.name = 'RooftopSkyBar';
  const bx = 4.1;
  const bz = -3.45;
  const bDepth = 0.86;
  const bLen = 3.65;
  addBox(bar, bDepth - 0.12, 0.1, bLen - 0.12, mats.bronzeFrame, bx + 0.04, rtY + 0.05, bz, { cast: false, receive: true });
  addBox(bar, 0.02, 0.02, bLen - 0.24, mats.soffitGlow, bx - bDepth * 0.5 + 0.08, rtY + 0.09, bz, { cast: false, receive: false });
  // Sink cutout hole bounds (declared before cabinet carcass & marble slab splits)
  const holeX0 = 3.9;
  const holeX1 = 4.34;
  const holeZ0 = bz + 0.52;
  const holeZ1 = bz + 1.18;
  // Split walnut cabinet carcass around sink bowl zone so zero wood cuts through the hollow double-bowl sink!
  const carX = bx + 0.05;
  const carW = bDepth - 0.1;
  const carZ0 = bz - bLen * 0.5;
  const carZ1 = bz + bLen * 0.5;
  addRounded(bar, carW, 0.88, holeZ0 - carZ0, 0.012, walnutDarkMat, carX, rtY + 0.54, (carZ0 + holeZ0) * 0.5);
  addRounded(bar, carW, 0.88, carZ1 - holeZ1, 0.012, walnutDarkMat, carX, rtY + 0.54, (holeZ1 + carZ1) * 0.5);
  addRounded(bar, carW, 0.56, holeZ1 - holeZ0, 0.012, walnutDarkMat, carX, rtY + 0.38, (holeZ0 + holeZ1) * 0.5);
  // Subtle front fascia apron below marble overhang hiding under-sink gap
  addBox(bar, 0.04, 0.32, holeZ1 - holeZ0, walnutDarkMat, carX - carW * 0.5 + 0.02, rtY + 0.82, (holeZ0 + holeZ1) * 0.5, { cast: false, receive: true });
  // 24 individually tone/depth-varied scanned walnut cabinet slats!
  for (let i = 0; i < 24; i++) {
    const sz = bz - bLen * 0.47 + (i / 23) * (bLen * 0.94);
    const dx = ((i % 3) - 1) * 0.0018;
    const mat = walnutTones[(i * 7) % walnutTones.length];
    addBox(bar, 0.032, 0.78, 0.042, mat, bx - bDepth * 0.5 + 0.09 + dx, rtY + 0.52, sz, { cast: false, receive: true });
  }
  // Calacatta marble bar countertop cleanly cut out around the real drop-in double-bowl stainless sink
  const topY = rtY + 1.005;
  const topH = 0.055;
  const topX0 = bx - 0.03 - (bDepth + 0.18) * 0.5; // 3.55
  const topX1 = bx - 0.03 + (bDepth + 0.18) * 0.5; // 4.59
  const topZ0 = bz - (bLen + 0.12) * 0.5; // -5.335
  const topZ1 = bz + (bLen + 0.12) * 0.5; // -1.565
  addBox(bar, topX1 - topX0, topH, holeZ0 - topZ0, stoneTopMat, (topX0 + topX1) * 0.5, topY, (topZ0 + holeZ0) * 0.5);
  addBox(bar, topX1 - topX0, topH, topZ1 - holeZ1, stoneTopMat, (topX0 + topX1) * 0.5, topY, (holeZ1 + topZ1) * 0.5);
  addBox(bar, holeX0 - topX0, topH, holeZ1 - holeZ0, stoneTopMat, (topX0 + holeX0) * 0.5, topY, (holeZ0 + holeZ1) * 0.5);
  addBox(bar, topX1 - holeX1, topH, holeZ1 - holeZ0, stoneTopMat, (holeX1 + topX1) * 0.5, topY, (holeZ0 + holeZ1) * 0.5);
  addBox(bar, 0.018, 0.02, bLen + 0.06, mats.brass, bx - bDepth * 0.5 - 0.11, rtY + 0.99, bz, { cast: false, receive: false });

  // REAL `gas_cooktop.glb` (horrd CC0 brushed-steel 4-burner w/ cast-iron grates & knobs)
  const gasCooktopAnchor = new THREE.Group();
  gasCooktopAnchor.name = 'anchor_gasCooktop';
  gasCooktopAnchor.position.set(4.12, rtY + 1.032, bz - 0.92);
  addRounded(gasCooktopAnchor, 0.52, 0.03, 0.64, 0.006, steelMat, 0, 0.015, 0);
  bar.add(gasCooktopAnchor);

  // REAL `kitchen_sink.glb` (double-bowl drop-in stainless sink w/ gooseneck faucet, rim flush on marble!)
  const kitchenSinkAnchor = new THREE.Group();
  kitchenSinkAnchor.name = 'anchor_kitchenSink';
  kitchenSinkAnchor.position.set(4.12, rtY + 1.032, bz + 0.85);
  bar.add(kitchenSinkAnchor);

  // REAL `wine_tray.glb` (wood serving tray with wine bottle & 2 wine glasses)
  const wineTrayAnchor = new THREE.Group();
  wineTrayAnchor.name = 'anchor_wineTray';
  wineTrayAnchor.position.set(3.98, rtY + 1.032, bz + 0.02);
  bar.add(wineTrayAnchor);
  rt.add(bar);

  // ---- 6. Solar Utility & Skylight Gravel Ballast Frame + Monocrystalline Solar Array ----
  const gravelTopY = rtY + 0.04;
  addScaledSlab(7.14, 2.86, 0.04, -1.55, rtY + 0.02, -5.22, gravelMat, 0.8);
  addBox(rt, 7.2, 0.06, 0.05, mats.bronzeFrame, -1.55, rtY + 0.03, -6.65, { cast: false, receive: true });
  addBox(rt, 7.2, 0.06, 0.05, mats.bronzeFrame, -1.55, rtY + 0.03, -3.79, { cast: false, receive: true });
  addBox(rt, 0.05, 0.06, 2.91, mats.bronzeFrame, -5.12, rtY + 0.03, -5.22, { cast: false, receive: true });
  addBox(rt, 0.05, 0.06, 2.91, mats.bronzeFrame, 2.02, rtY + 0.03, -5.22, { cast: false, receive: true });

  const solGroup = new THREE.Group();
  solGroup.name = 'RooftopSolarArray';
  const tilt = 0.28;
  const sinT = Math.sin(tilt);
  const pw = 1.56;
  const pd = 1.08;
  const railCenterY = gravelTopY + 0.36;
  for (let row = 0; row < 2; row++) {
    const rz = -5.85 + row * 1.38;
    [-0.3, 0.3].forEach((dz) => {
      const ry = railCenterY - dz * sinT - 0.038;
      addBox(solGroup, 5.2, 0.036, 0.042, alumMat, -2.35, ry, rz + dz, { cast: true, receive: true });
    });
    // Row conduit pipe + DC combiner junction box on east rail end
    addBox(solGroup, 5.1, 0.022, 0.022, steelMat, -2.35, gravelTopY + 0.035, rz - 0.44, { cast: false, receive: true });
    addRounded(solGroup, 0.16, 0.12, 0.09, 0.01, steelMat, 0.24, gravelTopY + 0.09, rz - 0.44, { cast: false, receive: true });

    for (let col = 0; col < 3; col++) {
      const px = -4.15 + col * 1.8;
      [-0.56, 0.56].forEach((lx) => {
        [-0.3, 0.3].forEach((dz) => {
          const topY = railCenterY - dz * sinT - 0.054;
          const legH = Math.max(0.08, topY - (gravelTopY + 0.05));
          addBox(solGroup, 0.2, 0.06, 0.24, mats.concreteDark, px + lx, gravelTopY + 0.03, rz + dz, { cast: false, receive: true });
          addBox(solGroup, 0.036, legH, 0.036, steelMat, px + lx, gravelTopY + 0.05 + legH * 0.5, rz + dz, { cast: true, receive: true });
          addBox(solGroup, 0.054, 0.02, 0.06, alumMat, px + lx, topY + 0.008, rz + dz, { cast: false, receive: false });
        });
      });

      const pGroup = new THREE.Group();
      pGroup.position.set(px, railCenterY, rz);
      pGroup.rotation.x = tilt;
      addBox(pGroup, pw - 0.04, 0.018, pd - 0.04, steelMat, 0, -0.008, 0, { cast: true, receive: true });
      const cellPane = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.08, pd - 0.08), solarCellMat);
      cellPane.rotation.x = -Math.PI * 0.5;
      cellPane.position.set(0, 0.009, 0);
      pGroup.add(cellPane);
      const fH = 0.038;
      const fT = 0.038;
      addBox(pGroup, pw, fH, fT, alumMat, 0, 0.002, -pd * 0.5 + fT * 0.5, { cast: false, receive: true });
      addBox(pGroup, pw, fH, fT, alumMat, 0, 0.002, pd * 0.5 - fT * 0.5, { cast: false, receive: true });
      addBox(pGroup, fT, fH, pd, alumMat, -pw * 0.5 + fT * 0.5, 0.002, 0, { cast: false, receive: true });
      addBox(pGroup, fT, fH, pd, alumMat, pw * 0.5 - fT * 0.5, 0.002, 0, { cast: false, receive: true });
      addBox(pGroup, 0.018, 0.014, pd - 0.08, alumMat, 0, 0.008, 0, { cast: false, receive: false });
      solGroup.add(pGroup);
    }
  }
  rt.add(solGroup);

  // Raised architectural skylight curb + anodized drip flashing + gasket + cross-mullion
  const skyGroup = new THREE.Group();
  skyGroup.name = 'RooftopSkylight';
  skyGroup.position.set(1.2, gravelTopY, -5.75);
  addBox(skyGroup, 1.48, 0.24, 1.38, mats.bronzeFrame, 0, 0.12, 0);
  addBox(skyGroup, 1.54, 0.022, 1.44, alumMat, 0, 0.238, 0, { cast: false, receive: true });
  const skyPane = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.22), skyGlassMat);
  skyPane.rotation.x = -Math.PI * 0.5;
  skyPane.position.set(0, 0.252, 0);
  addBox(skyGroup, 1.38, 0.028, 0.04, alumMat, 0, 0.259, 0, { cast: false, receive: true });
  addBox(skyGroup, 0.04, 0.028, 1.28, alumMat, 0, 0.259, 0, { cast: false, receive: true });
  skyGroup.add(skyPane);
  rt.add(skyGroup);

  // Warm threshold strip at full-height walk-in rooftop lift penthouse (cap now built in buildInterior.js at y=10.22)
  addBox(rt, 0.9, 0.02, 0.03, mats.soffitGlow, 2.7, 7.625, -5.9, { cast: false, receive: false });

  // ---- 7. Real Potted Architectural Planter GLBs (no flat leaf cards!) + Real BBQ Grill + Real Candle Lanterns ----
  const rtPlanterBlack = [];
  const rtPlanterWhite = [];
  const rtPottedPalm = [];
  const addPlanterSlot = (arr, name, x, y, z, scale = 1, rotY = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    g.userData = { scale, rotY };
    rt.add(g);
    arr.push(g);
    return g;
  };
  // South railing border (clear of stair opening & walkways)
  addPlanterSlot(rtPlanterBlack, 'anchor_rtPB_0', -3.55, rtY + 0.016, -0.18, 1.0, 0.4);
  addPlanterSlot(rtPlanterWhite, 'anchor_rtPW_0', -2.78, rtY + 0.016, -0.18, 1.04, 1.25);
  addPlanterSlot(rtPlanterBlack, 'anchor_rtPB_1', -2.0, rtY + 0.016, -0.18, 0.94, 2.3);
  addPlanterSlot(rtPlanterBlack, 'anchor_rtPB_2', 0.2, rtY + 0.016, -0.18, 0.98, 0.85);
  addPlanterSlot(rtPlanterWhite, 'anchor_rtPW_1', 0.98, rtY + 0.016, -0.18, 1.02, -0.5);
  addPlanterSlot(rtPottedPalm, 'anchor_rtPP_0', 1.76, rtY + 0.016, -0.18, 0.96, 1.1);
  // North railing border behind solar gravel bed
  addPlanterSlot(rtPlanterBlack, 'anchor_rtPB_3', -3.45, rtY + 0.016, -7.22, 1.02, 0.65);
  addPlanterSlot(rtPlanterWhite, 'anchor_rtPW_2', -2.55, rtY + 0.016, -7.22, 0.96, 1.8);
  addPlanterSlot(rtPlanterBlack, 'anchor_rtPB_4', -1.65, rtY + 0.016, -7.22, 1.0, -0.9);
  // West raised wood deck transition between pergola lounge & sun loungers
  addPlanterSlot(rtPottedPalm, 'anchor_rtPP_1', -9.55, deckTopY, -4.45, 1.06, 0.3);
  addPlanterSlot(rtPlanterBlack, 'anchor_rtPB_5', -9.55, deckTopY, -5.18, 0.94, 1.45);

  const bbqGrillAnchor = new THREE.Group();
  bbqGrillAnchor.name = 'anchor_bbqGrill';
  bbqGrillAnchor.position.set(4.15, rtY + 0.016, -6.38);
  bbqGrillAnchor.userData = { rotY: 0.04 };
  rt.add(bbqGrillAnchor);

  const rooftopLanternAnchors = [
    [3.65, rtY + 0.016, -0.15, 0.35],
    [-5.18, rtY + 0.016, -0.12, -0.45],
    [-1.05, rtY + 0.016, -3.55, 0.92],
    [-5.55, rtY + 0.016, -6.95, 1.45],
  ].map(([lx, ly, lz, ry], i) => {
    const g = new THREE.Group();
    g.name = `anchor_rooftopLantern_${i}`;
    g.position.set(lx, ly, lz);
    g.userData = { rotY: ry };
    rt.add(g);
    return g;
  });

  // ---- 8. Swappable GLB Anchors (with subtle human angle asymmetry!) ----
  const roofSofaBenchAnchor = new THREE.Group();
  roofSofaBenchAnchor.name = 'anchor_roofSofaBench';
  roofSofaBenchAnchor.position.set(-8.42, deckTopY + 0.01, -2.08);
  rt.add(roofSofaBenchAnchor);

  const sunLoungerAnchors = [
    [-8.55, -5.85, -0.04],
    [-6.95, -5.85, 0.05],
  ].map(([lx, lz, ry], i) => {
    const g = new THREE.Group();
    g.name = `anchor_sunLounger_${i}`;
    g.position.set(lx, deckTopY, lz);
    g.userData = { rotY: ry };
    rt.add(g);
    return g;
  });

  const patioUmbrellaAnchor = new THREE.Group();
  patioUmbrellaAnchor.name = 'anchor_patioUmbrella';
  patioUmbrellaAnchor.position.set(-8.85, deckTopY, -6.62);
  rt.add(patioUmbrellaAnchor);

  const barStoolAnchors = [
    [-4.45, 0.08],
    [-3.45, -0.05],
    [-2.45, 0.12],
  ].map(([sz, ry], i) => {
    const g = new THREE.Group();
    g.name = `anchor_barStool_${i}`;
    g.position.set(3.26, rtY + 0.016, sz);
    g.userData = { rotY: ry };
    rt.add(g);
    return g;
  });

  const rooftopPlantAnchors = [
    [2.45, -0.26],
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
      planterBlack: rtPlanterBlack,
      planterWhite: rtPlanterWhite,
      pottedPalm: rtPottedPalm,
      gasCooktop: gasCooktopAnchor,
      kitchenSink: kitchenSinkAnchor,
      wineTray: wineTrayAnchor,
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
