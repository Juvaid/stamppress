import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DatePicker from './DatePicker.jsx';
import { CURRENCIES, DOC_MODES, calcInvoiceTotals, formatMoney } from '../utils/invoicePdf.js';

export default function InvoiceEditorPanel({ data, onChange }) {
  const cfg = DOC_MODES[data.mode] || DOC_MODES.invoice;
  const { subtotal, tax, total, totalQty } = calcInvoiceTotals(data);

  const patch = (partial) => onChange({ ...data, ...partial });

  const updateItem = (id, field, value) => {
    patch({
      items: data.items.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    });
  };

  const addItem = () => {
    patch({
      items: [
        ...data.items,
        {
          id: `li-${Date.now()}`,
          description: 'New item or service',
          qty: 1,
          rate: 0,
        },
      ],
    });
  };

  const removeItem = (id) => {
    if (data.items.length <= 1) return;
    patch({ items: data.items.filter((i) => i.id !== id) });
  };

  return (
    <div className="inv-panel">
      <div className="inspector-head">
        <span className="inspector-type">{cfg.label} Builder</span>
        <h3>Edit Details</h3>
      </div>

      <section className="panel-section">
        <div className={cfg.showPrices ? 'form-grid' : ''}>
          <label className="field-col">
            <span>{cfg.label} #</span>
            <input
              type="text"
              className="input-sm"
              value={data.number}
              onChange={(e) => patch({ number: e.target.value })}
            />
          </label>
          {cfg.showPrices && (
            <label className="field-col">
              <span>Currency</span>
              <select
                className="input-sm"
                value={data.currency}
                onChange={(e) => patch({ currency: e.target.value })}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="field-row">
          <span>{cfg.dateLabel}</span>
          <DatePicker value={data.issueDate} onChange={(iso) => patch({ issueDate: iso })} />
        </div>

        {cfg.showPaymentMethod ? (
          <label className="field-row">
            <span>Method</span>
            <select
              className="input-xs"
              style={{ width: 132 }}
              value={data.paymentMethod || 'Bank Transfer'}
              onChange={(e) => patch({ paymentMethod: e.target.value })}
            >
              <option>Bank Transfer</option>
              <option>Card</option>
              <option>Cash</option>
              <option>Cheque</option>
              <option>UPI</option>
            </select>
          </label>
        ) : (
          <div className="field-row">
            <span>{cfg.dueLabel}</span>
            <DatePicker value={data.dueDate} onChange={(iso) => patch({ dueDate: iso })} />
          </div>
        )}
      </section>

      <section className="panel-section">
        <h3>{cfg.fromLabel}</h3>
        <input
          type="text"
          className="input-sm"
          placeholder="Company name"
          value={data.fromName}
          onChange={(e) => patch({ fromName: e.target.value })}
        />
        <textarea
          className="textarea-sm"
          rows={2}
          placeholder="Address, email, or phone"
          value={data.fromDetails}
          onChange={(e) => patch({ fromDetails: e.target.value })}
        />
      </section>

      <section className="panel-section">
        <h3>{cfg.toLabel}</h3>
        <input
          type="text"
          className="input-sm"
          placeholder="Name"
          value={data.toName}
          onChange={(e) => patch({ toName: e.target.value })}
        />
        <textarea
          className="textarea-sm"
          rows={2}
          placeholder="Address or email"
          value={data.toDetails}
          onChange={(e) => patch({ toDetails: e.target.value })}
        />
      </section>

      <section className="panel-section">
        <div className="section-head">
          <h3>Items</h3>
          <button type="button" className="btn btn-outline btn-xs" onClick={addItem}>
            <Plus size={11} /> Add line
          </button>
        </div>

        <div className="inv-items-list">
          {data.items.map((item) => (
            <div key={item.id} className="inv-item-card">
              <div className="inv-item-top">
                <input
                  type="text"
                  className="input-xs"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn-xs danger"
                  onClick={() => removeItem(item.id)}
                  disabled={data.items.length <= 1}
                  title="Remove line"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className={cfg.showPrices ? 'inv-item-nums' : ''}>
                <label className="inv-num-field">
                  <span>Qty</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="input-xs"
                    value={item.qty}
                    onChange={(e) => updateItem(item.id, 'qty', e.target.value)}
                  />
                </label>
                {cfg.showPrices && (
                  <label className="inv-num-field">
                    <span>Rate</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-xs"
                      value={item.rate}
                      onChange={(e) => updateItem(item.id, 'rate', e.target.value)}
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>

        {cfg.showPrices ? (
          <>
            <label className="field-row">
              <span>Tax %</span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                className="input-xs inv-tax-input"
                value={data.taxPercent}
                onChange={(e) => patch({ taxPercent: e.target.value })}
              />
            </label>

            <div className="inv-totals">
              <div><span>Subtotal</span><span>{formatMoney(subtotal, data.currency)}</span></div>
              {Number(data.taxPercent) > 0 && (
                <div><span>Tax</span><span>{formatMoney(tax, data.currency)}</span></div>
              )}
              <div className="inv-total-final">
                <span>Total</span>
                <span>{formatMoney(total, data.currency)}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="inv-totals">
            <div className="inv-total-final">
              <span>Total Items</span>
              <span>{totalQty}</span>
            </div>
          </div>
        )}
      </section>

      <section className="panel-section">
        <h3>Notes</h3>
        <textarea
          className="textarea-sm"
          rows={2}
          placeholder="Notes or terms"
          value={data.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </section>
    </div>
  );
}
