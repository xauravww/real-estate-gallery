import { useEffect, useRef, useState } from 'react';

const LOADER_NOTES = [
  'Tip: Click 360° anytime in the top bar to switch to the photo panorama of your current room.',
  'Walk Mode: Use WASD or the touch joystick to explore every floor, balcony, and terrace.',
  'Press M anytime to raise the in-hand phone navigator and jump straight between rooms.',
  'Switch between Day, Golden Hour, and Evening in the bottom dock to see real-time lighting.',
  'Press E near doors and stairs to step smoothly between the courtyard, living room, and suites.',
  'Hold Shift while walking in 3D to move faster across the garden and rooftop terrace.',
  'Pause the guided tour whenever you like; pressing Tour again resumes right where you stopped.',
  'Every room streams extra interior props lazily so the first view opens much faster.',
  'Baked global illumination lightmaps give realistic bounce light on walls, floors, and ceilings.',
  'Drag anywhere in Spectate mode to orbit around the villa or scroll to zoom in closer.',
  'Prefer photos on mobile? Hit Home anytime to open the fast 4K 360° walkthrough instead.',
  'The rooftop terrace includes a shaded pergola lounge, fire pit, outdoor bar, and solar panels.',
  'Visit the upper bathroom to see the freestanding tub, walk-in rain shower, and double vanity.',
  'On slower connections, large 3D models download in parallel with automatic timeout protection.',
  'Use the top-right calendar icon to view booking details or return to the homepage.',
  'Tip: Press Escape to close open menus, phone view, or pause the active tour.',
];

// Minimalist architectural loader: clean obsidian canvas, editorial typography,
// real 0-100% progress bar, tabular counter, and rotating helpful notes.
export function SceneLoader({ property, progress = 0, ready, statusText }) {
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [noteIdx, setNoteIdx] = useState(() => Math.floor(Math.random() * LOADER_NOTES.length));
  const [noteVisible, setNoteVisible] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const pctRef = useRef(0);

  const pct = Math.max(0, Math.min(100, Math.round(ready ? 100 : progress)));
  pctRef.current = pct;

  useEffect(() => {
    if (!ready) return undefined;
    const hold = window.setTimeout(() => setExiting(true), 140);
    const done = window.setTimeout(() => setHidden(true), 560);
    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(done);
    };
  }, [ready]);

  useEffect(() => {
    if (ready) return undefined;
    let swapTimer = null;
    const interval = window.setInterval(() => {
      setNoteVisible(false);
      swapTimer = window.setTimeout(() => {
        setNoteIdx((prev) => (prev + 1) % LOADER_NOTES.length);
        setNoteVisible(true);
      }, 240);
    }, 3200);
    return () => {
      window.clearInterval(interval);
      if (swapTimer) window.clearTimeout(swapTimer);
    };
  }, [ready]);

  useEffect(() => {
    if (ready) {
      setSlowLoad(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      if (pctRef.current < 95) setSlowLoad(true);
    }, 14000);
    return () => window.clearTimeout(timer);
  }, [ready]);

  if (hidden) return null;

  return (
    <div
      className={`scene-loader${exiting ? ' exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`Loading ${property.name}, ${pct} percent`}
    >
      <div className="loader-shell">
        <div className="loader-top">
          <span className="loader-eyebrow">{property.location}</span>
          <h2 className="loader-title">{property.name}</h2>
        </div>

        <div className="loader-meter">
          <div className="loader-meta">
            <span className="loader-status">{statusText}</span>
            <span className="loader-pct">{String(pct).padStart(2, '0')}%</span>
          </div>
          <div className="loader-track" aria-hidden="true">
            <div className="loader-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="loader-notes" aria-live="off">
          <p className={`loader-note${noteVisible ? ' is-visible' : ''}`}>
            {LOADER_NOTES[noteIdx]}
          </p>
          {slowLoad ? (
            <p className="loader-slow-note">
              Large textures are still downloading. Hang tight, slow assets time out automatically.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
