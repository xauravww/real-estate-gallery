import { useEffect, useRef, useState } from 'react';
import { createSceneApp } from '../scene/createSceneApp.js';

export function VillaCanvas({
  activeView,
  activePreset,
  walkMode,
  walkZone,
  walkCommand,
  onPortalChange,
  onExitWalk,
  onLoadPhase,
}) {
  const canvasRef = useRef(null);
  const appRef = useRef(null);
  const [error, setError] = useState(null);
  const [errorStack, setErrorStack] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let cancelled = false;
    let revealTimer = null;

    try {
      onLoadPhase?.('loading');
      const app = createSceneApp(canvas, {
        initialView: activeView,
        initialPreset: activePreset,
        onPortalChange,
        onExitWalk,
        onFirstFrame: () => {
          if (cancelled) return;
          onLoadPhase?.('hydrating');
          const finish = () => {
            if (!cancelled) onLoadPhase?.('ready');
          };
          // Give local/cached .glb models a short moment to attach before revealing,
          // but never trap users on a slow connection.
          revealTimer = window.setTimeout(finish, 1500);
          Promise.resolve(app.assetPromise).finally(() => {
            if (revealTimer) window.clearTimeout(revealTimer);
            window.requestAnimationFrame(finish);
          });
        },
      });
      appRef.current = app;
      return () => {
        cancelled = true;
        if (revealTimer) window.clearTimeout(revealTimer);
        appRef.current = null;
        app.dispose();
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize 3D view.');
      setErrorStack(err instanceof Error && err.stack ? err.stack : '');
      onLoadPhase?.('ready');
      return undefined;
    }
  // Mount scene once; view, lighting & walk mode sync via effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasSyncedInitialWalkRef = useRef(false);
  useEffect(() => {
    if (!hasSyncedInitialWalkRef.current) {
      hasSyncedInitialWalkRef.current = true;
      if (walkMode) {
        appRef.current?.setWalkMode(true, walkZone, { restoreSaved: true });
      }
      return;
    }
    if (walkMode) {
      appRef.current?.setWalkMode(true, walkZone, { restoreSaved: false });
    } else {
      appRef.current?.setWalkMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkMode]);

  const hasSyncedInitialViewRef = useRef(false);
  useEffect(() => {
    if (!hasSyncedInitialViewRef.current) {
      hasSyncedInitialViewRef.current = true;
      if (walkMode) return;
    }
    appRef.current?.setViewpoint(activeView);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  const hasSyncedInitialPresetRef = useRef(false);
  useEffect(() => {
    if (!hasSyncedInitialPresetRef.current) {
      hasSyncedInitialPresetRef.current = true;
      return;
    }
    appRef.current?.setLightingPreset(activePreset);
  }, [activePreset]);

  useEffect(() => {
    if (!walkCommand) return;
    if (walkCommand.type === 'portal') appRef.current?.enterActivePortal();
    if (walkCommand.type === 'jump') appRef.current?.triggerJump();
    if (walkCommand.type === 'sprint') appRef.current?.setTouchSprint(walkCommand.active);
    if (walkCommand.type === 'move') appRef.current?.setTouchMove(walkCommand.x, walkCommand.y);
  }, [walkCommand]);

  if (error) {
    return (
      <div className="canvas-fallback" role="alert">
        <p className="fallback-title">3D preview unavailable</p>
        <p className="fallback-sub">{error}</p>
        {errorStack ? (
          <pre className="fallback-stack">{errorStack}</pre>
        ) : null}
      </div>
    );
  }

  return (
    <div className="canvas-wrap">
      <canvas
        ref={canvasRef}
        className="villa-canvas"
        aria-label="Interactive 3D view of Yasar Villa. Drag to rotate, scroll or pinch to zoom."
      />
    </div>
  );
}
