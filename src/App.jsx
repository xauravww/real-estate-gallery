import { useCallback, useRef, useState } from 'react';
import { PROPERTY, VIEWPOINTS, LIGHTING_PRESETS } from './config/propertyData.js';
import { VillaCanvas } from './components/VillaCanvas.jsx';
import { PropertyHeader } from './components/PropertyHeader.jsx';
import { ControlsDock } from './components/ControlsDock.jsx';
import { VisitDrawer } from './components/VisitDrawer.jsx';

export default function App() {
  const [activeView, setActiveView] = useState('exterior');
  const [activePreset, setActivePreset] = useState('golden');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const bookBtnRef = useRef(null);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  return (
    <main className="app-shell">
      <VillaCanvas activeView={activeView} activePreset={activePreset} />

      <div className="hud-layer">
        <PropertyHeader
          property={PROPERTY}
          onBookVisit={openDrawer}
          bookBtnRef={bookBtnRef}
        />

        <div className="hud-bottom">
          <ControlsDock
            viewpoints={VIEWPOINTS}
            activeView={activeView}
            onSelectView={setActiveView}
            presets={LIGHTING_PRESETS}
            activePreset={activePreset}
            onSelectPreset={setActivePreset}
          />
          <p className="orbit-hint">Drag to orbit · Scroll to zoom</p>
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
