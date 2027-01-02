import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { resolveCameraCollision } from './walkCollision.js';

// Smooth damped OrbitControls + frame-rate-independent preset & FOV transitions.
// Enforces hard spatial bounds:
// - Exterior: camera & target stay strictly above ground (no dipping beneath house/lawn).
// - Interior: camera & target are clamped inside the active room's AABB walls/floor/ceiling.
function adaptOrbitFov(baseFov, aspect) {
  if (!aspect || aspect >= 1) return baseFov;
  return Math.min(72, Math.round(baseFov + (1 - aspect) * 26));
}

export function createCameraRig(camera, domElement, initialViewpoint) {
  let baseFov = initialViewpoint.fov ?? 44;
  camera.fov = adaptOrbitFov(baseFov, camera.aspect);
  camera.position.set(...initialViewpoint.position);
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = initialViewpoint.zone === 'interior' ? 0.42 : 0.55;
  controls.zoomSpeed = 0.72;
  controls.panSpeed = 0.5;
  controls.minDistance = initialViewpoint.minDistance ?? (initialViewpoint.zone === 'interior' ? 2.0 : 7.5);
  controls.maxDistance = initialViewpoint.zone === 'interior' ? 6.8 : 31.0;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = initialViewpoint.zone === 'interior' ? Math.PI * 0.48 : Math.PI * 0.47;
  controls.enablePan = initialViewpoint.zone !== 'interior';
  controls.target.set(...initialViewpoint.target);
  controls.update();

  let activeZone = initialViewpoint.zone || 'exterior';
  let activeBounds = initialViewpoint.bounds || null;
  let transitioning = false;
  let desiredFov = adaptOrbitFov(baseFov, camera.aspect);
  const desiredPos = new THREE.Vector3(...initialViewpoint.position);
  const desiredTarget = new THREE.Vector3(...initialViewpoint.target);

  // Scripted camera flights (click-a-floor fly-in + auto-tour legs). The camera rides a real
  // Catmull-Rom curve in world space and the look-at target rides its own curve, so the move is
  // one continuous arc with zero black fade and zero wall cut.
  let path = null;
  const toVec = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2]));
  const easeInOut = (t) => {
    const x = Math.max(0, Math.min(1, t));
    return x * x * x * (x * (x * 6 - 15) + 10);
  };

  const EXTERIOR_MIN_Y = 0.95;
  const EXTERIOR_TARGET_MIN_Y = 0.4;
  // Tight estate bubble so users cannot orbit/pan far into unfinished outer background
  const EXTERIOR_TARGET_BOUNDS = { minX: -11.5, maxX: 11.5, minY: 0.4, maxY: 8.5, minZ: -10.5, maxZ: 9.5 };
  const EXTERIOR_CAM_BOUNDS = { minX: -25.0, maxX: 25.0, minY: EXTERIOR_MIN_Y, maxY: 27.5, minZ: -21.0, maxZ: 28.0 };

  const cancelTransition = () => {
    transitioning = false;
  };
  controls.addEventListener('start', cancelTransition);

  function clampToConstraints() {
    if (activeZone === 'interior' && activeBounds) {
      // Keep both camera and look target strictly inside the room walls, floor & ceiling
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, activeBounds.minX + 0.35, activeBounds.maxX - 0.35);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, activeBounds.minY, activeBounds.maxY - 0.25);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, activeBounds.minZ + 0.35, activeBounds.maxZ - 0.35);

      camera.position.x = THREE.MathUtils.clamp(camera.position.x, activeBounds.minX, activeBounds.maxX);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, activeBounds.minY, activeBounds.maxY);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, activeBounds.minZ, activeBounds.maxZ);
      resolveCameraCollision(camera.position, 0.48);
      // Re-clamp to room walls after furniture push-out so camera never pops outside a wall
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, activeBounds.minX, activeBounds.maxX);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, activeBounds.minY, activeBounds.maxY);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, activeBounds.minZ, activeBounds.maxZ);
    } else {
      // Exterior: stay tightly framed around the villa estate and above ground
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, EXTERIOR_TARGET_BOUNDS.minX, EXTERIOR_TARGET_BOUNDS.maxX);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, EXTERIOR_TARGET_MIN_Y, EXTERIOR_TARGET_BOUNDS.maxY);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, EXTERIOR_TARGET_BOUNDS.minZ, EXTERIOR_TARGET_BOUNDS.maxZ);
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, EXTERIOR_CAM_BOUNDS.minX, EXTERIOR_CAM_BOUNDS.maxX);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, EXTERIOR_CAM_BOUNDS.minY, EXTERIOR_CAM_BOUNDS.maxY);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, EXTERIOR_CAM_BOUNDS.minZ, EXTERIOR_CAM_BOUNDS.maxZ);
      resolveCameraCollision(camera.position, 0.42);
    }
  }

  function goToViewpoint(viewpoint, instant = false) {
    activeZone = viewpoint.zone || 'exterior';
    activeBounds = viewpoint.bounds || null;
    desiredPos.set(...viewpoint.position);
    desiredTarget.set(...viewpoint.target);
    baseFov = viewpoint.fov ?? 44;
    desiredFov = adaptOrbitFov(baseFov, camera.aspect);

    const isInterior = activeZone === 'interior';
    controls.minDistance = viewpoint.minDistance ?? (isInterior ? 2.0 : 7.5);
    controls.maxDistance = isInterior ? 6.8 : 31.0;
    controls.maxPolarAngle = isInterior ? Math.PI * 0.48 : Math.PI * 0.47;
    controls.rotateSpeed = isInterior ? 0.42 : 0.55;
    controls.enablePan = !isInterior;

    if (instant) {
      transitioning = false;
      camera.fov = desiredFov;
      camera.updateProjectionMatrix();
      camera.position.copy(desiredPos);
      controls.target.copy(desiredTarget);
      clampToConstraints();
      controls.update();
    } else {
      transitioning = true;
    }
  }

  function playPath({
    positions,
    targets,
    duration = 2.4,
    startElapsed = 0,
    fov = null,
    zone = null,
    bounds = null,
    easeStart = true,
    easeEnd = true,
    onUpdate = null,
    onDone = null,
    shouldKeepGoing = null,
  }) {
    if (!positions || positions.length === 0) return false;
    const posPts = positions.map(toVec);
    const tgtPts = (targets && targets.length ? targets : positions).map(toVec);
    if (posPts.length === 1) posPts.push(posPts[0].clone());
    if (tgtPts.length === 1) tgtPts.push(tgtPts[0].clone());

    const dur = Math.max(0.15, duration);
    path = {
      posCurve: new THREE.CatmullRomCurve3(posPts, false, 'centripetal', 0.5),
      tgtCurve: new THREE.CatmullRomCurve3(tgtPts, false, 'centripetal', 0.5),
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      startFov: camera.fov,
      endFov: fov != null ? adaptOrbitFov(fov, camera.aspect) : null,
      zone,
      bounds,
      easeStart,
      easeEnd,
      duration: dur,
      elapsed: Math.max(0, Math.min(dur - 0.05, startElapsed)),
      resumeBlend: startElapsed > 0.05 ? 1 : 0,
      onUpdate,
      onDone,
      shouldKeepGoing,
    };
    transitioning = false;
    controls.enabled = false;
    return true;
  }

  function cancelPath({ enableControls = true } = {}) {
    if (!path) return;
    const { zone, bounds } = path;
    if (zone) activeZone = zone;
    if (bounds !== null) activeBounds = bounds;
    path = null;
    if (enableControls) {
      controls.enabled = true;
      controls.update();
    }
  }

  function isPathActive() {
    return Boolean(path);
  }

  function getPathProgress() {
    if (!path) return null;
    const t = Math.min(1, path.elapsed / path.duration);
    return { elapsed: path.elapsed, duration: path.duration, t };
  }

  function update(dt) {
    if (path) {
      path.elapsed += dt;
      const t = Math.min(1, path.elapsed / path.duration);
      // Continuous glide pacing: avoid dead-stop easing between connected tour legs
      let u = t;
      if (path.easeStart && path.easeEnd) {
        u = easeInOut(t);
      } else if (path.easeStart) {
        u = 1 - Math.cos(t * Math.PI * 0.5);
      } else if (path.easeEnd) {
        u = Math.sin(t * Math.PI * 0.5);
      }
      // First point of the leg is the camera's live pose, so the curve is C0 continuous with
      // whatever the camera was doing a frame earlier (no jump at the start of a leg).
      const pos = path.posCurve.getPointAt(u);
      const tgt = path.tgtCurve.getPointAt(u);
      if (path.resumeBlend > 0.001) {
        // Softly settle from wherever the user last looked back onto the exact paused tour point
        path.resumeBlend = Math.max(0, path.resumeBlend - dt * 1.4);
        const b = path.resumeBlend * path.resumeBlend * (3 - 2 * path.resumeBlend);
        pos.lerp(path.startPos, b);
        tgt.lerp(path.startTarget, b);
      } else if (path.easeStart && u < 0.25) {
        const blend = Math.pow(1 - u / 0.25, 3);
        pos.lerp(path.startPos, blend);
        tgt.lerp(path.startTarget, blend);
      }
      camera.position.copy(pos);
      controls.target.copy(tgt);
      camera.lookAt(tgt);
      if (path.endFov != null && Math.abs(camera.fov - path.endFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, path.endFov, 1 - Math.exp(-3.4 * dt));
        camera.updateProjectionMatrix();
      }
      path.onUpdate?.(u, t);

      if (path.shouldKeepGoing && !path.shouldKeepGoing()) {
        cancelPath();
        return;
      }
      if (t >= 1) {
        if (path.zone) activeZone = path.zone;
        if (path.bounds !== null) activeBounds = path.bounds;
        if (path.endFov != null) {
          camera.fov = path.endFov;
          camera.updateProjectionMatrix();
        }
        const done = path.onDone;
        path = null;
        controls.enabled = true;
        controls.update();
        done?.();
      }
      return;
    }

    const k = 1 - Math.exp(-4.6 * dt);
    if (Math.abs(camera.fov - desiredFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, k);
      camera.updateProjectionMatrix();
    }
    if (transitioning) {
      camera.position.lerp(desiredPos, k);
      controls.target.lerp(desiredTarget, k);
      if (
        camera.position.distanceToSquared(desiredPos) < 0.008 &&
        controls.target.distanceToSquared(desiredTarget) < 0.008
      ) {
        camera.position.copy(desiredPos);
        controls.target.copy(desiredTarget);
        transitioning = false;
      }
    }
    controls.update();
    if (!transitioning) {
      clampToConstraints();
    } else {
      // Never allow even preset transitions to clip inside the bed or furniture
      resolveCameraCollision(camera.position, 0.48);
    }
  }

  function dispose() {
    controls.removeEventListener('start', cancelTransition);
    controls.dispose();
  }

  function refreshFov() {
    desiredFov = adaptOrbitFov(baseFov, camera.aspect);
    camera.fov = desiredFov;
    camera.updateProjectionMatrix();
  }

  return { controls, goToViewpoint, playPath, cancelPath, isPathActive, getPathProgress, refreshFov, update, dispose };
}
