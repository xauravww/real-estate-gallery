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

function makeCanvasTex(w, h, drawFn, isColor = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Complete entity-by-entity photoreal West Wing En-Suite Luxury Spa Bathroom.
// Inner structural shell bounds (inside WestWingSlatBox):
// X: [-8.93, -4.36], Z: [-6.68, -0.72], Floor top: 3.98, Ceiling bottom: 7.04.
// Finished inner faces: West x=-8.90, North z=-6.65, East x=-4.39, South z=-0.75.
// Follows PHOTOREALISM_RULES.md strictly (36 audited entities, scanned CC0 PBR,
// continuous world-space UVs, subtle randomness, zero fake emissive on walls/ceiling,
// contact AO overlays, brushed metals, and real optimized Sketchfab GLBs).
export function buildBathroom(mats) {
  const ufY = 3.98;
  const floorTop = ufY + 0.02; // 4.00
  const bath = new THREE.Group();
  bath.name = 'WestWingEnSuiteBath';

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

  const loadTile = (url, isColor, rx, ry, ox = 0, oy = 0) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.offset.set(ox, oy);
    t.anisotropy = 4;
    return trackTex(t);
  };

  // --- Scanned CC0 Poly Haven PBR Sets ---
  // Dry bathroom concrete tiles
  const floorColor = loadTile('/textures/bath_floor_color.jpg', true, 2.5, 3.2, 0.08, 0.14);
  const floorNormal = loadTile('/textures/bath_floor_normal.jpg', false, 2.5, 3.2, 0.08, 0.14);
  const floorRough = loadTile('/textures/bath_floor_roughness.jpg', false, 2.5, 3.2, 0.08, 0.14);

  // Darkened wet-zone tile variant inside walk-in rain shower & recessed niche
  const wetColor = floorColor.clone();
  wetColor.needsUpdate = true;
  wetColor.repeat.set(1.3, 1.5);
  wetColor.offset.set(0.31, 0.22);
  const wetNormal = floorNormal.clone();
  wetNormal.needsUpdate = true;
  wetNormal.repeat.set(1.3, 1.5);
  wetNormal.offset.set(0.31, 0.22);
  const wetRough = floorRough.clone();
  wetRough.needsUpdate = true;
  wetRough.repeat.set(1.3, 1.5);
  wetRough.offset.set(0.31, 0.22);
  trackTex(wetColor);
  trackTex(wetNormal);
  trackTex(wetRough);

  // Primary raw stone-plaster walls (north/west) + shifted orthogonal variant (east/south) — zero repeating marks!
  const wallColor = loadTile('/textures/bath_wall_color.jpg', true, 2.4, 1.8, 0.11, 0.07);
  const wallNormal = loadTile('/textures/bath_wall_normal.jpg', false, 2.4, 1.8, 0.11, 0.07);
  const wallRough = loadTile('/textures/bath_wall_roughness.jpg', false, 2.4, 1.8, 0.11, 0.07);

  const wallAltColor = wallColor.clone();
  wallAltColor.needsUpdate = true;
  wallAltColor.repeat.set(1.0, 1.0); // driven by continuous world-space UVs!
  wallAltColor.offset.set(0.53, 0.37);
  const wallAltNormal = wallNormal.clone();
  wallAltNormal.needsUpdate = true;
  wallAltNormal.repeat.set(1.0, 1.0);
  wallAltNormal.offset.set(0.53, 0.37);
  const wallAltRough = wallRough.clone();
  wallAltRough.needsUpdate = true;
  wallAltRough.repeat.set(1.0, 1.0);
  wallAltRough.offset.set(0.53, 0.37);
  trackTex(wallAltColor);
  trackTex(wallAltNormal);
  trackTex(wallAltRough);

  // Scanned micro-grain rolled ceiling plaster (replaces flat solid ceiling!)
  const ceilColor = loadTile('/textures/ceiling_plaster_color.jpg', true, 2.2, 2.8, 0.21, 0.33);
  const ceilNormal = loadTile('/textures/ceiling_plaster_normal.jpg', false, 2.2, 2.8, 0.21, 0.33);
  const ceilRough = loadTile('/textures/ceiling_plaster_roughness.jpg', false, 2.2, 2.8, 0.21, 0.33);

  // Scanned walnut veneer (matching Master Bedroom joinery) for spa stool & vanity tray
  const wnColor = loadTile('/textures/walnut_wood_color.jpg', true, 1.2, 1.6, 0.14, 0.09);
  const wnNormal = loadTile('/textures/walnut_wood_normal.jpg', false, 1.2, 1.6, 0.14, 0.09);
  const wnRough = loadTile('/textures/walnut_wood_roughness.jpg', false, 1.2, 1.6, 0.14, 0.09);

  // Scanned cotton-jersey terry cloth maps for draped towels & fallback bath mat
  const towelNormal = loadTile('/textures/towel_normal.jpg', false, 3.2, 4.4);
  const towelRough = loadTile('/textures/towel_roughness.jpg', false, 3.2, 4.4);
  const matNormal = loadTile('/textures/towel_normal.jpg', false, 5.2, 3.6);
  const matRough = loadTile('/textures/towel_roughness.jpg', false, 5.2, 3.6);

  // --- Crafted Detail Canvas Textures ---
  const marbleTex = trackTex(
    makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#ece6dc';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(128,120,108,0.22)' : 'rgba(176,154,122,0.16)';
        ctx.lineWidth = i % 3 === 0 ? 3.5 : 1.5;
        ctx.beginPath();
        let vx = (i * 83) % w;
        ctx.moveTo(vx, 0);
        for (let s = 1; s <= 14; s++) {
          vx += Math.sin(s * 0.95 + i * 1.9) * 24 + 9;
          ctx.lineTo(vx, (s / 14) * h);
        }
        ctx.stroke();
      }
    })
  );

  const alabasterTex = trackTex(
    makeCanvasTex(128, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#fff2db');
      grad.addColorStop(0.5, '#f4e4c7');
      grad.addColorStop(1, '#fff0d6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = `rgba(196,162,118,${0.12 + (i % 3) * 0.08})`;
        ctx.lineWidth = 2 + (i % 4);
        ctx.beginPath();
        const y0 = (i * 19) % h;
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(w * 0.3, y0 + 18, w * 0.65, y0 - 16, w, y0 + 6);
        ctx.stroke();
      }
    })
  );

  const etchedGlassTex = trackTex(
    makeCanvasTex(128, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(225,232,236,0.18)');
      grad.addColorStop(0.22, 'rgba(232,236,238,0.62)');
      grad.addColorStop(0.78, 'rgba(232,236,238,0.68)');
      grad.addColorStop(1, 'rgba(218,225,228,0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Subtle horizontal acid-etch micro-striations
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    })
  );

  const mirrorHaloTex = trackTex(
    makeCanvasTex(256, 160, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 42, w * 0.5, h * 0.5, 138);
      g.addColorStop(0, 'rgba(255,214,154,0.85)');
      g.addColorStop(0.65, 'rgba(255,204,132,0.52)');
      g.addColorStop(0.88, 'rgba(255,194,116,0.16)');
      g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );

  const geyserLcdTex = trackTex(
    makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#0f1216';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#ffdfad';
      ctx.font = 'bold 58px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('48°C', w * 0.46, h * 0.52);
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(w * 0.84, h * 0.36, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9ca3af';
      ctx.font = '18px sans-serif';
      ctx.fillText('ECO', w * 0.84, h * 0.68);
    })
  );

  const labelTex = trackTex(
    makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#ebe4d6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#383028';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#2a241e';
      ctx.font = 'bold 15px serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOTANICAL', w * 0.5, 48);
      ctx.font = '12px sans-serif';
      ctx.fillText('BATH OIL', w * 0.5, 70);
      ctx.fillStyle = '#7c6a56';
      ctx.fillRect(36, 86, 56, 2);
    })
  );

  // Soft perimeter & fixture contact AO overlay for the bathroom floor
  const floorAoTex = trackTex(
    makeCanvasTex(256, 320, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const edgeGrad = (x0, y0, x1, y1, a) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, `rgba(18,15,12,${a})`);
        g.addColorStop(1, 'rgba(18,15,12,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      };
      // Wall-to-floor perimeter AO (west, north, east, south)
      edgeGrad(0, 0, 30, 0, 0.34);
      edgeGrad(0, 0, 0, 34, 0.38);
      edgeGrad(w, 0, w - 30, 0, 0.34);
      edgeGrad(0, h, 0, h - 28, 0.3);
      const spot = (cx, cy, rx, ry, a) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
        g.addColorStop(0, `rgba(16,13,10,${a})`);
        g.addColorStop(0.65, `rgba(16,13,10,${a * 0.45})`);
        g.addColorStop(1, 'rgba(16,13,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      // Map world (x: -8.90..-4.39, z: -6.65..-0.75) -> canvas (0..256, 0..320)
      const u = (x) => ((x + 8.9) / 4.51) * w;
      const v = (z) => ((z + 6.65) / 5.9) * h;
      spot(u(-6.68), v(-6.34), 68, 28, 0.44); // double vanity
      spot(u(-8.44), v(-6.3), 24, 28, 0.46); // WC toilet
      spot(u(-8.06), v(-6.34), 11, 11, 0.36); // trash bin
      spot(u(-6.7), v(-1.78), 58, 32, 0.46); // soaking tub
      spot(u(-7.95), v(-1.78), 22, 17, 0.38); // spa stool
      spot(u(-5.02), v(-1.52), 20, 20, 0.36); // corner snake plant
      spot(u(-5.66), v(-1.78), 9, 9, 0.3); // tub floor filler
      spot(u(-4.965), v(-5.97), 44, 52, 0.28); // wet shower zone darkening
    })
  );

  // Soft vertical ceiling-to-wall crevice AO gradient
  const covAoTex = trackTex(
    makeCanvasTex(64, 64, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(18,15,12,0.34)');
      g.addColorStop(1, 'rgba(18,15,12,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );

  // --- Materials (ZERO fake emissive self-glow on walls/ceiling/tiles!) ---
  const tileFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8d2c9,
      map: floorColor,
      normalMap: floorNormal,
      normalScale: new THREE.Vector2(0.56, 0.56),
      roughnessMap: floorRough,
      roughness: 0.76,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const wetShowerTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b4a45,
      map: wetColor,
      normalMap: wetNormal,
      normalScale: new THREE.Vector2(0.68, 0.68),
      roughnessMap: wetRough,
      roughness: 0.34, // wet stone contrast vs dry floor!
      metalness: 0.05,
      envMapIntensity: 1.25,
    })
  );
  const tileWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3dcd1,
      map: wallColor,
      normalMap: wallNormal,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: wallRough,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const tileWallAltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xded6ca,
      map: wallAltColor,
      normalMap: wallAltNormal,
      normalScale: new THREE.Vector2(0.54, 0.54),
      roughnessMap: wallAltRough,
      roughness: 0.91,
      metalness: 0.0,
    })
  );
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0ece4,
      map: ceilColor,
      normalMap: ceilNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: ceilRough,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const marbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: marbleTex,
      roughness: 0.28,
      metalness: 0.04,
      envMapIntensity: 1.15,
    })
  );
  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb98b62,
      map: wnColor,
      normalMap: wnNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: wnRough,
      roughness: 0.54,
      metalness: 0.02,
    })
  );
  const walnutDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f4a30,
      map: wnColor,
      normalMap: wnNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: wnRough,
      roughness: 0.52,
      metalness: 0.03,
    })
  );
  const walnutMidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b6e49,
      map: wnColor,
      normalMap: wnNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: wnRough,
      roughness: 0.56,
      metalness: 0.02,
    })
  );
  const porcelainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f3ee,
      roughness: 0.14,
      metalness: 0.04,
      envMapIntensity: 1.18,
    })
  );
  const siliconeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262421,
      roughness: 0.72,
      metalness: 0.0,
    })
  );
  const towelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xefe9df,
      normalMap: towelNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: towelRough,
      roughness: 1.0,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const towelSageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x778d85,
      normalMap: towelNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: towelRough,
      roughness: 1.0,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const towelDobbyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd5cbc0,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );
  const bathMatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdfd7ca,
      normalMap: matNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: matRough,
      roughness: 1.0,
      metalness: 0.0,
    })
  );
  const amberGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x8f4e1b,
      roughness: 0.12,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 1.35,
    })
  );
  const alabasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: alabasterTex,
      emissiveMap: alabasterTex,
      emissive: 0xffc878,
      emissiveIntensity: 0.78,
      roughness: 0.42,
      metalness: 0.0,
    })
  );
  const etchedGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdde5e9,
      map: etchedGlassTex,
      alphaMap: etchedGlassTex,
      roughness: 0.34,
      metalness: 0.02,
      transparent: true,
      opacity: 0.72,
      envMapIntensity: 1.15,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const switchIvoryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xebe6dc,
      roughness: 0.42,
      metalness: 0.06,
    })
  );
  const geyserShellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1eee7,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.45,
      clearcoatRoughness: 0.26,
    })
  );
  const geyserLcdMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: geyserLcdTex,
      emissiveMap: geyserLcdTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.62,
      roughness: 0.16,
      metalness: 0.2,
    })
  );
  const labelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const hotRingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc24336, roughness: 0.45 }));
  const coldRingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x356cb0, roughness: 0.45 }));
  const floorAoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: floorAoTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const covAoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: covAoTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const mirrorHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mirrorHaloTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const vanityMirrorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd1d8df,
      metalness: 0.96,
      roughness: 0.03,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.85,
    })
  );

  // =========================================================================
  // ENTITY 1–2: Floor Tiles + Floor Contact AO + Doorway Honed Marble Threshold
  // =========================================================================
  addBox(bath, 4.56, 0.02, 5.94, tileFloorMat, -6.645, ufY + 0.01, -3.7, { cast: false, receive: true });
  const floorAo = new THREE.Mesh(new THREE.PlaneGeometry(4.51, 5.9), floorAoMat);
  floorAo.rotation.x = -Math.PI * 0.5;
  floorAo.position.set(-6.645, floorTop + 0.003, -3.7);
  bath.add(floorAo);

  // Honed veined marble threshold strip cleanly joining oak bedroom floor & bath concrete tiles
  addRounded(bath, 0.24, 0.024, 0.9, 0.003, marbleMat, -4.25, ufY + 0.012, -3.7, { cast: false, receive: true });
  addBox(bath, 0.008, 0.025, 0.9, siliconeMat, -4.374, ufY + 0.0125, -3.7, { cast: false, receive: false });

  // =========================================================================
  // ENTITY 3–4: Scanned Plaster Ceiling + Recessed Cove Light Baffles
  // =========================================================================
  addBox(bath, 4.54, 0.04, 5.92, ceilingMat, -6.645, 7.05, -3.7, { cast: false, receive: true });
  // North & south architectural LED cove troughs with matte-bronze trim lips
  [-6.58, -0.82].forEach((cz, idx) => {
    const lipZ = idx === 0 ? cz + 0.055 : cz - 0.055;
    addBox(bath, 4.38, 0.022, 0.036, mats.soffitGlow, -6.645, 7.02, cz, { cast: false, receive: false });
    addBox(bath, 4.42, 0.045, 0.022, mats.bronzeFrame, -6.645, 7.008, lipZ, { cast: false, receive: false });
  });

  // =========================================================================
  // ENTITY 5–8: All 4 Walls (Wave Plaster North, Shifted West, Continuous World-Space UV East & South) + Cove AO
  // =========================================================================
  const wH = 3.04;
  const wMidY = floorTop + wH * 0.5;

  // Entity 5: West wall (x=-8.90 facing +X) with subtle organic 1–2 mm wave
  const westGeo = new THREE.PlaneGeometry(5.92, wH, 16, 10);
  const wp = westGeo.attributes.position;
  for (let i = 0; i < wp.count; i++) {
    const pz = wp.getX(i);
    const py = wp.getY(i);
    wp.setZ(i, Math.sin(pz * 1.7 + py * 0.8) * 0.0016 + Math.cos(pz * 3.9 - py * 2.4) * 0.0008);
  }
  westGeo.computeVertexNormals();
  const westWall = new THREE.Mesh(westGeo, tileWallMat);
  westWall.rotation.y = Math.PI * 0.5;
  westWall.position.set(-8.9, wMidY, -3.7);
  westWall.receiveShadow = true;
  bath.add(westWall);

  // Entity 6: North focal wall (z=-6.65 facing +Z) with hand-troweled 1–2.4 mm plaster wave
  const northGeo = new THREE.PlaneGeometry(4.54, wH, 22, 12);
  const np = northGeo.attributes.position;
  for (let i = 0; i < np.count; i++) {
    const px = np.getX(i);
    const py = np.getY(i);
    np.setZ(
      i,
      Math.sin(px * 2.0 + py * 0.7) * 0.002 +
        Math.cos(px * 4.5 - py * 2.6) * 0.001 +
        Math.sin(px * 7.8 + py * 5.9) * 0.0004
    );
  }
  northGeo.computeVertexNormals();
  const northWall = new THREE.Mesh(northGeo, tileWallMat);
  northWall.position.set(-6.645, wMidY, -6.65);
  northWall.receiveShadow = true;
  bath.add(northWall);

  // Entity 7: East wall (x=-4.39 facing -X) — continuous world-space UVs around doorway z=-4.15..-3.25
  const addEastPanel = (w, h, zCenter, yCenter) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // Plane rotated -PI/2 around Y maps local +X -> world +Z
      const wz = zCenter + pos.getX(i);
      const wy = yCenter + pos.getY(i);
      uv.setXY(i, (wz + 6.65) / 2.65, (wy - floorTop) / 1.9);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, tileWallAltMat);
    mesh.rotation.y = -Math.PI * 0.5;
    mesh.position.set(-4.39, yCenter, zCenter);
    mesh.receiveShadow = true;
    bath.add(mesh);
  };
  addEastPanel(2.5, wH, -5.4, wMidY);
  addEastPanel(2.5, wH, -2.0, wMidY);
  addEastPanel(0.92, wH - 2.2, -3.7, ufY + 2.2 + (wH - 2.2) * 0.5 + 0.02);

  // Entity 8: South wall (z=-0.75 facing -Z) — continuous world-space UVs around window x=-8.25..-5.15
  const addSouthPanel = (w, h, xCenter, yCenter) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // Plane rotated PI around Y maps local +X -> world -X
      const wx = xCenter - pos.getX(i);
      const wy = yCenter + pos.getY(i);
      uv.setXY(i, (wx + 8.9) / 2.65, (wy - floorTop) / 1.9);
    }
    uv.needsUpdate = true;
    const mesh = new THREE.Mesh(geo, tileWallAltMat);
    mesh.rotation.y = Math.PI;
    mesh.position.set(xCenter, yCenter, -0.75);
    mesh.receiveShadow = true;
    bath.add(mesh);
  };
  addSouthPanel(0.66, wH, -8.58, wMidY);
  addSouthPanel(0.78, wH, -4.77, wMidY);
  addSouthPanel(3.12, 0.21, -6.7, ufY + 0.125);
  addSouthPanel(3.12, 0.3, -6.7, 6.9);

  // Subtle ceiling-to-wall corner crevice AO strips on all 4 walls
  const addCovStrip = (w, x, z, rotY) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.28), covAoMat);
    m.rotation.y = rotY;
    m.position.set(x, 6.89, z);
    bath.add(m);
  };
  addCovStrip(4.5, -6.645, -6.642, 0);
  addCovStrip(4.5, -6.645, -0.758, Math.PI);
  addCovStrip(5.88, -8.892, -3.7, Math.PI * 0.5);
  addCovStrip(5.88, -4.398, -3.7, -Math.PI * 0.5);

  // Entity 36: Honed veined marble interior window sill & subtle shadow-gap jamb returns
  addRounded(bath, 3.16, 0.036, 0.14, 0.006, marbleMat, -6.7, ufY + 0.23, -0.71, { cast: true, receive: true });
  addBox(bath, 3.12, 0.008, 0.008, siliconeMat, -6.7, ufY + 0.21, -0.756, { cast: false, receive: false });
  [-8.24, -5.16].forEach((jx) => {
    addBox(bath, 0.02, 2.54, 0.12, mats.bronzeFrame, jx, ufY + 1.5, -0.71, { cast: false, receive: false });
  });

  // =========================================================================
  // ENTITY 9: Flush Matte-Bronze Baseboards (West, North, East-N, East-S, South-W, South-E) + Silicone Caulk Bead
  // =========================================================================
  const addBaseboard = (w, d, x, z) => {
    addBox(bath, w, 0.085, d, mats.bronzeFrame, x, floorTop + 0.0425, z, { cast: false, receive: true });
    addBox(bath, w + (w < d ? 0.004 : 0), 0.007, d + (d < w ? 0.004 : 0), siliconeMat, x, floorTop + 0.0035, z, {
      cast: false,
      receive: false,
    });
  };
  addBaseboard(0.024, 5.9, -8.888, -3.7); // West (flush to -8.90)
  addBaseboard(3.32, 0.024, -7.23, -6.638); // North dry zone (stops cleanly at shower screen -5.56)
  addBaseboard(0.024, 1.13, -4.402, -4.715); // East north of door (stops cleanly at shower curb -5.28)
  addBaseboard(0.024, 2.5, -4.402, -2.0); // East south of door
  addBaseboard(0.65, 0.024, -8.575, -0.762); // South west of window
  addBaseboard(0.76, 0.024, -4.77, -0.762); // South east of window

  // =========================================================================
  // ENTITY 10–12: Recessed Downlights (×4), Exhaust Fan Grille & Flush 2-Gang Brass Light Switch
  // =========================================================================
  [[-7.8, -5.2], [-5.5, -5.2], [-7.8, -2.5], [-5.5, -2.5]].forEach(([dx, dz]) => {
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.018, 20), mats.bronzeFrame);
    outer.position.set(dx, 7.028, dz);
    const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.024, 18), siliconeMat);
    baffle.position.set(dx, 7.024, dz);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 16), mats.soffitGlow);
    lens.position.set(dx, 7.021, dz);
    bath.add(outer, baffle, lens);
  });

  const exhaust = new THREE.Group();
  exhaust.position.set(-7.95, 7.026, -6.05);
  addBox(exhaust, 0.34, 0.018, 0.34, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
  addBox(exhaust, 0.29, 0.016, 0.29, siliconeMat, 0, -0.002, 0, { cast: false, receive: false });
  for (let i = -3; i <= 3; i++) {
    const slat = addBox(exhaust, 0.28, 0.01, 0.018, ceilingMat, 0, -0.008, i * 0.038, { cast: false, receive: false });
    slat.rotation.x = 0.28;
  }
  bath.add(exhaust);

  // Flush 2-gang brushed-brass light switch (east wall inner face x = -4.39)
  const sw = new THREE.Group();
  sw.position.set(-4.396, 5.2, -3.05);
  sw.rotation.y = -Math.PI * 0.5;
  addRounded(sw, 0.09, 0.09, 0.012, 0.005, mats.brass, 0, 0, 0, { cast: false, receive: false });
  addBox(sw, 0.076, 0.076, 0.011, switchIvoryMat, 0, 0, 0.003, { cast: false, receive: false });
  [-0.016, 0.016].forEach((rx, idx) => {
    const rocker = addRounded(sw, 0.022, 0.044, 0.012, 0.002, switchIvoryMat, rx, 0, 0.009, { cast: false, receive: false });
    rocker.rotation.x = idx === 0 ? 0.08 : -0.06;
  });
  bath.add(sw);

  // =========================================================================
  // ENTITY 13–21: North Double Vanity Zone (Vanity + Marble Backsplash + Mirror + Sconces + Bar Light + Props)
  // =========================================================================
  const vanityAnchor = new THREE.Group();
  vanityAnchor.name = 'anchor_bathVanity';
  vanityAnchor.position.set(-6.68, floorTop, -6.34);
  addRounded(vanityAnchor, 1.9, 0.82, 0.54, 0.03, walnutDarkMat, 0, 0.41, 0);
  addBox(vanityAnchor, 1.96, 0.05, 0.58, marbleMat, 0, 0.84, 0);
  bath.add(vanityAnchor);

  // Honed marble vanity backsplash + charcoal silicone joint along north plaster wall
  addBox(bath, 1.98, 0.11, 0.018, marbleMat, -6.68, floorTop + 0.92, -6.641, { cast: false, receive: true });
  addBox(bath, 1.98, 0.007, 0.02, siliconeMat, -6.68, floorTop + 0.865, -6.638, { cast: false, receive: false });

  // Feathered backlit mirror halo + real mirror + 4 mitered bronze frame bars
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.24), mirrorHaloMat);
  halo.position.set(-6.68, ufY + 1.56, -6.643);
  bath.add(halo);
  const vanityMirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.61, 0.85), vanityMirrorMat);
  vanityMirrorGlass.position.set(-6.68, ufY + 1.56, -6.612);
  vanityMirrorGlass.name = 'VanityMirrorGlass';
  bath.add(vanityMirrorGlass);
  // 4 separate butt-jointed matte-bronze mirror frame rails (proud of glass -> zero Z-fighting)
  addBox(bath, 1.67, 0.028, 0.026, mats.bronzeFrame, -6.68, ufY + 1.56 + 0.439, -6.616, { cast: false, receive: false });
  addBox(bath, 1.67, 0.028, 0.026, mats.bronzeFrame, -6.68, ufY + 1.56 - 0.439, -6.616, { cast: false, receive: false });
  addBox(bath, 0.028, 0.85, 0.026, mats.bronzeFrame, -6.68 - 0.821, ufY + 1.56, -6.616, { cast: false, receive: false });
  addBox(bath, 0.028, 0.85, 0.026, mats.bronzeFrame, -6.68 + 0.821, ufY + 1.56, -6.616, { cast: false, receive: false });

  // Veined alabaster & knurled brushed-brass wall sconces (×2)
  [-7.74, -5.62].forEach((sx) => {
    addRounded(bath, 0.062, 0.145, 0.02, 0.006, mats.brass, sx, ufY + 1.62, -6.64, { cast: false, receive: false });
    addBox(bath, 0.022, 0.022, 0.062, mats.brass, sx, ufY + 1.62, -6.602, { cast: false, receive: false });
    const sconceGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 16), alabasterMat);
    sconceGlass.position.set(sx, ufY + 1.62, -6.565);
    [0.19, -0.19].forEach((dy) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 16), mats.brass);
      cap.position.set(sx, ufY + 1.62 + dy, -6.565);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 16), mats.bronzeFrame);
      ring.position.set(sx, ufY + 1.62 + dy * 0.91, -6.565);
      bath.add(cap, ring);
    });
    bath.add(sconceGlass);
  });

  // Linear brass washbasin light bar + round mounting rosettes + end caps
  addBox(bath, 1.44, 0.032, 0.036, mats.brass, -6.68, ufY + 2.13, -6.56, { cast: false, receive: false });
  addBox(bath, 1.36, 0.012, 0.024, mats.soffitGlow, -6.68, ufY + 2.111, -6.56, { cast: false, receive: false });
  [-7.4, -5.96].forEach((ex) => {
    addBox(bath, 0.012, 0.036, 0.04, mats.bronzeFrame, ex, ufY + 2.13, -6.56, { cast: false, receive: false });
  });
  [-7.22, -6.14].forEach((bx) => {
    const ros = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 14), mats.brass);
    ros.rotation.x = Math.PI * 0.5;
    ros.position.set(bx, ufY + 2.13, -6.643);
    addBox(bath, 0.022, 0.022, 0.088, mats.brass, bx, ufY + 2.13, -6.605, { cast: false, receive: false });
    bath.add(ros);
  });

  // Entity 17: Soap dispenser (`soap_dispenser.glb`) on dry center bridge
  const soapAnchor = new THREE.Group();
  soapAnchor.name = 'anchor_soapDispenser';
  soapAnchor.position.set(-6.68, floorTop + 0.86, -6.17);
  soapAnchor.rotation.y = 0.22;
  const sFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.14, 10), porcelainMat);
  sFallback.position.y = 0.07;
  soapAnchor.add(sFallback);
  bath.add(soapAnchor);

  // Entity 18: Scanned-walnut raised-rim vanity tray + real `towel_stack.glb`!
  const tray = new THREE.Group();
  tray.position.set(-6.68, floorTop + 0.86, -6.42);
  tray.rotation.y = 0.04;
  addRounded(tray, 0.29, 0.014, 0.21, 0.003, walnutMat, 0, 0.007, 0, { cast: false, receive: true });
  addBox(tray, 0.29, 0.024, 0.012, walnutDarkMat, 0, 0.016, -0.099, { cast: false, receive: true });
  addBox(tray, 0.29, 0.024, 0.012, walnutDarkMat, 0, 0.016, 0.099, { cast: false, receive: true });
  addBox(tray, 0.012, 0.024, 0.19, walnutDarkMat, -0.139, 0.016, 0, { cast: false, receive: true });
  addBox(tray, 0.012, 0.024, 0.19, walnutDarkMat, 0.139, 0.016, 0, { cast: false, receive: true });
  bath.add(tray);

  const towelStackAnchor = new THREE.Group();
  towelStackAnchor.name = 'anchor_towelStack';
  towelStackAnchor.position.set(-6.68, floorTop + 0.874, -6.42);
  [-0.044, 0.044].forEach((dx) => {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 16), towelMat);
    roll.rotation.x = Math.PI * 0.5;
    roll.position.set(dx, 0.032, 0);
    towelStackAnchor.add(roll);
  });
  bath.add(towelStackAnchor);

  // Entity 19: Tapered Amber Apothecary Bottle (linen label + ribbed cap) + real `serum_bottle.glb`!
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-6.86, floorTop + 0.86, -6.22);
  jarGroup.rotation.y = -0.35;
  const jBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.029, 0.08, 16), amberGlassMat);
  jBody.position.y = 0.04;
  const jShld = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 0.02, 16), amberGlassMat);
  jShld.position.y = 0.09;
  const jNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.016, 14), amberGlassMat);
  jNeck.position.y = 0.106;
  const jCap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 14), siliconeMat);
  jCap.position.y = 0.118;
  const jLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0292, 0.0292, 0.042, 16, 1, true, -0.95, 1.9),
    labelMat
  );
  jLabel.position.y = 0.042;
  jarGroup.add(jBody, jShld, jNeck, jCap, jLabel);
  bath.add(jarGroup);

  const serumBottleAnchor = new THREE.Group();
  serumBottleAnchor.name = 'anchor_serumBottle';
  serumBottleAnchor.position.set(-6.5, floorTop + 0.86, -6.21);
  bath.add(serumBottleAnchor);

  // Entity 20: Wall-mounted Glass Toothbrush Holder (`toothbrush_holder.glb`) right beneath right sconce
  const toothbrushAnchor = new THREE.Group();
  toothbrushAnchor.name = 'anchor_toothbrushHolder';
  toothbrushAnchor.position.set(-5.62, ufY + 1.08, -6.585);
  const cupFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.095, 14), porcelainMat);
  cupFallback.position.y = 0.05;
  toothbrushAnchor.add(cupFallback);
  bath.add(toothbrushAnchor);

  // Entity 21: Ridged Speckled Stoneware Soap Dish (`soap_dish.glb`) + Artisan Bar Soap
  const soapDishAnchor = new THREE.Group();
  soapDishAnchor.name = 'anchor_soapDish';
  soapDishAnchor.position.set(-5.82, floorTop + 0.86, -6.18);
  addRounded(soapDishAnchor, 0.11, 0.016, 0.075, 0.006, porcelainMat, 0, 0.008, 0, { cast: false, receive: true });
  bath.add(soapDishAnchor);
  const soapBar = addRounded(bath, 0.07, 0.02, 0.046, 0.009, towelMat, -5.82, floorTop + 0.892, -6.18, {
    cast: false,
    receive: false,
  });
  soapBar.rotation.y = 0.34;

  // =========================================================================
  // ENTITY 22–27: NW WC / Toilet + Etched Privacy Screen + Shattaf Bidet Spray + Brush + Bin + TP Holder
  // =========================================================================
  const toiletAnchor = new THREE.Group();
  toiletAnchor.name = 'anchor_bathToilet';
  toiletAnchor.position.set(-8.44, floorTop, -6.3);
  addRounded(toiletAnchor, 0.42, 0.42, 0.62, 0.08, porcelainMat, 0, 0.21, 0);
  addBox(toiletAnchor, 0.4, 0.36, 0.18, porcelainMat, 0, 0.56, -0.22);
  bath.add(toiletAnchor);

  // Entity 23: Acid-etched privacy glass partition with wall clamps & top stabilizer bar
  addBox(bath, 0.024, 1.98, 0.92, etchedGlassMat, -7.88, ufY + 1.01, -6.18, { cast: false, receive: false });
  addBox(bath, 0.042, 0.04, 0.92, mats.bronzeFrame, -7.88, ufY + 0.036, -6.18, { cast: false, receive: true });
  addBox(bath, 0.042, 1.98, 0.04, mats.bronzeFrame, -7.88, ufY + 1.01, -6.625, { cast: false, receive: true });
  [ufY + 0.38, ufY + 1.72].forEach((cy) => {
    addBox(bath, 0.062, 0.052, 0.048, mats.bronzeFrame, -7.88, cy, -6.61, { cast: false, receive: false });
  });
  addBox(bath, 0.028, 0.024, 0.94, mats.bronzeFrame, -7.88, ufY + 2.0, -6.18, { cast: false, receive: false });

  // Entity 24: Brushed-brass bidet hand spray / jet spray (shattaf) with wall rosette, valve & braided hose
  const spray = new THREE.Group();
  spray.name = 'ToiletHandSpray';
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 16), mats.brass);
  flange.rotation.x = Math.PI * 0.5;
  flange.position.set(-8.08, ufY + 0.42, -6.642);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12), mats.brass);
  valve.rotation.x = Math.PI * 0.5;
  valve.position.set(-8.08, ufY + 0.42, -6.612);
  const valveLever = addRounded(spray, 0.048, 0.012, 0.012, 0.003, mats.brass, -8.062, ufY + 0.445, -6.588, {
    cast: false,
    receive: false,
  });
  const holster = addRounded(spray, 0.04, 0.044, 0.056, 0.008, mats.brass, -8.08, ufY + 0.66, -6.622, {
    cast: false,
    receive: false,
  });
  const gunHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.125, 14), mats.brass);
  gunHandle.position.set(-8.08, ufY + 0.66, -6.585);
  gunHandle.rotation.x = 0.22;
  const gunHead = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.013, 0.054, 14), mats.brass);
  gunHead.position.set(-8.08, ufY + 0.72, -6.565);
  gunHead.rotation.x = Math.PI * 0.44;
  const gunFace = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.008, 14), siliconeMat);
  gunFace.position.set(-8.08, ufY + 0.715, -6.537);
  gunFace.rotation.x = Math.PI * 0.44;
  const gunTrigger = addBox(spray, 0.012, 0.052, 0.012, mats.bronzeFrame, -8.08, ufY + 0.68, -6.598, {
    cast: false,
    receive: false,
  });
  gunTrigger.rotation.x = -0.25;
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.08, ufY + 0.41, -6.598),
    new THREE.Vector3(-8.095, ufY + 0.24, -6.548),
    new THREE.Vector3(-8.068, ufY + 0.19, -6.53),
    new THREE.Vector3(-8.08, ufY + 0.36, -6.56),
    new THREE.Vector3(-8.08, ufY + 0.6, -6.598),
  ]);
  const hoseMesh = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 24, 0.0075, 8, false), mats.bronzeFrame);
  spray.add(flange, valve, valveLever, holster, gunHandle, gunHead, gunFace, gunTrigger, hoseMesh);
  bath.add(spray);

  // Entity 25–27: Toilet brush, Trash bin & TP holder with brass wall rosette & end-stop
  const toiletBrushAnchor = new THREE.Group();
  toiletBrushAnchor.name = 'anchor_toiletBrush';
  toiletBrushAnchor.position.set(-8.78, ufY + 0.14, -6.57);
  toiletBrushAnchor.rotation.y = 0.32;
  bath.add(toiletBrushAnchor);

  const bathBinAnchor = new THREE.Group();
  bathBinAnchor.name = 'anchor_bathBin';
  bathBinAnchor.position.set(-8.06, floorTop, -6.34);
  bathBinAnchor.rotation.y = -0.26;
  bath.add(bathBinAnchor);

  const tpRos = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16), mats.brass);
  tpRos.rotation.z = Math.PI * 0.5;
  tpRos.position.set(-8.894, ufY + 0.68, -5.92);
  const tpStop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 12), mats.brass);
  tpStop.rotation.x = Math.PI * 0.5;
  tpStop.position.set(-8.84, ufY + 0.68, -6.04);
  bath.add(tpRos, tpStop);
  addBox(bath, 0.06, 0.02, 0.02, mats.brass, -8.87, ufY + 0.68, -5.92, { cast: false, receive: false });
  addBox(bath, 0.018, 0.018, 0.14, mats.brass, -8.84, ufY + 0.68, -5.97, { cast: false, receive: false });
  const tpAnchor = new THREE.Group();
  tpAnchor.name = 'anchor_tpRoll';
  tpAnchor.position.set(-8.82, ufY + 0.628, -5.97);
  const tpFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14), towelMat);
  tpFallback.rotation.x = Math.PI * 0.5;
  tpFallback.position.y = 0.052;
  tpAnchor.add(tpFallback);
  bath.add(tpAnchor);

  // =========================================================================
  // ENTITY 28–31: NE Walk-In Rain Shower (Wet Tile Pan, Curb, Slotted Drain, Glass Screen, Rain + Real Hand Shower GLB, Niche + Shampoo Set GLB)
  // =========================================================================
  // Entity 28: Dark WET-zone shower floor pan + honed curb + multi-slotted brass linear drain
  addBox(bath, 1.17, 0.028, 1.38, wetShowerTileMat, -4.965, ufY + 0.034, -5.97, { cast: false, receive: true });
  addRounded(bath, 1.17, 0.048, 0.062, 0.008, wetShowerTileMat, -4.965, ufY + 0.044, -5.28, { cast: false, receive: true });
  addBox(bath, 1.17, 0.006, 0.008, siliconeMat, -4.965, ufY + 0.024, -5.248, { cast: false, receive: false });
  // Recessed dark drain channel + brass perimeter frame + 5 drainage slots
  addBox(bath, 0.8, 0.009, 0.056, siliconeMat, -4.965, ufY + 0.049, -6.48, { cast: false, receive: false });
  addBox(bath, 0.78, 0.008, 0.05, mats.brass, -4.965, ufY + 0.052, -6.48, { cast: false, receive: false });
  for (let i = -2; i <= 2; i++) {
    addBox(bath, 0.12, 0.009, 0.012, siliconeMat, -4.965 + i * 0.145, ufY + 0.054, -6.48, {
      cast: false,
      receive: false,
    });
  }

  // Entity 29: Frameless glass screen + silicone seal + two-piece clamps + stabilizer bar + handle knob
  addBox(bath, 0.028, 2.08, 1.34, mats.balustradeGlass, -5.55, ufY + 1.07, -5.98, { cast: false, receive: false });
  addBox(bath, 0.044, 0.042, 1.36, mats.bronzeFrame, -5.55, ufY + 0.041, -5.98, { cast: false, receive: true });
  addBox(bath, 0.044, 2.08, 0.042, mats.bronzeFrame, -5.55, ufY + 1.07, -6.64, { cast: false, receive: true });
  addBox(bath, 0.032, 2.08, 0.032, mats.bronzeFrame, -4.395, ufY + 1.07, -6.64, { cast: false, receive: false });
  addBox(bath, 0.014, 2.06, 0.01, siliconeMat, -5.55, ufY + 1.07, -5.308, { cast: false, receive: false });
  [ufY + 0.35, ufY + 1.88].forEach((cy) => {
    addRounded(bath, 0.072, 0.064, 0.056, 0.005, mats.bronzeFrame, -5.55, cy, -6.62, { cast: false, receive: false });
  });
  const glassKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.072, 14), mats.brass);
  glassKnob.rotation.z = Math.PI * 0.5;
  glassKnob.position.set(-5.55, ufY + 1.18, -5.42);
  bath.add(glassKnob);
  addBox(bath, 1.17, 0.028, 0.028, mats.bronzeFrame, -4.965, ufY + 2.08, -5.33, { cast: false, receive: false });
  addBox(bath, 0.018, 0.052, 0.052, mats.bronzeFrame, -4.392, ufY + 2.08, -5.33, { cast: false, receive: false });

  // Entity 30: Rain shower riser, mixer bar w/ escutcheons & temp ticks + REAL `hand_shower.glb` + `rain_shower.glb`
  addBox(bath, 0.032, 0.98, 0.032, mats.brass, -4.965, ufY + 1.65, -6.6, { cast: false, receive: false });
  addBox(bath, 0.032, 0.032, 0.36, mats.brass, -4.965, ufY + 2.13, -6.43, { cast: false, receive: false });
  const rEsc = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.012, 16), mats.brass);
  rEsc.rotation.x = Math.PI * 0.5;
  rEsc.position.set(-4.965, ufY + 2.13, -6.642);
  bath.add(rEsc);

  addRounded(bath, 0.32, 0.044, 0.062, 0.01, mats.brass, -4.965, ufY + 1.14, -6.61, { cast: false, receive: false });
  [-0.13, 0.13].forEach((dx, i) => {
    const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16), mats.brass);
    esc.rotation.x = Math.PI * 0.5;
    esc.position.set(-4.965 + dx, ufY + 1.14, -6.642);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.058, 16), mats.brass);
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(-4.965 + dx, ufY + 1.14, -6.575);
    const tick = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.006, 16), i === 0 ? hotRingMat : coldRingMat);
    tick.rotation.x = Math.PI * 0.5;
    tick.position.set(-4.965 + dx, ufY + 1.14, -6.598);
    bath.add(esc, knob, tick);
  });

  // REAL `hand_shower.glb` (champagne satin + walnut + pearl spray plate + hose!) mounted on north wall
  const handShowerAnchor = new THREE.Group();
  handShowerAnchor.name = 'anchor_handShower';
  handShowerAnchor.position.set(-4.66, ufY + 0.86, -6.58);
  // Minimal fallback while GLB streams lazily
  addBox(handShowerAnchor, 0.024, 0.42, 0.024, mats.brass, 0, 0.48, -0.02, { cast: false, receive: false });
  bath.add(handShowerAnchor);

  const rainShowerAnchor = new THREE.Group();
  rainShowerAnchor.name = 'anchor_rainShower';
  rainShowerAnchor.position.set(-4.965, ufY + 2.115, -6.26);
  const shFallback = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.025, 14), mats.brass);
  rainShowerAnchor.add(shFallback);
  bath.add(rainShowerAnchor);

  // Entity 31: Recessed Wet-Stone Shower Niche + Warm Diffuser + REAL `shampoo_set.glb`!
  const niche = new THREE.Group();
  niche.position.set(-4.398, ufY + 1.38, -5.98);
  addBox(niche, 0.024, 0.42, 0.62, wetShowerTileMat, 0, 0, 0, { cast: false, receive: true });
  addBox(niche, 0.036, 0.024, 0.64, mats.bronzeFrame, -0.01, 0.21, 0, { cast: false, receive: false });
  addBox(niche, 0.036, 0.024, 0.64, mats.bronzeFrame, -0.01, -0.21, 0, { cast: false, receive: false });
  addBox(niche, 0.036, 0.44, 0.022, mats.bronzeFrame, -0.01, 0, -0.31, { cast: false, receive: false });
  addBox(niche, 0.036, 0.44, 0.022, mats.bronzeFrame, -0.01, 0, 0.31, { cast: false, receive: false });
  addBox(niche, 0.028, 0.012, 0.58, mats.soffitGlow, -0.012, 0.194, 0, { cast: false, receive: false });
  bath.add(niche);

  const shampooAnchor = new THREE.Group();
  shampooAnchor.name = 'anchor_shampooSet';
  shampooAnchor.position.set(-4.46, ufY + 1.182, -5.98);
  [-0.12, 0.08].forEach((dz, i) => {
    const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, i === 0 ? 0.18 : 0.15, 12), amberGlassMat);
    btl.position.set(0, i === 0 ? 0.09 : 0.075, dz);
    shampooAnchor.add(btl);
  });
  bath.add(shampooAnchor);

  // =========================================================================
  // ENTITY 32: Designer Horizontal Smart Electric Geyser (Brackets, Pearl Tank, 48°C LCD, Relief Valve, Shutoff Valves & Unions)
  // =========================================================================
  const geyser = new THREE.Group();
  geyser.name = 'BathroomGeyser';
  const gyX = -8.72;
  const gyY = ufY + 2.38;
  const gyZ = -5.58;
  // Twin bolted wall brackets anchoring tank flush to West wall (-8.90)
  [-0.18, 0.18].forEach((dz) => {
    addBox(geyser, 0.18, 0.04, 0.04, mats.bronzeFrame, -8.81, gyY, gyZ + dz, { cast: false, receive: false });
    addBox(geyser, 0.016, 0.11, 0.06, mats.bronzeFrame, -8.892, gyY, gyZ + dz, { cast: false, receive: false });
  });
  const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.56, 24), geyserShellMat);
  gBody.rotation.x = Math.PI * 0.5;
  gBody.position.set(gyX, gyY, gyZ);
  geyser.add(gBody);
  [-0.28, 0.28].forEach((dz) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 14), mats.brass);
    cap.scale.set(1, 1, 0.42);
    cap.position.set(gyX, gyY, gyZ + dz);
    geyser.add(cap);
  });
  // Dark glass smart temperature LED readout ("48°C · ECO")
  addRounded(geyser, 0.02, 0.088, 0.165, 0.01, mats.bronzeFrame, gyX + 0.162, gyY - 0.01, gyZ, {
    cast: false,
    receive: false,
  });
  const lcdPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.072), geyserLcdMat);
  lcdPlane.rotation.y = Math.PI * 0.5;
  lcdPlane.position.set(gyX + 0.173, gyY - 0.01, gyZ);
  geyser.add(lcdPlane);
  // Hot/cold braided pipes, brass pressure-relief valve, shutoff levers & wall escutcheons
  [-0.14, 0.14].forEach((dz, i) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 14), i === 0 ? hotRingMat : coldRingMat);
    ring.position.set(gyX, gyY - 0.175, gyZ + dz);
    const union = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 6), mats.brass);
    union.position.set(gyX, gyY - 0.205, gyZ + dz);
    const shutoff = addBox(geyser, 0.036, 0.01, 0.01, mats.bronzeFrame, gyX + 0.022, gyY - 0.255, gyZ + dz, {
      cast: false,
      receive: false,
    });
    const wEsc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 14), mats.chrome);
    wEsc.rotation.z = Math.PI * 0.5;
    wEsc.position.set(-8.894, gyY - 0.38, gyZ + dz);
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gyX, gyY - 0.2, gyZ + dz),
      new THREE.Vector3(gyX, gyY - 0.34, gyZ + dz),
      new THREE.Vector3(-8.895, gyY - 0.38, gyZ + dz),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 14, 0.0085, 8, false), mats.chrome);
    geyser.add(ring, union, shutoff, wEsc, pipe);
  });
  bath.add(geyser);

  // =========================================================================
  // ENTITY 33: Freestanding Soaking Tub + Floor-Mounted Brass Filler + REAL `bath_mat.glb`
  // =========================================================================
  const tubAnchor = new THREE.Group();
  tubAnchor.name = 'anchor_bathTub';
  tubAnchor.position.set(-6.7, floorTop, -1.78);
  addRounded(tubAnchor, 1.7, 0.58, 0.8, 0.22, porcelainMat, 0, 0.29, 0);
  bath.add(tubAnchor);

  const tubDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16), mats.brass);
  tubDrain.position.set(-6.7, ufY + 0.11, -1.78);
  bath.add(tubDrain);

  const filler = new THREE.Group();
  filler.name = 'TubFloorFiller';
  const fx = -5.66;
  const fz = -1.78;
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.024, 20), mats.brass);
  fBase.position.set(fx, ufY + 0.032, fz);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.008, 6), mats.bronzeFrame);
    bolt.position.set(fx + Math.cos(a) * 0.056, ufY + 0.044, fz + Math.sin(a) * 0.056);
    filler.add(bolt);
  }
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.72, 16), mats.brass);
  fCol.position.set(fx, ufY + 0.39, fz);
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fx, ufY + 0.74, fz),
    new THREE.Vector3(fx - 0.04, ufY + 0.9, fz),
    new THREE.Vector3(fx - 0.17, ufY + 0.93, fz),
    new THREE.Vector3(fx - 0.28, ufY + 0.85, fz),
    new THREE.Vector3(fx - 0.3, ufY + 0.75, fz),
  ]);
  const fSpout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 24, 0.017, 12, false), mats.brass);
  const fAerator = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 14), siliconeMat);
  fAerator.position.set(fx - 0.3, ufY + 0.745, fz);
  const fValveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.065, 16), mats.brass);
  fValveBody.position.set(fx, ufY + 0.64, fz);
  const fHotDot = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), hotRingMat);
  fHotDot.position.set(fx - 0.018, ufY + 0.674, fz + 0.024);
  const fColdDot = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), coldRingMat);
  fColdDot.position.set(fx + 0.018, ufY + 0.674, fz + 0.024);
  const fLever = addRounded(filler, 0.014, 0.11, 0.014, 0.004, mats.brass, fx, ufY + 0.67, fz + 0.055, {
    cast: false,
    receive: false,
  });
  fLever.rotation.x = 0.28;
  const fDiverter = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 12), mats.bronzeFrame);
  fDiverter.rotation.z = Math.PI * 0.5;
  fDiverter.position.set(fx + 0.036, ufY + 0.64, fz);
  const tWand = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.01, 0.15, 12), mats.brass);
  tWand.position.set(fx + 0.032, ufY + 0.54, fz - 0.05);
  tWand.rotation.x = -0.18;
  const tWandFace = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 10), siliconeMat);
  tWandFace.position.set(fx + 0.032, ufY + 0.615, fz - 0.064);
  tWandFace.rotation.x = -0.18;
  const tHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(fx, ufY + 0.6, fz - 0.025),
    new THREE.Vector3(fx + 0.04, ufY + 0.36, fz - 0.07),
    new THREE.Vector3(fx + 0.05, ufY + 0.26, fz - 0.09),
    new THREE.Vector3(fx + 0.032, ufY + 0.47, fz - 0.06),
  ]);
  const tHose = new THREE.Mesh(new THREE.TubeGeometry(tHoseCurve, 18, 0.007, 8, false), mats.bronzeFrame);
  filler.add(fBase, fCol, fSpout, fAerator, fValveBody, fHotDot, fColdDot, fDiverter, tWand, tWandFace, tHose);
  bath.add(filler);

  // REAL woven cotton terry bath mat (`bath_mat.glb`)
  const bathMatAnchor = new THREE.Group();
  bathMatAnchor.name = 'anchor_bathMat';
  bathMatAnchor.position.set(-6.7, floorTop, -2.56);
  addRounded(bathMatAnchor, 0.94, 0.018, 0.58, 0.008, bathMatMat, 0, 0.009, 0, { cast: false, receive: true });
  bath.add(bathMatAnchor);

  // =========================================================================
  // ENTITY 34–35: Slatted Scanned-Walnut Spa Stool + Rolled Towels GLB + Plant GLB + Brass Towel Bar / Draped Towels / Robe Hook
  // =========================================================================
  const stool = new THREE.Group();
  stool.name = 'WalnutSpaStool';
  stool.position.set(-7.95, floorTop, -1.78);
  stool.rotation.y = 0.05; // subtle organic placement
  const slatTones = [walnutMat, walnutMidMat, walnutMat, walnutDarkMat, walnutMidMat];
  for (let i = 0; i < 5; i++) {
    const lz = -0.132 + i * 0.066 + ((i % 2) * 0.0012 - 0.0006);
    const dy = (i === 2 ? 0.001 : i % 2 === 0 ? -0.0008 : 0.0004);
    addRounded(stool, 0.46, 0.03, 0.056, 0.005, slatTones[i], 0, 0.425 + dy, lz);
  }
  [[-0.19, -0.128], [0.19, -0.128], [-0.19, 0.128], [0.19, 0.128]].forEach(([lx, lz]) => {
    addBox(stool, 0.032, 0.402, 0.032, walnutDarkMat, lx, 0.209, lz);
    addBox(stool, 0.034, 0.008, 0.034, siliconeMat, lx, 0.004, lz, { cast: false, receive: false });
  });
  addBox(stool, 0.36, 0.028, 0.024, walnutDarkMat, 0, 0.16, -0.128);
  addBox(stool, 0.36, 0.028, 0.024, walnutDarkMat, 0, 0.16, 0.128);
  bath.add(stool);

  const rolledTowelsAnchor = new THREE.Group();
  rolledTowelsAnchor.name = 'anchor_bathTowelsRolled';
  rolledTowelsAnchor.position.set(-7.95, floorTop + 0.44, -1.78);
  rolledTowelsAnchor.rotation.y = 0.08;
  bath.add(rolledTowelsAnchor);

  const bathPlantAnchor = new THREE.Group();
  bathPlantAnchor.name = 'anchor_bathPlant';
  bathPlantAnchor.position.set(-5.02, floorTop, -1.52);
  bath.add(bathPlantAnchor);

  // West wall brushed-brass towel bar with round wall rosettes + dobby-bordered organic draped towels
  addBox(bath, 0.022, 0.022, 0.86, mats.brass, -8.81, ufY + 1.24, -3.7, { cast: false, receive: false });
  [-4.08, -3.32].forEach((tz) => {
    const ros = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16), mats.brass);
    ros.rotation.z = Math.PI * 0.5;
    ros.position.set(-8.894, ufY + 1.24, tz);
    addBox(bath, 0.09, 0.024, 0.024, mats.brass, -8.855, ufY + 1.24, tz, { cast: false, receive: false });
    bath.add(ros);
  });

  function addDrapedTowel(zCenter, width, dropLen, mat, phase = 0) {
    const geo = new THREE.PlaneGeometry(width, dropLen * 2 + 0.09, 20, 30);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i);
      const normU = u / (width * 0.5);
      const wave =
        Math.sin(normU * Math.PI * 2.5 + phase) * 0.015 +
        Math.sin(normU * Math.PI * 5.2 + 0.7) * 0.006 +
        Math.cos(v * 6.0 + phase) * 0.0025;
      const dist = Math.abs(v);
      let lx;
      let ly;
      if (dist < 0.045) {
        const a = (v / 0.045) * (Math.PI * 0.5);
        ly = Math.cos(a) * 0.027;
        lx = -Math.sin(a) * 0.027;
      } else {
        const drop = dist - 0.045;
        const flare = Math.min(1, drop / dropLen);
        ly = -drop;
        lx = (v < 0 ? 0.028 : -0.028) + wave * (0.35 + flare * 0.98) * (v < 0 ? 1 : -0.6);
      }
      const spreadZ = u * (0.94 + Math.min(1, dist / dropLen) * 0.09);
      pos.setXYZ(i, lx, ly, spreadZ);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-8.81, ufY + 1.24, zCenter);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bath.add(mesh);

    // Subtle woven dobby border accent strip conforming to the exact cloth wave folds near front hem
    const hemY = -dropLen + 0.085;
    const hemGeo = new THREE.PlaneGeometry(width * 0.99, 0.032, 20, 1);
    const hPos = hemGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const u = hPos.getX(i);
      const hy = hPos.getY(i);
      const v = -(Math.abs(hemY + hy) + 0.045);
      const normU = u / (width * 0.5);
      const wave =
        Math.sin(normU * Math.PI * 2.5 + phase) * 0.015 +
        Math.sin(normU * Math.PI * 5.2 + 0.7) * 0.006 +
        Math.cos(v * 6.0 + phase) * 0.0025;
      const flare = Math.min(1, Math.abs(hemY + hy) / dropLen);
      const lx = 0.031 + wave * (0.35 + flare * 0.98);
      const spreadZ = u * (0.94 + Math.min(1, Math.abs(v) / dropLen) * 0.09);
      hPos.setXYZ(i, lx, hemY + hy, spreadZ);
    }
    hemGeo.computeVertexNormals();
    const hem = new THREE.Mesh(hemGeo, towelDobbyMat);
    hem.position.set(-8.81, ufY + 1.24, zCenter);
    bath.add(hem);
  }
  addDrapedTowel(-3.88, 0.34, 0.68, towelMat, 0.2);
  addDrapedTowel(-3.5, 0.28, 0.58, towelSageMat, 1.45);

  // Robe hook on East wall outside rain shower with round brass wall rosette & front peg lip
  const rhRos = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), mats.brass);
  rhRos.rotation.z = Math.PI * 0.5;
  rhRos.position.set(-4.396, ufY + 1.56, -4.92);
  addBox(bath, 0.056, 0.018, 0.018, mats.brass, -4.426, ufY + 1.56, -4.92, { cast: false, receive: false });
  addBox(bath, 0.012, 0.036, 0.018, mats.brass, -4.45, ufY + 1.572, -4.92, { cast: false, receive: false });
  bath.add(rhRos);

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
      bathMat: bathMatAnchor,
      soapDish: soapDishAnchor,
      handShower: handShowerAnchor,
      toothbrushHolder: toothbrushAnchor,
      serumBottle: serumBottleAnchor,
      shampooSet: shampooAnchor,
      towelStack: towelStackAnchor,
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
