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
  const [loadPhase, setLoadPhase] = useState('loading');
  const bookBtnRef = useRef(null);
  const cmdSeqRef = useRef(0);
  const nextSeq = () => {
    cmdSeqRef.current += 1;
    return cmdSeqRef.current;
  };

  const openDrawer = useCallback(() => {
    setWalkMode(false);
    setActivePortal(null);
    setDrawerOpen(true);
  }, []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const handleSelectView = useCallback((viewId) => {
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
        onPortalChange={setActivePortal}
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
          />
          <p className="orbit-hint">
            {walkMode
              ? 'WASD / Arrows to walk · Drag or click canvas to look · Space to jump · Esc to exit'
              : 'Drag to orbit · Scroll to zoom · Use Walk Mode to step inside'}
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
