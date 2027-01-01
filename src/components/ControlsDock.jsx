const MOOD_ICONS = {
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

export function ControlsDock({
  presets,
  activePreset,
  onSelectPreset,
  onToggleWalk,
  tourActive,
  onToggleTour,
}) {
  return (
    <nav className="mini-spectate-bar" aria-label="Spectate controls">
      <button
        type="button"
        className="mini-icon-btn accent"
        onClick={onToggleWalk}
        title="Walk Mode"
        aria-label="Walk Mode"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="13" cy="5" r="2" />
          <path d="m10 21 1.6-6.2L9.5 12l2.5-3 3.2 2.4L18 12" />
          <path d="m15 21-1.5-5" />
        </svg>
      </button>

      <button
        type="button"
        className={`mini-icon-btn${tourActive ? ' active' : ''}`}
        onClick={onToggleTour}
        title={tourActive ? 'Pause Tour' : 'Guided Tour'}
        aria-label={tourActive ? 'Pause Tour' : 'Guided Tour'}
        aria-pressed={tourActive}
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

      <span className="mini-bar-sep" aria-hidden="true" />

      {presets.map((preset) => (
        <button
          key={preset.id}
          type="button"
          className={`mini-icon-btn${preset.id === activePreset ? ' active' : ''}`}
          onClick={() => onSelectPreset(preset.id)}
          title={preset.label}
          aria-label={preset.label}
          aria-pressed={preset.id === activePreset}
        >
          {MOOD_ICONS[preset.id]}
        </button>
      ))}
    </nav>
  );
}
