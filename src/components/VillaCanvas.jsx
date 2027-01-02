import { useEffect, useRef, useState } from 'react';
import { createSceneApp } from '../scene/createSceneApp.js';
import { PROPERTY } from '../config/propertyData.js';

export function VillaCanvas({
  activeView,
  activePreset,
  walkMode,
  walkZone,
  restoreWalkOnMount = true,
  walkCommand,
  tourCommand,
  scaleOn,
  phoneOpen,
  tourActive,
  muted,
  sceneApiRef,
  onPortalChange,
  onTourChange,
  onFloorHover,
  onExitWalk,
  onZoneChange,
  onTogglePhone,
  onPhoneAction,
  onRoomLoading,
  onLoadProgress,
}) {
  const canvasRef = useRef(null);
  const appRef = useRef(null);
  const [error, setError] = useState(null);
  const [errorStack, setErrorStack] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let cancelled = false;
    let mountTimer = null;
    let createdApp = null;

    onLoadProgress?.({ progress: 2, label: 'Initializing 3D residence', ready: false });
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
          onZoneChange,
          onTogglePhone,
          onPhoneAction,
          onRoomLoading,
          onLoadProgress: (info) => {
            if (!cancelled) onLoadProgress?.(info);
          },
        });
        createdApp = app;
        appRef.current = app;
        if (sceneApiRef) sceneApiRef.current = app;
        if (scaleOn) app.setScaleFigure(true);
        app.setMuted(muted);
        if (walkMode) {
          app.setWalkMode(true, walkZone, { restoreSaved: restoreWalkOnMount });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to initialize 3D view.');
        setErrorStack(err instanceof Error && err.stack ? err.stack : '');
        onLoadProgress?.({ progress: 100, label: 'Ready', ready: true });
      }
    }, 16);

    return () => {
      cancelled = true;
      if (mountTimer) window.clearTimeout(mountTimer);
      appRef.current = null;
      if (sceneApiRef) sceneApiRef.current = null;
      createdApp?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasSyncedInitialWalkRef = useRef(false);
  useEffect(() => {
    if (!hasSyncedInitialWalkRef.current) {
      hasSyncedInitialWalkRef.current = true;
      if (walkMode) {
        appRef.current?.setWalkMode(true, walkZone, { restoreSaved: restoreWalkOnMount });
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
    if (!walkMode) {
      appRef.current?.setViewpoint(activeView);
    }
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
    appRef.current?.setPhoneOpen(phoneOpen);
  }, [phoneOpen]);

  useEffect(() => {
    appRef.current?.syncPhoneUI?.({
      locationId: walkMode ? walkZone : activeView,
      presetId: activePreset,
      walkMode,
      tourActive,
    });
  }, [walkMode, walkZone, activeView, activePreset, tourActive]);

  useEffect(() => {
    appRef.current?.setMuted(muted);
  }, [muted]);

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
        <h2>3D preview unavailable</h2>
        <p>{error}</p>
        {errorStack ? <pre className="canvas-fallback-stack">{errorStack}</pre> : null}
      </div>
    );
  }

  return (
    <div className="canvas-wrap">
      <canvas
        ref={canvasRef}
        className="villa-canvas"
        aria-label={`Interactive 3D view of ${PROPERTY.name}`}
      />
    </div>
  );
}
