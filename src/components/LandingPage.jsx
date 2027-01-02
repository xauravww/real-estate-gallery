import { useState } from 'react';
import { PanoramaPeek } from './PanoramaPeek.jsx';

const ENTRY_MODES = [
  {
    id: 'exterior',
    label: 'Street',
    image: '/poster_cycles.jpg',
    walk: false,
    view: 'exterior',
    zone: 'exterior',
  },
  {
    id: 'walk',
    label: 'Walk',
    image: '/poster_cycles.jpg',
    walk: true,
    view: 'exterior',
    zone: 'exterior',
  },
  {
    id: 'bedroom',
    label: 'Suite',
    image: '/panos/master_bedroom_hero.webp',
    walk: false,
    view: 'bedroom',
    zone: 'bedroom',
  },
  {
    id: 'top',
    label: 'Top',
    image: '/poster_cycles.jpg',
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
        <img
          src="/poster_cycles.jpg"
          alt={`${property.name} exterior view`}
          className={`landing-photo${active.image === '/poster_cycles.jpg' ? ' is-visible' : ''}`}
          decoding="async"
          fetchPriority="high"
        />
        <img
          src="/panos/master_bedroom_hero.webp"
          alt={`${property.name} master suite interior`}
          className={`landing-photo${active.image === '/panos/master_bedroom_hero.webp' ? ' is-visible' : ''}`}
          decoding="async"
        />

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

      <PanoramaPeek open={panoOpen} onClose={() => setPanoOpen(false)} />
    </>
  );
}
