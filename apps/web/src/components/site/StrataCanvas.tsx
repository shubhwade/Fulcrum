'use client';

import { useEffect, useRef } from 'react';

/**
 * Hero visual: "liquidity strata". Thin, slowly breathing horizontal strata stand for the
 * layers of a capital stack; droplets fall through them, pausing at each boundary as a tier
 * fills, and turn accent-coloured once they reach the last stratum (your slice).
 * Canvas 2D, DPR-aware, paused off-screen and in hidden tabs, static under reduced motion.
 */
export function StrataCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let colors = {
      line: '#888',
      text: '#ccc',
      accent: '#5eead4',
      muted: '#888',
      font: 'monospace',
    };

    const readColors = (): void => {
      const cs = getComputedStyle(document.documentElement);
      colors = {
        line: cs.getPropertyValue('--d3').trim() || '#888',
        text: cs.getPropertyValue('--d2').trim() || '#ccc',
        accent: cs.getPropertyValue('--accent').trim() || '#5eead4',
        muted: cs.getPropertyValue('--muted').trim() || '#888',
        font:
          getComputedStyle(document.body).getPropertyValue('--font-geist-mono').trim() ||
          'monospace',
      };
    };

    const LINES = 54;
    const BANDS = [0.2, 0.42, 0.62, 0.8]; // tier boundaries (fractions of height)
    const BAND_LABELS = ['Debt · senior', 'Preference', 'Common', 'Your slice'];
    const lineY = (i: number): number => 0.14 + (i / (LINES - 1)) * 0.84;
    const boundaryLines = new Set(BANDS.map((b) => Math.round(((b - 0.14) / 0.84) * (LINES - 1))));

    interface Drop {
      x: number;
      y: number;
      v: number;
      hold: number;
      lastBand: number;
    }
    const drops: Drop[] = [];
    const spawn = (d?: Drop): Drop => {
      const n = d ?? { x: 0, y: 0, v: 0, hold: 0, lastBand: -1 };
      n.x = w > 900 ? w * (0.56 + Math.random() * 0.42) : w * (0.05 + Math.random() * 0.9);
      n.y = d ? -Math.random() * h * 0.25 : Math.random() * h; // first frame: spread over the whole height
      n.v = 0.6 + Math.random() * 0.8;
      n.hold = 0;
      n.lastBand = d ? -1 : BANDS.filter((b) => n.y / h >= b).length - 1;
      return n;
    };

    const resize = (): void => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(90, w / 16));
      while (drops.length < target) drops.push(spawn());
      drops.length = target;
    };

    const wave = (x: number, i: number, t: number): number => {
      const amp = 3 + 9 * Math.sin((i / LINES) * Math.PI);
      return (
        Math.sin(x * 0.0042 + i * 0.21 + t * 0.00035) * amp +
        Math.sin(x * 0.0011 - t * 0.0002 + i * 0.05) * amp * 0.6
      );
    };

    const draw = (t: number): void => {
      ctx.clearRect(0, 0, w, h);
      // strata, faded in from the left so the headline stays clean
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, 'rgba(0,0,0,1)');
      for (let i = 0; i < LINES; i++) {
        const base = lineY(i) * h;
        const boundary = boundaryLines.has(i);
        const last = i === LINES - 1 - Math.round(LINES * 0.05);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const y = base + wave(x, i, t);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = last ? colors.accent : colors.line;
        ctx.globalAlpha = last ? 0.9 : boundary ? 0.7 : 0.22;
        ctx.lineWidth = last ? 1.4 : boundary ? 1 : 0.7;
        ctx.stroke();
      }
      // tier labels at the right edge
      ctx.globalAlpha = 1;
      ctx.font = `500 10px ${colors.font}, monospace`;
      ctx.textAlign = 'right';
      if (w > 900)
        BANDS.forEach((b, k) => {
          const label = BAND_LABELS[k] ?? '';
          ctx.fillStyle = k === BANDS.length - 1 ? colors.accent : colors.muted;
          ctx.fillText(
            label.toUpperCase().split('').join(String.fromCharCode(8202)),
            w - 28,
            b * h + wave(w - 28, 0, t) * 0.2 + 18,
          );
        });
      ctx.globalAlpha = 1;
      // mask the left side
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';

      if (reduce) return;
      // droplets
      for (const d of drops) {
        const frac = d.y / h;
        let band = -1;
        for (let b = 0; b < BANDS.length; b++) if (frac >= (BANDS[b] ?? 1)) band = b;
        if (band > d.lastBand) {
          d.lastBand = band;
          d.hold = 6 + Math.random() * 18; // pool briefly as each tier fills
          d.v *= 0.3;
        }
        if (d.hold > 0) d.hold -= 1;
        else d.v = Math.min(4.5, d.v + 0.05);
        d.y += d.hold > 0 ? 0.05 : d.v;
        const inYou = frac > 0.8;
        const y = d.y + wave(d.x, Math.round(frac * LINES), t) * 0.3;
        const len = 4 + d.v * 7;
        const trail = ctx.createLinearGradient(d.x, y - len, d.x, y);
        const c = inYou ? colors.accent : colors.text;
        trail.addColorStop(0, 'rgba(0,0,0,0)');
        trail.addColorStop(1, c);
        ctx.globalAlpha = (inYou ? 0.95 : 0.6) * (w > 900 ? 1 : 0.5);
        ctx.strokeStyle = trail;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(d.x, y - len);
        ctx.lineTo(d.x, y);
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(d.x, y, inYou ? 1.7 : 1.3, 0, Math.PI * 2);
        ctx.fill();
        if (d.y > h * 0.985) spawn(d);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t: number): void => {
      if (visible && !document.hidden) draw(t);
      raf = requestAnimationFrame(loop);
    };

    readColors();
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e?.isIntersecting ?? true;
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      readColors();
      if (reduce) draw(0);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (): void => {
      readColors();
      if (reduce) draw(0);
    };
    mq.addEventListener('change', onScheme);

    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      mq.removeEventListener('change', onScheme);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
