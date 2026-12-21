import React, { useEffect, useRef, useState } from 'react';
import { Pipette } from 'lucide-react';

const EXTRA_SWATCHES = [
  '#c81e1e', '#dc2626', '#ea580c', '#b45309', '#ca8a04', '#4d7c0f',
  '#166534', '#0f766e', '#0369a1', '#1e3a8a', '#4338ca', '#6b21a8',
  '#9d174d', '#111827', '#374151', '#6b7280',
];

function isValidHex(str) {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(str.trim());
}

function normalizeHex(str) {
  const s = str.trim();
  if (!s.startsWith('#')) return `#${s}`;
  return s;
}

export default function ColorPicker({ value, onChange, title = 'Custom color' }) {
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(value || '#c81e1e');
  const wrapRef = useRef(null);

  useEffect(() => {
    setHexDraft(value || '#c81e1e');
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleHexChange = (raw) => {
    const next = normalizeHex(raw);
    setHexDraft(next);
    if (isValidHex(next)) {
      onChange(next.toLowerCase());
    }
  };

  return (
    <div className="cp-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`cp-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title={title}
        aria-expanded={open}
      >
        <span className="cp-swatch" style={{ backgroundColor: value }} />
        <Pipette size={11} />
      </button>

      {open && (
        <div className="cp-popover" role="dialog" aria-label="Custom ink color">
          <div className="cp-grid">
            {EXTRA_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`cp-cell ${value?.toLowerCase() === hex ? 'active' : ''}`}
                style={{ backgroundColor: hex }}
                onClick={() => {
                  onChange(hex);
                  setHexDraft(hex);
                }}
                title={hex.toUpperCase()}
              />
            ))}
          </div>
          <div className="cp-hex-row">
            <span className="cp-preview-dot" style={{ backgroundColor: isValidHex(hexDraft) ? hexDraft : value }} />
            <input
              type="text"
              className="input-xs cp-hex-input"
              value={hexDraft}
              onChange={(e) => handleHexChange(e.target.value)}
              maxLength={7}
              placeholder="#c81e1e"
            />
          </div>
        </div>
      )}
    </div>
  );
}
