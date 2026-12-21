/**
 * Generates crisp high-resolution transparent PNG stamps and processes
 * imported stamp images (e.g. knocking out white paper backgrounds).
 */

export const STAMP_COLORS = [
  { name: 'Vermilion Red', value: '#c81e1e' },
  { name: 'Deep Navy', value: '#1e3a8a' },
  { name: 'Forest Green', value: '#166534' },
  { name: 'Lime Green', value: '#4d7c0f' },
  { name: 'Charcoal Ink', value: '#1f2937' },
  { name: 'Amber Gold', value: '#b45309' },
  { name: 'Royal Plum', value: '#6b21a8' },
];

export const STAMP_PRESETS = [
  {
    id: 'preset-approved',
    label: 'APPROVED',
    subtitle: 'VERIFIED & CLEARED',
    includeDate: true,
    shape: 'rect-double',
    color: '#166534',
    font: 'sans',
    distress: 0.25,
    borderWidth: 5,
  },
  {
    id: 'preset-confidential',
    label: 'CONFIDENTIAL',
    subtitle: 'INTERNAL USE ONLY',
    includeDate: false,
    shape: 'rect-double',
    color: '#c81e1e',
    font: 'sans',
    distress: 0.35,
    borderWidth: 5,
  },
  {
    id: 'preset-paid',
    label: 'PAID',
    subtitle: 'THANK YOU',
    includeDate: true,
    shape: 'rounded',
    color: '#1e3a8a',
    font: 'mono',
    distress: 0.2,
    borderWidth: 5,
  },
  {
    id: 'preset-draft',
    label: 'DRAFT',
    subtitle: 'NOT FINAL',
    includeDate: true,
    shape: 'pill',
    color: '#b45309',
    font: 'sans',
    distress: 0.15,
    borderWidth: 4,
  },
  {
    id: 'preset-seal',
    label: 'CERTIFIED',
    subtitle: 'OFFICIAL SEAL',
    includeDate: true,
    shape: 'circle',
    color: '#1e3a8a',
    font: 'serif',
    distress: 0.22,
    borderWidth: 4,
  },
  {
    id: 'preset-copy',
    label: 'COPY',
    subtitle: 'DUPLICATE RECORD',
    includeDate: false,
    shape: 'slash',
    color: '#1f2937',
    font: 'mono',
    distress: 0.18,
    borderWidth: 4,
  },
  {
    id: 'preset-urgent',
    label: 'URGENT',
    subtitle: 'ACTION REQUIRED',
    includeDate: true,
    shape: 'rect-double',
    color: '#c81e1e',
    font: 'sans',
    distress: 0.28,
    borderWidth: 5,
  },
  {
    id: 'preset-received',
    label: 'RECEIVED',
    subtitle: 'FILED & LOGGED',
    includeDate: true,
    shape: 'rounded',
    color: '#4d7c0f',
    font: 'mono',
    distress: 0.2,
    borderWidth: 4,
  },
  {
    id: 'preset-reviewed',
    label: 'REVIEWED',
    subtitle: 'CHECKED BY TEAM',
    includeDate: true,
    shape: 'pill',
    color: '#6b21a8',
    font: 'sans',
    distress: 0.18,
    borderWidth: 4,
  },
  {
    id: 'preset-final',
    label: 'FINAL',
    subtitle: 'RELEASE COPY',
    includeDate: false,
    shape: 'rect-double',
    color: '#1f2937',
    font: 'serif',
    distress: 0.2,
    borderWidth: 5,
  },
];

