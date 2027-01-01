import * as THREE from 'three';

export function createSceneMaterials(textures) {
  // Fine anisotropic brushed-metal PBR maps (gives bronzeFrame, brass & chrome real satin grain & micro-patina)
  const bSize = 256;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = bSize; rCanvas.height = bSize;
  const rCtx = rCanvas.getContext('2d');
  const rImg = rCtx.createImageData(bSize, bSize);
  const nCanvas = document.createElement('canvas');
  nCanvas.width = bSize; nCanvas.height = bSize;
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(bSize, bSize);
  const hashB = (x, y) => {
    const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let y = 0; y < bSize; y++) {
    const rowStreak = hashB(1, y);
    for (let x = 0; x < bSize; x++) {
      const fine = hashB(x * 0.15, y);
      const val = rowStreak * 0.65 + fine * 0.35;
      const idx = (y * bSize + x) * 4;
      const rb = Math.round(145 + val * 95);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rb; rImg.data[idx + 3] = 255;
      const ny = Math.round(128 + (val - 0.5) * 42);
      nImg.data[idx] = 128; nImg.data[idx + 1] = ny; nImg.data[idx + 2] = 255; nImg.data[idx + 3] = 255;
    }
  }
  rCtx.putImageData(rImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  const brushedRoughTex = new THREE.CanvasTexture(rCanvas);
  brushedRoughTex.wrapS = brushedRoughTex.wrapT = THREE.RepeatWrapping;
  brushedRoughTex.repeat.set(3, 3);
  const brushedNormalTex = new THREE.CanvasTexture(nCanvas);
  brushedNormalTex.wrapS = brushedNormalTex.wrapT = THREE.RepeatWrapping;
  brushedNormalTex.repeat.set(3, 3);

  const mats = {
    stucco: new THREE.MeshStandardMaterial({
      map: textures.stucco.color,
      normalMap: textures.stucco.normal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: textures.stucco.roughness,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.68,
      dithering: true,
    }),
    stuccoWarm: new THREE.MeshStandardMaterial({
      color: 0xe6d6bf,
      map: textures.stucco.color,
      normalMap: textures.stucco.normal,
      normalScale: new THREE.Vector2(1.28, 1.28),
      roughnessMap: textures.stucco.roughness,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.68,
      dithering: true,
    }),
    travertine: new THREE.MeshStandardMaterial({
      map: textures.travertine.color,
      normalMap: textures.travertine.normal,
      normalScale: new THREE.Vector2(1.38, 1.38),
      roughnessMap: textures.travertine.roughness,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.82,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xd9d4cb,
      map: textures.concrete.color,
      normalMap: textures.concrete.normal,
      normalScale: new THREE.Vector2(1.32, 1.32),
      roughnessMap: textures.concrete.roughness,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.72,
    }),
    concreteDark: new THREE.MeshStandardMaterial({
      color: 0x5c5a54,
      map: textures.concrete.color,
      normalMap: textures.concrete.normal,
      normalScale: new THREE.Vector2(1.22, 1.22),
      roughnessMap: textures.concrete.roughness,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.76,
    }),
    woodDeck: new THREE.MeshStandardMaterial({
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: textures.wood.roughness,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.85,
    }),
    woodSlat: new THREE.MeshStandardMaterial({
      color: 0xbf8a5a,
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(1.18, 1.18),
      roughness: 0.62,
      metalness: 0.0,
      envMapIntensity: 0.78,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: 0x62402a,
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(1.18, 1.18),
      roughness: 0.54,
      metalness: 0.02,
      envMapIntensity: 0.82,
    }),
    bronzeFrame: new THREE.MeshStandardMaterial({
      color: 0x2a2520,
      roughnessMap: brushedRoughTex,
      normalMap: brushedNormalTex,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.48,
      metalness: 0.62,
      envMapIntensity: 0.58,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xc9a672,
      roughnessMap: brushedRoughTex,
      normalMap: brushedNormalTex,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.34,
      metalness: 0.92,
      envMapIntensity: 1.38,
    }),
    // True Low-E architectural glass reflecting the live Preetham sky PMREM
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x1b2932,
      roughness: 0.04,
      metalness: 0.14,
      reflectivity: 1.0,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.42,
      envMapIntensity: 1.75,
      depthWrite: false,
    }),
    balustradeGlass: new THREE.MeshPhysicalMaterial({
      color: 0x9fc0d0,
      roughness: 0.05,
      metalness: 0.06,
      reflectivity: 0.95,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24,
      envMapIntensity: 1.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    sheerCurtain: new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      emissive: 0xffcfa0,
      emissiveIntensity: 0.18,
      roughness: 0.95,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    }),
    paver: new THREE.MeshStandardMaterial({
      map: textures.paver.color,
      normalMap: textures.paver.normal,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: textures.paver.roughness,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    copingStone: new THREE.MeshStandardMaterial({
      color: 0xe3dcd0,
      map: textures.travertine.color,
      normalMap: textures.travertine.normal,
      normalScale: new THREE.Vector2(1.22, 1.22),
      roughnessMap: textures.travertine.roughness,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.84,
    }),
    grass: new THREE.MeshStandardMaterial({
      map: textures.grass.color,
      normalMap: textures.grass.normal,
      normalScale: new THREE.Vector2(1.5, 1.5),
      roughnessMap: textures.grass.roughness,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.54,
    }),
    grassOuter: new THREE.MeshStandardMaterial({
      color: 0x7b8864,
      map: textures.grass.color,
      normalMap: textures.grass.normal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.98,
      metalness: 0.0,
      envMapIntensity: 0.45,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      map: textures.asphalt.color,
      normalMap: textures.asphalt.normal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: textures.asphalt.roughness,
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.65,
    }),
    poolTile: new THREE.MeshStandardMaterial({
      map: textures.poolTile.color,
      normalMap: textures.poolTile.normal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.poolTile.roughness,
      roughness: 1.0,
      metalness: 0.04,
    }),
    interiorLiving: new THREE.MeshStandardMaterial({
      map: textures.livingBackdrop,
      emissiveMap: textures.livingBackdrop,
      emissive: 0xffd296,
      emissiveIntensity: 0.9,
      roughness: 0.88,
    }),
    interiorBedroom: new THREE.MeshStandardMaterial({
      map: textures.bedroomBackdrop,
      emissiveMap: textures.bedroomBackdrop,
      emissive: 0xffd296,
      emissiveIntensity: 0.85,
      roughness: 0.88,
    }),
    interiorWall: new THREE.MeshStandardMaterial({
      color: 0xf1e7d8,
      map: textures.stucco.color,
      normalMap: textures.stucco.normal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.stucco.roughness,
      emissive: 0xffc680,
      emissiveIntensity: 0.0,
      roughness: 0.95,
      envMapIntensity: 0.65,
      dithering: true,
    }),
    interiorCeilingGlow: new THREE.MeshStandardMaterial({
      color: 0xfff5e2,
      emissive: 0xffc878,
      emissiveIntensity: 1.1,
      roughness: 0.35,
    }),
    soffitGlow: new THREE.MeshStandardMaterial({
      color: 0xfff3d8,
      emissive: 0xffb85c,
      emissiveIntensity: 1.0,
      roughness: 0.3,
    }),
    bollardGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: 0xffb85c,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
    poolLed: new THREE.MeshStandardMaterial({
      color: 0x8ef9ff,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    }),
    plaque: new THREE.MeshStandardMaterial({
      map: textures.plaqueTex,
      roughness: 0.42,
      metalness: 0.35,
    }),
    fabricLinen: new THREE.MeshStandardMaterial({
      color: 0xebe3d5,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.56,
    }),
    fabricTaupe: new THREE.MeshStandardMaterial({
      color: 0x8f8172,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.56,
    }),
    fabricTeal: new THREE.MeshStandardMaterial({
      color: 0x355e66,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.56,
    }),
    // Alpha-cutout botanical leaf cluster card (DoubleSide so canopies look airy & real!)
    leafCard: new THREE.MeshStandardMaterial({
      map: textures.leafCluster,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.0,
    }),
    trunk: new THREE.MeshStandardMaterial({
      color: 0x4f3a2a,
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.94,
    }),
    carPaint: new THREE.MeshPhysicalMaterial({
      color: 0x222931,
      roughness: 0.16,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5,
    }),
    carGlass: new THREE.MeshPhysicalMaterial({
      color: 0x0c131a,
      roughness: 0.04,
      metalness: 0.12,
      reflectivity: 1.0,
      clearcoat: 1.0,
      envMapIntensity: 1.8,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x191b1e,
      roughness: 0.9,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe6ecf2,
      roughnessMap: brushedRoughTex,
      normalMap: brushedNormalTex,
      normalScale: new THREE.Vector2(0.16, 0.16),
      roughness: 0.18,
      metalness: 0.96,
      envMapIntensity: 1.45,
    }),
    solarPanel: new THREE.MeshPhysicalMaterial({
      color: 0x142236,
      roughness: 0.14,
      metalness: 0.55,
      clearcoat: 0.9,
      envMapIntensity: 1.35,
    }),
    shadowDisc: new THREE.MeshBasicMaterial({
      map: textures.shadowDisc,
      transparent: true,
      depthWrite: false,
    }),
  };

  // Real-world metric tile size (meters per UV repeat) for distortion-free triplanar box UVs
  const WORLD_TILE_SIZES = {
    stucco: 2.6,
    stuccoWarm: 2.6,
    interiorWall: 2.8,
    travertine: 2.2,
    copingStone: 1.8,
    concrete: 2.8,
    concreteDark: 2.4,
    woodDeck: 2.2,
    woodSlat: 1.4,
    woodDark: 1.4,
    paver: 2.2,
    asphalt: 3.4,
  };
  Object.entries(WORLD_TILE_SIZES).forEach(([k, size]) => {
    if (mats[k]) mats[k].userData.worldTileSize = size;
  });

  return {
    ...mats,
    dispose() {
      brushedRoughTex.dispose();
      brushedNormalTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}
