// Collision & walkable floor/stair definitions for First-Person Walk mode.
// Keeps the user grounded (gravity + step-up on stairs/decks) and prevents walking
// through exterior walls, plot boundaries, pool basin, or room walls.

// Shared single-source-of-truth geometry for the Master -> Rooftop hanging stair.
// West -> East run with 14 floating walnut treads (15 risers total, 3.98 -> 7.60 = 3.62m).
export const ROOF_STAIR = {
  floorY: 3.98,
  roofY: 7.6,
  risers: 15,
  treadCount: 14,
  stepRun: 0.22,
  treadDepth: 0.27,
  treadThickness: 0.06,
  treadWidthZ: 0.9,
  centerZ: -2.84,
  firstTreadX: -1.16,
  opening: {
    minX: -0.32,
    maxX: 1.92,
    minZ: -3.36,
    maxZ: -2.32,
  },
};

const ROOF_STAIR_SURFACES = Array.from({ length: ROOF_STAIR.treadCount }, (_, i) => {
  const cx = ROOF_STAIR.firstTreadX + i * ROOF_STAIR.stepRun;
  const topY =
    ROOF_STAIR.floorY + ((ROOF_STAIR.roofY - ROOF_STAIR.floorY) / ROOF_STAIR.risers) * (i + 1);
  const isLast = i === ROOF_STAIR.treadCount - 1;
  return {
    minX: cx - ROOF_STAIR.stepRun * 0.5,
    maxX: isLast ? ROOF_STAIR.opening.maxX + 0.02 : cx + ROOF_STAIR.stepRun * 0.5 + 0.01,
    minZ: ROOF_STAIR.centerZ - ROOF_STAIR.treadWidthZ * 0.5,
    maxZ: ROOF_STAIR.centerZ + ROOF_STAIR.treadWidthZ * 0.5,
    topY,
    isStair: true,
  };
});

export const WALK_SPAWNS = {
  // Right inside the main pedestrian entrance gate on the stone entry walk, facing Yasar Villa
  exterior: { x: -4.6, y: 0.08, z: 12.0, yaw: -0.14 },
  poolside: { x: 8.6, y: 0.0, z: 9.2, yaw: 0.45 },
  living: { x: 1.2, y: 0.28, z: -2.2, yaw: 0.9 },
  bedroom: { x: 0.0, y: 3.98, z: -3.1, yaw: 0.15 },
  bathroom: { x: -5.05, y: 3.98, z: -3.7, yaw: 0.72 },
  balcony: { x: -1.2, y: 3.98, z: -0.5, yaw: 0 },
  rooftop: { x: -2.2, y: 7.6, z: -2.4, yaw: 0.35 },
};

