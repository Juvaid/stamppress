import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export const PAGE_SIZES = {
  A4: { width: 595.28, height: 841.89, label: 'A4' },
  LETTER: { width: 612, height: 792, label: 'US Letter' },
};

function hexToRgb(hex) {
  const clean = (hex || '#111827').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return rgb(0.07, 0.09, 0.15);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

/**
 * Generates clean template background geometry only.
 * All visible text is loaded as real editable overlays via getTemplateInitialOverlays().
 */
export async function createTemplatePdf(templateId = 'letterhead') {
  const pdfDoc = await PDFDocument.create();
  const { width, height } = templateId === 'letter' ? PAGE_SIZES.LETTER : PAGE_SIZES.A4;
  const page = pdfDoc.addPage([width, height]);

  if (templateId === 'blank-a4' || templateId === 'letter') {
    return await pdfDoc.save();
  }

  if (templateId === 'invoice') {
    // Cobalt top bar
    page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: rgb(0.15, 0.39, 0.92) });
    // Divider under header
    page.drawLine({ start: { x: 48, y: height - 118 }, end: { x: width - 48, y: height - 118 }, thickness: 1, color: rgb(0.88, 0.9, 0.94) });
    // Table header tint
    const tableY = height - 245;
    page.drawRectangle({ x: 48, y: tableY - 8, width: width - 96, height: 28, color: rgb(0.95, 0.97, 1) });
    // Row rules
    [0, 1, 2].forEach((idx) => {
      const y = tableY - 38 - idx * 34;
      page.drawLine({ start: { x: 48, y: y - 14 }, end: { x: width - 48, y: y - 14 }, thickness: 0.75, color: rgb(0.91, 0.93, 0.96) });
    });
    // Total divider
    page.drawLine({ start: { x: width - 250, y: tableY - 148 }, end: { x: width - 48, y: tableY - 148 }, thickness: 1.2, color: rgb(0.15, 0.39, 0.92) });
    // Signature line
    page.drawLine({ start: { x: 48, y: 135 }, end: { x: 240, y: 135 }, thickness: 1, color: rgb(0.76, 0.8, 0.86) });
    return await pdfDoc.save();
  }

  if (templateId === 'certificate') {
    page.drawRectangle({ x: 28, y: 28, width: width - 56, height: height - 56, borderColor: rgb(0.15, 0.39, 0.92), borderWidth: 3 });
    page.drawRectangle({ x: 38, y: 38, width: width - 76, height: height - 76, borderColor: rgb(0.58, 0.7, 0.95), borderWidth: 1 });
    page.drawLine({ start: { x: 110, y: height - 340 }, end: { x: width - 110, y: height - 340 }, thickness: 1, color: rgb(0.7, 0.75, 0.84) });
    page.drawLine({ start: { x: 80, y: 150 }, end: { x: 230, y: 150 }, thickness: 1, color: rgb(0.62, 0.68, 0.78) });
    page.drawLine({ start: { x: width - 230, y: 150 }, end: { x: width - 80, y: 150 }, thickness: 1, color: rgb(0.62, 0.68, 0.78) });
    return await pdfDoc.save();
  }

  // Default: Ready-to-Stamp Sheet (clean layout geometry)
  page.drawRectangle({ x: 0, y: height - 6, width, height: 6, color: rgb(0.15, 0.39, 0.92) });
  page.drawLine({ start: { x: 56, y: height - 118 }, end: { x: width - 56, y: height - 118 }, thickness: 1, color: rgb(0.88, 0.9, 0.94) });
  page.drawRectangle({
    x: 56,
    y: 90,
    width: 210,
    height: 90,
    borderColor: rgb(0.78, 0.82, 0.89),
    borderWidth: 1,
    borderDashArray: [4, 4],
  });

  return await pdfDoc.save();
}

/**
 * Returns real editable text overlays for built-in templates so users can
 * double-click and edit every heading, date, client name, line item, and price.
 */
