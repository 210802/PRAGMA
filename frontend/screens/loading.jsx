// Pragma Loading screen — globe + PRAGMA letter-by-letter + pulse

function LoadingScreen({ onDone }) {
  const accent = React.useContext(ThemeCtx).accent;
  const [reveal, setReveal] = React.useState(0);
  const letters = 'PRAGMA'.split('');

  React.useEffect(() => {
    const stagger = 140;
    const timers = letters.map((_, i) =>
      setTimeout(() => setReveal(r => Math.max(r, i + 1)), 1200 + i * stagger)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div style={{
      width: '100%', height: '100%', background: '#0A0A0F',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column', position: 'relative', overflow: 'hidden',
    }}>
      {/* bg vignette */}
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(circle at 50% 50%, ${accent}18 0%, transparent 60%)`,
      }} />

      {/* corner labels */}
      <div style={{
        position: 'absolute', top: 32, left: 40, fontFamily: 'var(--font-mono)',
        fontSize: 11, color: '#4a4a55', letterSpacing: '0.15em',
      }}>
        PRAGMA · v4.2.0
      </div>
      <div style={{
        position: 'absolute', top: 32, right: 40, fontFamily: 'var(--font-mono)',
        fontSize: 11, color: '#4a4a55', letterSpacing: '0.15em',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: accent, boxShadow: `0 0 8px ${accent}` }} />
        LIVE · 27,418 SIGNALS/MIN
      </div>
      <div style={{
        position: 'absolute', bottom: 32, left: 40, fontFamily: 'var(--font-mono)',
        fontSize: 10, color: '#3a3a45', letterSpacing: '0.15em',
      }}>
        SME FUTURE INTELLIGENCE LAYER
      </div>
      <div style={{
        position: 'absolute', bottom: 32, right: 40, fontFamily: 'var(--font-mono)',
        fontSize: 10, color: '#3a3a45', letterSpacing: '0.15em',
      }}>
        LOADING MODEL · BVI.v12 · FDP.v07
      </div>

      {/* globe */}
      <GlobeLoader size={260} color="#FFFFFF" accent={accent} />

      {/* letter-by-letter PRAGMA */}
      <div style={{
        marginTop: 42, display: 'flex', gap: 12,
        fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 500,
        letterSpacing: '0.25em', color: '#fff',
      }}>
        {letters.map((l, i) => (
          <span key={i} style={{
            display: 'inline-block',
            opacity: reveal > i ? 1 : 0,
            transform: reveal > i ? 'translateY(0)' : 'translateY(6px)',
            transition: 'all .4s ease-out',
            textShadow: reveal > i ? `0 0 18px ${accent}66` : 'none',
          }}>{l}</span>
        ))}
      </div>

      <div style={{
        marginTop: 16, fontSize: 11, color: '#6a6a7a',
        letterSpacing: '0.2em', textTransform: 'uppercase',
      }}>
        Initialising Signal Layer
      </div>

      {/* enter button */}
      <button onClick={onDone} style={{
        position: 'absolute', bottom: 72,
        padding: '10px 24px', border: `1px solid ${accent}`,
        background: 'transparent', color: accent,
        fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.2em',
        borderRadius: 999, cursor: 'pointer', textTransform: 'uppercase',
        opacity: reveal >= 6 ? 1 : 0, transition: 'opacity .6s ease-out .6s',
      }}>Enter Pragma →</button>
    </div>
  );
}

window.LoadingScreen = LoadingScreen;
