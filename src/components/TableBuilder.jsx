import React, { useState } from 'react';
import { Plus, Table2 } from 'lucide-react';

function renderTableToDataUrl(cells, { headerBg = '#eff6ff', borderColor = '#cbd5e1', headerText = '#0f172a', bodyText = '#1e293b' } = {}) {
  const rows = cells.length;
  const cols = cells[0]?.length || 1;
  const colW = 240;
  const rowH = 54;
  const padX = 16;
  const w = cols * colW + 4;
  const h = rows * rowH + 4;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // White background for crisp readability on PDF
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  for (let r = 0; r < rows; r++) {
    const y = 2 + r * rowH;
    if (r === 0) {
      ctx.fillStyle = headerBg;
      ctx.fillRect(2, y, cols * colW, rowH);
    }
    for (let c = 0; c < cols; c++) {
      const x = 2 + c * colW;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, colW, rowH);

      ctx.fillStyle = r === 0 ? headerText : bodyText;
      ctx.font = r === 0 ? '700 20px "Inter", system-ui, sans-serif' : '500 18px "Inter", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const txt = String(cells[r][c] ?? '').slice(0, 26);
      ctx.fillText(txt, x + padX, y + rowH / 2);
    }
  }

  return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
}

export default function TableBuilder({ onInsert }) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [cells, setCells] = useState([
    ['Item', 'Details', 'Value'],
    ['Row 1', 'Description', '100'],
    ['Row 2', 'Description', '200'],
  ]);

  const resizeGrid = (nextR, nextC) => {
    const r = Math.max(2, Math.min(8, nextR));
    const c = Math.max(2, Math.min(5, nextC));
    setRows(r);
    setCols(c);
    setCells((prev) =>
      Array.from({ length: r }, (_, ri) =>
        Array.from({ length: c }, (_, ci) => prev[ri]?.[ci] ?? (ri === 0 ? `Col ${ci + 1}` : ''))
      )
    );
  };

  const updateCell = (ri, ci, val) => {
    setCells((prev) => prev.map((row, r) => (r === ri ? row.map((cell, c) => (c === ci ? val : cell)) : row)));
  };

  const handleInsert = () => {
    const rendered = renderTableToDataUrl(cells);
    onInsert({
      ...rendered,
      label: `Table ${rows}×${cols}`,
      type: 'image',
      rotation: 0,
    });
  };

  return (
    <div className="tbl-builder">
      <div className="tbl-dims">
        <label className="inv-num-field">
          <span>Rows</span>
          <input
            type="number"
            min="2"
            max="8"
            className="input-xs"
            value={rows}
            onChange={(e) => resizeGrid(Number(e.target.value), cols)}
          />
        </label>
        <label className="inv-num-field">
          <span>Cols</span>
          <input
            type="number"
            min="2"
            max="5"
            className="input-xs"
            value={cols}
            onChange={(e) => resizeGrid(rows, Number(e.target.value))}
          />
        </label>
      </div>

      <div className="tbl-grid-scroll">
        <div className="tbl-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(68px, 1fr))` }}>
          {cells.map((row, ri) =>
            row.map((val, ci) => (
              <input
                key={`${ri}-${ci}`}
                type="text"
                className={`input-xs tbl-cell ${ri === 0 ? 'header' : ''}`}
                value={val}
                onChange={(e) => updateCell(ri, ci, e.target.value)}
                placeholder={ri === 0 ? `Header` : ''}
              />
            ))
          )}
        </div>
      </div>

      <button type="button" className="btn btn-primary btn-sm full-w" onClick={handleInsert}>
        <Table2 size={14} /> Insert Table
      </button>
    </div>
  );
}
