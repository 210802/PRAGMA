// Pragma effects + primitives

// ── Scramble text ──────────────────────────────────────────
function ScrambleText({ text, speed = 38, delay = 0, style, trigger = 0 }) {
  const [display, setDisplay] = React.useState(text);
  const chars = '!<>-_\\/[]{}—=+*^?#________';
  React.useEffect(() => {
    let cancelled = false;
    const queue = [];
    const length = text.length;
    for (let i = 0; i < length; i++) {
      const start = Math.floor(Math.random() * 18);
      const end = start + Math.floor(Math.random() * 18) + 8;
      queue.push({ to: text[i], start, end, char: '' });
    }
    let frame = 0;
    let timer;
    const run = () => {
      if (cancelled) return;
      let out = '', done = 0;
      for (let i = 0; i < queue.length; i++) {
        let q = queue[i];
        if (frame >= q.end) { done++; out += q.to; }
        else if (frame >= q.start) {
          if (!q.char || Math.random() < 0.28) q.char = chars[Math.floor(Math.random() * chars.length)];
          out += q.char;
        } else out += ' ';
      }
      setDisplay(out);
      if (done === queue.length) return;
      frame++;
      timer = setTimeout(run, speed);
    };
    const initial = setTimeout(run, delay);
    return () => { cancelled = true; clearTimeout(timer); clearTimeout(initial); };
  }, [text, trigger, delay, speed]);
  return <span style={style}>{display}</span>;
}

// ── Globe loader ───────────────────────────────────────────
function GlobeLoader({ size = 220, color = '#FFFFFF', accent = '#1D9E75' }) {
  const ref = React.useRef();
  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr; canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    // simplified continent polygons
    const continents = [
      [[-160,70],[-140,70],[-120,60],[-100,50],[-80,28],[-82,25],[-90,30],[-100,30],[-110,25],[-117,32],[-125,40],[-130,55],[-155,60],[-168,65],[-160,70]],
      [[-78,10],[-65,8],[-50,0],[-40,-5],[-36,-10],[-38,-22],[-50,-30],[-58,-38],[-70,-50],[-75,-52],[-73,-40],[-80,-20],[-80,-5],[-78,10]],
      [[-10,36],[0,36],[10,38],[20,36],[28,36],[30,45],[25,55],[15,58],[8,58],[-5,50],[-10,44],[-10,36]],
      [[-17,14],[-10,5],[10,4],[15,0],[30,0],[40,12],[45,12],[50,0],[40,-12],[32,-28],[20,-35],[15,-32],[10,-20],[0,-5],[-10,5],[-17,14]],
      [[30,45],[50,40],[70,35],[90,30],[105,25],[120,25],[130,35],[140,45],[160,55],[170,65],[155,72],[130,72],[100,75],[70,75],[40,70],[30,55],[30,45]],
      [[70,30],[78,20],[80,10],[76,8],[72,15],[68,22],[70,30]],
      [[115,-12],[135,-12],[145,-20],[150,-28],[145,-38],[130,-35],[115,-35],[113,-22],[115,-12]],
      [[-55,60],[-40,60],[-25,75],[-20,82],[-35,82],[-55,75],[-55,60]],
    ];
    let rot = 0, raf;
    const proj = (lng, lat, r) => {
      const L = (lng + r) * Math.PI / 180, la = lat * Math.PI / 180;
      return { x: Math.cos(la) * Math.sin(L), y: -Math.sin(la), z: Math.cos(la) * Math.cos(L) };
    };
    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2, cy = size / 2, r = size * 0.4;
      // outer ring
      ctx.strokeStyle = color + '33'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      // meridians
      ctx.strokeStyle = color + '18'; ctx.lineWidth = 0.5;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        for (let lng = -180; lng <= 180; lng += 5) {
          const p = proj(lng, lat, rot);
          if (p.z > 0) ctx.lineTo(cx + p.x * r, cy + p.y * r);
        }
        ctx.stroke();
      }
      // continents
      ctx.fillStyle = color;
      for (const c of continents) {
        ctx.beginPath();
        let started = false;
        for (const [lng, lat] of c) {
          const p = proj(lng, lat, rot);
          if (p.z > -0.02) {
            const sx = cx + p.x * r, sy = cy + p.y * r;
            if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
          } else started = false;
        }
        ctx.fill();
      }
      // green pulse ring
      const t = performance.now() / 1000;
      for (let i = 0; i < 2; i++) {
        const phase = ((t * 0.6) + i * 0.5) % 2;
        const pr = r + phase * 30;
        const alpha = Math.max(0, 1 - phase / 2) * 0.5;
        ctx.strokeStyle = accent + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.stroke();
      }
      // whirl arcs
      ctx.strokeStyle = accent + '66'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const phase = t * (0.6 + i * 0.3) + i * 1.7;
        ctx.arc(cx, cy, r + 14 + i * 5, phase, phase + 0.7 + i * 0.25);
        ctx.stroke();
      }
      rot = (rot + 0.35) % 360;
      raf = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(raf);
  }, [size, color, accent]);
  return <canvas ref={ref} style={{ width: size, height: size, display: 'block' }} />;
}

