import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildInterior } from './buildInterior.js';
import { buildBathroom } from './buildBathroom.js';
import { buildBalcony } from './buildBalcony.js';
import { buildRooftop } from './buildRooftop.js';
import { ROOF_STAIR } from './walkCollision.js';

function addBox(parent, w, h, d, mat, x, y, z, { cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function addRounded(parent, w, h, d, r, mat, x, y, z, { cast = true, receive = true, segs = 2 } = {}) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segs, r), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

// Recessed architectural sliding glass wall with dark-anodized mullions, drip sill,
// double-track offset & optional interior sheer linen curtains for real residential depth.
function addGlassWall(parent, { x, y, z, width, height, panes, mats, rotY = 0, curtains = true }) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const frameT = 0.085;
  const frameD = 0.16;

  addBox(group, width, frameT, frameD, mats.bronzeFrame, 0, height * 0.5 - frameT * 0.5, 0);
  addBox(group, width, frameT, frameD, mats.bronzeFrame, 0, -height * 0.5 + frameT * 0.5, 0);
  addBox(group, width + 0.08, 0.04, frameD + 0.09, mats.bronzeFrame, 0, -height * 0.5 + 0.02, 0.03);
  addBox(group, frameT, height, frameD, mats.bronzeFrame, -width * 0.5 + frameT * 0.5, 0, 0);
  addBox(group, frameT, height, frameD, mats.bronzeFrame, width * 0.5 - frameT * 0.5, 0, 0);

  const innerW = width - frameT * 2;
  const paneW = innerW / panes;
  for (let i = 0; i < panes; i++) {
    const px = -innerW * 0.5 + paneW * (i + 0.5);
    const trackZ = i % 2 === 0 ? 0.022 : -0.022;
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(paneW + 0.02, height - frameT * 2),
      mats.glass
    );
    pane.position.set(px, 0, trackZ);
    group.add(pane);

    if (i > 0) {
      const mx = -innerW * 0.5 + paneW * i;
      addBox(group, 0.062, height - frameT * 2, frameD * 0.85, mats.bronzeFrame, mx, 0, 0);
      if (i === Math.floor(panes / 2)) {
        addBox(group, 0.025, 0.42, 0.035, mats.brass, mx + 0.09, -0.15, 0.075, { cast: false, receive: false });
      }
    }
  }

  if (curtains) {
    const curH = height - frameT * 2 - 0.04;
    const panelW = 0.78;
    // Matte-bronze ceiling curtain track spanning the full glass wall
    addBox(group, innerW - 0.04, 0.032, 0.042, mats.bronzeFrame, 0, curH * 0.5 + 0.016, -0.11, {
      cast: false,
      receive: false,
    });
    // Sculpted S-wave pleated sheer linen panels flanking each side
    [-1, 1].forEach((side) => {
      const geo = new THREE.PlaneGeometry(panelW, curH, 28, 18);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const u = (vx + panelW * 0.5) / panelW; // 0..1 across curtain width
        const v = (curH * 0.5 - vy) / curH; // 0 at top track -> 1 at floor hem
        const fullness = 0.55 + v * 0.55; // tighter pinch at top gliders, fuller drape near floor
        const wave =
          Math.sin(u * Math.PI * 10 + (side < 0 ? 0.3 : 1.1)) * 0.055 * fullness +
          Math.sin(u * Math.PI * 20) * 0.012 * v;
        const flare = side * v * v * 0.045; // subtle natural gravity splay toward wall edge
        pos.setX(i, vx + flare);
        pos.setZ(i, wave);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mats.sheerCurtain);
      const baseX = side * (innerW * 0.5 - panelW * 0.5 - 0.06);
      mesh.position.set(baseX, -0.01, -0.11);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      group.add(mesh);
    });
  }

  parent.add(group);
  return group;
}

function addDownlight(parent, mats, x, y, z) {
  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.04, 14),
    mats.bronzeFrame
  );
  bezel.position.set(x, y, z);
  const bulb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.046, 12),
    mats.soffitGlow
  );
  bulb.position.set(x, y - 0.008, z);
  parent.add(bezel, bulb);
}

function addTerracePlant(parent, mats, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 12), mats.concreteDark);
  pot.position.y = 0.21;
  g.add(pot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.0, 6), mats.trunk);
  stem.position.y = 0.82;
  g.add(stem);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), mats.leafCard);
    card.position.set(Math.cos(a) * 0.16, 1.25 + (i % 2) * 0.24, Math.sin(a) * 0.16);
    card.rotation.set(-0.2 + (i % 3) * 0.15, a, 0.2);
    g.add(card);
  }
  parent.add(g);
}

