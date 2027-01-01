import { useEffect, useState } from 'react';

// Minimalist architectural loader: clean obsidian canvas, editorial typography,
// real 0-100% progress bar & tabular counter — zero heavy backdrop blur.
export function SceneLoader({ property, progress = 0, ready, statusText }) {
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);

  const pct = Math.max(0, Math.min(100, Math.round(ready ? 100 : progress)));

  useEffect(() => {
    if (!ready) return undefined;
    const hold = window.setTimeout(() => setExiting(true), 140);
    const done = window.setTimeout(() => setHidden(true), 560);
    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(done);
    };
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
      </div>
    </div>
  );
}
