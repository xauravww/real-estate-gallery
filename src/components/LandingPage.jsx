import { useState } from 'react';
import { ZONE_TO_PANO, PANO_TO_ZONE } from '../config/propertyData.js';
import { PanoramaPeek } from './PanoramaPeek.jsx';

const ENTRY_MODES = [
  {
    id: 'exterior',
    label: 'Street',
    image: '/poster_cycles.jpg',
    alt: 'exterior view',
    walk: false,
    view: 'exterior',
    zone: 'exterior',
  },
  {
    id: 'living',
    label: 'Living',
    image: '/panos/living_hero.webp',
    alt: 'living room and kitchen',
    walk: false,
    view: 'living',
    zone: 'living',
  },
  {
    id: 'bedroom',
    label: 'Suite',
    image: '/panos/master_bedroom_hero.webp',
    alt: 'master suite interior',
    walk: false,
    view: 'bedroom',
    zone: 'bedroom',
  },
  {
    id: 'top',
    label: 'Top',
    image: '/panos/rooftop_hero.webp',
    alt: 'rooftop terrace and pergola lounge',
    walk: false,
    view: 'top',
    zone: 'exterior',
  },
];

export function LandingPage({ property, onEnter }) {
  const [selectedId, setSelectedId] = useState('exterior');
  const [entering, setEntering] = useState(false);
  const [panoOpen, setPanoOpen] = useState(false);

  const active = ENTRY_MODES.find((m) => m.id === selectedId) || ENTRY_MODES[0];

  const handleEnter = () => {
    if (entering) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      onEnter?.(active);
      return;
    }
    setEntering(true);
    window.setTimeout(() => onEnter?.(active), 260);
  };

  return (
    <>
      <section
        className={`landing-page${entering ? ' is-entering' : ''}`}
        aria-label={property.name}
      >
        {ENTRY_MODES.map((mode) => (
          <img
            key={mode.id}
            src={mode.image}
            alt={`${property.name} ${mode.alt}`}
            className={`landing-photo${active.id === mode.id ? ' is-visible' : ''}`}
            decoding="async"
            fetchPriority={mode.id === 'exterior' ? 'high' : undefined}
          />
        ))}

        <div className="landing-scrim" aria-hidden="true" />

        <div className="landing-content">
          <div className="landing-left">
            <div className="landing-copy">
              <h1 className="landing-title">{property.name}</h1>
              <p className="landing-location">{property.location}</p>
            </div>

            <div className="landing-modes" role="tablist" aria-label="Starting view">
              {ENTRY_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  role="tab"
                  aria-selected={mode.id === selectedId}
                  className={`landing-mode-btn${mode.id === selectedId ? ' is-active' : ''}`}
                  onClick={() => setSelectedId(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="landing-actions">
            <button
              type="button"
              className="landing-360-btn"
              onClick={() => setPanoOpen(true)}
            >
              360°
            </button>
            <button
              type="button"
              className="landing-cta"
              onClick={handleEnter}
            >
              Experience in 3D
            </button>
          </div>
        </div>
      </section>

      <PanoramaPeek
        open={panoOpen}
        initialSpotId={ZONE_TO_PANO[active.zone] || ZONE_TO_PANO[active.view] || 'courtyard'}
        onClose={() => setPanoOpen(false)}
        onGoHome={() => setPanoOpen(false)}
        onEnter3D={(panoId) => {
          const targetZone = PANO_TO_ZONE[panoId] || 'exterior';
          setPanoOpen(false);
          onEnter?.({
            walk: true,
            view: targetZone,
            zone: targetZone,
            skipRestoreWalk: true,
          });
        }}
      />
    </>
  );
}
