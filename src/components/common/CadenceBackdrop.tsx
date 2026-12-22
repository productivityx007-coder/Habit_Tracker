import React, { useEffect, useRef } from 'react';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CadenceBackdropProps {
  seed?: number;
}

/**
 * Deterministic seeded botanical phyllotaxis & contour field.
 * Uses the golden angle (137.508 deg) to position quiet organic seed nodes
 * alongside gentle contour arcs in Soft Sage (#9DC08B) and Medium Fern (#609966).
 */
export const CadenceBackdrop: React.FC<CadenceBackdropProps> = ({ seed = 40721 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animFrameId: number | null = null;
    let startTime = performance.now();

    const resizeAndDraw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(rect.width, 1);
      const height = Math.max(rect.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const sageRgb = '157, 192, 139';
      const fernRgb = '96, 153, 102';
      const forestRgb = isDark ? '237, 241, 214' : '64, 81, 59';

      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.00022;
      const rand = mulberry32(seed);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));

      // Subtle phyllotaxis seed arrangement anchored softly in top-right / bottom-left quadrants
      const focalX = width * 0.78;
      const focalY = height * 0.36;
      const maxSpread = Math.min(width, height) * 0.56;
      const count = 140;

      for (let i = 1; i <= count; i++) {
        const t = i / count;
        const r = Math.sqrt(t) * maxSpread;
        const theta = i * goldenAngle + elapsed * 0.14;
        const jitter = (rand() - 0.5) * 4;
        const x = focalX + Math.cos(theta) * (r + jitter);
        const y = focalY + Math.sin(theta) * (r + jitter);

        const breath = 0.5 + 0.5 * Math.sin(elapsed * 2 + i * 0.28);
        const alpha = (0.08 + breath * 0.1) * (1 - t * 0.55);
        ctx.fillStyle = `rgba(${i % 4 === 0 ? fernRgb : sageRgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.35 + (1 - t) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate botanical contour arcs along the lower margin
      ctx.lineWidth = 1;
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        const baseY = height * (0.64 + band * 0.11);
        const amp = 14 + band * 6;
        const freq = 0.0032 + band * 0.0008;
        for (let x = 0; x <= width; x += 14) {
          const y =
            baseY +
            Math.sin(x * freq + elapsed + band * 1.1) * amp +
            Math.cos(x * freq * 0.55 - elapsed * 0.5) * (amp * 0.4);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${forestRgb}, ${isDark ? 0.07 : 0.06})`;
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        animFrameId = requestAnimationFrame(resizeAndDraw);
      }
    };

    animFrameId = requestAnimationFrame(resizeAndDraw);

    const handleThemeChange = () => {
      startTime = performance.now();
      resizeAndDraw(startTime);
    };
    window.addEventListener('habitflow-theme-change', handleThemeChange);

    return () => {
      if (animFrameId !== null) cancelAnimationFrame(animFrameId);
      window.removeEventListener('habitflow-theme-change', handleThemeChange);
    };
  }, [seed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};