// ── Organic blob skeleton ──────────────────────────────────
function OrganicBlob({ width = '100%', height = 48, style, seed = 0 }) {
  const id = React.useId();
  return (
    <div style={{ width, height, overflow: 'hidden', borderRadius: 10, position: 'relative', ...style }}>
      <svg viewBox="0 0 200 60" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
        <defs>
          <filter id={`b-${id}`}>
            <feGaussianBlur stdDeviation="5" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
          </filter>
        </defs>
        <g filter={`url(#b-${id})`} fill="rgba(255,255,255,0.09)">
          <circle cx="30" cy="30" r="16">
            <animate attributeName="cx" values="15;80;15" dur={`${3 + seed * 0.3}s`} repeatCount="indefinite" />
            <animate attributeName="r" values="14;22;14" dur="2.8s" repeatCount="indefinite" />
          </circle>
          <circle cx="100" cy="30" r="18">
            <animate attributeName="cx" values="80;140;80" dur={`${3.4 + seed * 0.25}s`} repeatCount="indefinite" />
            <animate attributeName="r" values="16;24;16" dur="3s" repeatCount="indefinite" />
          </circle>
          <circle cx="170" cy="30" r="14">
            <animate attributeName="cx" values="140;185;140" dur={`${3.2 + seed * 0.4}s`} repeatCount="indefinite" />
            <animate attributeName="r" values="14;20;14" dur="2.5s" repeatCount="indefinite" />
          </circle>
        </g>
      </svg>
    </div>
  );
}

// ── Gravity grid (mouse-reactive dark particle grid) ───────
function GravityGrid({ accent = '#1D9E75' }) {
  const ref = React.useRef();
  const mouse = React.useRef({ x: -9999, y: -9999 });
  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w, h, cols, rows, points = [];
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sp = 34;
      cols = Math.ceil(w / sp) + 1;
      rows = Math.ceil(h / sp) + 1;
      points = [];
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
        points.push({ ox: i * sp, oy: j * sp, x: i * sp, y: j * sp, vx: 0, vy: 0 });
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const onMove = e => {
      const r = canvas.getBoundingClientRect();
      mouse.current.x = e.clientX - r.left;
      mouse.current.y = e.clientY - r.top;
    };
    const onLeave = () => { mouse.current.x = -9999; mouse.current.y = -9999; };
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    let raf;
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      const { x: mx, y: my } = mouse.current;
      const inf = 130;
      for (const p of points) {
        const dx = mx - p.x, dy = my - p.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < inf) {
          const f = (1 - d / inf) * 0.5;
          p.vx -= (dx / (d || 1)) * f;
          p.vy -= (dy / (d || 1)) * f;
        }
        p.vx += (p.ox - p.x) * 0.015;
        p.vy += (p.oy - p.y) * 0.015;
        p.vx *= 0.88; p.vy *= 0.88;
        p.x += p.vx; p.y += p.vy;
      }
      ctx.strokeStyle = accent + '22'; ctx.lineWidth = 0.5;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const p = points[i * rows + j]; if (!p) continue;
        if (i < cols - 1) { const n = points[(i + 1) * rows + j]; if (n) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(n.x, n.y); ctx.stroke(); } }
        if (j < rows - 1) { const n = points[i * rows + j + 1]; if (n) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(n.x, n.y); ctx.stroke(); } }
      }
      for (const p of points) {
        const dx = mx - p.x, dy = my - p.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        const near = Math.max(0, 1 - d / 200);
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.35 + near * 0.65;
        ctx.beginPath(); ctx.arc(p.x, p.y, 1 + near * 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    frame();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.removeEventListener('mousemove', onMove); canvas.removeEventListener('mouseleave', onLeave); };
  }, [accent]);
  return <canvas ref={ref} style={{ width: '100%', height: '100%', display: 'block' }} />;
}

