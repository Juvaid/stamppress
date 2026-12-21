import React, { useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, Droplets, Layers, Scissors, Trash2, Upload, X } from 'lucide-react';
import ColorPicker from './ColorPicker.jsx';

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
        incoming.push({ id: `${Date.now()}-${Math.random()}`, name: f.name, bytes: buf, pages: doc.getPageCount() });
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
            <div className="layer-list">
              {files.map((f, idx) => (
                <div key={f.id} className="layer-row">
                  <span className="layer-row-label">{f.name} ({f.pages}p)</span>
                  <button type="button" className="icon-btn-xs" onClick={() => move(idx, -1)} disabled={idx === 0}><ArrowUp size={12} /></button>
                  <button type="button" className="icon-btn-xs" onClick={() => move(idx, 1)} disabled={idx === files.length - 1}><ArrowDown size={12} /></button>
                  <button type="button" className="icon-btn-xs danger" onClick={() => setFiles((p) => p.filter((x) => x.id !== f.id))}><Trash2 size={12} /></button>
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
  };

  const selectedIndices = pdf ? parsePageRange(range, pdf.count) : [];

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
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title-icon"><Scissors size={16} /> Split / Extract Pages</h3>
          <button type="button" className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ''; }} />

        <div className="qt-body">
          {!pdf ? (
            <button type="button" className="upload-dropzone checker-drop" onClick={() => inputRef.current?.click()}>
              <Upload size={20} />
              <span>Choose a PDF to extract pages from</span>
            </button>
          ) : (
            <>
              <div className="checker-file-bar">
                <div>
                  <strong>{pdf.name}</strong>
                  <span className="checker-file-meta">{pdf.count} pages total</span>
                </div>
                <button type="button" className="btn btn-outline btn-xs" onClick={() => inputRef.current?.click()}>Change</button>
              </div>

              <label className="field-col">
                <span>Pages to keep (e.g. 1, 3-5)</span>
                <input type="text" className="input-sm" value={range} onChange={(e) => setRange(e.target.value)} />
              </label>

              <p className="hint-text">
                {selectedIndices.length > 0
                  ? `Will extract ${selectedIndices.length} page${selectedIndices.length === 1 ? '' : 's'}: ${selectedIndices.map((i) => i + 1).join(', ')}`
                  : 'Enter valid page numbers between 1 and ' + pdf.count}
              </p>
            </>
          )}

          <div className="btn-row">
            <button type="button" className="btn btn-outline btn-sm flex-1" onClick={onClose}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm flex-1" disabled={!pdf || selectedIndices.length === 0 || busy} onClick={runSplit}>
              <Download size={14} /> {busy ? 'Extracting…' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WatermarkPdfModal({ onClose }) {
  const [pdf, setPdf] = useState(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [color, setColor] = useState('#2563eb');
  const [opacity, setOpacity] = useState(0.22);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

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

      doc.getPages().forEach((page) => {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) * 0.1;
        const tw = font.widthOfTextAtSize(label, fontSize);
        const rad = (32 * Math.PI) / 180;
        page.drawText(label, {
          x: width / 2 - (tw / 2) * Math.cos(rad),
          y: height / 2 - (tw / 2) * Math.sin(rad),
          size: fontSize,
          font,
          color: col,
          opacity,
          rotate: degrees(32),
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
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title-icon"><Droplets size={16} /> Watermark All Pages</h3>
          <button type="button" className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>

        <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ''; }} />

        <div className="qt-body">
          {!pdf ? (
            <button type="button" className="upload-dropzone checker-drop" onClick={() => inputRef.current?.click()}>
              <Upload size={20} />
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
            <input type="range" min="0.08" max="0.6" step="0.02" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
            <span className="mono-val">{Math.round(opacity * 100)}%</span>
          </label>

          <div className="btn-row">
            <button type="button" className="btn btn-outline btn-sm flex-1" onClick={onClose}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm flex-1" disabled={!pdf || !text.trim() || busy} onClick={runWatermark}>
              <Download size={14} /> {busy ? 'Applying…' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
