import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Smooth damped OrbitControls + frame-rate-independent preset & FOV transitions.
// Dynamically widens zoom/polar limits when inspecting interior rooms vs exterior plot.
export function createCameraRig(camera, domElement, initialViewpoint) {
  camera.fov = initialViewpoint.fov ?? 44;
  camera.position.set(...initialViewpoint.position);
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = initialViewpoint.zone === 'interior' ? 0.42 : 0.55;
  controls.zoomSpeed = 0.72;
  controls.panSpeed = 0.5;
  controls.minDistance = initialViewpoint.zone === 'interior' ? 1.6 : 8.5;
  controls.maxDistance = 48.0;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = initialViewpoint.zone === 'interior' ? Math.PI * 0.6 : Math.PI * 0.482;
  controls.target.set(...initialViewpoint.target);
  controls.update();

  let transitioning = false;
  let desiredFov = initialViewpoint.fov ?? 44;
  const desiredPos = new THREE.Vector3(...initialViewpoint.position);
  const desiredTarget = new THREE.Vector3(...initialViewpoint.target);

  const cancelTransition = () => {
    transitioning = false;
  };
  controls.addEventListener('start', cancelTransition);

  function goToViewpoint(viewpoint, instant = false) {
    desiredPos.set(...viewpoint.position);
    desiredTarget.set(...viewpoint.target);
    desiredFov = viewpoint.fov ?? 44;

    const isInterior = viewpoint.zone === 'interior';
    controls.minDistance = isInterior ? 1.6 : 8.5;
    controls.maxPolarAngle = isInterior ? Math.PI * 0.6 : Math.PI * 0.482;
    controls.rotateSpeed = isInterior ? 0.42 : 0.55;

    if (instant) {
      transitioning = false;
      camera.fov = desiredFov;
      camera.updateProjectionMatrix();
      camera.position.copy(desiredPos);
      controls.target.copy(desiredTarget);
      controls.update();
    } else {
      transitioning = true;
    }
  }

  function update(dt) {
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
  }

  function dispose() {
    controls.removeEventListener('start', cancelTransition);
    controls.dispose();
  }

  return { controls, goToViewpoint, update, dispose };
}
