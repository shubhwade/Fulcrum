'use client';

import { useEffect, useRef } from 'react';

/**
 * Hero background: a field of fine horizontal lines that rise over slow-moving ridges and
 * swell around the cursor. One accent line runs through the field; it dips as it crosses
 * the field, like proceeds settling through the tiers of a capital stack. Canvas 2D,
 * DPR-aware, paused off-screen and in hidden tabs, a single still frame under
 * prefers-reduced-motion.
 */
export function LineField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let colors = { line: 'rgba(200,210,230,0.18)', accent: '#9cb4ff' };
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, strength: 0, target: 0 };

    const read = (): void => {
      const cs = getComputedStyle(canvas);
      colors = {
        line: cs.getPropertyValue('--line-2').trim() || 'rgba(200,210,230,0.18)',
        accent: cs.getPropertyValue('--accent').trim() || '#9cb4ff',
      };
    };
    const resize = (): void => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const LINES = 34;
    const ACCENT = 9;
    // Displacement (upwards is negative) at x for line i.
    const offset = (x: number, i: number, t: number): number => {
      const yBase = (i / (LINES - 1)) * h;
      const ridge1x = w * (0.62 + 0.08 * Math.sin(t * 0.00011));
      const ridge2x = w * (0.9 + 0.05 * Math.cos(t * 0.00009));
      const g = (cx: number, sx: number): number => Math.exp(-((x - cx) ** 2) / (2 * sx * sx));
      const depth = 0.35 + 0.65 * (i / LINES);
      let d = -h * 0.16 * g(ridge1x, w * 0.09) * depth - h * 0.1 * g(ridge2x, w * 0.06) * depth;
      d += Math.sin(x * 0.0035 + i * 0.35 + t * 0.0004) * 3.2;
      if (mouse.strength > 0.001) {
        const dx = x - mouse.x;
        const dy = yBase - mouse.y;
        d -=
          46 *
          mouse.strength *
          Math.exp(-(dx * dx) / (2 * 120 * 120) - (dy * dy) / (2 * 110 * 110));
      }
      return d;
    };

    const draw = (t: number): void => {
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      mouse.strength += (mouse.target - mouse.strength) * 0.06;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < LINES; i++) {
        const accent = i === ACCENT;
        const yBase = (i / (LINES - 1)) * h;
        ctx.beginPath();
        for (let x = 0; x <= w + 8; x += 8) {
          let y = yBase + offset(x, i, t);
          // The accent line steps down through three "tiers" as it crosses the field.
          if (accent)
            y +=
              (h *
                0.045 *
                (Math.tanh((x - w * 0.3) / 40) +
                  Math.tanh((x - w * 0.55) / 40) +
                  Math.tanh((x - w * 0.8) / 40) +
                  3)) /
              2;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = accent ? colors.accent : colors.line;
        ctx.lineWidth = accent ? 1.6 : 1;
        ctx.globalAlpha = accent ? 0.95 : 0.9;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    let start = 0;
    const loop = (t: number): void => {
      raf = requestAnimationFrame(loop);
      if (!start) start = t;
      if (visible && !document.hidden) draw(t - start + 20000);
    };

    const onMove = (e: PointerEvent): void => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = e.clientX - r.left;
      mouse.ty = e.clientY - r.top;
      if (mouse.x < -1000) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.target = 1;
    };
    const onLeave = (): void => {
      mouse.target = 0;
    };

    read();
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(20000);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e?.isIntersecting ?? true;
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      read();
      if (reduce) draw(20000);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const host = canvas.parentElement ?? canvas;
    if (!reduce) {
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerleave', onLeave);
      raf = requestAnimationFrame(loop);
    } else draw(20000);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