// Portal triggers near entry/stairs/doors so the user can smoothly animate between
// Exterior, Ground Living Room, and Upper Master Suite without fighting narrow stair geometry.
export const WALK_PORTALS = [
  {
    id: 'enter_living',
    label: 'Enter Living Room',
    fromZone: 'exterior',
    toZone: 'living',
    x: -4.4,
    z: 0.9,
    radius: 2.2,
  },
  {
    id: 'exit_living',
    label: 'Exit to Courtyard',
    fromZone: 'living',
    toZone: 'exterior',
    x: -4.4,
    z: -1.65,
    radius: 1.3,
  },
  {
    id: 'climb_master_stairs',
    label: 'Climb Stairs to Master',
    fromZone: 'living',
    toZone: 'bedroom',
    x: 3.45,
    z: -2.5,
    radius: 1.0,
  },
  {
    id: 'lift_master_from_living',
    label: 'Take Lift to Master',
    fromZone: 'living',
    toZone: 'bedroom',
    x: 2.68,
    z: -5.5,
    radius: 0.7,
  },
  {
    id: 'go_balcony',
    label: 'Step onto Balcony',
    fromZone: 'bedroom',
    toZone: 'balcony',
    x: -2.45,
    z: -2.6,
    radius: 1.05,
    maxY: 4.18,
    zoneBox: { minX: -3.55, maxX: -1.45, minZ: -3.75, maxZ: -2.14 },
  },
  {
    id: 'enter_master_suite',
    label: 'Step into Master Suite',
    fromZone: 'balcony',
    toZone: 'bedroom',
    x: -1.2,
    z: -1.35,
    radius: 0.8,
  },
  {
    id: 'stairs_down_master',
    label: 'Descend Stairs to Living',
    fromZone: 'bedroom',
    toZone: 'living',
    x: 2.68,
    z: -4.75,
    radius: 0.85,
  },
  {
    id: 'go_rooftop_lift',
    label: 'Take Lift to Rooftop',
    fromZone: 'bedroom',
    toZone: 'rooftop',
    x: 2.68,
    z: -5.5,
    radius: 0.7,
  },
  {
    id: 'go_rooftop_stairs',
    label: 'Take Stairs to Roof',
    fromZone: 'bedroom',
    toZone: 'rooftop',
    x: -1.18,
    z: -2.84,
    radius: 0.62,
  },
  {
    id: 'back_master_lift',
    label: 'Take Lift Down to Master',
    fromZone: 'rooftop',
    toZone: 'bedroom',
    x: 2.68,
    z: -5.35,
    radius: 0.8,
  },
  {
    id: 'back_master_stairs',
    label: 'Take Stairs Down to Master',
    fromZone: 'rooftop',
    toZone: 'bedroom',
    x: 2.35,
    z: -2.84,
    radius: 0.9,
  },
];

// Walkable elevated slabs (topY) for gravity & smooth step-up transitions.
export const WALK_SURFACES = [
  // Plot ground & front sidewalk
  { minX: -14.2, maxX: 14.2, minZ: -11.2, maxZ: 14.4, topY: 0.0 },
  // Entry step & patio deck
  { minX: -6.2, maxX: -2.6, minZ: -0.6, maxZ: 0.5, topY: 0.16 },
  { minX: -2.6, maxX: 1.6, minZ: 2.6, maxZ: 7.8, topY: 0.22 },
  { minX: -2.6, maxX: 9.6, minZ: -0.6, maxZ: 2.6, topY: 0.22 },
  // Ground floor interior (living / dining / kitchen)
  { minX: -5.95, maxX: 5.15, minZ: -7.28, maxZ: -1.24, topY: 0.28 },
  // Rear powder room floor (same level as ground interior)
  { minX: -4.2, maxX: -2.2, minZ: -9.6, maxZ: -7.25, topY: 0.28 },
  // Upper floor master suite
  { minX: -4.14, maxX: 3.28, minZ: -7.08, maxZ: -2.08, topY: 3.98 },
  // Mid-slab balcony & East pergola terrace deck (y = 3.98)
  { minX: -12.6, maxX: 7.2, minZ: -2.15, maxZ: 1.55, topY: 3.98 },
  { minX: 3.2, maxX: 7.2, minZ: -7.6, maxZ: 1.55, topY: 3.98 },
  // Full upper floor balcony / terrace deck slab covering every corner edge to the 4-sided balustrade (zero drop holes!)
  { minX: -12.65, maxX: 7.15, minZ: -7.85, maxZ: 1.55, topY: 3.98 },
  // Rooftop terrace slab (exact outer perimeter split around the hanging stair opening)
  { minX: -10.2, maxX: ROOF_STAIR.opening.minX, minZ: -7.8, maxZ: 0.4, topY: 7.6 },
  { minX: ROOF_STAIR.opening.maxX, maxX: 5.0, minZ: -7.8, maxZ: 0.4, topY: 7.6 },
  {
    minX: ROOF_STAIR.opening.minX,
    maxX: ROOF_STAIR.opening.maxX,
    minZ: -7.8,
    maxZ: ROOF_STAIR.opening.minZ,
    topY: 7.6,
  },
  {
    minX: ROOF_STAIR.opening.minX,
    maxX: ROOF_STAIR.opening.maxX,
    minZ: ROOF_STAIR.opening.maxZ,
    maxZ: 0.4,
    topY: 7.6,
  },
  // Walkable hanging stair treads (Master -> Rooftop)
  ...ROOF_STAIR_SURFACES,
];

