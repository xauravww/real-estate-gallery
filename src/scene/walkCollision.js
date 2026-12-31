// Collision & walkable floor/stair definitions for First-Person Walk mode.
// Keeps the user grounded (gravity + step-up on stairs/decks) and prevents walking
// through exterior walls, plot boundaries, pool basin, or room walls.

export const WALK_SPAWNS = {
  exterior: { x: 11.2, y: 0.0, z: 12.2, yaw: 0.58 },
  living: { x: 3.1, y: 0.28, z: -2.4, yaw: 0.72 },
  bedroom: { x: 1.65, y: 3.98, z: -3.15, yaw: 0.55 },
  balcony: { x: -5.3, y: 3.98, z: -3.8, yaw: -1.35 },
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
    radius: 2.4,
  },
  {
    id: 'exit_living',
    label: 'Exit to Courtyard',
    fromZone: 'living',
    toZone: 'exterior',
    x: -4.4,
    z: -1.65,
    radius: 2.1,
  },
  // Portal triggers near entry/stairs/lift/doors so the user can pick Stairs or Lift manually
  {
    id: 'climb_master_stairs',
    label: 'Climb Stairs to Master',
    fromZone: 'living',
    toZone: 'bedroom',
    x: 4.15,
    z: -3.2,
    radius: 2.9,
  },
  {
    id: 'lift_master_from_living',
    label: 'Take Lift to Master',
    fromZone: 'living',
    toZone: 'bedroom',
    x: 4.45,
    z: -5.85,
    radius: 1.45,
  },
  {
    id: 'descend_living_stairs',
    label: 'Descend Stairs to Living',
    fromZone: 'bedroom',
    toZone: 'living',
    x: 2.85,
    z: -3.6,
    radius: 1.9,
  },
  {
    id: 'go_balcony',
    label: 'Step onto Balcony',
    fromZone: 'bedroom',
    toZone: 'balcony',
    x: -3.25,
    z: -4.2,
    radius: 2.0,
  },
  {
    id: 'enter_west_wing_gate',
    label: 'Enter West Wing',
    fromZone: 'balcony',
    toZone: 'bedroom',
    x: -4.35,
    z: -4.2,
    radius: 2.1,
  },
  {
    id: 'go_rooftop_lift',
    label: 'Take Lift to Rooftop',
    fromZone: 'bedroom',
    toZone: 'rooftop',
    x: 2.65,
    z: -4.4,
    radius: 1.9,
  },
  {
    id: 'stairs_down_master',
    label: 'Stairs Down',
    fromZone: 'bedroom',
    toZone: 'living',
    x: 3.05,
    z: -4.2,
    radius: 2.1,
  },
  {
    id: 'go_rooftop_stairs',
    label: 'Roof Access Hatch',
    fromZone: 'bedroom',
    toZone: 'rooftop',
    x: 1.45,
    z: -3.45,
    radius: 1.7,
  },
  {
    id: 'back_master_lift',
    label: 'Take Lift to Master',
    fromZone: 'rooftop',
    toZone: 'bedroom',
    x: 2.2,
    z: -4.4,
    radius: 2.0,
  },
  {
    id: 'back_master_stairs',
    label: 'Descend to Master',
    fromZone: 'rooftop',
    toZone: 'bedroom',
    x: 0.4,
    z: -3.5,
    radius: 1.8,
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
  // Upper floor master suite (extended West to -5.9)
  { minX: -5.9, maxX: 3.28, minZ: -7.08, maxZ: -2.08, topY: 3.98 },
  // Mid-slab balcony & East pergola terrace deck (y = 3.98)
  { minX: -12.6, maxX: 7.2, minZ: -2.15, maxZ: 1.55, topY: 3.98 },
  { minX: 3.2, maxX: 7.2, minZ: -7.6, maxZ: 1.55, topY: 3.98 },
  // Upper floor balcony / terrace deck slab (front & west balcony so stepping out stays at 3.98)
  { minX: -11.5, maxX: 7.1, minZ: -7.2, maxZ: 1.55, topY: 3.98 },
  // Rooftop terrace slab
  { minX: -10.0, maxX: 5.0, minZ: -7.7, maxZ: 0.3, topY: 7.6 },
];

