import * as THREE from 'three';
import { VIEWPOINTS, LIGHTING_PRESETS } from '../config/propertyData.js';
import { MODEL_MANIFEST, PBR_TEXTURE_OVERRIDES } from '../config/modelManifest.js';
import { createSceneTextures } from './textures.js';
import { createSceneMaterials } from './materials.js';
import { createLightingRig } from './lighting.js';
import { createCameraRig } from './cameraRig.js';
import { createWalkController } from './walkController.js';
import { WALK_SPAWNS, sampleFloorY } from './walkCollision.js';
import { createAssetLoader } from './assetLoader.js';
import { buildVilla } from './buildVilla.js';
import { buildEnvironment } from './buildEnvironment.js';

export function createSceneApp(
  canvas,
  { initialView = 'exterior', initialPreset = 'golden', onPortalChange, onExitWalk, onFirstFrame } = {}
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(
    canvas.clientWidth || window.innerWidth,
    canvas.clientHeight || window.innerHeight,
    false
  );
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();

  // Far plane widened to 12000 so Three.js r188 Sky dome (scale 4500) never clips
  const camera = new THREE.PerspectiveCamera(
    44,
    (canvas.clientWidth || window.innerWidth) /
      Math.max(1, canvas.clientHeight || window.innerHeight),
    0.2,
    12000
  );

  const startView = VIEWPOINTS.find((v) => v.id === initialView) || VIEWPOINTS[0];
  const cameraRig = createCameraRig(camera, canvas, startView);
  let activePortalRef = null;
  let walkMode = false;
  let savedOrbitView = startView;

  const walkController = createWalkController(camera, canvas, {
    onPortalChange: (portal) => {
      activePortalRef = portal;
      onPortalChange?.(portal);
    },
    onExitWalk,
  });

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = createSceneTextures(maxAniso);
  const materials = createSceneMaterials(textures);
  const startPreset = LIGHTING_PRESETS.find((p) => p.id === initialPreset) || LIGHTING_PRESETS[1];
  const lighting = createLightingRig(scene, renderer, materials, startPreset);

  const villa = buildVilla(materials);
  const environment = buildEnvironment(materials, textures, lighting);
  scene.add(environment.group);
  scene.add(villa.group);

  // Clean r188 GLTFLoader + Draco + KTX2 + Meshopt + scanned PBR override pipeline
  const anchors = { ...environment.anchors, ...villa.anchors };
  const assetLoader = createAssetLoader(renderer);
  assetLoader.applyPBROverrides(PBR_TEXTURE_OVERRIDES, materials);
  const assetPromise = assetLoader.loadAndAttachModels(MODEL_MANIFEST, anchors).then((res) => {
    if (window.__auraVilla) window.__auraVilla.assets = res;
    return res;
  });

  function zoneFromViewpoint(view) {
    if (!view) return 'exterior';
    if (view.id === 'rooftop') return 'rooftop';
    if (view.id === 'balcony') return 'balcony';
    if (view.id === 'bedroom') return 'bedroom';
    if (view.id === 'bathroom') return 'bathroom';
    if (view.id === 'living') return 'living';
    return 'exterior';
  }

  function setViewpoint(viewId) {
    const vp = VIEWPOINTS.find((v) => v.id === viewId);
    if (!vp) return;
    savedOrbitView = vp;
    if (walkMode) {
      walkController.enable(zoneFromViewpoint(vp), { restoreSaved: false });
    } else {
      cameraRig.goToViewpoint(vp);
    }
  }

  function setWalkMode(active, startZone, { restoreSaved = false } = {}) {
    walkMode = Boolean(active);
    if (walkMode) {
      cameraRig.controls.enabled = false;
      if (walkController.isEnabled?.()) {
        // Already enabled (e.g. after setViewpoint synced zone): keep that position
        return;
      }
      const zone =
        startZone && WALK_SPAWNS[startZone] ? startZone : zoneFromViewpoint(savedOrbitView);
      const spawn = WALK_SPAWNS[zone];
      if (!restoreSaved) {
        const dir = new THREE.Vector3()
          .subVectors(cameraRig.controls.target, camera.position)
          .normalize();
        const eyeY = camera.position.y - 1.62;
        const floorY = sampleFloorY(camera.position.x, camera.position.z, spawn.y);
        if (Math.abs(eyeY - floorY) <= 0.6) {
          walkController.enable(zone, {
            startPose: {
              x: camera.position.x,
              z: camera.position.z,
              yaw: Math.atan2(-dir.x, -dir.z),
              pitch: Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1)),
            },
          });
          return;
        }
      }
      walkController.enable(zone, { restoreSaved });
    } else {
      walkController.disable();
      cameraRig.controls.enabled = true;
      cameraRig.goToViewpoint(savedOrbitView, true);
    }
  }

  function enterActivePortal() {
    if (!activePortalRef) return;
    walkController.triggerPortal(activePortalRef);
  }

  function setLightingPreset(presetId) {
    const preset = LIGHTING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    lighting.applyPreset(preset, false);
  }

  function handleResize() {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  const timer = new THREE.Timer();
  timer.connect(document);
  let reportedFirstFrame = false;

  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
    const elapsed = timer.getElapsed();

    assetLoader.update(dt);
    lighting.update(dt);
    environment.update(elapsed);

    if (walkMode) {
      walkController.update(dt);
    } else {
      cameraRig.update(dt);
    }
    renderer.render(scene, camera);

    if (!reportedFirstFrame) {
      reportedFirstFrame = true;
      onFirstFrame?.();
    }
  });

  window.__auraVilla = {
    renderer,
    scene,
    camera,
    controls: cameraRig.controls,
    anchors,
    assets: { loaded: [], failed: [] },
    assetPromise,
    setViewpoint,
    setLightingPreset,
    setWalkMode,
    enterActivePortal,
  };

  return {
    assetPromise,
    setViewpoint,
    setLightingPreset,
    setWalkMode,
    enterActivePortal,
    setTouchMove: (x, y) => walkController.setTouchMove(x, y),
    setTouchSprint: (s) => walkController.setTouchSprint(s),
    triggerJump: () => walkController.triggerJump(),
    dispose() {
      renderer.setAnimationLoop(null);
      timer.dispose();
      window.removeEventListener('resize', handleResize);
      walkController.disable();
      cameraRig.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
      assetLoader.dispose();
      villa.dispose();
      environment.dispose();
      lighting.dispose();
      materials.dispose();
      textures.dispose();
      renderer.dispose();
      if (window.__auraVilla) delete window.__auraVilla;
    },
  };
}
