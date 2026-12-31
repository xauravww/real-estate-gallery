// Drop-in registry for real .glb models and scanned PBR textures.
// Keep `enabled: false` until you place the file in `public/models/` or `public/textures/`
// so the app stays at zero 404 console errors while using procedural fallbacks.

export const MODEL_MANIFEST = {
  suv: {
    enabled: true,
    url: '/models/low_poly_off-road_suv__game_ready_vehicle.glb',
    anchor: 'suv',
    targetSize: 4.5,
    fitAxis: 'z',
    rotationY: 0,
    offsetY: 0,
  },
  livingSofa: {
    enabled: false,
    url: '/models/living_sofa.glb',
    anchor: 'livingSofa',
    targetSize: 3.3,
    fitAxis: 'x',
    rotationY: 0,
    offsetY: 0,
  },
  diningSet: {
    enabled: false,
    url: '/models/dining_set.glb',
    anchor: 'diningSet',
    targetSize: 2.3,
    fitAxis: 'z',
    rotationY: 0,
    offsetY: 0,
  },
  masterBed: {
    enabled: false,
    url: '/models/master_bed.glb',
    anchor: 'masterBed',
    targetSize: 2.4,
    fitAxis: 'x',
    rotationY: 0,
    offsetY: 0,
  },
  heroTree: {
    enabled: false,
    url: '/models/tree.glb',
    anchor: 'heroTrees',
    instanceAll: true,
    targetSize: 6.2,
    fitAxis: 'y',
    rotationY: 0,
    offsetY: 0,
  },
};

// Optional scanned PBR texture sets (e.g. Poly Haven / ambientCG 1K-2K JPG/WebP maps).
// Color maps are automatically tagged SRGBColorSpace; normal/roughness stay linear.
export const PBR_TEXTURE_OVERRIDES = {
  stucco: {
    enabled: false,
    color: '/textures/stucco_color.jpg',
    normal: '/textures/stucco_normal.jpg',
    roughness: '/textures/stucco_roughness.jpg',
    repeat: [2.2, 1.4],
  },
  travertine: {
    enabled: false,
    color: '/textures/travertine_color.jpg',
    normal: '/textures/travertine_normal.jpg',
    roughness: '/textures/travertine_roughness.jpg',
    repeat: [1.5, 1.5],
  },
  woodDeck: {
    enabled: false,
    color: '/textures/wood_color.jpg',
    normal: '/textures/wood_normal.jpg',
    roughness: '/textures/wood_roughness.jpg',
    repeat: [2.2, 2.2],
  },
  paver: {
    enabled: false,
    color: '/textures/paver_color.jpg',
    normal: '/textures/paver_normal.jpg',
    roughness: '/textures/paver_roughness.jpg',
    repeat: [2.0, 4.2],
  },
  grass: {
    enabled: false,
    color: '/textures/grass_color.jpg',
    normal: '/textures/grass_normal.jpg',
    roughness: '/textures/grass_roughness.jpg',
    repeat: [5, 5],
  },
};
