import { useEffect, useRef, useState } from 'react';

// Touch-friendly floating virtual thumbstick for Walk Mode on phones & tablets.
// Captures its own pointerId so the user can simultaneously drag the 3D canvas
// with their other thumb to look around without conflict.
export function VirtualJoystick({ onMove, size = 112 }) {
  const baseRef = useRef(null);
  const pointerIdRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const maxRadius = size * 0.34;

  const emit = (nx, ny) => {
    onMove?.(nx, ny);
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    emit(0, 0);
  };

  useEffect(() => {
    return () => {
      onMove?.(0, 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setKnob({ x: dx, y: dy, active: true });
    emit(dx / maxRadius, dy / maxRadius);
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
      style={{ width: size, height: size }}
      role="application"
      aria-label="Movement joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <span className="joystick-tick tick-n" aria-hidden="true" />
      <span className="joystick-tick tick-s" aria-hidden="true" />
      <span className="joystick-tick tick-w" aria-hidden="true" />
      <span className="joystick-tick tick-e" aria-hidden="true" />
      <div
        className="joystick-knob"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}
