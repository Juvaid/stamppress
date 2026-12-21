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
 * Generates a starter PDF document (blank or crisp ready-to-stamp template).
 */
export async function createTemplatePdf(templateId = 'letterhead') {
  const pdfDoc = await PDFDocument.create();
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);

  const { width, height } = templateId === 'letter' ? PAGE_SIZES.LETTER : PAGE_SIZES.A4;
  const page = pdfDoc.addPage([width, height]);

  if (templateId === 'blank-a4' || templateId === 'letter') {
    return await pdfDoc.save();
  }

  if (templateId === 'invoice') {
    // Top accent bar
    page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: rgb(0.78, 0.12, 0.12) });

    page.drawText('INVOICE', { x: 48, y: height - 72, size: 28, font: helveticaBold, color: rgb(0.07, 0.09, 0.15) });
    page.drawText('#INV-2026-0142', { x: 48, y: height - 92, size: 11, font: helvetica, color: rgb(0.4, 0.45, 0.53) });

    page.drawText('Issued: 21 Dec 2026', { x: width - 190, y: height - 64, size: 10, font: helvetica, color: rgb(0.25, 0.3, 0.38) });
    page.drawText('Due: 05 Jan 2027', { x: width - 190, y: height - 80, size: 10, font: helveticaBold, color: rgb(0.07, 0.09, 0.15) });

    page.drawLine({ start: { x: 48, y: height - 118 }, end: { x: width - 48, y: height - 118 }, thickness: 1, color: rgb(0.88, 0.9, 0.93) });

    page.drawText('BILLED TO', { x: 48, y: height - 148, size: 8.5, font: helveticaBold, color: rgb(0.45, 0.5, 0.58) });
    page.drawText('Client Company Name', { x: 48, y: height - 166, size: 12, font: helveticaBold, color: rgb(0.07, 0.09, 0.15) });
    page.drawText('123 Business Park, Sector 4', { x: 48, y: height - 182, size: 10, font: helvetica, color: rgb(0.35, 0.4, 0.48) });

    // Table header
    const tableY = height - 245;
    page.drawRectangle({ x: 48, y: tableY - 8, width: width - 96, height: 28, color: rgb(0.95, 0.96, 0.98) });
    page.drawText('DESCRIPTION', { x: 60, y: tableY + 2, size: 8.5, font: helveticaBold, color: rgb(0.3, 0.35, 0.42) });
    page.drawText('QTY', { x: width - 210, y: tableY + 2, size: 8.5, font: helveticaBold, color: rgb(0.3, 0.35, 0.42) });
    page.drawText('AMOUNT', { x: width - 120, y: tableY + 2, size: 8.5, font: helveticaBold, color: rgb(0.3, 0.35, 0.42) });

    const rows = [
      ['Design & Brand Identity Package', '1', '$2,400.00'],
      ['Production File Preparation', '2', '$600.00'],
      ['Custom Stamp & Asset Delivery', '1', '$350.00'],
    ];

    rows.forEach((row, idx) => {
      const y = tableY - 38 - idx * 34;
      page.drawText(row[0], { x: 60, y, size: 10.5, font: helvetica, color: rgb(0.15, 0.18, 0.24) });
      page.drawText(row[1], { x: width - 205, y, size: 10.5, font: helvetica, color: rgb(0.15, 0.18, 0.24) });
      page.drawText(row[2], { x: width - 120, y, size: 10.5, font: helveticaBold, color: rgb(0.07, 0.09, 0.15) });
      page.drawLine({ start: { x: 48, y: y - 14 }, end: { x: width - 48, y: y - 14 }, thickness: 0.75, color: rgb(0.92, 0.93, 0.95) });
    });

    const totalY = tableY - 170;
    page.drawText('TOTAL DUE', { x: width - 230, y: totalY, size: 10, font: helveticaBold, color: rgb(0.4, 0.45, 0.53) });
    page.drawText('$3,350.00', { x: width - 135, y: totalY - 2, size: 16, font: helveticaBold, color: rgb(0.07, 0.09, 0.15) });

    page.drawText('Authorized Signature & Stamp', { x: 48, y: 120, size: 9, font: helveticaBold, color: rgb(0.45, 0.5, 0.58) });
    page.drawLine({ start: { x: 48, y: 135 }, end: { x: 240, y: 135 }, thickness: 1, color: rgb(0.75, 0.78, 0.82) });
    return await pdfDoc.save();
  }

  if (templateId === 'certificate') {
    page.drawRectangle({ x: 28, y: 28, width: width - 56, height: height - 56, borderColor: rgb(0.12, 0.23, 0.54), borderWidth: 3 });
    page.drawRectangle({ x: 38, y: 38, width: width - 76, height: height - 76, borderColor: rgb(0.75, 0.55, 0.2), borderWidth: 1 });

    const title = 'CERTIFICATE OF APPROVAL';
    const tw = timesBold.widthOfTextAtSize(title, 26);
    page.drawText(title, { x: (width - tw) / 2, y: height - 180, size: 26, font: timesBold, color: rgb(0.12, 0.23, 0.54) });

    const sub = 'This document certifies that the accompanying work has been reviewed and approved.';
    const sw = times.widthOfTextAtSize(sub, 12.5);
    page.drawText(sub, { x: (width - sw) / 2, y: height - 240, size: 12.5, font: times, color: rgb(0.3, 0.34, 0.4) });

    page.drawLine({ start: { x: 110, y: height - 340 }, end: { x: width - 110, y: height - 340 }, thickness: 1, color: rgb(0.7, 0.74, 0.8) });
    const rec = 'Recipient / Project Name';
    const rw = times.widthOfTextAtSize(rec, 11);
    page.drawText(rec, { x: (width - rw) / 2, y: height - 360, size: 11, font: times, color: rgb(0.5, 0.54, 0.6) });

    page.drawLine({ start: { x: 80, y: 150 }, end: { x: 230, y: 150 }, thickness: 1, color: rgb(0.6, 0.64, 0.7) });
    page.drawText('Authorized Signature', { x: 100, y: 132, size: 10, font: helvetica, color: rgb(0.4, 0.44, 0.5) });

    page.drawLine({ start: { x: width - 230, y: 150 }, end: { x: width - 80, y: 150 }, thickness: 1, color: rgb(0.6, 0.64, 0.7) });
    page.drawText('Date & Official Seal', { x: width - 205, y: 132, size: 10, font: helvetica, color: rgb(0.4, 0.44, 0.5) });
    return await pdfDoc.save();
  }

  // Default: Clean Letterhead ready to stamp
  page.drawRectangle({ x: 0, y: height - 6, width, height: 6, color: rgb(0.07, 0.09, 0.15) });
  page.drawText('DOCUMENT TITLE', { x: 56, y: height - 76, size: 22, font: helveticaBold, color: rgb(0.07, 0.09, 0.15) });
  page.drawText('Ready for custom stamps, images, logos, and signatures.', {
    x: 56,
    y: height - 98,
    size: 11,
    font: helvetica,
    color: rgb(0.42, 0.46, 0.52),
  });
  page.drawLine({ start: { x: 56, y: height - 118 }, end: { x: width - 56, y: height - 118 }, thickness: 1, color: rgb(0.88, 0.9, 0.92) });

  page.drawText('Drop any PDF, image, or custom stamp right onto this sheet.', {
    x: 56,
    y: height - 165,
    size: 11.5,
    font: helvetica,
    color: rgb(0.24, 0.28, 0.34),
  });

  // Subtle dashed placeholder area for stamp/signature
  page.drawRectangle({
    x: 56,
    y: 90,
    width: 210,
    height: 90,
    borderColor: rgb(0.82, 0.85, 0.89),
    borderWidth: 1,
    borderDashArray: [4, 4],
  });
  page.drawText('Signature / Stamp Area', {
    x: 98,
    y: 132,
    size: 9.5,
    font: helvetica,
    color: rgb(0.6, 0.64, 0.7),
  });

  return await pdfDoc.save();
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
 */
