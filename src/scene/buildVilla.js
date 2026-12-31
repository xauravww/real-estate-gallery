import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

  // Outer frame + projecting aluminum drip sill
  addBox(group, width, frameT, frameD, mats.bronzeFrame, 0, height * 0.5 - frameT * 0.5, 0);
  addBox(group, width, frameT, frameD, mats.bronzeFrame, 0, -height * 0.5 + frameT * 0.5, 0);
  addBox(group, width + 0.08, 0.04, frameD + 0.09, mats.bronzeFrame, 0, -height * 0.5 + 0.02, 0.03);
  addBox(group, frameT, height, frameD, mats.bronzeFrame, -width * 0.5 + frameT * 0.5, 0, 0);
  addBox(group, frameT, height, frameD, mats.bronzeFrame, width * 0.5 - frameT * 0.5, 0, 0);

  // Overlapping sliding door tracks & mullions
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
      // Slim door pull handle on middle track
      if (i === Math.floor(panes / 2)) {
        addBox(group, 0.025, 0.42, 0.035, mats.brass, mx + 0.09, -0.15, 0.075, { cast: false, receive: false });
      }
    }
  }

  // Draped sheer linen curtains tucked neatly inside left & right reveals
  if (curtains) {
    const curH = height - frameT * 2 - 0.06;
    [-1, 1].forEach((side) => {
      const baseX = side * (innerW * 0.5 - 0.48);
      for (let f = 0; f < 4; f++) {
        const fold = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.085, curH, 8, 1, true),
          mats.sheerCurtain
        );
        fold.position.set(baseX + (f - 1.5) * 0.13, 0, -0.16 + (f % 2) * 0.04);
        group.add(fold);
      }
    });
  }

  parent.add(group);
  return group;
}

// Recessed matte-black ceiling baffle downlight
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