// Solid AABB blockers (walls, pool basin, furniture cores, boundary walls).
export const SOLID_BOXES = [
  // Plot boundary walls (leaving driveway gate & pedestrian gate open)
  { minX: -14.4, maxX: 14.4, minZ: -11.45, maxZ: -10.55, minY: 0, maxY: 2.8 },
  { minX: -14.4, maxX: -13.6, minZ: -11.3, maxZ: 13.4, minY: 0, maxY: 2.8 },
  { minX: 13.65, maxX: 14.35, minZ: -11.2, maxZ: 13.3, minY: 0, maxY: 2.4 },
  { minX: -14.0, maxX: -12.3, minZ: 12.68, maxZ: 13.32, minY: 0, maxY: 2.4 },
  { minX: -7.1, maxX: -5.6, minZ: 12.68, maxZ: 13.32, minY: 0, maxY: 2.4 },
  { minX: -3.6, maxX: 14.1, minZ: 12.68, maxZ: 13.32, minY: 0, maxY: 2.4 },

  // Swimming pool basin & coping rim
  { minX: 1.4, maxX: 9.6, minZ: 2.58, maxZ: 7.82, minY: -2, maxY: 0.45 },

  // Jeep / SUV collision box (around anchor_suv at x: -9.5, z: -3.2) so Walk Mode cannot pass through
  { minX: -11.35, maxX: -7.65, minZ: -6.15, maxZ: -0.25, minY: 0, maxY: 2.55 },

  // Ground floor exterior walls (with doorway gap at X: -5.35..-3.45 on front wall)
  { minX: -6.35, maxX: 5.55, minZ: -7.65, maxZ: -7.25, minY: 0.28, maxY: 3.65 },
  { minX: -6.35, maxX: -5.92, minZ: -7.5, maxZ: -1.0, minY: 0.28, maxY: 3.65 },
  { minX: 5.12, maxX: 5.55, minZ: -7.5, maxZ: -1.0, minY: 0.28, maxY: 3.65 },
  { minX: -6.35, maxX: -5.32, minZ: -1.32, maxZ: -0.85, minY: 0.28, maxY: 3.65 },
  { minX: -3.52, maxX: 5.5, minZ: -1.32, maxZ: -0.85, minY: 0.28, maxY: 3.65 },

  // Rear NW powder annex blocker (outside living room, clear of TV & stairs)
  { minX: -4.45, maxX: -1.95, minZ: -8.8, maxZ: -7.4, minY: 0, maxY: 3.35 },

  // Ground floor interior furniture blockers
  { minX: -1.8, maxX: 1.5, minZ: -5.3, maxZ: -3.85, minY: 0.28, maxY: 1.35 },
  { minX: -0.7, maxX: 1.0, minZ: -3.75, maxZ: -2.8, minY: 0.28, maxY: 1.0 },
  { minX: -5.65, maxX: -2.75, minZ: -7.15, maxZ: -4.75, minY: 0.28, maxY: 1.4 },
  { minX: 1.9, maxX: 4.1, minZ: -6.2, maxZ: -4.0, minY: 0.28, maxY: 1.3 },
  // Staircase & lift enclosure blocker so Walk Mode cannot climb or walk through stairs
  { minX: 3.82, maxX: 5.25, minZ: -7.25, maxZ: -2.05, minY: 0.28, maxY: 7.7 },

  // Upper floor master suite walls
  // Upper floor master suite walls
  // Balcony outer glass balustrade blockers (so Walk Mode stays on the balcony)
  { minX: -12.6, maxX: 7.2, minZ: 1.38, maxZ: 1.62, minY: 3.98, maxY: 5.15 },
  { minX: 6.95, maxX: 7.2, minZ: -7.6, maxZ: 1.6, minY: 3.98, maxY: 5.15 },
  // West wing / slat-box enclosure blockers (prevent walking through left side or walls)
  { minX: -9.45, maxX: -9.0, minZ: -7.1, maxZ: -0.35, minY: 3.98, maxY: 7.45 },
  { minX: -9.45, maxX: -4.1, minZ: -0.65, maxZ: -0.35, minY: 3.98, maxY: 7.45 },
  { minX: -9.45, maxX: -4.1, minZ: -7.1, maxZ: -6.75, minY: 3.98, maxY: 7.45 },
  { minX: -4.45, maxX: -4.1, minZ: -7.1, maxZ: -4.85, minY: 3.98, maxY: 7.45 },
  { minX: -4.45, maxX: -4.1, minZ: -3.55, maxZ: -0.45, minY: 3.98, maxY: 7.45 },
  { minX: -4.22, maxX: 3.62, minZ: -7.45, maxZ: -7.05, minY: 3.98, maxY: 7.3 },
  { minX: -4.22, maxX: 3.62, minZ: -7.45, maxZ: -7.05, minY: 3.98, maxY: 7.3 },
  { minX: -4.24, maxX: -3.84, minZ: -7.25, maxZ: -1.75, minY: 3.98, maxY: 7.3 },
  { minX: 3.24, maxX: 3.64, minZ: -7.25, maxZ: -1.75, minY: 3.98, maxY: 7.3 },
  { minX: -4.2, maxX: 3.6, minZ: -2.18, maxZ: -1.72, minY: 3.98, maxY: 7.3 },

  // Upper floor master bed, landing partition & wardrobe blockers
  { minX: -1.5, maxX: 1.0, minZ: -6.65, maxZ: -4.35, minY: 3.98, maxY: 5.2 },
  { minX: 1.98, maxX: 2.12, minZ: -7.1, maxZ: -5.55, minY: 3.98, maxY: 7.2 },
  { minX: 1.98, maxX: 2.12, minZ: -3.55, maxZ: -2.1, minY: 3.98, maxY: 7.2 },
  { minX: -5.86, maxX: -5.22, minZ: -5.75, maxZ: -3.55, minY: 3.98, maxY: 7.2 },

  // Balcony glass balustrade guard blockers (at y = 3.98) so Walk Mode stays on the balcony
  { minX: -11.8, maxX: 7.1, minZ: 1.32, maxZ: 1.65, minY: 3.98, maxY: 5.2 },
  { minX: 6.9, maxX: 7.25, minZ: -7.3, maxZ: 1.6, minY: 3.98, maxY: 5.2 },
  { minX: -11.8, maxX: -11.4, minZ: -7.3, maxZ: 1.6, minY: 3.98, maxY: 5.2 },

  // Hero trees (plot bounds) collision blockers
  { minX: 10.6, maxX: 12.6, minZ: -0.6, maxZ: 1.4, minY: 0, maxY: 5.5 },
  { minX: 10.5, maxX: 12.5, minZ: -8.8, maxZ: -6.8, minY: 0, maxY: 5.5 },
  { minX: -12.6, maxX: -10.6, minZ: -9.5, maxZ: -7.5, minY: 0, maxY: 5.5 },
  { minX: 1.8, maxX: 3.8, minZ: -10.2, maxZ: -8.2, minY: 0, maxY: 5.5 },
  { minX: 10.6, maxX: 12.6, minZ: 9.6, maxZ: 11.6, minY: 0, maxY: 5.5 },

  // Outdoor hedges collision blockers
  { minX: 2.5, maxX: 12.8, minZ: 11.6, maxZ: 12.6, minY: 0, maxY: 1.6 },
  { minX: 12.5, maxX: 13.5, minZ: 1.2, maxZ: 8.1, minY: 0, maxY: 1.6 },
  { minX: 12.5, maxX: 13.5, minZ: -6.1, maxZ: -0.7, minY: 0, maxY: 1.6 },
  { minX: -2.7, maxX: 2.8, minZ: 8.35, maxZ: 9.35, minY: 0, maxY: 1.4 },

  // Indoor potted plants collision blockers
  { minX: -5.95, maxX: -4.95, minZ: -2.25, maxZ: -1.25, minY: 0.28, maxY: 2.4 },
  { minX: 4.15, maxX: 5.15, minZ: -7.15, maxZ: -6.15, minY: 0.28, maxY: 2.4 },
  { minX: -3.98, maxX: -2.98, minZ: -2.88, maxZ: -1.88, minY: 3.98, maxY: 6.0 },
  { minX: 2.35, maxX: 3.35, minZ: -7.05, maxZ: -6.05, minY: 3.98, maxY: 6.0 },
];

export function sampleFloorY(x, z, currentY) {
  let bestY = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < WALK_SURFACES.length; i++) {
    const s = WALK_SURFACES[i];
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      const diff = Math.abs(s.topY - currentY);
      // Allow smooth step-up (<= 0.45m) and stay on current floor slab unless transitioning
      if (diff < bestDiff && s.topY <= currentY + 0.55) {
        bestDiff = diff;
        bestY = s.topY;
      }
    }
  }
  return bestY;
}

export function resolveWalkCollision(x, y, z, radius = 0.36) {
  let nx = x;
  let nz = z;
  const eyeTop = y + 1.65;

  for (let i = 0; i < SOLID_BOXES.length; i++) {
    const b = SOLID_BOXES[i];
    if (eyeTop < b.minY + 0.12 || y > b.maxY - 0.1) continue;

    const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = radius - dist;
      nx += (dx / dist) * push;
      nz += (dz / dist) * push;
    }
  }

  return { x: nx, z: nz };
}

export function findNearestPortal(x, y, z, zone) {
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
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= p.radius) return p;
  }
  return null;
}