// ── BVI arc gauge ──────────────────────────────────────────
function BVIGauge({ score = 74, size = 240, stroke = 14, label = 'Business Vitality Index', accent = '#1D9E75', distress = false }) {
  const [val, setVal] = React.useState(0);
  React.useEffect(() => {
    let raf, start;
    const dur = 1200;
    const tick = (t) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(score * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);
  const r = (size - stroke) / 2;
  const C = 2 * Math.PI * r;
  const arc = 0.78; // 280deg visible
  const len = C * arc;
  const offset = len * (1 - val / 100);
  const color = val >= 70 ? accent : val >= 50 ? '#EF9F27' : '#E24B4A';
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {distress && (
        <div style={{
          position: 'absolute', inset: -8, borderRadius: '50%',
          border: '2px solid #E24B4A', opacity: 0.6,
          animation: 'pragma-pulse 2s ease-out infinite',
        }} />
      )}
      <svg width={size} height={size} style={{ transform: 'rotate(130deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="rgba(255,255,255,0.06)" strokeWidth={stroke}
          strokeDasharray={`${len} ${C}`} strokeLinecap="round" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke}
          strokeDasharray={`${len} ${C}`} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 12px ${color}66)` }} />
      </svg>
      <div style={{ position: 'absolute', textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: size * 0.28, fontWeight: 500, color: '#fff', lineHeight: 1, letterSpacing: '-0.04em' }}>
          {Math.round(val)}
        </div>
        <div style={{ fontSize: 10, color: '#8A8A99', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: 6 }}>
          {label}
        </div>
      </div>
    </div>
  );
}

// ── Trajectory badge ───────────────────────────────────────
const TRAJECTORIES = {
  SCALING:      { bg: 'rgba(29,158,117,0.14)', fg: '#1D9E75', dot: '#1D9E75' },
  GROWING:      { bg: 'rgba(45,170,180,0.14)', fg: '#2DAAB4', dot: '#2DAAB4' },
  STABLE:       { bg: 'rgba(138,138,153,0.14)', fg: '#A8A8B5', dot: '#8A8A99' },
  DETERIORATING:{ bg: 'rgba(239,159,39,0.14)', fg: '#EF9F27', dot: '#EF9F27' },
  DISTRESSED:   { bg: 'rgba(226,75,74,0.16)', fg: '#E24B4A', dot: '#E24B4A' },
};
function TrajectoryBadge({ kind = 'STABLE', size = 'md', animate = true }) {
  const c = TRAJECTORIES[kind];
  const [mounted, setMounted] = React.useState(!animate);
  React.useEffect(() => { const t = setTimeout(() => setMounted(true), 30); return () => clearTimeout(t); }, []);
  const sz = size === 'sm'
    ? { pad: '3px 9px', font: 10, gap: 6, dot: 5 }
    : size === 'lg'
    ? { pad: '8px 16px', font: 12, gap: 8, dot: 7 }
    : { pad: '5px 12px', font: 11, gap: 7, dot: 6 };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: sz.gap,
      padding: sz.pad, borderRadius: 999,
      background: c.bg, color: c.fg,
      fontFamily: 'var(--font-mono)', fontSize: sz.font, fontWeight: 500,
      letterSpacing: '0.08em',
      transform: mounted ? 'scale(1)' : 'scale(0.85)',
      opacity: mounted ? 1 : 0,
      transition: 'transform .3s ease-out, opacity .3s ease-out',
    }}>
      <span style={{ width: sz.dot, height: sz.dot, borderRadius: '50%', background: c.dot, boxShadow: `0 0 8px ${c.dot}88` }} />
      {kind}
    </span>
  );
}

// ── Sub-score bar ──────────────────────────────────────────
function SubScoreBar({ name, value, max, accent = '#1D9E75', delay = 0 }) {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    let raf, start;
    const tick = t => {
      if (!start) start = t;
      const p = Math.min(1, (t - start - delay) / 900);
      if (p > 0) setV(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, delay]);
  const pct = (v / max) * 100;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 11, color: '#8A8A99', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{name}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#fff', fontWeight: 500 }}>
          {v.toFixed(1)}<span style={{ color: '#4a4a55' }}> / {max}</span>
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`, height: '100%',
          background: `linear-gradient(90deg, ${accent}88, ${accent})`,
          borderRadius: 3,
          boxShadow: `0 0 12px ${accent}66`,
          transition: 'width .1s linear',
        }} />
      </div>
    </div>
  );
}

// ── Sparkline (12 week BVI history) ────────────────────────
function Sparkline({ data, accent = '#1D9E75', width = 380, height = 80 }) {
  if (!data || !data.length) return null;
  const min = 0, max = 100;
  const xs = (i) => (i / (data.length - 1)) * (width - 8) + 4;
  const ys = (v) => height - 8 - ((v - min) / (max - min)) * (height - 16);
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ');
  const area = path + ` L${xs(data.length - 1).toFixed(1)},${height} L${xs(0).toFixed(1)},${height} Z`;
  return (
    <svg width={width} height={height} style={{ display: 'block' }}>
      <defs>
        <linearGradient id="sp-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 50, 75].map(g => (
        <line key={g} x1="0" x2={width} y1={ys(g)} y2={ys(g)} stroke="rgba(255,255,255,0.04)" strokeDasharray="2 3" />
      ))}
      <path d={area} fill="url(#sp-grad)" />
      <path d={path} fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        style={{ filter: `drop-shadow(0 0 6px ${accent}66)` }} />
      {data.map((v, i) => (
        <circle key={i} cx={xs(i)} cy={ys(v)} r={i === data.length - 1 ? 3 : 0} fill={accent} />
      ))}
    </svg>
  );
}

Object.assign(window, {
  ScrambleText, GlobeLoader, OrganicBlob, GravityGrid,
  BVIGauge, TrajectoryBadge, TRAJECTORIES, SubScoreBar, Sparkline,
});
