export function ControlsDock({
  viewpoints,
  activeView,
  onSelectView,
  presets,
  activePreset,
  onSelectPreset,
}) {
  return (
    <nav className="dock-wrap" aria-label="Camera views and lighting">
      <div className="controls-dock">
        <div className="dock-group" role="group" aria-label="Camera viewpoints">
          {viewpoints.map((vp) => {
            const active = vp.id === activeView;
            return (
              <button
                key={vp.id}
                type="button"
                className={`dock-btn${active ? ' active' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectView(vp.id)}
              >
                {vp.label}
              </button>
            );
          })}
        </div>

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
