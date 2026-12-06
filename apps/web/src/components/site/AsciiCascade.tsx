'use client';

import { useEffect, useRef } from 'react';

/**
 * Hero figure: an ASCII cascade. Proceeds pour over four stepped ledges (debt,
 * preference, common, you), pooling on each before spilling to the next, rendered as a
 * monospace character field. Canvas 2D, throttled to ~30fps, paused off-screen and in
 * hidden tabs; a single static frame under prefers-reduced-motion.
 */
const TIERS = ['DEBT', 'PREFERENCE', 'COMMON', 'YOU'];
const RIPPLE = ['~', '-', '=', '≈', '~', '-'];
const FALL = ['|', '¦', ':', '!', '|', '.', "'"];
const SPLASH = ['*', '·', '°', '.', '˙'];

export function AsciiCascade({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = 0;
    let visible = true;
    let w = 0;
    let h = 0;
    let colors = { ink: '#ece6d6', dim: '#6d7266', accent: '#cdac6b', font: 'monospace' };

    const read = (): void => {
      const cs = getComputedStyle(canvas);
      colors = {
        ink: cs.getPropertyValue('--d2').trim() || '#bdb8a6',
        dim: cs.getPropertyValue('--d4').trim() || '#4d5249',
        accent: cs.getPropertyValue('--accent').trim() || '#cdac6b',
        font:
          getComputedStyle(document.body).getPropertyValue('--font-geist-mono').trim() ||
          'monospace',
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
    // Deterministic pseudo-noise so the field is stable frame to frame.
    const hash = (x: number, y: number): number => {
      const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    const draw = (t: number): void => {
      ctx.clearRect(0, 0, w, h);
      const cw = w < 520 ? 7.5 : 9;
      const ch = w < 520 ? 13 : 15;
      const cols = Math.floor(w / cw);
      const rows = Math.floor(h / ch);
      ctx.font = `${w < 520 ? 10 : 12}px ${colors.font}, monospace`;
      ctx.textBaseline = 'top';
      const put = (c: number, r: number, s: string, color: string, alpha: number): void => {
        if (c < 0 || c >= cols || r < 0 || r >= rows) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillText(s, c * cw, r * ch);
      };
      const time = t / 1000;

      // faint dither sky
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const n = hash(c, r);
          if (n > 0.965)
            put(c, r, n > 0.992 ? '+' : '.', colors.dim, 0.5 + 0.4 * Math.sin(time * 0.8 + n * 40));
        }

      // ledges: staggered down and to the right
      const ledges = TIERS.map((label, k) => {
        const row = Math.round(rows * (0.2 + k * 0.2));
        const a = Math.round(cols * (0.06 + k * 0.17));
        const b = Math.min(cols - 3, Math.round(cols * (0.46 + k * 0.17)));
        return { label, row, a, b, k };
      });
      // source stream from the top into the first ledge
      const src = (ledges[0]?.a ?? 2) + 3;
      for (let r = 0; r < (ledges[0]?.row ?? 0) - 1; r++) {
        const n = hash(src, r - Math.floor(time * 14));
        put(src, r, FALL[Math.floor(n * FALL.length)] ?? '|', colors.ink, 0.55 + 0.4 * n);
        if (n > 0.6) put(src + 1, r, ':', colors.ink, 0.35);
      }

      ledges.forEach((L, i) => {
        const you = i === ledges.length - 1;
        const color = you ? colors.accent : colors.ink;
        // ledge
        for (let c = L.a; c <= L.b; c++)
          put(c, L.row, c === L.a || c === L.b ? '+' : '─', colors.dim, 0.95);
        // pool surface (ripples)
        for (let c = L.a + 1; c < L.b; c++) {
          const ph = Math.sin(c * 0.55 - time * 2.6 + i) + Math.sin(c * 0.21 + time * 1.3);
          const ch2 = RIPPLE[Math.floor(((ph + 2) / 4) * RIPPLE.length) % RIPPLE.length] ?? '~';
          put(c, L.row - 1, ch2, color, you ? 0.95 : 0.7);
          if (hash(c, Math.floor(time * 3)) > 0.86) put(c, L.row - 2, '·', color, 0.45);
        }
        // tier label under the ledge
        const lbl = `${String(i + 1).padStart(2, '0')} ${L.label}`;
        for (let j = 0; j < lbl.length; j++)
          put(L.a + j, L.row + 1, lbl[j] ?? '', you ? colors.accent : colors.dim, 0.95);
        // spill from the right lip to the next ledge
        const next = ledges[i + 1];
        if (next) {
          for (let r = L.row; r < next.row - 1; r++) {
            for (let d = 0; d < 2; d++) {
              const n = hash(L.b + d * 7, r - Math.floor(time * 16));
              put(
                L.b + 1 + d,
                r,
                FALL[Math.floor(n * FALL.length)] ?? '|',
                next.k === 3 ? colors.accent : colors.ink,
                0.5 + 0.45 * n,
              );
            }
          }
          // splash
          for (let s = -2; s <= 3; s++) {
            const n = hash(s, Math.floor(time * 8));
            if (n > 0.5)
              put(
                L.b + 1 + s,
                next.row - 2,
                SPLASH[Math.floor(n * SPLASH.length)] ?? '·',
                next.k === 3 ? colors.accent : colors.ink,
                0.7 * n,
              );
          }
        }
      });
      ctx.globalAlpha = 1;
    };

    const loop = (t: number): void => {
      if (visible && !document.hidden && t - last > 33) {
        draw(t);
        last = t;
      }
      raf = requestAnimationFrame(loop);
    };

    read();
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e?.isIntersecting ?? true;
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      read();
      draw(performance.now());
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = (): void => {
      read();
      draw(performance.now());
    };
    mq.addEventListener('change', onScheme);
    if (reduce) draw(4000);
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
