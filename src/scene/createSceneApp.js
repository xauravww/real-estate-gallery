import * as THREE from 'three';
import { VIEWPOINTS, LIGHTING_PRESETS } from '../config/propertyData.js';
import { MODEL_MANIFEST, PBR_TEXTURE_OVERRIDES } from '../config/modelManifest.js';
import { createSceneTextures } from './textures.js';
import { createSceneMaterials } from './materials.js';
import { createLightingRig } from './lighting.js';
import { createCameraRig } from './cameraRig.js';
import { createWalkController } from './walkController.js';
import { WALK_SPAWNS, WALK_SURFACES, sampleFloorY, isPointInsideZone } from './walkCollision.js';
import { createAssetLoader } from './assetLoader.js';
import { buildVilla } from './buildVilla.js';
import { buildEnvironment } from './buildEnvironment.js';
import { buildFloorHotspots } from './floorHotspots.js';
import { createSlidingDoorSet } from './slidingDoors.js';
import { createScaleFigure } from './scaleFigure.js';
import { TOUR_LEGS, SCALE_FIGURE_SPOTS } from './tourPlan.js';

export function createSceneApp(
  canvas,
  {
    initialView = 'exterior',
    initialPreset = 'golden',
    onPortalChange,
    onExitWalk,
    onFirstFrame,
    onTourChange,
    onFloorHover,
  } = {}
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

  // ---- Interactivity: operable sliding glass doors, facade click targets, scale figure ----
  const doors = createSlidingDoorSet(villa.slidingDoors);
  const hotspots = buildFloorHotspots();
  scene.add(hotspots.group);
  const scaleFigure = createScaleFigure();
  scene.add(scaleFigure.group);

  // Invisible floor proxies mirroring the exact WALK_SURFACES collision model, so the
  // brushed-gold Click-Floor-to-Walk ring always lands on a place you can actually stand.
  const floorProxyGroup = new THREE.Group();
  floorProxyGroup.name = 'WalkFloorProxies';
  const floorProxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const floorProxyMeshes = WALK_SURFACES.map((s) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(0.01, s.maxX - s.minX), Math.max(0.01, s.maxZ - s.minZ)),
      floorProxyMat
    );
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set((s.minX + s.maxX) * 0.5, s.topY, (s.minZ + s.maxZ) * 0.5);
    mesh.userData.topY = s.topY;
    floorProxyGroup.add(mesh);
    return mesh;
  });
  floorProxyGroup.visible = false;
  scene.add(floorProxyGroup);

  const walkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.155, 0.215, 44),
    new THREE.MeshBasicMaterial({
      color: 0xd8b878,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  walkRing.rotation.x = -Math.PI * 0.5;
  walkRing.visible = false;
  walkRing.renderOrder = 3;
  scene.add(walkRing);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownPos = null;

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
    // Garden / exterior greens & poolside seating — part of the landing sightline
    'gardenHedge',
    'gardenTopiary',
    'poolLoungers',
    'poolUmbrella',
    'gardenSofa',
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

  // ---------------------------------------------------------------------------------
  // Pointer picking: facade floor targets (orbit mode) + floor ring (walk mode)
  // ---------------------------------------------------------------------------------
  function updatePointerNdc(event) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNdc.y = -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  function pickFloorTarget(event) {
    updatePointerNdc(event);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hotspots.picker, false);
    return hits.length ? hits[0].object.userData : null;
  }

  function pickWalkFloor(event) {
    updatePointerNdc(event);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(floorProxyMeshes, false);
    if (!hits.length) return null;
    const hit = hits[0];
    const zone = walkController.getZone();
    // Ignore distant/other-level hits and anything outside the current room envelope
    const eyeFloor = sampleFloorY(camera.position.x, camera.position.z, hit.point.y + 1.62);
    if (Math.abs(hit.point.y - eyeFloor) > 0.75) return null;
    if (!isPointInsideZone(hit.point.x, hit.point.z, zone, 0.05)) return null;
    return hit.point;
  }

  function hideWalkRing() {
    if (walkRing.visible) walkRing.visible = false;
  }

  function onCanvasPointerMove(event) {
    if (tourActive) return;
    if (walkMode) {
      const hit = pickWalkFloor(event);
      if (hit) {
        walkRing.position.set(hit.x, hit.y + 0.012, hit.z);
        walkRing.visible = true;
      } else {
        hideWalkRing();
      }
      return;
    }
    const target = pickFloorTarget(event);
    canvas.style.cursor = target ? 'pointer' : '';
    onFloorHover?.(target ? { id: target.floorId, label: target.floorLabel } : null);
  }

  function onCanvasPointerDown(event) {
    pointerDownPos = { x: event.clientX, y: event.clientY };
    if (tourActive) {
      stopTour();
      return;
    }
  }

  function onCanvasPointerUp(event) {
    const down = pointerDownPos;
    pointerDownPos = null;
    if (!down) return;
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 7) return; // that was a drag
    if (tourActive) return;

    if (walkMode) {
      const hit = pickWalkFloor(event);
      if (hit) {
        walkRing.position.set(hit.x, hit.y + 0.012, hit.z);
        walkRing.visible = true;
        walkController.setMoveGoal(hit.x, hit.z);
      }
      return;
    }

    const target = pickFloorTarget(event);
    if (target?.viewpoint) flyIntoRoom(target.viewpoint);
  }

  function onCanvasWheel() {
    if (tourActive) stopTour();
  }

  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);
  canvas.addEventListener('wheel', onCanvasWheel, { passive: true });

  function zoneFromViewpoint(view) {
    if (!view) return 'exterior';
    if (view.id === 'rooftop') return 'rooftop';
    if (view.id === 'balcony') return 'balcony';
    if (view.id === 'bedroom') return 'bedroom';
    if (view.id === 'bathroom') return 'bathroom';
    if (view.id === 'living') return 'living';
    return 'exterior';
  }

  // ---------------------------------------------------------------------------------
  // Click-a-Floor Fly-In: reuse the tour's verified arcs, but only the portion that
  // leads to the chosen room. The sliding glass door opens before the camera crosses
  // the threshold and closes behind it — one continuous move, no black fade.
  // ---------------------------------------------------------------------------------
  const FLY_IN_LEGS = {
    living: ['enter_living'],
    bedroom: ['rise_to_master'],
    bathroom: ['rise_to_master', 'to_bath'],
    balcony: ['rise_to_master'],
    rooftop: ['rise_to_master', 'to_rooftop'],
  };

  const samePoint = (a, b) => Math.abs(a[0] - b[0]) < 1e-4 && Math.abs(a[1] - b[1]) < 1e-4 && Math.abs(a[2] - b[2]) < 1e-4;

  function isInsideBounds(bounds) {
    if (!bounds) return false;
    return (
      camera.position.x > bounds.minX &&
      camera.position.x < bounds.maxX &&
      camera.position.z > bounds.minZ &&
      camera.position.z < bounds.maxZ
    );
  }

  function flyIntoRoom(viewId) {
    const vp = VIEWPOINTS.find((v) => v.id === viewId);
    if (!vp) return;
    if (walkMode) {
      setViewpoint(viewId);
      return;
    }
    stopTour();
    savedOrbitView = vp;
    startLazyInteriorLoad();

    const legIds = FLY_IN_LEGS[viewId];
    // Already in the room, or no verified door arc for this room: use the damped preset move.
    if (!legIds || isInsideBounds(vp.bounds)) {
      cameraRig.goToViewpoint(vp);
      return;
    }

    const legs = legIds.map((id) => TOUR_LEGS.find((l) => l.id === id)).filter(Boolean);
    if (!legs.length) {
      cameraRig.goToViewpoint(vp);
      return;
    }

    const positions = [];
    const targets = [];
    let duration = 0;
    const doorIds = new Set();
    for (const leg of legs) {
      duration += leg.duration;
      (leg.doors || []).forEach((d) => doorIds.add(d));
      for (let i = 0; i < leg.positions.length; i++) {
        const p = leg.positions[i];
        const last = positions[positions.length - 1];
        if (last && samePoint(last, p)) {
          targets[targets.length - 1] = leg.targets[i];
          continue;
        }
        positions.push(p);
        targets.push(leg.targets[i]);
      }
    }

    // Start the arc from wherever the camera actually is, so there is never a jump.
    if (new THREE.Vector3(...positions[0]).distanceTo(camera.position) > 1.4) {
      positions.unshift([camera.position.x, camera.position.y, camera.position.z]);
      targets.unshift([cameraRig.controls.target.x, cameraRig.controls.target.y, cameraRig.controls.target.z]);
    }

    doorIds.forEach((id) => doors.open(id));
    cameraRig.playPath({
      positions,
      targets,
      duration: Math.max(2.4, Math.min(6.2, duration * 0.42)),
      fov: vp.fov,
      zone: vp.zone,
      bounds: vp.bounds || null,
      onDone: () => {
        doors.closeAll();
      },
    });
  }

  // ---------------------------------------------------------------------------------
  // Auto-tour: plays every leg of TOUR_LEGS back to back, pausing briefly at each stop.
  // Dragging, scrolling or Escape stops it immediately.
  // ---------------------------------------------------------------------------------
  let tourActive = false;
  let tourIndex = -1;
  let tourDwell = 0;

  function startTourLeg(index) {
    const leg = TOUR_LEGS[index];
    if (!leg) {
      stopTour();
      return;
    }
    tourIndex = index;
    startLazyInteriorLoad();
    doors.closeAll();
    (leg.doors || []).forEach((id) => doors.open(id));
    const vp = leg.viewpoint ? VIEWPOINTS.find((v) => v.id === leg.viewpoint) : null;
    cameraRig.playPath({
      positions: leg.positions,
      targets: leg.targets,
      duration: leg.duration,
      fov: vp?.fov ?? null,
      zone: vp?.zone ?? null,
      bounds: vp?.bounds ?? null,
      onDone: () => {
        tourDwell = 0.85;
      },
    });
    onTourChange?.({
      active: true,
      id: leg.id,
      label: leg.label,
      index,
      total: TOUR_LEGS.length,
    });
  }

  function startTour() {
    if (walkMode) return false;
    stopTour();
    tourActive = true;
    tourDwell = 0;
    startTourLeg(0);
    return true;
  }

  function stopTour() {
    if (!tourActive) return false;
    tourActive = false;
    tourIndex = -1;
    tourDwell = 0;
    cameraRig.cancelPath();
    doors.closeAll();
    onTourChange?.(null);
    return true;
  }

  function setScaleFigure(on) {
    const visible = scaleFigure.setVisible(on);
    if (visible) placeScaleFigure(currentFigureZone());
    return visible;
  }

  function currentFigureZone() {
    if (walkMode) return walkController.getZone();
    return zoneFromViewpoint(savedOrbitView);
  }

  function placeScaleFigure(zoneKey) {
    const spot = SCALE_FIGURE_SPOTS[zoneKey] || SCALE_FIGURE_SPOTS.exterior;
    scaleFigure.placeAt(spot.x, spot.y, spot.z, spot.yaw);
  }

  function setViewpoint(viewId) {
    const vp = VIEWPOINTS.find((v) => v.id === viewId);
    if (!vp) return;
    savedOrbitView = vp;
    if (vp.zone === 'interior') startLazyInteriorLoad();
    if (walkMode) {
      walkController.enable(zoneFromViewpoint(vp), { restoreSaved: false });
    } else if (FLY_IN_LEGS[viewId] && !isInsideBounds(vp.bounds)) {
      // Interior presets get the same door-opening fly-in as clicking the facade.
      flyIntoRoom(viewId);
    } else {
      cameraRig.goToViewpoint(vp);
    }
  }

  function setWalkMode(active, startZone, { restoreSaved = false } = {}) {
    walkMode = Boolean(active);
    if (walkMode) {
      stopTour();
      startLazyInteriorLoad();
      canvas.style.cursor = '';
      onFloorHover?.(null);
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
      hideWalkRing();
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
  let activeFigureZone = null;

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
      doors.update(dt);

      // Tour: hold briefly at each stop, then play the next leg of the same glide.
      if (tourActive && !cameraRig.isPathActive()) {
        if (tourDwell > 0) {
          tourDwell -= dt;
        } else if (tourIndex + 1 < TOUR_LEGS.length) {
          startTourLeg(tourIndex + 1);
        } else {
          stopTour();
        }
      }

      if (walkMode) {
        walkController.update(dt);
      } else {
        cameraRig.update(dt);
      }

      const figureZone = currentFigureZone();
      if (figureZone !== activeFigureZone) {
        activeFigureZone = figureZone;
        placeScaleFigure(figureZone);
      }
      scaleFigure.update(dt);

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
    startTour,
    stopTour,
    flyIntoRoom,
    setScaleFigure,
    isTourActive: () => tourActive,
  };

  return {
    assetPromise,
    setViewpoint,
    setLightingPreset,
    setWalkMode,
    enterActivePortal,
    startTour,
    stopTour,
    flyIntoRoom,
    setScaleFigure,
    isTourActive: () => tourActive,
    setTouchMove: (x, y) => walkController.setTouchMove(x, y),
    setTouchSprint: (s) => walkController.setTouchSprint(s),
    triggerJump: () => walkController.triggerJump(),
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      timer.dispose();
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointermove', onCanvasPointerMove);
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      canvas.removeEventListener('pointerup', onCanvasPointerUp);
      canvas.removeEventListener('pointercancel', onCanvasPointerUp);
      canvas.removeEventListener('wheel', onCanvasWheel);
      walkController.disable();
      cameraRig.dispose();
      doors.dispose();
      hotspots.dispose();
      scaleFigure.dispose();
      floorProxyMeshes.forEach((m) => m.geometry.dispose());
      floorProxyMat.dispose();
      walkRing.geometry.dispose();
      walkRing.material.dispose();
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
