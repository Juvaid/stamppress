import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Download,
  Droplets,
  FilePlus2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileUp,
  HelpCircle,
  ImagePlus,
  Layers,
  Minus,
  Moon,
  Package,
  PenTool,
  Pencil,
  Plus,
  Receipt,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Stamp,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  appendBlankPage,
  appendImageAsPage,
  appendPdfBytes,
  createTemplatePdf,
  exportMergedPdf,
  getPdfPageInfo,
  getTemplateInitialOverlays,
  rebuildPdfPages,
  renderAllThumbnails,
  renderPdfPageToCanvas,
  rotatePdfPage,
} from './utils/pdfEngine.js';
import {
  STAMP_COLORS,
  STAMP_PRESETS,
  cropImageDataUrl,
  detectTrimBounds,
  formatStampDate,
  loadImage,
  processImportedStamp,
  readFileAsDataUrl,
  renderStampToDataUrl,
} from './utils/stampGenerator.js';
import SignaturePad from './components/SignaturePad.jsx';
import DatePicker from './components/DatePicker.jsx';
import ColorPicker from './components/ColorPicker.jsx';
import PdfChecker from './components/PdfChecker.jsx';
import InvoiceEditorPanel from './components/InvoiceEditorPanel.jsx';
import { QuickMergeModal, SplitPdfModal, WatermarkPdfModal } from './components/QuickPdfTools.jsx';
import BusinessToolsModal, { BUSINESS_CALC_LIST } from './components/BusinessToolsModal.jsx';
import TableBuilder from './components/TableBuilder.jsx';
import { DOC_MODES, createDefaultInvoiceData, generateInvoicePdf } from './utils/invoicePdf.js';

const LIBRARY_STORAGE_KEY = 'stamppress_library_v1';
const THEME_STORAGE_KEY = 'stamppress_theme_v1';

function StampPressLogo() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="var(--accent)" />
      <rect x="6" y="6" width="52" height="52" rx="11" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <circle cx="32" cy="18.5" r="6" fill="#FFFFFF" />
      <path d="M27.5 23.5H36.5L39 32.5H25L27.5 23.5Z" fill="#FFFFFF" />
      <rect x="17" y="31.5" width="30" height="7" rx="3" fill="#FFFFFF" />
      <rect x="15" y="42.5" width="34" height="4.5" rx="2.25" fill="#93C5FD" />
      <rect x="19" y="49.5" width="26" height="2.8" rx="1.4" fill="rgba(255,255,255,0.62)" />
    </svg>
  );
}

function uid(prefix = 'item') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

const TEMPLATES = [
  { id: 'letterhead', title: 'Ready-to-Stamp Sheet', meta: 'A4 • Clean layout' },
  { id: 'invoice', title: 'Invoice Template', meta: 'A4 • Billing table' },
  { id: 'certificate', title: 'Certificate Template', meta: 'A4 • Framed seal' },
  { id: 'blank-a4', title: 'Blank A4', meta: '210 × 297 mm' },
  { id: 'letter', title: 'Blank US Letter', meta: '8.5 × 11 in' },
];

function stripPdfExt(name) {
  return (name || '').replace(/\.pdf$/i, '') || 'Untitled Document';
}

function isoFromToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatIsoToStampDate(iso) {
  if (!iso) return formatStampDate();
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return formatStampDate();
  return formatStampDate(new Date(parts[0], parts[1] - 1, parts[2]));
}

