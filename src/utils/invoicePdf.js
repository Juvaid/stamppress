import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'CAD', symbol: 'CA$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'INR', symbol: 'Rs. ' },
];

export const DOC_MODES = {
  invoice: {
    id: 'invoice',
    title: 'INVOICE',
    label: 'Invoice',
    description: 'Bill clients with line items, tax, and totals',
    numberPrefix: 'INV',
    dateLabel: 'Issue date',
    dueLabel: 'Due date',
    fromLabel: 'From (Your Company)',
    toLabel: 'Bill To (Client)',
    totalLabel: 'TOTAL DUE',
    showPrices: true,
    showPaymentMethod: false,
    signatureLabel: 'Authorized Signature / Stamp',
  },
  quote: {
    id: 'quote',
    title: 'QUOTE / ESTIMATE',
    label: 'Quote / Estimate',
    description: 'Send project pricing before work starts',
    numberPrefix: 'QT',
    dateLabel: 'Quote date',
    dueLabel: 'Valid until',
    fromLabel: 'From (Your Company)',
    toLabel: 'Prepared For',
    totalLabel: 'ESTIMATED TOTAL',
    showPrices: true,
    showPaymentMethod: false,
    signatureLabel: 'Accepted By / Signature',
  },
  receipt: {
    id: 'receipt',
    title: 'RECEIPT',
    label: 'Receipt',
    description: 'Confirm payments received from customers',
    numberPrefix: 'RCP',
    dateLabel: 'Payment date',
    dueLabel: 'Reference date',
    fromLabel: 'Issued By',
    toLabel: 'Received From',
    totalLabel: 'AMOUNT PAID',
    showPrices: true,
    showPaymentMethod: true,
    signatureLabel: 'Authorized Signature / Stamp',
  },
  po: {
    id: 'po',
    title: 'PURCHASE ORDER',
    label: 'Purchase Order',
    description: 'Send formal item orders to suppliers',
    numberPrefix: 'PO',
    dateLabel: 'Order date',
    dueLabel: 'Delivery date',
    fromLabel: 'Buyer (Your Company)',
    toLabel: 'Vendor / Supplier',
    totalLabel: 'ORDER TOTAL',
    showPrices: true,
    showPaymentMethod: false,
    signatureLabel: 'Approved By / Stamp',
  },
  packing: {
    id: 'packing',
    title: 'PACKING SLIP',
    label: 'Packing Slip',
    description: 'List shipped items and quantities without prices',
    numberPrefix: 'PK',
    dateLabel: 'Ship date',
    dueLabel: 'Expected arrival',
    fromLabel: 'Ship From',
    toLabel: 'Ship To',
    totalLabel: 'TOTAL ITEMS',
    showPrices: false,
    showPaymentMethod: false,
    signatureLabel: 'Received By / Signature',
  },
  proforma: {
    id: 'proforma',
    title: 'PROFORMA INVOICE',
    label: 'Proforma Invoice',
    description: 'Preliminary invoice for quotes and customs',
    numberPrefix: 'PF',
    dateLabel: 'Issue date',
    dueLabel: 'Valid until',
    fromLabel: 'From (Seller)',
    toLabel: 'To (Buyer)',
    totalLabel: 'ESTIMATED TOTAL',
    showPrices: true,
    showPaymentMethod: false,
    signatureLabel: 'Authorized Signature',
  },
  credit: {
    id: 'credit',
    title: 'CREDIT NOTE',
    label: 'Credit Note',
    description: 'Refunds and invoice corrections',
    numberPrefix: 'CN',
    dateLabel: 'Issue date',
    dueLabel: 'Ref invoice date',
    fromLabel: 'Issued By',
    toLabel: 'Credit To',
    totalLabel: 'TOTAL CREDIT',
    showPrices: true,
    showPaymentMethod: false,
    signatureLabel: 'Authorized Signature',
  },
};

