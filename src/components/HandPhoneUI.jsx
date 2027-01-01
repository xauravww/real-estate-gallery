import { useEffect } from 'react';

const ROOM_ICONS = {
  exterior: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5.5h4V20" />
    </svg>
  ),
  poolside: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0" />
      <path d="M2 20c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0" />
      <circle cx="17" cy="7" r="2.5" />
      <path d="M6 12.5V6a2 2 0 0 1 2-2h1" />
      <path d="M10 12.5V6a2 2 0 0 1 2-2h1" />
    </svg>
  ),
  living: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3" />
      <path d="M2 11h20v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5Z" />
      <path d="M6 18v2M18 18v2" />
    </svg>
  ),
  bedroom: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7" />
      <path d="M3 14h18" />
      <path d="M6 9V7.5A1.5 1.5 0 0 1 7.5 6h3A1.5 1.5 0 0 1 12 7.5V9" />
      <path d="M12 9V7.5A1.5 1.5 0 0 1 13.5 6h3A1.5 1.5 0 0 1 18 7.5V9" />
    </svg>
  ),
  bathroom: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h16v2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-2Z" />
      <path d="M6 12V6a2 2 0 0 1 4 0" />
      <path d="M7 18v2M17 18v2" />
    </svg>
  ),
  balcony: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="9" rx="1.5" />
      <path d="M3 13h18M4 13v7M8 13v7M12 13v7M16 13v7M20 13v7M3 20h18" />
    </svg>
  ),
  rooftop: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 16h18" />
      <path d="M6 16v-3h12v3" />
      <path d="M12 4v2M5.5 7.5 7 9M18.5 7.5 17 9" />
      <path d="M8.5 13a3.5 3.5 0 0 1 7 0" />
    </svg>
  ),
  top: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
};

const PRESET_ICONS = {
  day: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
    </svg>
  ),
  golden: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v3M5.6 7.6 7.7 9.7M18.4 7.6l-2.1 2.1M3 16h18" />
      <path d="M7.5 16a4.5 4.5 0 0 1 9 0" />
      <path d="M6 20h12" />
    </svg>
  ),
  evening: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z" />
    </svg>
  ),
};

const SHORT_LABELS = {
  exterior: 'Courtyard',
  poolside: 'Poolside',
  living: 'Living',
  bedroom: 'Master',
  bathroom: 'Bath',
  balcony: 'Balcony',
  rooftop: 'Terrace',
  top: 'Aerial',
};

export function HandPhoneUI({
  open,
  property,
  viewpoints,
  activeLocation,
  presets,
  activePreset,
  walkMode,
  tourActive,
  onNavigate,
  onSelectPreset,
  onToggleWalk,
  onToggleTour,
  onBookVisit,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const ordered = [
    ...viewpoints.filter((v) => v.id !== 'top'),
    ...viewpoints.filter((v) => v.id === 'top'),
  ];

  return (
    <div
      className={`hand-phone-overlay${open ? ' open' : ''}`}
      aria-hidden={!open}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="hand-phone-device" role="dialog" aria-modal="true" aria-label="Villa navigator phone">
        <div className="phone-island" aria-hidden="true" />

        <div className="phone-header">
          <div>
            <span className="phone-brand">{property.name}</span>
            <p className="phone-subtitle">{SHORT_LABELS[activeLocation] || 'Courtyard'}</p>
          </div>
          <button
            type="button"
            className="phone-close-btn"
            onClick={onClose}
            aria-label="Lower phone"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="phone-grid" role="group" aria-label="Destinations">
          {ordered.map((vp) => {
            const active = vp.id === activeLocation;
            return (
              <button
                key={vp.id}
                type="button"
                className={`phone-tile${active ? ' active' : ''}`}
                onClick={() => onNavigate(vp.id)}
              >
                <span className="phone-tile-icon" aria-hidden="true">
                  {ROOM_ICONS[vp.id] || ROOM_ICONS.exterior}
                </span>
                <span className="phone-tile-label">{SHORT_LABELS[vp.id] || vp.label}</span>
              </button>
            );
          })}
        </div>

        <div className="phone-footer">
          <div className="phone-icon-row" role="group" aria-label="Lighting">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`phone-pill-icon${preset.id === activePreset ? ' active' : ''}`}
                title={preset.label}
                aria-label={preset.label}
                onClick={() => onSelectPreset(preset.id)}
              >
                {PRESET_ICONS[preset.id]}
              </button>
            ))}
          </div>

          <div className="phone-icon-row" role="group" aria-label="Modes">
            <button
              type="button"
              className={`phone-pill-icon${tourActive ? ' active' : ''}`}
              title={tourActive ? 'Pause Tour' : 'Guided Tour'}
              aria-label={tourActive ? 'Pause Tour' : 'Guided Tour'}
              onClick={() => {
                onClose?.();
                onToggleTour?.();
              }}
            >
              {tourActive ? (
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className={`phone-pill-icon${!walkMode ? ' active' : ''}`}
              title={walkMode ? 'Switch to Spectate' : 'Switch to Walk Mode'}
              aria-label={walkMode ? 'Switch to Spectate' : 'Switch to Walk Mode'}
              onClick={() => {
                onClose?.();
                onToggleWalk?.();
              }}
            >
              {walkMode ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="2.8" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="13" cy="5" r="2" />
                  <path d="m10 21 1.6-6.2L9.5 12l2.5-3 3.2 2.4L18 12" />
                  <path d="m15 21-1.5-5" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="phone-pill-icon"
              title="Book a Visit"
              aria-label="Book a Visit"
              onClick={() => {
                onClose?.();
                onBookVisit?.();
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                <path d="M8 3v4M16 3v4M3.5 10h17" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