export async function renderPdfPageToCanvas(pdfBytes, pageIndex, canvas, scale = 1.5) {
  const dataCopy = new Uint8Array(pdfBytes);
  const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale });

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  await pdf.destroy();
  return { width: viewport.width, height: viewport.height };
}

/**
 * Renders a single PDF page to a small thumbnail data URL.
 */
export async function renderAllThumbnails(pdfBytes, thumbScale = 0.25) {
  const dataCopy = new Uint8Array(pdfBytes);
  const loadingTask = pdfjsLib.getDocument({ data: dataCopy });
  const pdf = await loadingTask.promise;
  const thumbs = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: thumbScale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    thumbs.push(canvas.toDataURL('image/png'));
  }

  await pdf.destroy();
  return thumbs;
}

/**
 * Appends another PDF's pages onto basePdfBytes.
 */
export async function appendPdfBytes(basePdfBytes, extraPdfBytes) {
  const baseDoc = await PDFDocument.load(basePdfBytes);
  const extraDoc = await PDFDocument.load(extraPdfBytes);
  const copied = await baseDoc.copyPages(extraDoc, extraDoc.getPageIndices());
  copied.forEach((p) => baseDoc.addPage(p));
  return await baseDoc.save();
}

/**
 * Appends a blank page matching the previous page size (or A4).
 */
