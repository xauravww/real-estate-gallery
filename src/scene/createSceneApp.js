import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { N8AOPass } from 'n8ao';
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
import { createFirstPersonRig } from './firstPersonRig.js';
import { createFootstepAudio } from './footstepAudio.js';
import { batchStaticMeshes } from './batchStaticMeshes.js';
import { tagBakeableMeshes, exportBakeBundle, createLightmapController } from './applyLightmaps.js';

const isTouchDevice =
  typeof window !== 'undefined' &&
  (navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)')?.matches);

export function createSceneApp(
  canvas,
  {
    initialView = 'exterior',
    initialPreset = 'golden',
    onPortalChange,
    onExitWalk,
    onFirstFrame,
    onLoadProgress,
    onTourChange,
    onFloorHover,
    onZoneChange,
    onTogglePhone,
    onPhoneAction,
    onRoomLoading,
  } = {}
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'default',
  });
  const maxDpr = Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.5 : 1.5);
  const minDpr = isTouchDevice ? 1.0 : 1.1;
  let currentDpr = maxDpr;
  renderer.setPixelRatio(currentDpr);
  renderer.setSize(
    canvas.clientWidth || window.innerWidth,
    canvas.clientHeight || window.innerHeight,
    false
  );
  // Baked once during the loader (autoUpdate = false) for crisp sunlight depth at near-zero per-frame cost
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
    0.08,
    9500
  );
  scene.add(camera);

  const composerTarget = new THREE.WebGLRenderTarget(
    Math.max(1, canvas.clientWidth || window.innerWidth),
    Math.max(1, canvas.clientHeight || window.innerHeight),
    { type: THREE.HalfFloatType }
  );
  const composer = new EffectComposer(renderer, composerTarget);
  composer.addPass(new RenderPass(scene, camera));
  const n8aoPass = new N8AOPass(
    scene,
    camera,
    canvas.clientWidth || window.innerWidth,
    canvas.clientHeight || window.innerHeight
  );
  n8aoPass.configuration.aoRadius = 1.0;
  n8aoPass.configuration.distanceFalloff = 0.85;
  n8aoPass.configuration.intensity = 1.45;
  n8aoPass.configuration.halfRes = false;
  n8aoPass.configuration.screenSpaceRadius = false;
  n8aoPass.configuration.gammaCorrection = false;
  composer.addPass(n8aoPass);
  composer.addPass(new OutputPass());
  if (isTouchDevice) {
    composer.addPass(new SMAAPass());
  }

  const startView = VIEWPOINTS.find((v) => v.id === initialView) || VIEWPOINTS[0];
  const cameraRig = createCameraRig(camera, canvas, startView);
  let activePortalRef = null;
  let walkMode = false;
  let savedOrbitView = startView;

  const assetLoader = createAssetLoader(renderer);
  const footstepAudio = createFootstepAudio();
  const firstPersonRig = createFirstPersonRig(camera, assetLoader);
  let phoneOpen = false;

  const unlockAudio = () => footstepAudio.unlock();
  window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { once: true, passive: true });

  const walkController = createWalkController(camera, canvas, {
    onPortalChange: (portal) => {
      activePortalRef = portal;
      onPortalChange?.(portal);
    },
    onStep: ({ surface, sprinting }) => {
      footstepAudio.playStep(surface, sprinting);
    },
    onLand: ({ surface }) => {
      footstepAudio.playLand(surface);
    },
    onZoneChange: (zoneId) => {
      firstPersonRig.setZone(zoneId);
      onZoneChange?.(zoneId);
      loadRoomDetails(zoneId);
    },
    onTogglePhone: (forceState) => {
      onTogglePhone?.(forceState);
    },
    onExitWalk,
  });

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = createSceneTextures(maxAniso);
  const materials = createSceneMaterials(textures);
  const startPreset = LIGHTING_PRESETS.find((p) => p.id === initialPreset) || LIGHTING_PRESETS[0];
  const lighting = createLightingRig(scene, renderer, materials, startPreset);

  const villa = buildVilla(materials);
  const environment = buildEnvironment(materials, textures, lighting);
  // Batch hundreds of static architectural meshes (slats, louvers, trims, mullions, pavers)
  // into ~40 merged GPU draw calls while preserving animated sliding doors, water & GLB anchors.
  const slidingExcludes = (villa.slidingDoors || []).flatMap((d) => [d?.group, d?.group?.userData?.slidingLeaf]);
  const villaBatch = batchStaticMeshes(villa.group, { excludeObjects: slidingExcludes });
  const envBatch = batchStaticMeshes(environment.group);
  scene.add(environment.group);
  scene.add(villa.group);

  // Tag static villa shell meshes for offline Cycles ray-traced UV1 lightmap baking
  const bakeMeshMap = tagBakeableMeshes(villa.group);
  const lightmaps = createLightmapController(bakeMeshMap, {
    onStateChange: ({ active, hasGi }) => {
      lighting.setLightmapActive(Boolean(active && hasGi));
      // Dial back screen-space N8AO once baked Cycles AO + GI lightmaps are active (avoids crunchy double-AO)
      n8aoPass.configuration.intensity = active ? 0.42 : 1.45;
      renderer.shadowMap.needsUpdate = true;
    },
  });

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

  // Clean deterministic loading:
  // - CORE_KEYS load 100% DURING the initial loader with real 0-100% progress + shader/shadow warmup.
  // - ZERO background timers fire after the loader closes (no post-load stutter or freeze).
  // - Small interior micro-props load on-demand ONLY when the user enters that specific room.
  const anchors = { ...environment.anchors, ...villa.anchors };
  const pbrOverridesPromise = assetLoader.applyPBROverrides(PBR_TEXTURE_OVERRIDES, materials);

  const CORE_KEYS = [
    'heroTree',
    'palmTree',
    'neighborVillaA',
    'neighborVillaB',
    'suv',
    'gardenHedge',
    'gardenTopiary',
    'gardenGrassTuft',
    'gardenShrub',
    'poolLoungers',
    'poolUmbrella',
    'gardenSofa',
    'patioSofaSet',
    'roofSofaBench',
    'sunLoungers',
    'patioUmbrella',
    'livingSofa',
    'coffeeTable',
    'masterBed',
    'bathVanity',
    'bathTub',
    'bathToilet',
  ].filter((k) => MODEL_MANIFEST[k]?.enabled);

  const ROOM_MICRO_KEYS = {
    living: ['gasCooktop', 'kitchenSink', 'wineTray', 'espressoMachine', 'barStools', 'plantMonstera', 'floorLamp', 'glassDoorHandles'],
    bedroom: ['bedroomRug', 'nightstands', 'bedsideLamps', 'alarmClock', 'scentedCandle', 'bedsideBooks', 'ceilingLinearLamp', 'wardrobe', 'foldedClothes', 'hangingShirts', 'designerHandbag', 'ceramicVase', 'wickerCrates', 'splitACs', 'readingChair', 'sideTable', 'plantFiddle', 'fullLengthMirror'],
    bathroom: ['soapDispenser', 'rainShower', 'bathPlant', 'bathTowelsRolled', 'toiletBrush', 'bathBin', 'tpRoll', 'bathMat', 'soapDish', 'handShower', 'toothbrushHolder', 'serumBottle', 'shampooSet', 'towelStack'],
    balcony: ['balconyLanterns', 'planterBlack', 'planterWhite', 'pottedPalm', 'terracePlant'],
    rooftop: ['bbqGrill', 'firePitBowl', 'rooftopLanterns', 'rooftopPlants'],
  };

  let shadowBakeTimer = null;
  const markShadowDirty = () => {
    if (isTouchDevice) return;
    if (shadowBakeTimer) return;
    shadowBakeTimer = window.setTimeout(() => {
      shadowBakeTimer = null;
      renderer.shadowMap.needsUpdate = true;
    }, 240);
  };

  const ROOM_LABELS = {
    living: 'Living Room',
    bedroom: 'Master Suite',
    bathroom: 'Master Bath',
    balcony: 'Balcony',
    rooftop: 'Terrace',
  };

  const loadedRooms = new Set();
  const roomLoadPromises = new Map();
  let allResults = { loaded: [], failed: [] };

  const loadRoomDetails = (roomId, { showOverlay = false } = {}) => {
    if (!roomId || tourActive) return Promise.resolve(allResults);
    if (loadedRooms.has(roomId)) return Promise.resolve(allResults);
    if (roomLoadPromises.has(roomId)) {
      if (showOverlay) {
        onRoomLoading?.({ active: true, label: `Loading ${ROOM_LABELS[roomId] || roomId}…`, progress: 45 });
        roomLoadPromises.get(roomId).finally(() => onRoomLoading?.({ active: false, label: '', progress: 100 }));
      }
      return roomLoadPromises.get(roomId);
    }

    const keys = (ROOM_MICRO_KEYS[roomId] || []).filter((k) => MODEL_MANIFEST[k]?.enabled);
    if (!keys.length) {
      loadedRooms.add(roomId);
      return Promise.resolve(allResults);
    }

    if (showOverlay) {
      onRoomLoading?.({ active: true, label: `Loading ${ROOM_LABELS[roomId] || roomId}…`, progress: 12 });
    }

    const p = assetLoader
      .loadAndAttachModels(MODEL_MANIFEST, anchors, {
        keysFilter: keys,
        batchSize: showOverlay ? 2 : 1,
        delayMs: showOverlay ? 18 : 110,
        skipClear: true,
        onBatchLoaded: null,
        onProgress: showOverlay
          ? (done, total) => {
              onRoomLoading?.({
                active: true,
                label: `Loading ${ROOM_LABELS[roomId] || roomId}…`,
                progress: Math.min(98, Math.round(12 + (done / Math.max(1, total)) * 86)),
              });
            }
          : null,
      })
      .then((res) => {
        loadedRooms.add(roomId);
        roomLoadPromises.delete(roomId);
        allResults = {
          loaded: [...allResults.loaded, ...res.loaded],
          failed: [...allResults.failed, ...res.failed],
        };
        if (window.__auraVilla) window.__auraVilla.assets = allResults;
        markShadowDirty();
        if (showOverlay) {
          onRoomLoading?.({ active: false, label: '', progress: 100 });
        }
        return allResults;
      })
      .catch(() => {
        roomLoadPromises.delete(roomId);
        if (showOverlay) onRoomLoading?.({ active: false, label: '', progress: 100 });
        return allResults;
      });

    roomLoadPromises.set(roomId, p);
    return p;
  };

  // Alias preserved for room fly-ins — loads ONLY the requested room on demand
  const startLazyInteriorLoad = (roomId, opts) => loadRoomDetails(roomId, opts);

  const stageLabelForKey = (key) => {
    if (/tree|palm|hedge|topiary/i.test(key)) return 'Arranging landscape & trees';
    if (/pool|garden|patio|roof|lounger|umbrella|suv/i.test(key)) return 'Placing exterior lounge';
    return 'Furnishing residence spaces';
  };

  onLoadProgress?.({ progress: 6, label: 'Preparing architecture & daylight', ready: false });

  let resolveAssetsReady;
  const assetPromise = new Promise((resolve) => {
    resolveAssetsReady = resolve;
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
    if (phoneOpen) {
      if (event.pointerType === 'touch') return;
      const screenMesh = firstPersonRig.getScreenMesh();
      if (screenMesh) {
        updatePointerNdc(event);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(screenMesh, false);
        const hovering = hits.length ? firstPersonRig.handleScreenHover(hits[0].uv) : firstPersonRig.handleScreenHover(null);
        canvas.style.cursor = hovering ? 'pointer' : '';
      }
      return;
    }
    if (event.pointerType === 'touch') return;
    if (walkMode) {
      updatePointerNdc(event);
      raycaster.setFromCamera(pointerNdc, camera);
      const phoneHits = raycaster.intersectObjects(firstPersonRig.phoneHitTargets, false);
      if (phoneHits.length) {
        canvas.style.cursor = 'pointer';
        hideWalkRing();
        return;
      }
      canvas.style.cursor = '';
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
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 9) return; // that was a drag
    if (tourActive) return;

    // When the 3D held phone is raised, raycast directly onto its OLED screen UI
    if (phoneOpen) {
      updatePointerNdc(event);
      raycaster.setFromCamera(pointerNdc, camera);
      const screenMesh = firstPersonRig.getScreenMesh();
      if (screenMesh) {
        const screenHits = raycaster.intersectObject(screenMesh, false);
        if (screenHits.length) {
          const btn = firstPersonRig.handleScreenTap(screenHits[0].uv);
          if (btn) {
            footstepAudio.playTap();
            onPhoneAction?.(btn);
          }
          return;
        }
      }
      // Tapping outside the 3D phone lowers it cleanly
      const bodyHits = raycaster.intersectObjects(firstPersonRig.phoneHitTargets, false);
      if (!bodyHits.length) {
        onTogglePhone?.(false);
      }
      return;
    }

    if (walkMode) {
      updatePointerNdc(event);
      raycaster.setFromCamera(pointerNdc, camera);
      const phoneHits = raycaster.intersectObjects(firstPersonRig.phoneHitTargets, false);
      if (phoneHits.length) {
        onTogglePhone?.(true);
        return;
      }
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
  // Click-a-Floor / Viewpoint selection: fly directly to the chosen room/viewpoint
  // instead of detouring through the ground-floor kitchen first.
  function flyIntoRoom(viewId) {
    const vp = VIEWPOINTS.find((v) => v.id === viewId);
    if (!vp) return;
    if (walkMode) {
      setViewpoint(viewId);
      return;
    }
    stopTour({ reset: true });
    savedOrbitView = vp;
    startLazyInteriorLoad(viewId);
    cameraRig.cancelPath({ enableControls: true });
    cameraRig.goToViewpoint(vp);
  }

  // ---------------------------------------------------------------------------------
  // Auto-tour: plays every leg of TOUR_LEGS with human pacing & dwell pauses.
  // Clicking/dragging/scrolling/Escape/Pause saves the exact spot so Play resumes there.
  // ---------------------------------------------------------------------------------
  let tourActive = false;
  let tourIndex = -1;
  let tourDwell = 0;
  let savedTourState = null; // { legIndex, elapsed, dwellRemaining }

  function startTourLeg(index, { startElapsed = 0, connectFromCurrent = false } = {}) {
    const leg = TOUR_LEGS[index];
    if (!leg) {
      stopTour({ reset: true });
      return;
    }
    tourIndex = index;

    const legPositions = leg.positions.slice();
    const legTargets = leg.targets.slice();
    // Smoothly connect from current camera position when starting mid-tour or from another room
    if (connectFromCurrent && startElapsed <= 0.05 && new THREE.Vector3(...legPositions[0]).distanceTo(camera.position) > 0.8) {
      legPositions.unshift([camera.position.x, camera.position.y, camera.position.z]);
      legTargets.unshift([cameraRig.controls.target.x, cameraRig.controls.target.y, cameraRig.controls.target.z]);
    }

    doors.closeAll();
    (leg.doors || []).forEach((id) => doors.open(id));
    const vp = leg.viewpoint ? VIEWPOINTS.find((v) => v.id === leg.viewpoint) : null;
    cameraRig.playPath({
      positions: legPositions,
      targets: legTargets,
      duration: leg.duration,
      startElapsed,
      fov: vp?.fov ?? null,
      zone: vp?.zone ?? null,
      bounds: vp?.bounds ?? null,
      easeStart: true,
      easeEnd: true,
      onDone: () => {
        tourDwell = typeof leg.dwell === 'number' ? leg.dwell : 1.8;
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

  let tourStartIndex = 0;

  function findStartLegForView(viewId) {
    // Each leg begins where the previous room ends, so starting from the leg that LEAVES
    // the current room gives zero backtracking or flying backward through walls.
    const nextLegByView = {
      exterior: 'arrival',
      poolside: 'enter_living',
      living: 'living_kitchen',
      bedroom: 'to_bath',
      bathroom: 'to_rooftop',
      balcony: 'to_rooftop',
      rooftop: 'arrival',
    };
    const legId = nextLegByView[viewId];
    if (!legId) return 0;
    const idx = TOUR_LEGS.findIndex((leg) => leg.id === legId);
    return idx >= 0 ? idx : 0;
  }

  function startTour(fromViewId) {
    if (walkMode) return false;
    // Resume from the exact saved spot if the tour was paused/clicked mid-way
    const resume = savedTourState;
    stopTour({ reset: false, preserveSaved: true });
    tourActive = true;
    if (resume && TOUR_LEGS[resume.legIndex]) {
      savedTourState = null;
      tourStartIndex = resume.legIndex;
      if (resume.elapsed != null) {
        tourDwell = 0;
        startTourLeg(resume.legIndex, { startElapsed: resume.elapsed, connectFromCurrent: false });
      } else {
        tourIndex = resume.legIndex;
        tourDwell = Math.max(0.4, resume.dwellRemaining || 0.8);
        const leg = TOUR_LEGS[resume.legIndex];
        onTourChange?.({
          active: true,
          id: leg.id,
          label: leg.label,
          index: resume.legIndex,
          total: TOUR_LEGS.length,
        });
      }
      return true;
    }
    savedTourState = null;
    tourDwell = 0;
    const startIdx = findStartLegForView(fromViewId || savedOrbitView?.id);
    tourStartIndex = startIdx;
    startTourLeg(startIdx, { connectFromCurrent: true });
    return true;
  }

  function stopTour({ enableControls = true, reset = false, preserveSaved = false } = {}) {
    const wasActive = tourActive || cameraRig.isPathActive();
    if (!preserveSaved) {
      if (reset) {
        savedTourState = null;
      } else if (tourActive && tourIndex >= 0 && TOUR_LEGS[tourIndex]) {
        const prog = cameraRig.getPathProgress?.();
        savedTourState = prog
          ? { legIndex: tourIndex, elapsed: prog.elapsed, dwellRemaining: 0 }
          : { legIndex: tourIndex, elapsed: null, dwellRemaining: tourDwell };
      }
    }
    tourActive = false;
    tourIndex = -1;
    tourDwell = 0;
    cameraRig.cancelPath({ enableControls });
    doors.closeAll();
    if (wasActive) onTourChange?.(null);
    return wasActive;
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
    stopTour({ enableControls: !walkMode, reset: true });
    loadRoomDetails(viewId, { showOverlay: true });
    savedOrbitView = vp;
    if (walkMode) {
      walkController.enable(zoneFromViewpoint(vp), { restoreSaved: false });
      firstPersonRig.setVisible(true);
      firstPersonRig.setZone(walkController.getZone());
    } else {
      cameraRig.cancelPath({ enableControls: true });
      cameraRig.goToViewpoint(vp);
    }
  }

  function setWalkMode(active, startZone, { restoreSaved = false } = {}) {
    walkMode = Boolean(active);
    if (walkMode) {
      stopTour({ enableControls: false });
      phoneOpen = false;
      firstPersonRig.setPhoneOpen(false);
      walkController.setInputLocked(false);
      if (startZone) loadRoomDetails(startZone);
      canvas.style.cursor = '';
      onFloorHover?.(null);
      cameraRig.controls.enabled = false;
      if (walkController.isEnabled?.()) {
        if (startZone && WALK_SPAWNS[startZone] && !restoreSaved && startZone !== walkController.getZone()) {
          walkController.teleportToZone(startZone);
        }
        firstPersonRig.setVisible(true);
        firstPersonRig.setZone(walkController.getZone());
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
          firstPersonRig.setVisible(true);
          firstPersonRig.setZone(walkController.getZone());
          return;
        }
      }
      walkController.enable(zone, { restoreSaved });
      firstPersonRig.setVisible(true);
      firstPersonRig.setZone(walkController.getZone());
    } else {
      walkController.disable();
      firstPersonRig.setVisible(false);
      firstPersonRig.setPhoneOpen(false);
      phoneOpen = false;
      walkController.setInputLocked(false);
      hideWalkRing();
      cameraRig.controls.enabled = true;
      cameraRig.goToViewpoint(savedOrbitView, true);
    }
  }

  function enterActivePortal() {
    if (!activePortalRef) return;
    footstepAudio.playTravelCue();
    if (activePortalRef.toZone) {
      loadRoomDetails(activePortalRef.toZone, { showOverlay: !loadedRooms.has(activePortalRef.toZone) });
    }
    walkController.triggerPortal(activePortalRef);
  }

  function setPhoneOpen(open) {
    const next = Boolean(open);
    if (next !== phoneOpen) {
      footstepAudio.playPhoneCue(next);
    }
    phoneOpen = next;
    firstPersonRig.setPhoneOpen(next);
    walkController.setInputLocked(next);
    if (!walkMode) {
      cameraRig.controls.enabled = !next;
      firstPersonRig.setVisible(next);
    }
    if (next) hideWalkRing();
    else canvas.style.cursor = '';
  }

  function navigateFromPhone(viewId) {
    setPhoneOpen(false);
    stopTour({ enableControls: !walkMode, reset: true });
    footstepAudio.playTravelCue();
    const needsOverlay = Boolean(ROOM_MICRO_KEYS[viewId] && !loadedRooms.has(viewId));
    loadRoomDetails(viewId, { showOverlay: needsOverlay });
    if (walkMode && viewId !== 'top') {
      const moved = walkController.teleportToZone(viewId);
      if (moved) {
        firstPersonRig.setZone(viewId);
        return true;
      }
    }
    setViewpoint(viewId);
    return true;
  }

  function syncPhoneUI(partial) {
    firstPersonRig.setUIState(partial);
  }

  function setMuted(muted) {
    footstepAudio.setMuted(muted);
  }

  function setLightingPreset(presetId) {
    const preset = LIGHTING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    lighting.applyPreset(preset, false);
    lightmaps.setPreset(preset.id);
    firstPersonRig.setPresetLabel(preset.id);
    // Re-bake directional sun shadow once per preset transition burst
    renderer.shadowMap.needsUpdate = true;
  }

  function handleResize() {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    composer.setPixelRatio(currentDpr);
    if (walkMode) walkController.refreshFov();
    else cameraRig.refreshFov();
    firstPersonRig.refreshAlignment();
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  const timer = new THREE.Timer();
  timer.connect(document);
  let reportedFirstFrame = false;
  let disposed = false;
  let activeFigureZone = null;
  let proximityTimer = 0;
  let perfFrameCount = 0;
  let perfAccumMs = 0;

  // Deterministic startup sequence: bake IBL -> load CORE_KEYS (with real %) -> compile -> warmup frames -> reveal
  const startLoop = () => {
    if (disposed) return;
    renderer.setAnimationLoop(() => {
      if (document.hidden) return;
      timer.update();
      const rawDt = Math.max(timer.getDelta(), 0);
      const dt = Math.min(rawDt, 0.1);
      const elapsed = timer.getElapsed();

      // Adaptive DPR governor: automatically steps resolution down slightly if frame time > 24ms (< 42 FPS)
      // so tour & walkthrough stay silky smooth on integrated GPUs & phones.
      if (reportedFirstFrame && rawDt > 0 && rawDt < 0.25) {
        perfFrameCount += 1;
        perfAccumMs += rawDt * 1000;
        const windowFrames = isTouchDevice ? 60 : 28;
        if (perfFrameCount >= windowFrames) {
          const avgMs = perfAccumMs / perfFrameCount;
          perfFrameCount = 0;
          perfAccumMs = 0;
          const stepDown = isTouchDevice ? 0.05 : 0.1;
          if (avgMs > 24 && currentDpr > minDpr + 0.02) {
            currentDpr = Math.max(minDpr, +(currentDpr - stepDown).toFixed(2));
            renderer.setPixelRatio(currentDpr);
            composer.setPixelRatio(currentDpr);
          } else if (avgMs < 15.5 && currentDpr < maxDpr - 0.02) {
            currentDpr = Math.min(maxDpr, +(currentDpr + 0.06).toFixed(2));
            renderer.setPixelRatio(currentDpr);
            composer.setPixelRatio(currentDpr);
          }
        }
      }

      assetLoader.update(dt);
      lighting.update(dt);
      environment.update(elapsed);
      doors.update(dt);

      if (tourActive && !cameraRig.isPathActive()) {
        if (tourDwell > 0) {
          tourDwell -= dt;
        } else if (tourIndex + 1 < TOUR_LEGS.length) {
          startTourLeg(tourIndex + 1);
        } else {
          stopTour({ reset: true });
        }
      }

      if (walkMode) {
        walkController.update(dt);
        firstPersonRig.setVisible(!tourActive);
        firstPersonRig.update(dt, walkController.getMotionState());

        // Smart proximity pre-loading: silently stream adjacent room props BEFORE the player crosses the threshold
        proximityTimer += dt;
        if (proximityTimer >= 0.45 && !tourActive) {
          proximityTimer = 0;
          const st = walkController.getState();
          const z = walkController.getZone();
          if (z === 'exterior') {
            const distFrontDoor = Math.hypot(st.x + 4.4, st.z - 0.9);
            const distSlider = Math.hypot(st.x - 1.5, st.z + 1.1);
            if (distFrontDoor < 6.2 || distSlider < 6.2) {
              loadRoomDetails('living', { showOverlay: false });
            }
          } else if (z === 'living') {
            loadRoomDetails('bedroom', { showOverlay: false });
            loadRoomDetails('balcony', { showOverlay: false });
          } else if (z === 'bedroom') {
            loadRoomDetails('bathroom', { showOverlay: false });
            loadRoomDetails('rooftop', { showOverlay: false });
          }
        }
      } else {
        firstPersonRig.setVisible(phoneOpen && !tourActive);
        if (phoneOpen && !tourActive) {
          firstPersonRig.update(dt, { moving: false, sprinting: false, bobPhase: 0 });
        }
        cameraRig.update(dt);
      }

      const figureZone = currentFigureZone();
      if (figureZone !== activeFigureZone) {
        activeFigureZone = figureZone;
        placeScaleFigure(figureZone);
      }
      scaleFigure.update(dt);

      composer.render();

      if (!reportedFirstFrame) {
        reportedFirstFrame = true;
        onFirstFrame?.();
      }
    });
  };

  let gpuInfo = {
    webgpuSupported: typeof navigator !== 'undefined' && 'gpu' in navigator,
    adapterAvailable: false,
    vendor: null,
    architecture: null,
    maxBufferSizeMB: null,
    tier: isTouchDevice ? 'mobile-standard' : 'desktop-standard',
  };

  const detectWebGPU = async () => {
    if (!gpuInfo.webgpuSupported) return gpuInfo;
    try {
      let adapter = await navigator.gpu.requestAdapter();
      let mode = adapter ? 'core' : null;
      if (!adapter) {
        adapter = await navigator.gpu.requestAdapter({ featureLevel: 'compatibility' });
        if (adapter) mode = 'compatibility';
      }
      if (!adapter) return gpuInfo;
      const info = typeof adapter.requestAdapterInfo === 'function'
        ? await adapter.requestAdapterInfo().catch(() => null)
        : adapter.info || null;
      const maxBufBytes = adapter.limits?.maxBufferSize || 0;
      const maxBufMB = maxBufBytes ? Math.round(maxBufBytes / (1024 * 1024)) : null;
      gpuInfo = {
        webgpuSupported: true,
        adapterAvailable: true,
        featureLevel: mode,
        vendor: info?.vendor || null,
        architecture: info?.architecture || null,
        maxBufferSizeMB: maxBufMB,
        tier: maxBufMB && maxBufMB >= 1024 ? (isTouchDevice ? 'mobile-high' : 'desktop-high') : gpuInfo.tier,
      };
      if (window.__auraVilla) window.__auraVilla.gpuInfo = gpuInfo;
    } catch {}
    return gpuInfo;
  };

  (async () => {
    try {
      await new Promise((r) => window.setTimeout(r, 24));
      if (disposed) return;
      detectWebGPU();
      lighting.ensureEnvBaked?.();
      onLoadProgress?.({ progress: 12, label: 'Loading villa & landscape', ready: false });

      const withStartupTimeout = (promise, ms, label) =>
        new Promise((resolve) => {
          let settled = false;
          const t = window.setTimeout(() => {
            if (!settled) {
              settled = true;
              console.warn(`[auraVilla] ${label} timed out after ${Math.round(ms / 1000)}s; continuing`);
              resolve(null);
            }
          }, ms);
          promise.then(
            (val) => {
              if (!settled) {
                settled = true;
                window.clearTimeout(t);
                resolve(val);
              }
            },
            (err) => {
              if (!settled) {
                settled = true;
                window.clearTimeout(t);
                console.warn(`[auraVilla] ${label} failed:`, err?.message || err);
                resolve(null);
              }
            }
          );
        });

      const modelsTask = assetLoader
        .loadAndAttachModels(MODEL_MANIFEST, anchors, {
          keysFilter: CORE_KEYS,
          batchSize: 4,
          delayMs: 12,
          onProgress: (done, total, key) => {
            if (disposed) return;
            const pct = Math.min(86, Math.round(12 + (done / Math.max(1, total)) * 74));
            onLoadProgress?.({ progress: pct, label: stageLabelForKey(key), ready: false });
          },
        })
        .then((r) => {
          if (!disposed) {
            onLoadProgress?.({ progress: 87, label: 'Finalizing lighting & materials', ready: false });
          }
          return r;
        });

      const [res] = await Promise.all([
        modelsTask,
        withStartupTimeout(firstPersonRig.loadAssets(), 30000, 'firstPersonRig'),
        withStartupTimeout(pbrOverridesPromise, 25000, 'pbrOverrides'),
        withStartupTimeout(lightmaps.loadAndApply(startPreset.id), 35000, 'lightmaps'),
      ]);
      if (disposed) return;

      allResults = res || { loaded: [], failed: [] };
      if (window.__auraVilla) window.__auraVilla.assets = allResults;

      onLoadProgress?.({ progress: 91, label: 'Compiling lighting & shaders', ready: false });
      renderer.shadowMap.needsUpdate = true;
      if (typeof renderer.compileAsync === 'function') {
        try {
          await renderer.compileAsync(scene, camera);
        } catch {}
      }
      if (disposed) return;

      onLoadProgress?.({ progress: 96, label: 'Warming up view', ready: false });
      // Render 2 warm-up frames while loader is still up so GPU buffer uploads finish cleanly
      composer.render();
      await new Promise((r) => window.requestAnimationFrame(r));
      if (disposed) return;
      composer.render();
      await new Promise((r) => window.requestAnimationFrame(r));
      if (disposed) return;

      startLoop();
      onLoadProgress?.({ progress: 100, label: 'Ready', ready: true });
      resolveAssetsReady(allResults);
    } catch (err) {
      console.error('[auraVilla] startup loader failed:', err);
      if (!disposed) {
        startLoop();
        onLoadProgress?.({ progress: 100, label: 'Ready', ready: true });
        resolveAssetsReady(allResults);
      }
    }
  })();

  window.__auraVilla = {
    renderer,
    scene,
    camera,
    controls: cameraRig.controls,
    anchors,
    assets: { loaded: [], failed: [] },
    gpuInfo,
    assetPromise,
    setViewpoint,
    exportVillaShell() {
      const exporter = new GLTFExporter();
      const exportGroup = new THREE.Group();
      scene.traverse((obj) => {
        if (!obj.isMesh || !obj.visible || obj.isSkinnedMesh || obj.isInstancedMesh) return;
        const name = (obj.name || '').toLowerCase();
        const mat = obj.material;
        if (mat?.transparent || name.includes('glass') || name.includes('water') || name.includes('sky')) return;
        exportGroup.add(obj.clone());
      });
      exporter.parse(
        exportGroup,
        (result) => {
          const blob = new Blob([result], { type: 'model/gltf-binary' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = 'villa_shell.glb';
          link.click();
          URL.revokeObjectURL(link.href);
        },
        (err) => console.error('[auraVilla] exportVillaShell failed:', err),
        { binary: true }
      );
    },
    exportBakeBundle: () => exportBakeBundle(scene, villa.group, bakeMeshMap),
    lightmaps,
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
    setPhoneOpen,
    navigateFromPhone,
    syncPhoneUI,
    setMuted,
    playTap: () => footstepAudio.playTap(),
    dispose() {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      firstPersonRig.dispose();
      footstepAudio.dispose();
      scene.remove(camera);
      disposed = true;
      if (shadowBakeTimer) {
        window.clearTimeout(shadowBakeTimer);
        shadowBakeTimer = null;
      }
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
      lightmaps.dispose();
      villaBatch.dispose();
      envBatch.dispose();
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
