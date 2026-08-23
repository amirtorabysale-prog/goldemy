/**
 * نمودار کوچک سود و زیان تجمعی — روی داشبورد.
 *
 * عمداً بدون محور و بدون عدد: قرار است در یک نگاه «رو به بالا یا رو به پایین»
 * را برساند، نه اینکه خوانده شود.
 */

import { useEffect, useRef } from 'react';
import { CHART_MARKET } from '../lib/theme';

export function MiniPnlChart({ data }: { data: { time: string; pnl: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas || data.length < 2) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const w = canvas.width = canvas.offsetWidth; const h = canvas.height = canvas.offsetHeight;
    ctx.clearRect(0, 0, w, h);
    const values = data.map(d => d.pnl);
    const minV = Math.min(...values); const maxV = Math.max(...values);
    const range = maxV - minV || 1;
    const isPositive = values[values.length - 1] >= 0;

    ctx.beginPath();
    data.forEach((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d.pnl - minV) / range) * h;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isPositive ? CHART_MARKET.up : CHART_MARKET.down;
    ctx.lineWidth = 2; ctx.stroke();
  }, [data]);
  return <canvas ref={canvasRef} className="w-full h-full" />;
}

