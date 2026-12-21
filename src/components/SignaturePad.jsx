import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Plus } from 'lucide-react';

const INK_COLORS = ['#111827', '#1e3a8a', '#c81e1e', '#166534'];

export default function SignaturePad({ onInsert }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });
  const [inkColor, setInkColor] = useState('#1e3a8a');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastRef.current = pt;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasInk(true);
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pt = getPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  };

  const insertTrimmed = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let found = false;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 10) {
          found = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (!found) return;

    const pad = 12;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(width, maxX + pad);
    maxY = Math.min(height, maxY + pad);

    const cropW = Math.max(20, maxX - minX);
    const cropH = Math.max(20, maxY - minY);

    const out = document.createElement('canvas');
    out.width = cropW;
    out.height = cropH;
    out.getContext('2d').drawImage(canvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

    onInsert({
      dataUrl: out.toDataURL('image/png'),
      width: cropW,
      height: cropH,
      label: 'Signature',
    });
  };

  return (
    <div className="sig-pad-box">
      <div className="sig-toolbar">
        <div className="color-dots">
          {INK_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`color-dot ${inkColor === c ? 'active' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => setInkColor(c)}
              title={`Ink color ${c}`}
            />
          ))}
        </div>
        <label className="sig-width-label">
          <span>Pen</span>
          <input
            type="range"
            min="1.5"
            max="8"
            step="0.5"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="sig-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={520}
          height={220}
          className="sig-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        {!hasInk && <span className="sig-placeholder">Draw signature or sketch here</span>}
      </div>
      <div className="sig-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={clear} disabled={!hasInk}>
          <Eraser size={14} /> Clear
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={insertTrimmed} disabled={!hasInk}>
          <Plus size={14} /> Place on Page
        </button>
      </div>
    </div>
  );
}
