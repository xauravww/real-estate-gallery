export function PropertyHeader({ property, onBookVisit, bookBtnRef }) {
  return (
    <header className="hud-top">
      <section className="property-card" aria-label="Property summary">
        <div className="property-head">
          <h1 className="property-name">{property.name}</h1>
          <span className="property-price">{property.price}</span>
        </div>
        <p className="property-location">{property.location}</p>
        <dl className="property-specs">
          {property.specs.map((spec) => (
            <div key={spec.label} className="spec-item">
              <dt className="sr-only">{spec.label}</dt>
              <dd>{spec.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <button
        ref={bookBtnRef}
        type="button"
        className="visit-cta"
        onClick={onBookVisit}
      >
        Book a Visit
      </button>
    </header>
  );
}