export function buildVilla(mats) {
  const villa = new THREE.Group();
  villa.name = 'AuraVilla';

  // ---- 1. Ground Plinth (top y = 0.28, stops cleanly at carport & deck) ----
  addRounded(villa, 12.7, 0.28, 7.6, 0.03, mats.concrete, -0.15, 0.14, -4.4, { cast: false, receive: true });
  addRounded(villa, 3.6, 0.14, 1.05, 0.02, mats.travertine, -4.4, 0.07, -0.075, { cast: true, receive: true });
  addBox(villa, 3.4, 0.03, 0.06, mats.soffitGlow, -4.4, 0.135, 0.42, { cast: false, receive: false });

  // ---- 2. Ground Floor Structural Shell (y = 0.28..3.58) ----
  const gfY = 0.28;
  const gfH = 3.3;
  const gfMid = gfY + gfH * 0.5;

  // North wall with a real doorway opening into the rear powder room (x = -3.65..-2.75)
  addBox(villa, 2.65, gfH, 0.36, mats.stucco, -4.975, gfMid, -7.45);
  addBox(villa, 8.25, gfH, 0.36, mats.stucco, 1.375, gfMid, -7.45);
  addBox(villa, 0.9, 1.1, 0.36, mats.stucco, -3.2, 3.03, -7.45);
  addBox(villa, 0.36, gfH, 6.4, mats.stucco, -6.12, gfMid, -4.25);
  // East wall split around a real floor-to-ceiling window (z = -4.8..-1.7)
  addBox(villa, 0.36, gfH, 2.65, mats.stucco, 5.32, gfMid, -6.125);
  addBox(villa, 0.36, gfH, 0.65, mats.stucco, 5.32, gfMid, -1.375);
  addBox(villa, 0.36, 0.38, 3.1, mats.stucco, 5.32, 3.39, -3.25);
  addBox(villa, 11.1, 0.14, 6.0, mats.interiorWall, -0.4, gfY + gfH - 0.07, -4.25, { cast: false, receive: false });

  addRounded(villa, 1.02, gfH, 0.44, 0.025, mats.travertine, -5.8, gfMid, -1.04);
  addRounded(villa, 0.92, gfH, 0.44, 0.025, mats.travertine, -3.95, gfMid, -1.04);
  addRounded(villa, 0.88, gfH, 0.44, 0.025, mats.travertine, 5.05, gfMid, -1.04);
  addBox(villa, 11.8, 0.38, 0.44, mats.stucco, -0.4, gfY + gfH - 0.19, -1.04);

  // Tall Walnut Pivot Entrance Door
  addBox(villa, 0.86, 2.88, 0.12, mats.woodDark, -4.85, gfY + 1.44, -1.16);
  [0.8, 1.5, 2.2].forEach((hy) => {
    addBox(villa, 0.82, 0.015, 0.13, mats.brass, -4.85, gfY + hy, -1.16, { cast: false, receive: false });
  });
  addBox(villa, 0.035, 1.35, 0.06, mats.brass, -4.5, gfY + 1.36, -1.05);
  addBox(villa, 1.24, 0.12, 0.22, mats.bronzeFrame, -4.85, gfY + 2.94, -1.1);

  // Architectural Up/Down Wall Sconce
  addBox(villa, 0.1, 0.42, 0.1, mats.bronzeFrame, -3.95, gfY + 1.98, -0.8);
  addBox(villa, 0.09, 0.05, 0.08, mats.soffitGlow, -3.95, gfY + 2.2, -0.8, { cast: false, receive: false });
  addBox(villa, 0.09, 0.05, 0.08, mats.soffitGlow, -3.95, gfY + 1.76, -0.8, { cast: false, receive: false });

  // Smart Video Doorbell mounted beside the pivot entrance door (handle side, below wall sconce)
  const doorbell = new THREE.Group();
  doorbell.name = 'FrontDoorbell';
  doorbell.position.set(-3.95, gfY + 1.24, -0.8);
  addRounded(doorbell, 0.095, 0.19, 0.042, 0.012, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: false });
  const dbLens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12), mats.carGlass);
  dbLens.rotation.x = Math.PI * 0.5;
  dbLens.position.set(0, 0.05, 0.02);
  const dbHalo = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16), mats.soffitGlow);
  dbHalo.rotation.x = Math.PI * 0.5;
  dbHalo.position.set(0, -0.04, 0.02);
  const dbBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16), mats.brass);
  dbBtn.rotation.x = Math.PI * 0.5;
  dbBtn.position.set(0, -0.04, 0.023);
  doorbell.add(dbLens, dbHalo, dbBtn);
  villa.add(doorbell);

  addGlassWall(villa, {
    x: 0.56,
    y: gfY + 1.46,
    z: -1.18,
    width: 8.12,
    height: 2.92,
    panes: 4,
    mats,
    curtains: true,
  });

  addGlassWall(villa, {
    x: 5.26,
    y: gfY + 1.46,
    z: -3.25,
    width: 3.1,
    height: 2.92,
    panes: 2,
    mats,
    rotY: Math.PI * 0.5,
    curtains: false,
  });

  // ---- 3. West Covered Car Porch ----
  [[-12.15, -1.25], [-12.15, -6.5]].forEach(([cx, cz]) => {
    addBox(villa, 0.22, gfH + 0.26, 0.22, mats.bronzeFrame, cx, (gfH + 0.26) * 0.5, cz);
    addBox(villa, 0.38, 0.08, 0.38, mats.bronzeFrame, cx, 0.04, cz);
  });
  addRounded(villa, 6.2, gfH, 0.32, 0.025, mats.travertine, -9.2, gfMid, -6.65);

  // ---- 4. Bold Beveled Cantilevered Mid-Slab & Balcony ----
  addRounded(villa, 20.0, 0.4, 9.6, 0.045, mats.concrete, -2.8, 3.78, -3.2, { cast: true, receive: true });
  addBox(villa, 20.04, 0.09, 0.07, mats.bronzeFrame, -2.8, 3.63, 1.61, { cast: false, receive: false });
  addBox(villa, 18.6, 0.03, 0.05, mats.soffitGlow, -2.8, 3.57, 1.46, { cast: false, receive: false });
  addBox(villa, 14.0, 0.05, 2.55, mats.woodDeck, -2.2, 3.56, 0.25, { cast: false, receive: false });

  [-6.8, -4.4, -2.0, 0.4, 2.8, 5.2].forEach((lx) => {
    addDownlight(villa, mats, lx, 3.535, 0.45);
  });

  // ---- 5. Frameless 4-Sided Glass Balcony Balustrade (front, back, east & west edges) ----
  const balY = 3.98;
  const balH = 1.0;
  const bMinX = -12.65;
  const bMaxX = 7.05;
  const bMinZ = -7.85;
  const bMaxZ = 1.48;
  const bW = bMaxX - bMinX;
  const bD = bMaxZ - bMinZ;
  const bCx = (bMinX + bMaxX) * 0.5;
  const bCz = (bMinZ + bMaxZ) * 0.5;

  // Corner posts joining all 4 sides cleanly
  [[bMinX, bMaxZ], [bMaxX, bMaxZ], [bMaxX, bMinZ], [bMinX, bMinZ]].forEach(([px, pz]) => {
    addBox(villa, 0.075, balH + 0.02, 0.075, mats.bronzeFrame, px, balY + balH * 0.5, pz);
  });

  // South (front) & North (back) rails, brass base clamps & glass
  [bMaxZ, bMinZ].forEach((bz) => {
    addBox(villa, bW, 0.06, 0.1, mats.bronzeFrame, bCx, balY + 0.03, bz);
    addBox(villa, bW, 0.04, 0.065, mats.bronzeFrame, bCx, balY + balH, bz);
    for (let sx = bMinX + 1.1; sx <= bMaxX - 1.0; sx += 2.25) {
      addBox(villa, 0.06, 0.16, 0.12, mats.brass, sx, balY + 0.1, bz, { cast: false, receive: false });
    }
    const gPane = new THREE.Mesh(new THREE.PlaneGeometry(bW - 0.08, balH - 0.08), mats.balustradeGlass);
    gPane.position.set(bCx, balY + 0.52, bz);
    villa.add(gPane);
  });

  // East & West rails, brass base clamps & glass
  [bMaxX, bMinX].forEach((bx) => {
    addBox(villa, 0.1, 0.06, bD, mats.bronzeFrame, bx, balY + 0.03, bCz);
    addBox(villa, 0.065, 0.04, bD, mats.bronzeFrame, bx, balY + balH, bCz);
    for (let sz = bMinZ + 1.2; sz <= bMaxZ - 1.0; sz += 2.3) {
      addBox(villa, 0.12, 0.16, 0.06, mats.brass, bx, balY + 0.1, sz, { cast: false, receive: false });
    }
    const gPane = new THREE.Mesh(new THREE.PlaneGeometry(bD - 0.08, balH - 0.08), mats.balustradeGlass);
    gPane.position.set(bx, balY + 0.52, bCz);
    gPane.rotation.y = Math.PI * 0.5;
    villa.add(gPane);
  });

  // ---- 6. Upper Floor Structural Shell (y = 3.98..7.22, extended West for spacious Master Suite) ----
  const ufY = 3.98;
  const ufH = 3.24;
  const ufMid = ufY + ufH * 0.5;

  // Butt-jointed upper walls & ceiling slabs so zero coplanar faces overlap near the East wall / balcony corner
  addBox(villa, 7.86, ufH, 0.34, mats.stucco, -0.32, ufMid, -7.25);
  addBox(villa, 0.34, ufH, 4.98, mats.stucco, 3.44, ufMid, -4.59);
  // South header beam stops cleanly at the SE corner pillar's west face (x = 2.74) — zero Z-fighting
  addBox(villa, 6.88, 0.38, 0.4, mats.stucco, -0.7, ufY + ufH - 0.19, -1.9);
  addRounded(villa, 0.88, ufH, 0.4, 0.025, mats.stuccoWarm, 3.18, ufMid, -1.9);
  // Ceiling split around the Master -> Rooftop hanging stair opening, strictly inside inner wall faces
  const ceilY = ufY + ufH - 0.12;
  const open = ROOF_STAIR.opening;
  addBox(villa, open.minX - -4.14, 0.12, 4.94, mats.interiorWall, (-4.14 + open.minX) * 0.5, ceilY, -4.6, { cast: false, receive: false });
  addBox(villa, 3.26 - open.maxX, 0.12, 4.94, mats.interiorWall, (open.maxX + 3.26) * 0.5, ceilY, -4.6, { cast: false, receive: false });
  addBox(villa, open.maxX - open.minX, 0.12, open.minZ - -7.07, mats.interiorWall, (open.minX + open.maxX) * 0.5, ceilY, (-7.07 + open.minZ) * 0.5, { cast: false, receive: false });
  addBox(villa, open.maxX - open.minX, 0.12, -2.13 - open.maxZ, mats.interiorWall, (open.minX + open.maxX) * 0.5, ceilY, (open.maxZ + -2.13) * 0.5, { cast: false, receive: false });

  addGlassWall(villa, {
    x: -0.7,
    y: ufY + 1.43,
    z: -1.98,
    width: 6.88,
    height: 2.86,
    panes: 4,
    mats,
    curtains: true,
  });

  // Dramatic Projecting West Teak Wood-Slat Box — now a real hollow en-suite bathroom wing
  const slatBox = new THREE.Group();
  slatBox.name = 'WestWingSlatBox';
  const sbX0 = -9.15;
  const sbX1 = -4.14;
  const sbZ0 = -6.9;
  const sbZ1 = -0.5;
  const sbCx = (sbX0 + sbX1) / 2;
  const sbCz = (sbZ0 + sbZ1) / 2;
  const sbW = sbX1 - sbX0;
  const sbD = sbZ1 - sbZ0;
  const sbTop = ufY + ufH + 0.08;
  const sbH = sbTop - ufY;
  const sbT = 0.22;
  // Roof + floor edge
  addBox(slatBox, sbW, sbT, sbD, mats.woodDark, sbCx, sbTop - sbT / 2, sbCz);
  // West + north exterior walls
  addBox(slatBox, sbT, sbH, sbD, mats.woodDark, sbX0 + sbT / 2, ufY + sbH / 2, sbCz);
  addBox(slatBox, sbW, sbH, sbT, mats.woodDark, sbCx, ufY + sbH / 2, sbZ0 + sbT / 2);
  // South wall with an actual window opening (x = -8.25..-5.15, y = ufY+0.225..ufY+2.775)
  addBox(slatBox, 0.9, sbH, sbT, mats.woodDark, -8.7, ufY + sbH / 2, sbZ1 - sbT / 2);
  addBox(slatBox, 1.01, sbH, sbT, mats.woodDark, -4.645, ufY + sbH / 2, sbZ1 - sbT / 2);
  addBox(slatBox, 3.1, 0.225, sbT, mats.woodDark, -6.7, ufY + 0.1125, sbZ1 - sbT / 2);
  addBox(slatBox, 3.1, sbTop - (ufY + 2.775), sbT, mats.woodDark, -6.7, (ufY + 2.775 + sbTop) / 2, sbZ1 - sbT / 2);
  // Solid NW corner return closure sealing the gap between Master North stucco wall (z=-7.42..-7.08)
  // and the West bathroom slat-box north wall (z=-6.90) — zero gap, zero interior fixture overlap
  addBox(slatBox, 0.28, sbH, 0.74, mats.stucco, -4.22, ufY + sbH / 2, -7.05);
  addBox(slatBox, 0.045, sbH + 0.01, 0.045, mats.bronzeFrame, -4.345, ufY + sbH / 2, -7.405, { cast: false, receive: false });
  // East wall shared with the master suite, split around a real 0.9m bathroom doorway (z = -4.15..-3.25)
  addBox(slatBox, sbT, sbH, 2.75, mats.woodDark, sbX1 - sbT / 2, ufY + sbH / 2, -5.525);
  addBox(slatBox, sbT, sbH, 2.75, mats.woodDark, sbX1 - sbT / 2, ufY + sbH / 2, -1.875);
  addBox(slatBox, sbT, sbH - 2.2, 0.9, mats.woodDark, sbX1 - sbT / 2, ufY + 2.2 + (sbH - 2.2) / 2, -3.7);
  // Real architectural en-suite bathroom door frame, architraves, hinges, inner/outer lever handles & privacy lock
  const bathDoor = new THREE.Group();
  bathDoor.name = 'EnSuiteBathroomDoor';
  const djX = sbX1 - sbT / 2; // -4.25 center of shared wall
  // Wrap casing strictly proud of BOTH bedroom wood wall (-4.14) and bathroom tile lining (-4.39)
  // and butt-joint side jambs cleanly beneath the header -> zero coplanar Z-fighting anywhere
  const casingW = sbT + 0.09; // x = -4.405..-4.095 (1.5 cm proud of tile, 4.5 cm proud of wood)
  addBox(bathDoor, casingW, 2.165, 0.068, mats.bronzeFrame, djX, ufY + 1.0825, -4.15);
  addBox(bathDoor, casingW, 2.165, 0.068, mats.bronzeFrame, djX, ufY + 1.0825, -3.25);
  addBox(bathDoor, casingW, 0.07, 0.968, mats.bronzeFrame, djX, ufY + 2.2, -3.7);
  // Subtle recessed brass strike plate on the latch jamb (z = -3.288)
  addBox(bathDoor, 0.04, 0.14, 0.01, mats.brass, djX, ufY + 1.04, -3.288, { cast: false, receive: false });

  // Open walnut door leaf (hinged at north jamb, swung cleanly inward into the bathroom so walkway stays open)
  // Real scanned CC0 Poly Haven walnut veneer matching the Master Bedroom joinery
  const doorTexLoader = new THREE.TextureLoader();
  const doorWalnutMaps = [];
  const loadDoorWalnut = (url, isColor) => {
    const t = doorTexLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.85, 1.9);
    t.offset.set(0.18, 0.05);
    t.anisotropy = 4;
    doorWalnutMaps.push(t);
    return t;
  };
  const doorWalnutMat = new THREE.MeshStandardMaterial({
    color: 0x7a5236,
    map: loadDoorWalnut('/textures/walnut_wood_color.jpg', true),
    normalMap: loadDoorWalnut('/textures/walnut_wood_normal.jpg', false),
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: loadDoorWalnut('/textures/walnut_wood_roughness.jpg', false),
    roughness: 0.54,
    metalness: 0.03,
  });
  const doorStopRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1d1c1a,
    roughness: 0.86,
    metalness: 0.0,
  });
  const leafX = -4.8;
  const leafZ = -4.19;
  addRounded(bathDoor, 0.84, 2.13, 0.048, 0.005, doorWalnutMat, leafX, ufY + 1.08, leafZ, { cast: true, receive: true });
  // Vertical slim matte-bronze decorative door inlay lines on both faces
  [-0.025, 0.025].forEach((fz) => {
    addBox(bathDoor, 0.012, 1.92, 0.006, mats.bronzeFrame, leafX + 0.28, ufY + 1.08, leafZ + fz, { cast: false, receive: false });
    addBox(bathDoor, 0.012, 1.92, 0.006, mats.bronzeFrame, leafX - 0.14, ufY + 1.08, leafZ + fz, { cast: false, receive: false });
  });
  // 3 brushed-brass butt hinges connecting door leaf to north jamb
  [0.32, 1.08, 1.84].forEach((hy) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.088, 10), mats.brass);
    hinge.position.set(-4.395, ufY + hy, -4.165);
    bathDoor.add(hinge);
  });
  // Free-edge recessed brass mortise lock faceplate & latch bolt
  addBox(bathDoor, 0.008, 0.2, 0.024, mats.brass, leafX - 0.422, ufY + 1.04, leafZ, { cast: false, receive: false });
  addBox(bathDoor, 0.016, 0.028, 0.014, mats.brass, leafX - 0.43, ufY + 1.06, leafZ, { cast: false, receive: false });

  // Outer (bedroom-facing +Z side) & inner (bathroom-facing -Z side) lever handles + privacy lock rosettes
  const hX = leafX - 0.31; // near latch edge
  const hY = ufY + 1.04;
  const lockY = ufY + 0.94;
  [1, -1].forEach((side) => {
    const faceZ = leafZ + side * 0.026;
    // Lever handle rosette + spindle neck + sleek horizontal brushed-brass lever bar
    const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 14), mats.brass);
    esc.rotation.x = Math.PI * 0.5;
    esc.position.set(hX, hY, faceZ);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.042, 10), mats.brass);
    neck.rotation.x = Math.PI * 0.5;
    neck.position.set(hX, hY, faceZ + side * 0.022);
    const lever = addRounded(bathDoor, 0.125, 0.02, 0.016, 0.005, mats.brass, hX + 0.052, hY, faceZ + side * 0.044, {
      cast: false,
      receive: false,
    });
    // Privacy lock escutcheon: inside (-1) has vertical thumb-turn knob; outside (+1) has emergency coin slot
    const lockEsc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 14), mats.brass);
    lockEsc.rotation.x = Math.PI * 0.5;
    lockEsc.position.set(hX, lockY, faceZ);
    bathDoor.add(esc, neck, lever, lockEsc);
    if (side < 0) {
      // Inner privacy deadbolt thumb-turn bar
      addBox(bathDoor, 0.012, 0.036, 0.02, mats.bronzeFrame, hX, lockY, faceZ - 0.012, { cast: false, receive: false });
    } else {
      // Outer emergency coin-release slot (horizontal dark line)
      addBox(bathDoor, 0.022, 0.006, 0.008, mats.bronzeFrame, hX, lockY, faceZ + 0.007, { cast: false, receive: false });
    }
  });
  // Small matte-brass floor doorstop with black rubber bumper ring on the bathroom tile behind the open leaf
  const dStop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.042, 12), mats.brass);
  dStop.position.set(-5.08, ufY + 0.041, -4.24);
  const dBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 12), doorStopRubberMat);
  dBumper.position.set(-5.08, ufY + 0.048, -4.24);
  bathDoor.add(dStop, dBumper);
  slatBox.add(bathDoor);
  // South glass window onto the balcony
  addGlassWall(slatBox, {
    x: -6.7,
    y: ufY + 1.5,
    z: -0.61,
    width: 3.1,
    height: 2.55,
    panes: 2,
    mats,
    curtains: true,
  });
  for (let i = 0; i < 19; i++) {
    addBox(slatBox, 0.075, ufH + 0.1, 0.16, mats.woodSlat, -9.24, ufMid + 0.04, -6.72 + i * 0.34);
  }
  for (let i = 0; i < 5; i++) {
    addBox(slatBox, 0.095, ufH + 0.1, 0.16, mats.woodSlat, -9.12 + i * 0.22, ufMid + 0.04, -0.45);
    addBox(slatBox, 0.095, ufH + 0.1, 0.16, mats.woodSlat, -5.1 + i * 0.22, ufMid + 0.04, -0.45);
  }
  addBox(slatBox, 4.5, 0.045, 0.12, mats.soffitGlow, -6.7, ufY + ufH - 0.15, -0.35, { cast: false, receive: false });
  villa.add(slatBox);

  // ---- 7. East Terrace Timber Pergola ----
  const perg = new THREE.Group();
  addBox(perg, 0.16, ufH, 0.16, mats.bronzeFrame, 6.85, ufMid, 1.0);
  addBox(perg, 0.16, ufH, 0.16, mats.bronzeFrame, 6.85, ufMid, -5.1);
  addBox(perg, 0.18, 0.22, 6.3, mats.bronzeFrame, 6.85, ufY + ufH - 0.08, -2.05);
  addBox(perg, 3.6, 0.22, 0.18, mats.bronzeFrame, 5.15, ufY + ufH - 0.08, 1.0);
  addBox(perg, 3.6, 0.22, 0.18, mats.bronzeFrame, 5.15, ufY + ufH - 0.08, -5.1);
  for (let i = 0; i < 16; i++) {
    addBox(perg, 3.35, 0.13, 0.085, mats.woodSlat, 5.12, ufY + ufH - 0.06, -4.8 + i * 0.37);
  }
  villa.add(perg);

  // Resort balcony & east pergola terrace decking, planters, string lights, lanterns & patio sofa anchors
  const balcony = buildBalcony(mats);
  villa.add(balcony.group);

  // ---- 8. Beveled Flat Cantilevered Roof Slab (cut out for hanging stair) + Solar Array + Skylight ----
  const rMinX = -10.2;
  const rMaxX = 5.0;
  const rMinZ = -7.8;
  const rMaxZ = 0.4;
  const rMidY = 7.41;
  const rH = 0.38;
  addBox(villa, open.minX - rMinX, rH, rMaxZ - rMinZ, mats.concrete, (rMinX + open.minX) * 0.5, rMidY, (rMinZ + rMaxZ) * 0.5);
  addBox(villa, rMaxX - open.maxX, rH, rMaxZ - rMinZ, mats.concrete, (open.maxX + rMaxX) * 0.5, rMidY, (rMinZ + rMaxZ) * 0.5);
  addBox(villa, open.maxX - open.minX, rH, open.minZ - rMinZ, mats.concrete, (open.minX + open.maxX) * 0.5, rMidY, (rMinZ + open.minZ) * 0.5);
  addBox(villa, open.maxX - open.minX, rH, rMaxZ - open.maxZ, mats.concrete, (open.minX + open.maxX) * 0.5, rMidY, (open.maxZ + rMaxZ) * 0.5);
  // Crisp outer perimeter fascia strips (replaces full solid cap so the stair cutout stays open)
  addBox(villa, 15.28, 0.095, 0.09, mats.bronzeFrame, -2.6, 7.57, rMinZ, { cast: false, receive: false });
  addBox(villa, 15.28, 0.095, 0.09, mats.bronzeFrame, -2.6, 7.57, rMaxZ, { cast: false, receive: false });
  addBox(villa, 0.09, 0.095, 8.28, mats.bronzeFrame, rMinX, 7.57, -3.7, { cast: false, receive: false });
  addBox(villa, 0.09, 0.095, 8.28, mats.bronzeFrame, rMaxX, 7.57, -3.7, { cast: false, receive: false });
  // Low rooftop parapet guard rail — full outer width/depth so all 4 corners close miter-tight with zero slits
  addBox(villa, 15.18, 0.42, 0.08, mats.bronzeFrame, -2.6, 7.82, 0.35);
  addBox(villa, 15.18, 0.42, 0.08, mats.bronzeFrame, -2.6, 7.82, -7.75);
  addBox(villa, 0.08, 0.42, 8.18, mats.bronzeFrame, -10.15, 7.82, -3.7);
  addBox(villa, 0.08, 0.42, 8.18, mats.bronzeFrame, 4.95, 7.82, -3.7);

  // Skylight & realistic monocrystalline solar array are mounted in buildRooftop.js
  const rooftop = buildRooftop(mats);
  villa.add(rooftop.group);

  // ---- 8b. Architectural Hanging Stair (Master Suite -> Rooftop) ----
  const roofStair = new THREE.Group();
  roofStair.name = 'MasterToRooftopHangingStair';
  const oW = open.maxX - open.minX;
  const oD = open.maxZ - open.minZ;
  const oCx = (open.minX + open.maxX) * 0.5;
  const oCz = (open.minZ + open.maxZ) * 0.5;
  const shaftH = 7.6 - 7.04;
  const shaftMidY = 7.04 + shaftH * 0.5;

  // Matte-bronze steel collar lining the raw slab opening + recessed warm glow lip
  addBox(roofStair, oW + 0.06, shaftH + 0.02, 0.06, mats.bronzeFrame, oCx, shaftMidY, open.minZ + 0.02);
  addBox(roofStair, oW + 0.06, shaftH + 0.02, 0.06, mats.bronzeFrame, oCx, shaftMidY, open.maxZ - 0.02);
  addBox(roofStair, 0.06, shaftH + 0.02, oD + 0.06, mats.bronzeFrame, open.minX + 0.02, shaftMidY, oCz);
  addBox(roofStair, 0.06, shaftH + 0.02, oD + 0.06, mats.bronzeFrame, open.maxX - 0.02, shaftMidY, oCz);
  addBox(roofStair, oW - 0.06, 0.022, 0.032, mats.soffitGlow, oCx, 7.06, open.minZ + 0.06, { cast: false, receive: false });
  addBox(roofStair, oW - 0.06, 0.022, 0.032, mats.soffitGlow, oCx, 7.06, open.maxZ - 0.06, { cast: false, receive: false });

  // Floating walnut treads suspended by slim brushed-steel tension rods & brass couplers
  // (subtle individual walnut tint variance per tread so no two treads read identically!)
  const treadMats = [0.92, 0.98, 1.04].map((mul) => {
    const m = mats.woodDark.clone();
    m.color.multiplyScalar(mul);
    return m;
  });
  const riseStep = (ROOF_STAIR.roofY - ROOF_STAIR.floorY) / ROOF_STAIR.risers;
  const rodZs = [ROOF_STAIR.centerZ - ROOF_STAIR.treadWidthZ * 0.46, ROOF_STAIR.centerZ + ROOF_STAIR.treadWidthZ * 0.46];
  for (let i = 0; i < ROOF_STAIR.treadCount; i++) {
    const tx = ROOF_STAIR.firstTreadX + i * ROOF_STAIR.stepRun;
    const topY = ROOF_STAIR.floorY + riseStep * (i + 1);
    const midY = topY - ROOF_STAIR.treadThickness * 0.5;
    addRounded(
      roofStair,
      ROOF_STAIR.treadDepth,
      ROOF_STAIR.treadThickness,
      ROOF_STAIR.treadWidthZ,
      0.012,
      treadMats[i % treadMats.length],
      tx,
      midY,
      ROOF_STAIR.centerZ
    );
    // Warm recessed under-tread LED strip
    addBox(
      roofStair,
      0.018,
      0.01,
      ROOF_STAIR.treadWidthZ - 0.14,
      mats.soffitGlow,
      tx - ROOF_STAIR.treadDepth * 0.4,
      topY - ROOF_STAIR.treadThickness - 0.004,
      ROOF_STAIR.centerZ,
      { cast: false, receive: false }
    );
    // Vertical steel suspension rods + brass hardware on alternating treads + bottom/top
    const addRods = i === 0 || i === ROOF_STAIR.treadCount - 1 || i % 2 === 0;
    if (addRods) {
      const anchorY = tx < open.minX + 0.04 ? 7.06 : 7.58;
      const rodH = anchorY - midY;
      rodZs.forEach((rz) => {
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.011, 0.011, rodH, 8),
          mats.bronzeFrame
        );
        rod.position.set(tx, midY + rodH * 0.5, rz);
        rod.castShadow = true;
        roofStair.add(rod);
        // Brass tread clamp coupler
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.032, 10),
          mats.brass
        );
        cap.position.set(tx, topY + 0.012, rz);
        roofStair.add(cap);
        // Small ceiling/beam rosette
        const rosette = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10),
          mats.bronzeFrame
        );
        rosette.position.set(tx, anchorY - 0.005, rz);
        roofStair.add(rosette);
      });
    }
  }

  // Minimal sloped bronze handrails anchored cleanly into vertical steel end-posts at the roof exit
  const railStart = new THREE.Vector3(ROOF_STAIR.firstTreadX - 0.06, ROOF_STAIR.floorY + riseStep + 0.9, 0);
  const railEnd = new THREE.Vector3(open.maxX - 0.04, 7.6 + 0.98, 0);
  const railVec = new THREE.Vector3().subVectors(railEnd, railStart);
  const railLen = railVec.length();
  const railAngle = Math.atan2(railVec.y, railVec.x);
  const railMid = new THREE.Vector3().addVectors(railStart, railEnd).multiplyScalar(0.5);
  rodZs.forEach((rz) => {
    const rail = addBox(roofStair, railLen, 0.038, 0.042, mats.bronzeFrame, railMid.x, railMid.y, rz, { cast: false, receive: false });
    rail.rotation.z = railAngle;
    // Vertical termination post meeting the roof deck collar & top rail (no floating bar)
    addBox(roofStair, 0.045, 0.98, 0.045, mats.bronzeFrame, railEnd.x, 7.6 + 0.49, rz);
  });

  // Rooftop frameless glass balustrade around North, South & West sides of the opening (East open)
  const rgY = 7.6;
  const rgH = 0.98;
  // Posts at the 4 corners + midpoint posts on north/south
  [[open.minX, open.minZ], [open.maxX, open.minZ], [open.minX, open.maxZ], [open.maxX, open.maxZ], [oCx, open.minZ], [oCx, open.maxZ]].forEach(([px, pz]) => {
    addBox(roofStair, 0.05, rgH, 0.05, mats.bronzeFrame, px, rgY + rgH * 0.5, pz);
  });
  // Top handrails
  addBox(roofStair, oW + 0.05, 0.045, 0.06, mats.bronzeFrame, oCx, rgY + rgH, open.minZ);
  addBox(roofStair, oW + 0.05, 0.045, 0.06, mats.bronzeFrame, oCx, rgY + rgH, open.maxZ);
  addBox(roofStair, 0.06, 0.045, oD + 0.05, mats.bronzeFrame, open.minX, rgY + rgH, oCz);
  // Glass infill panels
  const gNorth = new THREE.Mesh(new THREE.PlaneGeometry(oW - 0.06, rgH - 0.08), mats.balustradeGlass);
  gNorth.position.set(oCx, rgY + rgH * 0.5, open.minZ);
  const gSouth = new THREE.Mesh(new THREE.PlaneGeometry(oW - 0.06, rgH - 0.08), mats.balustradeGlass);
  gSouth.position.set(oCx, rgY + rgH * 0.5, open.maxZ);
  const gWest = new THREE.Mesh(new THREE.PlaneGeometry(oD - 0.06, rgH - 0.08), mats.balustradeGlass);
  gWest.position.set(open.minX, rgY + rgH * 0.5, oCz);
  gWest.rotation.y = Math.PI * 0.5;
  roofStair.add(gNorth, gSouth, gWest);

  villa.add(roofStair);

  // ---- 9. Modular Ground & Upper Interiors (swappable anchors for .glb furniture) ----
  const interior = buildInterior(mats);
  villa.add(interior.group);

  // ---- 9. West Wing En-Suite Bath (complete luxury spa finishing + swappable GLB anchors) ----
  const bathroom = buildBathroom(mats);
  villa.add(bathroom.group);

  // ---- 10. Ground-Floor Rear Powder Room (real hollow room with interior doorway) ----
  const gfPowderAnnex = new THREE.Group();
  gfPowderAnnex.name = 'RearPowderRoom';
  addBox(gfPowderAnnex, 2.4, 0.28, 2.53, mats.concrete, -3.2, 0.14, -8.535, { cast: false, receive: true });
  addBox(gfPowderAnnex, 2.0, 0.02, 1.97, mats.travertine, -3.2, 0.29, -8.615, { cast: false, receive: true });
  addBox(gfPowderAnnex, 0.2, 3.0, 2.17, mats.stuccoWarm, -4.3, 1.78, -8.715);
  addBox(gfPowderAnnex, 0.2, 3.0, 2.17, mats.stuccoWarm, -2.1, 1.78, -8.715);
  addBox(gfPowderAnnex, 2.4, 3.0, 0.2, mats.stuccoWarm, -3.2, 1.78, -9.7);
  addBox(gfPowderAnnex, 2.4, 0.2, 2.53, mats.stuccoWarm, -3.2, 3.18, -8.535);
  addBox(gfPowderAnnex, 0.07, 2.2, 0.4, mats.bronzeFrame, -3.65, 1.38, -7.45);
  addBox(gfPowderAnnex, 0.07, 2.2, 0.4, mats.bronzeFrame, -2.75, 1.38, -7.45);
  addBox(gfPowderAnnex, 0.97, 0.08, 0.4, mats.bronzeFrame, -3.2, 2.48, -7.45);
  // Door leaf hinged cleanly at the west jamb, swung inward into the powder room (clear of living room & slat screen)
  addBox(gfPowderAnnex, 0.05, 2.12, 0.86, mats.woodDark, -3.62, 1.34, -7.99);
  addBox(gfPowderAnnex, 0.09, 0.28, 0.05, mats.brass, -3.59, 1.22, -8.32, { cast: false, receive: false });
  addRounded(gfPowderAnnex, 0.44, 0.42, 0.62, 0.08, mats.fabricLinen, -3.75, 0.49, -9.2);
  addBox(gfPowderAnnex, 0.42, 0.36, 0.18, mats.fabricLinen, -3.75, 0.83, -9.49);
  addRounded(gfPowderAnnex, 0.46, 0.76, 0.85, 0.02, mats.woodDark, -2.44, 0.66, -9.0);
  addBox(gfPowderAnnex, 0.5, 0.05, 0.9, mats.travertine, -2.44, 1.06, -9.0, { cast: false, receive: false });
  addBox(gfPowderAnnex, 0.03, 0.72, 0.65, mats.glass, -2.21, 1.48, -9.0, { cast: false, receive: false });
  addBox(gfPowderAnnex, 0.03, 0.24, 0.03, mats.brass, -2.25, 1.2, -9.0, { cast: false, receive: false });
  addBox(gfPowderAnnex, 0.12, 0.03, 0.03, mats.brass, -2.32, 1.31, -9.0, { cast: false, receive: false });
  villa.add(gfPowderAnnex);

  return {
    group: villa,
    anchors: {
      ...interior.anchors,
      ...bathroom.anchors,
      ...balcony.anchors,
      ...rooftop.anchors,
      planterBlack: [...(balcony.anchors.planterBlack || []), ...(rooftop.anchors.planterBlack || [])],
      planterWhite: [...(balcony.anchors.planterWhite || []), ...(rooftop.anchors.planterWhite || [])],
      pottedPalm: [...(balcony.anchors.pottedPalm || []), ...(rooftop.anchors.pottedPalm || [])],
    },
    dispose() {
      doorWalnutMaps.forEach((t) => t.dispose());
      doorWalnutMat.dispose();
      doorStopRubberMat.dispose();
      interior.dispose();
      bathroom.dispose();
      balcony.dispose();
      rooftop.dispose();
    },
  };
}
