import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const SKIP_NAME_RE = /glass|mirror|water|sky|glow|led|bulb|halo|shadowdisc|walkfloor|hotspot|scalefigure|slidingglassleaf|anchor_/i;
const SKIP_MAT_RE = /glass|mirror|water|glow|led|emissive|shadowdisc|leafcard|curtain|sheer/i;

function isTransparentMat(mat) {
  if (!mat) return true;
  if (mat.transparent && (mat.opacity ?? 1) < 0.92) return true;
  if ((mat.transmission ?? 0) > 0.05) return true;
  if ((mat.alphaTest ?? 0) > 0.05) return true;
  return false;
}

function isEmissiveGlowMat(mat) {
  if (!mat) return false;
  return Boolean(mat.emissive && mat.emissiveIntensity > 0.35 && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.1);
}

function isExcludedHierarchy(obj, stopAt) {
  let cur = obj;
  while (cur && cur !== stopAt) {
    const nm = cur.name || '';
    if (SKIP_NAME_RE.test(nm) || cur.userData?.noBake || cur.userData?.slidingLeaf) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

/**
 * Tags every opaque static architectural mesh inside `villaGroup` with a deterministic
 * `userData.lmId` so Blender Cycles can unwrap a shared non-overlapping UV1 atlas and
 * Three.js can swap the UV1 geometry back in while keeping live crisp PBR materials.
 */
export function tagBakeableMeshes(villaGroup) {
  const meshMap = new Map();
  let idx = 0;

  villaGroup.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh || obj.isSprite) return;
    if (!obj.visible || !obj.geometry?.attributes?.position) return;
    if (Array.isArray(obj.material)) return;
    if (isExcludedHierarchy(obj, villaGroup)) return;

    const mat = obj.material;
    const matName = mat?.name || '';
    if (isTransparentMat(mat) || isEmissiveGlowMat(mat) || SKIP_MAT_RE.test(matName)) return;

    const lmId = `LM_VILLA_${String(idx++).padStart(3, '0')}`;
    obj.userData.lmId = lmId;
    meshMap.set(lmId, obj);
  });

  return meshMap;
}

/**
 * Builds two lightweight, texture-free GLBs in world space:
 *  - `shell`: the tagged static villa architecture (receives UV1 unwrap & lightmaps)
 *  - `occluders`: all other opaque scene meshes (furniture, trees, ground) that cast
 *    real GI shadows & bounce light during the Cycles bake without consuming atlas pixels.
 */
