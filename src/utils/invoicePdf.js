import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'CAD', symbol: 'CA$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'INR', symbol: 'Rs. ' },
];

export function formatMoney(amount, currencyCode = 'USD') {
  const c = CURRENCIES.find((x) => x.code === currencyCode) || CURRENCIES[0];
  const n = Number(amount) || 0;
  return `${c.symbol}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function createDefaultInvoiceData() {
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  return {
    number: 'INV-2026-0142',
    issueDate: iso(today),
    dueDate: iso(due),
    currency: 'USD',
    fromName: 'Your Company Name',
    fromDetails: '450 Market Street\nToronto, ON • billing@company.com',
    toName: 'Client Company Name',
    toDetails: '123 Business Park, Suite 400\nOttawa, ON',
    items: [
      { id: 'li-1', description: 'Brand Identity & Design Package', qty: 1, rate: 2400 },
      { id: 'li-2', description: 'Production File Preparation', qty: 2, rate: 300 },
      { id: 'li-3', description: 'Custom Stamp & Asset Delivery', qty: 1, rate: 350 },
    ],
    taxPercent: 0,
    notes: 'Payment due within 14 days. Thank you for your business.',
  };
}

function formatReadableDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

export function calcInvoiceTotals(data) {
  const subtotal = (data.items || []).reduce((sum, row) => {
    const qty = Number(row.qty) || 0;
    const rate = Number(row.rate) || 0;
    return sum + qty * rate;
  }, 0);
  const taxPct = Math.max(0, Number(data.taxPercent) || 0);
  const tax = (subtotal * taxPct) / 100;
  return { subtotal, tax, total: subtotal + tax };
}

/**
 * Generates a crisp, perfectly aligned A4 invoice PDF from structured invoice data.
 * Designed so stamps, logos, and signatures can be overlaid right on top of it.
 */
export async function generateInvoicePdf(data) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.38, 0.44, 0.54);
  const line = rgb(0.88, 0.9, 0.94);
  const cobalt = rgb(0.15, 0.39, 0.92);

  // Top cobalt accent stripe
  page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: cobalt });

  // Title & Invoice Number
  page.drawText('INVOICE', { x: 48, y: height - 66, size: 26, font: bold, color: ink });
  page.drawText(`#${data.number || 'INV-001'}`, { x: 48, y: height - 85, size: 10.5, font, color: muted });

  // Right-side dates
  const drawRight = (txt, y, size, f, color) => {
    const tw = f.widthOfTextAtSize(txt, size);
    page.drawText(txt, { x: width - 48 - tw, y, size, font: f, color });
  };

  drawRight(`Issued: ${formatReadableDate(data.issueDate)}`, height - 58, 9.5, font, muted);
  drawRight(`Due: ${formatReadableDate(data.dueDate)}`, height - 74, 10, bold, ink);

  // Divider
  page.drawLine({ start: { x: 48, y: height - 108 }, end: { x: width - 48, y: height - 108 }, thickness: 1, color: line });

  // From & Bill To columns
  const partyY = height - 134;
  page.drawText('FROM', { x: 48, y: partyY, size: 8, font: bold, color: muted });
  page.drawText(data.fromName || 'Your Company', { x: 48, y: partyY - 17, size: 11, font: bold, color: ink });
  (data.fromDetails || '').split('\n').slice(0, 4).forEach((ln, i) => {
    page.drawText(ln, { x: 48, y: partyY - 33 - i * 13.5, size: 9.2, font, color: muted });
  });

  const col2X = width / 2 + 12;
  page.drawText('BILL TO', { x: col2X, y: partyY, size: 8, font: bold, color: muted });
  page.drawText(data.toName || 'Client Name', { x: col2X, y: partyY - 17, size: 11, font: bold, color: ink });
  (data.toDetails || '').split('\n').slice(0, 4).forEach((ln, i) => {
    page.drawText(ln, { x: col2X, y: partyY - 33 - i * 13.5, size: 9.2, font, color: muted });
  });

  // Table header
  const tableTop = height - 252;
  page.drawRectangle({ x: 48, y: tableTop - 8, width: width - 96, height: 26, color: rgb(0.95, 0.97, 1) });
  page.drawText('DESCRIPTION', { x: 58, y: tableTop + 1, size: 8, font: bold, color: rgb(0.28, 0.34, 0.44) });
  drawRight('QTY', tableTop + 1, 8, bold, rgb(0.28, 0.34, 0.44));
  // Override x for QTY and RATE headers
  page.drawRectangle({ x: width - 190, y: tableTop - 6, width: 140, height: 20, color: rgb(0.95, 0.97, 1) });
  const qtyX = width - 210;
  const rateX = width - 140;
  page.drawText('QTY', { x: qtyX, y: tableTop + 1, size: 8, font: bold, color: rgb(0.28, 0.34, 0.44) });
  page.drawText('RATE', { x: rateX, y: tableTop + 1, size: 8, font: bold, color: rgb(0.28, 0.34, 0.44) });
  drawRight('AMOUNT', tableTop + 1, 8, bold, rgb(0.28, 0.34, 0.44));

  // Line items
  let y = tableTop - 32;
  const items = data.items || [];
  items.slice(0, 12).forEach((item) => {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const lineAmt = qty * rate;

    const desc = (item.description || 'Item').slice(0, 56);
    page.drawText(desc, { x: 58, y, size: 9.8, font, color: ink });
    page.drawText(String(qty), { x: qtyX + 2, y, size: 9.5, font, color: muted });
    page.drawText(formatMoney(rate, data.currency), { x: rateX - 6, y, size: 9.5, font, color: muted });
    drawRight(formatMoney(lineAmt, data.currency), y, 9.8, bold, ink);

    page.drawLine({ start: { x: 48, y: y - 11 }, end: { x: width - 48, y: y - 11 }, thickness: 0.7, color: line });
    y -= 28;
  });

  // Totals block
  const { subtotal, tax, total } = calcInvoiceTotals(data);
  const totY = Math.max(195, y - 18);
  const labelX = width - 220;

  page.drawText('Subtotal', { x: labelX, y: totY, size: 9.5, font, color: muted });
  drawRight(formatMoney(subtotal, data.currency), totY, 9.5, font, ink);

  let nextY = totY - 18;
  if ((Number(data.taxPercent) || 0) > 0) {
    page.drawText(`Tax (${data.taxPercent}%)`, { x: labelX, y: nextY, size: 9.5, font, color: muted });
    drawRight(formatMoney(tax, data.currency), nextY, 9.5, font, ink);
    nextY -= 20;
  }

  page.drawLine({ start: { x: labelX, y: nextY + 12 }, end: { x: width - 48, y: nextY + 12 }, thickness: 1.4, color: cobalt });
  page.drawText('TOTAL DUE', { x: labelX, y: nextY - 6, size: 10, font: bold, color: ink });
  drawRight(formatMoney(total, data.currency), nextY - 7, 15, bold, cobalt);

  // Notes & signature line
  if (data.notes) {
    page.drawText('NOTES', { x: 48, y: 124, size: 7.5, font: bold, color: muted });
    data.notes.split('\n').slice(0, 3).forEach((ln, i) => {
      page.drawText(ln, { x: 48, y: 108 - i * 12, size: 8.8, font, color: muted });
    });
  }

  page.drawLine({ start: { x: width - 230, y: 88 }, end: { x: width - 48, y: 88 }, thickness: 0.9, color: line });
  page.drawText('Authorized Signature / Stamp', { x: width - 208, y: 74, size: 8, font, color: muted });

  return await pdfDoc.save();
}
