import * as THREE from 'three';

const ZONE_DISPLAY_NAMES = {
  exterior: 'Courtyard',
  poolside: 'Poolside',
  living: 'Living Room',
  bedroom: 'Master Suite',
  bathroom: 'Master Bath',
  balcony: 'Balcony',
  rooftop: 'Terrace',
  top: 'Aerial View',
};

const DESTINATIONS = [
  { id: 'exterior', label: 'Courtyard', icon: 'home' },
  { id: 'poolside', label: 'Poolside', icon: 'pool' },
  { id: 'living', label: 'Living', icon: 'sofa' },
  { id: 'bedroom', label: 'Master', icon: 'bed' },
  { id: 'bathroom', label: 'Bath', icon: 'bath' },
  { id: 'balcony', label: 'Balcony', icon: 'balcony' },
  { id: 'rooftop', label: 'Terrace', icon: 'terrace' },
  { id: 'top', label: 'Aerial', icon: 'aerial' },
];

const PRESET_BTNS = [
  { id: 'day', label: 'Day' },
  { id: 'golden', label: 'Golden' },
  { id: 'evening', label: 'Night' },
];

// First-person rigged arms (fp_arms.glb) physically gripping a real smartphone (fp_phone.glb).
// The 3D iPhone screen renders a crisp 512x1024 interactive UI with direct UV raycast
// hit-testing — zero floating HTML overlay div on top of the 3D phone.
export function createFirstPersonRig(camera, assetLoader) {
  const root = new THREE.Group();
  root.name = 'FirstPersonRig';
  root.visible = false;
  camera.add(root);

  const armsAnchor = new THREE.Group();
  armsAnchor.name = 'FPArmsAnchor';
  root.add(armsAnchor);

  // High-res live OLED canvas texture (512x1024) rendered directly onto the 3D iPhone screen
  const CANVAS_W = 512;
  const CANVAS_H = 1024;
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = CANVAS_W;
  screenCanvas.height = CANVAS_H;
  const sctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;

  const phoneScreenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
  });

  // Live UI state reflected directly on the 3D phone screen
  const uiState = {
    locationId: 'exterior',
    presetId: 'day',
    walkMode: true,
    tourActive: false,
    hoveredId: null,
    pressedId: null,
    open: false,
    loadingLabel: '',
  };

  let hitButtons = [];
  const phoneHitTargets = [];
  let screenMeshRef = null;
  let phoneHolderRef = null;
  const loadedResources = { geometries: [], materials: [] };

  // Skeletal bones from fp_arms.glb
  const bones = {
    chest: null,
    lArm: null,
    lElbow: null,
    lWrist: null,
    rArm: null,
    rElbow: null,
    rWrist: null,
    rPalm: null,
    rFingers: [],
    rThumb: [],
  };
  const restQuats = new Map();

  function drawVectorIcon(ctx, type, cx, cy, s, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (type === 'home') {
      ctx.moveTo(cx - s, cy);
      ctx.lineTo(cx, cy - s * 0.9);
      ctx.lineTo(cx + s, cy);
      ctx.moveTo(cx - s * 0.72, cy - s * 0.2);
      ctx.lineTo(cx - s * 0.72, cy + s * 0.85);
      ctx.lineTo(cx + s * 0.72, cy + s * 0.85);
      ctx.lineTo(cx + s * 0.72, cy - s * 0.2);
    } else if (type === 'pool') {
      for (let row = -1; row <= 1; row += 2) {
        const yy = cy + row * s * 0.35;
        ctx.moveTo(cx - s, yy);
        ctx.quadraticCurveTo(cx - s * 0.5, yy - s * 0.35, cx, yy);
        ctx.quadraticCurveTo(cx + s * 0.5, yy + s * 0.35, cx + s, yy);
      }
    } else if (type === 'sofa') {
      ctx.roundRect(cx - s * 0.85, cy - s * 0.2, s * 1.7, s * 0.7, 4);
      ctx.moveTo(cx - s * 0.65, cy - s * 0.2);
      ctx.lineTo(cx - s * 0.65, cy - s * 0.65);
      ctx.lineTo(cx + s * 0.65, cy - s * 0.65);
      ctx.lineTo(cx + s * 0.65, cy - s * 0.2);
    } else if (type === 'bed') {
      ctx.roundRect(cx - s * 0.9, cy - s * 0.15, s * 1.8, s * 0.65, 4);
      ctx.moveTo(cx - s * 0.9, cy + s * 0.5);
      ctx.lineTo(cx - s * 0.9, cy + s * 0.8);
      ctx.moveTo(cx + s * 0.9, cy + s * 0.5);
      ctx.lineTo(cx + s * 0.9, cy + s * 0.8);
      ctx.roundRect(cx - s * 0.65, cy - s * 0.58, s * 0.52, s * 0.38, 3);
      ctx.roundRect(cx + s * 0.13, cy - s * 0.58, s * 0.52, s * 0.38, 3);
    } else if (type === 'bath') {
      ctx.moveTo(cx - s * 0.95, cy - s * 0.1);
      ctx.lineTo(cx + s * 0.95, cy - s * 0.1);
      ctx.lineTo(cx + s * 0.72, cy + s * 0.65);
      ctx.lineTo(cx - s * 0.72, cy + s * 0.65);
      ctx.closePath();
      ctx.moveTo(cx - s * 0.65, cy - s * 0.1);
      ctx.lineTo(cx - s * 0.65, cy - s * 0.65);
      ctx.arc(cx - s * 0.4, cy - s * 0.65, s * 0.25, Math.PI, 0);
    } else if (type === 'balcony') {
      ctx.rect(cx - s * 0.85, cy - s * 0.1, s * 1.7, s * 0.85);
      ctx.moveTo(cx - s * 0.3, cy - s * 0.1);
      ctx.lineTo(cx - s * 0.3, cy + s * 0.75);
      ctx.moveTo(cx + s * 0.3, cy - s * 0.1);
      ctx.lineTo(cx + s * 0.3, cy + s * 0.75);
      ctx.moveTo(cx - s * 0.6, cy - s * 0.75);
      ctx.lineTo(cx + s * 0.6, cy - s * 0.75);
    } else if (type === 'terrace') {
      ctx.moveTo(cx - s, cy + s * 0.55);
      ctx.lineTo(cx + s, cy + s * 0.55);
      ctx.arc(cx, cy + s * 0.55, s * 0.55, Math.PI, 0);
      ctx.moveTo(cx, cy - s * 0.75);
      ctx.lineTo(cx, cy - s * 0.32);
    } else if (type === 'aerial') {
      ctx.arc(cx, cy, s * 0.72, 0, Math.PI * 2);
      ctx.moveTo(cx, cy - s * 0.95);
      ctx.lineTo(cx, cy - s * 0.45);
      ctx.moveTo(cx, cy + s * 0.45);
      ctx.lineTo(cx, cy + s * 0.95);
      ctx.moveTo(cx - s * 0.95, cy);
      ctx.lineTo(cx - s * 0.45, cy);
      ctx.moveTo(cx + s * 0.45, cy);
      ctx.lineTo(cx + s * 0.95, cy);
    }
    ctx.stroke();
    ctx.restore();
  }

  function redrawPhoneScreen() {
    if (!sctx) return;
    const ctx = sctx;
    const w = CANVAS_W;
    const h = CANVAS_H;
    hitButtons = [];

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1c1915');
    grad.addColorStop(0.5, '#13110e');
    grad.addColorStop(1, '#0b0a09');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, 90, 20, w * 0.5, 90, 260);
    glow.addColorStop(0, 'rgba(218, 184, 128, 0.14)');
    glow.addColorStop(1, 'rgba(218, 184, 128, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, 340);

    // Dynamic Island
    ctx.fillStyle = '#040404';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 66, 28, 132, 32, 16);
    ctx.fill();

    // Header
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(218, 187, 134, 0.85)';
    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.fillText('YASAR VILLA', 38, 114);

    const locTitle = uiState.loadingLabel || ZONE_DISPLAY_NAMES[uiState.locationId] || 'Courtyard';
    ctx.fillStyle = '#f5efe4';
    ctx.font = '600 38px Georgia, serif';
    ctx.fillText(locTitle, 38, 162);

    // Close button inside 3D phone screen
    const closeRect = { x: w - 98, y: 94, w: 60, h: 60 };
    const closeHover = uiState.hoveredId === 'close';
    ctx.fillStyle = closeHover ? 'rgba(218, 187, 134, 0.25)' : 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = closeHover ? 'rgba(235, 205, 152, 0.72)' : 'rgba(244, 236, 222, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(closeRect.x + 30, closeRect.y + 30, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f4eee3';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(closeRect.x + 21, closeRect.y + 21);
    ctx.lineTo(closeRect.x + 39, closeRect.y + 39);
    ctx.moveTo(closeRect.x + 39, closeRect.y + 21);
    ctx.lineTo(closeRect.x + 21, closeRect.y + 39);
    ctx.stroke();
    hitButtons.push({ id: 'close', action: 'close', ...closeRect });

    ctx.fillStyle = 'rgba(230, 204, 160, 0.18)';
    ctx.fillRect(38, 192, w - 76, 2);

    // 2x4 Destination grid directly inside the 3D phone
    const padX = 34;
    const gap = 16;
    const tileW = (w - padX * 2 - gap) * 0.5;
    const tileH = 112;
    const gridTop = 216;

    DESTINATIONS.forEach((dest, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = padX + col * (tileW + gap);
      const y = gridTop + row * (tileH + gap);
      const btnId = `nav:${dest.id}`;
      const active = uiState.locationId === dest.id;
      const hovered = uiState.hoveredId === btnId;
      const pressed = uiState.pressedId === btnId;

      ctx.fillStyle = pressed
        ? 'rgba(218, 180, 118, 0.42)'
        : active
          ? 'rgba(208, 170, 108, 0.28)'
          : hovered
            ? 'rgba(255, 255, 255, 0.13)'
            : 'rgba(255, 255, 255, 0.055)';
      ctx.strokeStyle = active
        ? 'rgba(235, 205, 152, 0.85)'
        : hovered
          ? 'rgba(235, 205, 152, 0.45)'
          : 'rgba(244, 236, 222, 0.13)';
      ctx.lineWidth = active ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.roundRect(x, y, tileW, tileH, 24);
      ctx.fill();
      ctx.stroke();

      drawVectorIcon(ctx, dest.icon, x + 38, y + tileH * 0.5, 16, active ? '#f6dfb4' : '#d5b57e');

      ctx.textAlign = 'left';
      ctx.fillStyle = active ? '#fff1d4' : '#ece4d8';
      ctx.font = active ? '600 26px Inter, system-ui, sans-serif' : '500 25px Inter, system-ui, sans-serif';
      ctx.fillText(dest.label, x + 68, y + tileH * 0.5 + 9);

      hitButtons.push({ id: btnId, action: 'navigate', value: dest.id, x, y, w: tileW, h: tileH });
    });

    // Lighting Presets Row
    const moodY = gridTop + 4 * (tileH + gap) + 18;
    const moodW = (w - padX * 2 - gap * 2) / 3;
    const moodH = 68;
    PRESET_BTNS.forEach((p, i) => {
      const x = padX + i * (moodW + gap);
      const btnId = `preset:${p.id}`;
      const active = uiState.presetId === p.id;
      const hovered = uiState.hoveredId === btnId;

      ctx.fillStyle = active
        ? 'rgba(208, 170, 108, 0.92)'
        : hovered
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(255, 255, 255, 0.06)';
      ctx.strokeStyle = active ? 'rgba(255, 240, 210, 0.9)' : 'rgba(244, 236, 222, 0.14)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x, moodY, moodW, moodH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#16130f' : '#e8dfd2';
      ctx.font = '600 23px Inter, system-ui, sans-serif';
      ctx.fillText(p.label, x + moodW * 0.5, moodY + 42);

      hitButtons.push({ id: btnId, action: 'preset', value: p.id, x, y: moodY, w: moodW, h: moodH });
    });

    // Bottom Actions Row (Tour / Spectate|Walk / Visit)
    const actY = moodY + moodH + 18;
    const actBtns = [
      { id: 'act:tour', action: 'tour', label: uiState.tourActive ? 'Stop Tour' : 'Tour', active: uiState.tourActive },
      { id: 'act:mode', action: 'toggleWalk', label: uiState.walkMode ? 'Spectate' : 'Walk', active: !uiState.walkMode },
      { id: 'act:book', action: 'book', label: 'Visit', active: false },
    ];
    actBtns.forEach((b, i) => {
      const x = padX + i * (moodW + gap);
      const hovered = uiState.hoveredId === b.id;

      ctx.fillStyle = b.active
        ? 'rgba(208, 170, 108, 0.28)'
        : hovered
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(255, 255, 255, 0.06)';
      ctx.strokeStyle = b.active
        ? 'rgba(235, 205, 152, 0.8)'
        : hovered
          ? 'rgba(235, 205, 152, 0.45)'
          : 'rgba(244, 236, 222, 0.15)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x, actY, moodW, 74, 22);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = b.active ? '#f7e1b6' : '#f1e9dd';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText(b.label, x + moodW * 0.5, actY + 45);

      hitButtons.push({ id: b.id, action: b.action, x, y: actY, w: moodW, h: 74 });
    });

    // Home indicator bar
    ctx.fillStyle = 'rgba(244, 236, 222, 0.34)';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - 78, h - 28, 156, 8, 4);
    ctx.fill();

    screenTex.needsUpdate = true;
  }

  redrawPhoneScreen();

  // Natural resting pose for the FPS arms (relaxed lower-right carry, left arm dropped out of sightline)
  const armsRestPos = new THREE.Vector3(0.02, -0.25, 0.02);
  const armsRestRot = new THREE.Euler(0.06, 0.0, 0.0);

  // Dynamically computed so the held phone centers squarely in front of the viewer
  const armsOpenPos = new THREE.Vector3(-0.18, -0.05, 0.11);
  const armsOpenRot = new THREE.Euler(0.08, 0.22, 0.0);

  // Consistent resting & raised skeletal pose deltas (matched between computeOpenAlignment & update)
  const REST_POSE = {
    lArm: [-0.62, 0.08, 0.22],
    lElbow: [-0.42, 0.0, 0.0],
    lWrist: [0.0, 0.0, 0.0],
    rArm: [0.24, 0.12, -0.09],
    rElbow: [0.20, 0.0, 0.0],
    // Gentle casual carry: phone visible & angled comfortably toward viewer in lower-right
    rWrist: [0.12, -0.26, -0.82],
  };
  const OPEN_POSE = {
    lArm: [-0.88, 0.12, 0.22],
    lElbow: [-0.55, 0.0, 0.0],
    lWrist: [0.0, 0.0, 0.0],
    rArm: [0.34, 0.20, -0.08],
    rElbow: [0.28, 0.0, 0.0],
    rWrist: [0.22, -0.16, -1.05],
  };

  armsAnchor.position.copy(armsRestPos);
  armsAnchor.rotation.copy(armsRestRot);

  let assetsLoaded = false;
  let loadPromise = null;

  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const qRest = new THREE.Quaternion();
  const qOpen = new THREE.Quaternion();

  function applyBoneDelta(bone, rx, ry, rz) {
    if (!bone) return;
    const base = restQuats.get(bone);
    if (!base) return;
    tmpEuler.set(rx, ry, rz, 'XYZ');
    tmpQuat.setFromEuler(tmpEuler);
    bone.quaternion.copy(base).multiply(tmpQuat);
  }

  function poseRightHandGrip(gripStrength = 1.0) {
    // Bone local +X bends fingers OUTWARD (hyperextension); NEGATIVE X curls fingers INWARD.
    // Rest pose in fp_arms.glb already carries a gentle grip curl (strongest on ring/pinky),
    // so apply only light balancing deltas so every fingertip hugs the LEFT titanium bezel
    // cleanly with ZERO clipping over the screen buttons.
    bones.rFingers.forEach(({ bone, level }) => {
      const nm = bone?.name || '';
      const isPinky = nm.startsWith('R_pink');
      const isRing = nm.startsWith('R_ring');
      let curl;
      if (isPinky) {
        curl = level === 1 ? 0.16 : level === 2 ? 0.04 : -0.04;
      } else if (isRing) {
        curl = level === 1 ? 0.04 : level === 2 ? -0.10 : -0.10;
      } else {
        curl = level === 1 ? -0.02 : level === 2 ? -0.18 : -0.14;
      }
      applyBoneDelta(bone, curl * gripStrength, 0, 0);
    });
    // Angle thumb RIGHT (away from screen center) resting gently against the back-right side
    bones.rThumb.forEach(({ bone, level }) => {
      const rx = level === 1 ? 0.04 : level === 2 ? 0.02 : 0.0;
      const ry = level === 1 ? -0.34 : level === 2 ? -0.14 : 0.0;
      const rz = level === 1 ? 0.22 : 0.0;
      applyBoneDelta(bone, rx * gripStrength, ry * gripStrength, rz * gripStrength);
    });
  }

  function computeOpenAlignment() {
    if (!phoneHolderRef || !assetsLoaded) return;
    const aspect = camera.aspect || 1;
    // Distance tuned so the real 3D iPhone fills ~64% of viewport height comfortably on both mobile & desktop
    const vFovRad = THREE.MathUtils.degToRad(camera.fov || 68);
    const phoneHeight = 0.156;
    const desiredScreenFraction = aspect < 1 ? 0.60 : 0.64;
    const targetDist = THREE.MathUtils.clamp(
      (phoneHeight / desiredScreenFraction) / (2 * Math.tan(vFovRad * 0.5)),
      0.22,
      0.44
    );
    const targetY = -0.008;

    const prevVis = root.visible;
    root.visible = true;
    armsAnchor.position.set(0, 0, 0);
    armsAnchor.rotation.set(0, 0, 0);
    applyBoneDelta(bones.lArm, ...OPEN_POSE.lArm);
    applyBoneDelta(bones.lElbow, ...OPEN_POSE.lElbow);
    applyBoneDelta(bones.lWrist, ...OPEN_POSE.lWrist);
    applyBoneDelta(bones.rArm, ...OPEN_POSE.rArm);
    applyBoneDelta(bones.rElbow, ...OPEN_POSE.rElbow);
    applyBoneDelta(bones.rWrist, ...OPEN_POSE.rWrist);
    poseRightHandGrip(1.0);
    root.updateMatrixWorld(true);

    const phoneInArms = new THREE.Vector3();
    phoneHolderRef.getWorldPosition(phoneInArms);
    armsAnchor.worldToLocal(phoneInArms);

    const phoneQuatWorld = new THREE.Quaternion();
    phoneHolderRef.getWorldQuaternion(phoneQuatWorld);
    const rootQuatWorld = new THREE.Quaternion();
    root.getWorldQuaternion(rootQuatWorld);
    const phoneQuatLocal = rootQuatWorld.clone().invert().multiply(phoneQuatWorld);

    const invPhoneQuat = phoneQuatLocal.clone().invert();
    armsOpenRot.setFromQuaternion(invPhoneQuat, 'XYZ');

    const rotatedOffset = phoneInArms.clone().applyQuaternion(invPhoneQuat);
    armsOpenPos.set(-rotatedOffset.x, targetY - rotatedOffset.y, -targetDist - rotatedOffset.z);

    // Restore rest bone pose after measuring so we don't snap before blending
    armsAnchor.position.copy(armsRestPos);
    armsAnchor.rotation.copy(armsRestRot);
    root.visible = prevVis;
  }

  async function loadAssets() {
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      try {
        const [armsGltf, phoneGltf] = await Promise.all([
          assetLoader.loadGLTF('/models/fp_arms.glb'),
          assetLoader.loadGLTF('/models/fp_phone.glb'),
        ]);

        // ---- 1. Real Rigged FPS Arms (fp_arms.glb) ----
        const armsScene = armsGltf.scene;
        armsScene.rotation.y = Math.PI;
        armsScene.updateMatrixWorld(true);

        const armsBox = new THREE.Box3().setFromObject(armsScene);
        const armsSize = armsBox.getSize(new THREE.Vector3());
        const armsCenter = armsBox.getCenter(new THREE.Vector3());
        const targetSpan = 0.54;
        const armsScale = targetSpan / Math.max(0.001, armsSize.x);
        armsScene.scale.setScalar(armsScale);
        armsScene.position.set(
          -armsCenter.x * armsScale,
          -armsCenter.y * armsScale,
          -armsBox.max.z * armsScale
        );

        armsScene.traverse((node) => {
          if (node.isMesh || node.isSkinnedMesh) {
            node.frustumCulled = false;
            node.castShadow = false;
            node.receiveShadow = true;
            if (node.geometry) loadedResources.geometries.push(node.geometry);
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach((m) => {
              if (!m) return;
              loadedResources.materials.push(m);
              if ('envMapIntensity' in m) m.envMapIntensity = 0.82;
              if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 0.72, 0.7);
              m.needsUpdate = true;
            });
          }
          const nm = node.name || '';
          if (nm === 'chest_01') bones.chest = node;
          else if (nm === 'L_arm_02') bones.lArm = node;
          else if (nm === 'L_elbow_03') bones.lElbow = node;
          else if (nm === 'L_wrist_04') bones.lWrist = node;
          else if (nm === 'R_arm_025') bones.rArm = node;
          else if (nm === 'R_elbow_026') bones.rElbow = node;
          else if (nm === 'R_wrist_027') bones.rWrist = node;
          else if (nm === 'R_palm_040') bones.rPalm = node;
          else if (/^R_(point|middle|ring|pink)(\d)/.test(nm)) {
            const level = Number(nm.match(/(\d)/)?.[1] || 1);
            if (level <= 3) bones.rFingers.push({ bone: node, level });
          } else if (/^R_thumb(\d)/.test(nm)) {
            const level = Number(nm.match(/(\d)/)?.[1] || 1);
            if (level <= 3) bones.rThumb.push({ bone: node, level });
          }
        });

        [
          bones.chest,
          bones.lArm,
          bones.lElbow,
          bones.lWrist,
          bones.rArm,
          bones.rElbow,
          bones.rWrist,
          bones.rPalm,
          ...bones.rFingers.map((f) => f.bone),
          ...bones.rThumb.map((f) => f.bone),
        ].forEach((b) => {
          if (b) restQuats.set(b, b.quaternion.clone());
        });

        armsAnchor.add(armsScene);
        root.updateMatrixWorld(true);

        // ---- 2. Real iPhone 15 Pro Max (fp_phone.glb) PHYSICALLY HELD IN RIGHT HAND ----
        const phoneHolder = new THREE.Group();
        phoneHolder.name = 'HeldPhoneHolder';
        phoneHolderRef = phoneHolder;

        const phoneScene = phoneGltf.scene;
        phoneScene.updateMatrixWorld(true);
        const pBox = new THREE.Box3().setFromObject(phoneScene);
        const pSize = pBox.getSize(new THREE.Vector3());
        const pCenter = pBox.getCenter(new THREE.Vector3());
        const targetPhoneHeight = 0.156;
        const pScale = targetPhoneHeight / Math.max(0.001, pSize.y);

        phoneScene.scale.setScalar(pScale);
        phoneScene.position.set(
          -pCenter.x * pScale,
          -pCenter.y * pScale,
          -pCenter.z * pScale
        );

        phoneScene.traverse((node) => {
          if (!node.isMesh) return;
          node.frustumCulled = false;
          node.castShadow = false;
          node.receiveShadow = true;
          phoneHitTargets.push(node);
          if (node.geometry) loadedResources.geometries.push(node.geometry);
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((m) => {
            if (!m) return;
            loadedResources.materials.push(m);
            if ('envMapIntensity' in m) m.envMapIntensity = 1.08;
          });
        });
        phoneHolder.add(phoneScene);

        // Interactive OLED screen flush onto front (+Z) face of the real iPhone GLB
        const scaledW = pSize.x * pScale;
        const scaledH = pSize.y * pScale;
        const scaledFrontZ = (pBox.max.z - pCenter.z) * pScale + 0.0012;
        const screenGeo = new THREE.PlaneGeometry(scaledW * 0.9, scaledH * 0.94);
        const screenMesh = new THREE.Mesh(screenGeo, phoneScreenMat);
        screenMesh.name = 'PhoneScreenHitTarget';
        screenMesh.position.set(0, 0, scaledFrontZ);
        screenMesh.frustumCulled = false;
        loadedResources.geometries.push(screenGeo);
        phoneHitTargets.push(screenMesh);
        screenMeshRef = screenMesh;
        phoneHolder.add(screenMesh);

        // Lock phone flush onto the RIGHT PALM using an orthonormal palm basis so the phone back
        // sits cleanly on the palm surface (zero slicing through wrist/palm/fingers) and the OLED
        // screen faces straight out along the palm normal.
        if (bones.rWrist && bones.rPalm) {
          root.updateMatrixWorld(true);
          const getLocal = (node) => {
            const v = new THREE.Vector3();
            node.getWorldPosition(v);
            return root.worldToLocal(v);
          };
          const byName = {};
          armsScene.traverse((n) => {
            if (n.name) byName[n.name] = n;
          });
          const pWrist = getLocal(bones.rWrist);
          const pPalm = getLocal(bones.rPalm);
          const pIndex = byName.R_point1_032 ? getLocal(byName.R_point1_032) : pPalm.clone();
          const pMiddle = byName.R_middle1_036 ? getLocal(byName.R_middle1_036) : pPalm.clone();
          const pRing = byName.R_ring1_041 ? getLocal(byName.R_ring1_041) : pPalm.clone();
          const pPinky = byName.R_pink1_045 ? getLocal(byName.R_pink1_045) : pPalm.clone();

          const knuckleCenter = new THREE.Vector3()
            .add(pIndex)
            .add(pMiddle)
            .add(pRing)
            .add(pPinky)
            .multiplyScalar(0.25);

          // +X (right bezel of phone) points back toward the wrist/thumb base
          const xAxis = pWrist.clone().sub(knuckleCenter).normalize();
          // +Y (top of phone) points from pinky knuckle up toward index knuckle
          const yRaw = pIndex.clone().sub(pPinky).normalize();
          // +Z (screen normal) points straight OUT of the inside of the right palm
          const zAxis = new THREE.Vector3().crossVectors(xAxis, yRaw).normalize();
          // Re-orthogonalize +Y
          const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();

          const basisMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
          const phoneQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

          // Anchor forward toward the knuckle line so the 4 curled fingertips hug the LEFT bezel
          // and the wrist cuff stays cleanly BEHIND the lower-right back; offset forward along
          // palm normal (+zAxis) so ZERO palm/thenar glove geometry pokes through the OLED screen.
          const halfThickness = (pSize.z * pScale) * 0.5;
          const palmClearance = halfThickness + 0.036;
          const cradleLocal = pWrist
            .clone()
            .lerp(knuckleCenter, 0.92)
            .addScaledVector(xAxis, -0.010)
            .addScaledVector(yAxis, 0.016)
            .addScaledVector(zAxis, palmClearance);

          phoneHolder.position.copy(cradleLocal);
          phoneHolder.quaternion.copy(phoneQuat);
          root.add(phoneHolder);
          root.updateMatrixWorld(true);

          bones.rWrist.attach(phoneHolder);
          poseRightHandGrip(1.0);
        } else {
          phoneHolder.position.set(0.19, -0.17, -0.36);
          phoneHolder.rotation.set(0.16, -0.3, -0.06);
          armsAnchor.add(phoneHolder);
        }

        assetsLoaded = true;
        computeOpenAlignment();
      } catch (err) {
        console.warn('[FirstPersonRig] GLB load failed:', err);
      }
    })();
    return loadPromise;
  }

  let openBlend = 0;
  let idleTime = 0;
  let prevYaw = null;
  let prevPitch = null;
  let swayX = 0;
  let swayY = 0;

  function setVisible(v) {
    root.visible = Boolean(v);
  }

  function setPhoneOpen(open) {
    const next = Boolean(open);
    if (next !== uiState.open) {
      uiState.open = next;
      if (next) computeOpenAlignment();
      if (!next) {
        uiState.hoveredId = null;
        uiState.pressedId = null;
      }
      redrawPhoneScreen();
    }
  }

  function setUIState(partial) {
    let dirty = false;
    Object.entries(partial).forEach(([k, v]) => {
      if (uiState[k] !== v) {
        uiState[k] = v;
        dirty = true;
      }
    });
    if (dirty) redrawPhoneScreen();
  }

  function setZone(zoneId) {
    setUIState({ locationId: zoneId });
  }

  function setPresetLabel(presetId) {
    setUIState({ presetId });
  }

  function findButtonAtUv(uv) {
    if (!uv) return null;
    const cx = uv.x * CANVAS_W;
    const cy = (1 - uv.y) * CANVAS_H;
    for (let i = 0; i < hitButtons.length; i++) {
      const b = hitButtons[i];
      if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  function handleScreenHover(uv) {
    if (!uiState.open) return false;
    const btn = findButtonAtUv(uv);
    const nextId = btn ? btn.id : null;
    if (nextId !== uiState.hoveredId) {
      uiState.hoveredId = nextId;
      redrawPhoneScreen();
    }
    return Boolean(btn);
  }

  function handleScreenTap(uv) {
    if (!uiState.open) return null;
    const btn = findButtonAtUv(uv);
    if (!btn) return null;
    uiState.pressedId = btn.id;
    redrawPhoneScreen();
    window.setTimeout(() => {
      uiState.pressedId = null;
      redrawPhoneScreen();
    }, 150);
    return btn;
  }

  function update(dt, { moving = false, sprinting = false, bobPhase = 0, yaw = 0, pitch = 0 } = {}) {
    if (!root.visible || !assetsLoaded) return;
    idleTime += dt;

    if (prevYaw !== null && prevPitch !== null) {
      let dy = yaw - prevYaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      const dp = pitch - prevPitch;
      const targetSwayX = THREE.MathUtils.clamp(dy * 0.36, -0.024, 0.024);
      const targetSwayY = THREE.MathUtils.clamp(dp * 0.28, -0.018, 0.018);
      const sk = 1 - Math.exp(-11 * dt);
      swayX = THREE.MathUtils.lerp(swayX, targetSwayX, sk);
      swayY = THREE.MathUtils.lerp(swayY, targetSwayY, sk);
    }
    prevYaw = yaw;
    prevPitch = pitch;

    const targetOpen = uiState.open ? 1 : 0;
    const k = 1 - Math.exp(-11.0 * dt);
    openBlend = THREE.MathUtils.lerp(openBlend, targetOpen, k);

    const activeWeight = 1 - openBlend * 0.95;
    const breathY = Math.sin(idleTime * 1.8) * 0.0035 * activeWeight;
    const breathX = Math.cos(idleTime * 1.2) * 0.0018 * activeWeight;

    const walkAmp = moving ? (sprinting ? 0.022 : 0.012) * activeWeight : 0;
    const strideY = Math.abs(Math.sin(bobPhase)) * walkAmp;
    const strideX = Math.cos(bobPhase) * walkAmp * 0.8;
    const strideZ = Math.sin(bobPhase) * walkAmp * 0.85;

    // Skeletal poses: relaxed carry vs raised phone grip (blended seamlessly with openBlend)
    const swing = moving ? Math.sin(bobPhase) * (sprinting ? 0.22 : 0.11) * activeWeight : 0;
    const lp = (i) => THREE.MathUtils.lerp(REST_POSE.lArm[i], OPEN_POSE.lArm[i], openBlend);
    const le = (i) => THREE.MathUtils.lerp(REST_POSE.lElbow[i], OPEN_POSE.lElbow[i], openBlend);
    const lw = (i) => THREE.MathUtils.lerp(REST_POSE.lWrist[i], OPEN_POSE.lWrist[i], openBlend);
    const rp = (i) => THREE.MathUtils.lerp(REST_POSE.rArm[i], OPEN_POSE.rArm[i], openBlend);
    const re = (i) => THREE.MathUtils.lerp(REST_POSE.rElbow[i], OPEN_POSE.rElbow[i], openBlend);
    const rw = (i) => THREE.MathUtils.lerp(REST_POSE.rWrist[i], OPEN_POSE.rWrist[i], openBlend);

    applyBoneDelta(bones.lArm, lp(0) - swing, lp(1), lp(2));
    applyBoneDelta(bones.lElbow, le(0) + Math.abs(swing) * 0.3, le(1), le(2));
    applyBoneDelta(bones.lWrist, lw(0), lw(1), lw(2));
    applyBoneDelta(bones.rArm, rp(0) + swing * 0.35, rp(1), rp(2));
    applyBoneDelta(bones.rElbow, re(0), re(1), re(2));
    applyBoneDelta(bones.rWrist, rw(0), rw(1), rw(2));
    poseRightHandGrip(1.0);

    armsAnchor.position.lerpVectors(armsRestPos, armsOpenPos, openBlend);
    armsAnchor.position.x += breathX + strideX * 0.55 + swayX * activeWeight;
    armsAnchor.position.y += breathY - strideY * 0.7 + swayY * activeWeight;
    armsAnchor.position.z += strideZ * 0.32;

    qRest.setFromEuler(armsRestRot);
    qOpen.setFromEuler(armsOpenRot);
    armsAnchor.quaternion.slerpQuaternions(qRest, qOpen, openBlend);
    if (activeWeight > 0.05) {
      tmpEuler.set(
        (-strideY * 0.9 + swayY * 1.2) * activeWeight,
        swayX * 1.3 * activeWeight,
        (-strideX * 0.75 - swayX * 0.7) * activeWeight
      );
      tmpQuat.setFromEuler(tmpEuler);
      armsAnchor.quaternion.multiply(tmpQuat);
    }
  }

  return {
    root,
    phoneHitTargets,
    getScreenMesh: () => screenMeshRef,
    loadAssets,
    refreshAlignment: computeOpenAlignment,
    setVisible,
    setPhoneOpen,
    setUIState,
    setZone,
    setPresetLabel,
    handleScreenHover,
    handleScreenTap,
    update,
    dispose() {
      camera.remove(root);
      screenTex.dispose();
      phoneScreenMat.dispose();
      loadedResources.geometries.forEach((g) => g.dispose());
      loadedResources.materials.forEach((m) => m.dispose());
    },
  };
}
