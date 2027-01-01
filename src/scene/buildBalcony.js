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

function addTroughPlanter(parent, mats, planterStoneMat, soilMat, x, y, z, length = 1.9, rotY = 0, seed = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Architectural scanned-stone concrete trough + recessed shadow plinth + brushed-bronze lip
  addBox(g, length - 0.08, 0.032, 0.34, mats.bronzeFrame, 0, 0.016, 0, { cast: false, receive: true });
  addRounded(g, length, 0.42, 0.42, 0.016, planterStoneMat, 0, 0.23, 0);
  addBox(g, length + 0.03, 0.028, 0.45, mats.bronzeFrame, 0, 0.435, 0, { cast: false, receive: true });
  // Organic pebbled soil bed
  addBox(g, length - 0.08, 0.02, 0.34, soilMat, 0, 0.425, 0, { cast: false, receive: true });
  // Non-uniform, organic layered foliage clusters (deterministic pseudo-random jitter — zero robotic spacing!)
  const rnd = (n) => {
    const s = Math.sin((n + seed * 17.3) * 12.9898) * 43758.5453;
    return s - Math.floor(s);
  };
  const count = Math.max(5, Math.round(length * 3.8));
  for (let i = 0; i < count; i++) {
    const baseT = i / (count - 1);
    const px = -length * 0.41 + baseT * (length * 0.82) + (rnd(i * 3) - 0.5) * 0.08;
    const pz = (rnd(i * 5) - 0.5) * 0.14;
    const stemH = 0.24 + rnd(i * 7) * 0.2;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.017, stemH, 5), mats.trunk);
    stem.position.set(px, 0.435 + stemH * 0.45, pz);
    stem.rotation.set((rnd(i * 11) - 0.5) * 0.14, 0, (rnd(i * 13) - 0.5) * 0.16);
    g.add(stem);
    for (let k = 0; k < 3; k++) {
      const sz = 0.4 + rnd(i * 17 + k) * 0.16;
      const card = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 0.94), mats.leafCard);
      card.position.set(
        px + (rnd(i * 19 + k) - 0.5) * 0.14,
        0.58 + stemH * 0.4 + k * 0.045,
        pz + (rnd(i * 23 + k) - 0.5) * 0.12
      );
      card.rotation.set(-0.28 + rnd(i * 29 + k) * 0.46, rnd(i * 31 + k) * Math.PI * 2, (rnd(i * 37 + k) - 0.5) * 0.34);
      g.add(card);
    }
  }
  parent.add(g);
}

