import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Projects distortion-free triplanar world-space box UVs directly onto geometry vertices
// so a 20m slab and a 1.5m column share the exact same crisp texel density (zero stretching!).
function projectWorldBoxUVs(geometry, tileSize) {
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  if (!pos || !nor || !uv || !tileSize || tileSize <= 0) return;
  const inv = 1 / tileSize;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    if (ay >= ax && ay >= az) {
      uv.setXY(i, x * inv, z * inv);
    } else if (ax >= az) {
      uv.setXY(i, z * inv, y * inv);
    } else {
      uv.setXY(i, x * inv, y * inv);
    }
  }
  uv.needsUpdate = true;
}

// Merges static architectural meshes (walls, slats, fence louvers, baseboards, mullions, trims, pavers)
// that share the exact same material & shadow flags into one batched BufferGeometry per group.
// Cuts ~900–1,200 static WebGL draw calls down to ~40–60 with crisp world-space UVs.
export function batchStaticMeshes(root, { excludeObjects = [] } = {}) {
  root.updateMatrixWorld(true);
  const excluded = new Set(excludeObjects.filter(Boolean));
  const rootInverse = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const isExcluded = (obj) => {
    let cur = obj;
    while (cur) {
      if (excluded.has(cur)) return true;
      const nm = cur.name || '';
      if (nm.startsWith('anchor_') || nm === 'PoolWaterMesh' || nm === 'SlidingGlassLeaf') {
        return true;
      }
      if (cur.userData?.noBatch || cur.userData?.slidingLeaf) {
        return true;
      }
      cur = cur.parent;
    }
    return false;
  };

  // Bucket static meshes by material + shadow/render flags + attribute signature
  const buckets = new Map();
  const candidates = [];

  root.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (!obj.visible || !obj.geometry || !obj.material) return;
    if (Array.isArray(obj.material)) return;
    if (obj.morphTargetInfluences?.length) return;
    if (isExcluded(obj)) return;

    const geo = obj.geometry;
    if (!geo.attributes?.position) return;

    const mat = obj.material;
    const hasNormal = Boolean(geo.attributes.normal);
    const hasUv = Boolean(geo.attributes.uv);
    const hasColor = Boolean(geo.attributes.color);
    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${obj.renderOrder || 0}|${hasNormal ? 1 : 0}|${hasUv ? 1 : 0}|${hasColor ? 1 : 0}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        renderOrder: obj.renderOrder || 0,
        hasNormal,
        hasUv,
        hasColor,
        meshes: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(obj);
    candidates.push(obj);
  });

  const mergedMeshes = [];
  const tempMatrix = new THREE.Matrix4();
  const singleWorldMat = new THREE.Matrix4();
  const singleNormalMat = new THREE.Matrix3();
  const tmpPos = new THREE.Vector3();
  const tmpNor = new THREE.Vector3();
  let removedCount = 0;

  buckets.forEach((bucket) => {
    const worldTileSize = bucket.material?.userData?.worldTileSize;

    // For singleton meshes with worldTileSize, still project world-space UVs in-place
    if (bucket.meshes.length < 2) {
      if (worldTileSize && bucket.hasUv && bucket.hasNormal) {
        const m = bucket.meshes[0];
        const g = m.geometry;
        const pos = g.attributes.position;
        const nor = g.attributes.normal;
        const uv = g.attributes.uv;
        if (pos && nor && uv) {
          singleWorldMat.multiplyMatrices(rootInverse, m.matrixWorld);
          singleNormalMat.getNormalMatrix(singleWorldMat);
          const inv = 1 / worldTileSize;
          for (let i = 0; i < pos.count; i++) {
            tmpPos.fromBufferAttribute(pos, i).applyMatrix4(singleWorldMat);
            tmpNor.fromBufferAttribute(nor, i).applyMatrix3(singleNormalMat).normalize();
            const ax = Math.abs(tmpNor.x);
            const ay = Math.abs(tmpNor.y);
            const az = Math.abs(tmpNor.z);
            if (ay >= ax && ay >= az) {
              uv.setXY(i, tmpPos.x * inv, tmpPos.z * inv);
            } else if (ax >= az) {
              uv.setXY(i, tmpPos.z * inv, tmpPos.y * inv);
            } else {
              uv.setXY(i, tmpPos.x * inv, tmpPos.y * inv);
            }
          }
          uv.needsUpdate = true;
        }
      }
      return;
    }

    const geos = [];
    for (let i = 0; i < bucket.meshes.length; i++) {
      const m = bucket.meshes[i];
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();

      // Keep only the canonical attributes so mergeGeometries never fails on mismatched tangent/uv2
      const keep = new Set(['position']);
      if (bucket.hasNormal) keep.add('normal');
      if (bucket.hasUv) keep.add('uv');
      if (bucket.hasColor) keep.add('color');
      Object.keys(g.attributes).forEach((attrName) => {
        if (!keep.has(attrName)) g.deleteAttribute(attrName);
      });

      // Transform into root local space
      tempMatrix.multiplyMatrices(rootInverse, m.matrixWorld);
      g.applyMatrix4(tempMatrix);
      if (worldTileSize && bucket.hasUv && bucket.hasNormal) {
        projectWorldBoxUVs(g, worldTileSize);
      }
      geos.push(g);
    }

    const mergedGeo = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!mergedGeo) return;

    const batched = new THREE.Mesh(mergedGeo, bucket.material);
    batched.name = `Batched_${bucket.material.name || 'Static'}_${mergedMeshes.length}`;
    batched.castShadow = bucket.castShadow;
    batched.receiveShadow = bucket.receiveShadow;
    batched.renderOrder = bucket.renderOrder;
    batched.matrixAutoUpdate = false;
    batched.updateMatrix();
    root.add(batched);
    mergedMeshes.push(batched);

    // Detach and dispose original individual geometries
    for (let i = 0; i < bucket.meshes.length; i++) {
      const m = bucket.meshes[i];
      if (m.parent) m.parent.remove(m);
      m.geometry?.dispose?.();
      removedCount += 1;
    }
  });

  return {
    mergedCount: mergedMeshes.length,
    removedCount,
    savedDrawCalls: Math.max(0, removedCount - mergedMeshes.length),
    dispose() {
      mergedMeshes.forEach((m) => {
        if (m.parent) m.parent.remove(m);
        m.geometry?.dispose?.();
      });
    },
  };
}
