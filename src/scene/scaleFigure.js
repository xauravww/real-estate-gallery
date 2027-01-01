import * as THREE from 'three';

// Stylized 1.83 m (6 ft) matte-grey architectural scale figure.
// Deliberately neutral — a buyer should read "doorway height" and "bed length",
// never "a plastic mannequin in my living room". No emissive, no specular hype.

const HEIGHT = 1.83;

function capsule(radius, length, mat, radialSegments = 12) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 6, radialSegments), mat);
}

export function createScaleFigure() {
  const group = new THREE.Group();
  group.name = 'ScaleFigure';
  group.visible = false;

  const body = new THREE.MeshStandardMaterial({
    color: 0x9a9d9f,
    roughness: 0.86,
    metalness: 0.0,
  });
  const joint = new THREE.MeshStandardMaterial({
    color: 0x86898b,
    roughness: 0.9,
    metalness: 0.0,
  });

  const root = new THREE.Group();
  group.add(root);

  // --- head + neck (crown at exactly 1.83 m) ---
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.108, 16, 12), body);
  head.scale.set(0.94, 1.06, 1.0);
  head.position.y = HEIGHT - 0.118;
  root.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.075, 10), joint);
  neck.position.y = HEIGHT - 0.245;
  root.add(neck);

  // --- torso (shoulder 1.51 -> hip 0.93, total 1.83 m walk-in scale) ---
  const torso = capsule(0.155, 0.34, body);
  torso.position.y = 1.26;
  torso.scale.set(1.02, 1.0, 0.66);
  root.add(torso);

  const hips = capsule(0.145, 0.1, body);
  hips.position.y = 0.99;
  hips.scale.set(1.0, 1.0, 0.72);
  root.add(hips);

  // --- arms ---
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  [armL, armR].forEach((arm, i) => {
    const upper = capsule(0.05, 0.28, body);
    upper.position.y = -0.16;
    const lower = capsule(0.044, 0.26, body);
    lower.position.y = -0.44;
    const hand = capsule(0.042, 0.06, joint);
    hand.position.y = -0.63;
    arm.add(upper, lower, hand);
    arm.position.set(i === 0 ? -0.215 : 0.215, 1.48, 0);
    arm.rotation.z = i === 0 ? 0.055 : -0.055;
    root.add(arm);
  });

  // --- legs + feet ---
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  [legL, legR].forEach((leg, i) => {
    const thigh = capsule(0.072, 0.3, body);
    thigh.position.y = -0.21;
    const shin = capsule(0.058, 0.3, body);
    shin.position.y = -0.58;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.062, 0.235), joint);
    foot.position.set(0, -0.845, 0.045);
    leg.add(thigh, shin, foot);
    leg.position.set(i === 0 ? -0.095 : 0.095, 0.9, 0);
    root.add(leg);
  });

  // --- soft contact AO so the figure never looks pasted on the floor ---
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.46)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    })
  );
  ao.rotation.x = -Math.PI * 0.5;
  ao.position.y = 0.006;
  group.add(ao);

  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });

  let phase = Math.random() * Math.PI * 2;
  let visible = false;

  function setVisible(next) {
    visible = Boolean(next);
    group.visible = visible;
    return visible;
  }

  function placeAt(x, floorY, z, yaw = 0) {
    group.position.set(x, floorY, z);
    group.rotation.y = yaw;
  }

  function update(dt) {
    if (!visible) return;
    phase += dt;
    // Subtle weight shift + arm/leg counter-swing: reads as a person standing, not a statue.
    const sway = Math.sin(phase * 1.15);
    const step = Math.sin(phase * 1.15 + Math.PI * 0.5) * 0.5;
    root.position.y = Math.abs(Math.sin(phase * 1.15)) * 0.008;
    root.rotation.y = sway * 0.035;
    armL.rotation.x = step * 0.11;
    armR.rotation.x = -step * 0.11;
    legL.rotation.x = -step * 0.035;
    legR.rotation.x = step * 0.035;
  }

  function dispose() {
    group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
    body.dispose();
    joint.dispose();
    shadowTex.dispose();
    ao.material.dispose();
  }

  return { group, setVisible, placeAt, update, dispose, get visible() { return visible; } };
}
