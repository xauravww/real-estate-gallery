// Animates the operable sliding glass door leaves built by buildVilla.js.
// The leaf racks sideways along the outer track by exactly one pane width;
// there is no fake or duplicated geometry — the same mesh that is visible in
// the render is the mesh that slides.

const OPEN_SPEED = 1.9; // leaf travel units per second (≈0.5 s for a 1.9 m pane)
const CLOSE_SPEED = 1.35;

export function createSlidingDoorSet(doorList = []) {
  const doors = new Map();

  for (const entry of doorList) {
    const group = entry?.group;
    const leaf = group?.userData?.slidingLeaf;
    if (!group || !leaf) continue;
    const travel = group.userData.slidingTravel ?? 0;
    const dir = group.userData.slidingDirection ?? -1;
    doors.set(entry.id, {
      leaf,
      closedX: leaf.position.x,
      travel: travel * dir,
      open: 0,
      target: 0,
    });
  }

  function setOpen(id, value) {
    const door = doors.get(id);
    if (!door) return false;
    door.target = Math.min(1, Math.max(0, value));
    return true;
  }

  function open(id) {
    return setOpen(id, 1);
  }

  function close(id) {
    return setOpen(id, 0);
  }

  function closeAll() {
    doors.forEach((door) => {
      door.target = 0;
    });
  }

  function snapAllClosed() {
    doors.forEach((door) => {
      door.open = 0;
      door.target = 0;
      door.leaf.position.x = door.closedX;
    });
  }

  function getOpen(id) {
    return doors.get(id)?.open ?? 0;
  }

  function isOpen(id) {
    return getOpen(id) > 0.985;
  }

  function isSettled() {
    let settled = true;
    doors.forEach((door) => {
      if (Math.abs(door.open - door.target) > 0.001) settled = false;
    });
    return settled;
  }

  function update(dt) {
    let changed = false;
    doors.forEach((door) => {
      if (Math.abs(door.open - door.target) < 0.0001) return;
      const speedingUp = door.target > door.open;
      const step = (speedingUp ? OPEN_SPEED : CLOSE_SPEED) * dt;
      door.open += Math.sign(door.target - door.open) * Math.min(step, Math.abs(door.target - door.open));
      // Ease-in/ease-out on the positional read-out so the glass starts & stops with weight
      const eased = door.open < 0.5
        ? 2 * door.open * door.open
        : 1 - Math.pow(-2 * door.open + 2, 2) / 2;
      door.leaf.position.x = door.closedX + door.travel * eased;
      changed = true;
    });
    return changed;
  }

  function dispose() {
    doors.clear();
  }

  return { setOpen, open, close, closeAll, snapAllClosed, getOpen, isOpen, isSettled, update, dispose, ids: () => [...doors.keys()] };
}