// Resort-grade upper balcony & east pergola terrace finishing:
// scanned CC0 Poly Haven wood decking, deck contact AO, drainage slot grates,
// brushed-bronze LED handrail lip, woven bouclé rugs with normal bump,
// organic stone trough planters, Edison cafe lights w/ bulb sockets,
// real `outdoor_lantern.glb` lanterns, and patio sofa set anchor.
export function buildBalcony(mats) {
  const ufY = 3.98;
  const deckY = ufY + 0.01; // top surface y = 4.00
  const balc = new THREE.Group();
  balc.name = 'ResortBalconyAndTerrace';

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

  const loadTex = (url, isColor, rx, ry) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    return trackTex(t);
  };

  const deckColor = loadTex('/textures/balcony_deck_color.jpg', true, 1, 1);
  const deckNormal = loadTex('/textures/balcony_deck_normal.jpg', false, 1, 1);
  const deckRough = loadTex('/textures/balcony_deck_roughness.jpg', false, 1, 1);

  const stoneCol = loadTex('/textures/bath_floor_color.jpg', true, 1.4, 0.45);
  const stoneNor = loadTex('/textures/bath_floor_normal.jpg', false, 1.4, 0.45);
  const stoneRgh = loadTex('/textures/bath_floor_roughness.jpg', false, 1.4, 0.45);

  const gravelCol = loadTex('/textures/roof_gravel_color.jpg', true, 3.0, 0.7);
  const gravelNor = loadTex('/textures/roof_gravel_normal.jpg', false, 3.0, 0.7);

  // Tactile woven bouclé/jute outdoor rug canvas (color + bump normal texture!)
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
  rugTex.repeat.set(3.5, 2.5);

  // Soft balcony contact AO overlay (darkens footprints under planters, sofa set, lounge & deck edge)
  const aoC = document.createElement('canvas');
  aoC.width = 512;
  aoC.height = 256;
  const aCtx = aoC.getContext('2d');
  aCtx.clearRect(0, 0, 512, 256);
  const spot = (wx, wz, rx, rz, a) => {
    // Map world x[-12.56..7.0], z[-7.78..1.42] -> canvas 512x256
    const cx = ((wx + 12.56) / 19.56) * 512;
    const cy = ((wz + 7.78) / 9.2) * 256;
    const prx = (rx / 19.56) * 512;
    const pry = (rz / 9.2) * 256;
    aCtx.save();
    aCtx.translate(cx, cy);
    aCtx.scale(1, pry / prx);
    const g = aCtx.createRadialGradient(0, 0, prx * 0.2, 0, 0, prx);
    g.addColorStop(0, `rgba(14,10,8,${a})`);
    g.addColorStop(0.65, `rgba(14,10,8,${a * 0.45})`);
    g.addColorStop(1, 'rgba(14,10,8,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(0, 0, prx, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  };
  spot(-5.65, 1.12, 1.25, 0.46, 0.42); // trough planter 1
  spot(-8.45, 1.12, 1.28, 0.46, 0.42); // trough planter 2
  spot(5.22, -4.85, 1.48, 0.46, 0.42); // pergola planter
  spot(5.8, -2.55, 1.42, 1.15, 0.36); // patio sofa set
  spot(6.28, -4.15, 0.48, 0.48, 0.34); // terrace plant
  spot(-3.15, -1.12, 0.65, 0.65, 0.32); // corner armchair
  spot(-3.78, -1.48, 0.36, 0.36, 0.28); // floor lamp
  const aoTex = trackTex(new THREE.CanvasTexture(aoC));
  aoTex.colorSpace = THREE.SRGBColorSpace;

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
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const planterStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4c4a46,
      map: stoneCol,
      normalMap: stoneNor,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: stoneRgh,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x352b22,
      map: gravelCol,
      normalMap: gravelNor,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.98,
    })
  );
  const outdoorRugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd5cab8,
      map: rugTex,
      bumpMap: rugTex,
      bumpScale: 0.012,
      roughness: 0.96,
      metalness: 0.0,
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
  const wireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.72 }));
  const darkRecessMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181614, roughness: 0.85 }));
  const floorAoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );

  // Uniform world-scaled plank UVs (zero stretching across deck slabs)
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

  // ---- 1. Scanned Wood Decking Covering ENTIRE Balcony Slab (incl. Rear North Walkway!) + Expansion Joints + Contact AO ----
  addDeckSlab(19.7, 1.98, -2.8, 0.49, false); // South front strip (-12.65..7.05, -0.50..1.48)
  addDeckSlab(3.45, 7.35, 5.325, -4.175, false); // East pergola strip (3.60..7.05, -7.85..-0.50)
  addDeckSlab(7.76, 1.22, -0.28, -1.11, false); // South of bedroom glass (-4.16..3.60, -1.72..-0.50)
  addDeckSlab(3.51, 7.35, -10.895, -4.175, false); // West of bathroom wing (-12.65..-9.14, -7.85..-0.50)
  addDeckSlab(12.74, 0.97, -2.77, -7.365, false); // Rear North walkway behind bedroom & bathroom (-9.14..3.60, -7.85..-6.88)
  // Subtle bronze deck transition joint strips
  addBox(balc, 3.45, 0.022, 0.018, mats.bronzeFrame, 5.325, deckY + 0.001, -0.5, { cast: false, receive: true });
  addBox(balc, 3.51, 0.022, 0.018, mats.bronzeFrame, -10.895, deckY + 0.001, -0.5, { cast: false, receive: true });
  addBox(balc, 0.018, 0.022, 0.97, mats.bronzeFrame, -4.22, deckY + 0.001, -7.365, { cast: false, receive: true });
  addBox(balc, 0.018, 0.022, 0.97, mats.bronzeFrame, 3.6, deckY + 0.001, -7.365, { cast: false, receive: true });

  // Soft balcony contact AO overlay
  const balcAo = new THREE.Mesh(new THREE.PlaneGeometry(19.56, 9.2), floorAoMat);
  balcAo.rotation.x = -Math.PI * 0.5;
  balcAo.position.set(-2.78, ufY + 0.023, -3.18);
  balc.add(balcAo);

  // Subtle recessed architectural slot drain grates near front balustrade
  [-4.2, 1.8, 5.3].forEach((dx) => {
    addBox(balc, 0.62, 0.006, 0.048, mats.bronzeFrame, dx, ufY + 0.022, 1.28, { cast: false, receive: false });
    addBox(balc, 0.56, 0.007, 0.016, darkRecessMat, dx, ufY + 0.023, 1.28, { cast: false, receive: false });
  });

  // ---- 2. Under-Handrail LED Glow Strip with Matte-Bronze Mounting Channel ----
  addBox(balc, 19.44, 0.022, 0.032, mats.bronzeFrame, -2.8, ufY + 0.992, 1.445, { cast: false, receive: false });
  addBox(balc, 19.4, 0.014, 0.02, mats.soffitGlow, -2.8, ufY + 0.976, 1.445, { cast: false, receive: false });

  // ---- 3. Tactile Woven Bouclé Area Rugs (subtle organic rotation!) ----
  const addWovenRug = (w, d, x, z, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, ufY + 0.02, z);
    g.rotation.y = rotY;
    addRounded(g, w + 0.06, 0.014, d + 0.06, 0.01, mats.bronzeFrame, 0, 0.007, 0, { cast: false, receive: true });
    addRounded(g, w, 0.016, d, 0.008, outdoorRugMat, 0, 0.01, 0, { cast: false, receive: true });
    balc.add(g);
  };
  addWovenRug(1.92, 1.18, -3.08, -1.12, 0.018);
  addWovenRug(2.38, 1.72, 5.8, -2.55, -0.012);

  // Side table styling (brass coaster tray, 2 frosted tumblers w/ thick bases & glowing amber votive)
  const stTopY = ufY + 0.02 + 0.518;
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.012, 20), mats.brass);
  tray.position.set(-2.35, stTopY + 0.006, -1.28);
  balc.add(tray);
  [-0.048, 0.052].forEach((ox, i) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.024, 0.018, 14), lanternGlassMat);
    base.position.set(-2.35 + ox, stTopY + 0.021, -1.28 + (i === 0 ? -0.032 : 0.038));
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, i === 0 ? 0.088 : 0.076, 14), lanternGlassMat);
    gl.position.set(-2.35 + ox, stTopY + (i === 0 ? 0.056 : 0.05), -1.28 + (i === 0 ? -0.032 : 0.038));
    balc.add(base, gl);
  });
  const votiveCup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.058, 14), lanternGlassMat);
  votiveCup.position.set(-2.4, stTopY + 0.041, -1.21);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.021, 0.036, 12), mats.soffitGlow);
  wax.position.set(-2.4, stTopY + 0.03, -1.21);
  balc.add(votiveCup, wax);

  const balcPlanterBlack = [];
  const balcPlanterWhite = [];
  const balcPottedPalm = [];
  const addPlanterSlot = (arr, name, x, y, z, scale = 1, rotY = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    g.userData = { scale, rotY };
    balc.add(g);
    arr.push(g);
    return g;
  };
  // ---- 4. Real Potted Architectural Planter GLBs (logically grouped along railings & pergola, zero flat leaf cards!) ----
  addPlanterSlot(balcPlanterBlack, 'anchor_balcPB_0', -9.1, ufY + 0.02, 1.08, 1.02, 0.35);
  addPlanterSlot(balcPlanterWhite, 'anchor_balcPW_0', -8.45, ufY + 0.02, 1.08, 0.94, 1.15);
  addPlanterSlot(balcPlanterBlack, 'anchor_balcPB_1', -7.8, ufY + 0.02, 1.08, 1.0, 2.05);
  addPlanterSlot(balcPlanterBlack, 'anchor_balcPB_2', -6.3, ufY + 0.02, 1.08, 0.96, 0.8);
  addPlanterSlot(balcPlanterWhite, 'anchor_balcPW_1', -5.65, ufY + 0.02, 1.08, 1.04, 1.9);
  addPlanterSlot(balcPlanterBlack, 'anchor_balcPB_3', -5.0, ufY + 0.02, 1.08, 0.92, -0.55);
  // East pergola north framing trio (clear of patio sofa set & walkways)
  addPlanterSlot(balcPottedPalm, 'anchor_balcPP_0', 4.32, ufY + 0.02, -4.92, 1.08, 0.45);
  addPlanterSlot(balcPlanterBlack, 'anchor_balcPB_4', 5.12, ufY + 0.02, -4.92, 0.98, 1.6);
  addPlanterSlot(balcPlanterWhite, 'anchor_balcPW_2', 5.92, ufY + 0.02, -4.92, 1.02, 2.4);
  // Rear balcony walkway framing planters (behind bathroom/bedroom, zero obstruction)
  addPlanterSlot(balcPlanterBlack, 'anchor_balcPB_5', -9.85, ufY + 0.02, -7.35, 0.98, 0.6);
  addPlanterSlot(balcPlanterWhite, 'anchor_balcPW_3', -10.55, ufY + 0.02, -7.35, 0.92, 1.9);

  // ---- 5. REAL `outdoor_lantern.glb` Lanterns (zero extra download bloat — reuses rooftop GLB!) ----
  const balconyLanternAnchors = [
    [1.15, ufY + 0.02, 0.96, 1.0, 0.35],
    [-2.05, ufY + 0.02, 0.96, 0.92, -0.45],
    [6.28, ufY + 0.02, 0.72, 1.08, 0.85],
  ].map(([lx, ly, lz, sc, ry], i) => {
    const g = new THREE.Group();
    g.name = `anchor_balconyLantern_${i}`;
    g.position.set(lx, ly, lz);
    g.userData = { rotY: ry, scale: sc };
    balc.add(g);
    return g;
  });

  // ---- 6. East Pergola Warm Edison Cafe String Lights (with sockets & brass collars!) ----
  const strandZs = [-4.4, -3.1, -1.8, -0.5, 0.7];
  strandZs.forEach((sz, row) => {
    const start = new THREE.Vector3(3.62, ufY + 3.08, sz);
    const mid = new THREE.Vector3(5.22, ufY + 2.86 - (row % 2) * 0.06, sz);
    const end = new THREE.Vector3(6.82, ufY + 3.08, sz);
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    balc.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.008, 6, false), wireMat));
    for (let b = 1; b <= 6; b++) {
      const pt = curve.getPoint(b / 7);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.026, 8), wireMat);
      sock.position.set(pt.x, pt.y - 0.014, pt.z);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 10), mats.brass);
      collar.position.set(pt.x, pt.y - 0.028, pt.z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), mats.soffitGlow);
      bulb.position.set(pt.x, pt.y - 0.056, pt.z);
      balc.add(sock, collar, bulb);
    }
  });
  const pergolaGlow = new THREE.PointLight(0xffcb88, 0.85, 6.2, 2);
  pergolaGlow.position.set(5.2, ufY + 2.55, -2.0);
  balc.add(pergolaGlow);

  // ---- 7. Swappable Anchors: East Pergola Outdoor Sofa Set + Terrace Plant ----
  const patioSofaAnchor = new THREE.Group();
  patioSofaAnchor.name = 'anchor_patioSofaSet';
  patioSofaAnchor.position.set(5.8, ufY + 0.02, -2.55);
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
      balconyLanterns: balconyLanternAnchors,
      planterBlack: balcPlanterBlack,
      planterWhite: balcPlanterWhite,
      pottedPalm: balcPottedPalm,
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
