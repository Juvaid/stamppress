import React, { useState } from 'react';
import { Copy, FileText, Plus, Trash2, X } from 'lucide-react';

function fmt(n, decimals = 2) {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function money(n) {
  if (!Number.isFinite(n)) return '—';
  return `$${fmt(n, 2)}`;
}

function numberToWords(num) {
  const n = Math.floor(Math.abs(Number(num) || 0));
  if (n === 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const scales = ['', 'Thousand', 'Million', 'Billion'];

  const underThousand = (v) => {
    let out = '';
    if (v >= 100) {
      out += `${ones[Math.floor(v / 100)]} Hundred `;
      v %= 100;
    }
    if (v >= 20) {
      out += `${tens[Math.floor(v / 10)]} `;
      v %= 10;
    }
    if (v > 0) out += `${ones[v]} `;
    return out.trim();
  };

  let rem = n;
  let i = 0;
  const parts = [];
  while (rem > 0 && i < scales.length) {
    const chunk = rem % 1000;
    if (chunk > 0) {
      parts.unshift(`${underThousand(chunk)}${scales[i] ? ` ${scales[i]}` : ''}`);
    }
    rem = Math.floor(rem / 1000);
    i++;
  }
  const cents = Math.round((Math.abs(Number(num) || 0) - n) * 100);
  const whole = parts.join(' ').trim();
  return cents > 0 ? `${whole} Dollars and ${String(cents).padStart(2, '0')}/100` : `${whole} Dollars Only`;
}

export const BUSINESS_CALC_LIST = [
  { id: 'breakeven', title: 'Break-even Calculator', desc: 'Units and revenue needed to cover costs' },
  { id: 'revenue', title: 'Revenue Calculator', desc: 'Current and projected monthly growth' },
  { id: 'commission', title: 'Commission Calculator', desc: 'Sales commission and total earnings' },
  { id: 'salary', title: 'Hourly ↔ Annual Salary', desc: 'Convert hourly, weekly, monthly & yearly pay' },
  { id: 'roi', title: 'ROI Calculator', desc: 'Return on investment & annualized return' },
  { id: 'roas', title: 'ROAS Calculator', desc: 'Return on ad spend ratio and profit' },
  { id: 'cvr', title: 'Conversion Rate', desc: 'Conversions as a percentage of visitors' },
  { id: 'ctr', title: 'CTR Calculator', desc: 'Click-through rate from impressions & clicks' },
  { id: 'cpm', title: 'CPM Calculator', desc: 'Cost per thousand impressions' },
  { id: 'cpc', title: 'CPC Calculator', desc: 'Cost per click from spend & clicks' },
  { id: 'freelance', title: 'Freelance Rate', desc: 'Hourly & day rate from income goal & costs' },
  { id: 'tax', title: 'VAT / GST / Sales Tax', desc: 'Add or remove tax from any price' },
  { id: 'interest', title: 'Simple Interest', desc: 'Principal interest without compounding' },
  { id: 'words', title: 'Amount in Words', desc: 'Money amounts written out for cheques' },
  { id: 'utm', title: 'UTM Link Builder', desc: 'Clean campaign URLs with UTM parameters' },
  { id: 'timesheet', title: 'Timesheet to Invoice', desc: 'Turn hours × rate into an editable PDF invoice' },
];

export default function BusinessToolsModal({ toolId, onClose, onCreateInvoiceFromTimesheet }) {
  const meta = BUSINESS_CALC_LIST.find((t) => t.id === toolId) || BUSINESS_CALC_LIST[0];

  // Shared numeric states (simple & instant)
  const [a, setA] = useState(toolId === 'breakeven' ? 5000 : toolId === 'salary' ? 40 : toolId === 'tax' ? 1000 : toolId === 'freelance' ? 85000 : toolId === 'ctr' ? 10000 : toolId === 'cpm' ? 500 : toolId === 'cvr' ? 2500 : toolId === 'words' ? 3350 : 10000);
  const [b, setB] = useState(toolId === 'breakeven' ? 50 : toolId === 'salary' ? 40 : toolId === 'tax' ? 18 : toolId === 'freelance' ? 12000 : toolId === 'ctr' ? 320 : toolId === 'cpm' ? 50000 : toolId === 'cvr' ? 95 : 15);
  const [c, setC] = useState(toolId === 'breakeven' ? 20 : toolId === 'salary' ? 52 : toolId === 'freelance' ? 25 : toolId === 'revenue' ? 12 : 12);
  const [d, setD] = useState(toolId === 'freelance' ? 25 : 48);
  const [taxMode, setTaxMode] = useState('add');
  const [copied, setCopied] = useState(false);

  // UTM state
  const [utmUrl, setUtmUrl] = useState('https://example.com');
  const [utmSource, setUtmSource] = useState('instagram');
  const [utmMedium, setUtmMedium] = useState('social');
  const [utmCampaign, setUtmCampaign] = useState('launch');

  // Timesheet rows
  const [rows, setRows] = useState([
    { id: 'ts-1', description: 'Strategy & Design', hours: 8, rate: 95 },
    { id: 'ts-2', description: 'Frontend Implementation', hours: 12, rate: 110 },
  ]);

  const copyText = (txt) => {
    navigator.clipboard?.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  let body = null;

  if (toolId === 'breakeven') {
    const margin = b - c;
    const units = margin > 0 ? Math.ceil(a / margin) : Infinity;
    const rev = margin > 0 ? units * b : Infinity;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Fixed costs ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Price per unit ($)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Cost per unit ($)</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Break-even units</span><strong>{Number.isFinite(units) ? fmt(units, 0) : '—'}</strong></div>
          <div><span>Break-even revenue</span><strong>{money(rev)}</strong></div>
          <div><span>Margin per unit</span><strong>{money(margin)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'revenue') {
    const projected = a * Math.pow(1 + b / 100, c);
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Monthly revenue ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Monthly growth (%)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Months</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Projected monthly</span><strong>{money(projected)}</strong></div>
          <div><span>Gain</span><strong>{money(projected - a)}</strong></div>
          <div><span>Annualized run rate</span><strong>{money(projected * 12)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'commission') {
    const comm = (a * b) / 100;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Total sales ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Commission rate (%)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Base salary ($)</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Commission earned</span><strong>{money(comm)}</strong></div>
          <div><span>Total earnings</span><strong>{money(c + comm)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'salary') {
    const weekly = a * b;
    const annual = weekly * c;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Hourly rate ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Hours / week</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Weeks / year</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Weekly</span><strong>{money(weekly)}</strong></div>
          <div><span>Monthly</span><strong>{money(annual / 12)}</strong></div>
          <div><span>Annual</span><strong>{money(annual)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'roi') {
    const gain = b - a;
    const roi = a > 0 ? (gain / a) * 100 : 0;
    const ann = a > 0 && c > 0 ? (Math.pow(b / a, 1 / c) - 1) * 100 : 0;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Amount invested ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Final value ($)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Years</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Net profit</span><strong>{money(gain)}</strong></div>
          <div><span>Total ROI</span><strong>{fmt(roi)}%</strong></div>
          <div><span>Annualized ROI</span><strong>{fmt(ann)}%</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'roas') {
    const roas = a > 0 ? b / a : 0;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Ad spend ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Revenue generated ($)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>ROAS</span><strong>{fmt(roas)}×</strong></div>
          <div><span>Return %</span><strong>{fmt(roas * 100, 0)}%</strong></div>
          <div><span>Net after spend</span><strong>{money(b - a)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'cvr') {
    const cvr = a > 0 ? (b / a) * 100 : 0;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Visitors</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Conversions</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Conversion Rate</span><strong>{fmt(cvr)}%</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'ctr') {
    const ctr = a > 0 ? (b / a) * 100 : 0;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Impressions</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Clicks</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>CTR</span><strong>{fmt(ctr)}%</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'cpm') {
    const cpm = b > 0 ? (a / b) * 1000 : 0;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Ad spend ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Impressions</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>CPM (per 1,000)</span><strong>{money(cpm)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'cpc') {
    const cpc = b > 0 ? a / b : 0;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Ad spend ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Clicks</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Cost per Click</span><strong>{money(cpc)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'freelance') {
    const grossNeeded = (a + b) / Math.max(0.1, 1 - c / 100);
    const totalHours = Math.max(1, d * 48);
    const hourly = grossNeeded / totalHours;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Net income goal ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Annual costs ($)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Tax rate (%)</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
          <label className="field-col"><span>Billable hrs/wk</span><input className="input-sm" type="number" value={d} onChange={(e) => setD(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Hourly rate</span><strong>{money(hourly)}</strong></div>
          <div><span>Day rate (8h)</span><strong>{money(hourly * 8)}</strong></div>
          <div><span>Gross revenue</span><strong>{money(grossNeeded)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'tax') {
    const net = taxMode === 'add' ? a : a / (1 + b / 100);
    const taxAmt = taxMode === 'add' ? (a * b) / 100 : a - net;
    const gross = taxMode === 'add' ? a + taxAmt : a;
    body = (
      <>
        <div className="pill-group export-scope-group">
          <button type="button" className={`pill-btn flex-1 ${taxMode === 'add' ? 'active' : ''}`} onClick={() => setTaxMode('add')}>Add tax</button>
          <button type="button" className={`pill-btn flex-1 ${taxMode === 'remove' ? 'active' : ''}`} onClick={() => setTaxMode('remove')}>Remove tax</button>
        </div>
        <div className="calc-grid">
          <label className="field-col"><span>Amount ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Tax rate (%)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Net (ex-tax)</span><strong>{money(net)}</strong></div>
          <div><span>Tax ({b}%)</span><strong>{money(taxAmt)}</strong></div>
          <div><span>Gross (inc-tax)</span><strong>{money(gross)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'interest') {
    const interest = (a * b * c) / 100;
    body = (
      <>
        <div className="calc-grid">
          <label className="field-col"><span>Principal ($)</span><input className="input-sm" type="number" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
          <label className="field-col"><span>Annual rate (%)</span><input className="input-sm" type="number" value={b} onChange={(e) => setB(Number(e.target.value))} /></label>
          <label className="field-col"><span>Years</span><input className="input-sm" type="number" value={c} onChange={(e) => setC(Number(e.target.value))} /></label>
        </div>
        <div className="calc-results">
          <div><span>Total interest</span><strong>{money(interest)}</strong></div>
          <div><span>Final amount</span><strong>{money(a + interest)}</strong></div>
        </div>
      </>
    );
  } else if (toolId === 'words') {
    const words = numberToWords(a);
    body = (
      <>
        <label className="field-col"><span>Amount</span><input className="input-sm" type="number" step="0.01" value={a} onChange={(e) => setA(Number(e.target.value))} /></label>
        <div className="checker-hash-box">
          <div className="checker-hash-head">
            <span>Written Amount</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => copyText(words)}><Copy size={11} /> {copied ? 'Copied' : 'Copy'}</button>
          </div>
          <code>{words}</code>
        </div>
      </>
    );
  } else if (toolId === 'utm') {
    let built = utmUrl.trim();
    try {
      const u = new URL(built.startsWith('http') ? built : `https://${built}`);
      if (utmSource) u.searchParams.set('utm_source', utmSource.trim());
      if (utmMedium) u.searchParams.set('utm_medium', utmMedium.trim());
      if (utmCampaign) u.searchParams.set('utm_campaign', utmCampaign.trim());
      built = u.toString();
    } catch {
      built = 'Enter a valid URL';
    }
    body = (
      <>
        <label className="field-col"><span>Destination URL</span><input className="input-sm" type="text" value={utmUrl} onChange={(e) => setUtmUrl(e.target.value)} /></label>
        <div className="calc-grid">
          <label className="field-col"><span>Source</span><input className="input-sm" type="text" value={utmSource} onChange={(e) => setUtmSource(e.target.value)} /></label>
          <label className="field-col"><span>Medium</span><input className="input-sm" type="text" value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} /></label>
          <label className="field-col"><span>Campaign</span><input className="input-sm" type="text" value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} /></label>
        </div>
        <div className="checker-hash-box">
          <div className="checker-hash-head">
            <span>Campaign Link</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => copyText(built)}><Copy size={11} /> {copied ? 'Copied' : 'Copy'}</button>
          </div>
          <code>{built}</code>
        </div>
      </>
    );
  } else if (toolId === 'timesheet') {
    const total = rows.reduce((s, r) => s + (Number(r.hours) || 0) * (Number(r.rate) || 0), 0);
    body = (
      <>
        <div className="inv-items-list">
          {rows.map((r) => (
            <div key={r.id} className="inv-item-card">
              <div className="inv-item-top">
                <input
                  className="input-xs"
                  value={r.description}
                  onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, description: e.target.value } : x)))}
                />
                <button
                  type="button"
                  className="icon-btn-xs danger"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))}
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="inv-item-nums">
                <label className="inv-num-field">
                  <span>Hrs</span>
                  <input type="number" className="input-xs" value={r.hours} onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, hours: Number(e.target.value) } : x)))} />
                </label>
                <label className="inv-num-field">
                  <span>Rate</span>
                  <input type="number" className="input-xs" value={r.rate} onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, rate: Number(e.target.value) } : x)))} />
                </label>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-outline btn-xs"
          onClick={() => setRows((p) => [...p, { id: `ts-${Date.now()}`, description: 'Additional hours', hours: 1, rate: 100 }])}
        >
          <Plus size={12} /> Add row
        </button>
        <div className="calc-results">
          <div><span>Total billable</span><strong>{money(total)}</strong></div>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm full-w"
          onClick={() => {
            onCreateInvoiceFromTimesheet?.(
              rows.map((r) => ({ id: r.id, description: r.description, qty: Number(r.hours) || 0, rate: Number(r.rate) || 0 }))
            );
            onClose();
          }}
        >
          <FileText size={14} /> Open as Invoice PDF
        </button>
      </>
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h3>{meta.title}</h3>
            <p className="hint-text" style={{ marginTop: 2 }}>{meta.desc}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="qt-body">{body}</div>
      </div>
    </div>
  );
}
