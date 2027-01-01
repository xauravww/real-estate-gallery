import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildInterior } from './buildInterior.js';
import { buildBathroom } from './buildBathroom.js';
import { buildBalcony } from './buildBalcony.js';
import { buildRooftop } from './buildRooftop.js';
import { buildPowderRoom } from './buildPowderRoom.js';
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

// Architectural glass clamp spigot: beveled bronze deck flange, 4 anchor bolts,
// split brushed-brass clamping jaws hugging BOTH sides of glass, EPDM black rubber gaskets & side tension screws.
function addGlassSpigot(parent, mats, rubberMat, x, baseY, z, rotY = 0) {
  const sp = new THREE.Group();
  sp.position.set(x, baseY, z);
  sp.rotation.y = rotY;
  // Base deck plate + 4 corner hex anchor bolts flush on slab/rail
  addRounded(sp, 0.11, 0.016, 0.118, 0.004, mats.bronzeFrame, 0, 0.008, 0, { cast: false, receive: true });
  [[-0.04, -0.044], [0.04, -0.044], [-0.04, 0.044], [0.04, 0.044]].forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 6), mats.brass);
    bolt.position.set(bx, 0.018, bz);
    sp.add(bolt);
  });
  // Solid lower stem rising cleanly up to the glass clamping slot
  addRounded(sp, 0.056, 0.056, 0.068, 0.006, mats.brass, 0, 0.044, 0, { cast: false, receive: true });
  // Front & rear clamping jaws hugging glass pane (pane sits at local z = 0)
  [-0.022, 0.022].forEach((jz) => {
    addRounded(sp, 0.056, 0.095, 0.024, 0.004, mats.brass, 0, 0.115, jz, { cast: false, receive: true });
    // Black EPDM rubber cushioning gasket pad between brass jaw & glass face
    addBox(sp, 0.052, 0.088, 0.005, rubberMat, 0, 0.115, jz * 0.42, { cast: false, receive: false });
  });
  // Two side hex tension clamp bolts on the inner jaw face
  [-0.016, 0.016].forEach((sx) => {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.012, 6), mats.bronzeFrame);
    screw.rotation.x = Math.PI * 0.5;
    screw.position.set(sx, 0.115, -0.036);
    sp.add(screw);
  });
  parent.add(sp);
}

