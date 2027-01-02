// Curated continuous auto-tour. Each leg is one continuous camera arc (Catmull-Rom in world
// space) with a matching look-at curve. Waypoints are hand-placed against the real building
// geometry so the camera only ever passes through genuine openings:
//   - ground slider gap  : x 0.56 .. 2.55  at z = -1.18  (centre x = 1.55)
//   - upper slider gap   : x -0.70 .. 0.98 at z = -1.98  (centre x = 0.14)
//   - master -> bath door: x -4.70 .. -3.70 at z = -4.12 .. -3.28
// Between the ground and upper floor the camera rises OUTSIDE the facade, because the
// mid-slab is solid above the decorative staircase — there is no flyable stairwell.
// Every leg ends exactly where the next begins, so the tour is one unbroken glide.

const GAP_X = 1.55; // ground-floor sliding-door opening centre
const UPPER_GAP_X = 0.14; // first-floor sliding-door opening centre

export const TOUR_LEGS = [
  {
    id: 'arrival',
    label: 'Arrival from the street',
    viewpoint: 'exterior',
    duration: 9.2,
    dwell: 2.0,
    positions: [
      [17.4, 6.4, 20.6],
      [12.6, 3.4, 15.2],
      [9.2, 2.3, 10.2],
      [5.6, 2.1, 6.4],
      [3.6, 1.95, 3.2],
    ],
    targets: [
      [-0.6, 2.75, -0.6],
      [-0.8, 2.5, -1.2],
      [-0.6, 2.2, -1.6],
      [0.4, 1.9, -2.0],
      [1.2, 1.75, -2.4],
    ],
  },
  {
    id: 'poolside',
    label: 'Pool terrace',
    viewpoint: 'poolside',
    duration: 8.4,
    dwell: 2.2,
    positions: [
      [3.6, 1.95, 3.2],
      [5.4, 2.1, 6.2],
      [7.6, 2.2, 9.6],
      [9.4, 2.15, 12.2],
      [11.8, 2.15, 13.8],
    ],
    targets: [
      [1.2, 1.75, -2.4],
      [0.0, 2.0, -1.8],
      [-0.6, 2.2, -1.6],
      [-0.8, 2.3, -1.5],
      [-0.8, 2.35, -1.5],
    ],
  },
  {
    id: 'enter_living',
    label: 'Living room, glass door opens',
    duration: 9.6,
    dwell: 2.0,
    doors: ['ground'],
    viewpoint: 'living',
    positions: [
      [11.8, 2.15, 13.8],
      [8.4, 2.05, 8.6],
      [5.2, 1.95, 4.6],
      [GAP_X, 1.86, 1.4],
      [GAP_X, 1.83, -1.35],
      [GAP_X + 0.6, 1.86, -2.6],
      [3.4, 1.92, -1.75],
    ],
    targets: [
      [-0.8, 2.35, -1.5],
      [-0.4, 2.0, -2.0],
      [1.0, 1.8, -2.6],
      [1.2, 1.7, -3.2],
      [0.6, 1.6, -3.8],
      [-0.6, 1.5, -4.4],
      [-1.1, 1.38, -4.85],
    ],
  },
  {
    id: 'living_kitchen',
    label: 'Living & open kitchen',
    viewpoint: 'living',
    duration: 8.6,
    dwell: 2.2,
    positions: [
      [3.4, 1.92, -1.75],
      [1.6, 1.9, -2.5],
      [-0.4, 1.92, -3.6],
      [-2.4, 1.92, -4.9],
      [-2.9, 1.9, -5.4],
    ],
    targets: [
      [-1.1, 1.38, -4.85],
      [-2.0, 1.3, -5.2],
      [-3.4, 1.25, -5.8],
      [-5.2, 1.25, -6.2],
      [-5.6, 1.2, -6.0],
    ],
  },
  {
    id: 'rise_to_master',
    label: 'First floor, glass door opens',
    duration: 10.6,
    dwell: 2.2,
    doors: ['ground', 'upper'],
    viewpoint: 'bedroom',
    positions: [
      [-2.9, 1.9, -5.4],
      [-0.6, 1.86, -3.4],
      [GAP_X, 1.83, -1.9],
      [GAP_X, 1.86, 0.2],
      [2.2, 3.0, 1.9],
      [1.6, 5.1, 2.6],
      [0.6, 5.6, 1.6],
      [UPPER_GAP_X, 5.5, -0.4],
      [UPPER_GAP_X, 5.5, -2.3],
      [-1.45, 5.58, -2.95],
    ],
    targets: [
      [-5.6, 1.2, -6.0],
      [0.6, 1.6, -3.4],
      [1.4, 1.7, -3.0],
      [1.2, 2.2, -2.6],
      [0.6, 3.6, -1.4],
      [0.2, 4.6, -1.6],
      [0.1, 5.0, -2.2],
      [-0.2, 4.9, -4.6],
      [-0.3, 4.9, -5.6],
      [-0.25, 4.88, -5.65],
    ],
  },
  {
    id: 'to_bath',
    label: 'Master en-suite bathroom',
    duration: 8.2,
    dwell: 2.2,
    viewpoint: 'bathroom',
    positions: [
      [-1.45, 5.58, -2.95],
      [-2.4, 5.5, -3.3],
      [-3.6, 5.5, -3.72],
      [-4.2, 5.5, -3.72],
      [-5.0, 5.52, -3.4],
      [-5.15, 5.55, -2.95],
    ],
    targets: [
      [-0.25, 4.88, -5.65],
      [-3.2, 5.0, -4.6],
      [-5.4, 5.0, -4.9],
      [-6.6, 4.95, -5.2],
      [-7.0, 4.95, -5.5],
      [-7.0, 4.95, -5.65],
    ],
  },
  {
    id: 'to_rooftop',
    label: 'Balcony & rooftop terrace',
    duration: 11.2,
    dwell: 2.6,
    doors: ['upper'],
    viewpoint: 'rooftop',
    positions: [
      [-5.15, 5.55, -2.95],
      [-4.2, 5.5, -3.72],
      [-2.4, 5.52, -3.3],
      [UPPER_GAP_X, 5.5, -2.4],
      [UPPER_GAP_X, 5.5, -1.5],
      [2.6, 5.6, -0.4],
      [4.4, 7.4, 1.6],
      [5.2, 10.4, 3.6],
      [5.4, 12.2, 6.2],
    ],
    targets: [
      [-7.0, 4.95, -5.65],
      [-4.6, 4.9, -4.4],
      [-2.0, 4.9, -3.6],
      [-0.4, 4.9, -3.6],
      [-1.2, 4.8, -3.4],
      [-2.6, 4.8, -3.2],
      [-3.2, 6.4, -3.2],
      [-3.2, 7.8, -3.4],
      [-3.2, 8.2, -3.5],
    ],
  },
];

// Gray 6 ft (1.83 m) architectural scale figure — parked spots inside each zone,
// verified clear of the SOLID_BOXES in walkCollision.js so it can never stand inside furniture.
export const SCALE_FIGURE_SPOTS = {
  exterior: { x: 1.2, y: 0.22, z: 1.2, yaw: -0.85 },
  living: { x: -2.6, y: 0.28, z: -3.4, yaw: 0.75 },
  bedroom: { x: -3.2, y: 3.98, z: -3.2, yaw: 0.55 },
  bathroom: { x: -6.4, y: 3.98, z: -3.0, yaw: 0.9 },
  balcony: { x: 1.2, y: 3.98, z: 0.4, yaw: -0.45 },
  rooftop: { x: -1.6, y: 7.6, z: -1.2, yaw: 0.5 },
};
