import { useEffect, useRef, useState } from 'react';
import { createSceneApp } from '../scene/createSceneApp.js';

export function VillaCanvas({
  activeView,
  activePreset,
  walkMode,
  walkZone,
  walkCommand,
  tourCommand,
  scaleOn,
  onPortalChange,
  onTourChange,
  onFloorHover,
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
    let mountTimer = null;
    let createdApp = null;

    onLoadPhase?.('loading');
    // Yield one frame so React paints the branded SceneLoader immediately on hard reload
    mountTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const app = createSceneApp(canvas, {
          initialView: activeView,
          initialPreset: activePreset,
          onPortalChange,
          onTourChange,
          onFloorHover,
          onExitWalk,
          onFirstFrame: () => {
            if (cancelled) return;
            onLoadPhase?.('hydrating');
            const finish = () => {
              if (!cancelled) onLoadPhase?.('ready');
            };
            // Reveal quickly once hero geometry is live; Tier 2 interior micro-props stream silently
            revealTimer = window.setTimeout(finish, 900);
            Promise.resolve(app.assetPromise).finally(() => {
              if (revealTimer) window.clearTimeout(revealTimer);
              window.requestAnimationFrame(finish);
            });
          },
        });
        createdApp = app;
        appRef.current = app;
        if (scaleOn) app.setScaleFigure(true);
        if (walkMode) {
          app.setWalkMode(true, walkZone, { restoreSaved: true });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to initialize 3D view.');
        setErrorStack(err instanceof Error && err.stack ? err.stack : '');
        onLoadPhase?.('ready');
      }
    }, 20);

    return () => {
      cancelled = true;
      if (mountTimer) window.clearTimeout(mountTimer);
      if (revealTimer) window.clearTimeout(revealTimer);
      appRef.current = null;
      createdApp?.dispose();
    };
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

  useEffect(() => {
    if (!tourCommand) return;
    if (tourCommand.type === 'start') appRef.current?.startTour();
    if (tourCommand.type === 'stop') appRef.current?.stopTour();
  }, [tourCommand]);

  useEffect(() => {
    appRef.current?.setScaleFigure(scaleOn);
  }, [scaleOn]);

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