// Solid AABB blockers (walls, pool basin, furniture cores, boundary walls).
export const SOLID_BOXES = [
  // Plot boundary walls + closed driveway & pedestrian boundary stops so Walk Mode stays inside the estate
  { minX: -14.4, maxX: 14.4, minZ: -11.45, maxZ: -10.55, minY: 0, maxY: 2.8 },
  { minX: -14.4, maxX: -13.6, minZ: -11.3, maxZ: 13.4, minY: 0, maxY: 2.8 },
  { minX: 13.65, maxX: 14.35, minZ: -11.2, maxZ: 13.3, minY: 0, maxY: 2.4 },
  { minX: -14.0, maxX: -12.3, minZ: 12.68, maxZ: 13.32, minY: 0, maxY: 2.4 },
  // Closed full-width driveway gate (-12.3 .. -7.1)
  { minX: -12.3, maxX: -7.1, minZ: 12.78, maxZ: 13.18, minY: 0, maxY: 1.8 },
  { minX: -7.1, maxX: -5.6, minZ: 12.68, maxZ: 13.32, minY: 0, maxY: 2.4 },
  // Soft pedestrian gate stop so Walk Mode can't wander onto the empty road
  { minX: -5.6, maxX: -3.6, minZ: 13.6, maxZ: 14.2, minY: 0, maxY: 2.0 },
  { minX: -3.6, maxX: 14.1, minZ: 12.68, maxZ: 13.32, minY: 0, maxY: 2.4 },

  // Pool deck loungers, patio umbrella pole & outdoor seating blockers
  { minX: 3.1, maxX: 5.9, minZ: 0.3, maxZ: 2.4, minY: 0.22, maxY: 0.9 },
  { minX: 4.3, maxX: 4.7, minZ: 0.5, maxZ: 0.9, minY: 0.22, maxY: 2.7 },
  { minX: -2.0, maxX: 0.2, minZ: 3.6, maxZ: 5.7, minY: 0.22, maxY: 1.0 },

  // Swimming pool basin & coping rim
  { minX: 1.4, maxX: 9.6, minZ: 2.58, maxZ: 7.82, minY: -2, maxY: 0.45 },

  // Jeep / SUV collision box (around anchor_suv at x: -9.5, z: -3.2) so Walk Mode cannot pass through
  { minX: -11.35, maxX: -7.65, minZ: -6.15, maxZ: -0.25, minY: 0, maxY: 2.55 },

  // Ground floor exterior walls (north wall has powder-room doorway at X: -3.65..-2.75;
  // front wall has the closed pivot entrance door at X: -5.29..-4.41)
  { minX: -6.35, maxX: -3.65, minZ: -7.65, maxZ: -7.25, minY: 0.28, maxY: 3.65 },
  { minX: -2.75, maxX: 5.55, minZ: -7.65, maxZ: -7.25, minY: 0.28, maxY: 3.65 },
  { minX: -6.35, maxX: -5.92, minZ: -7.5, maxZ: -1.0, minY: 0.28, maxY: 3.65 },
  { minX: 5.12, maxX: 5.55, minZ: -7.5, maxZ: -1.0, minY: 0.28, maxY: 3.65 },
  { minX: -6.35, maxX: -5.32, minZ: -1.32, maxZ: -0.85, minY: 0.28, maxY: 3.65 },
  { minX: -5.32, maxX: -4.41, minZ: -1.32, maxZ: -0.85, minY: 0.28, maxY: 3.3 },
  { minX: -4.41, maxX: 5.5, minZ: -1.32, maxZ: -0.85, minY: 0.28, maxY: 3.65 },

  // Rear powder room shell walls + fixture strip (interior walkable through north doorway)
  { minX: -4.45, maxX: -4.15, minZ: -9.85, maxZ: -7.55, minY: 0, maxY: 3.3 },
  { minX: -2.25, maxX: -1.95, minZ: -9.85, maxZ: -7.55, minY: 0, maxY: 3.3 },
  { minX: -4.45, maxX: -1.95, minZ: -9.85, maxZ: -9.55, minY: 0, maxY: 3.3 },
  { minX: -4.15, maxX: -2.25, minZ: -9.6, maxZ: -8.55, minY: 0, maxY: 1.25 },
  // Solid open door leaf collider inside Rear Powder Room (prevents walking/orbiting through the door!)
  { minX: -3.66, maxX: -3.54, minZ: -8.52, maxZ: -7.62, minY: 0.28, maxY: 2.55 },

  // Ground floor interior furniture blockers
  { minX: -1.8, maxX: 1.5, minZ: -5.3, maxZ: -3.85, minY: 0.28, maxY: 1.35 },
  { minX: -0.7, maxX: 1.0, minZ: -3.75, maxZ: -2.8, minY: 0.28, maxY: 1.0 },
  // Split kitchen blockers so Walk Mode has a real 1.3m corridor straight to the rear powder room doorway
  { minX: -5.94, maxX: -3.94, minZ: -7.22, maxZ: -6.54, minY: 0.28, maxY: 1.4 },
  { minX: -5.94, maxX: -4.02, minZ: -5.78, maxZ: -4.5, minY: 0.28, maxY: 1.4 },
  // Wood slat privacy screen east of the bathroom doorway
  { minX: -2.36, maxX: -2.2, minZ: -7.14, maxZ: -6.28, minY: 0.28, maxY: 3.4 },
  // Ground-floor staircase enclosure blocker (strictly under the y=3.58 balcony soffit, NOT blocking the pergola!)
  { minX: 3.82, maxX: 5.25, minZ: -7.25, maxZ: -2.05, minY: 0.28, maxY: 3.58 },
  // Glass home lift shaft in the Master East wing / NE living corner
  { minX: 2.1, maxX: 3.3, minZ: -7.1, maxZ: -5.92, minY: 0.28, maxY: 7.75 },
  // Rooftop glass sky-railing outer perimeter blockers (code-height 1.06 m)
  { minX: -10.25, maxX: 5.05, minZ: 0.28, maxZ: 0.46, minY: 7.6, maxY: 8.75 },
  { minX: -10.25, maxX: 5.05, minZ: -7.86, maxZ: -7.68, minY: 7.6, maxY: 8.75 },
  { minX: -10.26, maxX: -10.06, minZ: -7.86, maxZ: 0.46, minY: 7.6, maxY: 8.75 },
  { minX: 4.86, maxX: 5.06, minZ: -7.86, maxZ: 0.46, minY: 7.6, maxY: 8.75 },
  // Rooftop sky bar counter, skylight curb & solar array blockers (fire pit uses exact dynamic GLB collider)
  { minX: 3.55, maxX: 4.65, minZ: -5.3, maxZ: -1.55, minY: 7.6, maxY: 8.7 },
  { minX: 0.42, maxX: 1.98, minZ: -6.5, maxZ: -5.0, minY: 7.6, maxY: 8.0 },
  { minX: -5.08, maxX: 0.35, minZ: -6.45, maxZ: -3.7, minY: 7.6, maxY: 8.2 },
  // Full-height walk-in rooftop lift penthouse cab
  { minX: 2.1, maxX: 3.3, minZ: -7.1, maxZ: -5.92, minY: 7.6, maxY: 10.3 },

  // Upper floor master suite walls
  // Balcony outer 4-sided glass balustrade blockers (matching bMinX=-12.65..7.05, bMinZ=-7.85..1.48)
  { minX: -12.75, maxX: 7.15, minZ: 1.38, maxZ: 1.62, minY: 3.98, maxY: 5.15 },
  { minX: -12.75, maxX: 7.15, minZ: -7.95, maxZ: -7.72, minY: 3.98, maxY: 5.15 },
  { minX: 6.95, maxX: 7.2, minZ: -7.95, maxZ: 1.6, minY: 3.98, maxY: 5.15 },
  { minX: -12.78, maxX: -12.52, minZ: -7.95, maxZ: 1.6, minY: 3.98, maxY: 5.15 },
  // West wing / slat-box shell walls (bathroom interior is hollow; master door gap at z = -4.15..-3.25)
  { minX: -9.45, maxX: -9.0, minZ: -7.1, maxZ: -0.35, minY: 3.98, maxY: 7.45 },
  { minX: -9.3, maxX: -4.14, minZ: -0.75, maxZ: -0.45, minY: 3.98, maxY: 7.45 },
  // Close the NW exterior wall return corner in Walk/Orbit collision as well
  { minX: -4.38, maxX: -4.08, minZ: -7.45, maxZ: -6.78, minY: 3.98, maxY: 7.45 },
  { minX: -9.3, maxX: -4.3, minZ: -6.95, maxZ: -6.65, minY: 3.98, maxY: 7.45 },
  { minX: -4.38, maxX: -4.12, minZ: -7.1, maxZ: -4.15, minY: 3.98, maxY: 7.45 },
  { minX: -4.38, maxX: -4.12, minZ: -3.25, maxZ: -0.45, minY: 3.98, maxY: 7.45 },
  { minX: -4.22, maxX: 3.62, minZ: -7.45, maxZ: -7.05, minY: 3.98, maxY: 7.3 },
  { minX: 3.24, maxX: 3.64, minZ: -7.25, maxZ: -1.75, minY: 3.98, maxY: 7.3 },
  { minX: -4.2, maxX: 3.6, minZ: -2.18, maxZ: -1.72, minY: 3.98, maxY: 7.3 },

  // En-suite bathroom structural dividers, open door leaf + spa stool (vanity, tub, toilet & plant use exact dynamic GLB colliders)
  { minX: -5.24, maxX: -4.36, minZ: -4.25, maxZ: -4.13, minY: 3.98, maxY: 6.18 },
  { minX: -5.62, maxX: -5.48, minZ: -6.66, maxZ: -5.28, minY: 3.98, maxY: 6.15 },
  { minX: -7.94, maxX: -7.82, minZ: -6.66, maxZ: -5.7, minY: 3.98, maxY: 6.05 },
  { minX: -8.16, maxX: -7.74, minZ: -1.96, maxZ: -1.6, minY: 3.98, maxY: 4.58 },

  // Upper floor master bed, nightstands, landing partition & wardrobe blockers
  { minX: -1.5, maxX: 1.0, minZ: -6.95, maxZ: -4.4, minY: 3.98, maxY: 5.35 },
  { minX: -2.2, maxX: 1.7, minZ: -7.02, maxZ: -6.36, minY: 3.98, maxY: 4.85 },
  { minX: 1.98, maxX: 2.12, minZ: -3.55, maxZ: -2.1, minY: 3.98, maxY: 7.2 },
  // Bespoke floor-to-ceiling Italian wardrobe exact blocker (x: -4.11..-3.50, z: -7.05..-4.48)
  { minX: -4.12, maxX: -3.44, minZ: -7.06, maxZ: -4.46, minY: 3.98, maxY: 7.2 },
  { minX: 2.58, maxX: 3.22, minZ: -3.98, maxZ: -3.06, minY: 3.98, maxY: 5.75 },

  // Master -> Rooftop hanging stair side guardrails & floor-level under-stair blocker.
  // Keeps the West entrance (x < -1.16) open and stops blocking once feet climb onto treads (y > 4.15).
  { minX: -1.18, maxX: 1.96, minZ: -3.48, maxZ: -3.4, minY: 3.98, maxY: 7.6 },
  { minX: -1.18, maxX: 1.96, minZ: -2.28, maxZ: -2.2, minY: 3.98, maxY: 7.6 },
  { minX: -0.45, maxX: 1.96, minZ: -3.38, maxZ: -2.3, minY: 3.98, maxY: 4.24 },

  // Rooftop stairwell glass guardrail blockers (East exit x=1.92 stays open)
  {
    minX: ROOF_STAIR.opening.minX - 0.06,
    maxX: ROOF_STAIR.opening.maxX + 0.06,
    minZ: ROOF_STAIR.opening.minZ - 0.06,
    maxZ: ROOF_STAIR.opening.minZ + 0.06,
    minY: 7.6,
    maxY: 8.65,
  },
  {
    minX: ROOF_STAIR.opening.minX - 0.06,
    maxX: ROOF_STAIR.opening.maxX + 0.06,
    minZ: ROOF_STAIR.opening.maxZ - 0.06,
    maxZ: ROOF_STAIR.opening.maxZ + 0.06,
    minY: 7.6,
    maxY: 8.65,
  },
  {
    minX: ROOF_STAIR.opening.minX - 0.06,
    maxX: ROOF_STAIR.opening.minX + 0.06,
    minZ: ROOF_STAIR.opening.minZ - 0.06,
    maxZ: ROOF_STAIR.opening.maxZ + 0.06,
    minY: 7.6,
    maxY: 8.65,
  },

  // Curated tree trunk collision blockers (tight trunk footprint matching the 5 real trees)
  { minX: 11.0, maxX: 11.8, minZ: -7.6, maxZ: -6.8, minY: 0, maxY: 5.5 },
  { minX: 11.8, maxX: 12.6, minZ: 1.2, maxZ: 2.0, minY: 0, maxY: 5.5 },
  { minX: 10.8, maxX: 11.6, minZ: 9.8, maxZ: 10.6, minY: 0, maxY: 5.5 },

  // Outdoor hedges collision blockers
  { minX: 2.5, maxX: 12.8, minZ: 11.6, maxZ: 12.6, minY: 0, maxY: 1.6 },
  { minX: 12.5, maxX: 13.5, minZ: 1.2, maxZ: 8.1, minY: 0, maxY: 1.6 },
  { minX: 12.5, maxX: 13.5, minZ: -6.1, maxZ: -0.7, minY: 0, maxY: 1.6 },
  { minX: -2.7, maxX: 2.8, minZ: 8.35, maxZ: 9.35, minY: 0, maxY: 1.4 },

  // Indoor potted plants collision blockers (upper suite plants use exact dynamic GLB colliders)
  { minX: -5.95, maxX: -4.95, minZ: -2.25, maxZ: -1.25, minY: 0.28, maxY: 2.4 },
  { minX: -0.5, maxX: 0.5, minZ: -7.2, maxZ: -6.1, minY: 0.28, maxY: 2.4 },
];

