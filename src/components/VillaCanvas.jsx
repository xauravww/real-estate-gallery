import { useEffect, useRef, useState } from 'react';
import { createSceneApp } from '../scene/createSceneApp.js';

export function VillaCanvas({ activeView, activePreset }) {
  const canvasRef = useRef(null);
  const appRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    try {
      const app = createSceneApp(canvas, {
        initialView: activeView,
        initialPreset: activePreset,
      });
      appRef.current = app;
      return () => {
        appRef.current = null;
        app.dispose();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize 3D view.');
      return undefined;
    }
    // Mount scene once; view & lighting updates flow through refs below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    appRef.current?.setViewpoint(activeView);
  }, [activeView]);

  useEffect(() => {
    appRef.current?.setLightingPreset(activePreset);
  }, [activePreset]);

  if (error) {
    return (
      <div className="canvas-fallback" role="alert">
        <p className="fallback-title">3D preview unavailable</p>
        <p className="fallback-sub">{error}</p>
      </div>
    );
  }

  return (
    <div className="canvas-wrap">
      <canvas
        ref={canvasRef}
        className="villa-canvas"
        aria-label="Interactive 3D view of Aura Villa. Drag to rotate, scroll or pinch to zoom."
      />
    </div>
  );
}
