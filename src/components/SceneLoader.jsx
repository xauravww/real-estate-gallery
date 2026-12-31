import { useEffect, useState } from 'react';

// Editorial architectural loading overlay that replaces the blank black startup
// flash and smoothly crossfades into the sunlit 3D villa once ready.
export function SceneLoader({ property, ready, statusText }) {
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!ready) return undefined;
    // Trigger smooth crossfade out, then unmount after transition finishes
    setExiting(true);
    const t = window.setTimeout(() => setHidden(true), 620);
    return () => window.clearTimeout(t);
  }, [ready]);

  if (hidden) return null;

  return (
    <div
      className={`scene-loader${exiting ? ' exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`Loading ${property.name}`}
    >
      <div className="loader-card">
        <span className="loader-eyebrow">Interactive 3D Residence</span>
        <h2 className="loader-title">{property.name}</h2>
        <p className="loader-location">{property.location}</p>

        <div className="loader-track" aria-hidden="true">
          <div className={`loader-bar${ready ? ' complete' : ''}`} />
        </div>

        <p className="loader-status">{statusText}</p>
      </div>
    </div>
  );
}
