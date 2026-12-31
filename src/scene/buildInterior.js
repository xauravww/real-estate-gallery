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

function addDiningChair(parent, mats, x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  // Upholstered seat & curved backrest
  addRounded(g, 0.46, 0.07, 0.44, 0.025, mats.fabricTaupe, 0, 0.46, 0);
  addRounded(g, 0.44, 0.34, 0.07, 0.025, mats.fabricTaupe, 0, 0.7, -0.19);
  [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.45, 8), mats.woodDark);
    leg.position.set(lx, 0.225, lz);
    leg.castShadow = true;
    g.add(leg);
  });
  parent.add(g);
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

// Dedicated modular interior architecture & furnishings for both floors.
// Exposes named anchor groups (`livingSofa`, `diningSet`, `masterBed`) so real .glb files
// can auto-replace the procedural placeholders without modifying room geometry.
export function buildInterior(mats) {
  const interior = new THREE.Group();
  interior.name = 'AuraVillaInterior';

  // Subtle dedicated interior materials (cleaned up in dispose())
  const oakFloorMat = new THREE.MeshStandardMaterial({
    color: 0xc2a17d,
    map: mats.woodDeck.map,
    normalMap: mats.woodDeck.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.56,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xeee9e0,
    map: mats.stucco.map,
    roughness: 0.18,
    metalness: 0.04,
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
  // 1. GROUND FLOOR — LIVING LOUNGE, DINING AREA & OPEN KITCHEN ISLAND
  // Bounds: X [-5.94, 5.14], Z [-7.27, -1.25], Floor y = 0.28, Ceiling y = 3.44
  // =========================================================================
  const gfY = 0.28;
  const gfH = 3.3;
  const gfMid = gfY + gfH * 0.5;
  const gf = new THREE.Group();
  gf.name = 'GroundFloorInterior';

  // Warm oak interior flooring (strictly elevated 0.01 above concrete plinth -> zero Z-fighting)
  const gfFloor = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.02, 6.02), oakFloorMat);
  gfFloor.position.set(-0.4, gfY + 0.01, -4.26);
  gfFloor.receiveShadow = true;
  gf.add(gfFloor);

  // Textured interior living backdrop wall
  const livingWall = new THREE.Mesh(new THREE.PlaneGeometry(10.9, gfH - 0.22), mats.interiorLiving);
  livingWall.position.set(-0.4, gfMid, -7.2);
  gf.add(livingWall);

  // ---- Living Lounge (center-left, facing front glass & west TV media wall) ----
  addRounded(gf, 4.3, 0.035, 3.1, 0.015, mats.fabricTaupe, -0.1, gfY + 0.035, -4.05, { cast: false, receive: true });

  // Swappable anchor for `living_sofa.glb` (floor at local y=0)
  const livingSofaAnchor = new THREE.Group();
  livingSofaAnchor.name = 'anchor_livingSofa';
  livingSofaAnchor.position.set(-0.15, gfY + 0.02, -4.65);
  addRounded(livingSofaAnchor, 3.25, 0.4, 1.0, 0.08, mats.fabricLinen, 0, 0.22, -0.15);
  addRounded(livingSofaAnchor, 3.25, 0.48, 0.26, 0.07, mats.fabricLinen, 0, 0.62, -0.52);
  addRounded(livingSofaAnchor, 0.98, 0.4, 1.52, 0.08, mats.fabricLinen, -1.14, 0.22, 0.85);
  addRounded(livingSofaAnchor, 0.46, 0.34, 0.14, 0.04, mats.fabricTeal, 0.85, 0.56, -0.32);
  addRounded(livingSofaAnchor, 0.46, 0.34, 0.14, 0.04, mats.fabricTeal, -0.68, 0.56, -0.32);
  addRounded(livingSofaAnchor, 0.42, 0.3, 0.14, 0.04, mats.fabricTaupe, 1.24, 0.54, -0.3);
  // Draped throw blanket over chaise edge
  addRounded(livingSofaAnchor, 0.55, 0.42, 0.12, 0.03, mats.fabricTeal, -1.14, 0.25, 1.62);
  gf.add(livingSofaAnchor);

  // Sculpted walnut coffee table with ceramic vase & art books
  addRounded(gf, 1.62, 0.085, 0.86, 0.025, mats.woodDark, 0.15, gfY + 0.38, -3.28);
  addBox(gf, 0.08, 0.32, 0.6, mats.bronzeFrame, -0.45, gfY + 0.18, -3.28);
  addBox(gf, 0.08, 0.32, 0.6, mats.bronzeFrame, 0.75, gfY + 0.18, -3.28);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.26, 12), mats.fabricLinen);
  vase.position.set(0.35, gfY + 0.55, -3.28);
  gf.add(vase);
  addBox(gf, 0.34, 0.045, 0.26, bookMats[1], -0.18, gfY + 0.445, -3.24);
  addBox(gf, 0.28, 0.038, 0.22, bookMats[2], -0.18, gfY + 0.486, -3.24);

  // Brass standing arc floor lamp beside sofa
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 14), mats.bronzeFrame);
  lampBase.position.set(1.75, gfY + 0.045, -5.25);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 1.68, 8), mats.brass);
  lampStem.position.set(1.75, gfY + 0.88, -5.25);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 14), mats.interiorCeilingGlow);
  lampShade.position.set(1.75, gfY + 1.72, -5.25);
  gf.add(lampBase, lampStem, lampShade);

  // West Wall Media Console & Flat OLED TV (faces +X into living room)
  addRounded(gf, 0.44, 0.46, 2.35, 0.02, cabinetMat, -5.66, gfY + 0.25, -3.1);
  addBox(gf, 0.05, 0.96, 1.72, mats.bronzeFrame, -5.85, gfY + 1.38, -3.1, { cast: false, receive: false });
  addBox(gf, 0.055, 0.9, 1.66, oledScreenMat, -5.84, gfY + 1.38, -3.1, { cast: false, receive: false });

  // Vertical wood slat divider separating kitchen from living lounge
  for (let i = 0; i < 6; i++) {
    addBox(gf, 0.06, gfH - 0.34, 0.14, mats.woodSlat, -2.35, gfMid, -6.7 + i * 0.24, { cast: false, receive: false });
  }

  // ---- Rear-Left Open Kitchen Island & Cabinets ----
  addRounded(gf, 2.85, 0.92, 0.62, 0.02, cabinetMat, -4.2, gfY + 0.48, -6.82);
  addBox(gf, 2.85, 0.05, 0.66, marbleMat, -4.2, gfY + 0.96, -6.82);
  // Upper matte wall cabinetry
  addRounded(gf, 2.85, 0.72, 0.38, 0.02, wardrobeMat, -4.2, gfY + 2.15, -6.96);
  // Waterfall Marble Kitchen Island
  addRounded(gf, 2.35, 0.9, 0.88, 0.02, cabinetMat, -4.2, gfY + 0.47, -5.25);
  addBox(gf, 2.42, 0.06, 0.96, marbleMat, -4.2, gfY + 0.94, -5.25);
  addBox(gf, 0.07, 0.92, 0.96, marbleMat, -5.38, gfY + 0.48, -5.25);
  addBox(gf, 0.07, 0.92, 0.96, marbleMat, -3.02, gfY + 0.48, -5.25);
  // Brass gooseneck faucet
  addBox(gf, 0.035, 0.36, 0.035, mats.brass, -4.2, gfY + 1.15, -5.25, { cast: false, receive: false });
  addBox(gf, 0.18, 0.035, 0.035, mats.brass, -4.12, gfY + 1.32, -5.25, { cast: false, receive: false });
  [-4.9, -4.2, -3.5].forEach((sx) => addBarStool(gf, mats, sx, gfY + 0.02, -4.6));

  // ---- East Dining Zone (clear of camera at [4.35, 1.92, -1.78]) ----
  const diningAnchor = new THREE.Group();
  diningAnchor.name = 'anchor_diningSet';
  diningAnchor.position.set(2.45, gfY + 0.02, -5.45);
  // Oak dining table
  addRounded(diningAnchor, 1.08, 0.07, 2.15, 0.025, mats.woodDark, 0, 0.74, 0);
  [[-0.38, -0.78], [0.38, -0.78], [-0.38, 0.78], [0.38, 0.78]].forEach(([lx, lz]) => {
    addBox(diningAnchor, 0.065, 0.71, 0.065, mats.bronzeFrame, lx, 0.355, lz);
  });
  addDiningChair(diningAnchor, mats, -0.74, -0.5, Math.PI * 0.5);
  addDiningChair(diningAnchor, mats, -0.74, 0.5, Math.PI * 0.5);
  addDiningChair(diningAnchor, mats, 0.74, -0.5, -Math.PI * 0.5);
  addDiningChair(diningAnchor, mats, 0.74, 0.5, -Math.PI * 0.5);
  // Sculptural centerpiece bowl
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.09, 14), mats.fabricLinen);
  bowl.position.set(0, 0.82, 0);
  diningAnchor.add(bowl);
  gf.add(diningAnchor);

  // Two brass pendant lamps centered over dining table
  [-5.9, -5.0].forEach((pz) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 6), mats.bronzeFrame);
    rod.position.set(2.45, gfY + gfH - 0.72, pz);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.17, 0.24, 14), mats.interiorCeilingGlow);
    shade.position.set(2.45, gfY + gfH - 1.32, pz);
    gf.add(rod, shade);
  });

  // ---- Architectural L-Shaped Staircase + Landing + Glass Lift Shaft (Ground -> Master -> Rooftop) ----
  const stairGroup = new THREE.Group();
  stairGroup.name = 'VillaStairsAndLift';
  // Lower flight: 8 steps (y = 0.28..1.98), mid-landing at y = 2.08, upper flight: 8 steps (y = 2.18..3.98)
  const lowerSteps = 8;
  for (let s = 0; s < lowerSteps; s++) {
    const t = s / (lowerSteps - 1);
    const sy = gfY + 0.14 + t * 1.72;
    const sz = THREE.MathUtils.lerp(-2.2, -4.35, t);
    addRounded(stairGroup, 1.12, 0.16, 0.36, 0.02, mats.woodDark, 4.52, sy, sz);
    // Thin riser backing so stairs feel solid, not floating planks
    addBox(stairGroup, 1.08, sy - gfY, 0.08, mats.bronzeFrame, 4.52, gfY + (sy - gfY) * 0.5, sz - 0.12, {
      cast: false,
      receive: true,
    });
  }
  // Mid-level architectural landing with warm under-lip glow
  addRounded(stairGroup, 1.32, 0.18, 1.12, 0.025, mats.travertine, 4.42, 2.08, -4.85);
  addBox(stairGroup, 1.24, 0.03, 0.06, mats.soffitGlow, 4.42, 1.98, -4.29, { cast: false, receive: false });

  const upperSteps = 8;
  for (let s = 0; s < upperSteps; s++) {
    const t = s / (upperSteps - 1);
    const sy = 2.24 + t * 1.72;
    const sz = THREE.MathUtils.lerp(-5.35, -6.95, t);
    addRounded(stairGroup, 1.12, 0.16, 0.34, 0.02, mats.woodDark, 4.42, sy, sz);
  }
  // Glass & bronze stair balustrade touching roof slab (no top gap)
  addBox(stairGroup, 0.05, 4.92, 4.6, mats.bronzeFrame, 3.92, gfY + 4.38, -4.55);
  const stairGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.55, 4.86), mats.balustradeGlass);
  stairGlass.rotation.y = Math.PI * 0.5;
  stairGlass.position.set(3.92, gfY + 4.38, -4.55);
  stairGroup.add(stairGlass);

  // Top-of-stairs architectural gate (locked visual cue until user presses E)
  const stairGateGroup = new THREE.Group();
  stairGateGroup.name = 'StairTopGate';
  stairGateGroup.position.set(4.42, 3.98, -6.42);
  // Outer bronze doorframe + vertical bars so the gate reads clearly from the stairs
  addBox(stairGateGroup, 0.08, 2.38, 0.08, mats.bronzeFrame, -0.56, 1.19, 0);
  addBox(stairGateGroup, 0.08, 2.38, 0.08, mats.bronzeFrame, 0.56, 1.19, 0);
  addBox(stairGateGroup, 1.2, 0.1, 0.08, mats.bronzeFrame, 0, 2.34, 0);
  addBox(stairGateGroup, 1.2, 0.08, 0.08, mats.bronzeFrame, 0, 0.08, 0);
  for (let b = -4; b <= 4; b++) {
    addBox(stairGateGroup, 0.045, 2.22, 0.05, mats.woodDark, b * 0.12, 1.18, 0.02);
  }
  const gateGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 2.12), mats.glass);
  gateGlass.position.set(0, 1.14, 0.04);
  stairGateGroup.add(gateGlass);
  // Glowing lock bar + handle indicator
  addBox(stairGateGroup, 0.88, 0.05, 0.07, mats.soffitGlow, 0, 1.06, 0.06, { cast: false, receive: false });
  addBox(stairGateGroup, 0.08, 0.22, 0.1, mats.brass, -0.4, 1.06, 0.07, { cast: false, receive: false });
  stairGroup.add(stairGateGroup);

  // Glass Home Elevator / Lift shaft on East corner
  const liftX = 4.45;
  const liftZ = -6.62;
  addBox(stairGroup, 1.25, 0.06, 1.15, mats.bronzeFrame, liftX, gfY + 0.05, liftZ);
  addBox(stairGroup, 1.25, 0.06, 1.15, mats.bronzeFrame, liftX, 3.98 + 0.05, liftZ);
  addBox(stairGroup, 1.25, 0.06, 1.15, mats.bronzeFrame, liftX, 7.62, liftZ);
  [[-0.58, -0.54], [0.58, -0.54], [-0.58, 0.54], [0.58, 0.54]].forEach(([dx, dz]) => {
    addBox(stairGroup, 0.06, 7.35, 0.06, mats.bronzeFrame, liftX + dx, 3.96, liftZ + dz);
  });
  const liftGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 7.2), mats.glass);
  liftGlass.position.set(liftX, 3.96, liftZ + 0.54);
  stairGroup.add(liftGlass);
  addBox(stairGroup, 0.08, 0.16, 0.04, mats.soffitGlow, liftX - 0.62, gfY + 1.25, liftZ + 0.56, { cast: false, receive: false });
  addBox(stairGroup, 0.08, 0.16, 0.04, mats.soffitGlow, liftX - 0.62, 3.98 + 1.25, liftZ + 0.56, { cast: false, receive: false });
  gf.add(stairGroup);

  // Ground floor linear ceiling cove light + kitchen counter + indoor plant
  addBox(gf, 4.8, 0.05, 0.18, mats.interiorCeilingGlow, -0.1, gfY + gfH - 0.18, -3.55, { cast: false, receive: false });

  // Clean NW kitchen counter along back wall (no mid-room foyer walls blocking TV/sofa)
  addRounded(gf, 2.55, 0.88, 0.68, 0.02, mats.woodDark, -4.45, gfY + 0.44, -6.78);
  addBox(gf, 2.6, 0.05, 0.72, mats.travertine, -4.45, gfY + 0.9, -6.78);
  addBox(gf, 0.68, 0.02, 0.48, mats.bronzeFrame, -4.85, gfY + 0.935, -6.78, { cast: false, receive: false });
  addBox(gf, 0.55, 0.02, 0.42, mats.brass, -3.95, gfY + 0.935, -6.78, { cast: false, receive: false });
  addBox(gf, 1.4, 0.18, 0.56, mats.bronzeFrame, -4.45, gfY + 2.35, -6.78);

  // Indoor plants clear of walls & furniture
  addIndoorPlant(gf, mats, -5.45, gfY + 0.02, -1.75, 0.92);
  addIndoorPlant(gf, mats, 4.65, gfY + 0.02, -6.65, 0.85);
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

  const ufFloor = new THREE.Mesh(new THREE.BoxGeometry(9.12, 0.02, 5.0), oakFloorMat);
  ufFloor.position.set(-1.3, ufY + 0.01, -4.58);
  ufFloor.receiveShadow = true;
  uf.add(ufFloor);

  const bedWall = new THREE.Mesh(new THREE.PlaneGeometry(9.2, ufH - 0.25), mats.interiorBedroom);
  bedWall.position.set(-1.3, ufMid, -7.02);
  uf.add(bedWall);

  // Upper-floor landing / lobby partition with doorway opening (separates stairs from bed)
  addBox(uf, 0.14, ufH - 0.16, 1.55, mats.stuccoWarm, 2.05, ufY + (ufH - 0.16) * 0.5, -6.32);
  addBox(uf, 0.14, ufH - 0.16, 1.45, mats.stuccoWarm, 2.05, ufY + (ufH - 0.16) * 0.5, -2.82);

  // Soft rug underneath bed
  addRounded(uf, 3.9, 0.035, 3.1, 0.015, mats.fabricTaupe, -0.25, ufY + 0.035, -5.25, { cast: false, receive: true });

  // Swappable anchor for `master_bed.glb`
  const masterBedAnchor = new THREE.Group();
  masterBedAnchor.name = 'anchor_masterBed';
  masterBedAnchor.position.set(-0.25, ufY + 0.02, -5.5);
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

  // Twin floating bedside tables + warm cylindrical glowing bedside lamps
  [-1.85, 1.35].forEach((bx) => {
    addRounded(uf, 0.54, 0.22, 0.42, 0.02, mats.woodDark, bx, ufY + 0.44, -6.52);
    const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 12), mats.interiorCeilingGlow);
    lShade.position.set(bx, ufY + 0.72, -6.52);
    uf.add(lShade);
  });

  // Floor-to-ceiling matte taupe wardrobe tucked on West-NW wall with vertical brass pulls
  addRounded(uf, 0.58, ufH - 0.38, 2.15, 0.02, wardrobeMat, -5.54, ufY + (ufH - 0.38) * 0.5 + 0.02, -4.65);
  [-5.15, -4.65, -4.15].forEach((wz) => {
    addBox(uf, 0.03, 0.85, 0.02, mats.brass, -5.23, ufY + 1.25, wz, { cast: false, receive: false });
  });

  // Cozy accent reading armchair (tucked SW, leaving Master camera sightline clear)
  const chair = new THREE.Group();
  chair.position.set(-2.35, ufY + 0.02, -3.15);
  chair.rotation.y = 0.65;
  addRounded(chair, 0.76, 0.34, 0.74, 0.06, mats.fabricLinen, 0, 0.28, 0);
  addRounded(chair, 0.76, 0.4, 0.16, 0.05, mats.fabricLinen, 0, 0.56, -0.32);
  addBox(chair, 0.05, 0.14, 0.05, mats.woodDark, -0.28, 0.07, -0.26);
  addBox(chair, 0.05, 0.14, 0.05, mats.woodDark, 0.28, 0.07, -0.26);
  addBox(chair, 0.05, 0.14, 0.05, mats.woodDark, -0.28, 0.07, 0.26);
  addBox(chair, 0.05, 0.14, 0.05, mats.woodDark, 0.28, 0.07, 0.26);
  uf.add(chair);

  // Bedroom ceiling linear glow + clean West Wing deck access
  addBox(uf, 3.8, 0.05, 0.18, mats.interiorCeilingGlow, -0.25, ufY + ufH - 0.2, -4.2, { cast: false, receive: false });

  // Closed architectural stair-down gate flush against East wall opening (solid leaf + mullions + handle)
  const stairDownGate = new THREE.Group();
  stairDownGate.name = 'MasterStairDownGate';
  stairDownGate.position.set(3.26, ufY, -4.65);
  stairDownGate.rotation.y = Math.PI * 0.5;
  addBox(stairDownGate, 0.08, 2.34, 0.08, mats.bronzeFrame, -0.58, 1.17, 0);
  addBox(stairDownGate, 0.08, 2.34, 0.08, mats.bronzeFrame, 0.58, 1.17, 0);
  addBox(stairDownGate, 1.24, 0.09, 0.08, mats.bronzeFrame, 0, 2.3, 0);
  // Solid door leaf + frosted glass panel + transom & horizontal mullions so it reads as a real door
  addBox(stairDownGate, 1.06, 2.16, 0.05, mats.woodDark, 0, 1.12, 0.01);
  const downGateGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.65), mats.glass);
  downGateGlass.position.set(0, 1.24, 0.042);
  stairDownGate.add(downGateGlass);
  [-0.24, 0.24].forEach((mx) => {
    addBox(stairDownGate, 0.035, 1.66, 0.04, mats.bronzeFrame, mx, 1.24, 0.048, { cast: false, receive: false });
  });
  addBox(stairDownGate, 1.04, 0.05, 0.06, mats.bronzeFrame, 0, 1.24, 0.05, { cast: false, receive: false });
  addBox(stairDownGate, 0.88, 0.05, 0.07, mats.soffitGlow, 0, 1.02, 0.055, { cast: false, receive: false });
  addBox(stairDownGate, 0.06, 0.24, 0.11, mats.brass, -0.44, 1.02, 0.075, { cast: false, receive: false });
  uf.add(stairDownGate);

  // Closed roof hatch frame at Roof Access Hatch trigger (x: 1.45, z: -3.45)
  const roofHatchFrame = new THREE.Group();
  roofHatchFrame.name = 'MasterRoofHatchFrame';
  roofHatchFrame.position.set(1.45, ufY + ufH - 0.12, -3.45);
  addBox(roofHatchFrame, 1.25, 0.08, 1.25, mats.bronzeFrame, 0, 0, 0);
  addBox(roofHatchFrame, 1.05, 0.04, 1.05, mats.soffitGlow, 0, -0.04, 0, { cast: false, receive: false });
  uf.add(roofHatchFrame);
  addRounded(uf, 1.65, 0.22, 1.35, 0.02, mats.woodDeck, -4.35, ufY + 0.11, -4.35);
  addIndoorPlant(uf, mats, -3.48, ufY + 0.02, -2.38, 0.78);
  addIndoorPlant(uf, mats, 2.85, ufY + 0.02, -6.55, 0.82);
  interior.add(uf);

  return {
    group: interior,
    anchors: {
      livingSofa: livingSofaAnchor,
      diningSet: diningAnchor,
      masterBed: masterBedAnchor,
    },
    dispose() {
      oakFloorMat.dispose();
      marbleMat.dispose();
      oledScreenMat.dispose();
      cabinetMat.dispose();
      wardrobeMat.dispose();
      bookMats.forEach((m) => m.dispose());
    },
  };
}
