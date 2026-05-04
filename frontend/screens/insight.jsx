(function () {
  const BG     = '#0A0A0F';
  const CARD   = '#111118';
  const CARD2  = '#0E0E14';
  const BORDER = 'rgba(255,255,255,0.07)';
  const API    = '';

  const SECTIONS = [
    { key: 'risks',         label: 'Risks',         color: '#E24B4A' },
    { key: 'anomalies',     label: 'Anomalies',     color: '#EF9F27' },
    { key: 'early_signals', label: 'Early Signals', color: '#A78BFA' },
    { key: 'actions',       label: 'Actions',       color: null },  // uses accent
  ];

  function InsightScreen({ go }) {
    const { accent } = React.useContext(ThemeCtx);
    const [input,   setInput]   = React.useState('');
    const [loading, setLoading] = React.useState(false);
    const [output,  setOutput]  = React.useState(null);
    const [error,   setError]   = React.useState('');

    async function submit() {
      if (!input.trim() || loading) return;
      setLoading(true);
      setError('');
      setOutput(null);
      try {
        const res  = await fetch(`${API}/api/insight`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input: input.trim() }),
        });
        const data = await res.json();
        if (!data.success) {
          setError(data.error || 'Analysis failed');
        } else {
          setOutput(data.output);
        }
      } catch (err) {
        setError('Connection failed — is the backend running on port 3001?');
      } finally {
        setLoading(false);
      }
    }

    return (
      <div style={{ background: BG, minHeight: '100vh', color: '#fff' }}>
        {/* Header */}
        <div style={{
          padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 16,
          borderBottom: `0.5px solid ${BORDER}`, background: '#08080C',
          position: 'sticky', top: 0, zIndex: 20,
        }}>
          <button onClick={() => go('dashboard')} style={{
            background: 'transparent', border: 'none', color: '#8A8A99',
            cursor: 'pointer', padding: 4, fontSize: 18,
          }}>←</button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: '0.12em' }}>
            INSIGHT · RISK ANALYSIS
          </span>
          <div style={{ flex: 1 }} />
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: accent,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: accent }} />
            GPT-3.5
          </div>
        </div>

        <div style={{ maxWidth: 720, margin: '0 auto', padding: '36px 24px 120px' }}>
          {/* Input area */}
          <div style={{ marginBottom: 28 }}>
            <div style={{
              fontSize: 11, color: '#6a6a7a', fontFamily: 'var(--font-mono)',
              letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: 10,
            }}>Business Signal</div>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit(); }}
              placeholder={'Describe the signal — e.g. "Sales dropped 40% this month" or paste field visit observations...'}
              rows={5}
              style={{
                width: '100%', background: CARD,
                border: `0.5px solid ${input ? accent + '44' : BORDER}`,
                borderRadius: 10, padding: '14px 16px', color: '#fff',
                fontSize: 14, resize: 'vertical', outline: 'none',
                fontFamily: 'var(--font-sans)', lineHeight: 1.6,
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
              <span style={{ fontSize: 11, color: '#4a4a55', fontFamily: 'var(--font-mono)' }}>⌘↵ to submit</span>
              <button
                onClick={submit}
                disabled={!input.trim() || loading}
                style={{
                  padding: '11px 28px', background: accent, border: 'none',
                  borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 500,
                  cursor: (!input.trim() || loading) ? 'not-allowed' : 'pointer',
                  opacity: (!input.trim() || loading) ? 0.45 : 1,
                  fontFamily: 'var(--font-sans)',
                  boxShadow: (input.trim() && !loading) ? `0 4px 16px ${accent}44` : 'none',
                  transition: 'opacity .15s, box-shadow .15s',
                }}
              >{loading ? 'Analysing…' : 'Analyse →'}</button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              padding: '12px 16px', background: 'rgba(226,75,74,0.1)',
              border: '0.5px solid rgba(226,75,74,0.3)', borderRadius: 8,
              fontSize: 13, color: '#E24B4A', marginBottom: 24,
            }}>{error}</div>
          )}

          {/* Loading dots */}
          {loading && (
            <div style={{ textAlign: 'center', padding: '48px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 14 }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 8, height: 8, borderRadius: '50%', background: accent,
                    animation: `ins-pulse 1.2s ${i * 0.2}s ease-in-out infinite`,
                  }} />
                ))}
              </div>
              <div style={{ fontSize: 13, color: '#8A8A99' }}>Running risk analysis…</div>
              <style>{`@keyframes ins-pulse{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}`}</style>
            </div>
          )}

          {/* Results */}
          {output && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                fontSize: 11, color: '#6a6a7a', fontFamily: 'var(--font-mono)',
                letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: 2,
              }}>Analysis Results</div>

              {SECTIONS.map(sec => {
                const color = sec.color || accent;
                const items = output[sec.key] || [];
                return (
                  <div key={sec.key} style={{
                    padding: '20px 22px', background: CARD,
                    border: `0.5px solid ${items.length ? color + '33' : BORDER}`,
                    borderRadius: 12,
                  }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', marginBottom: items.length ? 14 : 0,
                    }}>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 11,
                        letterSpacing: '0.14em', textTransform: 'uppercase', color,
                      }}>{sec.label}</span>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 11,
                        padding: '2px 8px', borderRadius: 999,
                        background: items.length ? color + '18' : 'transparent',
                        color: items.length ? color : '#4a4a55',
                      }}>{items.length}</span>
                    </div>

                    {items.length === 0 ? (
                      <div style={{ fontSize: 12, color: '#4a4a55', fontStyle: 'italic' }}>
                        None identified
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {items.map((item, i) => (
                          <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                            <div style={{
                              width: 6, height: 6, borderRadius: '50%',
                              background: color, flexShrink: 0, marginTop: 7,
                              boxShadow: `0 0 5px ${color}88`,
                            }} />
                            <span style={{ fontSize: 13, color: '#c0c0cc', lineHeight: 1.65 }}>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Fallback raw output if JSON parse failed */}
              {output.raw && (
                <div style={{
                  padding: 16, background: CARD2,
                  border: `0.5px solid ${BORDER}`, borderRadius: 10,
                }}>
                  <div style={{
                    fontSize: 11, color: '#6a6a7a', fontFamily: 'var(--font-mono)',
                    textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8,
                  }}>Raw output (JSON parse failed)</div>
                  <pre style={{
                    fontSize: 12, color: '#8A8A99', whiteSpace: 'pre-wrap',
                    margin: 0, fontFamily: 'var(--font-mono)',
                  }}>{output.raw}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  window.InsightScreen = InsightScreen;
})();