export async function exportBakeBundle(scene, villaGroup, meshMap) {
  scene.updateMatrixWorld(true);
  const exporter = new GLTFExporter();
  const shellSet = new Set(meshMap.values());
  const tmpMats = [];
  const tmpGeos = [];

  const cloneFlat = (src, name, matOverride) => {
    const g = src.geometry.clone();
    // Apply world transform so Blender Z-up conversion aligns 1:1 with Three.js scene
    g.applyMatrix4(src.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    // Strip unused attributes that can bloat export or confuse glTF exporters
    Object.keys(g.attributes).forEach((k) => {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') {
        g.deleteAttribute(k);
      }
    });
    tmpGeos.push(g);

    const srcMat = Array.isArray(src.material) ? src.material[0] : src.material;
    const col = srcMat?.color ? srcMat.color.clone() : new THREE.Color(0xc8c0b4);
    // Keep bounce albedo realistic (avoid pure white/black blowing out or killing GI)
    col.multiplyScalar(matOverride?.albedoScale ?? 0.85);
    const mat = new THREE.MeshStandardMaterial({
      name: matOverride?.name || `bake_${name}`,
      color: col,
      roughness: Math.min(1, Math.max(0.15, srcMat?.roughness ?? 0.85)),
      metalness: Math.min(1, Math.max(0, srcMat?.metalness ?? 0.0)),
      side: THREE.DoubleSide,
    });
    tmpMats.push(mat);

    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  };

  const shellGroup = new THREE.Group();
  shellGroup.name = 'VillaBakeShell';
  for (const [lmId, mesh] of meshMap.entries()) {
    if (!mesh.visible || !mesh.geometry?.attributes?.position) continue;
    shellGroup.add(cloneFlat(mesh, lmId, { albedoScale: 0.9 }));
  }

  const occluderGroup = new THREE.Group();
  occluderGroup.name = 'VillaBakeOccluders';
  let occIdx = 0;
  scene.traverse((obj) => {
    if (!obj.isMesh || obj.isSkinnedMesh || !obj.visible || !obj.geometry?.attributes?.position) return;
    if (shellSet.has(obj)) return;
    if (isExcludedHierarchy(obj, scene)) return;
    const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (isTransparentMat(srcMat) || isEmissiveGlowMat(srcMat)) return;
    if (SKIP_MAT_RE.test(srcMat?.name || '')) return;
    // Skip Three.js Sky dome (4500m ShaderMaterial cube) so it never blocks HDRI/sunlight during bake
    if (srcMat?.isShaderMaterial) return;
    if (Math.max(obj.scale.x, obj.scale.y, obj.scale.z) > 500) return;

    if (obj.isInstancedMesh) {
      const dummyMat = new THREE.Matrix4();
      const baseCol = srcMat?.color ? srcMat.color.clone() : new THREE.Color(0x6e7558);
      const instMat = new THREE.MeshStandardMaterial({
        name: `occ_inst_${occIdx}`,
        color: baseCol,
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      tmpMats.push(instMat);
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, dummyMat);
        const worldMat = new THREE.Matrix4().multiplyMatrices(obj.matrixWorld, dummyMat);
        const g = obj.geometry.clone();
        g.applyMatrix4(worldMat);
        if (!g.attributes.normal) g.computeVertexNormals();
        Object.keys(g.attributes).forEach((k) => {
          if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        });
        tmpGeos.push(g);
        const m = new THREE.Mesh(g, instMat);
        m.name = `OCC_I_${occIdx}_${i}`;
        occluderGroup.add(m);
      }
      occIdx += 1;
      return;
    }

    occluderGroup.add(cloneFlat(obj, `OCC_${occIdx++}`, { albedoScale: 0.82 }));
  });

  const exportOne = (group) =>
    new Promise((resolve, reject) => {
      exporter.parse(group, (buf) => resolve(buf), reject, { binary: true });
    });

  try {
    const [shellBuf, occluderBuf] = await Promise.all([
      exportOne(shellGroup),
      exportOne(occluderGroup),
    ]);
    return {
      shellBuf,
      occluderBuf,
      shellCount: shellGroup.children.length,
      occluderCount: occluderGroup.children.length,
    };
  } finally {
    tmpGeos.forEach((g) => g.dispose());
    tmpMats.forEach((m) => m.dispose());
  }
}

/**
 * Loads baked UV1 geometry + Cycles HDR GI lightmaps + AO atlas (when present in
 * `public/models/villa_shell_baked.glb` and `public/lightmaps/`) and attaches them
 * onto the live Three.js meshes WITHOUT replacing crisp PBR albedo/normal/roughness maps.
 */
