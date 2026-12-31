import { useEffect, useRef, useState } from 'react';
import { VISIT_TIME_SLOTS } from '../config/propertyData.js';

const VISITS_KEY = 'aura_villa_visits_v1';

function saveVisitRequest(entry) {
  try {
    const raw = localStorage.getItem(VISITS_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(prev) ? prev : [];
    list.unshift(entry);
    localStorage.setItem(VISITS_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function VisitDrawer({ open, propertyName, onClose, returnFocusRef }) {
  const nameInputRef = useRef(null);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [slot, setSlot] = useState(VISIT_TIME_SLOTS[2]);
  const [submitted, setSubmitted] = useState(null);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    setFormError('');
    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      returnFocusRef?.current?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (cleanContact.length < 5) {
      setFormError('Please enter a valid phone number or email.');
      return;
    }

    const entry = {
      id: `${Date.now()}`,
      property: propertyName,
      name: cleanName,
      contact: cleanContact,
      slot,
      createdAt: new Date().toISOString(),
    };
    saveVisitRequest(entry);
    setSubmitted(entry);
    setFormError('');
  }

  function handleReset() {
    setSubmitted(null);
    setName('');
    setContact('');
    setSlot(VISIT_TIME_SLOTS[2]);
    window.setTimeout(() => nameInputRef.current?.focus(), 40);
  }

  if (!open) return null;

  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside
        className="visit-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <h2 id="drawer-title" className="drawer-title">
              Schedule a private visit
            </h2>
            <p className="drawer-sub">{propertyName}</p>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close inquiry drawer"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {submitted ? (
          <div className="drawer-confirm">
            <p className="confirm-title">Visit request saved</p>
            <p className="confirm-copy">
              Thank you, {submitted.name}. Your preferred window ({submitted.slot}) is saved with{' '}
              {submitted.contact}.
            </p>
            <p className="confirm-note">
              Saved locally in this browser — connect a backend or CRM endpoint when ready for live
              callbacks.
            </p>
            <div className="drawer-actions">
              <button type="button" className="submit-btn" onClick={onClose}>
                Back to 3D view
              </button>
              <button type="button" className="ghost-btn" onClick={handleReset}>
                New inquiry
              </button>
            </div>
          </div>
        ) : (
          <form className="visit-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>Full Name</span>
              <input
                ref={nameInputRef}
                type="text"
                autoComplete="name"
                maxLength={60}
                placeholder="Aarav Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Phone or Email</span>
              <input
                type="text"
                autoComplete="tel"
                maxLength={80}
                placeholder="+91 98XXX XXXXX or name@example.com"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </label>

            <fieldset className="field slot-fieldset">
              <legend>Preferred Time</legend>
              <div className="slot-grid">
                {VISIT_TIME_SLOTS.map((item) => {
                  const selected = slot === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      className={`slot-btn${selected ? ' selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => setSlot(item)}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {formError ? (
              <p className="form-error" role="alert">
                {formError}
              </p>
            ) : null}

            <button type="submit" className="submit-btn">
              Request Visit
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
