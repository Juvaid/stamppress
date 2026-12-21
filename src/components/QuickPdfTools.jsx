import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { ArrowDown, ArrowUp, Check, Download, Droplets, Layers, Scissors, Trash2, Upload, X } from 'lucide-react';
import ColorPicker from './ColorPicker.jsx';
import { renderAllThumbnails, renderSinglePagePreview } from '../utils/pdfEngine.js';

function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function hexToRgb(hex) {
  const clean = (hex || '#64748b').replace('#', '');
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return rgb(0.39, 0.45, 0.55);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

function parsePageRange(input, maxPages) {
  const result = new Set();
  (input || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((part) => {
      if (part.includes('-')) {
        const [a, b] = part.split('-').map((n) => parseInt(n.trim(), 10));
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          const start = Math.max(1, Math.min(a, b));
          const end = Math.min(maxPages, Math.max(a, b));
          for (let i = start; i <= end; i++) result.add(i - 1);
        }
      } else {
        const n = parseInt(part, 10);
        if (!Number.isNaN(n) && n >= 1 && n <= maxPages) result.add(n - 1);
      }
    });
  return Array.from(result).sort((x, y) => x - y);
}

function indicesToRange(indices) {
  if (!indices.length) return '';
  const sorted = [...indices].sort((a, b) => a - b).map((i) => i + 1);
  const parts = [];
  let start = sorted[0];
  let end = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      parts.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  parts.push(start === end ? `${start}` : `${start}-${end}`);
  return parts.join(', ');
}

export function QuickMergeModal({ onClose }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [outName, setOutName] = useState('merged-document');
  const inputRef = useRef(null);

  const addFiles = async (fileList) => {
    const incoming = [];
    for (const f of Array.from(fileList || [])) {
      try {
        const buf = new Uint8Array(await f.arrayBuffer());
        const doc = await PDFDocument.load(buf);
        let thumb = null;
        try {
          thumb = await renderSinglePagePreview(buf, 0, 0.22);
        } catch {
          thumb = null;
        }
        incoming.push({
          id: `${Date.now()}-${Math.random()}`,
          name: f.name,
          bytes: buf,
          pages: doc.getPageCount(),
          thumb,
        });
      } catch {
        // Skip unreadable PDF
      }
    }
    setFiles((prev) => [...prev, ...incoming]);
  };

  const move = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const runMerge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    try {
      const out = await PDFDocument.create();
      for (const f of files) {
        const src = await PDFDocument.load(f.bytes);
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      downloadBytes(bytes, `${(outName || 'merged').replace(/\.pdf$/i, '')}.pdf`);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const totalPages = files.reduce((s, f) => s + f.pages, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title-icon"><Layers size={16} /> Quick Merge PDFs</h3>
          <button type="button" className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <input ref={inputRef} type="file" accept="application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />

        <div className="qt-body">
          <button type="button" className="upload-dropzone" onClick={() => inputRef.current?.click()}>
            <Upload size={18} />
            <span>Add PDF files to combine</span>
          </button>

          {files.length > 0 && (
            <div className="layer-list qt-merge-list">
              {files.map((f, idx) => (
                <div key={f.id} className="layer-row qt-merge-row">
                  <div className="qt-mini-thumb">
                    {f.thumb ? <img src={f.thumb} alt="" /> : <span>{idx + 1}</span>}
                  </div>
                  <div className="qt-merge-meta">
                    <span className="layer-row-label">{f.name}</span>
                    <span className="checker-file-meta">{f.pages} page{f.pages === 1 ? '' : 's'}</span>
                  </div>
                  <button type="button" className="icon-btn-xs" onClick={() => move(idx, -1)} disabled={idx === 0} title="Move up"><ArrowUp size={12} /></button>
                  <button type="button" className="icon-btn-xs" onClick={() => move(idx, 1)} disabled={idx === files.length - 1} title="Move down"><ArrowDown size={12} /></button>
                  <button type="button" className="icon-btn-xs danger" onClick={() => setFiles((p) => p.filter((x) => x.id !== f.id))} title="Remove"><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
          )}

          {files.length > 0 && (
            <label className="field-col">
              <span>Output file name</span>
              <div className="export-name-wrap">
                <input type="text" className="input-sm" value={outName} onChange={(e) => setOutName(e.target.value)} />
                <span className="doc-title-ext">.pdf</span>
              </div>
            </label>
          )}

          <div className="btn-row">
            <button type="button" className="btn btn-outline btn-sm flex-1" onClick={onClose}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm flex-1" disabled={files.length < 2 || busy} onClick={runMerge}>
              <Download size={14} /> {busy ? 'Merging…' : `Merge ${totalPages} Pages`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SplitPdfModal({ onClose }) {
  const [pdf, setPdf] = useState(null);
  const [thumbs, setThumbs] = useState([]);
  const [range, setRange] = useState('1');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const loadFile = async (file) => {
    if (!file) return;
    const buf = new Uint8Array(await file.arrayBuffer());
    const doc = await PDFDocument.load(buf);
    const count = doc.getPageCount();
    setPdf({ name: file.name, bytes: buf, count });
    setRange(count > 1 ? `1-${count}` : '1');
    setThumbs([]);
    renderAllThumbnails(buf, 0.24).then(setThumbs).catch(() => {});
  };

  const selectedIndices = pdf ? parsePageRange(range, pdf.count) : [];
  const selectedSet = new Set(selectedIndices);

  const togglePage = (idx) => {
    if (!pdf) return;
    const next = new Set(selectedIndices);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setRange(indicesToRange(Array.from(next)));
  };

  const runSplit = async () => {
    if (!pdf || selectedIndices.length === 0) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(pdf.bytes);
      const dst = await PDFDocument.create();
      const copied = await dst.copyPages(src, selectedIndices);
      copied.forEach((p) => dst.addPage(p));
      const out = await dst.save();
      downloadBytes(out, `${pdf.name.replace(/\.pdf$/i, '')}-pages.pdf`);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title-icon"><Scissors size={16} /> Split / Extract Pages</h3>
          <button type="button" className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ''; }} />

        <div className="qt-body">
          {!pdf ? (
            <button type="button" className="upload-dropzone checker-drop" onClick={() => inputRef.current?.click()}>
              <Upload size={20} />
              <span>Choose a PDF to preview and extract pages</span>
            </button>
          ) : (
            <>
              <div className="checker-file-bar">
                <div>
                  <strong>{pdf.name}</strong>
                  <span className="checker-file-meta">{pdf.count} pages total • Click pages below to toggle</span>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => setRange(`1-${pdf.count}`)}>All</button>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => setRange('')}>Clear</button>
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => inputRef.current?.click()}>Change</button>
                </div>
              </div>

              <div className="qt-split-grid">
                {Array.from({ length: pdf.count }, (_, idx) => {
                  const isSel = selectedSet.has(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`qt-page-card ${isSel ? 'selected' : ''}`}
                      onClick={() => togglePage(idx)}
                    >
                      <div className="qt-page-thumb">
                        {thumbs[idx] ? <img src={thumbs[idx]} alt={`Page ${idx + 1}`} /> : <span>P{idx + 1}</span>}
                        {isSel && <span className="qt-check-badge"><Check size={11} /></span>}
                      </div>
                      <span className="qt-page-num">Page {idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              <label className="field-col">
                <span>Selected range (e.g. 1, 3-5)</span>
                <input type="text" className="input-sm" value={range} onChange={(e) => setRange(e.target.value)} />
              </label>
            </>
          )}

          <div className="btn-row">
            <button type="button" className="btn btn-outline btn-sm flex-1" onClick={onClose}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm flex-1" disabled={!pdf || selectedIndices.length === 0 || busy} onClick={runSplit}>
              <Download size={14} /> {busy ? 'Extracting…' : `Download ${selectedIndices.length || ''} Page${selectedIndices.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WatermarkPdfModal({ onClose }) {
  const [pdf, setPdf] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [color, setColor] = useState('#2563eb');
  const [opacity, setOpacity] = useState(0.24);
  const [angle, setAngle] = useState(32);
  const [sizePct, setSizePct] = useState(11);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    setPreviewError(null);
    setPreviewUrl(null);
    renderSinglePagePreview(pdf.bytes, 0, 0.75)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch((err) => {
        if (!cancelled) setPreviewError(String(err?.message || 'Could not render preview'));
      });
    return () => {
      cancelled = true;
    };
  }, [pdf]);

  const loadFile = async (file) => {
    if (!file) return;
    const buf = new Uint8Array(await file.arrayBuffer());
    const doc = await PDFDocument.load(buf);
    setPdf({ name: file.name, bytes: buf, count: doc.getPageCount() });
  };

  const runWatermark = async () => {
    if (!pdf || !text.trim()) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(pdf.bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const col = hexToRgb(color);
      const label = text.trim().toUpperCase();
      const rad = (angle * Math.PI) / 180;

      doc.getPages().forEach((page) => {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) * (sizePct / 100);
        const tw = font.widthOfTextAtSize(label, fontSize);
        const cx = width / 2;
        const cy = height / 2;
        const offsetX = (-tw / 2) * Math.cos(rad) + (fontSize / 3) * Math.sin(rad);
        const offsetY = (-tw / 2) * Math.sin(rad) - (fontSize / 3) * Math.cos(rad);
        page.drawText(label, {
          x: cx + offsetX,
          y: cy + offsetY,
          size: fontSize,
          font,
          color: col,
          opacity,
          rotate: degrees(angle),
        });
      });

      const out = await doc.save();
      downloadBytes(out, `${pdf.name.replace(/\.pdf$/i, '')}-watermarked.pdf`);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title-icon"><Droplets size={16} /> Watermark All Pages</h3>
          <button type="button" className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ''; }} />

        <div className="qt-split-layout">
          {/* Left: Live Preview */}
          <div className="qt-wm-preview-wrap">
            <div className="qt-wm-sheet">
              {previewUrl ? (
                <img src={previewUrl} alt="Page 1 preview" className="qt-wm-base" />
              ) : (
                <div className="qt-wm-placeholder">
                  {previewError
                    ? `Preview error: ${previewError}`
                    : pdf
                      ? 'Rendering preview…'
                      : 'Sample Page Preview'}
                </div>
              )}
              <div
                className="qt-wm-overlay"
                style={{
                  color,
                  opacity,
                  transform: `translate(-50%, -50%) rotate(${-angle}deg)`,
                  fontSize: `${sizePct * 2.1}px`,
                }}
              >
                {(text || 'WATERMARK').toUpperCase()}
              </div>
            </div>
            <span className="qt-preview-caption">Live preview{pdf ? ` • Page 1 of ${pdf.count}` : ' (sample)'}</span>
          </div>

          {/* Right: Controls */}
          <div className="qt-body">
            {!pdf ? (
              <button type="button" className="upload-dropzone" onClick={() => inputRef.current?.click()}>
                <Upload size={18} />
                <span>Choose a PDF to watermark</span>
              </button>
            ) : (
              <div className="checker-file-bar">
                <div>
                  <strong>{pdf.name}</strong>
                  <span className="checker-file-meta">{pdf.count} page{pdf.count === 1 ? '' : 's'}</span>
                </div>
                <button type="button" className="btn btn-outline btn-xs" onClick={() => inputRef.current?.click()}>Change</button>
              </div>
            )}

            <label className="field-col">
              <span>Watermark text</span>
              <input type="text" className="input-sm" value={text} onChange={(e) => setText(e.target.value)} />
            </label>

            <div className="field-row">
              <span>Color</span>
              <ColorPicker value={color} onChange={setColor} />
            </div>

            <label className="slider-row">
              <span>Opacity</span>
              <input type="range" min="0.06" max="0.65" step="0.02" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
              <span className="mono-val">{Math.round(opacity * 100)}%</span>
            </label>

            <label className="slider-row">
              <span>Size</span>
              <input type="range" min="6" max="18" step="0.5" value={sizePct} onChange={(e) => setSizePct(Number(e.target.value))} />
              <span className="mono-val">{sizePct}%</span>
            </label>

            <label className="slider-row">
              <span>Angle</span>
              <input type="range" min="-45" max="45" step="1" value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
              <span className="mono-val">{angle}°</span>
            </label>

            <div className="btn-row" style={{ marginTop: 'auto' }}>
              <button type="button" className="btn btn-outline btn-sm flex-1" onClick={onClose}>Cancel</button>
              <button type="button" className="btn btn-primary btn-sm flex-1" disabled={!pdf || !text.trim() || busy} onClick={runWatermark}>
                <Download size={14} /> {busy ? 'Applying…' : 'Download PDF'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