export function getTemplateInitialOverlays(templateId) {
  const makeText = (id, text, x, y, width, fontSizeRatio, opts = {}) => ({
    id,
    type: 'text',
    label: text.split('\n')[0].slice(0, 22),
    text,
    color: opts.color || '#111827',
    bold: opts.bold ?? false,
    align: opts.align || 'left',
    fontSizeRatio,
    pageIndex: 0,
    x,
    y,
    width,
    height: 0.05,
    rotation: 0,
    opacity: 1,
    blendMode: 'normal',
  });

  if (templateId === 'invoice') {
    return [
      makeText('tpl-inv-title', 'INVOICE', 0.25, 0.075, 0.34, 0.044, { bold: true }),
      makeText('tpl-inv-num', '#INV-2026-0142', 0.25, 0.11, 0.34, 0.019, { color: '#64748b' }),
      makeText('tpl-inv-date', 'Issued: 21 Dec 2026\nDue: 05 Jan 2027', 0.78, 0.088, 0.28, 0.018, { align: 'right', color: '#334155' }),
      makeText('tpl-inv-bill-lbl', 'BILLED TO', 0.25, 0.172, 0.34, 0.015, { bold: true, color: '#64748b' }),
      makeText('tpl-inv-client', 'Client Company Name\n123 Business Park, Sector 4', 0.31, 0.21, 0.46, 0.02, { color: '#1e293b' }),
      makeText('tpl-inv-th1', 'DESCRIPTION', 0.26, 0.28, 0.32, 0.014, { bold: true, color: '#475569' }),
      makeText('tpl-inv-th2', 'QTY', 0.67, 0.28, 0.1, 0.014, { bold: true, color: '#475569', align: 'center' }),
      makeText('tpl-inv-th3', 'AMOUNT', 0.84, 0.28, 0.16, 0.014, { bold: true, color: '#475569', align: 'right' }),
      makeText('tpl-inv-r1a', 'Design & Brand Identity Package', 0.31, 0.328, 0.42, 0.018, { color: '#1e293b' }),
      makeText('tpl-inv-r1b', '1', 0.67, 0.328, 0.08, 0.018, { align: 'center', color: '#334155' }),
      makeText('tpl-inv-r1c', '$2,400.00', 0.84, 0.328, 0.16, 0.018, { align: 'right', bold: true }),
      makeText('tpl-inv-r2a', 'Production File Preparation', 0.31, 0.369, 0.42, 0.018, { color: '#1e293b' }),
      makeText('tpl-inv-r2b', '2', 0.67, 0.369, 0.08, 0.018, { align: 'center', color: '#334155' }),
      makeText('tpl-inv-r2c', '$600.00', 0.84, 0.369, 0.16, 0.018, { align: 'right', bold: true }),
      makeText('tpl-inv-r3a', 'Custom Stamp & Asset Delivery', 0.31, 0.409, 0.42, 0.018, { color: '#1e293b' }),
      makeText('tpl-inv-r3b', '1', 0.67, 0.409, 0.08, 0.018, { align: 'center', color: '#334155' }),
      makeText('tpl-inv-r3c', '$350.00', 0.84, 0.409, 0.16, 0.018, { align: 'right', bold: true }),
      makeText('tpl-inv-tot-lbl', 'TOTAL DUE', 0.66, 0.492, 0.18, 0.017, { bold: true, color: '#64748b', align: 'right' }),
      makeText('tpl-inv-tot-val', '$3,350.00', 0.84, 0.492, 0.18, 0.028, { bold: true, color: '#1d4ed8', align: 'right' }),
      makeText('tpl-inv-sig', 'Authorized Signature & Stamp', 0.24, 0.858, 0.32, 0.015, { bold: true, color: '#64748b' }),
    ];
  }

  if (templateId === 'certificate') {
    return [
      makeText('tpl-cert-title', 'CERTIFICATE OF APPROVAL', 0.5, 0.21, 0.78, 0.04, { bold: true, color: '#1e3a8a', align: 'center' }),
      makeText('tpl-cert-sub', 'This certifies that the work below has been reviewed and approved.', 0.5, 0.285, 0.72, 0.02, { color: '#475569', align: 'center' }),
      makeText('tpl-cert-name', 'Recipient or Project Name', 0.5, 0.382, 0.6, 0.028, { bold: true, color: '#0f172a', align: 'center' }),
      makeText('tpl-cert-note', 'Double-click any text to edit before stamping or signing.', 0.5, 0.43, 0.6, 0.017, { color: '#64748b', align: 'center' }),
      makeText('tpl-cert-sig', 'Authorized Signature', 0.26, 0.842, 0.28, 0.017, { color: '#475569', align: 'center' }),
      makeText('tpl-cert-date', 'Date & Official Seal', 0.74, 0.842, 0.28, 0.017, { color: '#475569', align: 'center' }),
    ];
  }

  if (templateId === 'letterhead') {
    return [
      makeText('tpl-lh-title', 'DOCUMENT TITLE', 0.38, 0.082, 0.58, 0.036, { bold: true }),
      makeText('tpl-lh-sub', 'Double-click any line to edit this text directly on the page.', 0.42, 0.116, 0.66, 0.018, { color: '#64748b' }),
      makeText('tpl-lh-body', 'Write your note, summary, or agreement here.\nThen drop your stamp, logo, or signature in the box below.', 0.45, 0.205, 0.72, 0.019, { color: '#334155' }),
      makeText('tpl-lh-box', 'Stamp or Signature', 0.27, 0.838, 0.28, 0.015, { color: '#94a3b8', align: 'center' }),
    ];
  }

  return [];
}

