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

// Complete end-to-end West Wing En-Suite Luxury Spa Bathroom.
// Inner structural shell bounds (inside WestWingSlatBox):
// X: [-8.93, -4.36], Z: [-6.68, -0.72], Floor top: 3.98, Ceiling bottom: 7.08.
// Every finish layer is offset >= 1.5 cm from structural walls for zero Z-fighting.
export function buildBathroom(mats) {
  const ufY = 3.98;
  const bath = new THREE.Group();
  bath.name = 'WestWingEnSuiteBath';

  const texLoader = new THREE.TextureLoader();
  const maps = [];
  const loadTile = (url, isColor, rx, ry) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    maps.push(t);
    return t;
  };

  const floorColor = loadTile('/textures/bath_floor_color.jpg', true, 2.5, 3.2);
  const floorNormal = loadTile('/textures/bath_floor_normal.jpg', false, 2.5, 3.2);
  const floorRough = loadTile('/textures/bath_floor_roughness.jpg', false, 2.5, 3.2);

  const wallColor = loadTile('/textures/bath_wall_color.jpg', true, 2.4, 1.8);
  const wallNormal = loadTile('/textures/bath_wall_normal.jpg', false, 2.4, 1.8);
  const wallRough = loadTile('/textures/bath_wall_roughness.jpg', false, 2.4, 1.8);

  const tileFloorMat = new THREE.MeshStandardMaterial({
    color: 0xd8d2c9,
    map: floorColor,
    normalMap: floorNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: floorRough,
    roughness: 0.78,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tileWallMat = new THREE.MeshStandardMaterial({
    color: 0xe3dcd1,
    map: wallColor,
    normalMap: wallNormal,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: wallRough,
    roughness: 0.88,
    metalness: 0.0,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xf5f2ec,
    roughness: 0.92,
    metalness: 0.0,
  });
  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5f0,
    roughness: 0.14,
    metalness: 0.04,
  });
  const towelNormal = loadTile('/textures/towel_normal.jpg', false, 3.0, 4.0);
  const towelRough = loadTile('/textures/towel_roughness.jpg', false, 3.0, 4.0);
  const matNormal = loadTile('/textures/towel_normal.jpg', false, 5.0, 3.5);
  const matRough = loadTile('/textures/towel_roughness.jpg', false, 5.0, 3.5);

  const towelMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece3,
    normalMap: towelNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: towelRough,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const towelSageMat = new THREE.MeshStandardMaterial({
    color: 0x7a8f88,
    normalMap: towelNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: towelRough,
    roughness: 1.0,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const towelHemMat = new THREE.MeshStandardMaterial({
    color: 0xd8cfc2,
    roughness: 0.9,
    metalness: 0.0,
  });
  const amberGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x9b5a24,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const bathMatMat = new THREE.MeshStandardMaterial({
    color: 0xdfd7ca,
    normalMap: matNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: matRough,
    roughness: 1.0,
    metalness: 0.0,
  });
  const extraMats = [tileFloorMat, tileWallMat, ceilingMat, porcelainMat, towelMat, towelSageMat, towelHemMat, amberGlassMat, bathMatMat];

  // ---- 1. Tiled Floor, Smooth Ceiling, & Porcelain-Lined Interior Walls ----
  const bFloorY = ufY + 0.01;
  addBox(bath, 4.56, 0.02, 5.94, tileFloorMat, -6.645, bFloorY, -3.7, { cast: false, receive: true });
  // Stone doorway threshold meeting Master Bedroom oak floor cleanly
  addBox(bath, 0.24, 0.022, 0.9, mats.copingStone, -4.25, ufY + 0.011, -3.7, { cast: false, receive: true });
  // Smooth matte ceiling + subtle warm cove light along north & south walls
  addBox(bath, 4.54, 0.04, 5.92, ceilingMat, -6.645, 7.05, -3.7, { cast: false, receive: false });
  addBox(bath, 4.2, 0.022, 0.04, mats.soffitGlow, -6.645, 7.02, -6.58, { cast: false, receive: false });
  addBox(bath, 4.2, 0.022, 0.04, mats.soffitGlow, -6.645, 7.02, -0.82, { cast: false, receive: false });

  // Porcelain wall linings strictly offset inside structural wood walls (zero Z-fighting)
  const wH = 3.04;
  const wMidY = ufY + 0.02 + wH * 0.5;
  addBox(bath, 0.02, wH, 5.92, tileWallMat, -8.91, wMidY, -3.7, { cast: false, receive: true }); // West
  addBox(bath, 4.54, wH, 0.02, tileWallMat, -6.645, wMidY, -6.66, { cast: false, receive: true }); // North
  // East wall split cleanly around doorway (z = -4.15..-3.25, height = 2.2)
  addBox(bath, 0.02, wH, 2.52, tileWallMat, -4.38, wMidY, -5.41, { cast: false, receive: true });
  addBox(bath, 0.02, wH, 2.52, tileWallMat, -4.38, wMidY, -1.99, { cast: false, receive: true });
  addBox(bath, 0.02, wH - 2.2, 0.9, tileWallMat, -4.38, ufY + 2.2 + (wH - 2.2) * 0.5, -3.7, { cast: false, receive: true });
  // South wall split around window opening (x = -8.25..-5.15, y = 4.205..6.755)
  addBox(bath, 0.66, wH, 0.02, tileWallMat, -8.58, wMidY, -0.74, { cast: false, receive: true });
  addBox(bath, 0.78, wH, 0.02, tileWallMat, -4.76, wMidY, -0.74, { cast: false, receive: true });
  addBox(bath, 3.1, 0.21, 0.02, tileWallMat, -6.7, ufY + 0.12, -0.74, { cast: false, receive: true });
  addBox(bath, 3.1, 0.3, 0.02, tileWallMat, -6.7, 6.91, -0.74, { cast: false, receive: true });

  // Matte-bronze baseboards along dry walls
  addBox(bath, 0.024, 0.085, 5.9, mats.bronzeFrame, -8.895, ufY + 0.062, -3.7, { cast: false, receive: true });
  addBox(bath, 3.32, 0.085, 0.024, mats.bronzeFrame, -7.23, ufY + 0.062, -6.645, { cast: false, receive: true });
  addBox(bath, 0.024, 0.085, 2.5, mats.bronzeFrame, -4.395, ufY + 0.062, -1.99, { cast: false, receive: true });
  addBox(bath, 0.024, 0.085, 1.15, mats.bronzeFrame, -4.395, ufY + 0.062, -4.72, { cast: false, receive: true });

  // 4 recessed waterproof LED ceiling downlights + flush exhaust fan grille
  [[-7.8, -5.2], [-5.5, -5.2], [-7.8, -2.5], [-5.5, -2.5]].forEach(([dx, dz]) => {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 16), mats.bronzeFrame);
    bezel.position.set(dx, 7.028, dz);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.024, 14), mats.soffitGlow);
    lens.position.set(dx, 7.022, dz);
    bath.add(bezel, lens);
  });
  const exhaust = new THREE.Group();
  exhaust.position.set(-7.95, 7.026, -6.05);
  addBox(exhaust, 0.34, 0.015, 0.34, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
  for (let i = -2; i <= 2; i++) {
    addBox(exhaust, 0.28, 0.01, 0.016, ceilingMat, 0, -0.005, i * 0.052, { cast: false, receive: false });
  }
  bath.add(exhaust);

  // Brass-framed light switch just inside the doorway
  addRounded(bath, 0.012, 0.088, 0.088, 0.005, mats.brass, -4.395, 5.2, -3.05, { cast: false, receive: false });
  addBox(bath, 0.014, 0.072, 0.072, ceilingMat, -4.4, 5.2, -3.05, { cast: false, receive: false });

  // ---- 2. North Wall Double Vanity Zone + Backlit Mirror + Brass Sconces ----
  const vanityAnchor = new THREE.Group();
  vanityAnchor.name = 'anchor_bathVanity';
  vanityAnchor.position.set(-6.68, ufY + 0.02, -6.34);
  // Minimal fallback (replaced by bath_vanity.glb)
  addRounded(vanityAnchor, 1.9, 0.82, 0.54, 0.03, mats.woodDark, 0, 0.41, 0);
  addBox(vanityAnchor, 1.96, 0.05, 0.58, porcelainMat, 0, 0.84, 0);
  bath.add(vanityAnchor);

  // Luxury backlit double vanity mirror: warm glowing halo slightly behind real reflective glass
  addBox(bath, 1.78, 1.0, 0.018, mats.soffitGlow, -6.68, ufY + 1.56, -6.638, { cast: false, receive: false });
  const vanityMirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfd7de,
    metalness: 0.96,
    roughness: 0.03,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.85,
  });
  extraMats.push(vanityMirrorMat);
  const vanityMirrorFrame = addBox(bath, 1.66, 0.9, 0.018, mats.bronzeFrame, -6.68, ufY + 1.56, -6.62, {
    cast: false,
    receive: false,
  });
  vanityMirrorFrame.name = 'VanityMirrorFrame';
  const vanityMirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.61, 0.85), vanityMirrorMat);
  vanityMirrorGlass.position.set(-6.68, ufY + 1.56, -6.608);
  bath.add(vanityMirrorGlass);

  // Architectural brushed-brass & frosted alabaster sconces flanking mirror + linear top washbasin bar light
  [-7.74, -5.62].forEach((sx) => {
    addRounded(bath, 0.06, 0.14, 0.022, 0.006, mats.brass, sx, ufY + 1.62, -6.64, { cast: false, receive: false });
    addBox(bath, 0.024, 0.024, 0.06, mats.brass, sx, ufY + 1.62, -6.605, { cast: false, receive: false });
    // Slim frosted alabaster glass diffuser tube + brass top/bottom end-caps
    const sconceGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 14), mats.interiorCeilingGlow);
    sconceGlass.position.set(sx, ufY + 1.62, -6.565);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.028, 14), mats.brass);
    capTop.position.set(sx, ufY + 1.81, -6.565);
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.028, 14), mats.brass);
    capBot.position.set(sx, ufY + 1.43, -6.565);
    bath.add(sconceGlass, capTop, capBot);
  });
  // Sleek linear brass washbasin light bar centered above the backlit mirror
  addBox(bath, 1.42, 0.03, 0.036, mats.brass, -6.68, ufY + 2.13, -6.56, { cast: false, receive: false });
  addBox(bath, 1.34, 0.014, 0.024, mats.soffitGlow, -6.68, ufY + 2.112, -6.56, { cast: false, receive: false });
  [-7.22, -6.14].forEach((bx) => {
    addBox(bath, 0.028, 0.028, 0.085, mats.brass, bx, ufY + 2.13, -6.61, { cast: false, receive: false });
  });
  const vanityLight = new THREE.PointLight(0xffdfb0, 0.44, 3.8, 2);
  vanityLight.position.set(-6.68, ufY + 1.85, -5.92);
  bath.add(vanityLight);

  // Soap dispenser, amber apothecary jar & rolled hand towels strictly on the DRY center counter bridge
  const soapAnchor = new THREE.Group();
  soapAnchor.name = 'anchor_soapDispenser';
  soapAnchor.position.set(-6.68, ufY + 0.02 + 0.86, -6.18);
  const sFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.14, 10), porcelainMat);
  sFallback.position.y = 0.07;
  soapAnchor.add(sFallback);
  bath.add(soapAnchor);

  // Rolled hand towel stack, toothbrush cup, soap dish & amber apothecary jar on dry counter bridge
  addRounded(bath, 0.24, 0.016, 0.14, 0.004, mats.woodDark, -6.68, ufY + 0.888, -6.42, { cast: false, receive: true });
  [-0.044, 0.044].forEach((dx) => {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 16), towelMat);
    roll.rotation.x = Math.PI * 0.5;
    roll.position.set(-6.68 + dx, ufY + 0.926, -6.42);
    bath.add(roll);
  });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 12), amberGlassMat);
  jar.position.set(-6.84, ufY + 0.925, -6.2);
  bath.add(jar);
  // Ceramic toothbrush tumbler + tiny brass-tipped toothbrushes
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.095, 14), porcelainMat);
  cup.position.set(-6.52, ufY + 0.925, -6.22);
  bath.add(cup);
  [-0.008, 0.01].forEach((ox, i) => {
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), i === 0 ? towelSageMat : mats.brass);
    tb.position.set(-6.52 + ox, ufY + 0.99, -6.22);
    tb.rotation.z = i === 0 ? 0.14 : -0.18;
    bath.add(tb);
  });
  // Small ribbed ceramic soap dish beside right basin
  addRounded(bath, 0.11, 0.016, 0.075, 0.006, porcelainMat, -5.82, ufY + 0.888, -6.18, { cast: false, receive: true });
  addRounded(bath, 0.07, 0.02, 0.045, 0.008, towelMat, -5.82, ufY + 0.904, -6.18, { cast: false, receive: false });

  // ---- 3. NW Corner WC / Toilet + Hand Bidet Spray (Jet Spray) + Brush + TP Roll + Bin ----
  const toiletAnchor = new THREE.Group();
  toiletAnchor.name = 'anchor_bathToilet';
  toiletAnchor.position.set(-8.44, ufY + 0.02, -6.3);
  addRounded(toiletAnchor, 0.42, 0.42, 0.62, 0.08, porcelainMat, 0, 0.21, 0);
  addBox(toiletAnchor, 0.4, 0.36, 0.18, porcelainMat, 0, 0.56, -0.22);
  bath.add(toiletAnchor);

  // Frosted privacy partition glass separating toilet from double vanity
  addBox(bath, 0.028, 1.98, 0.92, mats.balustradeGlass, -7.88, ufY + 1.01, -6.18, { cast: false, receive: false });
  addBox(bath, 0.04, 0.04, 0.92, mats.bronzeFrame, -7.88, ufY + 0.035, -6.18, { cast: false, receive: true });
  addBox(bath, 0.04, 1.98, 0.04, mats.bronzeFrame, -7.88, ufY + 1.01, -6.62, { cast: false, receive: true });

  // Brushed-brass bidet hand spray / jet spray (shattaf) with braided flexible hose on north wall
  const spray = new THREE.Group();
  spray.name = 'ToiletHandSpray';
  // Wall outlet flange + quarter-turn shutoff valve
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 14), mats.brass);
  flange.rotation.x = Math.PI * 0.5;
  flange.position.set(-8.08, ufY + 0.42, -6.642);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12), mats.brass);
  valve.rotation.x = Math.PI * 0.5;
  valve.position.set(-8.08, ufY + 0.42, -6.612);
  const valveLever = addBox(spray, 0.045, 0.01, 0.012, mats.brass, -8.065, ufY + 0.445, -6.588, { cast: false, receive: false });
  // Wall-mounted sprayer holster bracket
  const holster = addRounded(spray, 0.038, 0.042, 0.055, 0.008, mats.brass, -8.08, ufY + 0.66, -6.622, { cast: false, receive: false });
  // Ergonomic hand-spray gun (grip + trigger lever + angled brass perforated nozzle)
  const gunHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.125, 12), mats.brass);
  gunHandle.position.set(-8.08, ufY + 0.66, -6.585);
  gunHandle.rotation.x = 0.22;
  const gunHead = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.052, 12), mats.brass);
  gunHead.position.set(-8.08, ufY + 0.72, -6.565);
  gunHead.rotation.x = Math.PI * 0.44;
  const gunFace = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 12), mats.bronzeFrame);
  gunFace.position.set(-8.08, ufY + 0.715, -6.538);
  gunFace.rotation.x = Math.PI * 0.44;
  const gunTrigger = addBox(spray, 0.012, 0.052, 0.012, mats.bronzeFrame, -8.08, ufY + 0.68, -6.598, { cast: false, receive: false });
  gunTrigger.rotation.x = -0.25;
  // Graceful hanging flexible braided hose (valve -> loop -> bottom of spray gun)
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.08, ufY + 0.41, -6.598),
    new THREE.Vector3(-8.09, ufY + 0.24, -6.55),
    new THREE.Vector3(-8.07, ufY + 0.19, -6.53),
    new THREE.Vector3(-8.08, ufY + 0.36, -6.56),
    new THREE.Vector3(-8.08, ufY + 0.6, -6.598),
  ]);
  const hoseMesh = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 22, 0.0075, 8, false), mats.bronzeFrame);
  spray.add(flange, valve, valveLever, holster, gunHandle, gunHead, gunFace, gunTrigger, hoseMesh);
  bath.add(spray);

  // Wall-mounted Grohe frosted-glass toilet brush anchor (`toilet_brush.glb`)
  const toiletBrushAnchor = new THREE.Group();
  toiletBrushAnchor.name = 'anchor_toiletBrush';
  toiletBrushAnchor.position.set(-8.78, ufY + 0.14, -6.57);
  bath.add(toiletBrushAnchor);

  // Minimalist stone bathroom trash bin anchor (`bath_bin.glb`)
  const bathBinAnchor = new THREE.Group();
  bathBinAnchor.name = 'anchor_bathBin';
  bathBinAnchor.position.set(-8.06, ufY + 0.02, -6.34);
  bath.add(bathBinAnchor);

  // Brushed-brass TP spindle + swappable quilted TP roll (`tp_holder.glb`)
  addBox(bath, 0.06, 0.022, 0.022, mats.brass, -8.87, ufY + 0.68, -5.92, { cast: false, receive: false });
  addBox(bath, 0.02, 0.02, 0.14, mats.brass, -8.84, ufY + 0.68, -5.97, { cast: false, receive: false });
  const tpAnchor = new THREE.Group();
  tpAnchor.name = 'anchor_tpRoll';
  tpAnchor.position.set(-8.82, ufY + 0.628, -5.97);
  const tpFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14), towelMat);
  tpFallback.rotation.x = Math.PI * 0.5;
  tpFallback.position.y = 0.052;
  tpAnchor.add(tpFallback);
  bath.add(tpAnchor);

  // ---- 4. NE Corner Walk-In Rain Shower (glass screen, linear drain, niche, brass mixer & handheld wand) ----
  // Dark slate shower floor pan + chamfered stone entry curb + slotted brushed-brass linear drain
  addBox(bath, 1.17, 0.028, 1.38, mats.concreteDark, -4.965, ufY + 0.034, -5.97, { cast: false, receive: true });
  addRounded(bath, 1.17, 0.048, 0.058, 0.008, mats.concreteDark, -4.965, ufY + 0.044, -5.28, { cast: false, receive: true });
  addBox(bath, 0.78, 0.008, 0.052, mats.brass, -4.965, ufY + 0.052, -6.48, { cast: false, receive: false });
  addBox(bath, 0.72, 0.009, 0.014, mats.bronzeFrame, -4.965, ufY + 0.054, -6.48, { cast: false, receive: false });
  // Frameless glass shower screen + bronze floor U-channel, top/bottom wall clamps & overhead stabilizer bar
  addBox(bath, 0.028, 2.08, 1.34, mats.balustradeGlass, -5.55, ufY + 1.07, -5.98, { cast: false, receive: false });
  addBox(bath, 0.044, 0.042, 1.36, mats.bronzeFrame, -5.55, ufY + 0.041, -5.98, { cast: false, receive: true });
  addBox(bath, 0.044, 2.08, 0.042, mats.bronzeFrame, -5.55, ufY + 1.07, -6.64, { cast: false, receive: true });
  // Matte-bronze vertical corner seal channel on the east shower wall
  addBox(bath, 0.032, 2.08, 0.032, mats.bronzeFrame, -4.395, ufY + 1.07, -6.64, { cast: false, receive: false });
  // Top & bottom glass wall clamps + glass edge towel knob
  [ufY + 0.35, ufY + 1.88].forEach((cy) => {
    addBox(bath, 0.068, 0.06, 0.052, mats.bronzeFrame, -5.55, cy, -6.62, { cast: false, receive: false });
  });
  const glassKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.065, 12), mats.brass);
  glassKnob.rotation.z = Math.PI * 0.5;
  glassKnob.position.set(-5.55, ufY + 1.18, -5.42);
  bath.add(glassKnob);
  addBox(bath, 1.17, 0.028, 0.028, mats.bronzeFrame, -4.965, ufY + 2.08, -5.33, { cast: false, receive: false });

  // Brushed-brass rain shower riser pipe, horizontal ceiling arm, mixer bar & COMPLETE handheld wand + hose
  addBox(bath, 0.032, 0.98, 0.032, mats.brass, -4.965, ufY + 1.65, -6.6, { cast: false, receive: false });
  addBox(bath, 0.032, 0.032, 0.36, mats.brass, -4.965, ufY + 2.13, -6.43, { cast: false, receive: false });
  // Thermostatic mixer bar + temperature & diverter dials
  addBox(bath, 0.32, 0.044, 0.062, mats.brass, -4.965, ufY + 1.14, -6.61, { cast: false, receive: false });
  [-0.13, 0.13].forEach((dx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.058, 12), mats.brass);
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(-4.965 + dx, ufY + 1.14, -6.575);
    bath.add(knob);
  });
  // Handheld shower slide-bar bracket, cylindrical wand & draped braided hose
  addBox(bath, 0.024, 0.42, 0.024, mats.brass, -4.72, ufY + 1.38, -6.6, { cast: false, receive: false });
  const shWandHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.14, 10), mats.brass);
  shWandHandle.position.set(-4.72, ufY + 1.48, -6.555);
  shWandHandle.rotation.x = 0.18;
  const shWandHead = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.045, 12), mats.brass);
  shWandHead.position.set(-4.72, ufY + 1.56, -6.53);
  shWandHead.rotation.x = Math.PI * 0.38;
  const shHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.84, ufY + 1.12, -6.58),
    new THREE.Vector3(-4.82, ufY + 0.72, -6.55),
    new THREE.Vector3(-4.75, ufY + 0.62, -6.52),
    new THREE.Vector3(-4.72, ufY + 0.92, -6.55),
    new THREE.Vector3(-4.72, ufY + 1.41, -6.56),
  ]);
  const shHose = new THREE.Mesh(new THREE.TubeGeometry(shHoseCurve, 22, 0.0075, 8, false), mats.bronzeFrame);
  bath.add(shWandHandle, shWandHead, shHose);

  // Modern Horizontal Smart Electric Storage Geyser (Water Heater) high on West wall above WC
  const geyser = new THREE.Group();
  geyser.name = 'BathroomGeyser';
  const gyX = -8.72;
  const gyY = ufY + 2.38;
  const gyZ = -5.58;
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.28, metalness: 0.08 });
  const hotRingMat = new THREE.MeshStandardMaterial({ color: 0xc84b3e, roughness: 0.45 });
  const coldRingMat = new THREE.MeshStandardMaterial({ color: 0x3b72b5, roughness: 0.45 });
  extraMats.push(tankMat, hotRingMat, coldRingMat);
  // Designer pill-shaped matte-white & bronze water heater tank
  const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.56, 20), tankMat);
  gBody.rotation.x = Math.PI * 0.5;
  gBody.position.set(gyX, gyY, gyZ);
  geyser.add(gBody);
  [-0.28, 0.28].forEach((dz) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 12), mats.brass);
    cap.scale.set(1, 1, 0.42);
    cap.position.set(gyX, gyY, gyZ + dz);
    geyser.add(cap);
  });
  // Dark glass smart temperature LED readout on the east-facing front
  addRounded(geyser, 0.018, 0.075, 0.14, 0.008, mats.bronzeFrame, gyX + 0.162, gyY - 0.01, gyZ, { cast: false, receive: false });
  addBox(geyser, 0.008, 0.022, 0.056, mats.soffitGlow, gyX + 0.17, gyY - 0.01, gyZ, { cast: false, receive: false });
  // Hot (red collar) & cold (blue collar) braided stainless water pipes going cleanly into the west wall
  [-0.14, 0.14].forEach((dz, i) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 12), i === 0 ? hotRingMat : coldRingMat);
    ring.position.set(gyX, gyY - 0.175, gyZ + dz);
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gyX, gyY - 0.185, gyZ + dz),
      new THREE.Vector3(gyX, gyY - 0.34, gyZ + dz),
      new THREE.Vector3(-8.895, gyY - 0.38, gyZ + dz),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 12, 0.008, 8, false), mats.chrome);
    geyser.add(ring, pipe);
  });
  bath.add(geyser);

  // Swappable rain shower head anchor (`rain_shower.glb`)
  const rainShowerAnchor = new THREE.Group();
  rainShowerAnchor.name = 'anchor_rainShower';
  rainShowerAnchor.position.set(-4.965, ufY + 2.115, -6.26);
  const shFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 14), mats.brass);
  rainShowerAnchor.add(shFallback);
  bath.add(rainShowerAnchor);

  // Recessed framed tiled shower niche on East wall with warm LED strip & 2 amber pump bottles
  const niche = new THREE.Group();
  niche.position.set(-4.398, ufY + 1.38, -5.98);
  addBox(niche, 0.022, 0.42, 0.62, mats.concreteDark, 0, 0, 0, { cast: false, receive: true });
  addBox(niche, 0.035, 0.025, 0.64, mats.bronzeFrame, -0.008, 0.21, 0, { cast: false, receive: false });
  addBox(niche, 0.035, 0.025, 0.64, mats.bronzeFrame, -0.008, -0.21, 0, { cast: false, receive: false });
  addBox(niche, 0.028, 0.015, 0.56, mats.soffitGlow, -0.012, 0.19, 0, { cast: false, receive: false });
  [-0.12, 0.08].forEach((dz, i) => {
    const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, i === 0 ? 0.19 : 0.16, 12), amberGlassMat);
    btl.position.set(-0.028, -0.19 + (i === 0 ? 0.095 : 0.08), dz);
    niche.add(btl);
  });
  bath.add(niche);

  // Brushed-brass robe hook on East wall just outside the rain shower entry
  addBox(bath, 0.04, 0.05, 0.04, mats.brass, -4.405, ufY + 1.56, -4.92, { cast: false, receive: false });
  addBox(bath, 0.065, 0.018, 0.018, mats.brass, -4.435, ufY + 1.56, -4.92, { cast: false, receive: false });

  // ---- 5. South Window Freestanding Soaking Tub + Floor Filler + Bath Mat + Spa Stool + Plant ----
  const tubAnchor = new THREE.Group();
  tubAnchor.name = 'anchor_bathTub';
  tubAnchor.position.set(-6.7, ufY + 0.02, -1.78);
  addRounded(tubAnchor, 1.7, 0.58, 0.8, 0.22, porcelainMat, 0, 0.29, 0);
  bath.add(tubAnchor);

  // Subtle brass tub drain ring visible from above
  const tubDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 14), mats.brass);
  tubDrain.position.set(-6.7, ufY + 0.11, -1.78);
  bath.add(tubDrain);

  // Sculpted floor-mounted brushed-brass curved gooseneck tub filler + mixer lever + handheld wand
  const filler = new THREE.Group();
  filler.name = 'TubFloorFiller';
  const fx = -5.66;
  const fz = -1.78;
  // Round beveled floor escutcheon flange
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.024, 18), mats.brass);
  fBase.position.set(fx, ufY + 0.032, fz);
  // Smooth brushed-brass vertical standpipe column
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.72, 16), mats.brass);
  fCol.position.set(fx, ufY + 0.39, fz);
  // Graceful curved gooseneck spout extending cleanly over the soaking tub rim
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fx, ufY + 0.74, fz),
    new THREE.Vector3(fx - 0.04, ufY + 0.9, fz),
    new THREE.Vector3(fx - 0.17, ufY + 0.93, fz),
    new THREE.Vector3(fx - 0.28, ufY + 0.85, fz),
    new THREE.Vector3(fx - 0.3, ufY + 0.75, fz),
  ]);
  const fSpout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 22, 0.017, 12, false), mats.brass);
  const fAerator = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12), mats.bronzeFrame);
  fAerator.position.set(fx - 0.3, ufY + 0.745, fz);
  // Single-lever hot/cold mixer valve + diverter collar on the column
  const fValveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.065, 14), mats.brass);
  fValveBody.position.set(fx, ufY + 0.64, fz);
  const fLever = addBox(filler, 0.014, 0.11, 0.014, mats.brass, fx, ufY + 0.67, fz + 0.055, { cast: false, receive: false });
  fLever.rotation.x = 0.28;
  const fDiverter = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 10), mats.bronzeFrame);
  fDiverter.rotation.z = Math.PI * 0.5;
  fDiverter.position.set(fx + 0.036, ufY + 0.64, fz);
  // Handheld tub sprayer wand + hanging braided hose
  const tWand = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.01, 0.15, 10), mats.brass);
  tWand.position.set(fx + 0.032, ufY + 0.54, fz - 0.05);
  tWand.rotation.x = -0.18;
  const tHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fx, ufY + 0.6, fz - 0.025),
    new THREE.Vector3(fx + 0.04, ufY + 0.36, fz - 0.07),
    new THREE.Vector3(fx + 0.05, ufY + 0.26, fz - 0.09),
    new THREE.Vector3(fx + 0.032, ufY + 0.47, fz - 0.06),
  ]);
  const tHose = new THREE.Mesh(new THREE.TubeGeometry(tHoseCurve, 18, 0.007, 8, false), mats.bronzeFrame);
  filler.add(fBase, fCol, fSpout, fAerator, fValveBody, fDiverter, tWand, tHose);
  bath.add(filler);

  // Soft woven cotton-terry bath mat centered in front of the soaking tub
  addRounded(bath, 0.94, 0.018, 0.58, 0.008, bathMatMat, -6.7, ufY + 0.029, -2.56, { cast: false, receive: true });

  // Minimalist walnut spa stool beside the tub + real plush rolled white cotton spa towels GLB
  const stool = new THREE.Group();
  stool.position.set(-7.95, ufY + 0.02, -1.78);
  addRounded(stool, 0.46, 0.04, 0.34, 0.01, mats.woodSlat, 0, 0.42, 0);
  [[-0.19, -0.13], [0.19, -0.13], [-0.19, 0.13], [0.19, 0.13]].forEach(([lx, lz]) => {
    addBox(stool, 0.032, 0.41, 0.032, mats.woodDark, lx, 0.205, lz);
  });
  bath.add(stool);

  const rolledTowelsAnchor = new THREE.Group();
  rolledTowelsAnchor.name = 'anchor_bathTowelsRolled';
  rolledTowelsAnchor.position.set(-7.95, ufY + 0.02 + 0.44, -1.78);
  bath.add(rolledTowelsAnchor);

  // Swappable snake plant anchor beside the tub overlooking the balcony (`bath_plant.glb`)
  const bathPlantAnchor = new THREE.Group();
  bathPlantAnchor.name = 'anchor_bathPlant';
  bathPlantAnchor.position.set(-5.02, ufY + 0.02, -1.52);
  bath.add(bathPlantAnchor);

  // ---- 6. West Wall Brushed-Brass Towel Bar & Sculpted Terry-Textured Draped Bath Towels ----
  addBox(bath, 0.022, 0.022, 0.86, mats.brass, -8.81, ufY + 1.24, -3.7, { cast: false, receive: false });
  [-4.08, -3.32].forEach((tz) => {
    addBox(bath, 0.09, 0.028, 0.028, mats.brass, -8.855, ufY + 1.24, tz, { cast: false, receive: false });
  });

  function addDrapedTowel(zCenter, width, dropLen, mat, phase = 0) {
    // Smooth cloth loop wrapping over the horizontal brass bar at local x=0, y=0
    const geo = new THREE.PlaneGeometry(width, dropLen * 2 + 0.09, 18, 28);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i); // along bar (Z in world)
      const v = pos.getY(i); // negative=front hang, 0=top of bar, positive=back hang
      const normU = u / (width * 0.5);
      const wave =
        Math.sin(normU * Math.PI * 2.5 + phase) * 0.014 +
        Math.sin(normU * Math.PI * 5.0 + 0.7) * 0.005;
      const dist = Math.abs(v);
      let lx;
      let ly;
      if (dist < 0.045) {
        const a = (v / 0.045) * (Math.PI * 0.5);
        ly = Math.cos(a) * 0.026;
        lx = -Math.sin(a) * 0.026;
      } else {
        const drop = dist - 0.045;
        const flare = Math.min(1, drop / dropLen);
        ly = -drop;
        lx = (v < 0 ? 0.028 : -0.028) + wave * (0.35 + flare * 0.95) * (v < 0 ? 1 : -0.6);
      }
      // Subtle gravity pinch near top bar and fuller drape near hem
      const spreadZ = u * (0.94 + Math.min(1, dist / dropLen) * 0.08);
      pos.setXYZ(i, lx, ly, spreadZ);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-8.81, ufY + 1.24, zCenter);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bath.add(mesh);
  }
  addDrapedTowel(-3.88, 0.34, 0.68, towelMat, 0.2);
  addDrapedTowel(-3.5, 0.28, 0.58, towelSageMat, 1.4);

  return {
    group: bath,
    anchors: {
      bathVanity: vanityAnchor,
      bathTub: tubAnchor,
      bathToilet: toiletAnchor,
      soapDispenser: soapAnchor,
      rainShower: rainShowerAnchor,
      bathPlant: bathPlantAnchor,
      bathTowelsRolled: rolledTowelsAnchor,
      toiletBrush: toiletBrushAnchor,
      bathBin: bathBinAnchor,
      tpRoll: tpAnchor,
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
