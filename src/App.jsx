import { useCallback, useRef, useState } from 'react';
import { PROPERTY, VIEWPOINTS, LIGHTING_PRESETS } from './config/propertyData.js';
import { VillaCanvas } from './components/VillaCanvas.jsx';
import { PropertyHeader } from './components/PropertyHeader.jsx';
import { ControlsDock } from './components/ControlsDock.jsx';
import { VisitDrawer } from './components/VisitDrawer.jsx';
import { VirtualJoystick } from './components/VirtualJoystick.jsx';
import { SceneLoader } from './components/SceneLoader.jsx';

export default function App() {
  const [activeView, setActiveView] = useState('exterior');
  const [activePreset, setActivePreset] = useState('golden');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [walkMode, setWalkMode] = useState(() => {
    try {
      return window.localStorage?.getItem('aura_villa_walk_mode_v1') === '1';
    } catch {
      return false;
    }
  });
  const [walkZone, setWalkZone] = useState('exterior');
  const [activePortal, setActivePortal] = useState(null);
  const [walkCommand, setWalkCommand] = useState(null);
  const [tourActive, setTourActive] = useState(false);
  const [tourLabel, setTourLabel] = useState('');
  const [tourCommand, setTourCommand] = useState(null);
  const [scaleOn, setScaleOn] = useState(false);
  const [floorHover, setFloorHover] = useState(null);
  const [loadPhase, setLoadPhase] = useState('loading');
  const bookBtnRef = useRef(null);
  const cmdSeqRef = useRef(0);
  const nextSeq = () => {
    cmdSeqRef.current += 1;
    return cmdSeqRef.current;
  };

  const openDrawer = useCallback(() => {
    setTourActive(false);
    setTourLabel('');
    setWalkMode(false);
    setActivePortal(null);
    setDrawerOpen(true);
  }, []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const handleTourChange = useCallback((info) => {
    setTourActive(Boolean(info));
    setTourLabel(info?.label || '');
  }, []);

  const handleToggleTour = useCallback(() => {
    setTourActive((prev) => {
      const next = !prev;
      setTourCommand({ type: next ? 'start' : 'stop', seq: nextSeq() });
      if (next) {
        setWalkMode(false);
        setActivePortal(null);
        try {
          window.localStorage?.setItem('aura_villa_walk_mode_v1', '0');
        } catch {}
      }
      return next;
    });
  }, []);

  const handleToggleScale = useCallback(() => setScaleOn((prev) => !prev), []);

  const handleSelectView = useCallback((viewId) => {
    setTourActive(false);
    setTourLabel('');
    setFloorHover(null);
    setActiveView(viewId);
    const zone =
      viewId === 'rooftop'
        ? 'rooftop'
        : viewId === 'balcony'
          ? 'balcony'
          : viewId === 'bathroom'
            ? 'bathroom'
            : viewId === 'bedroom'
              ? 'bedroom'
              : viewId === 'living'
                ? 'living'
                : 'exterior';
    setWalkZone(zone);
    setWalkMode(false);
    setActivePortal(null);
    try {
      window.localStorage?.setItem('aura_villa_walk_mode_v1', '0');
    } catch {}
  }, []);

  const handleToggleWalk = useCallback(() => {
    setTourActive(false);
    setTourLabel('');
    setWalkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage?.setItem('aura_villa_walk_mode_v1', next ? '1' : '0');
      } catch {}
      if (!next) setActivePortal(null);
      return next;
    });
  }, []);

  const handleExitWalk = useCallback(() => {
    try {
      window.localStorage?.setItem('aura_villa_walk_mode_v1', '0');
    } catch {}
    setWalkMode(false);
    setActivePortal(null);
  }, []);

  const handlePortalTrigger = useCallback(() => {
    setWalkCommand({ type: 'portal', seq: nextSeq() });
  }, []);

  const handleJump = useCallback(() => {
    setWalkCommand({ type: 'jump', seq: nextSeq() });
  }, []);

  const handleJoystickMove = useCallback((x, y) => {
    setWalkCommand({ type: 'move', x, y, seq: nextSeq() });
  }, []);

  const handleSprint = useCallback((active) => {
    setWalkCommand({ type: 'sprint', active, seq: nextSeq() });
  }, []);

  const loaderStatus =
    loadPhase === 'ready'
      ? 'Ready'
      : loadPhase === 'hydrating'
        ? 'Finishing details…'
        : 'Preparing architectural model…';

  return (
    <main className="app-shell">
      <VillaCanvas
        activeView={activeView}
        activePreset={activePreset}
        walkMode={walkMode}
        walkZone={walkZone}
        walkCommand={walkCommand}
        tourCommand={tourCommand}
        scaleOn={scaleOn}
        onPortalChange={setActivePortal}
        onTourChange={handleTourChange}
        onFloorHover={setFloorHover}
        onExitWalk={handleExitWalk}
        onLoadPhase={setLoadPhase}
      />

      <SceneLoader
        property={PROPERTY}
        ready={loadPhase === 'ready'}
        statusText={loaderStatus}
      />

      <div className="hud-layer">
        <PropertyHeader
          property={PROPERTY}
          onBookVisit={openDrawer}
          bookBtnRef={bookBtnRef}
        />

        {tourActive ? (
          <div className="tour-banner" role="status">
            <span className="tour-dot" aria-hidden="true" />
            <span className="tour-label">{tourLabel || 'Touring'}</span>
            <span className="tour-hint">Drag or scroll to take over</span>
          </div>
        ) : null}

        {!walkMode && !tourActive && floorHover ? (
          <div className="floor-hover-hint" role="status">
            Click to fly into the {floorHover.label}
          </div>
        ) : null}

        {walkMode && activePortal ? (
          <div className="portal-prompt-wrap">
            <button type="button" className="portal-cta" onClick={handlePortalTrigger}>
              {activePortal.label} <span className="portal-key">E</span>
            </button>
          </div>
        ) : null}

        <div className="hud-bottom">
          {walkMode ? (
            <div className="walk-hud-row">
              <div className="joystick-slot">
                <VirtualJoystick onMove={handleJoystickMove} size={108} />
              </div>

              <div className="walk-pad" role="group" aria-label="Walk mode actions">
                <button type="button" className="walk-action-btn" onClick={handleJump}>
                  Jump <span className="dock-kbd-plain">(Space)</span>
                </button>
                <button
                  type="button"
                  className="walk-action-btn"
                  onPointerDown={() => handleSprint(true)}
                  onPointerUp={() => handleSprint(false)}
                  onPointerCancel={() => handleSprint(false)}
                  onPointerLeave={() => handleSprint(false)}
                >
                  Sprint <span className="dock-kbd-plain">(Shift)</span>
                </button>
              </div>
            </div>
          ) : null}

          <ControlsDock
            viewpoints={VIEWPOINTS}
            activeView={activeView}
            onSelectView={handleSelectView}
            presets={LIGHTING_PRESETS}
            activePreset={activePreset}
            onSelectPreset={setActivePreset}
            walkMode={walkMode}
            onToggleWalk={handleToggleWalk}
            tourActive={tourActive}
            onToggleTour={handleToggleTour}
            scaleOn={scaleOn}
            onToggleScale={handleToggleScale}
          />
          <p className="orbit-hint">
            {walkMode
              ? 'WASD to walk · Click the floor to glide there · Drag to look · Space to jump · Esc to exit'
              : 'Click a floor or room to fly in · Drag to orbit · Scroll to zoom · Tour for a guided walkthrough'}
          </p>
        </div>
      </div>

      <VisitDrawer
        open={drawerOpen}
        propertyName={PROPERTY.name}
        onClose={closeDrawer}
        returnFocusRef={bookBtnRef}
      />
    </main>
  );
}