// Minimalist indoor potted plant visible behind floor-to-ceiling glazing
function addIndoorPlant(parent, mats, x, y, z) {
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

  // ---- 1. Ground Plinth with subtle beveled stone lip (X: -6.5..6.2, Z: -8.2..-0.6) ----
  addRounded(villa, 12.7, 0.28, 7.6, 0.03, mats.concrete, -0.15, 0.14, -4.4, { cast: false, receive: true });
  // Floating architectural entry steps with recessed warm step glow strip
  addRounded(villa, 3.6, 0.14, 1.05, 0.02, mats.travertine, -4.4, 0.07, -0.075, { cast: true, receive: true });
  addBox(villa, 3.4, 0.03, 0.06, mats.soffitGlow, -4.4, 0.135, 0.42, { cast: false, receive: false });

  // ---- 2. Ground Floor Shell (y = 0.28..3.58) ----
  const gfY = 0.28;
  const gfH = 3.3;
  const gfMid = gfY + gfH * 0.5;

  addBox(villa, 11.8, gfH, 0.36, mats.stucco, -0.4, gfMid, -7.45);
  addBox(villa, 0.36, gfH, 6.4, mats.stucco, -6.12, gfMid, -4.25);
  addBox(villa, 0.36, gfH, 6.4, mats.stucco, 5.32, gfMid, -4.25);
  addBox(villa, 11.1, 0.14, 6.0, mats.interiorWall, -0.4, gfY + gfH - 0.07, -4.25, { cast: false, receive: false });

  // Travertine-clad front piers (rich luxury contrast against smooth lime plaster!)
  addRounded(villa, 1.02, gfH, 0.44, 0.025, mats.travertine, -5.8, gfMid, -1.04);
  addRounded(villa, 0.92, gfH, 0.44, 0.025, mats.travertine, -3.95, gfMid, -1.04);
  addRounded(villa, 0.88, gfH, 0.44, 0.025, mats.travertine, 5.05, gfMid, -1.04);
  addBox(villa, 11.8, 0.38, 0.44, mats.stucco, -0.4, gfY + gfH - 0.19, -1.04);

  // Tall Walnut Pivot Entrance Door with slim bronze jamb & vertical brass pull handle
  addBox(villa, 1.06, 2.88, 0.12, mats.woodDark, -4.85, gfY + 1.44, -1.16);
  // Subtle horizontal brass inlay lines on pivot door
  [0.8, 1.5, 2.2].forEach((hy) => {
    addBox(villa, 1.02, 0.015, 0.13, mats.brass, -4.85, gfY + hy, -1.16, { cast: false, receive: false });
  });
  addBox(villa, 0.035, 1.35, 0.06, mats.brass, -4.5, gfY + 1.36, -1.05);
  addBox(villa, 1.24, 0.12, 0.22, mats.bronzeFrame, -4.85, gfY + 2.94, -1.1);

  // Architectural Up/Down Wall Sconce beside entry door
  addBox(villa, 0.1, 0.42, 0.1, mats.bronzeFrame, -3.95, gfY + 1.98, -0.8);
  addBox(villa, 0.09, 0.05, 0.08, mats.soffitGlow, -3.95, gfY + 2.2, -0.8, { cast: false, receive: false });
  addBox(villa, 0.09, 0.05, 0.08, mats.soffitGlow, -3.95, gfY + 1.76, -0.8, { cast: false, receive: false });

  // Recessed Front Floor-to-Ceiling Sliding Glass Curtain Wall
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

  // East Wing Side Glass Opening (faces poolside)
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

  // ---- 2b. Ground Floor Interior (Textured Living Backdrop + Rounded Furniture + Pendant Lamps) ----
  const interior = new THREE.Group();
  const livingWall = new THREE.Mesh(new THREE.PlaneGeometry(10.9, gfH - 0.22), mats.interiorLiving);
  livingWall.position.set(-0.4, gfMid, -7.2);
  interior.add(livingWall);

  // Woven area rug
  addRounded(interior, 4.5, 0.04, 3.0, 0.015, mats.fabricTaupe, 0.35, gfY + 0.02, -3.9, { cast: false, receive: true });
  // Plush rounded L-shaped linen sofa
  addRounded(interior, 3.25, 0.4, 1.0, 0.08, mats.fabricLinen, 0.12, gfY + 0.24, -4.8);
  addRounded(interior, 3.25, 0.46, 0.26, 0.07, mats.fabricLinen, 0.12, gfY + 0.62, -5.18);
  addRounded(interior, 1.0, 0.4, 1.5, 0.08, mats.fabricLinen, -1.0, gfY + 0.24, -3.8);
  addRounded(interior, 0.46, 0.34, 0.14, 0.04, mats.fabricTeal, 0.92, gfY + 0.57, -4.96);
  addRounded(interior, 0.46, 0.34, 0.14, 0.04, mats.fabricTeal, -0.64, gfY + 0.57, -4.96);

  // Rounded walnut coffee table + subtle decor tray
  addRounded(interior, 1.65, 0.09, 0.85, 0.025, mats.woodDark, 0.55, gfY + 0.36, -3.45);
  addBox(interior, 0.08, 0.32, 0.62, mats.bronzeFrame, -0.1, gfY + 0.16, -3.45);
  addBox(interior, 0.08, 0.32, 0.62, mats.bronzeFrame, 1.2, gfY + 0.16, -3.45);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.24, 10), mats.fabricLinen);
  vase.position.set(0.45, gfY + 0.52, -3.45);
  interior.add(vase);

  // Glowing linear ceiling light + 2 brass pendant lamps over side console
  addBox(interior, 4.8, 0.05, 0.18, mats.interiorCeilingGlow, 0.35, gfY + gfH - 0.18, -3.55, { cast: false, receive: false });
  [2.85, 3.55].forEach((px) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), mats.bronzeFrame);
    rod.position.set(px, gfY + gfH - 0.62, -3.4);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.22, 12), mats.interiorCeilingGlow);
    shade.position.set(px, gfY + gfH - 1.08, -3.4);
    interior.add(rod, shade);
  });

  // Indoor architectural potted plant visible through glass wall
  addIndoorPlant(interior, mats, -3.15, gfY, -2.55);
  villa.add(interior);

  // ---- 3. West Covered Car Porch (H-beam steel columns with base plates + travertine rear wall) ----
  [[-12.15, -1.25], [-12.15, -6.5]].forEach(([cx, cz]) => {
    addBox(villa, 0.22, gfH + 0.26, 0.22, mats.bronzeFrame, cx, (gfH + 0.26) * 0.5, cz);
    addBox(villa, 0.38, 0.08, 0.38, mats.bronzeFrame, cx, 0.04, cz);
  });
  addRounded(villa, 6.2, gfH, 0.32, 0.025, mats.travertine, -9.2, gfMid, -6.65);

  // ---- 4. Bold Beveled Cantilevered Mid-Slab & Balcony (y = 3.58..3.98) ----
  addRounded(villa, 20.0, 0.4, 9.6, 0.045, mats.concrete, -2.8, 3.78, -3.2, { cast: true, receive: true });
  addBox(villa, 20.04, 0.09, 0.07, mats.bronzeFrame, -2.8, 3.63, 1.61, { cast: false, receive: false });
  // Subtle linear LED cove strip hidden along overhang front underside
  addBox(villa, 18.6, 0.03, 0.05, mats.soffitGlow, -2.8, 3.57, 1.46, { cast: false, receive: false });
  // Warm oiled teak soffit ceiling underneath overhang
  addBox(villa, 14.0, 0.05, 2.55, mats.woodDeck, -2.2, 3.56, 0.25, { cast: false, receive: false });

  [-6.8, -4.4, -2.0, 0.4, 2.8, 5.2].forEach((lx) => {
    addDownlight(villa, mats, lx, 3.535, 0.45);
  });

  // ---- 5. Frameless Glass Balcony Balustrade with Brass Spigot Clamps ----
  const balY = 3.98;
  const balH = 1.0;
  addBox(villa, 18.8, 0.06, 0.1, mats.bronzeFrame, -2.4, balY + 0.03, 1.48);
  addBox(villa, 18.8, 0.04, 0.065, mats.bronzeFrame, -2.4, balY + balH, 1.48);
  for (let sx = -11.4; sx <= 6.6; sx += 2.25) {
    addBox(villa, 0.06, 0.16, 0.12, mats.brass, sx, balY + 0.1, 1.48, { cast: false, receive: false });
  }
  const fBalGlass = new THREE.Mesh(new THREE.PlaneGeometry(18.7, balH - 0.08), mats.balustradeGlass);
  fBalGlass.position.set(-2.4, balY + 0.52, 1.48);
  villa.add(fBalGlass);

  addBox(villa, 0.1, 0.06, 9.2, mats.bronzeFrame, 7.05, balY + 0.03, -3.1);
  addBox(villa, 0.065, 0.04, 9.2, mats.bronzeFrame, 7.05, balY + balH, -3.1);
  const eBalGlass = new THREE.Mesh(new THREE.PlaneGeometry(9.1, balH - 0.08), mats.balustradeGlass);
  eBalGlass.position.set(7.05, balY + 0.52, -3.1);
  eBalGlass.rotation.y = Math.PI * 0.5;
  villa.add(eBalGlass);

  // ---- 6. Upper Floor Volumes (y = 3.98..7.22) ----
  const ufY = 3.98;
  const ufH = 3.24;
  const ufMid = ufY + ufH * 0.5;

  addBox(villa, 7.8, ufH, 0.34, mats.stucco, -0.3, ufMid, -7.25);
  addBox(villa, 0.34, ufH, 5.6, mats.stucco, 3.44, ufMid, -4.6);
  addBox(villa, 0.34, ufH, 5.6, mats.stucco, -4.04, ufMid, -4.6);
  addBox(villa, 7.8, 0.38, 0.4, mats.stucco, -0.3, ufY + ufH - 0.19, -1.9);
  addRounded(villa, 1.12, ufH, 0.4, 0.025, mats.stuccoWarm, -3.6, ufMid, -1.9);
  addRounded(villa, 0.88, ufH, 0.4, 0.025, mats.stuccoWarm, 3.18, ufMid, -1.9);

  // Upper Floor Bedroom Interior (textured backdrop + plush bed + glowing ceiling cove)
  const bedWall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, ufH - 0.25), mats.interiorBedroom);
  bedWall.position.set(-0.3, ufMid, -7.02);
  villa.add(bedWall);
  addBox(villa, 7.2, 0.12, 5.2, mats.interiorWall, -0.3, ufY + ufH - 0.12, -4.55, { cast: false, receive: false });
  addRounded(villa, 2.35, 0.32, 2.25, 0.05, mats.woodDark, -0.2, ufY + 0.16, -5.5);
  addRounded(villa, 2.18, 0.28, 2.04, 0.08, mats.fabricLinen, -0.2, ufY + 0.45, -5.55);
  addRounded(villa, 2.48, 1.08, 0.16, 0.06, mats.fabricTaupe, -0.2, ufY + 0.66, -6.58);
  addBox(villa, 3.6, 0.05, 0.18, mats.interiorCeilingGlow, -0.2, ufY + ufH - 0.2, -4.15, { cast: false, receive: false });

  addGlassWall(villa, {
    x: -0.15,
    y: ufY + 1.43,
    z: -1.98,
    width: 5.8,
    height: 2.86,
    panes: 3,
    mats,
    curtains: true,
  });

  // Dramatic Projecting West Teak Wood-Slat Box
  const slatBox = new THREE.Group();
  addRounded(slatBox, 4.9, ufH + 0.08, 6.4, 0.03, mats.woodDark, -6.7, ufMid + 0.04, -3.7);
  addGlassWall(slatBox, {
    x: -6.7,
    y: ufY + 1.5,
    z: -0.52,
    width: 3.1,
    height: 2.55,
    panes: 2,
    mats,
    curtains: true,
  });
  for (let i = 0; i < 19; i++) {
    const lz = -6.72 + i * 0.34;
    addBox(slatBox, 0.075, ufH + 0.1, 0.16, mats.woodSlat, -9.24, ufMid + 0.04, lz);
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
  // Minimal terrace lounge chair + planter visible on upper terrace
  addRounded(perg, 0.85, 0.34, 0.85, 0.06, mats.fabricLinen, 5.1, ufY + 0.18, -1.9);
  addRounded(perg, 0.85, 0.38, 0.18, 0.05, mats.fabricLinen, 5.1, ufY + 0.5, -2.25);
  addIndoorPlant(perg, mats, 6.1, ufY, -4.2);
  villa.add(perg);

  // ---- 8. Beveled Flat Cantilevered Roof Slab + Framed Solar Array + Skylight ----
  addRounded(villa, 15.2, 0.38, 8.2, 0.045, mats.concrete, -2.6, 7.41, -3.7);
  addBox(villa, 15.24, 0.085, 8.24, mats.bronzeFrame, -2.6, 7.58, -3.7, { cast: false, receive: false });

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const px = -4.2 + col * 1.85;
      const pz = -5.5 + row * 1.5;
      const frame = addBox(villa, 1.62, 0.04, 1.12, mats.bronzeFrame, px, 7.75, pz);
      frame.rotation.x = 0.22;
      const panel = addBox(villa, 1.54, 0.03, 1.04, mats.solarPanel, px, 7.78, pz);
      panel.rotation.x = 0.22;
    }
  }
  addBox(villa, 2.24, 0.16, 1.64, mats.bronzeFrame, 1.6, 7.66, -4.1);
  const skyPane = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.36), mats.glass);
  skyPane.rotation.x = -Math.PI * 0.5;
  skyPane.position.set(1.6, 7.75, -4.1);
  villa.add(skyPane);

  return villa;
}