export function sampleFloorY(x, z, currentY) {
  // Prefer stair tread surfaces within step-up/down tolerance so climbing works smoothly
  // in both directions while letting players walk underneath the upper treads at y=3.98.
  let bestStairY = null;
  let bestStairDiff = Infinity;
  let bestY = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < WALK_SURFACES.length; i++) {
    const s = WALK_SURFACES[i];
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    if (s.isStair) {
      if (s.topY <= currentY + 0.42 && s.topY >= currentY - 0.65) {
        const diff = Math.abs(s.topY - currentY);
        if (diff < bestStairDiff) {
          bestStairDiff = diff;
          bestStairY = s.topY;
        }
      }
      continue;
    }
    const diff = Math.abs(s.topY - currentY);
    if (diff < bestDiff && s.topY <= currentY + 0.55) {
      bestDiff = diff;
      bestY = s.topY;
    }
  }
  return bestStairY !== null ? bestStairY : bestY;
}

// Hard interior/exterior room envelopes so pinch-pushes or lag frames can NEVER
// teleport a player through a solid outer wall out of the house.
export const ZONE_BOUNDS = {
  bathroom: { minX: -8.88, maxX: -4.14, minZ: -6.62, maxZ: -0.78 },
  bedroom: { minX: -4.12, maxX: 3.24, minZ: -7.04, maxZ: -2.14 },
  living: { minX: -5.9, maxX: 5.08, minZ: -7.24, maxZ: -1.28 },
  balcony: { minX: -12.48, maxX: 6.9, minZ: -7.68, maxZ: 1.34 },
  rooftop: { minX: -9.95, maxX: 4.88, minZ: -7.68, maxZ: 0.25 },
  exterior: { minX: -13.6, maxX: 13.6, minZ: -10.5, maxZ: 13.6 },
};

