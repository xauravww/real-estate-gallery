import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Smooth damped OrbitControls + frame-rate-independent preset transitions.
// Cancels preset lerp instantly when user drags/zooms so controls never fight the hand.
export function createCameraRig(camera, domElement, initialViewpoint) {
  camera.position.set(...initialViewpoint.position);

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.72;
  controls.panSpeed = 0.5;
  controls.minDistance = 8.5;
  controls.maxDistance = 48.0;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI * 0.482; // Prevent dipping beneath ground plane
  controls.target.set(...initialViewpoint.target);
  controls.update();

  let transitioning = false;
  const desiredPos = new THREE.Vector3(...initialViewpoint.position);
  const desiredTarget = new THREE.Vector3(...initialViewpoint.target);

  // Immediately yield control back to the user on drag/wheel/touch
  const cancelTransition = () => {
    transitioning = false;
  };
  controls.addEventListener('start', cancelTransition);

  function goToViewpoint(viewpoint, instant = false) {
    desiredPos.set(...viewpoint.position);
    desiredTarget.set(...viewpoint.target);
    if (instant) {
      transitioning = false;
      camera.position.copy(desiredPos);
      controls.target.copy(desiredTarget);
      controls.update();
    } else {
      transitioning = true;
    }
  }

  function update(dt) {
    if (transitioning) {
      const k = 1 - Math.exp(-4.6 * dt);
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
