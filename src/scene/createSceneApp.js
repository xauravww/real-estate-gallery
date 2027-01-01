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
  // Static directional shadows only re-bake when lighting changes or a GLB batch attaches!
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  // Blender 4.2 AgX filmic tone mapping (exact highlight roll-off, rich warm wood & sunlit plaster)
  renderer.toneMapping = THREE.AgXToneMapping;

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

  // True 2-tier lazy loading:
  // - Tier 1 (EAGER): hero exterior/balcony/terrace models visible right on landing
  // - Tier 2 (LAZY): interior micro-props streamed lazily during idle (or immediately when entering a room)
  const anchors = { ...environment.anchors, ...villa.anchors };
  const assetLoader = createAssetLoader(renderer);
  assetLoader.applyPBROverrides(PBR_TEXTURE_OVERRIDES, materials);
  const EAGER_KEYS = [
    'suv',
    'patioSofaSet',
    'readingChair',
    'sideTable',
    'floorLamp',
    'roofSofaBench',
    'sunLoungers',
    'patioUmbrella',
    'barStools',
    'bbqGrill',
    'firePitBowl',
    'rooftopLanterns',
    'balconyLanterns',
    'planterBlack',
    'planterWhite',
    'pottedPalm',
    'gasCooktop',
    'kitchenSink',
    'wineTray',
    'glassDoorHandles',
    'terracePlant',
    'rooftopPlants',
    'masterBed',
    'livingSofa',
    'coffeeTable',
  ];
  const eagerSet = new Set(EAGER_KEYS);
  const LAZY_KEYS = Object.keys(MODEL_MANIFEST).filter((k) => !eagerSet.has(k) && MODEL_MANIFEST[k].enabled);
  const markShadowDirty = () => {
    renderer.shadowMap.needsUpdate = true;
  };

  let lazyStarted = false;
  let lazyPromise = null;
  let allResults = { loaded: [], failed: [] };

  const startLazyInteriorLoad = () => {
    if (lazyStarted) return lazyPromise;
    lazyStarted = true;
    lazyPromise = assetLoader
      .loadAndAttachModels(MODEL_MANIFEST, anchors, {
        keysFilter: LAZY_KEYS,
        batchSize: 2,
        delayMs: 80,
        skipClear: true,
        onBatchLoaded: markShadowDirty,
      })
      .then((res) => {
        allResults = {
          loaded: [...allResults.loaded, ...res.loaded],
          failed: [...allResults.failed, ...res.failed],
        };
        if (window.__auraVilla) window.__auraVilla.assets = allResults;
        markShadowDirty();
        return allResults;
      });
    return lazyPromise;
  };

  // Start Tier 1 AFTER the initial paint frame so SceneLoader renders immediately
  const assetPromise = new Promise((resolve) => setTimeout(resolve, 40))
    .then(() =>
      assetLoader.loadAndAttachModels(MODEL_MANIFEST, anchors, {
        keysFilter: EAGER_KEYS,
        batchSize: 3,
        delayMs: 24,
        onBatchLoaded: markShadowDirty,
      })
    )
    .then((res) => {
      allResults = res;
      if (window.__auraVilla) window.__auraVilla.assets = allResults;
      markShadowDirty();
      // Gently stream interior micro-props in idle background after hero scene is live
      setTimeout(startLazyInteriorLoad, 450);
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
    if (vp.zone === 'interior') startLazyInteriorLoad();
    if (walkMode) {
      walkController.enable(zoneFromViewpoint(vp), { restoreSaved: false });
    } else {
      cameraRig.goToViewpoint(vp);
    }
  }

  function setWalkMode(active, startZone, { restoreSaved = false } = {}) {
    walkMode = Boolean(active);
    if (walkMode) {
      startLazyInteriorLoad();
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
    // Re-bake directional sun shadow once per preset transition burst
    setTimeout(markShadowDirty, 450);
    markShadowDirty();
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
  let disposed = false;

  // Bake lightweight cloud-free PMREM *before* the very first render so Three.js
  // never compiles every PBR shader twice (once without USE_ENVMAP, once with it).
  lighting.ensureEnvBaked?.();

  // Start rendering after parallel shader pre-compile when supported by the GPU driver.
  const startLoop = () => {
    if (disposed) return;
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
  };

  if (typeof renderer.compileAsync === 'function') {
    renderer.compileAsync(scene, camera).then(startLoop, startLoop);
  } else {
    startLoop();
  }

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
      disposed = true;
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
