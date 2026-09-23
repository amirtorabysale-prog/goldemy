import { useEffect, useRef } from 'react';

type GridNode = {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
};

/** A decorative, transparent canvas behind the login hero. It never takes pointer events. */
export function ConstellationGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !container || !ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    let inView = true;
    let width = 0;
    let height = 0;
    let columns = 0;
    let rows = 0;
    let spacing = 76;
    let nodes: GridNode[] = [];
    let frame = 0;
    let lastFrame = 0;
    let lastPointerTime = 0;
    let brand = '#d4a62a';
    let neutral = '#8e929e';

    const pointer = { x: -1000, y: -1000, speed: 0 };

    const draw = (time: number, dt: number, animated: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const radius = 180;

      if (animated) {
        for (const node of nodes) {
          const dx = node.x - pointer.x;
          const dy = node.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < radius) {
            const force = (1 - distance / radius) * (1700 + pointer.speed * 180);
            node.vx += dx / distance * force * dt;
            node.vy += dy / distance * force * dt;
          }
          node.vx += (node.homeX - node.x) * 18 * dt;
          node.vy += (node.homeY - node.y) * 18 * dt;
          const damping = Math.exp(-7 * dt);
          node.vx *= damping;
          node.vy *= damping;
          node.x += node.vx * dt;
          node.y += node.vy * dt;
        }
        pointer.speed *= 0.82;
      }

      // Adjacent nodes only: O(n) connections instead of the demo's O(n²) scan.
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const node = nodes[row * columns + column];
          for (const [nextRow, nextColumn] of [[row, column + 1], [row + 1, column], [row + 1, column + 1]]) {
            if (nextRow >= rows || nextColumn >= columns) continue;
            const next = nodes[nextRow * columns + nextColumn];
            const distance = Math.hypot(node.x - next.x, node.y - next.y);
            if (distance > spacing * 1.65) continue;
            const near = animated && Math.min(Math.hypot(node.x - pointer.x, node.y - pointer.y), Math.hypot(next.x - pointer.x, next.y - pointer.y)) < radius;
            ctx.globalAlpha = near ? 0.24 : 0.11;
            ctx.strokeStyle = near ? brand : neutral;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(next.x, next.y);
            ctx.stroke();
          }
        }
      }

      for (const node of nodes) {
        const distance = Math.hypot(node.x - pointer.x, node.y - pointer.y);
        const near = animated && distance < radius;
        ctx.globalAlpha = near ? 0.66 * (1 - distance / radius) + 0.22 : 0.28;
        ctx.fillStyle = near ? brand : neutral;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + (animated ? Math.sin(time / 900 + node.phase) * 0.2 : 0), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const canAnimate = () => inView && !document.hidden && !reducedMotion.matches && !mobile.matches;

    const tick = (time: number) => {
      if (!canAnimate()) { frame = 0; return; }
      if (!lastFrame || time - lastFrame >= 1000 / 30) {
        const dt = Math.min((time - (lastFrame || time)) / 1000, 0.05);
        lastFrame = time;
        draw(time, dt, true);
      }
      frame = window.requestAnimationFrame(tick);
    };

    const refresh = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      pointer.x = -1000;
      pointer.y = -1000;
      pointer.speed = 0;
      if (canAnimate()) frame = window.requestAnimationFrame(tick);
      else {
        for (const node of nodes) {
          node.x = node.homeX;
          node.y = node.homeY;
          node.vx = 0;
          node.vy = 0;
        }
        draw(0, 0, false);
      }
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, mobile.matches ? 1 : 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const tokens = getComputedStyle(document.documentElement);
      brand = tokens.getPropertyValue('--color-brand').trim() || brand;
      neutral = tokens.getPropertyValue('--color-muted').trim() || neutral;
      spacing = mobile.matches ? 104 : 76;
      columns = Math.ceil(width / spacing) + 1;
      rows = Math.ceil(height / spacing) + 1;
      nodes = Array.from({ length: rows * columns }, (_, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);
        const x = column * spacing;
        const y = row * spacing;
        return { x, y, homeX: x, homeY: y, vx: 0, vy: 0, radius: 1.25 + (index % 3) * 0.2, phase: index * 0.77 };
      });
      refresh();
    };

    const move = (event: PointerEvent) => {
      if (!canAnimate()) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > width || y > height) {
        pointer.x = -1000;
        pointer.y = -1000;
        pointer.speed = 0;
        return;
      }
      const elapsed = event.timeStamp - lastPointerTime;
      pointer.speed = pointer.x >= 0 && lastPointerTime && elapsed > 0 && elapsed < 150
        ? Math.min(Math.hypot(x - pointer.x, y - pointer.y) / elapsed, 3.5)
        : 0;
      pointer.x = x;
      pointer.y = y;
      lastPointerTime = event.timeStamp;
    };

    const resizeObserver = new ResizeObserver(resize);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      refresh();
    }, { threshold: 0 });
    resizeObserver.observe(container);
    visibilityObserver.observe(container);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', refresh);
    reducedMotion.addEventListener('change', refresh);
    mobile.addEventListener('change', resize);
    resize();

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', refresh);
      reducedMotion.removeEventListener('change', refresh);
      mobile.removeEventListener('change', resize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full select-none" />;
}