export function formatMoney(amount, currencyCode = 'USD') {
  const c = CURRENCIES.find((x) => x.code === currencyCode) || CURRENCIES[0];
  const n = Number(amount) || 0;
  return `${c.symbol}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function createDefaultInvoiceData(mode = 'invoice') {
  const cfg = DOC_MODES[mode] || DOC_MODES.invoice;
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  return {
    mode: cfg.id,
    number: `${cfg.numberPrefix}-2026-0142`,
    issueDate: iso(today),
    dueDate: iso(due),
    currency: 'USD',
    paymentMethod: 'Bank Transfer',
    fromName: 'Your Company Name',
    fromDetails: '450 Market Street\nToronto, ON • billing@company.com',
    toName: mode === 'po' ? 'Supplier Company Name' : 'Client Company Name',
    toDetails: '123 Business Park, Suite 400\nOttawa, ON',
    items:
      mode === 'packing'
        ? [
            { id: 'li-1', description: 'Printed Brand Kit Box (Large)', qty: 2, rate: 0 },
            { id: 'li-2', description: 'Custom Rubber Stamp & Ink Pad', qty: 1, rate: 0 },
          ]
        : [
            { id: 'li-1', description: 'Brand Identity & Design Package', qty: 1, rate: 2400 },
            { id: 'li-2', description: 'Production File Preparation', qty: 2, rate: 300 },
            { id: 'li-3', description: 'Custom Stamp & Asset Delivery', qty: 1, rate: 350 },
          ],
    taxPercent: 0,
    notes:
      mode === 'quote'
        ? 'This estimate is valid for 14 days from issue.'
        : mode === 'receipt'
          ? 'Payment received in full. Thank you!'
          : mode === 'packing'
            ? 'Please inspect items upon delivery and report any issues within 48 hours.'
            : 'Payment due within 14 days. Thank you for your business.',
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
  const totalQty = (data.items || []).reduce((sum, row) => sum + (Number(row.qty) || 0), 0);
  const taxPct = Math.max(0, Number(data.taxPercent) || 0);
  const tax = (subtotal * taxPct) / 100;
  return { subtotal, tax, total: subtotal + tax, totalQty };
}

/**
 * Generates a crisp A4 vector PDF for Invoice, Quote, Receipt, Purchase Order, or Packing Slip.
 */
export async function generateInvoicePdf(data) {
  const cfg = DOC_MODES[data.mode] || DOC_MODES.invoice;
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.38, 0.44, 0.54);
  const line = rgb(0.88, 0.9, 0.94);
  const cobalt = rgb(0.15, 0.39, 0.92);

  page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: cobalt });

  page.drawText(cfg.title, { x: 48, y: height - 66, size: cfg.title.length > 12 ? 22 : 26, font: bold, color: ink });
  page.drawText(`#${data.number || '001'}`, { x: 48, y: height - 85, size: 10.5, font, color: muted });

  const drawRight = (txt, y, size, f, color) => {
    const tw = f.widthOfTextAtSize(txt, size);
    page.drawText(txt, { x: width - 48 - tw, y, size, font: f, color });
  };

  drawRight(`${cfg.dateLabel}: ${formatReadableDate(data.issueDate)}`, height - 58, 9.5, font, muted);
  if (cfg.showPaymentMethod && data.paymentMethod) {
    drawRight(`Paid via: ${data.paymentMethod}`, height - 74, 9.8, bold, ink);
  } else {
    drawRight(`${cfg.dueLabel}: ${formatReadableDate(data.dueDate)}`, height - 74, 9.8, bold, ink);
  }

  page.drawLine({ start: { x: 48, y: height - 108 }, end: { x: width - 48, y: height - 108 }, thickness: 1, color: line });

  const partyY = height - 134;
  page.drawText(cfg.fromLabel.toUpperCase(), { x: 48, y: partyY, size: 8, font: bold, color: muted });
  page.drawText(data.fromName || 'Your Company', { x: 48, y: partyY - 17, size: 11, font: bold, color: ink });
  (data.fromDetails || '').split('\n').slice(0, 4).forEach((ln, i) => {
    page.drawText(ln, { x: 48, y: partyY - 33 - i * 13.5, size: 9.2, font, color: muted });
  });

  const col2X = width / 2 + 12;
  page.drawText(cfg.toLabel.toUpperCase(), { x: col2X, y: partyY, size: 8, font: bold, color: muted });
  page.drawText(data.toName || 'Client Name', { x: col2X, y: partyY - 17, size: 11, font: bold, color: ink });
  (data.toDetails || '').split('\n').slice(0, 4).forEach((ln, i) => {
    page.drawText(ln, { x: col2X, y: partyY - 33 - i * 13.5, size: 9.2, font, color: muted });
  });

  const tableTop = height - 252;
  page.drawRectangle({ x: 48, y: tableTop - 8, width: width - 96, height: 26, color: rgb(0.95, 0.97, 1) });
  page.drawText('DESCRIPTION', { x: 58, y: tableTop + 1, size: 8, font: bold, color: rgb(0.28, 0.34, 0.44) });

  const qtyX = width - 210;
  const rateX = width - 140;
  if (cfg.showPrices) {
    page.drawText('QTY', { x: qtyX, y: tableTop + 1, size: 8, font: bold, color: rgb(0.28, 0.34, 0.44) });
    page.drawText('RATE', { x: rateX, y: tableTop + 1, size: 8, font: bold, color: rgb(0.28, 0.34, 0.44) });
    drawRight('AMOUNT', tableTop + 1, 8, bold, rgb(0.28, 0.34, 0.44));
  } else {
    drawRight('QTY', tableTop + 1, 8, bold, rgb(0.28, 0.34, 0.44));
  }

  let y = tableTop - 32;
  (data.items || []).slice(0, 12).forEach((item) => {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const desc = (item.description || 'Item').slice(0, 56);
    page.drawText(desc, { x: 58, y, size: 9.8, font, color: ink });

    if (cfg.showPrices) {
      page.drawText(String(qty), { x: qtyX + 2, y, size: 9.5, font, color: muted });
      page.drawText(formatMoney(rate, data.currency), { x: rateX - 6, y, size: 9.5, font, color: muted });
      drawRight(formatMoney(qty * rate, data.currency), y, 9.8, bold, ink);
    } else {
      drawRight(String(qty), y, 9.8, bold, ink);
    }

    page.drawLine({ start: { x: 48, y: y - 11 }, end: { x: width - 48, y: y - 11 }, thickness: 0.7, color: line });
    y -= 28;
  });

  const { subtotal, tax, total, totalQty } = calcInvoiceTotals(data);
  const totY = Math.max(195, y - 18);
  const labelX = width - 220;

  if (cfg.showPrices) {
    page.drawText('Subtotal', { x: labelX, y: totY, size: 9.5, font, color: muted });
    drawRight(formatMoney(subtotal, data.currency), totY, 9.5, font, ink);

    let nextY = totY - 18;
    if ((Number(data.taxPercent) || 0) > 0) {
      page.drawText(`Tax (${data.taxPercent}%)`, { x: labelX, y: nextY, size: 9.5, font, color: muted });
      drawRight(formatMoney(tax, data.currency), nextY, 9.5, font, ink);
      nextY -= 20;
    }

    page.drawLine({ start: { x: labelX, y: nextY + 12 }, end: { x: width - 48, y: nextY + 12 }, thickness: 1.4, color: cobalt });
    page.drawText(cfg.totalLabel, { x: labelX, y: nextY - 6, size: 10, font: bold, color: ink });
    drawRight(formatMoney(total, data.currency), nextY - 7, 15, bold, cobalt);
  } else {
    page.drawLine({ start: { x: labelX, y: totY + 12 }, end: { x: width - 48, y: totY + 12 }, thickness: 1.4, color: cobalt });
    page.drawText(cfg.totalLabel, { x: labelX, y: totY - 6, size: 10, font: bold, color: ink });
    drawRight(`${totalQty} units`, totY - 7, 14, bold, cobalt);
  }

  if (data.notes) {
    page.drawText('NOTES', { x: 48, y: 124, size: 7.5, font: bold, color: muted });
    data.notes.split('\n').slice(0, 3).forEach((ln, i) => {
      page.drawText(ln, { x: 48, y: 108 - i * 12, size: 8.8, font, color: muted });
    });
  }

  page.drawLine({ start: { x: width - 230, y: 88 }, end: { x: width - 48, y: 88 }, thickness: 0.9, color: line });
  page.drawText(cfg.signatureLabel, { x: width - 210, y: 74, size: 8, font, color: muted });

  return await pdfDoc.save();
}
