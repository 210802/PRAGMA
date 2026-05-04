import React from 'react';
import { ThemeCtx } from '../ThemeCtx';
import { ALERT_TYPES, ACTION_PLAYBOOKS } from '../components/data';
import { GlobeLoader, BVIGauge, TrajectoryBadge, Sparkline, ScrambleText } from '../components/effects';
import { IOSDevice } from '../components/ios-frame';
import { LogoLockup, ghostBtn, solidBtn } from '../components/shared';
import { apiGet, apiPost, apiDelete } from '../lib/api';

const EMPTY_ME = { name: 'You', business: null };

export function MobileApp({ go }) {
  const { accent } = React.useContext(ThemeCtx);
  const [tab, setTab] = React.useState('home');
  const [splashStep, setSplashStep] = React.useState(3);
  const [me, setMe] = React.useState(EMPTY_ME);

  React.useEffect(() => {
    apiGet('/api/businesses').then(d => {
      const list = Array.isArray(d) ? d : d?.businesses;
      if (list?.length > 0) setMe(prev => ({ ...prev, business: list[0] }));
    });
  }, []);

  const screen = splashStep < 3
    ? <SplashScreen step={splashStep} next={() => setSplashStep(s => s + 1)} accent={accent} />
    : tab === 'home'    ? <MHome me={me} accent={accent} setTab={setTab} />
    : tab === 'score'   ? <MScore me={me} accent={accent} />
    : tab === 'alerts'  ? <MAlerts accent={accent} />
    :                     <MProfile me={me} accent={accent} />;

  return (
    <div style={{
      minHeight: '100%', background: '#06060A', display: 'flex',
      flexDirection: 'column', alignItems: 'center', padding: '48px 24px 64px', gap: 40,
    }}>
      <div style={{ textAlign: 'center', maxWidth: 520 }}>
        <div onClick={() => go('landing')} style={{ cursor: 'pointer', display: 'inline-block', marginBottom: 14 }}>
          <LogoLockup accent={accent} />
        </div>
        <div style={{ color: '#8A8A99', fontSize: 13, marginTop: 10 }}>
          The MSME owner app — check your own Business Vitality score, get WhatsApp alerts, and see pre-qualified credit offers.
        </div>
      </div>

      <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start', flexWrap: 'wrap', justifyContent: 'center' }}>
        <div style={{ position: 'relative' }}>
          <IOSDevice width={390} height={844} dark={true}>
            <div style={{ background: '#0A0A0F', minHeight: '100%', paddingTop: 56, color: '#fff', fontFamily: 'var(--font-sans)' }}>
              {screen}
              {splashStep >= 3 && <MTabBar tab={tab} setTab={setTab} accent={accent} />}
            </div>
          </IOSDevice>
          <div style={{ display: 'flex', gap: 6, marginTop: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            {[
              ['splash0', 'Onboarding 1', () => setSplashStep(0)],
              ['splash1', 'Onboarding 2', () => setSplashStep(1)],
              ['splash2', 'Onboarding 3', () => setSplashStep(2)],
              ['home',    'Home',         () => { setSplashStep(3); setTab('home'); }],
              ['score',   'Score',        () => { setSplashStep(3); setTab('score'); }],
              ['alerts',  'Alerts',       () => { setSplashStep(3); setTab('alerts'); }],
              ['profile', 'Profile',      () => { setSplashStep(3); setTab('profile'); }],
            ].map(([k, label, fn]) => {
              const active = (k.startsWith('splash') && splashStep === Number(k.slice(6))) ||
                             (splashStep === 3 && k === tab);
              return (
                <button key={k} onClick={fn} style={{
                  padding: '5px 11px', fontSize: 11, borderRadius: 999,
                  background: active ? accent : 'transparent',
                  color: active ? '#fff' : '#8A8A99',
                  border: `0.5px solid ${active ? accent : 'rgba(255,255,255,0.12)'}`,
                  cursor: 'pointer', fontFamily: 'var(--font-sans)',
                }}>{label}</button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function SplashScreen({ step, next, accent }) {
  if (step === 0) {
    return (
      <div style={{ height: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 28, textAlign: 'center', gap: 32 }}>
        <GlobeLoader size={200} color="#fff" accent={accent} />
        <div>
          <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
            <ScrambleText text="Your business, predicted." speed={34} />
          </div>
          <div style={{ color: '#8A8A99', fontSize: 14, marginTop: 14, lineHeight: 1.55 }}>
            Pragma watches 40+ signals across your filings, payments, and customer pulse — and tells you where you're heading.
          </div>
        </div>
        <button onClick={next} style={{ ...solidBtn(accent), padding: '14px 30px', borderRadius: 12 }}>
          Continue →
        </button>
        <SplashDots step={0} accent={accent} />
      </div>
    );
  }
  if (step === 1) {
    return (
      <div style={{ height: 760, display: 'flex', flexDirection: 'column', padding: 28, gap: 24 }}>
        <div style={{ paddingTop: 20 }}>
          <div style={{ fontSize: 11, color: accent, fontFamily: 'var(--font-mono)', letterSpacing: '0.15em', marginBottom: 8 }}>02 OF 03</div>
          <div style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.22, marginBottom: 8 }}>Connect your GST.</div>
          <div style={{ color: '#8A8A99', fontSize: 13.5, lineHeight: 1.55 }}>We pull your GSTR-1 and 3B summaries via Account Aggregator. Read-only. Takes 20 seconds.</div>
        </div>
        <div style={{ padding: 16, background: '#111118', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 12 }}>
          <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>GSTIN</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, color: '#fff', letterSpacing: '0.05em' }}>24AAACP5678B2Z9</div>
        </div>
        <div style={{ padding: 16, background: '#111118', border: '0.5px solid rgba(255,255,255,0.08)', borderRadius: 12 }}>
          <div style={{ fontSize: 11, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Business name</div>
          <div style={{ fontSize: 16, color: '#fff' }}>Patel Hardware Mart</div>
        </div>
        <div style={{ marginTop: 'auto', marginBottom: 60, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button onClick={next} style={{ ...solidBtn(accent), width: '100%', padding: 16, fontSize: 15, borderRadius: 12 }}>Authorise via AA</button>
          <SplashDots step={1} accent={accent} />
        </div>
      </div>
    );
  }
  return (
    <div style={{ height: 760, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 28, textAlign: 'center', gap: 28 }}>
      <div style={{ position: 'relative', width: 140, height: 140 }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `2px solid ${accent}`, opacity: 0.6, animation: 'pragma-pulse 1.8s ease-out infinite' }} />
        <div style={{ position: 'absolute', inset: 16, borderRadius: '50%', border: `2px solid ${accent}`, opacity: 0.4, animation: 'pragma-pulse 1.8s ease-out infinite .4s' }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 40px ${accent}88` }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M4 12l5 5 11-11" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        </div>
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em' }}>Pragma is now watching.</div>
        <div style={{ color: '#8A8A99', fontSize: 14, marginTop: 12, lineHeight: 1.55, maxWidth: 300, margin: '12px auto 0' }}>
          Your first BVI score arrives Sunday at 7 AM. We'll WhatsApp you the moment anything changes.
        </div>
      </div>
      <button onClick={next} style={{ ...solidBtn(accent), padding: '14px 30px', borderRadius: 12 }}>Open Pragma</button>
      <SplashDots step={2} accent={accent} />
    </div>
  );
}

function SplashDots({ step, accent }) {
  return (
    <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: i === step ? 22 : 6, height: 6, borderRadius: 3,
          background: i === step ? accent : 'rgba(255,255,255,0.2)',
          transition: 'all .3s',
        }} />
      ))}
    </div>
  );
}

function MHome({ me, accent, setTab }) {
  const biz = me.business;
  if (!biz) {
    return (
      <div style={{ padding: '32px 20px', textAlign: 'center', color: '#6a6a7a', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, paddingTop: 80 }}>
        <div style={{ fontSize: 40 }}>◌</div>
        <div style={{ fontSize: 16, fontWeight: 500, color: '#c0c0cc' }}>No business linked yet</div>
        <div style={{ fontSize: 13, lineHeight: 1.6, maxWidth: 260 }}>Your GSTIN needs to be added by a Pragma admin. Once linked, your BVI score appears here every Sunday.</div>
      </div>
    );
  }
  const sub_rm = biz.sub_rm ?? biz.sub?.rm ?? 0;
  const sub_fd = biz.sub_fd ?? biz.sub?.fd ?? 0;
  const sub_ce = biz.sub_ce ?? biz.sub?.ce ?? 0;
  const traj = biz.trajectory || biz.traj || 'STABLE';
  const subs = [
    { name: 'Revenue', val: sub_rm, max: 25 },
    { name: 'Finance', val: sub_fd, max: 20 },
    { name: 'Customer', val: sub_ce, max: 20 },
  ];
  return (
    <div style={{ padding: '8px 20px 120px', height: 780, overflow: 'auto' }}>
      <div style={{ fontSize: 13, color: '#8A8A99', marginTop: 8 }}>Good morning,</div>
      <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.01em' }}>{me.name}</div>
      <div style={{ fontSize: 12, color: '#6a6a7a', marginTop: 2, fontFamily: 'var(--font-mono)', letterSpacing: '0.04em' }}>{biz.name} · {biz.gstin}</div>

      <div style={{
        marginTop: 22, padding: 22, borderRadius: 18,
        background: `linear-gradient(160deg, ${accent}14, #111118 70%)`,
        border: '0.5px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 10, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.15em', fontFamily: 'var(--font-mono)' }}>This Sunday</div>
            <div style={{ fontSize: 11, color: '#c0c0cc', marginTop: 4 }}>Business Vitality Index</div>
          </div>
          <TrajectoryBadge kind={traj} size="sm" />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '14px 0' }}>
          <BVIGauge score={biz.bvi ?? 0} size={200} stroke={12} accent={accent} label="" />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 500, color: '#fff' }}>
              {Math.round((biz.fdp ?? 0) * 100)}<span style={{ color: '#6a6a7a', fontSize: 14 }}>%</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#8A8A99', marginTop: 2 }}>default risk · 180d</div>
          </div>
          <button onClick={() => setTab('score')} style={{ ...ghostBtn(), padding: '8px 14px', fontSize: 12 }}>View score →</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 14 }}>
        {subs.map(s => (
          <div key={s.name} style={{ padding: 12, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize: 10, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.name}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 500, color: '#fff', marginTop: 4 }}>
              {s.val.toFixed(1)}
            </div>
            <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, marginTop: 6, overflow: 'hidden' }}>
              <div style={{ width: `${(s.val / s.max) * 100}%`, height: '100%', background: accent, boxShadow: `0 0 6px ${accent}` }} />
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, padding: 18, borderRadius: 14, background: '#111118', border: `1px solid #EF9F2744`, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: '#EF9F27', boxShadow: '0 0 12px #EF9F27' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#EF9F27', letterSpacing: '0.15em' }}>▲ WARNING · APR 11</div>
          <span style={{ fontSize: 10, color: '#6a6a7a' }}>2 days ago</span>
        </div>
        <div style={{ fontSize: 15, fontWeight: 500, color: '#fff', marginTop: 10 }}>Revenue Cliff detected</div>
        <div style={{ fontSize: 12.5, color: '#8A8A99', marginTop: 4, lineHeight: 1.5 }}>
          GST filings show a 31% dip vs your trailing 12-week average.
        </div>
        <button onClick={() => setTab('alerts')} style={{ ...solidBtn('#EF9F27'), marginTop: 12, padding: '8px 14px', fontSize: 12 }}>What should I do?</button>
      </div>

      <div style={{ marginTop: 14, padding: 16, borderRadius: 12, background: '#111118', border: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: accent, letterSpacing: '0.15em', marginBottom: 8 }}>⟶ PRE-MAPPED ACTION</div>
        <div style={{ fontSize: 13.5, color: '#fff', fontWeight: 500, lineHeight: 1.4 }}>
          {ACTION_PLAYBOOKS.revenue_cliff.headline}
        </div>
        <div style={{ fontSize: 11, color: '#8A8A99', marginTop: 8, fontFamily: 'var(--font-mono)' }}>
          {ACTION_PLAYBOOKS.revenue_cliff.timeline.toUpperCase()} · {ACTION_PLAYBOOKS.revenue_cliff.who}
        </div>
      </div>

      <LoanOfferCard bizId={biz.id} accent={accent} />
    </div>
  );
}

function LoanOfferCard({ bizId, accent }) {
  const [offer, setOffer] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!bizId) { setLoading(false); return; }
    apiGet(`/api/mobile/loan-offer/${bizId}`).then(d => {
      setOffer(d);
      setLoading(false);
    });
  }, [bizId]);

  if (loading) return (
    <div style={{ marginTop: 22 }}>
      <div style={{ fontSize: 12, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Offers for you</div>
      <div style={{ padding: 16, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)', height: 56, animation: 'pulse 1.5s ease infinite' }} />
    </div>
  );

  if (!offer) return null;

  if (!offer.eligible) return (
    <div style={{ marginTop: 22 }}>
      <div style={{ fontSize: 12, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Credit eligibility</div>
      <div style={{ padding: 16, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(226,75,74,0.2)' }}>
        <div style={{ fontSize: 13, color: '#E24B4A', fontWeight: 500 }}>Not eligible currently</div>
        <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 4, lineHeight: 1.5 }}>{offer.reason_if_ineligible}</div>
        <div style={{ fontSize: 11, color: '#6a6a7a', marginTop: 8 }}>Improve your score by filing GST on time and reducing payment delays.</div>
      </div>
    </div>
  );

  const fmt = v => `₹${(v / 100000).toFixed(1)}L`;
  return (
    <div style={{ marginTop: 22 }}>
      <div style={{ fontSize: 12, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Offers for you</div>
      <div style={{ padding: 16, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: accent, letterSpacing: '0.12em' }}>PRE-QUALIFIED · {offer.tier} · {offer.label?.toUpperCase()}</div>
        <div style={{ fontSize: 14, color: '#fff', fontWeight: 500, marginTop: 6 }}>
          Working-capital · <span style={{ fontFamily: 'var(--font-mono)' }}>{fmt(offer.max_amount)}</span>
        </div>
        <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 3 }}>{offer.interest_rate_pct}% p.a. · based on BVI {offer.bvi_score}</div>
      </div>
    </div>
  );
}

function MScore({ me, accent }) {
  const biz = me.business;
  if (!biz) return (
    <div style={{ padding: 32, textAlign: 'center', color: '#6a6a7a', fontSize: 13 }}>No business data yet.</div>
  );
  const hist = [61,62,63,65,66,67,68,69,70,70,71,71];
  return (
    <div style={{ padding: '8px 20px 120px', height: 780, overflow: 'auto' }}>
      <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.01em' }}>Score history</div>
      <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 4 }}>12 weeks · updated every Sunday 7 AM IST</div>

      <div style={{ marginTop: 20, padding: 20, background: '#111118', borderRadius: 14, border: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 36, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em' }}>{biz.bvi ?? '—'}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: accent }}>+{hist[hist.length-1] - hist[0]} in 12 weeks</div>
        </div>
        <Sparkline data={hist} accent={accent} width={310} height={120} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 9, color: '#4a4a55', marginTop: 4 }}>
          <span>W-11</span><span>W-8</span><span>W-5</span><span>W-2</span><span>NOW</span>
        </div>
      </div>

      <div style={{ marginTop: 16, fontSize: 12, color: '#6a6a7a', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Weekly snapshots</div>
      <div style={{ marginTop: 10, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        {hist.slice().reverse().slice(0, 8).map((v, i) => {
          const color = v >= 60 ? accent : v >= 40 ? '#EF9F27' : '#E24B4A';
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '12px 14px', borderBottom: '0.5px solid rgba(255,255,255,0.04)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#8A8A99', width: 60 }}>W-{i === 0 ? 'NOW' : i}</div>
              <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.04)', borderRadius: 2, overflow: 'hidden', marginRight: 12 }}>
                <div style={{ width: `${v}%`, height: '100%', background: color }} />
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color, fontWeight: 500, width: 30, textAlign: 'right' }}>{v}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MAlerts({ accent }) {
  const rows = [
    { type: 'revenue_cliff',   date: '11 Apr · 2:14 PM',  severity: 'crit' },
    { type: 'sentiment_drop',  date: '07 Apr · 9:02 AM',  severity: 'warn' },
    { type: 'revenue_spike',   date: '28 Mar · 11:20 AM', severity: 'pos'  },
    { type: 'hiring_surge',    date: '14 Mar · 4:41 PM',  severity: 'pos'  },
    { type: 'supplier_stress', date: '02 Mar · 8:08 AM',  severity: 'warn' },
    { type: 'gst_miss',        date: '18 Feb · 11:59 PM', severity: 'crit' },
  ];
  return (
    <div style={{ padding: '8px 20px 120px', height: 780, overflow: 'auto' }}>
      <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.01em' }}>Alerts</div>
      <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 4 }}>Every Pragma signal, since you joined</div>

      <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((r, i) => {
          const at = ALERT_TYPES.find(t => t.key === r.type);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: at.color, boxShadow: `0 0 8px ${at.color}`, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, color: '#fff', fontWeight: 500 }}>{at.name}</div>
                <div style={{ fontSize: 11, color: '#8A8A99', marginTop: 2, fontFamily: 'var(--font-mono)', letterSpacing: '0.02em' }}>{r.date}</div>
              </div>
              <svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 2l5 4-5 4" stroke="#6a6a7a" strokeWidth="1.5" fill="none"/></svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MProfile({ me, accent }) {
  const initials = (me.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const biz = me.business;

  const [alertsOn,  setAlertsOn]  = React.useState(false);
  const [phone,     setPhone]     = React.useState('');
  const [alertTypes, setAlertTypes] = React.useState(['score_drop', 'trajectory_change', 'loan_offer_update']);
  const [saving,    setSaving]    = React.useState(false);
  const [saveMsg,   setSaveMsg]   = React.useState('');

  const ALL_ALERT_TYPES = ['score_drop', 'trajectory_change', 'loan_offer_update'];
  const ALERT_LABELS    = { score_drop: 'Score drops', trajectory_change: 'Trajectory change', loan_offer_update: 'New loan offer' };

  function toggleAlertType(t) {
    setAlertTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  }

  async function saveSubscription() {
    if (!phone.match(/^\+[1-9]\d{9,14}$/) || !biz) {
      setSaveMsg('Enter a valid phone number in +91XXXXXXXXXX format');
      return;
    }
    if (!alertTypes.length) {
      setSaveMsg('Select at least one alert type');
      return;
    }
    setSaving(true);
    const result = await apiPost('/api/mobile/subscribe-alerts', {
      business_id: biz.id,
      phone_number: phone,
      alert_types: alertTypes,
    });
    setSaving(false);
    setSaveMsg(result ? `Saved! Alerts active for ${result.phone_masked}` : 'Failed to save. Try again.');
    setTimeout(() => setSaveMsg(''), 4000);
  }

  async function removeSubscription() {
    if (!biz || !phone) return;
    setSaving(true);
    await apiDelete('/api/mobile/unsubscribe-alerts', { business_id: biz.id, phone_number: phone });
    setSaving(false);
    setAlertsOn(false);
    setSaveMsg('Alerts disabled');
    setTimeout(() => setSaveMsg(''), 3000);
  }

  return (
    <div style={{ padding: '8px 20px 120px', height: 780, overflow: 'auto' }}>
      <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.01em' }}>Profile</div>
      <div style={{ marginTop: 20, padding: 22, background: '#111118', borderRadius: 14, border: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: `linear-gradient(135deg, ${accent}, ${accent}66)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-mono)', fontSize: 18, color: '#fff', fontWeight: 600 }}>{initials}</div>
          <div>
            <div style={{ fontSize: 16, color: '#fff', fontWeight: 500 }}>{me.name}</div>
            <div style={{ fontSize: 12, color: '#8A8A99', marginTop: 2 }}>{biz ? `Proprietor · ${biz.name}` : 'MSME Owner'}</div>
          </div>
        </div>
      </div>

      {/* WhatsApp alert subscription */}
      <div style={{ marginTop: 14, padding: 16, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: alertsOn ? 14 : 0 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5, color: '#fff' }}>WhatsApp Alerts</div>
            <div style={{ fontSize: 11, color: '#8A8A99', marginTop: 2 }}>Get score & offer updates via WhatsApp</div>
          </div>
          <button onClick={() => setAlertsOn(v => !v)} style={{
            width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
            background: alertsOn ? accent : 'rgba(255,255,255,0.12)',
            position: 'relative', transition: 'background .2s', flexShrink: 0,
          }}>
            <span style={{
              position: 'absolute', top: 3, left: alertsOn ? 22 : 2,
              width: 18, height: 18, borderRadius: '50%', background: '#fff',
              transition: 'left .2s',
            }} />
          </button>
        </div>

        {alertsOn && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+919876543210"
              style={{
                padding: '10px 12px', background: '#0A0A0F', border: '0.5px solid rgba(255,255,255,0.1)',
                borderRadius: 8, color: '#fff', fontSize: 13, fontFamily: 'var(--font-mono)', outline: 'none',
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ALL_ALERT_TYPES.map(t => (
                <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="checkbox" checked={alertTypes.includes(t)} onChange={() => toggleAlertType(t)}
                    style={{ accentColor: accent, width: 14, height: 14 }} />
                  <span style={{ fontSize: 12.5, color: '#c0c0cc' }}>{ALERT_LABELS[t]}</span>
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={saveSubscription} disabled={saving} style={{
                flex: 1, padding: '10px 0', background: accent, border: 'none', borderRadius: 8,
                color: '#fff', fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1,
              }}>Save</button>
              <button onClick={removeSubscription} disabled={saving} style={{
                padding: '10px 14px', background: 'rgba(226,75,74,0.15)', border: '0.5px solid rgba(226,75,74,0.3)',
                borderRadius: 8, color: '#E24B4A', fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer',
              }}>Remove</button>
            </div>
            {saveMsg && <div style={{ fontSize: 12, color: '#8A8A99', textAlign: 'center' }}>{saveMsg}</div>}
          </div>
        )}
      </div>

      <div style={{ marginTop: 10, background: '#111118', borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        {['Linked accounts', 'Download BVI report', 'Privacy & data', 'Help & support', 'Sign out'].map((x, i, arr) => (
          <div key={x} style={{ display: 'flex', alignItems: 'center', padding: '14px 16px', borderBottom: i < arr.length - 1 ? '0.5px solid rgba(255,255,255,0.04)' : 'none' }}>
            <div style={{ flex: 1, fontSize: 13.5, color: '#fff' }}>{x}</div>
            <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 1l4 4-4 4" stroke="#6a6a7a" strokeWidth="1.5" fill="none"/></svg>
          </div>
        ))}
      </div>
    </div>
  );
}

function MTabBar({ tab, setTab, accent }) {
  const items = [
    { k: 'home',    label: 'Home',    icon: 'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-7h-6v7H4a1 1 0 01-1-1V10z' },
    { k: 'score',   label: 'Score',   icon: 'M4 18V6m0 12h16M8 14v-4m4 4V8m4 6V10' },
    { k: 'alerts',  label: 'Alerts',  icon: 'M12 3a6 6 0 016 6v4l1.5 3h-15L6 13V9a6 6 0 016-6zM9 19a3 3 0 006 0' },
    { k: 'profile', label: 'Profile', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c0-4 4-6 8-6s8 2 8 6' },
  ];
  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0,
      padding: '8px 10px 28px',
      background: 'rgba(10,10,15,0.9)', backdropFilter: 'blur(18px)',
      borderTop: '0.5px solid rgba(255,255,255,0.06)',
      display: 'flex', justifyContent: 'space-around', zIndex: 50,
    }}>
      {items.map(it => {
        const active = tab === it.k;
        return (
          <button key={it.k} onClick={() => setTab(it.k)} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            background: 'transparent', border: 'none', cursor: 'pointer',
            color: active ? accent : '#6a6a7a', padding: 6,
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={it.icon} /></svg>
            <div style={{ fontSize: 10, fontWeight: 500 }}>{it.label}</div>
          </button>
        );
      })}
    </div>
  );
}