// Recessed architectural sliding glass wall with dark-anodized mullions, drip sill,
// double-track offset & optional layered sheer + woven linen pleated drapes with real gliders.
function addGlassWall(parent, { x, y, z, width, height, panes, mats, rotY = 0, curtains = true, curtainMats = null, handleAnchors = null, operable = false }) {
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

  // Operable 4-pane slider: the middle two panes + their shared meeting stile (with the real
  // door handle, escutcheon & keyhole) ride on ONE sliding leaf that racks sideways along the
  // outer track. Every child keeps its absolute local coords, so sliding = leaf.position.x.
  const leafIdxA = 1;
  const leafIdxB = 2;
  const leafMullionIndex = 2;
  const leaf = operable && panes === 4 ? new THREE.Group() : null;
  if (leaf) {
    leaf.name = 'SlidingLeaf';
    group.add(leaf);
  }
  const paneParent = (i) => (leaf && (i === leafIdxA || i === leafIdxB) ? leaf : group);

  for (let i = 0; i < panes; i++) {
    const px = -innerW * 0.5 + paneW * (i + 0.5);
    const trackZ = i % 2 === 0 ? 0.022 : -0.022;
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(paneW + 0.02, height - frameT * 2),
      mats.glass
    );
    pane.position.set(px, 0, trackZ);
    paneParent(i).add(pane);

    if (i > 0) {
      const mx = -innerW * 0.5 + paneW * i;
      const mullD = frameD * 0.85; // 0.136m (faces at ±0.068)
      const mullParent = leaf && i === leafMullionIndex ? leaf : group;
      addBox(mullParent, 0.062, height - frameT * 2, mullD, mats.bronzeFrame, mx, 0, 0);
      if (i === Math.floor(panes / 2)) {
        // Real CC0 `door_handle.glb` mounted FLUSH on BOTH exterior (+Z) & interior (-Z) mullion faces
        // (zero horizontal gap, zero floating in mid-air!) + flush mortise lock escutcheon beneath.
        const handleY = -height * 0.5 + 1.04;
        [1, -1].forEach((side) => {
          const faceZ = side * (mullD * 0.5);
          const hSlot = new THREE.Group();
          hSlot.name = `anchor_glassHandle_${side > 0 ? 'ext' : 'int'}`;
          const hParent = mullParent;
          // `normalizeModel` centers X (rosette is ~0.048m left of bbox center) & grounds min.y ->
          // shift X so the circular rosette lands DEAD CENTER on the mullion directly above the keyhole lock!
          hSlot.position.set(mx + side * 0.048, handleY - 0.026, faceZ + side * 0.024);
          hSlot.userData = { rotY: side > 0 ? 0 : Math.PI, scale: 1 };
          hParent.add(hSlot);
          if (handleAnchors) handleAnchors.push(hSlot);
          // Flush anodized lock plate + brass keyhole slot directly on mullion beneath handle
          addBox(hParent, 0.028, 0.056, 0.008, mats.bronzeFrame, mx, handleY - 0.085, faceZ + side * 0.004, {
            cast: false,
            receive: false,
          });
          addBox(hParent, 0.006, 0.022, 0.01, mats.brass, mx, handleY - 0.085, faceZ + side * 0.006, {
            cast: false,
            receive: false,
          });
        });
      }
    }
  }

  if (curtains) {
    const curH = height - frameT * 2 - 0.03;
    const sheerMat = curtainMats?.sheer ?? mats.sheerCurtain;
    const drapeMat = curtainMats?.drape ?? mats.fabricLinen;
    const panelW = Math.min(0.92, innerW * 0.24);
    const outerW = Math.min(0.56, innerW * 0.15);
    // Double recessed matte-bronze curtain track spanning full glass wall + end stops
    [-0.1, -0.17].forEach((tz) => {
      addBox(group, innerW - 0.02, 0.028, 0.028, mats.bronzeFrame, 0, curH * 0.5 + 0.016, tz, {
        cast: false,
        receive: false,
      });
    });
    // Sculpted S-wave pleated sheer linen panels + heavier woven outer linen drapes + brass glider rings
    [-1, 1].forEach((side) => {
      const makePleated = (pw, tz, mat, amp, phase) => {
        const geo = new THREE.PlaneGeometry(pw, curH, 28, 18);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const u = (vx + pw * 0.5) / pw;
          const v = (curH * 0.5 - vy) / curH;
          const fullness = 0.58 + v * 0.52;
          const wave =
            Math.sin(u * Math.PI * 10 + phase) * amp * fullness +
            Math.sin(u * Math.PI * 20) * (amp * 0.22) * v;
          const flare = side * v * v * 0.035;
          pos.setX(i, vx + flare);
          pos.setZ(i, wave);
        }
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, mat);
        const baseX = side * (innerW * 0.5 - pw * 0.5 - 0.04);
        mesh.position.set(baseX, -0.008, tz);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        group.add(mesh);

        // Brushed-brass track glider clips connecting top pleats physically to the track
        const gliders = Math.max(4, Math.round(pw / 0.11));
        for (let g = 0; g < gliders; g++) {
          const gx = baseX - pw * 0.46 + (g / (gliders - 1)) * (pw * 0.92);
          addBox(group, 0.014, 0.022, 0.018, mats.brass, gx, curH * 0.5 + 0.005, tz, {
            cast: false,
            receive: false,
          });
        }
      };
      makePleated(panelW, -0.1, sheerMat, 0.048, side < 0 ? 0.3 : 1.15);
      makePleated(outerW, -0.17, drapeMat, 0.056, side < 0 ? 0.9 : 1.7);
    });
  }

  if (leaf) {
    // Sliding travel = exactly one pane so the operable pair racks over the fixed outer pane
    group.userData.slidingLeaf = leaf;
    group.userData.slidingTravel = paneW;
    group.userData.slidingDirection = -1;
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

  // Shared woven linen sheer + heavier drape curtain PBR materials + EPDM rubber gasket material
  const curTexLoader = new THREE.TextureLoader();
  const villaExtraMaps = [];
  const villaExtraMats = [];
  const makeLinenSlubTex = () => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efe9de';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 2) {
      ctx.fillStyle = x % 4 === 0 ? 'rgba(130,118,100,0.09)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, 0, 1, 256);
    }
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(115,104,88,0.08)' : 'rgba(255,252,246,0.10)';
      ctx.fillRect(0, y, 256, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 6);
    villaExtraMaps.push(t);
    return t;
  };
  const sheerTex = makeLinenSlubTex();
  const drapeNorm = curTexLoader.load('/textures/towel_normal.jpg');
  drapeNorm.wrapS = drapeNorm.wrapT = THREE.RepeatWrapping;
  drapeNorm.repeat.set(2.5, 5.0);
  const drapeRough = curTexLoader.load('/textures/towel_roughness.jpg');
  drapeRough.wrapS = drapeRough.wrapT = THREE.RepeatWrapping;
  drapeRough.repeat.set(2.5, 5.0);
  villaExtraMaps.push(drapeNorm, drapeRough);

  const curtainMats = {
    sheer: new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      map: sheerTex,
      bumpMap: sheerTex,
      bumpScale: 0.008,
      roughness: 0.94,
      metalness: 0.0,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    }),
    drape: new THREE.MeshStandardMaterial({
      color: 0xc8bfb0,
      normalMap: drapeNorm,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: drapeRough,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  };
  const spigotRubberMat = new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.88, metalness: 0.0 });
  villaExtraMats.push(curtainMats.sheer, curtainMats.drape, spigotRubberMat);
  const glassDoorHandles = [];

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

  const groundSlider = addGlassWall(villa, {
    x: 0.56,
    y: gfY + 1.46,
    z: -1.18,
    width: 8.12,
    height: 2.92,
    panes: 4,
    mats,
    curtains: true,
    curtainMats,
    handleAnchors: glassDoorHandles,
    operable: true,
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
    handleAnchors: glassDoorHandles,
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

  // South (front) & North (back) rails, articulated clamping glass spigots & glass
  [bMaxZ, bMinZ].forEach((bz) => {
    addBox(villa, bW, 0.06, 0.1, mats.bronzeFrame, bCx, balY + 0.03, bz);
    addBox(villa, bW, 0.04, 0.065, mats.bronzeFrame, bCx, balY + balH, bz);
    for (let sx = bMinX + 1.1; sx <= bMaxX - 1.0; sx += 2.25) {
      addGlassSpigot(villa, mats, spigotRubberMat, sx, balY + 0.056, bz, 0);
    }
    const gPane = new THREE.Mesh(new THREE.PlaneGeometry(bW - 0.08, balH - 0.08), mats.balustradeGlass);
    gPane.position.set(bCx, balY + 0.52, bz);
    villa.add(gPane);
  });

  // East & West rails, articulated clamping glass spigots & glass
  [bMaxX, bMinX].forEach((bx) => {
    addBox(villa, 0.1, 0.06, bD, mats.bronzeFrame, bx, balY + 0.03, bCz);
    addBox(villa, 0.065, 0.04, bD, mats.bronzeFrame, bx, balY + balH, bCz);
    for (let sz = bMinZ + 1.2; sz <= bMaxZ - 1.0; sz += 2.3) {
      addGlassSpigot(villa, mats, spigotRubberMat, bx, balY + 0.056, sz, Math.PI * 0.5);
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

  // Shared scanned CC0 Poly Haven PBR textures for exterior balcony walls (zero extra network bloat!)
  const extTexLoader = new THREE.TextureLoader();
  const extMaps = [];
  const extMats = [];
  const loadExtTex = (url, isColor, rx, ry, ox = 0, oy = 0) => {
    const t = extTexLoader.load(url);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.offset.set(ox, oy);
    t.anisotropy = 4;
    extMaps.push(t);
    return t;
  };
  const extPlasterMat = new THREE.MeshStandardMaterial({
    color: 0xe6dacb,
    map: loadExtTex('/textures/bedroom_plaster_color.jpg', true, 2.4, 1.35, 0.21, 0.14),
    normalMap: loadExtTex('/textures/bedroom_plaster_normal.jpg', false, 2.4, 1.35, 0.21, 0.14),
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: loadExtTex('/textures/bedroom_plaster_roughness.jpg', false, 2.4, 1.35, 0.21, 0.14),
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const extWalnutShellMat = new THREE.MeshStandardMaterial({
    color: 0x6b462d,
    map: loadExtTex('/textures/walnut_wood_color.jpg', true, 2.2, 1.8, 0.08, 0.12),
    normalMap: loadExtTex('/textures/walnut_wood_normal.jpg', false, 2.2, 1.8, 0.08, 0.12),
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: loadExtTex('/textures/walnut_wood_roughness.jpg', false, 2.2, 1.8, 0.08, 0.12),
    roughness: 0.58,
    metalness: 0.02,
  });
  const extSlatMats = [0xbe895b, 0xa87549, 0x895d38].map((col) => {
    const m = new THREE.MeshStandardMaterial({
      color: col,
      map: extWalnutShellMat.map,
      normalMap: extWalnutShellMat.normalMap,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: extWalnutShellMat.roughnessMap,
      roughness: 0.56,
      metalness: 0.02,
    });
    extMats.push(m);
    return m;
  });
  extMats.push(extPlasterMat, extWalnutShellMat);

  // Subtle architectural bronze exterior up/down wall sconce helper
  const addExtSconce = (parent, x, y, z, rotY = 0) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    addRounded(sg, 0.072, 0.24, 0.082, 0.008, mats.bronzeFrame, 0, 0, 0, { cast: false, receive: true });
    addBox(sg, 0.056, 0.012, 0.058, mats.soffitGlow, 0, 0.122, 0.008, { cast: false, receive: false });
    addBox(sg, 0.056, 0.012, 0.058, mats.soffitGlow, 0, -0.122, 0.008, { cast: false, receive: false });
    parent.add(sg);
  };

  // Butt-jointed upper walls & ceiling slabs so zero coplanar faces overlap near the East wall / balcony corner
  addBox(villa, 7.86, ufH, 0.34, mats.stucco, -0.32, ufMid, -7.25);
  addBox(villa, 0.34, ufH, 4.98, mats.stucco, 3.44, ufMid, -4.59);
  // South header beam stops cleanly at the SE corner pillar's west face (x = 2.74) — zero Z-fighting
  addBox(villa, 6.88, 0.38, 0.4, mats.stucco, -0.7, ufY + ufH - 0.19, -1.9);
  addRounded(villa, 0.88, ufH, 0.4, 0.025, mats.stuccoWarm, 3.18, ufMid, -1.9);

  // Scanned CC0 raw plaster exterior skins on visible Bedroom balcony walls (zero flat stucco!)
  const northExtPlaster = new THREE.Mesh(new THREE.PlaneGeometry(7.86, ufH), extPlasterMat);
  northExtPlaster.rotation.y = Math.PI;
  northExtPlaster.position.set(-0.32, ufMid, -7.428);
  northExtPlaster.receiveShadow = true;
  const eastExtPlaster = new THREE.Mesh(new THREE.PlaneGeometry(5.38, ufH), extPlasterMat);
  eastExtPlaster.rotation.y = Math.PI * 0.5;
  eastExtPlaster.position.set(3.618, ufMid, -4.72);
  eastExtPlaster.receiveShadow = true;
  villa.add(northExtPlaster, eastExtPlaster);
  // Exterior brushed-bronze baseboard plinths wrapping Master Bedroom walls flush onto balcony deck (y = 4.00)
  addBox(villa, 7.88, 0.095, 0.024, mats.bronzeFrame, -0.32, ufY + 0.068, -7.434, { cast: false, receive: true });
  addBox(villa, 0.024, 0.095, 5.4, mats.bronzeFrame, 3.624, ufY + 0.068, -4.72, { cast: false, receive: true });
  addBox(villa, 0.9, 0.095, 0.024, mats.bronzeFrame, 3.18, ufY + 0.068, -1.69, { cast: false, receive: true });
  // Architectural exterior up/down wall sconces on East pergola wall & North rear balcony wall
  addExtSconce(villa, 3.65, ufY + 1.88, -3.15, Math.PI * 0.5);
  addExtSconce(villa, 3.65, ufY + 1.88, -5.85, Math.PI * 0.5);
  addExtSconce(villa, -2.0, ufY + 1.88, -7.46, Math.PI);
  addExtSconce(villa, 1.5, ufY + 1.88, -7.46, Math.PI);
  // Ceiling split around the Master -> Rooftop hanging stair opening, strictly inside inner wall faces
  const ceilY = ufY + ufH - 0.12;
  const open = ROOF_STAIR.opening;
  addBox(villa, open.minX - -4.14, 0.12, 4.94, mats.interiorWall, (-4.14 + open.minX) * 0.5, ceilY, -4.6, { cast: false, receive: false });
  addBox(villa, 3.26 - open.maxX, 0.12, 4.94, mats.interiorWall, (open.maxX + 3.26) * 0.5, ceilY, -4.6, { cast: false, receive: false });
  addBox(villa, open.maxX - open.minX, 0.12, open.minZ - -7.07, mats.interiorWall, (open.minX + open.maxX) * 0.5, ceilY, (-7.07 + open.minZ) * 0.5, { cast: false, receive: false });
  addBox(villa, open.maxX - open.minX, 0.12, -2.13 - open.maxZ, mats.interiorWall, (open.minX + open.maxX) * 0.5, ceilY, (open.maxZ + -2.13) * 0.5, { cast: false, receive: false });

  const upperSlider = addGlassWall(villa, {
    x: -0.7,
    y: ufY + 1.43,
    z: -1.98,
    width: 6.88,
    height: 2.86,
    panes: 4,
    mats,
    curtains: true,
    curtainMats,
    handleAnchors: glassDoorHandles,
    operable: true,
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
  // Strictly butt-jointed walnut-veneer shell: ZERO coplanar overlaps between roof, walls, corners, or slats!
  const wallH = sbH - sbT;
  const wallMid = ufY + wallH * 0.5;
  // Full-width Roof slab sits cleanly ON TOP of all 4 walls (no outer vertical Z-fighting!)
  addBox(slatBox, sbW, sbT, sbD, extWalnutShellMat, sbCx, sbTop - sbT / 2, sbCz);
  // North & South full-width walls capped cleanly between floor and roof slab
  addBox(slatBox, sbW, wallH, sbT, extWalnutShellMat, sbCx, wallMid, sbZ0 + sbT / 2);
  addBox(slatBox, 0.9, wallH, sbT, extWalnutShellMat, -8.7, wallMid, sbZ1 - sbT / 2);
  addBox(slatBox, 1.01, wallH, sbT, extWalnutShellMat, -4.645, wallMid, sbZ1 - sbT / 2);
  addBox(slatBox, 3.1, 0.225, sbT, extWalnutShellMat, -6.7, ufY + 0.1125, sbZ1 - sbT / 2);
  addBox(slatBox, 3.1, ufY + wallH - (ufY + 2.775), sbT, extWalnutShellMat, -6.7, (ufY + 2.775 + ufY + wallH) / 2, sbZ1 - sbT / 2);
  // West wall tucked strictly BETWEEN North (-6.68) & South (-0.72) inner faces (depth 5.96)
  addBox(slatBox, sbT, wallH, sbD - sbT * 2, extWalnutShellMat, sbX0 + sbT / 2, wallMid, sbCz);
  // Exterior matte-bronze baseboard plinths wrapping bathroom wing flush onto balcony wood deck
  addBox(slatBox, 0.024, 0.095, sbD + 0.02, mats.bronzeFrame, sbX0 - 0.012, ufY + 0.068, sbCz, { cast: false, receive: true });
  addBox(slatBox, sbW + 0.02, 0.095, 0.024, mats.bronzeFrame, sbCx, ufY + 0.068, sbZ0 - 0.012, { cast: false, receive: true });
  addBox(slatBox, 0.9, 0.095, 0.024, mats.bronzeFrame, -8.7, ufY + 0.068, sbZ1 + 0.012, { cast: false, receive: true });
  addBox(slatBox, 1.01, 0.095, 0.024, mats.bronzeFrame, -4.645, ufY + 0.068, sbZ1 + 0.012, { cast: false, receive: true });
  addBox(slatBox, 0.024, 0.095, 1.24, mats.bronzeFrame, sbX1 + 0.012, ufY + 0.068, -1.11, { cast: false, receive: true });
  // Crisp matte-bronze exterior vertical corner angles sealing SE & SW edges cleanly
  addBox(slatBox, 0.042, sbH + 0.01, 0.042, mats.bronzeFrame, sbX1 + 0.008, ufY + sbH * 0.5, sbZ1 + 0.008, { cast: false, receive: false });
  addBox(slatBox, 0.042, sbH + 0.01, 0.042, mats.bronzeFrame, sbX0 - 0.008, ufY + sbH * 0.5, sbZ1 + 0.008, { cast: false, receive: false });
  // Exterior up/down sconces centered cleanly between West slats & on North bathroom wall
  addExtSconce(slatBox, sbX0 - 0.048, ufY + 1.88, -2.13, -Math.PI * 0.5);
  addExtSconce(slatBox, sbX0 - 0.048, ufY + 1.88, -5.53, -Math.PI * 0.5);
  addExtSconce(slatBox, -6.65, ufY + 1.88, sbZ0 - 0.045, Math.PI);
  // Solid NW corner return closure sealing the gap between Master North stucco wall (z=-7.42..-7.08)
  // and the West bathroom slat-box north wall (z=-6.90) — zero gap, zero interior fixture overlap
  addBox(slatBox, 0.28, sbH, 0.74, mats.stucco, -4.22, ufY + sbH / 2, -7.05);
  addBox(slatBox, 0.045, sbH + 0.01, 0.045, mats.bronzeFrame, -4.345, ufY + sbH / 2, -7.405, { cast: false, receive: false });
  // East wall tucked strictly BETWEEN North (-6.68) & South (-0.72) inner faces, split around 0.9m doorway (z=-4.15..-3.25)
  // Uses smooth scanned CC0 walnut veneer (eliminates old bricky red stripes behind the balcony armchair!)
  addBox(slatBox, sbT, wallH, 2.53, extWalnutShellMat, sbX1 - sbT / 2, wallMid, -5.415);
  addBox(slatBox, sbT, wallH, 2.53, extWalnutShellMat, sbX1 - sbT / 2, wallMid, -1.985);
  addBox(slatBox, sbT, wallH - 2.2, 0.9, extWalnutShellMat, sbX1 - sbT / 2, ufY + 2.2 + (wallH - 2.2) * 0.5, -3.7);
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
  // 3 brushed-brass butt hinges with jamb & leaf mounting plates (zero floating gap!)
  [0.32, 1.08, 1.84].forEach((hy) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.092, 12), mats.brass);
    hinge.position.set(-4.382, ufY + hy, -4.165);
    addBox(bathDoor, 0.008, 0.084, 0.036, mats.brass, -4.382, ufY + hy, -4.148, { cast: false, receive: false });
    addBox(bathDoor, 0.008, 0.084, 0.036, mats.brass, -4.378, ufY + hy, -4.184, { cast: false, receive: false });
    bathDoor.add(hinge);
  });
  // Free-edge recessed brass mortise lock faceplate & beveled latch bolt flush at x = -5.22
  addBox(bathDoor, 0.008, 0.21, 0.026, mats.brass, leafX - 0.421, ufY + 1.04, leafZ, { cast: false, receive: false });
  addBox(bathDoor, 0.016, 0.03, 0.014, mats.brass, leafX - 0.43, ufY + 1.04, leafZ, { cast: false, receive: false });

  // Outer (bedroom-facing +Z side) & inner (bathroom-facing -Z side) sculpted L-return lever handles + privacy lock
  const hX = leafX - 0.31; // -5.11 near latch edge
  const hY = ufY + 1.04;
  const lockY = ufY + 0.94;
  [1, -1].forEach((side) => {
    const faceZ = leafZ + side * 0.0245; // flush on door leaf face (-4.19 ± 0.024)
    const esc = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.029, 0.009, 18), mats.brass);
    esc.rotation.x = Math.PI * 0.5;
    esc.position.set(hX, hY, faceZ + side * 0.004);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.01, 14), mats.brass);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(hX, hY, faceZ + side * 0.012);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.038, 12), mats.brass);
    neck.rotation.x = Math.PI * 0.5;
    neck.position.set(hX, hY, faceZ + side * 0.031);
    // Smooth horizontal lever bar joined tightly into neck end + rounded return bend tip
    const leverZ = faceZ + side * 0.048;
    const lever = addRounded(bathDoor, 0.132, 0.021, 0.016, 0.006, mats.brass, hX + 0.056, hY, leverZ, {
      cast: false,
      receive: false,
    });
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 10), mats.brass);
    tip.rotation.x = Math.PI * 0.5;
    tip.position.set(hX + 0.118, hY, leverZ - side * 0.009);
    // Privacy lock escutcheon + thumb-turn (inside bathroom -Z) / emergency coin slot (outside +Z)
    const lockEsc = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.025, 0.009, 16), mats.brass);
    lockEsc.rotation.x = Math.PI * 0.5;
    lockEsc.position.set(hX, lockY, faceZ + side * 0.004);
    bathDoor.add(esc, collar, neck, lever, tip, lockEsc);
    if (side < 0) {
      addRounded(bathDoor, 0.012, 0.036, 0.022, 0.004, mats.bronzeFrame, hX, lockY, faceZ - 0.016, { cast: false, receive: false });
    } else {
      addBox(bathDoor, 0.024, 0.005, 0.006, mats.bronzeFrame, hX, lockY, faceZ + 0.009, { cast: false, receive: false });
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
    curtainMats,
    handleAnchors: glassDoorHandles,
  });
  // 3-tone individually varied scanned-walnut exterior slats (±2mm depth, ±1.2mm width randomness!)
  for (let i = 0; i < 19; i++) {
    const dx = ((i % 3) - 1) * 0.0022;
    const dw = ((i * 5) % 3 - 1) * 0.0012;
    const mat = extSlatMats[(i * 7) % extSlatMats.length];
    addBox(slatBox, 0.075, ufH + 0.1, 0.16 + dw, mat, -9.24 + dx, ufMid + 0.04, -6.72 + i * 0.34);
  }
  for (let i = 0; i < 5; i++) {
    const dz = ((i % 3) - 1) * 0.002;
    addBox(slatBox, 0.095, ufH + 0.1, 0.16, extSlatMats[i % 3], -9.12 + i * 0.22, ufMid + 0.04, -0.415 + dz);
    addBox(slatBox, 0.095, ufH + 0.1, 0.16, extSlatMats[(i + 1) % 3], -5.1 + i * 0.22, ufMid + 0.04, -0.415 - dz);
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

  // ---- 10. Ground-Floor Attached Rear Powder Room (complete photoreal module w/ real GLBs!) ----
  const powderRoom = buildPowderRoom(mats);
  villa.add(powderRoom.group);

  const toArr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  return {
    group: villa,
    slidingDoors: [
      { id: 'ground', group: groundSlider },
      { id: 'upper', group: upperSlider },
    ],
    anchors: {
      ...interior.anchors,
      ...bathroom.anchors,
      ...balcony.anchors,
      ...rooftop.anchors,
      planterBlack: [...toArr(balcony.anchors.planterBlack), ...toArr(rooftop.anchors.planterBlack)],
      planterWhite: [...toArr(balcony.anchors.planterWhite), ...toArr(rooftop.anchors.planterWhite)],
      pottedPalm: [...toArr(interior.anchors.pottedPalm), ...toArr(balcony.anchors.pottedPalm), ...toArr(rooftop.anchors.pottedPalm)],
      barStools: [...toArr(interior.anchors.barStools), ...toArr(rooftop.anchors.barStools)],
      gasCooktop: [...toArr(interior.anchors.gasCooktop), ...toArr(rooftop.anchors.gasCooktop)],
      kitchenSink: [...toArr(interior.anchors.kitchenSink), ...toArr(rooftop.anchors.kitchenSink)],
      bathToilet: [...toArr(bathroom.anchors.bathToilet), ...toArr(powderRoom.anchors.bathToilet)],
      soapDispenser: [...toArr(bathroom.anchors.soapDispenser), ...toArr(powderRoom.anchors.soapDispenser)],
      tpRoll: [...toArr(bathroom.anchors.tpRoll), ...toArr(powderRoom.anchors.tpRoll)],
      toiletBrush: [...toArr(bathroom.anchors.toiletBrush), ...toArr(powderRoom.anchors.toiletBrush)],
      bathBin: [...toArr(bathroom.anchors.bathBin), ...toArr(powderRoom.anchors.bathBin)],
      bathTowelsRolled: [...toArr(bathroom.anchors.bathTowelsRolled), ...toArr(powderRoom.anchors.bathTowelsRolled)],
      glassDoorHandles,
    },
    dispose() {
      villaExtraMaps.forEach((t) => t.dispose());
      villaExtraMats.forEach((m) => m.dispose());
      extMaps.forEach((t) => t.dispose());
      extMats.forEach((m) => m.dispose());
      doorWalnutMaps.forEach((t) => t.dispose());
      doorWalnutMat.dispose();
      doorStopRubberMat.dispose();
      interior.dispose();
      bathroom.dispose();
      balcony.dispose();
      rooftop.dispose();
      powderRoom.dispose();
    },
  };
}
