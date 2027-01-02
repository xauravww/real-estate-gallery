import { useRef, useState } from 'react';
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

export function LandingPage({ property, onEnter, onBookVisit, bookBtnRef }) {
  const [selectedId, setSelectedId] = useState('exterior');
  const [entering, setEntering] = useState(false);
  const [panoOpen, setPanoOpen] = useState(false);
  const tapAudioRef = useRef(null);

  const active = ENTRY_MODES.find((m) => m.id === selectedId) || ENTRY_MODES[0];

  const playTabSound = () => {
    try {
      if (!tapAudioRef.current) {
        const audio = new Audio('/audio/ui_tap.mp3');
        audio.preload = 'auto';
        audio.volume = 0.28;
        tapAudioRef.current = audio;
      }
      const audio = tapAudioRef.current;
      audio.currentTime = 0;
      audio.playbackRate = 0.99 + Math.random() * 0.06;
      audio.play().catch(() => {});
    } catch {
      // Ignore audio restrictions silently
    }
  };

  const handleSelectMode = (modeId) => {
    if (modeId === selectedId) return;
    playTabSound();
    setSelectedId(modeId);
  };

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

        {onBookVisit ? (
          <button
            ref={bookBtnRef}
            type="button"
            className="landing-calendar-btn"
            onClick={onBookVisit}
            title="Schedule a visit"
            aria-label="Schedule a private visit"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
              <path d="M8 3v4M16 3v4M3.5 10h17" />
            </svg>
          </button>
        ) : null}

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
                  onClick={() => handleSelectMode(mode.id)}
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