export async function appendBlankPage(pdfBytes, width = PAGE_SIZES.A4.width, height = PAGE_SIZES.A4.height) {
  const doc = await PDFDocument.load(pdfBytes);
  doc.addPage([width, height]);
  return await doc.save();
}

/**
 * Appends an image as a new PDF page fitted cleanly inside A4.
 */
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

/**
 * Rotates a page by deltaDeg (typically +90 or -90).
 */
export async function rotatePdfPage(pdfBytes, pageIndex, deltaDeg = 90) {
  const doc = await PDFDocument.load(pdfBytes);
  const page = doc.getPage(pageIndex);
  const current = page.getRotation().angle;
  page.setRotation(degrees((current + deltaDeg) % 360));
  return await doc.save();
}

/**
 * Rebuilds PDF with pages in newOrderIndices (supports reorder, duplicate, delete).
 */
export async function rebuildPdfPages(pdfBytes, orderIndices) {
  const src = await PDFDocument.load(pdfBytes);
  const dst = await PDFDocument.create();
  const copied = await dst.copyPages(src, orderIndices);
  copied.forEach((p) => dst.addPage(p));
  return await dst.save();
}

/**
 * Rasterizes any non-PNG/JPG data URL to PNG bytes using an offscreen canvas.
 */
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

/**
 * Flattens all overlay items (stamps, imported images, signatures, text)
 * onto the PDF pages accurately around each item's center point.
 *
 * Overlay coordinates are normalized (0..1) relative to page width & height:
 *   x: center X in 0..1 from left
 *   y: center Y in 0..1 from top
 *   width: fraction of page width (0..1)
 *   height: fraction of page height (0..1)
 *   rotation: clockwise degrees (CSS convention)
 */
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
    const cy = pageH - item.y * pageH; // flip Y from top-down to PDF bottom-up
    const angleDeg = -(item.rotation || 0); // PDF rotation is counter-clockwise
    const rad = (angleDeg * Math.PI) / 180;
    const opacity = item.opacity ?? 1;

    if (item.type === 'text') {
      const font = item.bold ? helveticaBold : helvetica;
      const fontSize = Math.max(8, (item.fontSizeRatio || 0.03) * pageW);
      const lines = (item.text || '').split('\n');
      const lineHeight = fontSize * 1.25;
      const totalH = lines.length * lineHeight;

      lines.forEach((line, idx) => {
        const lineW = font.widthOfTextAtSize(line, fontSize);
        // Offset relative to center of text block
        const localX = -lineW / 2;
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

      // Compute bottom-left corner so image rotates around (cx, cy)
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