// Open walkable doorways that let the player transition seamlessly between zones.
function isInBedroomBathDoorway(x, z) {
  return x >= -4.7 && x <= -3.7 && z >= -4.12 && z <= -3.28;
}

function isInLivingPowderRoom(x, z) {
  return x >= -4.1 && x <= -2.3 && z >= -9.5 && z <= -7.15;
}

export function isPointInsideZone(x, z, zone, margin = 0.0) {
  const b = ZONE_BOUNDS[zone];
  if (!b) return true;
  if (zone === 'bathroom' && isInBedroomBathDoorway(x, z)) return true;
  if (zone === 'bedroom' && isInBedroomBathDoorway(x, z)) return true;
  if (zone === 'living' && isInLivingPowderRoom(x, z)) return true;
  return (
    x >= b.minX + margin &&
    x <= b.maxX - margin &&
    z >= b.minZ + margin &&
    z <= b.maxZ - margin
  );
}

// Keep a resolved walk position strictly inside the active zone's walls.
// If a furniture-vs-wall pinch push ever tries to eject the player outside, clamp back inside.
export function enforceZoneContainment(x, z, prevX, prevZ, zone, margin = 0.14) {
  const b = ZONE_BOUNDS[zone];
  if (!b) return { x, z, zone };

  // Smooth open doorway transition: Master Bedroom <-> En-Suite Bathroom
  if ((zone === 'bathroom' || zone === 'bedroom') && isInBedroomBathDoorway(x, z)) {
    const nextZone = x < -4.25 ? 'bathroom' : x > -4.18 ? 'bedroom' : zone;
    return { x, z, zone: nextZone };
  }

  // Allow living room access into the rear powder room via north doorway
  if (zone === 'living' && isInLivingPowderRoom(x, z)) {
    return { x, z, zone };
  }

  // Allow climbing the hanging stair smoothly across rooftop opening
  if (zone === 'bedroom' && z >= -3.38 && z <= -2.3 && x >= -1.25 && x <= 2.15) {
    return { x, z, zone };
  }

  // Never allow exterior balcony players to glitch inside the closed bathroom or bedroom box
  if (zone === 'balcony') {
    if (x > -9.2 && x < -4.1 && z > -6.95 && z < -0.45) {
      return { x: prevX, z: prevZ, zone };
    }
    if (x > -4.14 && x < 3.55 && z > -7.35 && z < -1.8) {
      return { x: prevX, z: prevZ, zone };
    }
  }

  // Clamp strictly inside the active zone envelope (with small wall inset margin)
  const cx = Math.max(b.minX + margin, Math.min(x, b.maxX - margin));
  const cz = Math.max(b.minZ + margin, Math.min(z, b.maxZ - margin));

  // If the resolver ejected far outside the allowed envelope, revert to previous safe position
  if (Math.hypot(cx - x, cz - z) > 0.25) {
    return {
      x: Math.max(b.minX + margin, Math.min(prevX, b.maxX - margin)),
      z: Math.max(b.minZ + margin, Math.min(prevZ, b.maxZ - margin)),
      zone,
    };
  }

  return { x: cx, z: cz, zone };
}

