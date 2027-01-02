export function PropertyHeader({
  property,
  walkMode,
  phoneOpen,
  muted,
  onGoHome,
  onOpen360,
  onTogglePhone,
  onToggleWalk,
  onToggleMute,
  onBookVisit,
  bookBtnRef,
}) {
  return (
    <header className="hud-top">
      {onGoHome ? (
        <button
          type="button"
          className="brand-pill brand-pill-btn"
          onClick={onGoHome}
          title="Back to home"
          aria-label={`Back to ${property.name} home`}
        >
          <h1 className="brand-title">{property.name}</h1>
          <span className="brand-sep" aria-hidden="true" />
          <span className="brand-price">{property.price}</span>
        </button>
      ) : (
        <div className="brand-pill" aria-label="Property summary">
          <h1 className="brand-title">{property.name}</h1>
          <span className="brand-sep" aria-hidden="true" />
          <span className="brand-price">{property.price}</span>
        </div>
      )}

      <div className="top-actions" role="toolbar" aria-label="Quick controls">
        {onGoHome ? (
          <button
            type="button"
            className="icon-fab"
            onClick={onGoHome}
            title="Home"
            aria-label="Back to home"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
            </svg>
          </button>
        ) : null}

        {onOpen360 ? (
          <button
            type="button"
            className="icon-fab icon-fab-text"
            onClick={onOpen360}
            title="360° view of current room"
            aria-label="Open 360 degree view of current room"
          >
            360°
          </button>
        ) : null}

        <button
          type="button"
          className={`icon-fab${phoneOpen ? ' active' : ''}`}
          onClick={onTogglePhone}
          title="Open Phone Navigator (M)"
          aria-label="Open Phone Navigator"
          aria-pressed={phoneOpen}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6.5" y="2.5" width="11" height="19" rx="2.4" />
            <path d="M10.5 5.5h3M11.5 18.5h1" />
          </svg>
        </button>

        <button
          type="button"
          className={`icon-fab${!walkMode ? ' active' : ''}`}
          onClick={onToggleWalk}
          title={walkMode ? 'Spectate Mode' : 'Walk Mode'}
          aria-label={walkMode ? 'Switch to Spectate Mode' : 'Switch to Walk Mode'}
          aria-pressed={!walkMode}
        >
          {walkMode ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" />
              <circle cx="12" cy="12" r="2.7" />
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
          className={`icon-fab${muted ? ' muted' : ''}`}
          onClick={onToggleMute}
          title={muted ? 'Unmute footsteps' : 'Mute footsteps'}
          aria-label={muted ? 'Unmute footsteps' : 'Mute footsteps'}
          aria-pressed={muted}
        >
          {muted ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4V5Z" />
              <path d="m22 9-6 6M16 9l6 6" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4V5Z" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12" />
            </svg>
          )}
        </button>

        <button
          ref={bookBtnRef}
          type="button"
          className="icon-fab accent"
          onClick={onBookVisit}
          title="Book a Visit"
          aria-label="Book a Visit"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
            <path d="M8 3v4M16 3v4M3.5 10h17" />
          </svg>
        </button>
      </div>
    </header>
  );
}