export function formatStampDate(date = new Date()) {
  const d = String(date.getDate()).padStart(2, '0');
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${d} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function getFontFamily(font) {
  if (font === 'serif') return '"Playfair Display", Georgia, serif';
  if (font === 'mono') return '"IBM Plex Mono", "Courier New", monospace';
  return '"Inter", system-ui, sans-serif';
}

// Deterministic pseudo-random so distress texture stays stable while editing
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function applyDistress(ctx, width, height, amount) {
  if (!amount || amount <= 0.01) return;
  const rng = mulberry32(42079);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const count = Math.floor(amount * 950);
  for (let i = 0; i < count; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const r = 0.6 + rng() * (1.8 + amount * 1.8);
    ctx.globalAlpha = 0.16 + rng() * (0.45 * amount);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCircularText(ctx, text, cx, cy, radius, startAngle, font, color, isBottom = false) {
  if (!text) return;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = text.split('');
  const charWidths = chars.map((c) => ctx.measureText(c).width + 2.5);
  const totalWidth = charWidths.reduce((s, w) => s + w, 0);
  const totalAngle = totalWidth / radius;
  let angle = isBottom ? startAngle + totalAngle / 2 : startAngle - totalAngle / 2;

  chars.forEach((char, i) => {
    const halfAngle = charWidths[i] / 2 / radius;
    if (isBottom) {
      angle -= halfAngle;
      ctx.save();
      ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
      ctx.rotate(angle - Math.PI / 2);
      ctx.fillText(char, 0, 0);
      ctx.restore();
      angle -= halfAngle;
    } else {
      angle += halfAngle;
      ctx.save();
      ctx.translate(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillText(char, 0, 0);
      ctx.restore();
      angle += halfAngle;
    }
  });
  ctx.restore();
}

/**
 * Renders a customizable stamp config to a transparent PNG data URL.
 * Returns { dataUrl, width, height }.
 */
export function renderStampToDataUrl(config) {
  const {
    label = 'APPROVED',
    subtitle = '',
    includeDate = false,
    dateText = formatStampDate(),
    shape = 'rect-double',
    color = '#c81e1e',
    font = 'sans',
    distress = 0.2,
    borderWidth = 5,
  } = config;

  const cleanLabel = (label || 'STAMP').toUpperCase();
  const cleanSub = [subtitle ? subtitle.toUpperCase() : '', includeDate ? dateText.toUpperCase() : '']
    .filter(Boolean)
    .join('  •  ');

  const fontFamily = getFontFamily(font);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (shape === 'circle') {
    const size = 440;
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2;
    const cy = size / 2;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    // Outer thick ring + inner thin ring
    ctx.lineWidth = borderWidth * 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 196, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = Math.max(2, borderWidth * 0.7);
    ctx.beginPath();
    ctx.arc(cx, cy, 178, 0, Math.PI * 2);
    ctx.stroke();

    // Inner core ring
    ctx.lineWidth = Math.max(2, borderWidth * 0.8);
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.stroke();

    // Arc text top & bottom
    const topText = subtitle ? subtitle.toUpperCase() : 'OFFICIAL STAMP';
    const bottomText = includeDate ? dateText.toUpperCase() : 'VERIFIED RECORD';
    drawCircularText(ctx, topText, cx, cy, 150, -Math.PI / 2, `700 22px ${fontFamily}`, color, false);
    drawCircularText(ctx, bottomText, cx, cy, 150, Math.PI / 2, `700 20px ${fontFamily}`, color, true);

    // Side divider stars
    ctx.font = `700 22px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx - 149, cy);
    ctx.fillText('★', cx + 149, cy);

    // Center label auto-fit
    let fontSize = 44;
    ctx.font = `800 ${fontSize}px ${fontFamily}`;
    while (ctx.measureText(cleanLabel).width > 205 && fontSize > 18) {
      fontSize -= 2;
      ctx.font = `800 ${fontSize}px ${fontFamily}`;
    }
    ctx.fillText(cleanLabel, cx, cy);

    // Subtle horizontal rule under center label
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 82, cy + 32);
    ctx.lineTo(cx + 82, cy + 32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 82, cy - 32);
    ctx.lineTo(cx + 82, cy - 32);
    ctx.stroke();

    applyDistress(ctx, size, size, distress);
    return { dataUrl: canvas.toDataURL('image/png'), width: size, height: size };
  }

  // Rectangular / rounded / pill / slash layout
  const padX = 56;
  const mainFontSize = 68;
  const subFontSize = 22;

  ctx.font = `800 ${mainFontSize}px ${fontFamily}`;
  const mainW = ctx.measureText(cleanLabel).width;
  ctx.font = `700 ${subFontSize}px ${fontFamily}`;
  const subW = cleanSub ? ctx.measureText(cleanSub).width : 0;

  const contentW = Math.max(mainW, subW, 240);
  const w = Math.ceil(contentW + padX * 2 + 24);
  const h = cleanSub ? 196 : 148;

  canvas.width = w;
  canvas.height = h;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const inset = 14;
  if (shape === 'rect-double') {
    ctx.lineWidth = borderWidth * 1.9;
    drawRoundedRect(ctx, inset, inset, w - inset * 2, h - inset * 2, 10);
    ctx.stroke();

    ctx.lineWidth = Math.max(2, borderWidth * 0.65);
    drawRoundedRect(ctx, inset + 12, inset + 12, w - (inset + 12) * 2, h - (inset + 12) * 2, 5);
    ctx.stroke();
  } else if (shape === 'rounded') {
    ctx.lineWidth = borderWidth * 1.8;
    drawRoundedRect(ctx, inset, inset, w - inset * 2, h - inset * 2, 26);
    ctx.stroke();
  } else if (shape === 'pill') {
    ctx.lineWidth = borderWidth * 1.8;
    drawRoundedRect(ctx, inset, inset, w - inset * 2, h - inset * 2, (h - inset * 2) / 2);
    ctx.stroke();
  } else if (shape === 'slash') {
    ctx.lineWidth = borderWidth * 1.9;
    ctx.beginPath();
    ctx.moveTo(inset + 8, inset + 6);
    ctx.lineTo(w - inset - 8, inset + 6);
    ctx.moveTo(inset + 8, h - inset - 6);
    ctx.lineTo(w - inset - 8, h - inset - 6);
    ctx.stroke();
  }

  // Subtle horizontal divider above subtitle
  if (cleanSub) {
    ctx.font = `800 ${mainFontSize}px ${fontFamily}`;
    ctx.fillText(cleanLabel, w / 2, h / 2 - 18);

    ctx.lineWidth = Math.max(1.5, borderWidth * 0.45);
    ctx.beginPath();
    ctx.moveTo(inset + 28, h / 2 + 24);
    ctx.lineTo(w - inset - 28, h / 2 + 24);
    ctx.stroke();

    ctx.font = `700 ${subFontSize}px ${fontFamily}`;
    ctx.fillText(cleanSub, w / 2, h / 2 + 48);
  } else {
    ctx.font = `800 ${mainFontSize}px ${fontFamily}`;
    ctx.fillText(cleanLabel, w / 2, h / 2 + 2);
  }

  applyDistress(ctx, w, h, distress);
  return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
}

/**
 * Loads an image data URL and returns its natural width & height.
 */
export function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * Reads a File (PNG, JPG, WebP, SVG) and returns a normalized PNG data URL.
 */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Converts an imported SVG/JPG/WebP/PNG into a clean PNG data URL,
 * optionally knocking out near-white backgrounds so scanned stamps look inked.
 */
export async function processImportedStamp(dataUrl, { knockoutWhite = false, threshold = 225, maxDim = 900 } = {}) {
  const img = await loadImage(dataUrl);
  let w = img.naturalWidth || 400;
  let h = img.naturalHeight || 200;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  if (knockoutWhite) {
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const softBand = 35;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a === 0) continue;
      // Luminance
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum >= threshold) {
        data[i + 3] = 0;
      } else if (lum >= threshold - softBand) {
        const factor = (threshold - lum) / softBand;
        data[i + 3] = Math.round(a * factor);
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: w,
    height: h,
  };
}

/**
 * Crops an image data URL using normalized crop fractions (0..1).
 * Returns { dataUrl, width, height }.
 */
export async function cropImageDataUrl(dataUrl, { top = 0, right = 0, bottom = 0, left = 0 }) {
  const img = await loadImage(dataUrl);
  const srcW = img.naturalWidth || 400;
  const srcH = img.naturalHeight || 200;

  const sx = Math.max(0, Math.round(left * srcW));
  const sy = Math.max(0, Math.round(top * srcH));
  const sw = Math.max(8, Math.round((1 - left - right) * srcW));
  const sh = Math.max(8, Math.round((1 - top - bottom) * srcH));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: sw,
    height: sh,
  };
}

/**
 * Computes tight crop bounds around non-transparent / non-white pixels.
 * Returns normalized { top, right, bottom, left } insets in 0..1.
 */
export async function detectTrimBounds(dataUrl) {
  const img = await loadImage(dataUrl);
  const w = img.naturalWidth || 400;
  const h = img.naturalHeight || 200;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (a > 16 && lum < 248) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found) return { top: 0, right: 0, bottom: 0, left: 0 };

  const padX = Math.max(4, Math.round(w * 0.015));
  const padY = Math.max(4, Math.round(h * 0.015));
  minX = Math.max(0, minX - padX);
  minY = Math.max(0, minY - padY);
  maxX = Math.min(w - 1, maxX + padX);
  maxY = Math.min(h - 1, maxY + padY);

  return {
    left: minX / w,
    top: minY / h,
    right: (w - 1 - maxX) / w,
    bottom: (h - 1 - maxY) / h,
  };
}
