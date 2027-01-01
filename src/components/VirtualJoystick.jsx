import { useEffect, useRef, useState } from 'react';

// Touch-friendly floating virtual thumbstick for Walk Mode on phones & tablets.
// Captures its own pointerId so the user can simultaneously drag the 3D canvas
// with their other thumb to look around without conflict.
export function VirtualJoystick({ onMove, size = 112 }) {
  const baseRef = useRef(null);
  const pointerIdRef = useRef(null);
  const rafRef = useRef(null);
  const pendingRef = useRef(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const maxRadius = size * 0.34;

  const flushPending = () => {
    rafRef.current = null;
    const next = pendingRef.current;
    if (!next) return;
    pendingRef.current = null;
    setKnob({ x: next.dx, y: next.dy, active: next.active });
    onMoveRef.current?.(next.nx, next.ny);
  };

  const scheduleUpdate = (dx, dy, nx, ny, active) => {
    pendingRef.current = { dx, dy, nx, ny, active };
    if (rafRef.current == null) {
      rafRef.current = window.requestAnimationFrame(flushPending);
    }
  };

  const reset = () => {
    pointerIdRef.current = null;
    pendingRef.current = null;
    if (rafRef.current != null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setKnob({ x: 0, y: 0, active: false });
    onMoveRef.current?.(0, 0);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      onMoveRef.current?.(0, 0);
    };
  }, []);

  const updateFromClient = (clientX, clientY) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    scheduleUpdate(dx, dy, dx / maxRadius, dy / maxRadius, true);
  };

  const handlePointerDown = (e) => {
    if (pointerIdRef.current !== null) return;
    e.stopPropagation();
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.stopPropagation();
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e) => {
    if (e.pointerId !== pointerIdRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    reset();
  };

  return (
    <div
      ref={baseRef}
      className={`joystick-base${knob.active ? ' active' : ''}`}
      style={{ width: size, height: size, touchAction: 'none' }}
      role="application"
      aria-label="Movement joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={reset}
    >
      <span className="joystick-tick tick-n" aria-hidden="true" />
      <span className="joystick-tick tick-s" aria-hidden="true" />
      <span className="joystick-tick tick-w" aria-hidden="true" />
      <span className="joystick-tick tick-e" aria-hidden="true" />
      <div
        className="joystick-knob"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
      />
    </div>
  );
}
