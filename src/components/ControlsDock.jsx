export function ControlsDock({
  viewpoints,
  activeView,
  onSelectView,
  presets,
  activePreset,
  onSelectPreset,
  walkMode,
  onToggleWalk,
}) {
  const exteriorViews = viewpoints.filter((vp) => vp.zone !== 'interior');
  const interiorViews = viewpoints.filter((vp) => vp.zone === 'interior');

  const renderViewBtn = (vp) => {
    const active = !walkMode && vp.id === activeView;
    return (
      <button
        key={vp.id}
        type="button"
        className={`dock-btn${vp.zone === 'interior' ? ' interior-btn' : ''}${active ? ' active' : ''}`}
        aria-pressed={active}
        onClick={() => onSelectView(vp.id)}
      >
        {vp.label}
      </button>
    );
  };

  return (
    <nav className="dock-wrap" aria-label="Camera views and lighting">
      <div className="controls-dock">
        <div className="dock-group" role="group" aria-label="Exterior viewpoints">
          {exteriorViews.map(renderViewBtn)}
        </div>

        {interiorViews.length > 0 ? (
          <>
            <span className="dock-divider" aria-hidden="true" />
            <div className="dock-group" role="group" aria-label="Interior viewpoints">
              {interiorViews.map(renderViewBtn)}
            </div>
          </>
        ) : null}

        <span className="dock-divider" aria-hidden="true" />

        <button
          type="button"
          className={`dock-btn walk-btn${walkMode ? ' active' : ''}`}
          aria-pressed={walkMode}
          onClick={onToggleWalk}
        >
          {walkMode ? (
            <>
              Exit Walk <kbd className="dock-kbd">Esc</kbd>
            </>
          ) : (
            'Walk Mode'
          )}
        </button>

        <span className="dock-divider" aria-hidden="true" />

        <div className="dock-group" role="group" aria-label="Lighting moods">
          {presets.map((preset) => {
            const active = preset.id === activePreset;
            return (
              <button
                key={preset.id}
                type="button"
                className={`dock-btn mood-btn${active ? ' active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectPreset(preset.id)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
