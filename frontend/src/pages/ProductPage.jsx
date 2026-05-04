import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { BVIGauge, SubScoreBar, TrajectoryBadge } from '../components/effects';
import { LogoLockup, solidBtn } from '../components/shared';
import { ALERT_TYPES } from '../components/data';

const BG   = '#0A0A0F';
const CARD = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.06)';

function PageNav({ accent }) {
  return (
    <nav style={{ position: 'sticky', top: 0, zIndex: 40, padding: '18px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)', borderBottom: `0.5px solid ${BORDER}` }}>
      <Link to="/" style={{ textDecoration: 'none' }}><LogoLockup accent={accent} /></Link>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <Link to="/methodology" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>Methodology →</Link>
        <Link to="/signin"><button style={solidBtn(accent)}>Get access</button></Link>
      </div>
    </nav>
  );
}

const SUBS = [
  { name: 'Financial Discipline', val: 17.2, max: 20, desc: 'GST filing regularity, TDS compliance, credit utilisation' },
  { name: 'Revenue Momentum',     val: 22.1, max: 25, desc: 'Trailing 12-week GSTR-1 trend vs sector baseline'         },
  { name: 'Customer Equity',      val: 17.8, max: 20, desc: 'Google ratings, review velocity, social mentions'          },
  { name: 'Operational Stability',val: 17.0, max: 20, desc: 'EPFO headcount, staff churn, operating hours'              },
  { name: 'Market Position',      val: 12.4, max: 15, desc: 'Geo density, competitor proximity, foot traffic'           },
];

