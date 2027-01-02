import { useCallback, useEffect, useRef, useState } from 'react';
import { PROPERTY, LIGHTING_PRESETS, PANO_TO_ZONE, ZONE_TO_PANO } from './config/propertyData.js';
import { LandingPage } from './components/LandingPage.jsx';
import { VillaCanvas } from './components/VillaCanvas.jsx';
import { PropertyHeader } from './components/PropertyHeader.jsx';
import { ControlsDock } from './components/ControlsDock.jsx';
import { VisitDrawer } from './components/VisitDrawer.jsx';
import { VirtualJoystick } from './components/VirtualJoystick.jsx';
import { SceneLoader } from './components/SceneLoader.jsx';
import { PanoramaPeek } from './components/PanoramaPeek.jsx';

export default function App() {
  const [entered3D, setEntered3D] = useState(false);
  const [restoreWalkOnMount, setRestoreWalkOnMount] = useState(true);
  const [panoOpen3D, setPanoOpen3D] = useState(false);
  const [panoSpot3D, setPanoSpot3D] = useState('courtyard');
  const [activeView, setActiveView] = useState('exterior');
  const [activePreset, setActivePreset] = useState('day');
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Walk Mode is the default experience; Spectate is always 1 tap away
  const [walkMode, setWalkMode] = useState(() => {
    try {
      return window.localStorage?.getItem('aura_villa_mode_v2') !== 'spectate';
    } catch {
      return true;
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
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [roomLoading, setRoomLoading] = useState({ active: false, label: '', progress: 0 });
  const [loadState, setLoadState] = useState({
    progress: 0,
    label: 'Initializing residence',
    ready: false,
  });

  const sceneApiRef = useRef(null);
  const bookBtnRef = useRef(null);
  const tourTimerRef = useRef(null);
  const cmdSeqRef = useRef(0);
  const nextSeq = () => {
    cmdSeqRef.current += 1;
    return cmdSeqRef.current;
  };
  const clearTourTimer = useCallback(() => {
    if (tourTimerRef.current) {
      window.clearTimeout(tourTimerRef.current);
      tourTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    document.title = `${PROPERTY.name} | Interactive 3D Residence`;
  }, []);

  const openDrawer = useCallback(() => {
    clearTourTimer();
    setPhoneOpen(false);
    setTourActive(false);
    setTourLabel('');
    setTourCommand({ type: 'stop', seq: nextSeq() });
    setDrawerOpen(true);
  }, [clearTourTimer]);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const handleTourChange = useCallback((info) => {
    setTourActive(Boolean(info));
    setTourLabel(info?.label || '');
  }, []);

  const handleToggleTour = useCallback(() => {
    setPhoneOpen(false);
    clearTourTimer();
    setTourActive((prev) => {
      const next = !prev;
      if (next) {
        setWalkMode(false);
        setActivePortal(null);
        try {
          window.localStorage?.setItem('aura_villa_mode_v2', 'spectate');
        } catch {}
        tourTimerRef.current = window.setTimeout(() => {
          tourTimerRef.current = null;
          setTourCommand({ type: 'start', seq: nextSeq() });
        }, 40);
      } else {
        setTourCommand({ type: 'stop', seq: nextSeq() });
      }
      return next;
    });
  }, [clearTourTimer]);

  const handleToggleWalk = useCallback(() => {
    clearTourTimer();
    setPhoneOpen(false);
    setTourActive(false);
    setTourLabel('');
    setTourCommand({ type: 'stop', seq: nextSeq() });
    setWalkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage?.setItem('aura_villa_mode_v2', next ? 'walk' : 'spectate');
      } catch {}
      if (!next) setActivePortal(null);
      return next;
    });
  }, [clearTourTimer]);

  const handleExitWalk = useCallback(() => {
    clearTourTimer();
    setPhoneOpen(false);
    try {
      window.localStorage?.setItem('aura_villa_mode_v2', 'spectate');
    } catch {}
    setWalkMode(false);
    setActivePortal(null);
  }, [clearTourTimer]);

  const handleTogglePhone = useCallback((forceState) => {
    setPhoneOpen((prev) => (typeof forceState === 'boolean' ? forceState : !prev));
  }, []);

  const handlePhoneNavigate = useCallback(
    (viewId) => {
      clearTourTimer();
      setPhoneOpen(false);
      setTourActive(false);
      setTourLabel('');
      setTourCommand({ type: 'stop', seq: nextSeq() });
      setActiveView(viewId);

      if (viewId === 'top') {
        setWalkMode(false);
        setActivePortal(null);
        try {
          window.localStorage?.setItem('aura_villa_mode_v2', 'spectate');
        } catch {}
        window.setTimeout(() => sceneApiRef.current?.setViewpoint('top'), 30);
        return;
      }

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
      sceneApiRef.current?.navigateFromPhone(viewId);
    },
    [clearTourTimer]
  );

  const handlePortalTrigger = useCallback(() => {
    sceneApiRef.current?.enterActivePortal();
  }, []);

  const handleJump = useCallback(() => {
    sceneApiRef.current?.triggerJump();
  }, []);

  const handleJoystickMove = useCallback((x, y) => {
    sceneApiRef.current?.setTouchMove(x, y);
  }, []);

  const handleSprint = useCallback((active) => {
    sceneApiRef.current?.setTouchSprint(active);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const handleSelectPreset = useCallback((presetId) => {
    sceneApiRef.current?.playTap?.();
    setActivePreset(presetId);
  }, []);

  const handlePhoneAction = useCallback(
    (btn) => {
      if (!btn) return;
      if (btn.action === 'close') {
        setPhoneOpen(false);
      } else if (btn.action === 'navigate' && btn.value) {
        handlePhoneNavigate(btn.value);
      } else if (btn.action === 'preset' && btn.value) {
        handleSelectPreset(btn.value);
      } else if (btn.action === 'tour') {
        handleToggleTour();
      } else if (btn.action === 'toggleWalk') {
        handleToggleWalk();
      } else if (btn.action === 'book') {
        openDrawer();
      }
    },
    [handlePhoneNavigate, handleSelectPreset, handleToggleTour, handleToggleWalk, openDrawer]
  );

  const handleEnter3D = useCallback((entry) => {
    if (entry) {
      const nextWalk = Boolean(entry.walk);
      const nextView = entry.view || 'exterior';
      const nextZone = entry.zone || 'exterior';
      setRestoreWalkOnMount(!entry.skipRestoreWalk);
      setWalkMode(nextWalk);
      setActiveView(nextView);
      setWalkZone(nextZone);
      try {
        window.localStorage?.setItem('aura_villa_mode_v2', nextWalk ? 'walk' : 'spectate');
      } catch {}
    } else {
      setRestoreWalkOnMount(true);
    }
    setLoadState({ progress: 0, label: 'Initializing residence', ready: false });
    setEntered3D(true);
  }, []);

  const handleOpen360From3D = useCallback(() => {
    clearTourTimer();
    setPhoneOpen(false);
    setDrawerOpen(false);
    setTourActive(false);
    setTourLabel('');
    setTourCommand({ type: 'stop', seq: nextSeq() });
    const currentKey = walkMode ? walkZone : activeView;
    setPanoSpot3D(ZONE_TO_PANO[currentKey] || 'courtyard');
    setPanoOpen3D(true);
  }, [clearTourTimer, walkMode, walkZone, activeView]);

  const handleReturnWalkFrom360 = useCallback((panoId) => {
    clearTourTimer();
    const targetZone = PANO_TO_ZONE[panoId] || 'exterior';
    setPanoOpen3D(false);
    setTourActive(false);
    setTourLabel('');
    setTourCommand({ type: 'stop', seq: nextSeq() });
    setWalkZone(targetZone);
    setActiveView(targetZone);
    setWalkMode(true);
    try {
      window.localStorage?.setItem('aura_villa_mode_v2', 'walk');
    } catch {}
    window.setTimeout(() => {
      sceneApiRef.current?.setWalkMode?.(true, targetZone, { restoreSaved: false });
    }, 30);
  }, [clearTourTimer]);

  const handleGoHome = useCallback(() => {
    clearTourTimer();
    setPanoOpen3D(false);
    setPhoneOpen(false);
    setDrawerOpen(false);
    setTourActive(false);
    setTourLabel('');
    setTourCommand({ type: 'stop', seq: nextSeq() });
    setActivePortal(null);
    setFloorHover(null);
    setRoomLoading({ active: false, label: '', progress: 0 });
    setEntered3D(false);
  }, [clearTourTimer]);

  if (!entered3D) {
    return (
      <main className="app-shell">
        <LandingPage
          property={PROPERTY}
          onEnter={handleEnter3D}
          onBookVisit={openDrawer}
          bookBtnRef={bookBtnRef}
        />
        <VisitDrawer
          open={drawerOpen}
          propertyName={PROPERTY.name}
          onClose={closeDrawer}
          returnFocusRef={bookBtnRef}
          backLabel="Back"
        />
      </main>
    );
  }

  return (
    <main className="app-shell">
      <VillaCanvas
        activeView={activeView}
        activePreset={activePreset}
        walkMode={walkMode}
        walkZone={walkZone}
        restoreWalkOnMount={restoreWalkOnMount}
        walkCommand={walkCommand}
        tourCommand={tourCommand}
        scaleOn={scaleOn}
        phoneOpen={phoneOpen}
        tourActive={tourActive}
        muted={muted}
        sceneApiRef={sceneApiRef}
        onPortalChange={setActivePortal}
        onTourChange={handleTourChange}
        onFloorHover={setFloorHover}
        onExitWalk={handleExitWalk}
        onZoneChange={setWalkZone}
        onTogglePhone={handleTogglePhone}
        onPhoneAction={handlePhoneAction}
        onRoomLoading={setRoomLoading}
        onLoadProgress={setLoadState}
      />

      <SceneLoader
        property={PROPERTY}
        progress={loadState.progress}
        ready={loadState.ready}
        statusText={loadState.label}
      />

      <div className="hud-layer">
        <PropertyHeader
          property={PROPERTY}
          walkMode={walkMode}
          phoneOpen={phoneOpen}
          muted={muted}
          onGoHome={handleGoHome}
          onOpen360={handleOpen360From3D}
          onTogglePhone={() => handleTogglePhone()}
          onToggleWalk={handleToggleWalk}
          onToggleMute={handleToggleMute}
          onBookVisit={openDrawer}
          bookBtnRef={bookBtnRef}
        />

        {roomLoading.active ? (
          <div className="room-load-pill" role="status" aria-live="polite">
            <span className="room-load-label">{roomLoading.label}</span>
            <span className="room-load-pct">{roomLoading.progress}%</span>
          </div>
        ) : null}

        {tourActive ? (
          <div className="tour-banner" role="status">
            <span className="tour-dot" aria-hidden="true" />
            <span className="tour-label">{tourLabel || 'Touring'}</span>
          </div>
        ) : null}

        {!walkMode && !tourActive && floorHover ? (
          <div className="floor-hover-hint" role="status">
            {floorHover.label}
          </div>
        ) : null}

        {walkMode && !phoneOpen && activePortal ? (
          <div className="portal-prompt-wrap">
            <button type="button" className="portal-cta" onClick={handlePortalTrigger}>
              {activePortal.label} <span className="portal-key">E</span>
            </button>
          </div>
        ) : null}

        <div className="hud-bottom">
          {walkMode && !phoneOpen ? (
            <div className="mobile-walk-controls">
              <div className="joystick-slot">
                <VirtualJoystick onMove={handleJoystickMove} size={108} />
              </div>

              <div className="mobile-action-pad" role="group" aria-label="Walk actions">
                <button
                  type="button"
                  className="circle-action-btn"
                  onPointerDown={() => handleSprint(true)}
                  onPointerUp={() => handleSprint(false)}
                  onPointerCancel={() => handleSprint(false)}
                  onPointerLeave={() => handleSprint(false)}
                  aria-label="Hold to Sprint"
                  title="Sprint"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 2 4.5 13h6.5L10 22l9.5-11H13l0-9Z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className="circle-action-btn"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleJump();
                  }}
                  aria-label="Jump"
                  title="Jump"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                </button>
              </div>
            </div>
          ) : !walkMode ? (
            <ControlsDock
              presets={LIGHTING_PRESETS}
              activePreset={activePreset}
              onSelectPreset={handleSelectPreset}
              onToggleWalk={handleToggleWalk}
              tourActive={tourActive}
              onToggleTour={handleToggleTour}
            />
          ) : null}
        </div>
      </div>

      <VisitDrawer
        open={drawerOpen}
        propertyName={PROPERTY.name}
        onClose={closeDrawer}
        returnFocusRef={bookBtnRef}
      />

      <PanoramaPeek
        open={panoOpen3D}
        initialSpotId={panoSpot3D}
        onClose={() => setPanoOpen3D(false)}
        onGoHome={handleGoHome}
        onEnter3D={handleReturnWalkFrom360}
      />
    </main>
  );
}
