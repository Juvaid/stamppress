import React, { useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { AlertTriangle, CheckCircle2, Copy, FileSearch, ShieldCheck, Upload, X } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatPdfDate(d) {
  if (!d) return '—';
  try {
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

async function computeSha256(arrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function classifyPageSize(w, h) {
  const min = Math.min(w, h);
  const max = Math.max(w, h);
  if (Math.abs(min - 595.28) < 6 && Math.abs(max - 841.89) < 6) return 'A4';
  if (Math.abs(min - 612) < 6 && Math.abs(max - 792) < 6) return 'US Letter';
  if (Math.abs(min - 612) < 6 && Math.abs(max - 1008) < 6) return 'US Legal';
  return `${Math.round(w)}×${Math.round(h)} pt`;
}

export default function PdfChecker({ onClose, onOpenInEditor }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [lastFile, setLastFile] = useState(null);
  const fileRef = useRef(null);

  const inspectFile = async (file) => {
    if (!file) return;
    setError(null);
    setReport(null);
    setCopied(false);

    try {
      const buf = await file.arrayBuffer();
      const sha256 = await computeSha256(buf);
      const rawText = new TextDecoder('latin1').decode(buf.slice(0, Math.min(buf.byteLength, 250000)));
      const eofCount = (rawText.match(/%%EOF/g) || []).length;
      const hasSigByteRange = /\/ByteRange\s*\[/.test(rawText);

      let doc;
      let isEncrypted = false;
      try {
        doc = await PDFDocument.load(buf);
      } catch (loadErr) {
        if (/encrypt/i.test(String(loadErr))) {
          isEncrypted = true;
        } else {
          throw loadErr;
        }
      }

      if (isEncrypted) {
        setLastFile(file);
        setReport({
          name: file.name,
          size: file.size,
          sha256,
          encrypted: true,
          signals: [
            { level: 'warn', text: 'PDF is password-protected / encrypted — metadata and pages cannot be inspected locally.' },
          ],
        });
        return;
      }

      const pages = doc.getPages();
      const pageSizes = pages.map((p) => {
        const { width, height } = p.getSize();
        return classifyPageSize(width, height);
      });
      const uniqueSizes = [...new Set(pageSizes)];
      const formFields = doc.getForm ? doc.getForm().getFields().length : 0;

      const title = doc.getTitle() || '—';
      const author = doc.getAuthor() || '—';
      const creator = doc.getCreator() || '—';
      const producer = doc.getProducer() || '—';
      const createdAt = doc.getCreationDate();
      const modifiedAt = doc.getModificationDate();

      const signals = [];
      if (hasSigByteRange) {
        signals.push({ level: 'ok', text: 'Contains a digital signature dictionary (/ByteRange detected).' });
      }
      if (eofCount > 1) {
        signals.push({ level: 'warn', text: `Incremental updates detected (${eofCount} %%EOF markers) — file was modified after initial save.` });
      }
      if (createdAt && modifiedAt && modifiedAt.getTime() - createdAt.getTime() > 60_000) {
        signals.push({ level: 'warn', text: 'Modification date is later than creation date.' });
      }
      if (uniqueSizes.length > 1) {
        signals.push({ level: 'warn', text: `Mixed page dimensions detected: ${uniqueSizes.join(', ')}.` });
      }
      if (formFields > 0) {
        signals.push({ level: 'ok', text: `Contains ${formFields} interactive AcroForm field${formFields === 1 ? '' : 's'}.` });
      }
      if (signals.length === 0) {
        signals.push({ level: 'ok', text: 'No incremental-edit, mixed-page, or structural anomalies flagged.' });
      }

      setLastFile(file);
      setReport({
        name: file.name,
        size: file.size,
        sha256,
        encrypted: false,
        pageCount: pages.length,
        pageSummary: uniqueSizes.join(', '),
        formFields,
        eofCount: Math.max(1, eofCount),
        title,
        author,
        creator,
        producer,
        createdAt: formatPdfDate(createdAt),
        modifiedAt: formatPdfDate(modifiedAt),
        signals,
      });
    } catch (err) {
      console.error(err);
      setError('Could not read this file as a valid PDF.');
    }
  };

  const copyHash = () => {
    if (!report?.sha256) return;
    navigator.clipboard?.writeText(report.sha256);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="modal-title-icon">
            <FileSearch size={17} /> PDF Checker &amp; Fingerprint
          </h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => {
            inspectFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {!report && (
          <button type="button" className="upload-dropzone checker-drop" onClick={() => fileRef.current?.click()}>
            <Upload size={22} />
            <span>Select a PDF to inspect locally</span>
            <span className="hint-text">Computes SHA-256 fingerprint, metadata, form fields, and edit signals.</span>
          </button>
        )}

        {error && <div className="checker-error">{error}</div>}

        {report && (
          <div className="checker-report">
            <div className="checker-file-bar">
              <div>
                <strong>{report.name}</strong>
                <span className="checker-file-meta">
                  {formatBytes(report.size)}
                  {!report.encrypted && ` • ${report.pageCount} page${report.pageCount === 1 ? '' : 's'} • ${report.pageSummary}`}
                </span>
              </div>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => fileRef.current?.click()}>
                Check another
              </button>
            </div>

            <div className="checker-hash-box">
              <div className="checker-hash-head">
                <span>
                  <ShieldCheck size={12} /> SHA-256 Fingerprint
                </span>
                <button type="button" className="btn btn-ghost btn-xs" onClick={copyHash}>
                  <Copy size={11} /> {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <code>{report.sha256}</code>
            </div>

            <div className="checker-signals">
              {report.signals.map((sig, i) => (
                <div key={i} className={`checker-signal ${sig.level}`}>
                  {sig.level === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  <span>{sig.text}</span>
                </div>
              ))}
            </div>

            {!report.encrypted && (
              <div className="checker-meta-grid">
                <div><span>Title</span><strong>{report.title}</strong></div>
                <div><span>Author</span><strong>{report.author}</strong></div>
                <div><span>Creator</span><strong>{report.creator}</strong></div>
                <div><span>Producer</span><strong>{report.producer}</strong></div>
                <div><span>Created</span><strong>{report.createdAt}</strong></div>
                <div><span>Modified</span><strong>{report.modifiedAt}</strong></div>
                <div><span>Form Fields</span><strong>{report.formFields}</strong></div>
                <div><span>EOF Markers</span><strong>{report.eofCount}</strong></div>
              </div>
            )}

            <div className="btn-row">
              <button type="button" className="btn btn-outline btn-sm flex-1" onClick={onClose}>
                Close
              </button>
              {lastFile && !report.encrypted && onOpenInEditor && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm flex-1"
                  onClick={() => {
                    onOpenInEditor(lastFile);
                    onClose();
                  }}
                >
                  Open in Editor
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