/**
 * Inspects a PDF byte array and returns page count + page point dimensions.
 */
export async function getPdfPageInfo(pdfBytes) {
  const doc = await PDFDocument.load(pdfBytes);
  const pages = doc.getPages().map((page) => {
    const { width, height } = page.getSize();
    const rot = Math.abs(page.getRotation().angle) % 180;
    return rot === 90 ? { width: height, height: width } : { width, height };
  });
  return { count: pages.length, pages };
}

/**
 * Renders a single PDF page to a canvas using pdfjs-dist.
 * Uses a safe slice copy so the caller's buffer is never detached by the worker,
 * and supports cancellation via AbortSignal-like { cancelled } flag.
 */
export async function renderPdfPageToCanvas(pdfBytes, pageIndex, canvas, scale = 1.5, token = null) {
  const dataCopy = new Uint8Array(pdfBytes.byteLength);
  dataCopy.set(pdfBytes);

  const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
  let pdf = null;
  let renderTask = null;

  try {
    pdf = await loadingTask.promise;
    if (token?.cancelled) return null;

    const safeIdx = Math.max(0, Math.min(pageIndex, pdf.numPages - 1));
    const page = await pdf.getPage(safeIdx + 1);
    if (token?.cancelled) return null;

    const viewport = page.getViewport({ scale });
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    renderTask = page.render({ canvasContext: ctx, viewport });
    await renderTask.promise;
    return { width: viewport.width, height: viewport.height };
  } catch (err) {
    if (err?.name === 'RenderingCancelledException' || token?.cancelled) {
      return null;
    }
    throw err;
  } finally {
    if (renderTask) {
      try { renderTask.cancel(); } catch { /* ignore */ }
    }
    if (pdf) {
      try { await pdf.destroy(); } catch { /* ignore */ }
    }
  }
}

/**
 * Renders ONLY one page to a PNG data URL (fast for Watermark & Merge previews).
 */
export async function renderSinglePagePreview(pdfBytes, pageIndex = 0, scale = 0.7) {
  const canvas = document.createElement('canvas');
  const res = await renderPdfPageToCanvas(pdfBytes, pageIndex, canvas, scale);
  if (!res) return null;
  return canvas.toDataURL('image/png');
}

/**
 * Renders all PDF pages to thumbnail data URLs using a single document parse.
 */
export async function renderAllThumbnails(pdfBytes, thumbScale = 0.25) {
  const dataCopy = new Uint8Array(pdfBytes.byteLength);
  dataCopy.set(pdfBytes);

  const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
  let pdf = null;
  try {
    pdf = await loadingTask.promise;
    const thumbs = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: thumbScale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      thumbs.push(canvas.toDataURL('image/png'));
    }
    return thumbs;
  } finally {
    if (pdf) {
      try { await pdf.destroy(); } catch { /* ignore */ }
    }
  }
}

export async function appendPdfBytes(basePdfBytes, extraPdfBytes) {
  const baseDoc = await PDFDocument.load(basePdfBytes);
  const extraDoc = await PDFDocument.load(extraPdfBytes);
  const copied = await baseDoc.copyPages(extraDoc, extraDoc.getPageIndices());
  copied.forEach((p) => baseDoc.addPage(p));
  return await baseDoc.save();
}

export async function appendBlankPage(pdfBytes, width = PAGE_SIZES.A4.width, height = PAGE_SIZES.A4.height) {
  const doc = await PDFDocument.load(pdfBytes);
  doc.addPage([width, height]);
  return await doc.save();
}

export async function appendImageAsPage(pdfBytes, dataUrl) {
  const doc = await PDFDocument.load(pdfBytes);
  const isPng = dataUrl.startsWith('data:image/png');
  const embedded = isPng ? await doc.embedPng(dataUrl) : await doc.embedJpg(dataUrl);

  const pageW = PAGE_SIZES.A4.width;
  const pageH = PAGE_SIZES.A4.height;
  const margin = 36;
  const availW = pageW - margin * 2;
  const availH = pageH - margin * 2;

  const ratio = Math.min(availW / embedded.width, availH / embedded.height, 1);
  const drawW = embedded.width * ratio;
  const drawH = embedded.height * ratio;

  const page = doc.addPage([pageW, pageH]);
  page.drawImage(embedded, {
    x: (pageW - drawW) / 2,
    y: (pageH - drawH) / 2,
    width: drawW,
    height: drawH,
  });

  return await doc.save();
}

export async function rotatePdfPage(pdfBytes, pageIndex, deltaDeg = 90) {
  const doc = await PDFDocument.load(pdfBytes);
  const page = doc.getPage(pageIndex);
  const current = page.getRotation().angle;
  page.setRotation(degrees((current + deltaDeg) % 360));
  return await doc.save();
}

