import React from 'react';
import { ThemeCtx } from '../ThemeCtx';

const SPACING = 56;

function BgCanvas({ accent }) {
  const ref = React.useRef();

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf;
    let t = 0;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width  = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      t += 0.006;

      const cols = Math.ceil(w / SPACING) + 1;
      const rows = Math.ceil(h / SPACING) + 1;

      // Grid lines — very faint
      ctx.strokeStyle = accent + '14';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(i * SPACING, 0);
        ctx.lineTo(i * SPACING, h);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * SPACING);
        ctx.lineTo(w, j * SPACING);
        ctx.stroke();
      }

      // Intersection dots — slow pulse
      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          const pulse = Math.sin(t + i * 0.37 + j * 0.29) * 0.5 + 0.5;
          ctx.globalAlpha = 0.06 + pulse * 0.14;
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(i * SPACING, j * SPACING, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [accent]);

  return (
    <canvas
      ref={ref}
      style={{ position: 'absolute', inset: 0, display: 'block' }}
    />
  );
}

export function GlobalBackground({ children }) {
  const { accent } = React.useContext(ThemeCtx);

  return (
    <>
      {/* Fixed grid canvas — behind all page content, non-interactive */}
      <div style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        opacity: 0.55,
      }}>
        <BgCanvas accent={accent} />
      </div>

      {/* Page content stacks above the grid */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </div>
    </>
  );
}