// Dynamic AABBs registered straight from loaded .glb meshes so players can never
// walk inside imported furniture regardless of scale, rotation, or nudges.
const DYNAMIC_BOXES = [];

export function registerSolidBox(box) {
  DYNAMIC_BOXES.push(box);
}

export function clearDynamicBoxes() {
  DYNAMIC_BOXES.length = 0;
}

export function getDynamicBoxCount() {
  return DYNAMIC_BOXES.length;
}

// 3D AABB push-out for Orbit Mode camera so users cannot zoom/orbit inside
// the bed, nightstands, wardrobe, chairs, plants, SUV, or walls even without Walk Mode.
export function resolveCameraCollision(pos, radius = 0.26) {
  let nx = pos.x;
  let ny = pos.y;
  let nz = pos.z;

  for (let iter = 0; iter < 3; iter++) {
    let pushed = false;
    const lists = [SOLID_BOXES, DYNAMIC_BOXES];
    for (let l = 0; l < lists.length; l++) {
      const list = lists[l];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const cx = Math.max(b.minX, Math.min(nx, b.maxX));
        const cy = Math.max(b.minY, Math.min(ny, b.maxY));
        const cz = Math.max(b.minZ, Math.min(nz, b.maxZ));
        const dx = nx - cx;
        const dy = ny - cy;
        const dz = nz - cz;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < radius * radius) {
          pushed = true;
          if (distSq < 1e-8) {
            // Camera center is inside box: push out toward nearest surface (prefer lifting slightly above low furniture)
            const toTop = b.maxY - ny;
            const toLeft = nx - b.minX;
            const toRight = b.maxX - nx;
            const toBack = nz - b.minZ;
            const toFront = b.maxZ - nz;
            const minD = Math.min(toTop, toLeft, toRight, toBack, toFront);
            if (minD === toTop) ny = b.maxY + radius;
            else if (minD === toLeft) nx = b.minX - radius;
            else if (minD === toRight) nx = b.maxX + radius;
            else if (minD === toBack) nz = b.minZ - radius;
            else nz = b.maxZ + radius;
          } else {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            nx += (dx / dist) * push;
            ny += (dy / dist) * push;
            nz += (dz / dist) * push;
          }
        }
      }
    }
    if (!pushed) break;
  }

  pos.x = nx;
  pos.y = ny;
  pos.z = nz;
}

