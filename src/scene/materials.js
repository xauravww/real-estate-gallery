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
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: textures.stucco.roughness,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.72,
      dithering: true,
    }),
    stuccoWarm: new THREE.MeshStandardMaterial({
      color: 0xe6d6bf,
      map: textures.stucco.color,
      normalMap: textures.stucco.normal,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: textures.stucco.roughness,
      roughness: 1.0,
      metalness: 0.0,
      envMapIntensity: 0.72,
      dithering: true,
    }),
    travertine: new THREE.MeshStandardMaterial({
      map: textures.travertine.color,
      normalMap: textures.travertine.normal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.travertine.roughness,
      roughness: 1.0,
      metalness: 0.02,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: textures.concrete.color,
      normalMap: textures.concrete.normal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.concrete.roughness,
      roughness: 1.0,
      metalness: 0.02,
    }),
    concreteDark: new THREE.MeshStandardMaterial({
      color: 0x52514c,
      map: textures.concrete.color,
      normalMap: textures.concrete.normal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.concrete.roughness,
      roughness: 1.0,
      metalness: 0.04,
    }),
    woodDeck: new THREE.MeshStandardMaterial({
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: textures.wood.roughness,
      roughness: 1.0,
      metalness: 0.0,
    }),
    woodSlat: new THREE.MeshStandardMaterial({
      color: 0xbf8a5a,
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.62,
      metalness: 0.0,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: 0x5c3c27,
      map: textures.wood.color,
      normalMap: textures.wood.normal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.56,
      metalness: 0.02,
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
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.paver.roughness,
      roughness: 1.0,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    copingStone: new THREE.MeshStandardMaterial({
      color: 0xe3dcd0,
      map: textures.travertine.color,
      normalMap: textures.travertine.normal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.72,
      metalness: 0.0,
    }),
    grass: new THREE.MeshStandardMaterial({
      map: textures.grass.color,
      normalMap: textures.grass.normal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.grass.roughness,
      roughness: 1.0,
      metalness: 0.0,
    }),
    grassOuter: new THREE.MeshStandardMaterial({
      color: 0x6f7c58,
      map: textures.grass.color,
      roughness: 0.98,
      metalness: 0.0,
    }),
    asphalt: new THREE.MeshStandardMaterial({
      map: textures.asphalt.color,
      normalMap: textures.asphalt.normal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: textures.asphalt.roughness,
      roughness: 1.0,
      metalness: 0.02,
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
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughnessMap: textures.stucco.roughness,
      emissive: 0xffc680,
      emissiveIntensity: 0.05,
      roughness: 0.96,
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

  return {
    ...mats,
    dispose() {
      brushedRoughTex.dispose();
      brushedNormalTex.dispose();
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}