export function createLightmapController(meshMap, { onStateChange } = {}) {
  const gltfLoader = new GLTFLoader();
  const rgbeLoader = new RGBELoader();
  const texLoader = new THREE.TextureLoader();

  const lightmappedMats = [];
  const origMatMap = new Map();
  const giCache = new Map();
  let aoTex = null;
  let active = false;
  let disposed = false;

  const configureMap = (tex, isLinear = true) => {
    if (!tex) return null;
    tex.channel = 1; // TEXCOORD_1 -> uv1
    tex.flipY = false; // matches glTF UV convention
    tex.colorSpace = isLinear ? THREE.LinearSRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  };

  async function loadGiTexture(presetId) {
    if (presetId === 'evening') return null; // evening uses practical lights + soft baked AO only
    const key = presetId === 'day' ? 'day' : 'golden';
    if (giCache.has(key)) return giCache.get(key);
    try {
      const tex = await rgbeLoader.loadAsync(`/lightmaps/villa_gi_${key}.hdr`);
      configureMap(tex, true);
      giCache.set(key, tex);
      return tex;
    } catch {
      giCache.set(key, null);
      return null;
    }
  }

  async function loadAndApply(initialPresetId = 'golden') {
    try {
      const [bakedGltf, loadedAo, initialGi] = await Promise.all([
        gltfLoader.loadAsync('/models/villa_shell_baked.glb'),
        texLoader.loadAsync('/lightmaps/villa_ao.jpg').catch(() => null),
        loadGiTexture(initialPresetId),
      ]);
      if (disposed) return false;
      if (!loadedAo && !initialGi) return false;

      if (loadedAo) {
        aoTex = configureMap(loadedAo, false);
      }

      const clonedByUuid = new Map();
      let appliedCount = 0;

      bakedGltf.scene.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        const lmId = obj.name;
        const liveMesh = meshMap.get(lmId);
        if (!liveMesh) return;
        if (!obj.geometry.attributes?.uv1) return;

        // Replace geometry with world-space UV0 + non-overlapping UV1 baked geometry
        // (villa_shell_baked.glb is exported in world space matching Three.js scene).
        const prevGeo = liveMesh.geometry;
        liveMesh.geometry = obj.geometry;
        liveMesh.position.set(0, 0, 0);
        liveMesh.rotation.set(0, 0, 0);
        liveMesh.scale.set(1, 1, 1);
        liveMesh.updateMatrix();
        liveMesh.updateMatrixWorld(true);
        if (prevGeo && prevGeo !== obj.geometry) {
          prevGeo.dispose();
        }

        const baseMat = liveMesh.material;
        if (!baseMat) return;
        let lmMat = clonedByUuid.get(baseMat.uuid);
        if (!lmMat) {
          lmMat = baseMat.clone();
          if (aoTex) {
            lmMat.aoMap = aoTex;
            lmMat.aoMapIntensity = 0.68;
          }
          if (initialGi) {
            lmMat.lightMap = initialGi;
            lmMat.lightMapIntensity = initialPresetId === 'day' ? 1.05 : 1.15;
          }
          // Preserve crisp specular reflections from HDRI while preventing diffuse wash-out
          lmMat.needsUpdate = true;
          clonedByUuid.set(baseMat.uuid, lmMat);
          lightmappedMats.push(lmMat);
          origMatMap.set(baseMat.uuid, baseMat);
        }
        liveMesh.material = lmMat;
        appliedCount += 1;
      });

      if (appliedCount > 0) {
        active = true;
        onStateChange?.({ active: true, count: appliedCount, hasGi: Boolean(initialGi), hasAo: Boolean(aoTex) });
        return true;
      }
      return false;
    } catch {
      // Baked shell/lightmaps not generated yet — keep real-time lighting cleanly.
      return false;
    }
  }

  async function setPreset(presetId) {
    if (!active || disposed) return;
    const giTex = await loadGiTexture(presetId);
    if (disposed) return;
    const intensity = presetId === 'day' ? 1.05 : presetId === 'golden' ? 1.15 : 0.0;
    for (const m of lightmappedMats) {
      m.lightMap = giTex;
      m.lightMapIntensity = intensity;
      m.aoMapIntensity = presetId === 'evening' ? 0.85 : 0.68;
      m.needsUpdate = true;
    }
    onStateChange?.({ active: Boolean(giTex), hasGi: Boolean(giTex), hasAo: Boolean(aoTex), presetId });
  }

  function dispose() {
    disposed = true;
    lightmappedMats.forEach((m) => m.dispose());
    lightmappedMats.length = 0;
    origMatMap.clear();
    giCache.forEach((t) => t?.dispose());
    giCache.clear();
    if (aoTex) aoTex.dispose();
    aoTex = null;
  }

  return {
    loadAndApply,
    setPreset,
    isActive: () => active,
    dispose,
  };
}
