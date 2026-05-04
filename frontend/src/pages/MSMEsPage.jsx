import React from 'react';
import { Link } from 'react-router-dom';
import { ThemeCtx } from '../ThemeCtx';
import { LogoLockup, solidBtn } from '../components/shared';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.06)';

const BENEFITS = [
  {
    icon: '◎',
    title: 'See your business score',
    desc: 'Your Business Vitality Index — a 0–100 score built from GST, EPFO, and payments data — updated every week.',
    detail: ['BVI score with sub-score breakdown', 'Trajectory: Scaling / Stable / Watch / Distress', 'Sector benchmark comparison', 'Historical trend (last 12 weeks)'],
  },
  {
    icon: '⬡',
    title: 'Understand what lenders see',
    desc: 'Pragma is already inside 40+ NBFC underwriting systems. Know exactly what data is being evaluated before you apply.',
    detail: ['GST compliance score', 'EPFO headcount signal', 'Repayment history pattern', 'Geo footprint health'],
  },
  {
    icon: '▲',
    title: 'Get matched to credit offers',
    desc: 'Based on your live BVI, Pragma surfaces lenders who are most likely to approve — no cold applications, no rejections.',
    detail: ['Pre-qualified offer matching', 'Working capital loans up to ₹50L', 'Equipment finance leads', 'MSME government scheme eligibility'],
  },
  {
    icon: '◈',
    title: 'WhatsApp alerts that matter',
    desc: 'Receive a weekly score summary and alerts when your BVI changes significantly or a new credit offer matches your profile.',
    detail: ['Weekly score digest (Monday 9 AM)', 'Score drop alert with reason', 'New offer notification', 'Compliance deadline reminder'],
  },
];

const STEPS = [
  { n: '01', t: 'Register your GSTIN',       d: 'Link your business GSTIN and phone number. Pragma fetches your public data immediately.' },
  { n: '02', t: 'Receive your BVI score',     d: 'Within 15 minutes, your first score is live. See exactly what\'s driving each sub-score.' },
  { n: '03', t: 'See matched lenders',        d: 'Pragma shows which lenders are actively looking for businesses with your risk profile.' },
  { n: '04', t: 'Apply with one tap',         d: 'Pre-filled application using verified data. Lender gets your BVI — no paperwork.' },
];

const STATS = [
  { v: '₹2.4Cr',  l: 'Average credit accessed via Pragma' },
  { v: '3 days',  l: 'Average approval time for matched offers' },
  { v: '11.2M',   l: 'MSMEs already scored' },
  { v: 'Free',    l: 'For MSMEs, always' },
];

export function MSMEsPage() {
  const { accent } = React.useContext(ThemeCtx);

  return (
    <div style={{ color: '#fff', minHeight: '100vh' }}>
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, padding: '18px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)', borderBottom: `0.5px solid ${BORDER}` }}>
        <Link to="/" style={{ textDecoration: 'none' }}><LogoLockup accent={accent} /></Link>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Link to="/product" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>Product</Link>
          <Link to="/lenders" style={{ fontSize: 13, color: '#a0a0af', textDecoration: 'none' }}>For Lenders</Link>
          <Link to="/signin"><button style={solidBtn(accent)}>Get your score</button></Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ padding: '100px 48px 80px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.18em', marginBottom: 16 }}>FOR MSME OWNERS</div>
          <h1 style={{ fontSize: 'clamp(36px, 5vw, 68px)', fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.05, marginBottom: 20, maxWidth: 820 }}>
            Your business has a credit score. Now you can see it too.
          </h1>
          <p style={{ fontSize: 17, color: '#8A8A99', lineHeight: 1.65, maxWidth: 640, marginBottom: 48 }}>
            Pragma gives MSME owners a real-time view of their Business Vitality Index — the same score lenders already use to decide who gets credit.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, maxWidth: 960 }}>
            {STATS.map(s => (
              <div key={s.l}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em' }}>{s.v}</div>
                <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.12em', marginTop: 5 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>WHAT YOU GET</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 56 }}>
            More than a score.
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {BENEFITS.map(b => (
              <div key={b.title} style={{ padding: '32px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 16 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, color: accent, marginBottom: 14 }}>{b.icon}</div>
                <h3 style={{ fontSize: 19, fontWeight: 500, marginBottom: 10, letterSpacing: '-0.01em' }}>{b.title}</h3>
                <p style={{ fontSize: 14, color: '#8A8A99', lineHeight: 1.6, marginBottom: 20 }}>{b.desc}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {b.detail.map(d => (
                    <div key={d} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, color: '#c0c0cc' }}>
                      <span style={{ color: accent, flexShrink: 0, marginTop: 1 }}>✓</span>
                      {d}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding: '100px 48px', borderBottom: `0.5px solid ${BORDER}`, background: '#07070B' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>HOW IT WORKS</div>
          <h2 style={{ fontSize: 'clamp(26px, 3vw, 44px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 56 }}>
            From GSTIN to credit offer in 15 minutes.
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
            {STEPS.map((s, i) => (
              <div key={s.n} style={{ padding: '28px 24px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 14, position: 'relative' }}>
                {i < STEPS.length - 1 && (
                  <div style={{ position: 'absolute', top: 36, right: -10, width: 20, height: 0.5, background: BORDER, zIndex: 1 }} />
                )}
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: accent, letterSpacing: '0.14em', marginBottom: 16 }}>{s.n}</div>
                <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 10, letterSpacing: '-0.01em' }}>{s.t}</h3>
                <p style={{ fontSize: 13, color: '#8A8A99', lineHeight: 1.6, margin: 0 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy note */}
      <section style={{ padding: '56px 48px', borderBottom: `0.5px solid ${BORDER}` }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#6a6a7a', letterSpacing: '0.18em', marginBottom: 12 }}>YOUR DATA</div>
            <h2 style={{ fontSize: 'clamp(22px, 2.5vw, 36px)', fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 16 }}>
              Public data only. Nothing you haven't already filed.
            </h2>
            <p style={{ fontSize: 14, color: '#8A8A99', lineHeight: 1.65 }}>
              Pragma uses only publicly available signals — GST filing records, EPFO registration, business registration data, and aggregated footfall proxies. We never access your bank account or private financials without explicit consent.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { src: 'GSTN Portal',    what: 'GST filing frequency and turnover range' },
              { src: 'EPFO',           what: 'Registered employee count and changes' },
              { src: 'MCA / ROC',      what: 'Business registration and compliance' },
              { src: 'Aggregated geo', what: 'Foot traffic proxy (no personal GPS)' },
            ].map(row => (
              <div key={row.src} style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 20, padding: '14px 18px', background: CARD, border: `0.5px solid ${BORDER}`, borderRadius: 10, alignItems: 'start' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#fff' }}>{row.src}</div>
                <div style={{ fontSize: 13, color: '#8A8A99' }}>{row.what}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 48px' }}>
        <div style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: 34, fontWeight: 500, letterSpacing: '-0.02em', marginBottom: 14 }}>
            Check your business score.
          </h2>
          <p style={{ fontSize: 14, color: '#8A8A99', marginBottom: 32, lineHeight: 1.6 }}>
            Free for MSME owners. Takes 2 minutes. No bank details required.
          </p>
          <Link to="/signin"><button style={{ ...solidBtn(accent), padding: '14px 32px', fontSize: 15 }}>Get my score →</button></Link>
        </div>
      </section>
    </div>
  );
}