function TemplateMiniSvg({ id }) {
  if (id === 'invoice') {
    return (
      <svg viewBox="0 0 120 156" fill="none" aria-hidden="true">
        <rect width="120" height="156" rx="4" fill="#FFFFFF" />
        <rect width="120" height="5" fill="#2563EB" />
        <rect x="12" y="18" width="42" height="8" rx="2" fill="#111827" />
        <rect x="12" y="30" width="28" height="3.5" rx="1.5" fill="#9CA3AF" />
        <rect x="78" y="20" width="30" height="3.5" rx="1.5" fill="#6B7280" />
        <rect x="78" y="27" width="24" height="3.5" rx="1.5" fill="#9CA3AF" />
        <line x1="12" y1="44" x2="108" y2="44" stroke="#E5E7EB" />
        <rect x="12" y="56" width="96" height="10" rx="2" fill="#F3F4F6" />
        <rect x="12" y="74" width="60" height="4" rx="1.5" fill="#D1D5DB" />
        <rect x="86" y="74" width="22" height="4" rx="1.5" fill="#9CA3AF" />
        <rect x="12" y="88" width="52" height="4" rx="1.5" fill="#D1D5DB" />
        <rect x="86" y="88" width="22" height="4" rx="1.5" fill="#9CA3AF" />
        <rect x="12" y="102" width="58" height="4" rx="1.5" fill="#D1D5DB" />
        <rect x="86" y="102" width="22" height="4" rx="1.5" fill="#9CA3AF" />
        <rect x="72" y="122" width="36" height="8" rx="2" fill="#111827" opacity="0.85" />
      </svg>
    );
  }
  if (id === 'certificate') {
    return (
      <svg viewBox="0 0 120 156" fill="none" aria-hidden="true">
        <rect width="120" height="156" rx="4" fill="#FFFFFF" />
        <rect x="7" y="7" width="106" height="142" stroke="#2563EB" strokeWidth="2.2" />
        <rect x="11" y="11" width="98" height="134" stroke="#93C5FD" strokeWidth="0.8" />
        <rect x="26" y="34" width="68" height="7" rx="2" fill="#1E3A8A" />
        <rect x="34" y="48" width="52" height="3.5" rx="1.5" fill="#9CA3AF" />
        <line x1="24" y1="84" x2="96" y2="84" stroke="#CBD5E1" />
        <circle cx="84" cy="116" r="10" stroke="#2563EB" strokeWidth="1.8" strokeDasharray="3 2" />
        <line x1="22" y1="122" x2="52" y2="122" stroke="#9CA3AF" />
      </svg>
    );
  }
  if (id === 'letterhead') {
    return (
      <svg viewBox="0 0 120 156" fill="none" aria-hidden="true">
        <rect width="120" height="156" rx="4" fill="#FFFFFF" />
        <rect width="120" height="4" fill="#2563EB" />
        <rect x="14" y="18" width="54" height="7" rx="2" fill="#111827" />
        <rect x="14" y="30" width="76" height="3.5" rx="1.5" fill="#9CA3AF" />
        <line x1="14" y1="42" x2="106" y2="42" stroke="#E5E7EB" />
        <rect x="14" y="54" width="90" height="4" rx="1.5" fill="#E5E7EB" />
        <rect x="14" y="64" width="82" height="4" rx="1.5" fill="#E5E7EB" />
        <rect x="14" y="108" width="44" height="22" rx="2" stroke="#CBD5E1" strokeDasharray="3 2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 156" fill="none" aria-hidden="true">
      <rect width="120" height="156" rx="4" fill="#FFFFFF" />
      <rect x="10" y="10" width="100" height="136" rx="2" stroke="#E5E7EB" strokeDasharray="4 3" />
    </svg>
  );
}

export default function App() {
  // View & document state
  const [view, setView] = useState('home'); // 'home' | 'editor'
  const [docTitle, setDocTitle] = useState('Untitled Document');
  const [pdfBytes, setPdfBytes] = useState(null);
  const [pageInfos, setPageInfos] = useState([]);
  const [thumbnails, setThumbnails] = useState([]);
  const [activePage, setActivePage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [statusToast, setStatusToast] = useState(null);
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showPdfChecker, setShowPdfChecker] = useState(false);
  const [activeQuickTool, setActiveQuickTool] = useState(null); // 'merge' | 'split' | 'watermark' | null
  const [activeBizCalc, setActiveBizCalc] = useState(null);
  const [homeQuery, setHomeQuery] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFilename, setExportFilename] = useState('Untitled Document-stamped');
  const [exportScope, setExportScope] = useState('all'); // 'all' | 'current'
  const [dateIso, setDateIso] = useState(isoFromToday);
  const [isInvoiceMode, setIsInvoiceMode] = useState(false);
  const [invoiceData, setInvoiceData] = useState(createDefaultInvoiceData);
  const [clipboardItem, setClipboardItem] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Overlays + Undo/Redo
  const [overlays, setOverlays] = useState([]);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editingTextId, setEditingTextId] = useState(null);
  const [cropModeId, setCropModeId] = useState(null);
  const [cropBox, setCropBox] = useState({ top: 0, right: 0, bottom: 0, left: 0 });

  // Sidebar tabs
  const [leftTab, setLeftTab] = useState('stamps'); // 'pages' | 'stamps' | 'insert'

  // Stamp Importer state
  const [rawImportUrl, setRawImportUrl] = useState(null);
  const [importName, setImportName] = useState('Custom Stamp');
  const [knockoutWhite, setKnockoutWhite] = useState(true);
  const [knockoutThreshold, setKnockoutThreshold] = useState(222);
  const [processedImport, setProcessedImport] = useState(null);

  // Stamp Designer state
  const [designer, setDesigner] = useState({
    label: 'APPROVED',
    subtitle: 'VERIFIED & CLEARED',
    includeDate: true,
    dateText: formatStampDate(),
    shape: 'rect-double',
    color: '#c81e1e',
    font: 'sans',
    distress: 0.22,
    borderWidth: 5,
  });

  // Saved stamp library
  const [savedStamps, setSavedStamps] = useState(() => {
    try {
      const raw = localStorage.getItem(LIBRARY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Text insert draft
  const [textDraft, setTextDraft] = useState('Reviewed & Signed');
  const [textColor, setTextColor] = useState('#111827');
  const [textBold, setTextBold] = useState(true);

  // Canvas & interaction refs
  const pdfCanvasRef = useRef(null);
  const stagePaperRef = useRef(null);
  const openPdfInputRef = useRef(null);
  const mergePdfInputRef = useRef(null);
  const importStampInputRef = useRef(null);
  const insertImageInputRef = useRef(null);
  const addImagePageInputRef = useRef(null);
  const dragStateRef = useRef(null);

  // Rendered page display pixel dimensions (at zoom=1, base fit width)
  const [paperSize, setPaperSize] = useState({ width: 595, height: 842 });
  const [snapGuides, setSnapGuides] = useState({ x: false, y: false });

  const toast = useCallback((msg) => {
    setStatusToast(msg);
  }, []);

  useEffect(() => {
    if (!statusToast) return;
    const t = setTimeout(() => setStatusToast(null), 2400);
    return () => clearTimeout(t);
  }, [statusToast]);

  // Dynamic document.title + lightweight shareable URL hash routing
  useEffect(() => {
    let title = 'StampPress — Business PDF & Stamp Tools';
    let nextHash = '#/';
    if (showPdfChecker) {
      title = 'PDF Checker & Fingerprint — StampPress';
      nextHash = '#/checker';
    } else if (activeQuickTool === 'merge') {
      title = 'Quick Merge PDFs — StampPress';
      nextHash = '#/merge';
    } else if (activeQuickTool === 'split') {
      title = 'Split & Extract PDF Pages — StampPress';
      nextHash = '#/split';
    } else if (activeQuickTool === 'watermark') {
      title = 'Watermark PDF — StampPress';
      nextHash = '#/watermark';
    } else if (activeBizCalc) {
      const calc = BUSINESS_CALC_LIST.find((c) => c.id === activeBizCalc);
      if (calc) title = `${calc.title} — StampPress`;
      nextHash = `#/${activeBizCalc}`;
    } else if (view === 'editor' && isInvoiceMode && DOC_MODES[invoiceData.mode]) {
      title = `${DOC_MODES[invoiceData.mode].label} Builder — StampPress`;
      nextHash = `#/${invoiceData.mode}`;
    } else if (view === 'editor') {
      title = `${stripPdfExt(docTitle)} — StampPress`;
      nextHash = '#/editor';
    }
    document.title = title;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [view, isInvoiceMode, invoiceData.mode, docTitle, showPdfChecker, activeQuickTool, activeBizCalc]);

  // Honor initial hash route on load (e.g. /#/invoice, /#/checker, /#/roi)
  useEffect(() => {
    const slug = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    if (!slug) return;
    if (slug === 'checker') setShowPdfChecker(true);
    else if (slug === 'merge' || slug === 'split' || slug === 'watermark') setActiveQuickTool(slug);
    else if (BUSINESS_CALC_LIST.some((c) => c.id === slug)) setActiveBizCalc(slug);
    else if (DOC_MODES[slug]) handleStartTemplate(slug, DOC_MODES[slug].label);
    else if (slug === 'blank') handleStartTemplate('blank-a4', 'Blank Document');
    else if (slug === 'certificate') handleStartTemplate('certificate', 'Certificate');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist theme & apply attribute to root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist stamp library
  useEffect(() => {
    try {
      localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(savedStamps));
    } catch {
      // Ignore quota errors
    }
  }, [savedStamps]);

  // Live preview for Stamp Designer
  const designerPreview = useMemo(() => renderStampToDataUrl(designer), [designer]);

  // Live preset previews
  const presetPreviews = useMemo(
    () =>
      STAMP_PRESETS.map((preset) => ({
        ...preset,
        preview: renderStampToDataUrl(preset),
      })),
    []
  );

  // Re-process imported stamp when white knockout settings change
  useEffect(() => {
    if (!rawImportUrl) {
      setProcessedImport(null);
      return;
    }
    let cancelled = false;
    processImportedStamp(rawImportUrl, {
      knockoutWhite,
      threshold: knockoutThreshold,
    }).then((res) => {
      if (!cancelled) setProcessedImport(res);
    });
    return () => {
      cancelled = true;
    };
  }, [rawImportUrl, knockoutWhite, knockoutThreshold]);

  // Load a PDF document into the editor
  const loadPdfDocument = useCallback(async (bytes, title, resetOverlays = true, initialOverlays = []) => {
    const info = await getPdfPageInfo(bytes);
    setPdfBytes(bytes);
    setPageInfos(info.pages);
    if (title) setDocTitle(stripPdfExt(title));
    if (resetOverlays) {
      setOverlays(initialOverlays);
      setHistory([]);
      setFuture([]);
      setSelectedId(null);
      setActivePage(0);
    }
    setView('editor');
    renderAllThumbnails(bytes, 0.24).then(setThumbnails).catch(() => {});
  }, []);

  // Live-regenerate invoice PDF whenever structured invoice form changes
  useEffect(() => {
    if (!isInvoiceMode || view !== 'editor') return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const bytes = await generateInvoicePdf(invoiceData);
        if (cancelled) return;
        const info = await getPdfPageInfo(bytes);
        setPdfBytes(bytes);
        setPageInfos(info.pages);
        renderAllThumbnails(bytes, 0.24).then((th) => {
          if (!cancelled) setThumbnails(th);
        }).catch(() => {});
      } catch (err) {
        console.error(err);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [isInvoiceMode, invoiceData, view]);

  const handleStartTemplate = useCallback(
    async (templateId, label) => {
      if (DOC_MODES[templateId]) {
        const fresh = createDefaultInvoiceData(templateId);
        setInvoiceData(fresh);
        setIsInvoiceMode(true);
        const bytes = await generateInvoicePdf(fresh);
        await loadPdfDocument(bytes, label || DOC_MODES[templateId].label, true, []);
        toast(`${DOC_MODES[templateId].label} ready — edit details on the right`);
        return;
      }
      setIsInvoiceMode(false);
      const bytes = await createTemplatePdf(templateId);
      const initialOverlays = getTemplateInitialOverlays(templateId);
      await loadPdfDocument(bytes, label || templateId, true, initialOverlays);
      toast(`Opened ${label || templateId}`);
    },
    [loadPdfDocument, toast]
  );

  // Render active page to canvas cleanly with cancellation token
  useEffect(() => {
    if (!pdfBytes || !pdfCanvasRef.current) return;
    const currentInfo = pageInfos[activePage];
    if (!currentInfo) return;

    const baseWidth = 680 * zoom;
    const renderScale = (baseWidth / currentInfo.width) * Math.min(window.devicePixelRatio || 1, 2);

    const token = { cancelled: false };
    renderPdfPageToCanvas(pdfBytes, activePage, pdfCanvasRef.current, renderScale, token)
      .then((res) => {
        if (token.cancelled || !res) return;
        const aspect = currentInfo.height / currentInfo.width;
        setPaperSize({
          width: baseWidth,
          height: baseWidth * aspect,
        });
      })
      .catch((err) => {
        if (!token.cancelled) console.error('PDF render failed:', err);
      });

    return () => {
      token.cancelled = true;
    };
  }, [pdfBytes, activePage, zoom, pageInfos]);

  // History helper for overlay mutations
  const commitOverlays = useCallback(
    (updater) => {
      setOverlays((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        setHistory((h) => [...h.slice(-39), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      setOverlays((curr) => {
        setFuture((f) => [curr, ...f]);
        return prev;
      });
      return h.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setOverlays((curr) => {
        setHistory((h) => [...h, curr]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  // Place an image / stamp / signature overlay onto the active page
  const placeImageOverlay = useCallback(
    ({ dataUrl, width, height, label = 'Stamp', type = 'stamp', rotation = -6 }) => {
      const pageInfo = pageInfos[activePage] || { width: 595, height: 842 };
      const pageAspect = pageInfo.width / pageInfo.height;
      const imgAspect = width / height;

      // Default sensible width (~28% of page width for stamps, 30% for images)
      let normW = type === 'stamp' ? (imgAspect > 1.4 ? 0.34 : 0.24) : 0.32;
      let normH = (normW / imgAspect) * pageAspect;
      if (normH > 0.38) {
        normH = 0.38;
        normW = (normH * imgAspect) / pageAspect;
      }

      // Slight stagger so stacked stamps don't cover each other completely
      const countOnPage = overlays.filter((o) => o.pageIndex === activePage).length;
      const offset = (countOnPage % 5) * 0.03;

      const item = {
        id: uid(type),
        type,
        label,
        pageIndex: activePage,
        x: clamp(0.5 + offset, 0.2, 0.8),
        y: clamp(0.5 + offset, 0.2, 0.8),
        width: normW,
        height: normH,
        rotation,
        opacity: type === 'stamp' ? 0.92 : 1,
        blendMode: type === 'stamp' ? 'multiply' : 'normal',
        dataUrl,
        aspectRatio: imgAspect,
      };

      commitOverlays((prev) => [...prev, item]);
      setSelectedId(item.id);
      toast(`Placed "${label}" on page ${activePage + 1}`);
    },
    [activePage, pageInfos, overlays, commitOverlays, toast]
  );

  const placeTextOverlay = useCallback(() => {
    const clean = textDraft.trim();
    if (!clean) return;
    const item = {
      id: uid('text'),
      type: 'text',
      label: clean.slice(0, 18),
      text: clean,
      color: textColor,
      bold: textBold,
      fontSizeRatio: 0.028,
      pageIndex: activePage,
      x: 0.5,
      y: 0.45,
      width: 0.34,
      height: 0.06,
      rotation: 0,
      opacity: 1,
      blendMode: 'normal',
    };
    commitOverlays((prev) => [...prev, item]);
    setSelectedId(item.id);
    toast(`Added text box to page ${activePage + 1}`);
  }, [activePage, textDraft, textColor, textBold, commitOverlays, toast]);

  const selectedItem = useMemo(
    () => overlays.find((o) => o.id === selectedId) || null,
    [overlays, selectedId]
  );

  const updateSelected = useCallback(
    (patch, recordHistory = false) => {
      if (!selectedId) return;
      if (recordHistory) {
        commitOverlays((prev) => prev.map((o) => (o.id === selectedId ? { ...o, ...patch } : o)));
      } else {
        setOverlays((prev) => prev.map((o) => (o.id === selectedId ? { ...o, ...patch } : o)));
      }
    },
    [selectedId, commitOverlays]
  );

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    commitOverlays((prev) => prev.filter((o) => o.id !== selectedId));
    setSelectedId(null);
    setEditingTextId(null);
    setCropModeId(null);
  }, [selectedId, commitOverlays]);

  const enterCropMode = useCallback((item) => {
    if (!item || item.type === 'text' || !item.dataUrl) return;
    setSelectedId(item.id);
    setEditingTextId(null);
    setCropModeId(item.id);
    setCropBox({ top: 0, right: 0, bottom: 0, left: 0 });
  }, []);

  const cancelCropMode = useCallback(() => {
    setCropModeId(null);
    setCropBox({ top: 0, right: 0, bottom: 0, left: 0 });
  }, []);

  const autoTrimCrop = useCallback(async () => {
    const target = overlays.find((o) => o.id === (cropModeId || selectedId));
    if (!target?.dataUrl) return;
    const bounds = await detectTrimBounds(target.dataUrl);
    if (cropModeId !== target.id) {
      setCropModeId(target.id);
    }
    setCropBox(bounds);
    toast('Detected content bounds — click Apply Crop');
  }, [overlays, cropModeId, selectedId, toast]);

  const applyCrop = useCallback(async () => {
    const target = overlays.find((o) => o.id === cropModeId);
    if (!target?.dataUrl) return;
    const { top, right, bottom, left } = cropBox;
    const remainW = Math.max(0.05, 1 - left - right);
    const remainH = Math.max(0.05, 1 - top - bottom);

    const cropped = await cropImageDataUrl(target.dataUrl, { top, right, bottom, left });
    const newAspect = cropped.width / cropped.height;

    // Shift center so the kept portion stays in the exact same spot on the page
    const oldLeft = target.x - target.width / 2;
    const oldTop = target.y - target.height / 2;
    const newW = target.width * remainW;
    const newH = target.height * remainH;
    const newCx = oldLeft + left * target.width + newW / 2;
    const newCy = oldTop + top * target.height + newH / 2;

    commitOverlays((prev) =>
      prev.map((o) =>
        o.id === target.id
          ? {
              ...o,
              dataUrl: cropped.dataUrl,
              aspectRatio: newAspect,
              width: newW,
              height: newH,
              x: clamp(newCx, 0.03, 0.97),
              y: clamp(newCy, 0.03, 0.97),
            }
          : o
      )
    );
    setCropModeId(null);
    setCropBox({ top: 0, right: 0, bottom: 0, left: 0 });
    toast('Cropped image');
  }, [overlays, cropModeId, cropBox, commitOverlays, toast]);

  const startCropDrag = (e, item, edge) => {
    e.stopPropagation();
    e.preventDefault();
    const boxEl = e.currentTarget.closest('.overlay-item');
    if (!boxEl) return;
    const rect = boxEl.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...cropBox };
    const rad = ((item.rotation || 0) * Math.PI) / 180;
    const cos = Math.cos(-rad);
    const sin = Math.sin(-rad);
    const minSize = 0.1;

    const onMove = (ev) => {
      const rawDx = ev.clientX - startX;
      const rawDy = ev.clientY - startY;
      // Rotate pointer delta into overlay's local frame
      const localDx = (rawDx * cos - rawDy * sin) / Math.max(1, rect.width);
      const localDy = (rawDx * sin + rawDy * cos) / Math.max(1, rect.height);

      setCropBox(() => {
        let { top, right, bottom, left } = orig;
        if (edge.includes('w')) left = clamp(orig.left + localDx, 0, 1 - right - minSize);
        if (edge.includes('e')) right = clamp(orig.right - localDx, 0, 1 - left - minSize);
        if (edge.includes('n')) top = clamp(orig.top + localDy, 0, 1 - bottom - minSize);
        if (edge.includes('s')) bottom = clamp(orig.bottom - localDy, 0, 1 - top - minSize);
        return { top, right, bottom, left };
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const duplicateSelected = useCallback(() => {
    if (!selectedItem) return;
    const copy = {
      ...selectedItem,
      id: uid(selectedItem.type),
      x: clamp(selectedItem.x + 0.04, 0.08, 0.92),
      y: clamp(selectedItem.y + 0.04, 0.08, 0.92),
    };
    commitOverlays((prev) => [...prev, copy]);
    setSelectedId(copy.id);
    toast('Duplicated item');
  }, [selectedItem, commitOverlays, toast]);

  const applySelectedToAllPages = useCallback(() => {
    if (!selectedItem || pageInfos.length < 2) return;
    const clones = [];
    for (let i = 0; i < pageInfos.length; i++) {
      if (i === selectedItem.pageIndex) continue;
      clones.push({ ...selectedItem, id: uid(selectedItem.type), pageIndex: i });
    }
    commitOverlays((prev) => [...prev, ...clones]);
    toast(`Stamped across all ${pageInfos.length} pages`);
  }, [selectedItem, pageInfos.length, commitOverlays, toast]);

  const moveLayer = useCallback(
    (direction) => {
      if (!selectedId) return;
      commitOverlays((prev) => {
        const idx = prev.findIndex((o) => o.id === selectedId);
        if (idx === -1) return prev;
        const target = direction === 'up' ? idx + 1 : idx - 1;
        if (target < 0 || target >= prev.length) return prev;
        const copy = [...prev];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        return copy;
      });
    },
    [selectedId, commitOverlays]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && selectedItem) {
        e.preventDefault();
        setClipboardItem({ ...selectedItem });
        toast(`Copied "${selectedItem.label || 'item'}"`);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v' && clipboardItem) {
        e.preventDefault();
        const pasted = {
          ...clipboardItem,
          id: uid(clipboardItem.type),
          pageIndex: activePage,
          x: clamp(clipboardItem.x + (clipboardItem.pageIndex === activePage ? 0.04 : 0), 0.06, 0.94),
          y: clamp(clipboardItem.y + (clipboardItem.pageIndex === activePage ? 0.04 : 0), 0.06, 0.94),
        };
        commitOverlays((prev) => [...prev, pasted]);
        setSelectedId(pasted.id);
        toast(`Pasted onto page ${activePage + 1}`);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && !editingTextId) {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (e.key === 'Escape') {
        if (cropModeId) {
          cancelCropMode();
          return;
        }
        setSelectedId(null);
        setEditingTextId(null);
        setShowNewMenu(false);
        return;
      }
      if (e.key === 'PageDown' && activePage < pageInfos.length - 1) {
        e.preventDefault();
        setActivePage((p) => Math.min(pageInfos.length - 1, p + 1));
        setSelectedId(null);
        setCropModeId(null);
        return;
      }
      if (e.key === 'PageUp' && activePage > 0) {
        e.preventDefault();
        setActivePage((p) => Math.max(0, p - 1));
        setSelectedId(null);
        setCropModeId(null);
        return;
      }
      if (selectedId && !editingTextId && !cropModeId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 0.02 : 0.005;
        setOverlays((prev) =>
          prev.map((o) => {
            if (o.id !== selectedId) return o;
            if (e.key === 'ArrowUp') return { ...o, y: clamp(o.y - step, 0.02, 0.98) };
            if (e.key === 'ArrowDown') return { ...o, y: clamp(o.y + step, 0.02, 0.98) };
            if (e.key === 'ArrowLeft') return { ...o, x: clamp(o.x - step, 0.02, 0.98) };
            if (e.key === 'ArrowRight') return { ...o, x: clamp(o.x + step, 0.02, 0.98) };
            return o;
          })
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, selectedItem, clipboardItem, editingTextId, cropModeId, cancelCropMode, activePage, pageInfos.length, undo, redo, deleteSelected, commitOverlays, toast]);

  // Pointer drag / resize / rotate handlers on the PDF page
  const startOverlayDrag = (e, item, mode = 'move') => {
    e.stopPropagation();
    if (editingTextId === item.id) return;
    setSelectedId(item.id);

    const rect = stagePaperRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const centerPxX = rect.left + item.x * rect.width;
    const centerPxY = rect.top + item.y * rect.height;
    const startAngle = Math.atan2(startY - centerPxY, startX - centerPxX) * (180 / Math.PI);

    setHistory((h) => [...h.slice(-39), overlays]);
    setFuture([]);

    dragStateRef.current = {
      id: item.id,
      mode,
      startX,
      startY,
      rectW: rect.width,
      rectH: rect.height,
      centerPxX,
      centerPxY,
      startAngle,
      orig: { ...item },
    };

    const onMove = (ev) => {
      const ds = dragStateRef.current;
      if (!ds) return;

      if (ds.mode === 'move') {
        let nx = ds.orig.x + (ev.clientX - ds.startX) / ds.rectW;
        let ny = ds.orig.y + (ev.clientY - ds.startY) / ds.rectH;
        let snapX = false;
        let snapY = false;

        if (Math.abs(nx - 0.5) < 0.015) {
          nx = 0.5;
          snapX = true;
        }
        if (Math.abs(ny - 0.5) < 0.015) {
          ny = 0.5;
          snapY = true;
        }
        setSnapGuides({ x: snapX, y: snapY });
        setOverlays((prev) =>
          prev.map((o) =>
            o.id === ds.id ? { ...o, x: clamp(nx, 0.03, 0.97), y: clamp(ny, 0.03, 0.97) } : o
          )
        );
      } else if (ds.mode === 'resize') {
        const dx = (ev.clientX - ds.startX) / ds.rectW;
        const dy = (ev.clientY - ds.startY) / ds.rectH;
        const delta = ds.orig.type === 'text' ? dx : Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const nextW = clamp(ds.orig.width + delta * (ds.orig.type === 'text' ? 1.2 : 1.6), 0.08, 0.94);
        const pageAspect = ds.rectW / ds.rectH;
        const nextH =
          ds.orig.type === 'text'
            ? ds.orig.height
            : clamp((nextW / (ds.orig.aspectRatio || 1)) * pageAspect, 0.03, 0.92);

        // Text boxes resize bounding width cleanly for natural line-wrapping (font size stays unchanged!)
        setOverlays((prev) =>
          prev.map((o) =>
            o.id === ds.id
              ? {
                  ...o,
                  width: nextW,
                  height: nextH,
                }
              : o
          )
        );
      } else if (ds.mode === 'rotate') {
        const angle = Math.atan2(ev.clientY - ds.centerPxY, ev.clientX - ds.centerPxX) * (180 / Math.PI);
        let nextRot = ds.orig.rotation + (angle - ds.startAngle);
        if (ev.shiftKey) nextRot = Math.round(nextRot / 15) * 15;
        if (Math.abs(nextRot) < 3) nextRot = 0;
        nextRot = Math.round(nextRot);
        setOverlays((prev) => prev.map((o) => (o.id === ds.id ? { ...o, rotation: nextRot } : o)));
      }
    };

    const onUp = () => {
      dragStateRef.current = null;
      setSnapGuides({ x: false, y: false });
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // File handlers
  const handleOpenPdfFile = async (file) => {
    if (!file) return;
    setIsInvoiceMode(false);
    const buf = new Uint8Array(await file.arrayBuffer());
    await loadPdfDocument(buf, file.name, true);
    toast(`Opened ${file.name}`);
  };

  const handleMergePdfFile = async (file) => {
    if (!file || !pdfBytes) return;
    const extra = new Uint8Array(await file.arrayBuffer());
    const merged = await appendPdfBytes(pdfBytes, extra);
    await loadPdfDocument(merged, docTitle, false);
    toast(`Merged pages from ${file.name}`);
  };

  const handleAddImagePage = async (file) => {
    if (!file || !pdfBytes) return;
    const rawUrl = await readFileAsDataUrl(file);
    const processed = await processImportedStamp(rawUrl, { knockoutWhite: false, maxDim: 1800 });
    const nextBytes = await appendImageAsPage(pdfBytes, processed.dataUrl);
    await loadPdfDocument(nextBytes, docTitle, false);
    setActivePage(pageInfos.length);
    toast(`Added ${file.name} as new page`);
  };

  const handleImportStampFile = async (file) => {
    if (!file) return;
    const raw = await readFileAsDataUrl(file);
    setImportName(file.name.replace(/\.[^.]+$/, ''));
    setRawImportUrl(raw);
    setLeftTab('stamps');
    toast(`Loaded stamp image "${file.name}"`);
  };

  const handleInsertImageOverlay = async (file) => {
    if (!file) return;
    const raw = await readFileAsDataUrl(file);
    const img = await loadImage(raw);
    const processed = await processImportedStamp(raw, { knockoutWhite: false, maxDim: 1400 });
    placeImageOverlay({
      dataUrl: processed.dataUrl,
      width: img.naturalWidth || processed.width,
      height: img.naturalHeight || processed.height,
      label: file.name.replace(/\.[^.]+$/, ''),
      type: 'image',
      rotation: 0,
    });
  };

  // Drag & drop files directly onto workspace
  const handleWorkspaceDrop = async (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;
    for (const file of files) {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        await handleMergePdfFile(file);
      } else if (file.type.startsWith('image/')) {
        await handleInsertImageOverlay(file);
      }
    }
  };

  // Page operations
  const handleAddBlankPage = async () => {
    if (!pdfBytes) return;
    const last = pageInfos[pageInfos.length - 1] || { width: 595.28, height: 841.89 };
    const next = await appendBlankPage(pdfBytes, last.width, last.height);
    await loadPdfDocument(next, docTitle, false);
    setActivePage(pageInfos.length);
    toast('Added blank page');
  };

  const handleRotatePage = async (idx, deg = 90) => {
    if (!pdfBytes) return;
    const next = await rotatePdfPage(pdfBytes, idx, deg);
    await loadPdfDocument(next, docTitle, false);
    toast(`Rotated page ${idx + 1}`);
  };

  const handleMovePage = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= pageInfos.length) return;
    const order = pageInfos.map((_, i) => i);
    [order[idx], order[target]] = [order[target], order[idx]];
    const next = await rebuildPdfPages(pdfBytes, order);
    commitOverlays((prev) =>
      prev.map((o) => {
        if (o.pageIndex === idx) return { ...o, pageIndex: target };
        if (o.pageIndex === target) return { ...o, pageIndex: idx };
        return o;
      })
    );
    await loadPdfDocument(next, docTitle, false);
    setActivePage(target);
  };

  const handleDuplicatePage = async (idx) => {
    const order = [];
    pageInfos.forEach((_, i) => {
      order.push(i);
      if (i === idx) order.push(i);
    });
    const next = await rebuildPdfPages(pdfBytes, order);
    commitOverlays((prev) => {
      const shifted = prev.map((o) => (o.pageIndex > idx ? { ...o, pageIndex: o.pageIndex + 1 } : o));
      const dupes = prev
        .filter((o) => o.pageIndex === idx)
        .map((o) => ({ ...o, id: uid(o.type), pageIndex: idx + 1 }));
      return [...shifted, ...dupes];
    });
    await loadPdfDocument(next, docTitle, false);
    setActivePage(idx + 1);
    toast(`Duplicated page ${idx + 1}`);
  };

  const handleDeletePage = async (idx) => {
    if (pageInfos.length <= 1) {
      toast('Document must keep at least one page');
      return;
    }
    const order = pageInfos.map((_, i) => i).filter((i) => i !== idx);
    const next = await rebuildPdfPages(pdfBytes, order);
    commitOverlays((prev) =>
      prev
        .filter((o) => o.pageIndex !== idx)
        .map((o) => (o.pageIndex > idx ? { ...o, pageIndex: o.pageIndex - 1 } : o))
    );
    await loadPdfDocument(next, docTitle, false);
    setActivePage(Math.max(0, Math.min(activePage, order.length - 1)));
    toast(`Deleted page ${idx + 1}`);
  };

  // Library helpers
  const saveToLibrary = (name, dataUrl, width, height) => {
    const entry = { id: uid('lib'), name, dataUrl, width, height };
    setSavedStamps((prev) => [entry, ...prev].slice(0, 24));
    toast(`Saved "${name}" to Stamp Library`);
  };

  const removeFromLibrary = (id) => {
    setSavedStamps((prev) => prev.filter((s) => s.id !== id));
  };

  // Open Export Settings modal
  const openExportModal = () => {
    setExportFilename(`${stripPdfExt(docTitle)}-stamped`);
    setExportScope('all');
    setShowExportModal(true);
  };

  // Export final merged PDF
  const handleExportPdf = async ({ directName, scope = 'all' } = {}) => {
    if (!pdfBytes) return;
    setIsExporting(true);
    try {
      const onlyPageIndex = scope === 'current' ? activePage : null;
      const mergedBytes = await exportMergedPdf(pdfBytes, overlays, { onlyPageIndex });
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const baseName = stripPdfExt(directName || docTitle);
      a.download = `${baseName}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setShowExportModal(false);
      toast(`Exported ${baseName}.pdf`);
    } catch (err) {
      console.error(err);
      toast('Failed to export PDF');
    } finally {
      setIsExporting(false);
    }
  };

  // Ctrl / Cmd + Scroll wheel zooming on workspace canvas
  const handleWorkspaceWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => clamp(Number((z + delta).toFixed(2)), 0.45, 2.5));
    }
  };

  const downloadStampPng = (dataUrl, name) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${(name || 'stamp').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  };

  const currentPageOverlays = overlays.filter((o) => o.pageIndex === activePage);

  const handleHomeDrop = async (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      await handleOpenPdfFile(file);
    } else if (file.type.startsWith('image/')) {
      const blank = await createTemplatePdf('blank-a4');
      await loadPdfDocument(blank, file.name.replace(/\.[^.]+$/, ''), true);
      await handleInsertImageOverlay(file);
    }
  };

  if (view === 'home') {
    const q = homeQuery.trim().toLowerCase();
    const docTools = [
      { id: 'invoice', icon: FileText, title: 'Invoice Generator', desc: 'Bill clients with line items, tax, and totals' },
      { id: 'quote', icon: FileSpreadsheet, title: 'Quote / Estimate', desc: 'Send pricing estimates before work starts' },
      { id: 'receipt', icon: Receipt, title: 'Receipt Generator', desc: 'Confirm payments received and stamp PAID' },
      { id: 'po', icon: FilePlus2, title: 'Purchase Order', desc: 'Send formal item orders to suppliers' },
      { id: 'packing', icon: Package, title: 'Packing Slip', desc: 'List shipped items and quantities without prices' },
      { id: 'proforma', icon: FileText, title: 'Proforma Invoice', desc: 'Preliminary invoice for quotes and customs' },
      { id: 'credit', icon: Receipt, title: 'Credit Note', desc: 'Credit notes for refunds and invoice corrections' },
    ].filter((t) => !q || `${t.title} ${t.desc}`.toLowerCase().includes(q));

    const calcTools = BUSINESS_CALC_LIST.filter(
      (t) => !q || `${t.title} ${t.desc}`.toLowerCase().includes(q)
    );

    const pdfTools = [
      { id: 'open', icon: Stamp, title: 'Stamp & Sign PDF', desc: 'Open a PDF to add stamps, signatures, or text', action: () => openPdfInputRef.current?.click() },
      { id: 'checker', icon: FileSearch, title: 'PDF Checker', desc: 'SHA-256 fingerprint, metadata, fields & edit history', action: () => setShowPdfChecker(true) },
      { id: 'merge', icon: Layers, title: 'Quick Merge PDFs', desc: 'Combine 2 or more PDFs and reorder them', action: () => setActiveQuickTool('merge') },
      { id: 'split', icon: Scissors, title: 'Split / Extract Pages', desc: 'Pull specific pages or ranges into a new PDF', action: () => setActiveQuickTool('split') },
      { id: 'watermark', icon: Droplets, title: 'Watermark PDF', desc: 'Add text watermark across every page at once', action: () => setActiveQuickTool('watermark') },
      { id: 'cert', icon: ShieldCheck, title: 'Certificate Template', desc: 'Editable approval certificate ready to seal', action: () => handleStartTemplate('certificate', 'Certificate') },
    ].filter((t) => !q || `${t.title} ${t.desc}`.toLowerCase().includes(q));

    return (
      <div
        className={`landing-shell ${isDraggingFile ? 'drop-active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDraggingFile) setIsDraggingFile(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setIsDraggingFile(false);
        }}
        onDrop={handleHomeDrop}
      >
        <input
          ref={openPdfInputRef}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => {
            handleOpenPdfFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <header className="landing-header">
          <div className="brand">
            <span className="brand-mark">
              <StampPressLogo />
            </span>
            <span className="brand-name">StampPress</span>
          </div>
          <div className="landing-header-right">
            <span className="privacy-pill">
              <ShieldCheck size={13} /> 100% local &amp; private
            </span>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        <main className="landing-main">
          <div className="home-top-row">
            <div>
              <h1>Business PDF &amp; Stamp Tools</h1>
              <p>Create editable documents, combine or inspect PDFs, and stamp them locally.</p>
            </div>
            <div className="home-top-actions">
              <label className="home-search">
                <Search size={14} className="home-search-icon" />
                <input
                  type="text"
                  placeholder="Search tools…"
                  value={homeQuery}
                  onChange={(e) => setHomeQuery(e.target.value)}
                />
                {homeQuery && (
                  <button type="button" className="icon-btn-xs" onClick={() => setHomeQuery('')}>
                    <X size={12} />
                  </button>
                )}
              </label>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleStartTemplate('blank-a4', 'Blank Document')}
              >
                <Plus size={14} /> Blank PDF
              </button>
            </div>
          </div>

          <button
            type="button"
            className="home-drop-bar"
            onClick={() => openPdfInputRef.current?.click()}
          >
            <div className="home-drop-left">
              <span className="home-drop-icon">
                <Upload size={20} />
              </span>
              <div>
                <strong>Open a PDF to stamp, sign, or edit</strong>
                <span>Drop any PDF here or click to browse — nothing is uploaded</span>
              </div>
            </div>
            <span className="btn btn-primary btn-sm">Choose PDF</span>
          </button>

          {docTools.length > 0 && (
            <section className="landing-tools">
              <div className="landing-section-head">
                <h2>Document Builders</h2>
                {pdfBytes && (
                  <button type="button" className="btn btn-outline btn-xs" onClick={() => setView('editor')}>
                    Return to open document
                  </button>
                )}
              </div>
              <div className="quick-tools-grid">
                {docTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      className="quick-tool-card"
                      onClick={() => handleStartTemplate(tool.id, tool.title.replace(' Generator', ''))}
                    >
                      <span className="quick-tool-icon">
                        <Icon size={18} />
                      </span>
                      <div className="quick-tool-body">
                        <strong>{tool.title}</strong>
                        <span>{tool.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {pdfTools.length > 0 && (
            <section className="landing-tools">
              <div className="landing-section-head">
                <h2>Quick PDF Tools</h2>
              </div>
              <div className="quick-tools-grid">
                {pdfTools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button key={tool.id} type="button" className="quick-tool-card" onClick={tool.action}>
                      <span className="quick-tool-icon">
                        <Icon size={18} />
                      </span>
                      <div className="quick-tool-body">
                        <strong>{tool.title}</strong>
                        <span>{tool.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {calcTools.length > 0 && (
            <section className="landing-tools">
              <div className="landing-section-head">
                <h2>Business Calculators &amp; Utilities ({calcTools.length})</h2>
              </div>
              <div className="quick-tools-grid">
                {calcTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    className="quick-tool-card"
                    onClick={() => setActiveBizCalc(tool.id)}
                  >
                    <div className="quick-tool-body">
                      <strong>{tool.title}</strong>
                      <span>{tool.desc}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {docTools.length === 0 && pdfTools.length === 0 && calcTools.length === 0 && (
            <div className="home-no-results">
              No tools match “{homeQuery}”.
            </div>
          )}
        </main>

        {showPdfChecker && (
          <PdfChecker
            onClose={() => setShowPdfChecker(false)}
            onOpenInEditor={(file) => handleOpenPdfFile(file)}
          />
        )}
        {activeQuickTool === 'merge' && <QuickMergeModal onClose={() => setActiveQuickTool(null)} />}
        {activeQuickTool === 'split' && <SplitPdfModal onClose={() => setActiveQuickTool(null)} />}
        {activeQuickTool === 'watermark' && <WatermarkPdfModal onClose={() => setActiveQuickTool(null)} />}
        {activeBizCalc && (
          <BusinessToolsModal
            toolId={activeBizCalc}
            onClose={() => setActiveBizCalc(null)}
            onCreateInvoiceFromTimesheet={async (items) => {
              const fresh = { ...createDefaultInvoiceData('invoice'), items };
              setInvoiceData(fresh);
              setIsInvoiceMode(true);
              const bytes = await generateInvoicePdf(fresh);
              await loadPdfDocument(bytes, 'Timesheet Invoice', true, []);
              toast('Created invoice from timesheet');
            }}
          />
        )}

        {isDraggingFile && (
          <div className="drop-overlay">
            <div className="drop-overlay-card">
              <Upload size={28} />
              <p>Drop your PDF to open it in StampPress</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="studio-shell"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingFile) setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFile(false);
      }}
      onDrop={handleWorkspaceDrop}
    >
      {/* Hidden File Inputs */}
      <input
        ref={openPdfInputRef}
        type="file"
        accept="application/pdf"
        hidden
        onChange={(e) => {
          handleOpenPdfFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={mergePdfInputRef}
        type="file"
        accept="application/pdf"
        hidden
        onChange={(e) => {
          handleMergePdfFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={importStampInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        hidden
        onChange={(e) => {
          handleImportStampFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={insertImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        hidden
        onChange={(e) => {
          handleInsertImageOverlay(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={addImagePageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(e) => {
          handleAddImagePage(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Toolbar */}
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand brand-btn"
            onClick={() => setView('home')}
            title="Back to home"
          >
            <span className="brand-mark">
              <StampPressLogo />
            </span>
            <span className="brand-name">StampPress</span>
          </button>

          <div className="divider-v" />

          <label className="doc-title-wrap" title="Click to rename document">
            <Pencil size={12} className="doc-title-icon" />
            <input
              className="doc-title-input"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              aria-label="Document name"
            />
            <span className="doc-title-ext">.pdf</span>
          </label>

          <div className="topbar-menu-wrap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowNewMenu((v) => !v)}
            >
              <FilePlus2 size={15} /> New
            </button>
            {showNewMenu && (
              <div className="dropdown-menu">
                {[
                  { id: 'letterhead', label: 'Ready-to-Stamp Sheet (A4)' },
                  { id: 'invoice', label: 'Invoice Template (A4)' },
                  { id: 'certificate', label: 'Certificate Template (A4)' },
                  { id: 'blank-a4', label: 'Blank A4 Page' },
                  { id: 'letter', label: 'Blank US Letter' },
                ].map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setShowNewMenu(false);
                      handleStartTemplate(tpl.id, tpl.label);
                    }}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => openPdfInputRef.current?.click()}
          >
            <FileUp size={15} /> Open PDF
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => mergePdfInputRef.current?.click()}
            title="Append another PDF's pages"
          >
            <Plus size={15} /> Merge PDF
          </button>
        </div>

        <div className="topbar-right">
          <div className="tool-group">
            <button
              type="button"
              className="icon-btn"
              onClick={undo}
              disabled={history.length === 0}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={redo}
              disabled={future.length === 0}
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 size={16} />
            </button>
          </div>

          <div className="tool-group zoom-group">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setZoom((z) => clamp(Number((z - 0.1).toFixed(2)), 0.5, 2))}
              title="Zoom out"
            >
              <Minus size={14} />
            </button>
            <button type="button" className="zoom-readout" onClick={() => setZoom(1)} title="Fit to width (100%)">
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setZoom((z) => clamp(Number((z + 0.1).toFixed(2)), 0.5, 2))}
              title="Zoom in"
            >
              <Plus size={14} />
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowShortcuts(true)}
            title="Keyboard shortcuts & help"
            aria-label="Keyboard shortcuts"
          >
            <HelpCircle size={16} />
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm export-btn"
            onClick={openExportModal}
            disabled={isExporting || !pdfBytes}
          >
            <Download size={15} />
            {isExporting ? 'Exporting…' : 'Export PDF'}
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio */}
      <div className="studio-body">
        {/* Left Sidebar: Stamp | Merge | Edit */}
        <aside className="sidebar-left">
          <div className="tab-bar tab-bar-3">
            <button
              type="button"
              className={`tab-btn ${leftTab === 'stamps' ? 'active' : ''}`}
              onClick={() => setLeftTab('stamps')}
            >
              <Stamp size={14} /> Stamp
            </button>
            <button
              type="button"
              className={`tab-btn ${leftTab === 'insert' ? 'active' : ''}`}
              onClick={() => setLeftTab('insert')}
            >
              <ImagePlus size={14} /> Merge
            </button>
            <button
              type="button"
              className={`tab-btn ${leftTab === 'edit' ? 'active' : ''}`}
              onClick={() => setLeftTab('edit')}
            >
              <Type size={14} /> Edit
            </button>
          </div>

          <div className="sidebar-scroll">
            {/* STAMP TAB */}
            {leftTab === 'stamps' && (
              <div className="panel-stack">
                {/* Custom Stamp Importer */}
                <section className="panel-section">
                  <div className="section-head">
                    <h3>Import Custom Stamp</h3>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => importStampInputRef.current?.click()}
                    >
                      <Upload size={12} /> Choose File
                    </button>
                  </div>
                  <p className="hint-text">PNG, JPG, WebP, or SVG. White paper backgrounds can be removed automatically.</p>

                  {processedImport ? (
                    <div className="import-preview-card">
                      <div className="checker-box preview-stage">
                        <img src={processedImport.dataUrl} alt={importName} />
                      </div>
                      <label className="field-row">
                        <span>Name</span>
                        <input
                          type="text"
                          className="input-sm"
                          value={importName}
                          onChange={(e) => setImportName(e.target.value)}
                        />
                      </label>
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={knockoutWhite}
                          onChange={(e) => setKnockoutWhite(e.target.checked)}
                        />
                        <span>Remove white background</span>
                      </label>
                      {knockoutWhite && (
                        <label className="slider-row">
                          <span>Threshold</span>
                          <input
                            type="range"
                            min="160"
                            max="252"
                            value={knockoutThreshold}
                            onChange={(e) => setKnockoutThreshold(Number(e.target.value))}
                          />
                          <span className="mono-val">{knockoutThreshold}</span>
                        </label>
                      )}
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm flex-1"
                          onClick={() =>
                            placeImageOverlay({
                              dataUrl: processedImport.dataUrl,
                              width: processedImport.width,
                              height: processedImport.height,
                              label: importName || 'Custom Stamp',
                              type: 'stamp',
                              rotation: 0,
                            })
                          }
                        >
                          <Plus size={14} /> Place on Page
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            saveToLibrary(
                              importName || 'Custom Stamp',
                              processedImport.dataUrl,
                              processedImport.width,
                              processedImport.height
                            )
                          }
                          title="Save to Library"
                        >
                          <Save size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setRawImportUrl(null)}
                          title="Clear"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="upload-dropzone"
                      onClick={() => importStampInputRef.current?.click()}
                    >
                      <Upload size={18} />
                      <span>Upload stamp image</span>
                    </button>
                  )}
                </section>

                {/* Built-in Stamp Designer */}
                <section className="panel-section">
                  <div className="section-head">
                    <h3>Custom Stamp Maker</h3>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Download stamp as PNG"
                      onClick={() => downloadStampPng(designerPreview.dataUrl, designer.label)}
                    >
                      <Download size={14} />
                    </button>
                  </div>

                  <div className="checker-box preview-stage">
                    <img src={designerPreview.dataUrl} alt={designer.label} />
                  </div>

                  <div className="form-grid">
                    <label className="field-col">
                      <span>Main text</span>
                      <input
                        type="text"
                        className="input-sm"
                        value={designer.label}
                        onChange={(e) => setDesigner((d) => ({ ...d, label: e.target.value }))}
                      />
                    </label>
                    <label className="field-col">
                      <span>Subtitle</span>
                      <input
                        type="text"
                        className="input-sm"
                        placeholder="Optional line"
                        value={designer.subtitle}
                        onChange={(e) => setDesigner((d) => ({ ...d, subtitle: e.target.value }))}
                      />
                    </label>
                  </div>

                  <div className="field-row">
                    <span>Shape</span>
                    <div className="pill-group">
                      {[
                        { id: 'rect-double', label: 'Box' },
                        { id: 'rounded', label: 'Round' },
                        { id: 'pill', label: 'Pill' },
                        { id: 'circle', label: 'Seal' },
                        { id: 'slash', label: 'Line' },
                      ].map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className={`pill-btn ${designer.shape === s.id ? 'active' : ''}`}
                          onClick={() => setDesigner((d) => ({ ...d, shape: s.id }))}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-row">
                    <span>Font</span>
                    <div className="pill-group">
                      {[
                        { id: 'sans', label: 'Sans' },
                        { id: 'serif', label: 'Serif' },
                        { id: 'mono', label: 'Mono' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          className={`pill-btn ${designer.font === f.id ? 'active' : ''}`}
                          onClick={() => setDesigner((d) => ({ ...d, font: f.id }))}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-row">
                    <span>Ink</span>
                    <div className="color-dots">
                      {STAMP_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          className={`color-dot ${designer.color === c.value ? 'active' : ''}`}
                          style={{ backgroundColor: c.value }}
                          onClick={() => setDesigner((d) => ({ ...d, color: c.value }))}
                          title={c.name}
                        />
                      ))}
                      <ColorPicker
                        value={designer.color}
                        onChange={(hex) => setDesigner((d) => ({ ...d, color: hex }))}
                        title="Custom ink color"
                      />
                    </div>
                  </div>

                  <div className="checkbox-row">
                    <label className="checkbox-row compact">
                      <input
                        type="checkbox"
                        checked={designer.includeDate}
                        onChange={(e) => setDesigner((d) => ({ ...d, includeDate: e.target.checked }))}
                      />
                      <span>Include date</span>
                    </label>
                    {designer.includeDate && (
                      <DatePicker
                        value={dateIso}
                        onChange={(iso) => {
                          setDateIso(iso);
                          setDesigner((d) => ({ ...d, dateText: formatIsoToStampDate(iso) }));
                        }}
                      />
                    )}
                  </div>

                  <label className="slider-row">
                    <span>Texture</span>
                    <input
                      type="range"
                      min="0"
                      max="0.7"
                      step="0.02"
                      value={designer.distress}
                      onChange={(e) => setDesigner((d) => ({ ...d, distress: Number(e.target.value) }))}
                    />
                    <span className="mono-val">{Math.round(designer.distress * 100)}%</span>
                  </label>

                  <div className="btn-row">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm flex-1"
                      onClick={() =>
                        placeImageOverlay({
                          dataUrl: designerPreview.dataUrl,
                          width: designerPreview.width,
                          height: designerPreview.height,
                          label: designer.label || 'Stamp',
                          type: 'stamp',
                          rotation: designer.shape === 'circle' ? -4 : -7,
                        })
                      }
                    >
                      <Plus size={14} /> Stamp Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        saveToLibrary(
                          designer.label || 'Stamp',
                          designerPreview.dataUrl,
                          designerPreview.width,
                          designerPreview.height
                        )
                      }
                      title="Save to Library"
                    >
                      <Save size={14} />
                    </button>
                  </div>
                </section>

                {/* Saved Stamp Library */}
                {savedStamps.length > 0 && (
                  <section className="panel-section">
                    <div className="section-head">
                      <h3>Saved Library ({savedStamps.length})</h3>
                    </div>
                    <div className="preset-grid">
                      {savedStamps.map((s) => (
                        <div key={s.id} className="preset-card">
                          <button
                            type="button"
                            className="preset-card-btn checker-box"
                            onClick={() =>
                              placeImageOverlay({
                                dataUrl: s.dataUrl,
                                width: s.width,
                                height: s.height,
                                label: s.name,
                                type: 'stamp',
                                rotation: -5,
                              })
                            }
                            title={`Place "${s.name}"`}
                          >
                            <img src={s.dataUrl} alt={s.name} />
                          </button>
                          <button
                            type="button"
                            className="preset-remove"
                            onClick={() => removeFromLibrary(s.id)}
                            title="Remove from library"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Quick Presets */}
                <section className="panel-section">
                  <div className="section-head">
                    <h3>Quick Presets</h3>
                  </div>
                  <div className="preset-grid">
                    {presetPreviews.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="preset-card preset-card-btn checker-box"
                        onClick={() =>
                          placeImageOverlay({
                            dataUrl: p.preview.dataUrl,
                            width: p.preview.width,
                            height: p.preview.height,
                            label: p.label,
                            type: 'stamp',
                            rotation: p.shape === 'circle' ? -3 : -8,
                          })
                        }
                        title={`Stamp "${p.label}"`}
                      >
                        <img src={p.preview.dataUrl} alt={p.label} />
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* MERGE / INSERT TAB */}
            {leftTab === 'insert' && (
              <div className="panel-stack">
                <section className="panel-section">
                  <h3>Merge Image, Logo or Scan</h3>
                  <p className="hint-text">Overlay any PNG, JPG, WebP, or SVG onto the current page, or append it as its own page.</p>
                  <div className="btn-col">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => insertImageInputRef.current?.click()}
                    >
                      <ImagePlus size={15} /> Overlay Image on Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => addImagePageInputRef.current?.click()}
                    >
                      <FilePlus2 size={15} /> Add Image as New Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => mergePdfInputRef.current?.click()}
                    >
                      <FileUp size={15} /> Merge Another PDF
                    </button>
                  </div>
                </section>

                <section className="panel-section">
                  <div className="section-head">
                    <h3>
                      <PenTool size={13} className="inline-icon" /> Draw Signature
                    </h3>
                  </div>
                  <SignaturePad
                    onInsert={({ dataUrl, width, height, label }) =>
                      placeImageOverlay({ dataUrl, width, height, label, type: 'signature', rotation: 0 })
                    }
                  />
                </section>
              </div>
            )}

            {/* EDIT TAB */}
            {leftTab === 'edit' && (
              <div className="panel-stack">
                <section className="panel-section">
                  <h3>
                    <Type size={13} className="inline-icon" /> Add Editable Text
                  </h3>
                  <textarea
                    className="textarea-sm"
                    rows={2}
                    value={textDraft}
                    onChange={(e) => setTextDraft(e.target.value)}
                    placeholder="Type text to add to the page"
                  />
                  <div className="field-row">
                    <div className="color-dots">
                      {['#111827', '#2563eb', '#1e3a8a', '#166534', '#c81e1e'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`color-dot ${textColor === c ? 'active' : ''}`}
                          style={{ backgroundColor: c }}
                          onClick={() => setTextColor(c)}
                        />
                      ))}
                      <ColorPicker value={textColor} onChange={setTextColor} title="Custom text color" />
                    </div>
                    <label className="checkbox-row compact">
                      <input
                        type="checkbox"
                        checked={textBold}
                        onChange={(e) => setTextBold(e.target.checked)}
                      />
                      <span>Bold</span>
                    </label>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm full-w" onClick={placeTextOverlay}>
                    <Plus size={14} /> Add Text Box
                  </button>
                </section>

                <section className="panel-section">
                  <h3>Quick Text Blocks</h3>
                  <div className="block-grid">
                    {[
                      { label: 'Heading', text: 'Document Heading', size: 0.036, bold: true, align: 'left' },
                      { label: 'Date', text: formatStampDate(), size: 0.019, bold: false, align: 'left' },
                      { label: 'Address', text: 'Name\nStreet Address\nCity, State ZIP', size: 0.017, bold: false, align: 'left' },
                      { label: 'Note', text: 'Note: Add details here.', size: 0.017, bold: false, align: 'left' },
                    ].map((blk) => (
                      <button
                        key={blk.label}
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => {
                          const item = {
                            id: uid('text'),
                            type: 'text',
                            label: blk.label,
                            text: blk.text,
                            color: '#111827',
                            bold: blk.bold,
                            align: blk.align,
                            fontSizeRatio: blk.size,
                            pageIndex: activePage,
                            x: 0.42,
                            y: 0.35,
                            width: 0.44,
                            height: 0.06,
                            rotation: 0,
                            opacity: 1,
                            blendMode: 'normal',
                          };
                          commitOverlays((prev) => [...prev, item]);
                          setSelectedId(item.id);
                          toast(`Added ${blk.label} — double-click to edit`);
                        }}
                      >
                        <Plus size={11} /> {blk.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="panel-section">
                  <h3>Insert Table</h3>
                  <TableBuilder
                    onInsert={({ dataUrl, width, height, label, type, rotation }) =>
                      placeImageOverlay({ dataUrl, width, height, label, type, rotation })
                    }
                  />
                </section>

                <section className="panel-section">
                  <h3>On Page {activePage + 1} ({currentPageOverlays.length})</h3>
                  {currentPageOverlays.length === 0 ? (
                    <p className="hint-text">No text or stamps on this page yet.</p>
                  ) : (
                    <div className="layer-list">
                      {currentPageOverlays.map((ov) => (
                        <div
                          key={ov.id}
                          className="layer-row"
                          onClick={() => {
                            setSelectedId(ov.id);
                            if (ov.type === 'text') setEditingTextId(ov.id);
                          }}
                          title="Click to select and edit"
                        >
                          <div className="layer-row-thumb">
                            {ov.type === 'text' ? <Type size={12} /> : <img src={ov.dataUrl} alt="" />}
                          </div>
                          <span className="layer-row-label">{ov.label || ov.text || ov.type}</span>
                          <button
                            type="button"
                            className="icon-btn-xs danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitOverlays((prev) => prev.filter((o) => o.id !== ov.id));
                            }}
                            title="Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

          </div>
        </aside>

        {/* Center Canvas Workspace */}
        <main
          className={`workspace ${isDraggingFile ? 'drop-active' : ''}`}
          onWheel={handleWorkspaceWheel}
          onClick={() => {
            setSelectedId(null);
            setEditingTextId(null);
            setShowNewMenu(false);
          }}
        >
          {isDraggingFile && (
            <div className="drop-overlay">
              <div className="drop-overlay-card">
                <Upload size={28} />
                <p>Drop PDF to merge pages, or drop an image to place on Page {activePage + 1}</p>
              </div>
            </div>
          )}

          <div
            ref={stagePaperRef}
            className="paper-sheet"
            style={{ width: `${paperSize.width}px`, height: `${paperSize.height}px` }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={() => {
              setSelectedId(null);
              setEditingTextId(null);
            }}
          >
            <canvas ref={pdfCanvasRef} className="pdf-canvas" />

            {/* Alignment Snap Guides */}
            {snapGuides.x && <div className="snap-guide snap-x" />}
            {snapGuides.y && <div className="snap-guide snap-y" />}

            {/* Overlays */}
            {currentPageOverlays.map((item) => {
              const isSelected = item.id === selectedId;
              const isEditing = item.id === editingTextId;
              const isCropping = item.id === cropModeId;

              return (
                <div
                  key={item.id}
                  className={`overlay-item ${isSelected ? 'selected' : ''} ${isCropping ? 'cropping' : ''}`}
                  style={{
                    left: `${item.x * 100}%`,
                    top: `${item.y * 100}%`,
                    width: `${item.width * 100}%`,
                    height: item.type === 'text' ? 'auto' : `${item.height * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${item.rotation || 0}deg)`,
                    opacity: item.opacity ?? 1,
                    mixBlendMode: isCropping ? 'normal' : item.blendMode || 'normal',
                  }}
                  onPointerDown={(e) => {
                    if (isCropping) {
                      e.stopPropagation();
                      return;
                    }
                    startOverlayDrag(e, item, 'move');
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (item.type === 'text') {
                      setEditingTextId(item.id);
                    } else {
                      enterCropMode(item);
                    }
                  }}
                >
                  {item.type === 'text' ? (
                    isEditing ? (
                      <textarea
                        autoFocus
                        className="overlay-text-editor"
                        style={{
                          fontSize: `${(item.fontSizeRatio || 0.028) * paperSize.width}px`,
                          color: item.color || '#111827',
                          fontWeight: item.bold ? 700 : 400,
                          fontStyle: item.italic ? 'italic' : 'normal',
                          fontFamily:
                            item.fontFamily === 'serif'
                              ? '"Playfair Display", Georgia, serif'
                              : item.fontFamily === 'mono'
                                ? '"IBM Plex Mono", monospace'
                                : '"Inter", system-ui, sans-serif',
                          textAlign: item.align || 'left',
                          lineHeight: item.lineHeight || 1.28,
                        }}
                        value={item.text}
                        onChange={(e) => updateSelected({ text: e.target.value })}
                        onBlur={() => setEditingTextId(null)}
                      />
                    ) : (
                      <div
                        className="overlay-text"
                        style={{
                          fontSize: `${(item.fontSizeRatio || 0.028) * paperSize.width}px`,
                          color: item.color || '#111827',
                          fontWeight: item.bold ? 700 : 400,
                          fontStyle: item.italic ? 'italic' : 'normal',
                          fontFamily:
                            item.fontFamily === 'serif'
                              ? '"Playfair Display", Georgia, serif'
                              : item.fontFamily === 'mono'
                                ? '"IBM Plex Mono", monospace'
                                : '"Inter", system-ui, sans-serif',
                          textAlign: item.align || 'left',
                          lineHeight: item.lineHeight || 1.28,
                        }}
                      >
                        {item.text}
                      </div>
                    )
                  ) : (
                    <img src={item.dataUrl} alt={item.label} draggable={false} />
                  )}

                  {isCropping && (
                    <>
                      <div className="crop-stage">
                        <div
                          className="crop-frame"
                          style={{
                            top: `${cropBox.top * 100}%`,
                            right: `${cropBox.right * 100}%`,
                            bottom: `${cropBox.bottom * 100}%`,
                            left: `${cropBox.left * 100}%`,
                          }}
                        >
                          <div className="crop-handle crop-n" onPointerDown={(e) => startCropDrag(e, item, 'n')} />
                          <div className="crop-handle crop-s" onPointerDown={(e) => startCropDrag(e, item, 's')} />
                          <div className="crop-handle crop-e" onPointerDown={(e) => startCropDrag(e, item, 'e')} />
                          <div className="crop-handle crop-w" onPointerDown={(e) => startCropDrag(e, item, 'w')} />
                          <div className="crop-handle crop-nw" onPointerDown={(e) => startCropDrag(e, item, 'nw')} />
                          <div className="crop-handle crop-ne" onPointerDown={(e) => startCropDrag(e, item, 'ne')} />
                          <div className="crop-handle crop-sw" onPointerDown={(e) => startCropDrag(e, item, 'sw')} />
                          <div className="crop-handle crop-se" onPointerDown={(e) => startCropDrag(e, item, 'se')} />
                        </div>
                      </div>
                      <div className="crop-float-bar" onPointerDown={(e) => e.stopPropagation()}>
                        <button type="button" className="btn btn-primary btn-xs" onClick={applyCrop}>
                          <Check size={12} /> Apply
                        </button>
                        <button type="button" className="btn btn-outline btn-xs" onClick={autoTrimCrop}>
                          <Sparkles size={11} /> Auto-Trim
                        </button>
                        <button type="button" className="btn btn-ghost btn-xs" onClick={cancelCropMode}>
                          Cancel
                        </button>
                      </div>
                    </>
                  )}

                  {isSelected && !isCropping && (
                    <>
                      <div
                        className="handle handle-rotate"
                        title="Drag to rotate (hold Shift for 15° steps)"
                        onPointerDown={(e) => startOverlayDrag(e, item, 'rotate')}
                      >
                        <RotateCw size={11} />
                      </div>
                      <div className="rotate-stem" />
                      <div
                        className="handle handle-se"
                        title="Drag to resize"
                        onPointerDown={(e) => startOverlayDrag(e, item, 'resize')}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="page-pill">
            <button
              type="button"
              className="page-nav-btn"
              disabled={activePage <= 0}
              onClick={(e) => {
                e.stopPropagation();
                setActivePage((p) => Math.max(0, p - 1));
                setSelectedId(null);
                setCropModeId(null);
              }}
              title="Previous page (PageUp)"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="page-pill-text">
              Page {activePage + 1} of {pageInfos.length || 1}
            </span>
            <button
              type="button"
              className="page-nav-btn"
              disabled={activePage >= pageInfos.length - 1}
              onClick={(e) => {
                e.stopPropagation();
                setActivePage((p) => Math.min(pageInfos.length - 1, p + 1));
                setSelectedId(null);
                setCropModeId(null);
              }}
              title="Next page (PageDown)"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </main>

        {/* Right Inspector */}
        <aside className={`sidebar-right ${isInvoiceMode && !selectedItem ? 'sidebar-right-wide' : ''}`}>
          {selectedItem ? (
            <div className="inspector">
              <div className="inspector-head">
                <span className="inspector-type">{selectedItem.type}</span>
                <h3>{selectedItem.label || 'Selected Item'}</h3>
              </div>

              <div className="panel-section">
                <label className="slider-row">
                  <span>Opacity</span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.02"
                    value={selectedItem.opacity ?? 1}
                    onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
                  />
                  <span className="mono-val">{Math.round((selectedItem.opacity ?? 1) * 100)}%</span>
                </label>

                <label className="slider-row">
                  <span>Rotation</span>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="1"
                    value={selectedItem.rotation || 0}
                    onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                  />
                  <span className="mono-val">{selectedItem.rotation || 0}°</span>
                </label>

                <div className="quick-angles">
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => updateSelected({ rotation: (selectedItem.rotation || 0) - 15 }, true)}
                  >
                    <RotateCcw size={11} /> 15°
                  </button>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => updateSelected({ rotation: 0 }, true)}
                  >
                    0°
                  </button>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => updateSelected({ rotation: (selectedItem.rotation || 0) + 15 }, true)}
                  >
                    <RotateCw size={11} /> 15°
                  </button>
                </div>

                <label className="slider-row">
                  <span>Scale</span>
                  <input
                    type="range"
                    min="0.08"
                    max="0.9"
                    step="0.01"
                    value={selectedItem.width}
                    onChange={(e) => {
                      const nextW = Number(e.target.value);
                      const pageAspect = paperSize.width / paperSize.height;
                      updateSelected({
                        width: nextW,
                        ...(selectedItem.type !== 'text'
                          ? { height: (nextW / (selectedItem.aspectRatio || 1)) * pageAspect }
                          : {}),
                      });
                    }}
                  />
                  <span className="mono-val">{Math.round(selectedItem.width * 100)}%</span>
                </label>

                {selectedItem.type !== 'text' && (
                  <div className="field-row">
                    <span>Ink Blend</span>
                    <div className="pill-group">
                      <button
                        type="button"
                        className={`pill-btn ${selectedItem.blendMode !== 'multiply' ? 'active' : ''}`}
                        onClick={() => updateSelected({ blendMode: 'normal' }, true)}
                      >
                        Normal
                      </button>
                      <button
                        type="button"
                        className={`pill-btn ${selectedItem.blendMode === 'multiply' ? 'active' : ''}`}
                        onClick={() => updateSelected({ blendMode: 'multiply' }, true)}
                      >
                        Multiply
                      </button>
                    </div>
                  </div>
                )}

                {selectedItem.type === 'text' && (
                  <>
                    <label className="field-col">
                      <span>Text</span>
                      <textarea
                        className="textarea-sm"
                        rows={3}
                        value={selectedItem.text}
                        onChange={(e) => updateSelected({ text: e.target.value })}
                      />
                    </label>
                    <label className="slider-row">
                      <span>Size</span>
                      <input
                        type="range"
                        min="0.014"
                        max="0.08"
                        step="0.002"
                        value={selectedItem.fontSizeRatio || 0.028}
                        onChange={(e) => updateSelected({ fontSizeRatio: Number(e.target.value) })}
                      />
                      <span className="mono-val">{Math.round((selectedItem.fontSizeRatio || 0.028) * 595)}pt</span>
                    </label>
                    <div className="field-row">
                      <span>Font</span>
                      <div className="pill-group">
                        {[
                          { id: 'sans', label: 'Sans' },
                          { id: 'serif', label: 'Serif' },
                          { id: 'mono', label: 'Mono' },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            className={`pill-btn ${(selectedItem.fontFamily || 'sans') === f.id ? 'active' : ''}`}
                            onClick={() => updateSelected({ fontFamily: f.id }, true)}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field-row">
                      <span>Heading</span>
                      <div className="pill-group">
                        {[
                          { label: 'H1', size: 0.044, bold: true },
                          { label: 'H2', size: 0.03, bold: true },
                          { label: 'Body', size: 0.019, bold: false },
                          { label: 'Cap', size: 0.014, bold: false },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            className="pill-btn"
                            onClick={() =>
                              updateSelected({ fontSizeRatio: preset.size, bold: preset.bold }, true)
                            }
                            title={`Apply ${preset.label} style`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field-row">
                      <span>Page Align</span>
                      <div className="pill-group">
                        <button
                          type="button"
                          className="pill-btn"
                          onClick={() =>
                            updateSelected({ x: clamp(selectedItem.width / 2 + 0.08, 0.08, 0.92), align: 'left' }, true)
                          }
                          title="Snap to left margin"
                        >
                          Left
                        </button>
                        <button
                          type="button"
                          className="pill-btn"
                          onClick={() => updateSelected({ x: 0.5, align: 'center' }, true)}
                          title="Center on page"
                        >
                          Center
                        </button>
                        <button
                          type="button"
                          className="pill-btn"
                          onClick={() =>
                            updateSelected({ x: clamp(0.92 - selectedItem.width / 2, 0.08, 0.92), align: 'right' }, true)
                          }
                          title="Snap to right margin"
                        >
                          Right
                        </button>
                      </div>
                    </div>
                    <div className="field-row">
                      <span>Style</span>
                      <div className="pill-group">
                        <button
                          type="button"
                          className={`pill-btn ${selectedItem.bold ? 'active' : ''}`}
                          onClick={() => updateSelected({ bold: !selectedItem.bold }, true)}
                        >
                          <strong>B</strong>
                        </button>
                        <button
                          type="button"
                          className={`pill-btn ${selectedItem.italic ? 'active' : ''}`}
                          onClick={() => updateSelected({ italic: !selectedItem.italic }, true)}
                        >
                          <em>I</em>
                        </button>
                      </div>
                      <div className="pill-group">
                        {['left', 'center', 'right'].map((al) => (
                          <button
                            key={al}
                            type="button"
                            className={`pill-btn ${(selectedItem.align || 'left') === al ? 'active' : ''}`}
                            onClick={() => updateSelected({ align: al }, true)}
                            title={`Align ${al}`}
                          >
                            {al[0].toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field-row">
                      <span>Color</span>
                      <ColorPicker
                        value={selectedItem.color || '#111827'}
                        onChange={(hex) => updateSelected({ color: hex })}
                        title="Text color"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="panel-section">
                <h3>Order &amp; Actions</h3>
                <div className="btn-row">
                  <button type="button" className="btn btn-outline btn-xs flex-1" onClick={() => moveLayer('up')}>
                    <ArrowUp size={12} /> Forward
                  </button>
                  <button type="button" className="btn btn-outline btn-xs flex-1" onClick={() => moveLayer('down')}>
                    <ArrowDown size={12} /> Back
                  </button>
                </div>

                <div className="btn-col mt-8">
                  {selectedItem.type !== 'text' && (
                    cropModeId === selectedItem.id ? (
                      <div className="crop-inspector-box">
                        <div className="btn-row">
                          <button type="button" className="btn btn-primary btn-sm flex-1" onClick={applyCrop}>
                            <Check size={14} /> Apply Crop
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={cancelCropMode}>
                            Cancel
                          </button>
                        </div>
                        <button type="button" className="btn btn-outline btn-xs full-w" onClick={autoTrimCrop}>
                          <Sparkles size={12} /> Auto-Trim Whitespace
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => enterCropMode(selectedItem)}
                      >
                        <Crop size={14} /> Crop Image
                      </button>
                    )
                  )}
                  <button type="button" className="btn btn-outline btn-sm" onClick={duplicateSelected}>
                    <Copy size={14} /> Duplicate
                  </button>
                  {pageInfos.length > 1 && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={applySelectedToAllPages}>
                      <Layers size={14} /> Apply to All {pageInfos.length} Pages
                    </button>
                  )}
                  <button type="button" className="btn btn-danger btn-sm" onClick={deleteSelected}>
                    <Trash2 size={14} /> Delete Item
                  </button>
                </div>
              </div>
            </div>
          ) : isInvoiceMode ? (
            <InvoiceEditorPanel data={invoiceData} onChange={setInvoiceData} />
          ) : (
            <div className="inspector-empty">
              {currentPageOverlays.length > 0 && (
                <div className="layer-section">
                  <div className="section-head">
                    <h3>Page {activePage + 1} Layers ({currentPageOverlays.length})</h3>
                    <button
                      type="button"
                      className="btn btn-danger btn-xs"
                      onClick={() => {
                        commitOverlays((prev) => prev.filter((o) => o.pageIndex !== activePage));
                        toast(`Cleared page ${activePage + 1}`);
                      }}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="layer-list">
                    {[...currentPageOverlays].reverse().map((ov) => (
                      <div
                        key={ov.id}
                        className="layer-row"
                        onClick={() => setSelectedId(ov.id)}
                        title="Click to select"
                      >
                        <div className="layer-row-thumb">
                          {ov.type === 'text' ? (
                            <Type size={12} />
                          ) : (
                            <img src={ov.dataUrl} alt="" />
                          )}
                        </div>
                        <span className="layer-row-label">{ov.label || ov.type}</span>
                        <button
                          type="button"
                          className="icon-btn-xs danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            commitOverlays((prev) => prev.filter((o) => o.id !== ov.id));
                          }}
                          title="Delete item"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Stamp size={28} strokeWidth={1.5} className="empty-icon" />
              <h3>Ready to Stamp</h3>
              <p>Import a custom stamp image, craft one in the Stamp Maker, or drop any image or PDF onto the canvas.</p>
              <div className="shortcut-list">
                <div>
                  <kbd>Drag</kbd> Move &amp; snap to center
                </div>
                <div>
                  <kbd>Dbl-Click</kbd> Crop image / Edit text
                </div>
                <div>
                  <kbd>Ctrl+C/V</kbd> Copy &amp; paste across pages
                </div>
                <div>
                  <kbd>PgUp/Dn</kbd> Switch pages
                </div>
              </div>
              <div className="privacy-note">100% local — your PDFs and stamps never leave your browser.</div>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Live Page Filmstrip (single source of page previews & management) */}
      {pageInfos.length > 0 && (
        <footer className="filmstrip" aria-label="Page previews and controls">
          <div className="filmstrip-scroll">
            {pageInfos.map((_, idx) => {
              const pageOverlays = overlays.filter((o) => o.pageIndex === idx);
              return (
                <div
                  key={idx}
                  className={`filmstrip-card ${idx === activePage ? 'active' : ''}`}
                  onClick={() => {
                    setActivePage(idx);
                    setSelectedId(null);
                    setCropModeId(null);
                  }}
                  title={`Page ${idx + 1}`}
                >
                  <div className="filmstrip-thumb">
                    {thumbnails[idx] ? (
                      <div className="thumb-live-stage">
                        <img src={thumbnails[idx]} alt={`Page ${idx + 1}`} className="filmstrip-base-img" />
                        {pageOverlays.map((ov) => (
                          <div
                            key={ov.id}
                            className="thumb-mini-overlay"
                            style={{
                              left: `${ov.x * 100}%`,
                              top: `${ov.y * 100}%`,
                              width: `${ov.width * 100}%`,
                              height: ov.type === 'text' ? '5%' : `${ov.height * 100}%`,
                              transform: `translate(-50%, -50%) rotate(${ov.rotation || 0}deg)`,
                              opacity: ov.opacity ?? 1,
                            }}
                          >
                            {ov.type === 'text' ? (
                              <div
                                className="thumb-mini-text-real"
                                style={{
                                  color: ov.color || '#111827',
                                  fontWeight: ov.bold ? 700 : 400,
                                  textAlign: ov.align || 'center',
                                }}
                              >
                                {ov.text?.split('\n')[0]}
                              </div>
                            ) : (
                              <img src={ov.dataUrl} alt="" />
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="thumb-placeholder">P{idx + 1}</span>
                    )}
                    {pageOverlays.length > 0 && <span className="thumb-badge">{pageOverlays.length}</span>}
                  </div>
                  <span className="filmstrip-page-num">P{idx + 1}</span>
                </div>
              );
            })}
            <button
              type="button"
              className="filmstrip-add"
              onClick={handleAddBlankPage}
              title="Add blank page"
            >
              <Plus size={15} />
              <span>Page</span>
            </button>
            <button
              type="button"
              className="filmstrip-add"
              onClick={() => mergePdfInputRef.current?.click()}
              title="Merge another PDF"
            >
              <FileUp size={14} />
              <span>Merge</span>
            </button>
          </div>

          <div className="filmstrip-actions" aria-label="Active page actions">
            <span className="filmstrip-actions-label">Page {activePage + 1}</span>
            <button
              type="button"
              className="icon-btn-xs"
              onClick={() => handleMovePage(activePage, -1)}
              disabled={activePage === 0}
              title="Move page left"
            >
              <ArrowLeft size={13} />
            </button>
            <button
              type="button"
              className="icon-btn-xs"
              onClick={() => handleMovePage(activePage, 1)}
              disabled={activePage >= pageInfos.length - 1}
              title="Move page right"
            >
              <ArrowRight size={13} />
            </button>
            <button
              type="button"
              className="icon-btn-xs"
              onClick={() => handleRotatePage(activePage, 90)}
              title="Rotate page 90°"
            >
              <RotateCw size={13} />
            </button>
            <button
              type="button"
              className="icon-btn-xs"
              onClick={() => handleDuplicatePage(activePage)}
              title="Duplicate page"
            >
              <Copy size={13} />
            </button>
            <button
              type="button"
              className="icon-btn-xs danger"
              onClick={() => handleDeletePage(activePage)}
              disabled={pageInfos.length <= 1}
              title="Delete page"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </footer>
      )}

      {showExportModal && (
        <div className="modal-backdrop" onClick={() => setShowExportModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Export PDF</h3>
              <button type="button" className="icon-btn" onClick={() => setShowExportModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form
              className="export-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleExportPdf({ directName: exportFilename, scope: exportScope });
              }}
            >
              <label className="field-col">
                <span>File name</span>
                <div className="export-name-wrap">
                  <input
                    autoFocus
                    type="text"
                    className="input-sm"
                    value={exportFilename}
                    onChange={(e) => setExportFilename(e.target.value)}
                    placeholder="document-stamped"
                  />
                  <span className="doc-title-ext">.pdf</span>
                </div>
              </label>

              <div className="field-col">
                <span>Pages to include</span>
                <div className="pill-group export-scope-group">
                  <button
                    type="button"
                    className={`pill-btn flex-1 ${exportScope === 'all' ? 'active' : ''}`}
                    onClick={() => setExportScope('all')}
                  >
                    All {pageInfos.length} {pageInfos.length === 1 ? 'page' : 'pages'}
                  </button>
                  <button
                    type="button"
                    className={`pill-btn flex-1 ${exportScope === 'current' ? 'active' : ''}`}
                    onClick={() => setExportScope('current')}
                  >
                    Page {activePage + 1} only
                  </button>
                </div>
              </div>

              <div className="export-summary">
                <ShieldCheck size={14} />
                <span>
                  {overlays.length} {overlays.length === 1 ? 'overlay' : 'overlays'} flattened locally in your browser.
                </span>
              </div>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-outline btn-sm flex-1"
                  onClick={() => setShowExportModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm flex-1" disabled={isExporting}>
                  <Download size={14} />
                  {isExporting ? 'Exporting…' : 'Download PDF'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showShortcuts && (
        <div className="modal-backdrop" onClick={() => setShowShortcuts(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Keyboard Shortcuts</h3>
              <button type="button" className="icon-btn" onClick={() => setShowShortcuts(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="shortcut-grid">
              <div className="shortcut-item">
                <span>Undo / Redo</span>
                <span>
                  <kbd>Ctrl+Z</kbd> <kbd>Ctrl+Shift+Z</kbd>
                </span>
              </div>
              <div className="shortcut-item">
                <span>Copy / Paste item</span>
                <span>
                  <kbd>Ctrl+C</kbd> <kbd>Ctrl+V</kbd>
                </span>
              </div>
              <div className="shortcut-item">
                <span>Delete selected</span>
                <kbd>Delete</kbd>
              </div>
              <div className="shortcut-item">
                <span>Nudge position</span>
                <span>
                  <kbd>Arrows</kbd> (<kbd>Shift</kbd> faster)
                </span>
              </div>
              <div className="shortcut-item">
                <span>Previous / Next page</span>
                <span>
                  <kbd>PgUp</kbd> <kbd>PgDn</kbd>
                </span>
              </div>
              <div className="shortcut-item">
                <span>Crop image / Edit text</span>
                <kbd>Double-Click</kbd>
              </div>
              <div className="shortcut-item">
                <span>Snap rotation (15°)</span>
                <kbd>Shift + Drag</kbd>
              </div>
              <div className="shortcut-item">
                <span>Exit crop / Deselect</span>
                <kbd>Esc</kbd>
              </div>
            </div>
          </div>
        </div>
      )}

      {statusToast && <div className="toast">{statusToast}</div>}
    </div>
  );
}
