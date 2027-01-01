import * as THREE from 'three';
import {
  sampleFloorY,
  resolveWalkCollision,
  enforceZoneContainment,
  isPointInsideZone,
  findNearestPortal,
  WALK_SPAWNS,
} from './walkCollision.js';

const EYE_HEIGHT = 1.62;
const GRAVITY = -22.5;
const JUMP_SPEED = 6.2;
const WALK_SPEED = 3.85;
const SPRINT_SPEED = 6.1;

const WALK_STATE_KEY = 'aura_villa_walk_state_v2';

function readSavedWalkState() {
  try {
    const raw = window.localStorage?.getItem(WALK_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (
      typeof parsed.x !== 'number' ||
      typeof parsed.y !== 'number' ||
      typeof parsed.z !== 'number' ||
      typeof parsed.yaw !== 'number' ||
      typeof parsed.zone !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeSavedWalkState(state) {
  try {
    window.localStorage?.setItem(WALK_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota/privacy errors
  }
}
// smooth portal animations (Enter Room / Go to Master Suite), and pointer + touch look.
export function createWalkController(camera, domElement, { onPortalChange, onExitWalk } = {}) {
  let enabled = false;
  let zone = 'exterior';
  let activePortal = null;

  const keys = new Set();
  const touchMove = { x: 0, y: 0 };
  let touchSprint = false;

  const pos = new THREE.Vector3(WALK_SPAWNS.exterior.x, WALK_SPAWNS.exterior.y, WALK_SPAWNS.exterior.z);
  let velY = 0;
  let grounded = true;
  let yaw = WALK_SPAWNS.exterior.yaw;
  let pitch = 0.04;
  let bobPhase = 0;

  // Smooth animated transition when entering/exiting rooms or climbing floors
  let transition = null;
  // Tap-to-move goal (Click-Floor-to-Walk). Cleared by any manual input or on arrival.
  let moveGoal = null;
  let activeLookPointerId = null;
  let wasPointerLocked = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastPortalId = null;
  let saveTimer = 0;

  function persistState() {
    writeSavedWalkState({
      zone,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      yaw,
      pitch,
    });
  }

  function applyCameraTransform(bobOffset = 0) {
    camera.position.set(pos.x, pos.y + EYE_HEIGHT + bobOffset, pos.z);
    const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  }

  function onKeyDown(e) {
    if (!enabled) return;
    if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      return;
    }
    keys.add(e.code);
    if (e.code === 'Space' && grounded && !transition) {
      e.preventDefault();
      velY = JUMP_SPEED;
      grounded = false;
    }
    if ((e.code === 'KeyE' || e.code === 'Enter') && activePortal && !transition) {
      e.preventDefault();
      triggerPortal(activePortal);
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      onExitWalk?.();
    }
  }

  function onPointerLockChange() {
    const isLocked = document.pointerLockElement === domElement;
    if (wasPointerLocked && !isLocked && enabled) {
      wasPointerLocked = false;
      onExitWalk?.();
      return;
    }
    wasPointerLocked = isLocked;
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerMove(e) {
    if (!enabled || transition) return;
    if (document.pointerLockElement === domElement) {
      yaw -= e.movementX * 0.0022;
      pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0022, -1.15, 1.15);
    } else if (activeLookPointerId !== null && e.pointerId === activeLookPointerId) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const sens = e.pointerType === 'touch' ? 0.005 : 0.0036;
      yaw -= dx * sens;
      pitch = THREE.MathUtils.clamp(pitch - dy * sens * 0.9, -1.15, 1.15);
    }
  }

  function onPointerDown(e) {
    if (!enabled || transition) return;
    if (activeLookPointerId === null) {
      activeLookPointerId = e.pointerId;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    }
    // Drag-to-look only — pointer lock is intentionally NOT taken, because the free cursor is
    // what paints the brushed-gold floor ring for Click-Floor-to-Walk.
  }

  function setMoveGoal(x, z) {
    if (!enabled) return;
    moveGoal = { x, z };
  }

  function clearMoveGoal() {
    moveGoal = null;
  }

  function onPointerUp(e) {
    if (e.pointerId === activeLookPointerId) {
      activeLookPointerId = null;
    }
  }

  function triggerPortal(portal) {
    if (!portal || transition) return;
    const dest = WALK_SPAWNS[portal.toZone];
    if (!dest) return;

    const startPos = pos.clone();
    const endPos = new THREE.Vector3(dest.x, dest.y, dest.z);
    const startYaw = yaw;
    let deltaYaw = dest.yaw - startYaw;
    while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
    while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;

    zone = portal.toZone;
    transition = {
      elapsed: 0,
      duration: 0.78,
      startPos,
      endPos,
      startYaw,
      deltaYaw,
      targetZone: portal.toZone,
    };
    activePortal = null;
    lastPortalId = null;
    onPortalChange?.(null);
  }

  let hasInitializedPos = false;

  function removeWalkListeners() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
    domElement.removeEventListener('pointerdown', onPointerDown);
  }

  function enable(startZone = 'exterior', { restoreSaved = false, startPose = null } = {}) {
    enabled = true;
    removeWalkListeners();
    const saved = readSavedWalkState();
    const validSaved = saved && WALK_SPAWNS[saved.zone] ? saved : null;
    const zoneKey = WALK_SPAWNS[startZone] ? startZone : 'exterior';
    const spawn = WALK_SPAWNS[zoneKey];

    if (startPose && isPointInsideZone(startPose.x, startPose.z, zoneKey, 0.08)) {
      zone = zoneKey;
      const resolved = resolveWalkCollision(startPose.x, spawn.y, startPose.z, 0.42);
      const contained = enforceZoneContainment(resolved.x, resolved.z, spawn.x, spawn.z, zone, 0.14);
      zone = contained.zone;
      pos.set(contained.x, sampleFloorY(contained.x, contained.z, spawn.y), contained.z);
      yaw = startPose.yaw;
      pitch = typeof startPose.pitch === 'number' ? startPose.pitch : 0.04;
    } else if (restoreSaved && validSaved && isPointInsideZone(validSaved.x, validSaved.z, validSaved.zone, 0.08)) {
      zone = validSaved.zone;
      const resolved = resolveWalkCollision(validSaved.x, validSaved.y, validSaved.z, 0.42);
      const contained = enforceZoneContainment(resolved.x, resolved.z, WALK_SPAWNS[zone].x, WALK_SPAWNS[zone].z, zone, 0.14);
      zone = contained.zone;
      pos.set(contained.x, validSaved.y, contained.z);
      yaw = validSaved.yaw;
      pitch = typeof validSaved.pitch === 'number' ? validSaved.pitch : 0.04;
    } else {
      zone = zoneKey;
      const resolved = resolveWalkCollision(spawn.x, spawn.y, spawn.z, 0.42);
      const contained = enforceZoneContainment(resolved.x, resolved.z, spawn.x, spawn.z, zone, 0.14);
      zone = contained.zone;
      pos.set(contained.x, spawn.y, contained.z);
      yaw = spawn.yaw;
      pitch = 0.04;
    }
    hasInitializedPos = true;
    velY = 0;
    grounded = true;
    bobPhase = 0;
    transition = null;
    activePortal = null;
    lastPortalId = null;
    saveTimer = 0;
    keys.clear();

    camera.fov = 68;
    camera.updateProjectionMatrix();
    applyCameraTransform(0);
    persistState();

    activeLookPointerId = null;
    wasPointerLocked = false;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    domElement.addEventListener('pointerdown', onPointerDown);
  }

  function disable() {
    enabled = false;
    activeLookPointerId = null;
    wasPointerLocked = false;
    transition = null;
    moveGoal = null;
    activePortal = null;
    lastPortalId = null;
    keys.clear();
    touchMove.x = 0;
    touchMove.y = 0;
    touchSprint = false;
    onPortalChange?.(null);

    removeWalkListeners();
    persistState();

    if (document.pointerLockElement === domElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {}
    }
  }

  function setTouchMove(x, y) {
    touchMove.x = x;
    touchMove.y = y;
  }

  function setTouchSprint(active) {
    touchSprint = Boolean(active);
  }

  function triggerJump() {
    if (!enabled || transition || !grounded) return;
    velY = JUMP_SPEED;
    grounded = false;
  }

  function update(dt) {
    if (!enabled) return;

    if (transition) {
      transition.elapsed += dt;
      const t = Math.min(1, transition.elapsed / transition.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      pos.lerpVectors(transition.startPos, transition.endPos, ease);
      yaw = transition.startYaw + transition.deltaYaw * ease;
      pitch = THREE.MathUtils.lerp(pitch, 0.02, 1 - Math.exp(-8 * dt));
      applyCameraTransform(Math.sin(t * Math.PI) * 0.14);

      if (t >= 1) {
        zone = transition.targetZone;
        pos.copy(transition.endPos);
        velY = 0;
        grounded = true;
        transition = null;
        persistState();
      }
      return;
    }

    // Movement vector in horizontal camera-facing basis
    let forward = 0;
    let strafe = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    if (Math.hypot(touchMove.x, touchMove.y) > 0.12) {
      forward = -touchMove.y;
      strafe = touchMove.x;
    }

    const len = Math.hypot(forward, strafe);
    if (len > 1) {
      forward /= len;
      strafe /= len;
    }

    const sprinting =
      (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchSprint) && forward > 0.1;
    const speed = sprinting ? WALK_SPEED + (SPRINT_SPEED - WALK_SPEED) : WALK_SPEED;

    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const fwdX = -sinY;
    const fwdZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    // Sub-step horizontal movement so even lag frames while sprinting can never
    // tunnel through a 0.22 m exterior wall or squeeze past a corner collider.
    let totalDx = (fwdX * forward + rightX * strafe) * speed * dt;
    let totalDz = (fwdZ * forward + rightZ * strafe) * speed * dt;
    let moveMag = len;

    // Tap-to-move: any manual input immediately overrides the glide goal.
    if (moveGoal && len > 0.12) moveGoal = null;
    if (moveGoal) {
      const gx = moveGoal.x - pos.x;
      const gz = moveGoal.z - pos.z;
      const gd = Math.hypot(gx, gz);
      if (gd < 0.13) {
        moveGoal = null;
      } else {
        // Ease out so the last 0.5 m is a gentle settle instead of a hard stop
        const goalSpeed = Math.min(SPRINT_SPEED, Math.max(1.15, gd * 2.7));
        totalDx = (gx / gd) * goalSpeed * dt;
        totalDz = (gz / gd) * goalSpeed * dt;
        moveMag = goalSpeed / Math.max(WALK_SPEED, 0.001);
        // Turn the head gently toward the walking direction
        const goalYaw = Math.atan2(-(gx / gd), -(gz / gd));
        let dy = goalYaw - yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        yaw += dy * Math.min(1, 5.5 * dt);
      }
    }

    const moveDist = Math.hypot(totalDx, totalDz);
    const subSteps = Math.max(1, Math.ceil(moveDist / 0.12));
    const stepDx = totalDx / subSteps;
    const stepDz = totalDz / subSteps;

    for (let s = 0; s < subSteps; s++) {
      const prevX = pos.x;
      const prevZ = pos.z;
      const resolved = resolveWalkCollision(prevX + stepDx, pos.y, prevZ + stepDz, 0.42);
      const contained = enforceZoneContainment(resolved.x, resolved.z, prevX, prevZ, zone, 0.14);
      pos.x = contained.x;
      pos.z = contained.z;
      zone = contained.zone;
    }

    // Gravity & smooth step-up onto slabs/decks
    const floorY = sampleFloorY(pos.x, pos.z, pos.y);
    velY += GRAVITY * dt;
    pos.y += velY * dt;

    if (pos.y <= floorY) {
      pos.y = floorY;
      velY = 0;
      grounded = true;
    } else if (grounded && floorY - pos.y <= 0.35 && floorY >= pos.y) {
      pos.y = floorY;
      velY = 0;
    }

    // Keep zone synced when walking directly up/down the Master -> Rooftop hanging stair
    if (zone === 'bedroom' && pos.y >= 7.25) {
      zone = 'rooftop';
    } else if (zone === 'rooftop' && pos.y <= 5.6) {
      zone = 'bedroom';
    }

    // Gentle camera bob while walking
    let bobOffset = 0;
    if (grounded && moveMag > 0.05) {
      bobPhase += dt * (sprinting ? 13.5 : 9.5);
      bobOffset = Math.sin(bobPhase) * (sprinting ? 0.048 : 0.03);
    } else {
      bobPhase = 0;
    }

    applyCameraTransform(bobOffset);

    saveTimer += dt;
    if (saveTimer >= 0.35) {
      saveTimer = 0;
      persistState();
    }

    // Check nearby room/stair portal trigger
    const nearest = findNearestPortal(pos.x, pos.y, pos.z, zone);
    activePortal = nearest;
    const nextId = nearest ? nearest.id : null;
    if (nextId !== lastPortalId) {
      lastPortalId = nextId;
      onPortalChange?.(nearest);
    }
  }

  return {
    enable,
    disable,
    update,
    setTouchMove,
    setTouchSprint,
    triggerJump,
    triggerPortal,
    setMoveGoal,
    clearMoveGoal,
    isEnabled: () => enabled,
    getZone: () => zone,
    getState: () => ({ x: pos.x, z: pos.z, y: pos.y, yaw, pitch }),
  };
}
