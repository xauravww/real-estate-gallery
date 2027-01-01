import * as THREE from 'three';

// Invisible click targets painted over the real facade zones so a visitor standing on the street
// can click a floor and fly straight in. Geometry is aligned 1:1 with the actual building shell
// in buildVilla.js — the ground target sits on the 8.12 m living-room glass wall, the upper target
// on the 6.88 m master-suite glass wall, and the roof target on the rooftop slab.
export const FLOOR_HOTSPOTS = [
  {
    id: 'ground',
    label: 'Ground floor',
    viewpoint: 'living',
    door: 'ground',
    center: [0.56, 1.74, -1.18],
    size: [8.12, 2.92, 0.5],
  },
  {
    id: 'upper',
    label: 'First floor',
    viewpoint: 'bedroom',
    door: 'upper',
    center: [-0.7, 5.41, -1.98],
    size: [6.88, 2.86, 0.5],
  },
  {
    id: 'roof',
    label: 'Rooftop terrace',
    viewpoint: 'rooftop',
    door: null,
    center: [-2.6, 7.85, -3.6],
    size: [14.4, 0.5, 7.4],
  },
];

export function buildFloorHotspots() {
  const group = new THREE.Group();
  group.name = 'FloorClickTargets';

  const material = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
    side: THREE.DoubleSide,
  });

  const picker = []; // raycast targets
  const meshes = new Map();

  for (const spec of FLOOR_HOTSPOTS) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...spec.size), material);
    mesh.position.set(...spec.center);
    mesh.name = `floorTarget_${spec.id}`;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = -1;
    mesh.userData.floorId = spec.id;
    mesh.userData.floorLabel = spec.label;
    mesh.userData.viewpoint = spec.viewpoint;
    mesh.userData.door = spec.door;
    group.add(mesh);
    picker.push(mesh);
    meshes.set(spec.id, mesh);
  }

  return {
    group,
    picker,
    material,
    setHighlight(id) {
      // Kept as a no-op hook: the hover cue is drawn by the UI cursor, not extra geometry.
      return id;
    },
    dispose() {
      picker.forEach((m) => m.geometry.dispose());
      material.dispose();
    },
  };
}
