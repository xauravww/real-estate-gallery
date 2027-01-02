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
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Complete photoreal Ground-Floor Attached Rear Powder Room (attached north of Living Room).
// Outer shell bounds: X [-4.40..-2.00], Z [-9.80..-7.27], Floor concrete top y = 0.28, Ceiling y = 3.08.
// Inner room bounds: X [-4.20..-2.20], Z [-9.60..-7.63], Doorway X [-3.62..-2.78], Z [-7.63..-7.25].
// Strictly follows PHOTOREALISM_RULES.md: scanned CC0 PBR, real GLBs (zero extra download bloat),
// contact AO, zero emissive self-glow on walls/ceiling, brushed metals, flush hardware & logical layout.
export function buildPowderRoom(mats) {
  const gfY = 0.28;
  const floorTop = gfY + 0.02; // 0.30
  const roomH = 2.78;
  const midY = floorTop + roomH * 0.5;
  const pr = new THREE.Group();
  pr.name = 'RearPowderRoom';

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
  const loadTex = (url, isColor, rx, ry, ox = 0, oy = 0) => {
    const t = texLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.offset.set(ox, oy);
    t.anisotropy = 4;
    return trackTex(t);
  };

  // Reuse scanned CC0 Poly Haven PBR sets already in public/textures/ (0 KB extra!)
  const floorCol = loadTex('/textures/bath_floor_color.jpg', true, 1.4, 1.4, 0.22, 0.17);
  const floorNor = loadTex('/textures/bath_floor_normal.jpg', false, 1.4, 1.4, 0.22, 0.17);
  const floorRgh = loadTex('/textures/bath_floor_roughness.jpg', false, 1.4, 1.4, 0.22, 0.17);

  const wallCol = loadTex('/textures/bath_wall_color.jpg', true, 1.35, 1.65, 0.34, 0.21);
  const wallNor = loadTex('/textures/bath_wall_normal.jpg', false, 1.35, 1.65, 0.34, 0.21);
  const wallRgh = loadTex('/textures/bath_wall_roughness.jpg', false, 1.35, 1.65, 0.34, 0.21);

  const wallAltCol = loadTex('/textures/bath_wall_color.jpg', true, 1.15, 1.55, 0.62, 0.44);
  const wallAltNor = loadTex('/textures/bath_wall_normal.jpg', false, 1.15, 1.55, 0.62, 0.44);
  const wallAltRgh = loadTex('/textures/bath_wall_roughness.jpg', false, 1.15, 1.55, 0.62, 0.44);

  const ceilCol = loadTex('/textures/ceiling_plaster_color.jpg', true, 1.5, 1.5, 0.19, 0.28);
  const ceilNor = loadTex('/textures/ceiling_plaster_normal.jpg', false, 1.5, 1.5, 0.19, 0.28);
  const ceilRgh = loadTex('/textures/ceiling_plaster_roughness.jpg', false, 1.5, 1.5, 0.19, 0.28);

  const wnCol = loadTex('/textures/walnut_wood_color.jpg', true, 0.9, 1.8, 0.12, 0.08);
  const wnNor = loadTex('/textures/walnut_wood_normal.jpg', false, 0.9, 1.8, 0.12, 0.08);
  const wnRgh = loadTex('/textures/walnut_wood_roughness.jpg', false, 0.9, 1.8, 0.12, 0.08);

  const towelNor = loadTex('/textures/towel_normal.jpg', false, 2.5, 3.0);
  const towelRgh = loadTex('/textures/towel_roughness.jpg', false, 2.5, 3.0);

  const marbleTex = trackTex(
    makeCanvasTex(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#ece6dc';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(130,122,110,0.22)' : 'rgba(176,154,122,0.16)';
        ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
        ctx.beginPath();
        let vx = (i * 53) % w;
        ctx.moveTo(vx, 0);
        for (let s = 1; s <= 10; s++) {
          vx += Math.sin(s + i * 2) * 18 + 6;
          ctx.lineTo(vx, (s / 10) * h);
        }
        ctx.stroke();
      }
    })
  );
  const alabasterTex = trackTex(
    makeCanvasTex(128, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#fff2db');
      g.addColorStop(0.5, '#f4e4c7');
      g.addColorStop(1, '#fff0d6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) {
        ctx.strokeStyle = 'rgba(196,162,118,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, (i * 22) % h);
        ctx.bezierCurveTo(40, (i * 22 + 12) % h, 90, (i * 22 - 12) % h, w, (i * 22 + 6) % h);
        ctx.stroke();
      }
    })
  );
  const haloTex = trackTex(
    makeCanvasTex(128, 192, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 22, w * 0.5, h * 0.5, 92);
      g.addColorStop(0, 'rgba(255,214,154,0.85)');
      g.addColorStop(0.7, 'rgba(255,204,132,0.42)');
      g.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );
  const floorAoTex = trackTex(
    makeCanvasTex(192, 192, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const e = (x0, y0, x1, y1, a) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, `rgba(16,13,10,${a})`);
        g.addColorStop(1, 'rgba(16,13,10,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      };
      e(0, 0, 26, 0, 0.34);
      e(0, 0, 0, 26, 0.36);
      e(w, 0, w - 26, 0, 0.34);
      e(0, h, 0, h - 22, 0.28);
      const sp = (wx, wz, rx, rz, a) => {
        const cx = ((wx + 4.2) / 2.0) * w;
        const cy = ((wz + 9.6) / 1.97) * h;
        const prx = (rx / 2.0) * w;
        const pry = (rz / 1.97) * h;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, pry / prx);
        const g = ctx.createRadialGradient(0, 0, prx * 0.2, 0, 0, prx);
        g.addColorStop(0, `rgba(16,13,10,${a})`);
        g.addColorStop(1, 'rgba(16,13,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, prx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      sp(-3.72, -9.16, 0.42, 0.5, 0.48); // toilet
      sp(-2.52, -8.86, 0.45, 0.62, 0.44); // vanity
      sp(-3.32, -9.32, 0.2, 0.2, 0.36); // bin
    })
  );
  const covAoTex = trackTex(
    makeCanvasTex(64, 64, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(18,15,12,0.34)');
      g.addColorStop(1, 'rgba(18,15,12,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );

  const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8d2c9, map: floorCol, normalMap: floorNor, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: floorRgh, roughness: 0.76, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe3dcd1, map: wallCol, normalMap: wallNor, normalScale: new THREE.Vector2(0.56, 0.56), roughnessMap: wallRgh, roughness: 0.9 }));
  const wallAltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xded6ca, map: wallAltCol, normalMap: wallAltNor, normalScale: new THREE.Vector2(0.54, 0.54), roughnessMap: wallAltRgh, roughness: 0.91 }));
  const ceilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0ece4, map: ceilCol, normalMap: ceilNor, normalScale: new THREE.Vector2(0.65, 0.65), roughnessMap: ceilRgh, roughness: 0.94 }));
  const doorWalnutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x764e32, map: wnCol, normalMap: wnNor, normalScale: new THREE.Vector2(0.88, 0.88), roughnessMap: wnRgh, roughness: 0.54, metalness: 0.03 }));
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: marbleTex, roughness: 0.28, metalness: 0.04, envMapIntensity: 1.15 }));
  const siliconeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.74 }));
  const towelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xefe9df, normalMap: towelNor, normalScale: new THREE.Vector2(0.95, 0.95), roughnessMap: towelRgh, roughness: 1.0, side: THREE.DoubleSide }));
  const alabasterMat = trackMat(new THREE.MeshStandardMaterial({ map: alabasterTex, emissiveMap: alabasterTex, emissive: 0xffc878, emissiveIntensity: 0.78, roughness: 0.42 }));
  const mirrorMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xd1d8df, metalness: 0.96, roughness: 0.03, reflectivity: 1.0, clearcoat: 1.0, envMapIntensity: 1.85 }));
  const switchIvoryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.42, metalness: 0.06 }));
  const porcelainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.14, metalness: 0.04 }));
  // Subtle glossy clear water shimmer material for inside vessel basin + woven dobby towel hem
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xaed4e0,
      roughness: 0.04,
      metalness: 0.06,
      reflectivity: 1.0,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
      envMapIntensity: 1.65,
      depthWrite: false,
    })
  );
  const dobbyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd5cbc0, roughness: 0.95, side: THREE.DoubleSide }));
  const floorAoMat = trackMat(new THREE.MeshBasicMaterial({ map: floorAoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const covAoMat = trackMat(new THREE.MeshBasicMaterial({ map: covAoTex, transparent: true, depthWrite: false }));
  const haloMat = trackMat(new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false }));

  // ---- Structural Shell (exact outer enclosure, zero gap to GF north wall) ----
  addBox(pr, 2.4, 0.28, 2.53, mats.concrete, -3.2, 0.14, -8.535, { cast: false, receive: true });
  addBox(pr, 0.2, 3.0, 2.17, mats.stuccoWarm, -4.3, 1.78, -8.715);
  addBox(pr, 0.2, 3.0, 2.17, mats.stuccoWarm, -2.1, 1.78, -8.715);
  addBox(pr, 2.4, 3.0, 0.2, mats.stuccoWarm, -3.2, 1.78, -9.7);
  addBox(pr, 2.4, 0.2, 2.53, mats.stuccoWarm, -3.2, 3.18, -8.535);

  // Scanned floor tile + contact AO + honed marble doorway threshold
  addBox(pr, 2.0, 0.02, 1.97, floorMat, -3.2, gfY + 0.01, -8.615, { cast: false, receive: true });
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.96), floorAoMat);
  ao.rotation.x = -Math.PI * 0.5;
  ao.position.set(-3.2, floorTop + 0.003, -8.615);
  pr.add(ao);
  addRounded(pr, 0.9, 0.024, 0.26, 0.003, marbleMat, -3.2, gfY + 0.012, -7.5, { cast: false, receive: true });
  addBox(pr, 0.9, 0.025, 0.008, siliconeMat, -3.2, gfY + 0.0125, -7.63, { cast: false, receive: false });

  // Scanned plaster ceiling + recessed bronze downlight + dark-cavity exhaust fan
  addBox(pr, 1.98, 0.02, 1.96, ceilMat, -3.2, 3.07, -8.615, { cast: false, receive: true });
  const dlOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.018, 20), mats.bronzeFrame);
  dlOuter.position.set(-3.2, 3.058, -8.55);
  const dlBaffle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.022, 16), siliconeMat);
  dlBaffle.position.set(-3.2, 3.054, -8.55);
  const dlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 14), mats.soffitGlow);
  dlLens.position.set(-3.2, 3.051, -8.55);
  pr.add(dlOuter, dlBaffle, dlLens);
  // Recessed ceiling exhaust fan grille
  const exh = new THREE.Group();
  exh.position.set(-3.82, 3.056, -8.1);
  addBox(exh, 0.28, 0.016, 0.28, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
  addBox(exh, 0.24, 0.014, 0.24, siliconeMat, 0, -0.002, 0, { cast: false, receive: false });
  for (let i = -2; i <= 2; i++) {
    const slat = addBox(exh, 0.22, 0.01, 0.016, ceilMat, 0, -0.007, i * 0.04, { cast: false, receive: false });
    slat.rotation.x = 0.28;
  }
  pr.add(exh);

  // Scanned stone-plaster walls (north wall w/ 1-2mm wave, shifted orthogonal walls, zero emissive!) + cove AO
  const nGeo = new THREE.PlaneGeometry(1.98, roomH, 14, 8);
  const np = nGeo.attributes.position;
  for (let i = 0; i < np.count; i++) {
    np.setZ(i, Math.sin(np.getX(i) * 2.4 + np.getY(i) * 0.9) * 0.0016 + Math.cos(np.getX(i) * 4.8) * 0.0008);
  }
  nGeo.computeVertexNormals();
  const nWall = new THREE.Mesh(nGeo, wallMat);
  nWall.position.set(-3.2, midY, -9.588);
  nWall.receiveShadow = true;
  pr.add(nWall);

  const wWall = new THREE.Mesh(new THREE.PlaneGeometry(1.96, roomH), wallAltMat);
  wWall.rotation.y = Math.PI * 0.5;
  wWall.position.set(-4.188, midY, -8.615);
  wWall.receiveShadow = true;
  pr.add(wWall);

  const eWall = new THREE.Mesh(new THREE.PlaneGeometry(1.96, roomH), wallAltMat);
  eWall.rotation.y = -Math.PI * 0.5;
  eWall.position.set(-2.212, midY, -8.615);
  eWall.receiveShadow = true;
  pr.add(eWall);

  const addCov = (w, x, z, rotY) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.24), covAoMat);
    m.rotation.y = rotY;
    m.position.set(x, 2.94, z);
    pr.add(m);
  };
  addCov(1.96, -3.2, -9.582, 0);
  addCov(1.94, -4.182, -8.615, Math.PI * 0.5);
  addCov(1.94, -2.218, -8.615, -Math.PI * 0.5);

  // Flush matte-bronze baseboards + silicone bead
  const addBb = (w, d, x, z) => {
    addBox(pr, w, 0.08, d, mats.bronzeFrame, x, floorTop + 0.04, z, { cast: false, receive: true });
    addBox(pr, w, 0.006, d + (d < w ? 0.004 : 0), siliconeMat, x, floorTop + 0.003, z, { cast: false, receive: false });
  };
  addBb(1.98, 0.022, -3.2, -9.576);
  addBb(0.022, 1.94, -4.176, -8.615);
  addBb(0.022, 1.94, -2.224, -8.615);

  // ---- Door Frame, Scanned-Walnut Door Leaf, Butt Hinges, L-Return Lever Handles & Privacy Lock ----
  addBox(pr, 0.07, 2.2, 0.4, mats.bronzeFrame, -3.65, 1.38, -7.45);
  addBox(pr, 0.07, 2.2, 0.4, mats.bronzeFrame, -2.75, 1.38, -7.45);
  addBox(pr, 0.97, 0.08, 0.4, mats.bronzeFrame, -3.2, 2.48, -7.45);
  const leafX = -3.6;
  const leafZ = -8.06;
  addRounded(pr, 0.048, 2.12, 0.86, 0.005, doorWalnutMat, leafX, 1.36, leafZ, { cast: true, receive: true });
  // 3 brushed-brass butt hinges with jamb & leaf plates
  [0.6, 1.36, 2.12].forEach((hy) => {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.088, 12), mats.brass);
    h.position.set(-3.615, hy, -7.638);
    addBox(pr, 0.036, 0.082, 0.008, mats.brass, -3.615, hy, -7.646, { cast: false, receive: false });
    pr.add(h);
  });
  // Flush L-return brushed-brass handles & privacy lock on BOTH sides of door leaf
  const hY = 1.32;
  const hZ = -8.38;
  [1, -1].forEach((side) => {
    const fx = leafX + side * 0.0245;
    const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.009, 16), mats.brass);
    esc.rotation.z = Math.PI * 0.5;
    esc.position.set(fx + side * 0.004, hY, hZ);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.038, 12), mats.brass);
    neck.rotation.z = Math.PI * 0.5;
    neck.position.set(fx + side * 0.025, hY, hZ);
    const lx = fx + side * 0.044;
    addRounded(pr, 0.016, 0.02, 0.125, 0.005, mats.brass, lx, hY, hZ + 0.052, { cast: false, receive: false });
    const lEsc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.009, 14), mats.brass);
    lEsc.rotation.z = Math.PI * 0.5;
    lEsc.position.set(fx + side * 0.004, hY - 0.1, hZ);
    pr.add(esc, neck, lEsc);
    if (side > 0) {
      addRounded(pr, 0.02, 0.034, 0.012, 0.004, mats.bronzeFrame, fx + 0.014, hY - 0.1, hZ, { cast: false, receive: false });
    } else {
      addBox(pr, 0.006, 0.005, 0.022, mats.bronzeFrame, fx - 0.008, hY - 0.1, hZ, { cast: false, receive: false });
    }
  });
  // Flush 2-gang brushed-brass light switch inside doorway latch side
  const sw = new THREE.Group();
  sw.position.set(-2.55, 1.32, -7.65);
  sw.rotation.y = Math.PI;
  addRounded(sw, 0.088, 0.088, 0.012, 0.005, mats.brass, 0, 0, 0, { cast: false, receive: false });
  addBox(sw, 0.074, 0.074, 0.01, switchIvoryMat, 0, 0, 0.003, { cast: false, receive: false });
  [-0.015, 0.015].forEach((rx) => addBox(sw, 0.022, 0.042, 0.01, switchIvoryMat, rx, 0, 0.009, { cast: false, receive: false }));
  pr.add(sw);

  // ---- Real GLB Sanitaryware & Accessories (reuses en-suite bathroom GLBs; toilet only, no tub) ----
  const toiletAnchor = new THREE.Group();
  toiletAnchor.name = 'anchor_powderToilet';
  toiletAnchor.position.set(-3.72, floorTop, -9.16);
  toiletAnchor.userData = { rotY: 0, scale: 1.0 };
  addRounded(toiletAnchor, 0.42, 0.42, 0.62, 0.08, porcelainMat, 0, 0.21, 0);
  pr.add(toiletAnchor);

  // Complete brushed-brass bidet hand spray (shattaf) flush on north wall beside toilet
  // Placed directly on `pr` (origin 0,0,0) so world-space baked lightmap UVs align 1:1.
  const sx = -3.36;
  const wallZ = -9.582;
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.012, 16), mats.brass);
  flange.rotation.x = Math.PI * 0.5;
  flange.position.set(sx, floorTop + 0.44, wallZ);
  const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.052, 14), mats.brass);
  valveBody.rotation.x = Math.PI * 0.5;
  valveBody.position.set(sx, floorTop + 0.44, wallZ + 0.028);
  addRounded(pr, 0.046, 0.012, 0.012, 0.003, mats.brass, sx + 0.022, floorTop + 0.462, wallZ + 0.038, {
    cast: false,
    receive: false,
  });
  addRounded(pr, 0.044, 0.048, 0.052, 0.006, mats.brass, sx, floorTop + 0.66, wallZ + 0.026, {
    cast: false,
    receive: false,
  });
  const gunHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.12, 14), mats.brass);
  gunHandle.position.set(sx, floorTop + 0.66, wallZ + 0.06);
  gunHandle.rotation.x = 0.22;
  const gunHead = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.05, 14), mats.brass);
  gunHead.position.set(sx, floorTop + 0.72, wallZ + 0.078);
  gunHead.rotation.x = Math.PI * 0.42;
  const gunFace = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 14), siliconeMat);
  gunFace.position.set(sx, floorTop + 0.715, wallZ + 0.104);
  gunFace.rotation.x = Math.PI * 0.42;
  const gunTrigger = addBox(pr, 0.01, 0.048, 0.01, mats.bronzeFrame, sx, floorTop + 0.68, wallZ + 0.046, {
    cast: false,
    receive: false,
  });
  gunTrigger.rotation.x = -0.22;
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx, floorTop + 0.43, wallZ + 0.046),
    new THREE.Vector3(sx, floorTop + 0.24, wallZ + 0.09),
    new THREE.Vector3(sx, floorTop + 0.2, wallZ + 0.115),
    new THREE.Vector3(sx, floorTop + 0.38, wallZ + 0.088),
    new THREE.Vector3(sx, floorTop + 0.605, wallZ + 0.05),
  ]);
  pr.add(flange, valveBody, gunHandle, gunHead, gunFace, gunTrigger, new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 24, 0.007, 8, false), mats.bronzeFrame));

  const tpAnchor = new THREE.Group();
  tpAnchor.name = 'anchor_powderTpRoll';
  tpAnchor.position.set(-4.12, floorTop + 0.64, -8.84);
  tpAnchor.userData = { rotY: 0, scale: 1.0 };
  const tpRos = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), mats.brass);
  tpRos.rotation.z = Math.PI * 0.5;
  tpRos.position.set(-4.184, floorTop + 0.64, -8.84);
  const tpStop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 12), mats.brass);
  tpStop.rotation.x = Math.PI * 0.5;
  tpStop.position.set(-4.12, floorTop + 0.64, -8.94);
  pr.add(tpRos, tpStop);
  addBox(pr, 0.068, 0.018, 0.018, mats.brass, -4.152, floorTop + 0.64, -8.84, { cast: false, receive: false });
  addBox(pr, 0.016, 0.016, 0.11, mats.brass, -4.12, floorTop + 0.64, -8.89, { cast: false, receive: false });
  pr.add(tpAnchor);

  const brushAnchor = new THREE.Group();
  brushAnchor.name = 'anchor_powderBrush';
  brushAnchor.position.set(-4.08, floorTop + 0.12, -9.46);
  brushAnchor.userData = { rotY: 0.35, scale: 1.0 };
  pr.add(brushAnchor);

  const binAnchor = new THREE.Group();
  binAnchor.name = 'anchor_powderBin';
  binAnchor.position.set(-3.32, floorTop, -9.32);
  binAnchor.userData = { rotY: -0.24, scale: 0.95 };
  pr.add(binAnchor);

  // Compact floating Italian walnut powder-room vanity (exact ergonomic 0.85m height)
  // All parts attached directly to `pr` (origin 0,0,0) so baked UV1 lightmap matches 1:1!
  const vx = -2.5;
  const vy = floorTop;
  const vz = -8.86;
  // Recessed walnut cabinet box + 2 misaligned soft-close drawer fronts w/ brushed-brass edge pulls
  addRounded(pr, 0.46, 0.46, 0.86, 0.008, doorWalnutMat, vx + 0.03, vy + 0.55, vz, { cast: true, receive: true });
  [-0.215, 0.215].forEach((dz, i) => {
    const df = addRounded(pr, 0.022, 0.4, 0.41, 0.004, doorWalnutMat, vx - 0.205 + (i === 0 ? 0.002 : -0.001), vy + 0.55, vz + dz, {
      cast: false,
      receive: true,
    });
    df.rotation.y = i === 0 ? 0.002 : -0.0018;
    addRounded(pr, 0.016, 0.016, 0.14, 0.004, mats.brass, vx - 0.228, vy + 0.72, vz + dz, { cast: false, receive: false });
  });
  // Warm floating under-vanity LED strip + brushed-chrome P-trap drain siphon
  addBox(pr, 0.02, 0.014, 0.74, mats.soffitGlow, vx + 0.06, vy + 0.314, vz, { cast: false, receive: false });
  const trap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 12), mats.chrome);
  trap.position.set(vx + 0.06, vy + 0.24, vz);
  const trapPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12), mats.chrome);
  trapPipe.rotation.z = Math.PI * 0.5;
  trapPipe.position.set(vx + 0.16, vy + 0.18, vz);
  pr.add(trap, trapPipe);
  // Honed Calacatta marble countertop slab (flush 0.78..0.82 above cabinet)
  addRounded(pr, 0.52, 0.04, 0.9, 0.005, marbleMat, vx + 0.02, vy + 0.8, vz, { cast: true, receive: true });
  // Sculpted double-walled hollow glazed porcelain vessel washbasin (0.82..0.958)
  const bowlProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.145, 0.022),
    new THREE.Vector2(0.176, 0.088),
    new THREE.Vector2(0.182, 0.132),
    new THREE.Vector2(0.17, 0.138),
    new THREE.Vector2(0.158, 0.13),
    new THREE.Vector2(0.146, 0.072),
    new THREE.Vector2(0.105, 0.024),
    new THREE.Vector2(0.026, 0.018),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, 32);
  const bowl = new THREE.Mesh(bowlGeo, porcelainMat);
  bowl.position.set(vx, vy + 0.82, vz);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  // Brushed-brass pop-up drain ring + center cap recessed inside real porcelain floor
  const bDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16), mats.brass);
  bDrain.position.set(vx, vy + 0.838, vz);
  const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 16), mats.bronzeFrame);
  bCap.position.set(vx, vy + 0.844, vz);
  // Subtle translucent wet water sheen resting cleanly in bottom of hollow bowl
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.102, 24), waterMat);
  waterDisc.rotation.x = -Math.PI * 0.5;
  waterDisc.position.set(vx, vy + 0.848, vz);
  pr.add(bowl, bDrain, bCap, waterDisc);
  // Curved brushed-brass wall-mounted gooseneck spout + rosette + mixer handle centered over drain
  // Clear above sculpted vessel bowl rim (0.958) AND clear below raised mirror bottom (1.128)
  const fPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 16), mats.brass);
  fPlate.rotation.z = Math.PI * 0.5;
  fPlate.position.set(vx + 0.282, vy + 1.02, vz);
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(vx + 0.278, vy + 1.02, vz),
    new THREE.Vector3(vx + 0.14, vy + 1.026, vz),
    new THREE.Vector3(vx + 0.055, vy + 1.016, vz),
    new THREE.Vector3(vx + 0.015, vy + 0.992, vz),
  ]);
  const fSpout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 18, 0.0125, 12, false), mats.brass);
  const fAerator = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12), siliconeMat);
  fAerator.position.set(vx + 0.014, vy + 0.985, vz);
  const hPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14), mats.brass);
  hPlate.rotation.z = Math.PI * 0.5;
  hPlate.position.set(vx + 0.282, vy + 1.02, vz - 0.095);
  addRounded(pr, 0.016, 0.068, 0.014, 0.004, mats.brass, vx + 0.256, vy + 1.04, vz - 0.095, { cast: false, receive: false });
  pr.add(fPlate, fSpout, fAerator, hPlate);

  // Honed marble backsplash flush on slab (0.82..0.92) + backlit mirror + brass frame + mounted alabaster sconce
  addBox(pr, 0.018, 0.1, 0.9, marbleMat, -2.222, floorTop + 0.87, -8.86, { cast: false, receive: true });
  const mirMidY = floorTop + 1.6;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.18), haloMat);
  halo.rotation.y = -Math.PI * 0.5;
  halo.position.set(-2.218, mirMidY, -8.86);
  const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.92), mirrorMat);
  mir.rotation.y = -Math.PI * 0.5;
  mir.position.set(-2.232, mirMidY, -8.86);
  addBox(pr, 0.024, 0.024, 0.71, mats.bronzeFrame, -2.228, mirMidY + 0.472, -8.86, { cast: false, receive: false });
  addBox(pr, 0.024, 0.024, 0.71, mats.bronzeFrame, -2.228, mirMidY - 0.472, -8.86, { cast: false, receive: false });
  addBox(pr, 0.024, 0.92, 0.024, mats.bronzeFrame, -2.228, mirMidY, -9.202, { cast: false, receive: false });
  addBox(pr, 0.024, 0.92, 0.024, mats.bronzeFrame, -2.228, mirMidY, -8.518, { cast: false, receive: false });
  // Veined alabaster sconce with flush brushed-brass backplate & top/bottom stand-off arms
  const scZ = -9.32;
  addRounded(pr, 0.014, 0.42, 0.068, 0.004, mats.brass, -2.218, mirMidY, scZ, { cast: false, receive: false });
  addBox(pr, 0.056, 0.018, 0.022, mats.brass, -2.244, mirMidY + 0.18, scZ, { cast: false, receive: false });
  addBox(pr, 0.056, 0.018, 0.022, mats.brass, -2.244, mirMidY - 0.18, scZ, { cast: false, receive: false });
  const scGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 14), alabasterMat);
  scGlass.position.set(-2.27, mirMidY, scZ);
  const scTop = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 14), mats.brass);
  scTop.position.set(-2.27, mirMidY + 0.18, scZ);
  const scBot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 14), mats.brass);
  scBot.position.set(-2.27, mirMidY - 0.18, scZ);
  pr.add(halo, mir, scGlass, scTop, scBot);

  // Soap dispenser & rolled hand towels resting flush on powder room marble top (y = floorTop + 0.82)
  const soapAnchor = new THREE.Group();
  soapAnchor.name = 'anchor_powderSoap';
  soapAnchor.position.set(-2.46, floorTop + 0.82, -8.56);
  soapAnchor.userData = { rotY: -0.25, scale: 0.95 };
  pr.add(soapAnchor);

  const towelsAnchor = new THREE.Group();
  towelsAnchor.name = 'anchor_powderTowels';
  towelsAnchor.position.set(-2.46, floorTop + 0.82, -9.2);
  towelsAnchor.userData = { rotY: Math.PI * 0.5, scale: 0.64 };
  pr.add(towelsAnchor);

  // Brass hand-towel ring + realistic plush folded terry cloth LOOP wrapped over bottom of ring!
  const ringX = -2.255;
  const ringY = floorTop + 1.1;
  const ringZ = -8.28;
  const trRos = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14), mats.brass);
  trRos.rotation.z = Math.PI * 0.5;
  trRos.position.set(-2.222, ringY + 0.08, ringZ);
  const trArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.036, 10), mats.brass);
  trArm.rotation.z = Math.PI * 0.5;
  trArm.position.set(-2.24, ringY + 0.08, ringZ);
  const tRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.008, 12, 24), mats.brass);
  tRing.rotation.y = Math.PI * 0.5;
  tRing.position.set(ringX, ringY, ringZ);

  const dropLen = 0.28;
  const tW = 0.22;
  const htGeo = new THREE.PlaneGeometry(tW, dropLen * 2 + 0.06, 18, 24);
  const htp = htGeo.attributes.position;
  for (let i = 0; i < htp.count; i++) {
    const u = htp.getX(i); // width along Z
    const v = htp.getY(i); // -dropLen..0 (front), 0..+dropLen (back)
    const normU = u / (tW * 0.5);
    const dist = Math.abs(v);
    const flare = Math.min(1, dist / dropLen);
    // Natural tight pinch gathering through the brass ring, fuller pleated drape below!
    const pinch = 0.42 + flare * 0.62;
    const wave =
      Math.sin(normU * Math.PI * 2.5 + 0.35) * 0.012 * (0.35 + flare * 0.9) +
      Math.sin(normU * Math.PI * 5.0) * 0.004 * flare;
    let lx;
    let ly;
    if (dist < 0.03) {
      const a = (v / 0.03) * (Math.PI * 0.5);
      ly = Math.cos(a) * 0.016;
      lx = -Math.sin(a) * 0.016;
    } else {
      const drop = dist - 0.03;
      ly = -drop;
      lx = (v < 0 ? -0.017 : 0.017) + wave * (v < 0 ? -1 : 0.55);
    }
    htp.setXYZ(i, lx, ly, u * pinch);
  }
  htGeo.computeVertexNormals();
  const htMesh = new THREE.Mesh(htGeo, towelMat);
  htMesh.position.set(ringX, ringY - 0.068, ringZ);
  htMesh.castShadow = true;
  htMesh.receiveShadow = true;
  // Conforming woven dobby border accent strip near front bottom hem
  const hHemY = -dropLen + 0.065;
  const hHemGeo = new THREE.PlaneGeometry(tW * 0.96, 0.022, 16, 1);
  const hhp = hHemGeo.attributes.position;
  for (let i = 0; i < hhp.count; i++) {
    const u = hhp.getX(i);
    const hy = hhp.getY(i);
    const normU = u / (tW * 0.5);
    const flare = Math.min(1, Math.abs(hHemY + hy) / dropLen);
    const wave = Math.sin(normU * Math.PI * 2.5 + 0.35) * 0.012 * (0.35 + flare * 0.9);
    hhp.setXYZ(i, -0.02 - wave, hHemY + hy, u * (0.42 + flare * 0.62));
  }
  hHemGeo.computeVertexNormals();
  const hHem = new THREE.Mesh(hHemGeo, dobbyMat);
  hHem.position.set(ringX, ringY - 0.068, ringZ);
  pr.add(trRos, trArm, tRing, htMesh, hHem);

  return {
    group: pr,
    anchors: {
      bathToilet: [toiletAnchor],
      soapDispenser: [soapAnchor],
      tpRoll: [tpAnchor],
      toiletBrush: [brushAnchor],
      bathBin: [binAnchor],
      bathTowelsRolled: [towelsAnchor],
    },
    dispose() {
      maps.forEach((t) => t.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}