export function ProductPage() {
  const { accent } = React.useContext(ThemeCtx);

  return (
    <div style={{ color: '#fff', minHeight: '100vh' }}>
      <PageNav accent={accent} />

      {/* Hero */}
      <section style={{ padding: '100px 48px 80px', borderBottom: `0.5px solid ${BORDER}`, maxWidth: 1240, margin: '0 auto' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 16 }}>PRAGMA PRODUCT</div>
        <h1 style={{ fontSize: 'clamp(36px, 5vw, 72px)', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.05, marginBottom: 20, maxWidth: 900 }}>
          Three signals.<br />Every MSME in India.
        </h1>
        <p style={{ fontSize: 17, color: '#8A8A99', lineHeight: 1.65, maxWidth: 680 }}>
          Pragma synthesises 40+ real-time data streams into three actionable outputs: a vitality score, a default probability, and an alert when things change.
        </p>
        <div style={{ display: 'flex', gap: 14, marginTop: 36 }}>
          {[['01', 'BVI', 'Business Vitality Index', '#A78BFA'], ['02', 'FDP', 'Forward Default Probability', '#E24B4A'], ['03', 'Alerts', '7 signal types, real-time', accent]].map(([n, abbr, full, color]) => (
            <div key={n} onClick={() => document.getElementById(abbr.toLowerCase()).scrollIntoView({ behavior: 'smooth' })}
              style={{ padding: '14px 20px', background: CARD, border: `0.5px solid ${color}33`, borderRadius: 12, cursor: 'pointer', transition: 'border-color .15s' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = color + '66'}
              onMouseLeave={e => e.currentTarget.style.borderColor = color + '33'}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color, letterSpacing: '0.15em', marginBottom: 4 }}>{n}</div>
              <div style={{ fontSize: 20, fontWeight: 500 }}>{abbr}</div>
              <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 3 }}>{full}</div>
            </div>
          ))}
        </div>
      </section>

      {/* BVI Section */}
      <section id="bvi" style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>01 · BVI</div>
          <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 52px)', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.1, maxWidth: 700, marginBottom: 16 }}>
            Business Vitality Index
          </h2>
          <p style={{ fontSize: 16, color: '#8A8A99', maxWidth: 600, marginBottom: 60, lineHeight: 1.65 }}>
            A 0–100 score recomputed every Sunday from five sector-adjusted sub-scores. Calibrated against four years of outcome data across 11.2M businesses.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 72, alignItems: 'center', padding: '56px 64px', background: `linear-gradient(180deg, ${CARD2} 0%, #0A0A10 100%)`, border: `0.5px solid ${BORDER}`, borderRadius: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <BVIGauge score={86} size={300} stroke={16} accent={accent} label="Live BVI" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28 }}>
                <TrajectoryBadge kind="SCALING" size="lg" />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#8A8A99' }}>
                  FDP <span style={{ color: accent, fontWeight: 500 }}>0.08</span> · 180d horizon
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 32 }}>
                {SUBS.map((s, i) => <SubScoreBar key={s.name} {...s} accent={accent} delay={i * 100} />)}
              </div>
              <div style={{ fontSize: 12, color: '#6a6a7a', lineHeight: 1.6, borderTop: `0.5px solid ${BORDER}`, paddingTop: 18 }}>
                Score bands: <span style={{ color: accent }}>71–100 Healthy</span> · <span style={{ color: '#EF9F27' }}>41–70 Watch</span> · <span style={{ color: '#E24B4A' }}>0–40 Distress</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 24 }}>
            {SUBS.map(s => (
              <div key={s.name} style={{ padding: '20px 22px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 12 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.12em', marginBottom: 6 }}>{s.name.toUpperCase()}</div>
                <div style={{ fontSize: 13, color: '#c0c0cc', lineHeight: 1.55 }}>{s.desc}</div>
                <div style={{ marginTop: 12, fontFamily: 'var(--font-mono)', fontSize: 12, color: accent }}>Max {s.max} pts</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FDP Section */}
      <section id="fdp" style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}`, background: '#07070B' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>02 · FDP</div>
          <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 52px)', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.1, maxWidth: 700, marginBottom: 16 }}>
            Forward Default Probability
          </h2>
          <p style={{ fontSize: 16, color: '#8A8A99', maxWidth: 620, marginBottom: 60, lineHeight: 1.65 }}>
            A 0–1 probability that a given business will default on any debt obligation within the next 180 days. Trained on 4.2M labelled events. Updated weekly alongside BVI.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {[
              { range: '0.00 – 0.20', label: 'Low risk', color: accent,      desc: 'Business is healthy with strong operating indicators. No action needed.' },
              { range: '0.21 – 0.40', label: 'Watch',    color: '#A78BFA',   desc: 'Minor signals of stress. Flag for review in next 30 days.' },
              { range: '0.41 – 0.60', label: 'Elevated', color: '#EF9F27',   desc: 'Multiple risk signals converging. Consider reducing exposure or requiring additional security.' },
              { range: '0.61 – 1.00', label: 'High risk', color: '#E24B4A', desc: 'Imminent default risk. Trigger pre-NPA intervention workflow immediately.' },
            ].map(tier => (
              <div key={tier.range} style={{ padding: '28px 28px', background: CARD, border: `0.5px solid ${tier.color}33`, borderRadius: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 500, color: tier.color, letterSpacing: '-0.02em' }}>{tier.range}</div>
                  <div style={{ padding: '4px 12px', background: tier.color + '18', borderRadius: 999, fontFamily: 'var(--font-mono)', fontSize: 10, color: tier.color, letterSpacing: '0.1em' }}>{tier.label.toUpperCase()}</div>
                </div>
                <p style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.55, margin: 0 }}>{tier.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alerts Section */}
      <section id="alerts" style={{ padding: '100px 48px' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>03 · ALERTS</div>
          <h2 style={{ fontSize: 'clamp(28px, 3.5vw, 52px)', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.1, maxWidth: 700, marginBottom: 16 }}>
            Seven signal types. Real-time.
          </h2>
          <p style={{ fontSize: 16, color: '#8A8A99', maxWidth: 600, marginBottom: 60, lineHeight: 1.65 }}>
            Every alert carries a pre-mapped action playbook and a rupee impact estimate. Lenders get notified within minutes — not months.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden' }}>
            {ALERT_TYPES.map((at, i) => (
              <div key={at.key} style={{
                display: 'flex', alignItems: 'flex-start', gap: 20, padding: '22px 28px',
                borderBottom: i < ALERT_TYPES.length - 1 ? `0.5px solid ${BORDER}` : 'none',
              }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: at.color, boxShadow: `0 0 10px ${at.color}88`, flexShrink: 0, marginTop: 4 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'baseline', marginBottom: 5 }}>
                    <span style={{ fontSize: 15, fontWeight: 500, color: '#fff' }}>{at.name}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: at.color }}>₹ {at.rupee}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#8A8A99' }}>{at.desc}</div>
                </div>
                <div style={{ padding: '4px 10px', background: at.color + '15', border: `0.5px solid ${at.color}44`, borderRadius: 6, fontFamily: 'var(--font-mono)', fontSize: 10, color: at.color, flexShrink: 0 }}>
                  {at.key.replace(/_/g, ' ').toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 48px', background: CARD2, borderTop: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 12 }}>Ready to deploy Pragma?</h2>
          <p style={{ fontSize: 14, color: '#8A8A99', marginBottom: 28 }}>Integrate via REST API in under 2 hours. No on-premise setup required.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Link to="/signin"><button style={{ ...solidBtn(accent), padding: '13px 28px', fontSize: 14 }}>Get access →</button></Link>
            <Link to="/docs"><button style={{ padding: '13px 28px', background: 'transparent', border: `0.5px solid ${BORDER}`, borderRadius: 8, color: '#fff', fontSize: 14, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>View API docs</button></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