export function resolveWalkCollision(x, y, z, radius = 0.42) {
  let nx = x;
  let nz = z;
  const eyeTop = y + 1.65;

  // Multi-iteration push-out prevents squeezing between adjacent walls & furniture
  for (let iter = 0; iter < 3; iter++) {
    let pushed = false;
    const lists = [SOLID_BOXES, DYNAMIC_BOXES];
    for (let l = 0; l < lists.length; l++) {
      const list = lists[l];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (eyeTop < b.minY + 0.12 || y > b.maxY - 0.1) continue;

        const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
        const dx = nx - closestX;
        const dz = nz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          pushed = true;
          if (distSq < 1e-8) {
            // Inside the box: push out toward the nearest face
            const toLeft = nx - b.minX;
            const toRight = b.maxX - nx;
            const toBack = nz - b.minZ;
            const toFront = b.maxZ - nz;
            const minD = Math.min(toLeft, toRight, toBack, toFront);
            if (minD === toLeft) nx = b.minX - radius;
            else if (minD === toRight) nx = b.maxX + radius;
            else if (minD === toBack) nz = b.minZ - radius;
            else nz = b.maxZ + radius;
          } else {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            nx += (dx / dist) * push;
            nz += (dz / dist) * push;
          }
        }
      }
    }
    if (!pushed) break;
  }

  return { x: nx, z: nz };
}

export function findNearestPortal(x, y, z, zone) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < WALK_PORTALS.length; i++) {
    const p = WALK_PORTALS[i];
    if (p.fromZone !== zone) continue;
    const expectedFloor =
      p.fromZone === 'rooftop'
        ? 7.6
        : p.fromZone === 'balcony' || p.fromZone === 'bedroom'
          ? 3.98
          : p.fromZone === 'living'
            ? 0.28
            : 0.0;
    if (Math.abs(y - expectedFloor) > 1.2) continue;
    if (typeof p.maxY === 'number' && y > p.maxY) continue;
    // Never show "Step onto Balcony" while standing on/right inside the hanging stair footprint
    if (p.id === 'go_balcony' && x >= -1.28 && z >= -3.45 && z <= -2.22) continue;
    const d = Math.hypot(x - p.x, z - p.z);
    const inBox =
      p.zoneBox &&
      x >= p.zoneBox.minX &&
      x <= p.zoneBox.maxX &&
      z >= p.zoneBox.minZ &&
      z <= p.zoneBox.maxZ;
    if ((d <= p.radius || inBox) && d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}
