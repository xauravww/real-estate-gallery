import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { registerSolidBox, clearDynamicBoxes } from './walkCollision.js';

// Shared r188 GLTFLoader + Draco + KTX2 + Meshopt pipeline.
// Normalizes imported models by bounding box, grounds min.y to anchor y=0,
// wires shadow flags and environment reflections, and swaps procedural placeholders cleanly.
export function createAssetLoader(renderer) {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(DRACO_GLTF_CONFIG);

  const ktx2Loader = new KTX2Loader();
  ktx2Loader.detectSupport(renderer);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  gltfLoader.setKTX2Loader(ktx2Loader);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  const textureLoader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loadedTextures = [];
  const loadedGeometries = new Set();
  const loadedMaterials = new Set();
  const mixers = [];

  function tuneMaterialAndShadows(root, envIntensity = 1.0, mirrorGlass = false, castShadow = true) {
    root.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = castShadow;
      node.receiveShadow = true;
      if (node.geometry) loadedGeometries.add(node.geometry);
      const list = Array.isArray(node.material) ? node.material : [node.material];
      list.forEach((mat) => {
        if (!mat) return;
        loadedMaterials.add(mat);
        if (mirrorGlass && /mirror|glass|reflect|crystal/i.test(`${node.name} ${mat.name}`)) {
          mat.color.setHex(0xd4dce2);
          mat.metalness = 0.96;
          mat.roughness = 0.04;
          mat.envMapIntensity = 2.0;
          mat.needsUpdate = true;
          return;
        }
        if ('envMapIntensity' in mat) {
          mat.envMapIntensity = envIntensity;
        }
        // Normiepedia §7 GLB Material Physics Pass:
        // Balance per-class roughness, metalness & IBL bounce so every Sketchfab GLB
        // sits naturally inside the exact same physical sun & sky (zero plastic glare or flat shadow glow!)
        const hint = `${node.name} ${mat.name}`;
        const isMetal = /chrome|steel|brass|bronze|gold|silver|copper|alum|iron|metal|spigot|hinge|handle|faucet|tap|valve/i.test(hint);
        const isGlass = /glass|mirror|crystal|window|screen/i.test(hint);
        if (isGlass) {
          if ('envMapIntensity' in mat) mat.envMapIntensity = Math.max(envIntensity, 1.55);
        } else if (isMetal || (mat.metalness != null && mat.metalness >= 0.45)) {
          if ('envMapIntensity' in mat) mat.envMapIntensity = Math.max(envIntensity, 1.32);
        } else {
          if (/fabric|cloth|linen|cotton|terry|towel|weave|overcast|bath_?mat|duvet|pillow|sheet|blanket|couch|sofa|rug|carpet|book|paper|cardboard|biscuit|curtain|drape|upholst/i.test(hint)) {
            mat.roughness = Math.max(mat.roughness ?? 0.92, 0.90);
            mat.metalness = 0.0;
            if ('envMapIntensity' in mat) mat.envMapIntensity = Math.min(envIntensity, 0.56);
            mat.dithering = true;
          } else if (/wood|oak|walnut|timber|veneer|cabinet|wardrobe|plank|deck|door/i.test(hint)) {
            mat.roughness = Math.min(Math.max(mat.roughness ?? 0.52, 0.42), 0.68);
            mat.metalness = 0.0;
            if ('envMapIntensity' in mat) mat.envMapIntensity = Math.min(envIntensity, 0.84);
            mat.dithering = true;
          } else if (/plaster|stucco|wall|ceiling|concrete|stone|marble|travertine|tile/i.test(hint)) {
            mat.roughness = Math.max(mat.roughness ?? 0.85, 0.72);
            mat.metalness = 0.0;
            if ('envMapIntensity' in mat) mat.envMapIntensity = Math.min(envIntensity, 0.72);
            mat.dithering = true;
          } else if (/glaze|stoneware|ceramic|porcelain|vase/i.test(hint)) {
            mat.roughness = Math.min(Math.max(mat.roughness ?? 0.42, 0.30), 0.58);
            mat.metalness = 0.0;
            if ('envMapIntensity' in mat) mat.envMapIntensity = Math.min(envIntensity, 0.96);
          } else if (/leaf|leaves|plant|palm|foliage|fern|branch|moss|ficus|grass|bermuda|shrub|bush|tuft/i.test(hint)) {
            mat.roughness = Math.max(mat.roughness ?? 0.76, 0.74);
            mat.metalness = 0.0;
            if ('envMapIntensity' in mat) mat.envMapIntensity = Math.min(envIntensity, 0.68);
            if (mat.transparent || mat.alphaTest > 0 || /leaf|leaves|palm|foliage|grass|bermuda|shrub|bush|tuft/i.test(hint)) {
              mat.alphaTest = 0.36;
              mat.transparent = false;
              mat.depthWrite = true;
              mat.side = THREE.DoubleSide;
              mat.needsUpdate = true;
            }
          }
        }
        if (mat.map) {
          mat.map.colorSpace = THREE.SRGBColorSpace;
          mat.map.anisotropy = maxAniso;
        }
      });
    });
  }

  function normalizeModel(root, { targetSize, fitAxis = 'y', rotationY = 0, offsetY = 0, alignTop = false, hideMaterialNames = null, hideMeshNames = null }) {
    if (hideMaterialNames?.length || hideMeshNames?.length) {
      const hiddenMats = new Set((hideMaterialNames || []).map((n) => n.toLowerCase()));
      const hiddenMeshes = new Set((hideMeshNames || []).map((n) => n.toLowerCase()));
      root.traverse((node) => {
        if (!node.isMesh) return;
        if (hiddenMeshes.size && node.name && hiddenMeshes.has(node.name.toLowerCase())) {
          node.visible = false;
          return;
        }
        if (hiddenMats.size) {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          if (mats.some((m) => m?.name && hiddenMats.has(m.name.toLowerCase()))) {
            node.visible = false;
          }
        }
      });
    }

    const wrapper = new THREE.Group();
    root.rotation.y = rotationY;
    wrapper.add(root);
    wrapper.updateMatrixWorld(true);

    const box = new THREE.Box3();
    root.traverse((node) => {
      if (!node.isMesh || !node.visible) return;
      box.expandByObject(node);
    });
    if (box.isEmpty()) box.setFromObject(root);

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const rawDim = Math.max(0.001, size[fitAxis] || size.y);
    const scale = targetSize ? targetSize / rawDim : 1;

    root.scale.multiplyScalar(scale);
    root.position.set(
      -center.x * scale,
      (alignTop ? -box.max.y : -box.min.y) * scale + offsetY,
      -center.z * scale
    );
    return wrapper;
  }

  function addColliderFromObject(obj, padding = 0.04) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3();
    obj.traverse((node) => {
      if (!node.isMesh || !node.visible) return;
      box.expandByObject(node);
    });
    if (box.isEmpty()) return;
    registerSolidBox({
      minX: box.min.x - padding,
      maxX: box.max.x + padding,
      minZ: box.min.z - padding,
      maxZ: box.max.z + padding,
      minY: box.min.y,
      maxY: box.max.y,
    });
  }

  async function loadAndAttachModels(manifest, anchors, { onBatchLoaded, onProgress, keysFilter = null, batchSize = 2, delayMs = 24, skipClear = false } = {}) {
    const results = { loaded: [], failed: [] };
    const filterSet = keysFilter ? new Set(keysFilter) : null;
    const entries = Object.entries(manifest).filter(([k, cfg]) => cfg.enabled && cfg.url && (!filterSet || filterSet.has(k)));
    if (!entries.length) return results;

    if (!skipClear) clearDynamicBoxes();

    // Yield cleanly to browser UI/paint between batches (never freezes tab or stalls in background tabs)
    const yieldFrame = () =>
      new Promise((resolve) => {
        const runAfterIdle = () => {
          if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => setTimeout(resolve, delayMs));
          } else {
            setTimeout(resolve, delayMs);
          }
        };
        if (delayMs >= 80 && typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(runAfterIdle, { timeout: 600 });
        } else {
          setTimeout(resolve, delayMs);
        }
      });

    const withTimeout = (promise, ms, label) =>
      new Promise((resolve, reject) => {
        const timer = window.setTimeout(() => {
          reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`));
        }, ms);
        promise.then(
          (val) => {
            window.clearTimeout(timer);
            resolve(val);
          },
          (err) => {
            window.clearTimeout(timer);
            reject(err);
          }
        );
      });

    const loadOne = async ([key, cfg]) => {
      const anchorTarget = anchors[cfg.anchor];
      if (!anchorTarget) return;

      try {
        const gltf = await withTimeout(
          gltfLoader.loadAsync(cfg.url, (evt) => {
            if (!evt || !evt.total || !onProgress) return;
            const frac = Math.max(0, Math.min(0.98, evt.loaded / evt.total));
            inFlightFrac.set(key, frac);
            reportProgress(key);
          }),
          cfg.timeoutMs || 25000,
          key
        );
        const baseRoot = gltf.scene;
        tuneMaterialAndShadows(baseRoot, cfg.envIntensity ?? 1.0, Boolean(cfg.mirrorGlass), cfg.castShadow !== false);
        if (cfg.tuneVanityMaterials) {
          baseRoot.traverse((node) => {
            if (!node.isMesh) return;
            const list = Array.isArray(node.material) ? node.material : [node.material];
            list.forEach((mat) => {
              if (!mat) return;
              if (/dark_wood/i.test(mat.name)) {
                mat.roughness = 0.48;
                mat.metalness = 0.04;
                mat.envMapIntensity = 0.9;
                mat.needsUpdate = true;
              } else if (/PaletteMaterial001/i.test(mat.name)) {
                mat.color.setHex(0xeae4dc);
                mat.roughness = 0.16;
                mat.metalness = 0.04;
                mat.envMapIntensity = 1.1;
                mat.needsUpdate = true;
              } else if (/PaletteMaterial002/i.test(mat.name)) {
                mat.color.setHex(0xd4dae0);
                mat.metalness = 0.9;
                mat.roughness = 0.14;
                mat.envMapIntensity = 1.35;
                mat.needsUpdate = true;
              }
            });
          });
        }
        if (cfg.tuneCoffeeTableMaterials) {
          baseRoot.traverse((node) => {
            if (!node.isMesh) return;
            const list = Array.isArray(node.material) ? node.material : [node.material];
            list.forEach((mat) => {
              if (!mat) return;
              if (/glass/i.test(mat.name)) {
                mat.color.setHex(0x283842);
                mat.transparent = true;
                mat.opacity = 0.56;
                mat.roughness = 0.08;
                mat.metalness = 0.15;
                mat.envMapIntensity = 1.8;
                mat.depthWrite = false;
                mat.needsUpdate = true;
              } else {
                mat.color.setHex(0x4a3121);
                mat.roughness = 0.48;
                mat.metalness = 0.02;
                mat.envMapIntensity = 0.85;
                mat.needsUpdate = true;
              }
            });
          });
        }
        if (cfg.emissiveIntensity !== undefined) {
          baseRoot.traverse((node) => {
            if (!node.isMesh) return;
            const list = Array.isArray(node.material) ? node.material : [node.material];
            list.forEach((mat) => {
              if (mat && 'emissiveIntensity' in mat && mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.01)) {
                mat.emissiveIntensity = cfg.emissiveIntensity;
              }
            });
          });
        }

        if (cfg.instanceAll && Array.isArray(anchorTarget)) {
          const normalizedTemplate = normalizeModel(baseRoot, cfg);
          let hasSkin = false;
          let hasMultiMat = false;
          const templateMeshes = [];
          normalizedTemplate.updateMatrixWorld(true);
          normalizedTemplate.traverse((n) => {
            if (n.isSkinnedMesh) hasSkin = true;
            if (n.isMesh) {
              if (Array.isArray(n.material)) hasMultiMat = true;
              else if (n.visible && n.geometry && n.material) templateMeshes.push(n);
            }
          });

          const hasPerInstanceTint =
            cfg.stripBaseColor || anchorTarget.some((slot) => slot.userData?.tint != null);
          const canGpuInstance =
            anchorTarget.length >= 2 &&
            !hasSkin &&
            !hasMultiMat &&
            !hasPerInstanceTint &&
            !gltf.animations?.length &&
            templateMeshes.length > 0;

          if (canGpuInstance) {
            // True GPU InstancedMesh: renders all N slots in 1 draw call per primitive (huge FPS boost!)
            const count = anchorTarget.length;
            const hostParent = anchorTarget[0].parent || anchorTarget[0];
            hostParent.updateMatrixWorld(true);
            const hostInv = new THREE.Matrix4().copy(hostParent.matrixWorld).invert();
            const slotMatrices = anchorTarget.map((slot) => {
              slot.updateMatrixWorld(true);
              slot.children.forEach((child) => {
                child.visible = false;
              });
              const s = slot.userData?.scale ?? 1;
              const ry = slot.userData?.rotY ?? 0;
              const localT = new THREE.Matrix4().compose(
                new THREE.Vector3(0, 0, 0),
                new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry),
                new THREE.Vector3(s, s, s)
              );
              return new THREE.Matrix4().multiplyMatrices(hostInv, slot.matrixWorld).multiply(localT);
            });

            const instGroup = new THREE.Group();
            instGroup.name = `Instanced_${key}`;
            const mMat = new THREE.Matrix4();

            templateMeshes.forEach((mesh) => {
              const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, count);
              im.castShadow = mesh.castShadow;
              im.receiveShadow = mesh.receiveShadow;
              im.frustumCulled = false;
              for (let idx = 0; idx < count; idx++) {
                mMat.multiplyMatrices(slotMatrices[idx], mesh.matrixWorld);
                im.setMatrixAt(idx, mMat);
              }
              im.instanceMatrix.needsUpdate = true;
              instGroup.add(im);
            });
            hostParent.add(instGroup);

            if (cfg.collide) {
              // Register accurate world-space collider box for each instanced slot
              const baseBox = new THREE.Box3().setFromObject(normalizedTemplate);
              const pad = cfg.collidePadding ?? 0.04;
              const worldMat = new THREE.Matrix4();
              anchorTarget.forEach((slot, idx) => {
                worldMat.multiplyMatrices(hostParent.matrixWorld, slotMatrices[idx]);
                const slotBox = baseBox.clone().applyMatrix4(worldMat);
                if (!slotBox.isEmpty()) {
                  registerSolidBox({
                    minX: slotBox.min.x - pad,
                    maxX: slotBox.max.x + pad,
                    minZ: slotBox.min.z - pad,
                    maxZ: slotBox.max.z + pad,
                    minY: slotBox.min.y,
                    maxY: slotBox.max.y,
                  });
                }
              });
            }
          } else {
            anchorTarget.forEach((slot) => {
              const clone = hasSkin ? SkeletonUtils.clone(normalizedTemplate) : normalizedTemplate.clone(true);
              const treeScale = slot.userData?.scale ?? 1;
              clone.scale.setScalar(treeScale);
              clone.rotation.y = slot.userData?.rotY ?? 0;
              // Support per-instance matte fabric tint & logo stripping (e.g., hanging shirts)
              if (cfg.stripBaseColor || slot.userData?.tint != null) {
                clone.traverse((node) => {
                  if (!node.isMesh || !node.material) return;
                  const srcMat = Array.isArray(node.material) ? node.material[0] : node.material;
                  const m = srcMat.clone();
                  if (cfg.stripBaseColor) m.map = null;
                  if (slot.userData?.tint != null) m.color.setHex(slot.userData.tint);
                  if (cfg.forceRoughness != null) m.roughness = cfg.forceRoughness;
                  m.needsUpdate = true;
                  loadedMaterials.add(m);
                  node.material = m;
                });
              }
              slot.children.forEach((child) => {
                child.visible = false;
              });
              slot.add(clone);
              if (cfg.collide) addColliderFromObject(clone, cfg.collidePadding ?? 0.04);
              if (gltf.animations?.length) {
                const mixer = new THREE.AnimationMixer(clone);
                mixer.clipAction(gltf.animations[0]).play();
                mixers.push(mixer);
              }
            });
          }
        } else {
          const normalized = normalizeModel(baseRoot, cfg);
          anchorTarget.children.forEach((child) => {
            child.visible = false;
          });
          anchorTarget.add(normalized);
          if (cfg.collide) addColliderFromObject(normalized, cfg.collidePadding ?? 0.04);
          if (gltf.animations?.length) {
            const mixer = new THREE.AnimationMixer(normalized);
            mixer.clipAction(gltf.animations[0]).play();
            mixers.push(mixer);
          }
        }
        results.loaded.push(key);
      } catch (err) {
        results.failed.push({ key, url: cfg.url, reason: err?.message || 'load failed' });
      } finally {
        inFlightFrac.delete(key);
        completed += 1;
        reportProgress(key);
      }
    };

    let completed = 0;
    const inFlightFrac = new Map();
    let lastReportedTotal = 0;
    const reportProgress = (key) => {
      if (!onProgress) return;
      let partial = 0;
      inFlightFrac.forEach((f) => {
        partial += f;
      });
      const smoothDone = Math.max(lastReportedTotal, Math.min(entries.length, completed + partial));
      lastReportedTotal = smoothDone;
      onProgress(smoothDone, entries.length, key);
    };
    for (let i = 0; i < entries.length; i += batchSize) {
      await Promise.all(entries.slice(i, i + batchSize).map(loadOne));
      onBatchLoaded?.();
      if (i + batchSize < entries.length) await yieldFrame();
    }

    return results;
  }

  function configureTexture(tex, isColor, repeat = [1, 1]) {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = maxAniso;
    loadedTextures.push(tex);
    return tex;
  }

  async function applyPBROverrides(overrides, materials) {
    const entries = Object.entries(overrides).filter(([, cfg]) => cfg.enabled);
    if (!entries.length) return;

    // Cache loaded textures by url+repeat so shared Poly Haven maps (e.g. plaster, concrete, walnut)
    // only fetch and upload to GPU once!
    const texCache = new Map();
    const loadSharedTex = (url, isColor, repeat) => {
      if (!url) return Promise.resolve(null);
      const cacheKey = `${url}|${isColor ? 1 : 0}|${repeat[0]},${repeat[1]}`;
      if (!texCache.has(cacheKey)) {
        texCache.set(
          cacheKey,
          textureLoader.loadAsync(url).then((t) => configureTexture(t, isColor, repeat))
        );
      }
      return texCache.get(cacheKey);
    };

    await Promise.all(
      entries.map(async ([matKey, cfg]) => {
        const mat = materials[matKey];
        if (!mat) return;
        const repeat = cfg.repeat || [1, 1];
        try {
          const [colorMap, normalMap, roughMap] = await Promise.all([
            loadSharedTex(cfg.color, true, repeat),
            loadSharedTex(cfg.normal, false, repeat),
            loadSharedTex(cfg.roughness, false, repeat),
          ]);
          const targets = [mat, ...(mat.userData?.derivedMats || [])];
          targets.forEach((m) => {
            if (colorMap) m.map = colorMap;
            if (normalMap) m.normalMap = normalMap;
            if (roughMap) {
              m.roughnessMap = roughMap;
              m.roughness = cfg.roughnessFactor ?? 1.0;
            }
            m.needsUpdate = true;
          });
        } catch {
          // Retain procedural fallback if optional override map is missing
        }
      })
    );
  }

  function update(dt) {
    for (let i = 0; i < mixers.length; i++) {
      mixers[i].update(dt);
    }
  }

  function dispose() {
    clearDynamicBoxes();
    mixers.forEach((m) => m.stopAllAction());
    mixers.length = 0;
    loadedTextures.forEach((t) => t.dispose());
    loadedGeometries.forEach((g) => g.dispose());
    loadedMaterials.forEach((m) => m.dispose());
    dracoLoader.dispose();
    ktx2Loader.dispose();
  }

  return {
    loadGLTF: (url) => gltfLoader.loadAsync(url),
    loadAndAttachModels,
    applyPBROverrides,
    update,
    dispose,
  };
}