export async function rebuildPdfPages(pdfBytes, orderIndices) {
  const src = await PDFDocument.load(pdfBytes);
  const dst = await PDFDocument.create();
  const copied = await dst.copyPages(src, orderIndices);
  copied.forEach((p) => dst.addPage(p));
  return await dst.save();
}

async function ensurePngDataUrl(dataUrl) {
  if (dataUrl.startsWith('data:image/png')) return dataUrl;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 400;
      c.height = img.naturalHeight || 200;
      c.getContext('2d').drawImage(img, 0, 0);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export async function exportMergedPdf(pdfBytes, overlays, options = {}) {
  const { onlyPageIndex = null } = options;
  const doc = await PDFDocument.load(pdfBytes);
  const pages = doc.getPages();
  const helvetica = await doc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const imageCache = new Map();

  for (const item of overlays) {
    if (onlyPageIndex !== null && item.pageIndex !== onlyPageIndex) continue;
    const page = pages[item.pageIndex];
    if (!page) continue;

    const { width: pageW, height: pageH } = page.getSize();
    const drawW = item.width * pageW;
    const drawH = item.height * pageH;
    const cx = item.x * pageW;
    const cy = pageH - item.y * pageH;
    const angleDeg = -(item.rotation || 0);
    const rad = (angleDeg * Math.PI) / 180;
    const opacity = item.opacity ?? 1;

    if (item.type === 'text') {
      const fontFamily = item.fontFamily || 'sans';
      let font = item.bold ? helveticaBold : helvetica;
      if (fontFamily === 'serif') {
        font = await doc.embedFont(item.bold ? StandardFonts.TimesRomanBold : item.italic ? StandardFonts.TimesRomanItalic : StandardFonts.TimesRoman);
      } else if (fontFamily === 'mono') {
        font = await doc.embedFont(item.bold ? StandardFonts.CourierBold : StandardFonts.Courier);
      } else if (item.italic) {
        font = await doc.embedFont(item.bold ? StandardFonts.HelveticaBoldOblique : StandardFonts.HelveticaOblique);
      }

      const fontSize = Math.max(7, (item.fontSizeRatio || 0.028) * pageW);
      const rawLines = (item.text || '').split('\n');
      const maxCharsWidth = Math.max(24, drawW - 8);
      // Word-wrap each paragraph to match the resized text box width
      const lines = [];
      rawLines.forEach((para) => {
        if (!para) {
          lines.push('');
          return;
        }
        const words = para.split(' ');
        let current = '';
        words.forEach((w) => {
          const test = current ? `${current} ${w}` : w;
          if (font.widthOfTextAtSize(test, fontSize) <= maxCharsWidth || !current) {
            current = test;
          } else {
            lines.push(current);
            current = w;
          }
        });
        if (current) lines.push(current);
      });

      const lineHeight = fontSize * (item.lineHeight || 1.28);
      const totalH = lines.length * lineHeight;
      const align = item.align || 'left';

      lines.forEach((line, idx) => {
        const lineW = font.widthOfTextAtSize(line, fontSize);
        let localX = -lineW / 2;
        if (align === 'left') localX = -drawW / 2 + 4;
        else if (align === 'right') localX = drawW / 2 - lineW - 4;
        const localY = totalH / 2 - (idx + 0.82) * lineHeight;
        const rotX = localX * Math.cos(rad) - localY * Math.sin(rad);
        const rotY = localX * Math.sin(rad) + localY * Math.cos(rad);

        page.drawText(line, {
          x: cx + rotX,
          y: cy + rotY,
          size: fontSize,
          font,
          color: hexToRgb(item.color || '#111827'),
          opacity,
          rotate: degrees(angleDeg),
        });
      });
    } else if (item.dataUrl) {
      let embedded = imageCache.get(item.dataUrl);
      if (!embedded) {
        const pngUrl = await ensurePngDataUrl(item.dataUrl);
        embedded = await doc.embedPng(pngUrl);
        imageCache.set(item.dataUrl, embedded);
      }

      const localX = -drawW / 2;
      const localY = -drawH / 2;
      const rotX = localX * Math.cos(rad) - localY * Math.sin(rad);
      const rotY = localX * Math.sin(rad) + localY * Math.cos(rad);

      page.drawImage(embedded, {
        x: cx + rotX,
        y: cy + rotY,
        width: drawW,
        height: drawH,
        opacity,
        rotate: degrees(angleDeg),
      });
    }
  }

  if (onlyPageIndex !== null && pages[onlyPageIndex]) {
    const singleDoc = await PDFDocument.create();
    const [copied] = await singleDoc.copyPages(doc, [onlyPageIndex]);
    singleDoc.addPage(copied);
    return await singleDoc.save();
  }

  return await doc.save();
}
