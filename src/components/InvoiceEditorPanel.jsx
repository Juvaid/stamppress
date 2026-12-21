import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DatePicker from './DatePicker.jsx';
import { CURRENCIES, calcInvoiceTotals, formatMoney } from '../utils/invoicePdf.js';

export default function InvoiceEditorPanel({ data, onChange }) {
  const { subtotal, tax, total } = calcInvoiceTotals(data);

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
          description: 'New service or item',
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
        <span className="inspector-type">Invoice Builder</span>
        <h3>Edit Details</h3>
      </div>

      <section className="panel-section">
        <div className="form-grid">
          <label className="field-col">
            <span>Invoice #</span>
            <input
              type="text"
              className="input-sm"
              value={data.number}
              onChange={(e) => patch({ number: e.target.value })}
            />
          </label>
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
        </div>

        <div className="field-row">
          <span>Issue date</span>
          <DatePicker value={data.issueDate} onChange={(iso) => patch({ issueDate: iso })} />
        </div>
        <div className="field-row">
          <span>Due date</span>
          <DatePicker value={data.dueDate} onChange={(iso) => patch({ dueDate: iso })} />
        </div>
      </section>

      <section className="panel-section">
        <h3>From (Your Company)</h3>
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
        <h3>Bill To (Client)</h3>
        <input
          type="text"
          className="input-sm"
          placeholder="Client name"
          value={data.toName}
          onChange={(e) => patch({ toName: e.target.value })}
        />
        <textarea
          className="textarea-sm"
          rows={2}
          placeholder="Client address or email"
          value={data.toDetails}
          onChange={(e) => patch({ toDetails: e.target.value })}
        />
      </section>

      <section className="panel-section">
        <div className="section-head">
          <h3>Line Items</h3>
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
                  placeholder="Service description"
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
              <div className="inv-item-nums">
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
              </div>
            </div>
          ))}
        </div>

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
      </section>

      <section className="panel-section">
        <h3>Notes</h3>
        <textarea
          className="textarea-sm"
          rows={2}
          placeholder="Payment terms or thank-you note"
          value={data.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </section>
    </div>
  );
}
