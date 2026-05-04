import React from 'react';
import { ThemeCtx } from '../ThemeCtx';
import { getAuthHeaders } from '../lib/api';

const BG    = '#0A0A0F';
const CARD  = '#111118';
const CARD2 = '#0E0E14';
const BORDER = 'rgba(255,255,255,0.07)';

const CHECKLIST_ITEMS = [
  'Business open at visit time',
  'Owner / senior staff present (1=owner, 0.5=senior staff, 0=absent)',
  'Minimum staff count maintained (sector-appropriate)',
  'Staff appear engaged and working normally',
  'Inventory level ≥70% of normal visible stock',
  'Key equipment operational',
  'Customer activity observed during 15-minute visit',
  'Signage and entrance in good condition',
  'No visible distress signals (padlocks, for-rent signs, legal notices)',
  'Owner willing to speak (1=5+ min, 0.5=brief, 0=refused)',
  'No major disruption reported in past 30 days',
  'Owner outlook neutral or positive for next 30 days',
  'No new direct competitor opened within 200m',
  'UPI QR code prominently displayed',
  'Zomato/Swiggy listing active (check on phone)',
  'Google Maps listing accurate and complete',
  'Recent Google review within last 30 days',
  'No third-party collectors or suspicious visitors',
  'Premises condition same or better vs last visit',
  '3 photos captured (auto-checked when photos uploaded)',
  'Visit within business operating hours',
  'Agent free-text observation submitted',
];

const INTERVIEW_SECTIONS = [
  {
    title: 'Business Overview',
    questions: [
      'Aapka business kitne saal purana hai aur aap yahan se kab se chal rahe hain?',
      'Aap mainly kya bechte hain — products, services, ya dono ka mix hai?',
      'Aapke saath kaam karne waale log kitne hain — family members milakar?',
      'Aapke mostly customers kaun hote hain — local log, dukandaar, ya bade buyers?',
      'Din mein aap kitne ghante active rehte hain business ke liye?',
    ],
  },
  {
    title: 'Sales & Customer Flow',
    questions: [
      'Approx mahine mein kitni sale ho jaati hai — range bhi chalega?',
      'Week mein kaun sa din sabse zyada busy hota hai aapka?',
      'Mahine ke andar koi khaas time aata hai jab sale achhi ho jaati hai?',
      'Kaunse months mein business slow rehta hai aur kaunse mein fast?',
      'Customers zyada cash dete hain ya UPI/online — ya mix rehta hai?',
    ],
  },
  {
    title: 'Customer Behavior',
    questions: [
      'Aapke regular customers hain jo baar baar aate hain — ya zyada new customers?',
      'Customers aapke paas mainly kaise aate hain — word of mouth, social media, ya walk-in?',
      'Koi ek cheez jo customers sabse pehle poochte hain — price, quality, ya kuch aur?',
      'Kabhi aisa hua hai ki customer aaya, dekha, aur bina kharide chala gaya — kyun?',
      'Aapke customers ki age group kaisi hai mostly?',
    ],
  },
  {
    title: 'Operations & Daily Challenges',
    questions: [
      'Ek normal din mein sabse zyada time kya kaam leta hai?',
      'Koi ek kaam hai jo aap daily karte ho jo boring ya waste of time lagta hai?',
      'Maal lene ke baad payment turant dena padta hai ya thoda time mil jaata hai?',
      'Customers aapko payment time pe dete hain ya push karna padta hai?',
      'Agar koi cheez badal sakte ho business mein — kya badloge sabse pehle?',
    ],
  },
  {
    title: 'Inventory & Stock',
    questions: [
      'Kuch maal aisa hota hai jo kaafi time tak nahi bikta?',
      'Jo cheez sabse fast bikti hai — wo stock kabhi khatam ho jaata hai ka?',
      'Stock mangwane mein kitna time lagta hai?',
      'Koi seasonal maal hai jo sirf khaas time pe bikta hai?',
      'Approx kitna maal store mein hoga abhi — kam, theek, ya zyada?',
    ],
  },
  {
    title: 'Growth & Goals',
    questions: [
      'Agle 1 saal mein business mein kya karna chahte ho?',
      'Online presence hai aapki — Instagram, WhatsApp Business, ya kuch aur?',
      'Koi naya product ya service add karna chahte ho?',
      'Sabse bada challenge kya hai abhi?',
      'Agar aapko ek cheez mein help chahiye — wo kya hogi?',
    ],
  },
];

const FAILURE_QUESTIONS = [
  'Ek customer jo bilkul naya ho — use kaunsi ek baat bologe jo use kharidne pe majboor kar de?',
  'Agar aap 2 hafte ke liye bahar chale jao — business chal sakta hai? Kaun sambhalta hai?',
  'Staff mein koi aisa hai jo customers khud se handle kar leta ho — bina aapko pooche?',
  'Naya aadmi aaye toh usse kaise sikhate ho — likha hua kuch hai ya dekhke seekhta hai?',
  'Order lene se lekar delivery tak — kitne steps hote hain aur kaun kya karta hai?',
  'Naye customers laane ke liye kuch try kiya hai — kuch kaam aaya?',
  'Regular customers approx kitne time mein wapas aate hain — aur kya woh doston ko bhi bhejte hain?',
];

const PHOTO_LABELS = [
  'Exterior of shop (required)',
  'Interior / shelf view (required)',
  'UPI QR code (required)',
];

const today = new Date().toISOString().slice(0, 10);
const nowTime = new Date().toTimeString().slice(0, 5);

function emptyForm() {
  return {
    businessId: '',
    agentId: localStorage.getItem('pragma-agent-id') || '',
    visitDate: today,
    visitTime: nowTime,
    gps: null,
    checklist: Array(22).fill(null),
    interview: Array(30).fill(''),
    failureSignals: Array(7).fill(''),
    photos: [null, null, null],
    observation: '',
  };
}

function SectionInfo({ form, setForm }) {
  const { accent } = React.useContext(ThemeCtx);
  const [gpsLoading, setGpsLoading] = React.useState(false);

  function captureGPS() {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm(f => ({ ...f, gps: { lat: pos.coords.latitude, lng: pos.coords.longitude } }));
        setGpsLoading(false);
      },
      () => setGpsLoading(false),
      { timeout: 8000 },
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <AgentField label="Business ID *">
        <AgentInput value={form.businessId} onChange={v => setForm(f => ({ ...f, businessId: v }))} placeholder="e.g. b7 or GSTIN" />
      </AgentField>
      <AgentField label="Agent ID">
        <AgentInput
          value={form.agentId}
          onChange={v => {
            localStorage.setItem('pragma-agent-id', v);
            setForm(f => ({ ...f, agentId: v }));
          }}
          placeholder="Your agent ID"
        />
      </AgentField>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <AgentField label="Visit date">
          <AgentInput type="date" value={form.visitDate} onChange={v => setForm(f => ({ ...f, visitDate: v }))} />
        </AgentField>
        <AgentField label="Visit time">
          <AgentInput type="time" value={form.visitTime} onChange={v => setForm(f => ({ ...f, visitTime: v }))} />
        </AgentField>
      </div>
      <AgentField label="GPS location">
        <button
          onClick={captureGPS}
          style={{
            width: '100%', minHeight: 52, padding: '14px 18px',
            background: form.gps ? `${accent}18` : CARD2,
            border: `1px solid ${form.gps ? accent + '44' : BORDER}`,
            borderRadius: 10, color: form.gps ? accent : '#8A8A99',
            fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
          }}
        >
          {gpsLoading ? '⌛ Capturing...' : form.gps
            ? `📍 ${form.gps.lat.toFixed(4)}, ${form.gps.lng.toFixed(4)}`
            : '📍 Tap to capture GPS'}
        </button>
      </AgentField>
    </div>
  );
}

function SectionChecklist({ form, setForm }) {
  const { accent } = React.useContext(ThemeCtx);
  const total = form.checklist.reduce((s, v) => s + (v === null ? 0 : v), 0);

  function setValue(i, v) {
    const next = [...form.checklist];
    next[i] = v;
    setForm(f => ({ ...f, checklist: next }));
  }

  return (
    <div>
      <div style={{
        position: 'sticky', top: 0, zIndex: 10,
        padding: '12px 0 8px', background: BG,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 16,
      }}>
        <span style={{ fontSize: 13, color: '#8A8A99' }}>Running total</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 22, color: accent, fontWeight: 500 }}>
          {total.toFixed(1)}<span style={{ color: '#4a4a55', fontSize: 14 }}>/22</span>
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {CHECKLIST_ITEMS.map((item, i) => (
          <ChecklistRow key={i} index={i} label={item} value={form.checklist[i]} onChange={v => setValue(i, v)} accent={accent} />
        ))}
      </div>
    </div>
  );
}

function ChecklistRow({ index, label, value, onChange, accent }) {
  const opts = [
    { v: 0,   icon: '✕', label: 'No' },
    { v: 0.5, icon: '½', label: 'Half' },
    { v: 1,   icon: '✓', label: 'Yes' },
  ];
  const selColor = v => v === 0 ? '#E24B4A' : v === 0.5 ? '#EF9F27' : accent;

  return (
    <div style={{
      padding: '14px 16px', background: CARD,
      border: `0.5px solid ${value !== null ? selColor(value) + '33' : BORDER}`,
      borderRadius: 10, display: 'flex', gap: 12, alignItems: 'flex-start',
    }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#4a4a55', paddingTop: 2, flexShrink: 0, width: 22 }}>
        {String(index + 1).padStart(2, '0')}
      </div>
      <div style={{ flex: 1, fontSize: 13, color: '#c0c0cc', lineHeight: 1.5 }}>{label}</div>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        {opts.map(o => {
          const active = value === o.v;
          return (
            <button
              key={o.v}
              onClick={() => onChange(active ? null : o.v)}
              style={{
                width: 40, height: 40, borderRadius: 8, border: 'none',
                background: active ? selColor(o.v) : 'rgba(255,255,255,0.05)',
                color: active ? '#fff' : '#6a6a7a',
                fontSize: 14, cursor: 'pointer', fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                boxShadow: active ? `0 0 10px ${selColor(o.v)}44` : 'none',
              }}
            >{o.icon}</button>
          );
        })}
      </div>
    </div>
  );
}

function SectionInterview({ form, setForm }) {
  const { accent } = React.useContext(ThemeCtx);
  let qIndex = 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {INTERVIEW_SECTIONS.map((sec, si) => (
        <div key={si}>
          <div style={{
            fontSize: 11, color: accent, fontFamily: 'var(--font-mono)',
            letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: 14,
          }}>
            ── {sec.title}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {sec.questions.map((q, qi) => {
              const idx = qIndex++;
              return (
                <div key={qi} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#4a4a55', paddingTop: 3, flexShrink: 0 }}>
                      Q{idx + 1}
                    </span>
                    <span style={{ fontSize: 13, color: '#c0c0cc', lineHeight: 1.55 }}>{q}</span>
                  </div>
                  <textarea
                    value={form.interview[idx]}
                    onChange={e => {
                      const next = [...form.interview];
                      next[idx] = e.target.value;
                      setForm(f => ({ ...f, interview: next }));
                    }}
                    placeholder="Agent response..."
                    rows={2}
                    style={{
                      width: '100%', background: CARD, border: `0.5px solid ${BORDER}`,
                      borderRadius: 8, padding: '10px 12px', color: '#fff',
                      fontSize: 13, resize: 'vertical', outline: 'none',
                      fontFamily: 'var(--font-sans)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function SectionFailureSignals({ form, setForm }) {
  const { accent } = React.useContext(ThemeCtx);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{
        padding: '12px 16px', background: 'rgba(226,75,74,0.06)',
        border: '0.5px solid rgba(226,75,74,0.2)', borderRadius: 10,
        fontSize: 12, color: '#EF9F27', lineHeight: 1.55,
      }}>
        These 7 questions help identify operational resilience risks. Answers are analysed by PRAGMA's failure-prediction model.
      </div>
      {FAILURE_QUESTIONS.map((q, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#E24B4A', paddingTop: 3, flexShrink: 0 }}>
              F{i + 1}
            </span>
            <span style={{ fontSize: 13, color: '#c0c0cc', lineHeight: 1.55 }}>{q}</span>
          </div>
          <textarea
            value={form.failureSignals[i]}
            onChange={e => {
              const next = [...form.failureSignals];
              next[i] = e.target.value;
              setForm(f => ({ ...f, failureSignals: next }));
            }}
            placeholder="Agent response..."
            rows={2}
            style={{
              width: '100%', background: CARD, border: '0.5px solid rgba(226,75,74,0.2)',
              borderRadius: 8, padding: '10px 12px', color: '#fff',
              fontSize: 13, resize: 'vertical', outline: 'none',
              fontFamily: 'var(--font-sans)',
            }}
          />
        </div>
      ))}
    </div>
  );
}

function SectionPhotos({ form, setForm }) {
  const { accent } = React.useContext(ThemeCtx);
  const [uploading, setUploading] = React.useState([false, false, false]);

  async function uploadFile(file, index) {
    const next = [...uploading];
    next[index] = true;
    setUploading(next);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload/photo', { method: 'POST', headers: getAuthHeaders(), body: fd });
      const data = await res.json();
      const photos = [...form.photos];
      photos[index] = data.url;
      const checklist = [...form.checklist];
      if (photos.every(p => p !== null)) checklist[19] = 1;
      setForm(f => ({ ...f, photos, checklist }));
    } catch (e) {
      console.error('Upload failed', e);
    } finally {
      const u = [...uploading];
      u[index] = false;
      setUploading(u);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {PHOTO_LABELS.map((label, i) => (
        <div key={i} style={{
          padding: 16, background: CARD,
          border: `0.5px solid ${form.photos[i] ? accent + '44' : BORDER}`,
          borderRadius: 12,
        }}>
          <div style={{ fontSize: 12, color: '#8A8A99', marginBottom: 10 }}>
            Photo {i + 1}: {label}
          </div>
          {form.photos[i] ? (
            <div style={{ position: 'relative' }}>
              <img
                src={form.photos[i]}
                style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8 }}
                alt={label}
              />
              <button
                onClick={() => {
                  const photos = [...form.photos];
                  photos[i] = null;
                  setForm(f => ({ ...f, photos }));
                }}
                style={{
                  position: 'absolute', top: 8, right: 8,
                  background: 'rgba(0,0,0,0.7)', border: 'none',
                  color: '#fff', borderRadius: 6, padding: '4px 8px',
                  cursor: 'pointer', fontSize: 12,
                }}
              >✕ Remove</button>
            </div>
          ) : (
            <label style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 8, padding: '24px 16px',
              background: CARD2, borderRadius: 8,
              border: `1px dashed ${BORDER}`, cursor: 'pointer',
            }}>
              {uploading[i]
                ? <span style={{ color: '#8A8A99', fontSize: 13 }}>Uploading...</span>
                : <>
                  <span style={{ fontSize: 24 }}>📷</span>
                  <span style={{ fontSize: 13, color: '#8A8A99' }}>Tap to capture or upload</span>
                </>
              }
              <input
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={e => e.target.files[0] && uploadFile(e.target.files[0], i)}
              />
            </label>
          )}
        </div>
      ))}
    </div>
  );
}

function SectionObservation({ form, setForm }) {
  const { accent } = React.useContext(ThemeCtx);
  const words = form.observation.trim().split(/\s+/).filter(Boolean).length;
  const enough = words >= 50;

  return (
    <div>
      <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 12, lineHeight: 1.55 }}>
        Describe what you observed that the checklist cannot capture. Context, nuance, informal conversations, and intuitions are valuable.
      </div>
      <textarea
        value={form.observation}
        onChange={e => setForm(f => ({ ...f, observation: e.target.value }))}
        placeholder="Describe what you observed that the checklist cannot capture..."
        rows={10}
        style={{
          width: '100%', background: CARD,
          border: `0.5px solid ${enough ? accent + '44' : BORDER}`,
          borderRadius: 10, padding: '14px 16px', color: '#fff',
          fontSize: 14, resize: 'vertical', outline: 'none',
          fontFamily: 'var(--font-sans)', lineHeight: 1.6,
        }}
      />
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        marginTop: 8, fontSize: 11, fontFamily: 'var(--font-mono)',
      }}>
        <span style={{ color: enough ? accent : '#E24B4A' }}>
          {words} words {enough ? '✓' : `(need ${50 - words} more)`}
        </span>
        <span style={{ color: '#4a4a55' }}>min 50 words</span>
      </div>
    </div>
  );
}

function ReportPreview({ reportId, reportData, onApprove, onSend }) {
  const { accent } = React.useContext(ThemeCtx);
  const [editedText, setEditedText] = React.useState(reportData.ai_report_draft || '');
  const [approving, setApproving] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState(null);

  const scheduledAt = reportData.scheduled_send_at ? new Date(reportData.scheduled_send_at) : null;

  async function doApprove() {
    setApproving(true);
    try {
      await fetch(`/api/agent/report/${reportId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ edited_text: editedText }),
      });
      setDone('scheduled');
      onApprove && onApprove();
    } finally {
      setApproving(false);
    }
  }

  async function doSend() {
    setSending(true);
    try {
      await fetch(`/api/agent/report/${reportId}/send`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      setDone('sent');
      onSend && onSend();
    } finally {
      setSending(false);
    }
  }

  if (done === 'sent') {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>✓</div>
        <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>Report sent</div>
        <div style={{ fontSize: 14, color: '#8A8A99' }}>The report has been delivered.</div>
      </div>
    );
  }
  if (done === 'scheduled') {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>📅</div>
        <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 8 }}>Report scheduled</div>
        <div style={{ fontSize: 14, color: '#8A8A99' }}>
          Will send automatically on {scheduledAt ? scheduledAt.toLocaleString('en-IN') : 'schedule'}.
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{
        padding: '12px 16px', background: 'rgba(239,159,39,0.08)',
        border: '0.5px solid rgba(239,159,39,0.3)', borderRadius: 10,
        fontSize: 12, color: '#EF9F27',
      }}>
        ⚠ Report will be sent to business owner. Review carefully before approving.
      </div>

      {scheduledAt && <CountdownTimer target={scheduledAt} />}

      <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 4 }}>
        AI-generated report — edit as needed before sending:
      </div>
      <textarea
        value={editedText}
        onChange={e => setEditedText(e.target.value)}
        rows={18}
        style={{
          width: '100%', background: CARD, border: `0.5px solid ${BORDER}`,
          borderRadius: 10, padding: '14px 16px', color: '#fff',
          fontSize: 13, resize: 'vertical', outline: 'none',
          fontFamily: 'var(--font-sans)', lineHeight: 1.65,
        }}
      />

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button
          onClick={doApprove}
          disabled={approving}
          style={{
            flex: 1, minWidth: 180, padding: '14px 20px',
            background: accent, color: '#fff', border: 'none',
            borderRadius: 10, fontSize: 14, fontWeight: 500,
            cursor: approving ? 'not-allowed' : 'pointer',
            opacity: approving ? 0.6 : 1, fontFamily: 'var(--font-sans)',
          }}
        >
          {approving ? 'Scheduling...' : '📅 Looks good — Schedule for tomorrow'}
        </button>
        <button
          onClick={doSend}
          disabled={sending}
          style={{
            flex: 1, minWidth: 140, padding: '14px 20px',
            background: 'transparent', color: '#fff',
            border: `1px solid ${BORDER}`, borderRadius: 10,
            fontSize: 14, fontWeight: 500,
            cursor: sending ? 'not-allowed' : 'pointer',
            opacity: sending ? 0.6 : 1, fontFamily: 'var(--font-sans)',
          }}
        >
          {sending ? 'Sending...' : '⚡ Send now'}
        </button>
      </div>
    </div>
  );
}

function CountdownTimer({ target }) {
  const { accent } = React.useContext(ThemeCtx);
  const [remaining, setRemaining] = React.useState('');

  React.useEffect(() => {
    function update() {
      const diff = target - new Date();
      if (diff <= 0) { setRemaining('Due now'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`);
    }
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [target]);

  return (
    <div style={{
      padding: '12px 16px', background: CARD2, border: `0.5px solid ${BORDER}`,
      borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    }}>
      <span style={{ fontSize: 12, color: '#8A8A99' }}>Sends automatically in</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: accent, fontWeight: 500 }}>
        {remaining}
      </span>
    </div>
  );
}

function AgentField({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: 11, color: '#8A8A99', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function AgentInput({ value, onChange, placeholder, type = 'text' }) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        width: '100%', minHeight: 48, padding: '12px 14px',
        background: CARD, border: `0.5px solid ${BORDER}`,
        borderRadius: 10, color: '#fff', fontSize: 14,
        fontFamily: 'var(--font-sans)', outline: 'none',
      }}
    />
  );
}

function DetailSectionHeader({ children }) {
  return (
    <div style={{
      fontSize: 10, color: '#6a6a7a', fontFamily: 'var(--font-mono)',
      letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 10,
    }}>{children}</div>
  );
}

export function AgentScreen({ go }) {
  const { accent } = React.useContext(ThemeCtx);

  const SECTIONS = [
    { id: 'info',        label: 'Business Info',      icon: '🏢' },
    { id: 'checklist',   label: '22-Point Checklist', icon: '✓'  },
    { id: 'interview',   label: 'Business Interview', icon: '💬' },
    { id: 'failure',     label: 'Failure Signals',    icon: '⚠'  },
    { id: 'photos',      label: 'Photos',             icon: '📷' },
    { id: 'observation', label: 'Observation',        icon: '📝' },
  ];

  const POLL_INTERVAL_MS = 5000;
  const MAX_ATTEMPTS = 30;
  const PROGRESS_MESSAGES = [
    { after: 0,   text: 'Analysing field visit data...' },
    { after: 15,  text: 'Generating professional report...' },
    { after: 30,  text: 'Almost there — drafting the report...' },
    { after: 60,  text: 'Still working — complex reports take up to 2 minutes...' },
    { after: 100, text: 'Taking longer than usual — please wait...' },
  ];

  // ── form state ────────────────────────────────────────────────────────────
  const [section, setSection] = React.useState(0);
  const [form, setFormRaw] = React.useState(() => {
    const saved = localStorage.getItem('pragma-agent-draft');
    try { return saved ? JSON.parse(saved) : emptyForm(); } catch { return emptyForm(); }
  });

  function setForm(updater) {
    setFormRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      localStorage.setItem('pragma-agent-draft', JSON.stringify(next));
      return next;
    });
  }

  React.useEffect(() => {
    const t = setInterval(() => {
      localStorage.setItem('pragma-agent-draft', JSON.stringify(form));
    }, 30000);
    return () => clearInterval(t);
  }, [form]);

  // Clean up stale offline IDs from previous sessions
  React.useEffect(() => {
    Object.keys(localStorage)
      .filter(k => k.includes('offline'))
      .forEach(k => localStorage.removeItem(k));
  }, []);

  // Detect timestamped drafts saved via "Save and Exit"
  const [savedDraft, setSavedDraft] = React.useState(() => {
    const key = Object.keys(localStorage).find(k => /^pragma_agent_draft_\d+$/.test(k));
    return key || null;
  });

  function restoreSavedDraft() {
    if (!savedDraft) return;
    try {
      const data = JSON.parse(localStorage.getItem(savedDraft) || '{}');
      setFormRaw(data);
      localStorage.removeItem(savedDraft);
      setSavedDraft(null);
    } catch {
      localStorage.removeItem(savedDraft);
      setSavedDraft(null);
    }
  }

  function discardSavedDraft() {
    localStorage.removeItem(savedDraft);
    setSavedDraft(null);
  }

  // ── view state  "form"|"pending"|"report"|"failed"|"timeout"|"detail"|"submit_error" ────
  const [view, setView] = React.useState('form');
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState('');
  const [reportId, setReportId] = React.useState(null);
  const [reportData, setReportData] = React.useState(null);
  const [progressMessage, setProgressMessage] = React.useState('Analysing field visit data...');
  const [errorMessage, setErrorMessage] = React.useState('');
  const [failedReportId, setFailedReportId] = React.useState(null);
  const [timedOutReportId, setTimedOutReportId] = React.useState(null);

  // ── WhatsApp state ────────────────────────────────────────────────────────
  const [whatsappOpen, setWhatsappOpen] = React.useState(false);
  const [whatsappPhone, setWhatsappPhone] = React.useState('');
  const [whatsappLoading, setWhatsappLoading] = React.useState(false);
  const [whatsappResult, setWhatsappResult] = React.useState(null);

  // ── clipboard state ───────────────────────────────────────────────────────
  const [idCopied, setIdCopied] = React.useState(false);
  const [reportCopied, setReportCopied] = React.useState(false);

  // ── helpers ───────────────────────────────────────────────────────────────
  function progress() {
    let filled = 0;
    if (form.businessId) filled++;
    if (form.checklist.filter(v => v !== null).length >= 18) filled++;
    if (form.interview.filter(v => v && v.trim()).length >= 20) filled++;
    if (form.failureSignals.filter(v => v && v.trim()).length >= 5) filled++;
    if (form.photos.every(p => p !== null)) filled++;
    if (form.observation.trim().split(/\s+/).filter(Boolean).length >= 50) filled++;
    return Math.round((filled / 6) * 100);
  }

  function validate() {
    if (!form.businessId.trim()) return 'Business ID is required';
    if (form.observation.trim().split(/\s+/).filter(Boolean).length < 50)
      return 'Observation must be at least 50 words';
    if (!form.photos.every(p => p !== null)) return 'All 3 photos are required';
    return null;
  }

  async function copyText(text, setFn) {
    try {
      await navigator.clipboard.writeText(text);
      setFn(true);
      setTimeout(() => setFn(false), 2000);
    } catch {}
  }

  // ── polling ───────────────────────────────────────────────────────────────
  async function pollReport(rid) {
    const startTime = Date.now();

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));

      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const msg = [...PROGRESS_MESSAGES].reverse().find(m => elapsed >= m.after);
      setProgressMessage(msg.text);

      try {
        const res = await fetch(`/api/agent/report/${rid}`, { headers: getAuthHeaders() });

        if (!res.ok) {
          if (res.status >= 400 && res.status < 500) {
            // 4xx = permanent problem with this request — stop polling immediately
            setView('failed');
            setErrorMessage(
              res.status === 400 ? 'Invalid report ID. Please resubmit the form.' :
              res.status === 403 ? 'You do not have permission to view this report.' :
              res.status === 404 ? 'Report not found. It may have been deleted.' :
              `Request error (${res.status}). Please resubmit.`
            );
            setFailedReportId(rid);
            return;
          }
          // 5xx = transient server error — keep polling
          console.warn(`Poll attempt ${attempt + 1}: HTTP ${res.status}`);
          continue;
        }

        const data = await res.json();

        if (data.status === 'COMPLETED') {
          setReportData(data);
          setView('report');
          return;
        }
        if (data.status === 'FAILED') {
          setView('failed');
          setErrorMessage(data.error_message || 'The AI model could not generate the report.');
          setFailedReportId(rid);
          return;
        }
        // PENDING / DRAFT — keep polling
      } catch (err) {
        console.warn(`Poll ${attempt + 1} network error:`, err);
      }
    }

    setView('timeout');
    setTimedOutReportId(rid);
  }

  // ── submit ────────────────────────────────────────────────────────────────
  async function submit() {
    const err = validate();
    if (err) { setFormError(err); return; }
    setFormError('');
    setSubmitting(true);

    const checklistTotal = form.checklist.reduce((s, v) => s + (v === null ? 0 : v), 0);
    const payload = {
      business_id: form.businessId.trim().toLowerCase(),
      agent_id: form.agentId || null,
      visit_date: form.visitDate,
      visit_time: form.visitTime,
      gps_lat: form.gps ? form.gps.lat : null,
      gps_lng: form.gps ? form.gps.lng : null,
      checklist: form.checklist,
      checklist_total: checklistTotal,
      interview_answers: form.interview,
      failure_signal_answers: form.failureSignals,
      photo_urls: form.photos,
      agent_observation: form.observation,
    };

    try {
      const res = await fetch('/api/agent/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setErrorMessage(errBody.detail || `Submission failed (${res.status}). Please retry.`);
        setView('submit_error');
        return;
      }

      const data = await res.json();

      if (!data.report_id) {
        setErrorMessage('Server did not return a report ID. Please retry.');
        setView('submit_error');
        return;
      }

      // Real UUID confirmed — start polling
      setReportId(data.report_id);
      setProgressMessage(PROGRESS_MESSAGES[0].text);
      setView('pending');
      localStorage.removeItem('pragma-agent-draft');
      pollReport(data.report_id);

    } catch {
      setErrorMessage('Cannot reach the server. Check your connection and retry.');
      setView('submit_error');
    } finally {
      setSubmitting(false);
    }
  }

  function saveAndExit() {
    const key = `pragma_agent_draft_${Date.now()}`;
    localStorage.setItem(key, JSON.stringify(form));
    go('dashboard');
  }

  // ── WhatsApp send ─────────────────────────────────────────────────────────
  async function sendWhatsApp() {
    setWhatsappLoading(true);
    setWhatsappResult(null);
    try {
      const res = await fetch(`/api/agent/report/${reportId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ phone_number: whatsappPhone }),
      });
      const data = await res.json();
      if (res.ok && data.sent) {
        setWhatsappResult({ ok: true, phone_masked: data.phone_masked });
      } else {
        setWhatsappResult({ ok: false, error: data.detail || 'Send failed — please retry' });
      }
    } catch {
      setWhatsappResult({ ok: false, error: 'Network error — please retry' });
    } finally {
      setWhatsappLoading(false);
    }
  }

  // ── regenerate ────────────────────────────────────────────────────────────
  async function regenerate() {
    const rid = failedReportId;
    try {
      const res = await fetch(`/api/agent/report/${rid}/regenerate`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      if (res.status === 202) {
        setReportId(rid);
        setProgressMessage(PROGRESS_MESSAGES[0].text);
        setView('pending');
        pollReport(rid);
      } else {
        const d = await res.json().catch(() => ({}));
        setErrorMessage(d.detail || 'Retry failed — please contact support');
      }
    } catch {
      setErrorMessage('Retry failed — please contact support');
    }
  }

  const pct = progress();

  // ── VIEW: pending ─────────────────────────────────────────────────────────
  if (view === 'pending') {
    return (
      <AgentShell go={go}>
        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(34,197,94,0.12)', border: '1.5px solid rgba(34,197,94,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, margin: '0 auto 20px',
          }}>✓</div>
          <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 10 }}>Submitted!</div>
          <button
            onClick={() => copyText(reportId, setIdCopied)}
            title="Click to copy"
            style={{
              background: 'rgba(255,255,255,0.04)', border: `0.5px solid ${BORDER}`,
              borderRadius: 8, cursor: 'pointer', padding: '6px 12px',
              fontFamily: 'var(--font-mono)', fontSize: 11, color: idCopied ? '#22C55E' : '#8A8A99',
              marginBottom: 20, display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >
            Report ID: {reportId}{' '}{idCopied ? '✓' : '⎘'}
          </button>
          <div style={{ width: '70%', height: '0.5px', background: BORDER, margin: '0 auto 20px' }} />
          <div style={{ fontSize: 14, color: '#c0c0cc', marginBottom: 22, minHeight: 22 }}>
            {progressMessage}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 24 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 8, height: 8, borderRadius: '50%', background: accent,
                animation: `pulse-dot 1.2s ${i * 0.2}s ease-in-out infinite`,
              }} />
            ))}
          </div>
          <style>{`@keyframes pulse-dot{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}`}</style>
          <div style={{ fontSize: 12, color: '#6a6a7a', lineHeight: 1.7 }}>
            You can safely leave this page.<br />Your report will be saved when ready.
          </div>
        </div>
      </AgentShell>
    );
  }

  // ── VIEW: report ──────────────────────────────────────────────────────────
  if (view === 'report' && reportData) {
    const reportText = reportData.report_text || reportData.ai_report_draft || '';
    const paragraphs = reportText.split(/\n\n+/).filter(Boolean);

    return (
      <AgentShell go={go}>
        <div style={{ paddingBottom: 60 }}>
          {/* Header */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, color: accent, fontFamily: 'var(--font-mono)', letterSpacing: '0.16em', marginBottom: 8 }}>
              REPORT READY
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 6 }}>
              Field Visit Report
            </h2>
            <div style={{ fontSize: 13, color: '#8A8A99' }}>
              <strong style={{ color: '#c0c0cc' }}>{reportData.business_id || form.businessId}</strong>
              {' · '}Submitted {form.visitDate}
              {form.agentId ? ` · ${form.agentId}` : ''}
            </div>
          </div>

          {/* Report body */}
          <div style={{
            background: CARD, border: `0.5px solid ${BORDER}`,
            borderRadius: 12, padding: '20px 22px', marginBottom: 20,
          }}>
            {paragraphs.map((p, i) => (
              <p key={i} style={{
                fontSize: 14, color: '#d0d0dc', lineHeight: 1.8,
                margin: 0, ...(i > 0 ? { marginTop: 16 } : {}),
              }}>{p}</p>
            ))}
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                onClick={() => setView('detail')}
                style={{
                  flex: 1, minWidth: 150, padding: '13px 16px',
                  background: accent, border: 'none', borderRadius: 10,
                  color: '#fff', fontSize: 13, fontWeight: 500,
                  cursor: 'pointer', fontFamily: 'var(--font-sans)',
                }}
              >View Full Report →</button>
              <button
                onClick={() => { setWhatsappOpen(v => !v); setWhatsappResult(null); }}
                style={{
                  flex: 1, minWidth: 150, padding: '13px 16px',
                  background: whatsappOpen ? `${accent}18` : 'rgba(255,255,255,0.05)',
                  border: `1px solid ${whatsappOpen ? accent + '44' : BORDER}`,
                  borderRadius: 10, color: whatsappOpen ? accent : '#c0c0cc',
                  fontSize: 13, fontWeight: 500, cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                }}
              >Send via WhatsApp</button>
              <button
                onClick={() => go('dashboard')}
                style={{
                  flex: 1, minWidth: 150, padding: '13px 16px',
                  background: 'transparent', border: `1px solid ${BORDER}`,
                  borderRadius: 10, color: '#8A8A99', fontSize: 13,
                  cursor: 'pointer', fontFamily: 'var(--font-sans)',
                }}
              >Back to Dashboard</button>
            </div>

            {/* WhatsApp inline sub-form */}
            {whatsappOpen && (
              <div style={{
                padding: 16, background: CARD2,
                border: `0.5px solid ${BORDER}`, borderRadius: 10,
              }}>
                {whatsappResult?.ok ? (
                  <div style={{ fontSize: 13, color: '#22C55E', padding: '4px 0' }}>
                    ✓ Sent to {whatsappResult.phone_masked}
                  </div>
                ) : (
                  <>
                    <AgentField label="Phone number (E.164 format)">
                      <AgentInput
                        value={whatsappPhone}
                        onChange={setWhatsappPhone}
                        placeholder="+91XXXXXXXXXX"
                      />
                    </AgentField>
                    {whatsappResult?.error && (
                      <div style={{ fontSize: 12, color: '#E24B4A', marginTop: 8 }}>
                        {whatsappResult.error}
                      </div>
                    )}
                    <button
                      onClick={sendWhatsApp}
                      disabled={whatsappLoading || !whatsappPhone.trim()}
                      style={{
                        marginTop: 10, width: '100%', padding: '12px',
                        background: whatsappLoading || !whatsappPhone.trim()
                          ? 'rgba(255,255,255,0.06)' : accent,
                        border: 'none', borderRadius: 8, color: '#fff',
                        fontSize: 13, fontWeight: 500,
                        cursor: whatsappLoading || !whatsappPhone.trim() ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--font-sans)',
                      }}
                    >{whatsappLoading ? 'Sending...' : 'Send Report'}</button>
                  </>
                )}
              </div>
            )}

            {/* Copy report text */}
            <div style={{ textAlign: 'center' }}>
              <button
                onClick={() => copyText(reportText, setReportCopied)}
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  fontSize: 12, color: reportCopied ? '#22C55E' : '#6a6a7a', padding: '6px 10px',
                }}
              >{reportCopied ? 'Copied ✓' : 'Copy Report'}</button>
            </div>
          </div>
        </div>
      </AgentShell>
    );
  }

  // ── VIEW: failed ──────────────────────────────────────────────────────────
  if (view === 'failed') {
    return (
      <AgentShell go={go}>
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(239,159,39,0.1)', border: '1.5px solid rgba(239,159,39,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, margin: '0 auto 20px',
          }}>⚠</div>
          <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 10 }}>Report Generation Failed</div>
          <div style={{ fontSize: 13, color: '#E24B4A', marginBottom: 14, lineHeight: 1.55 }}>
            {errorMessage}
          </div>
          <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 10, lineHeight: 1.65 }}>
            Your field visit data was saved successfully.<br />
            Only the AI report could not be generated.
          </div>
          <button
            onClick={() => copyText(failedReportId, setIdCopied)}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a',
              marginBottom: 28, padding: '4px 8px',
            }}
          >Report ID: {failedReportId}{' '}{idCopied ? '✓' : '⎘'}</button>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={regenerate}
              style={{
                padding: '13px 22px', background: accent, border: 'none',
                borderRadius: 10, color: '#fff', fontSize: 13, fontWeight: 500,
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
              }}
            >Try Again</button>
            <button
              onClick={() => go('dashboard')}
              style={{
                padding: '13px 22px', background: 'transparent',
                border: `1px solid ${BORDER}`, borderRadius: 10,
                color: '#8A8A99', fontSize: 13, cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >Back to Dashboard</button>
          </div>
        </div>
      </AgentShell>
    );
  }

  // ── VIEW: timeout ─────────────────────────────────────────────────────────
  if (view === 'timeout') {
    return (
      <AgentShell go={go}>
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(138,138,153,0.08)', border: '1.5px solid rgba(138,138,153,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, margin: '0 auto 20px',
          }}>⏱</div>
          <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Still Generating...</div>
          <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 6, lineHeight: 1.65 }}>
            Your report is taking longer than expected<br />and is being generated in the background.
          </div>
          <button
            onClick={() => copyText(timedOutReportId, setIdCopied)}
            style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: 11, color: '#6a6a7a',
              padding: '4px 8px',
            }}
          >Report ID: {timedOutReportId}{' '}{idCopied ? '✓' : '⎘'}</button>
          <div style={{ fontSize: 12, color: '#6a6a7a', margin: '10px 0 28px', lineHeight: 1.65 }}>
            Check back in a few minutes — your data is safe.
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={() => {
                setProgressMessage(PROGRESS_MESSAGES[0].text);
                setView('pending');
                pollReport(timedOutReportId);
              }}
              style={{
                padding: '13px 22px', background: accent, border: 'none',
                borderRadius: 10, color: '#fff', fontSize: 13, fontWeight: 500,
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
              }}
            >Check Status</button>
            <button
              onClick={() => go('dashboard')}
              style={{
                padding: '13px 22px', background: 'transparent',
                border: `1px solid ${BORDER}`, borderRadius: 10,
                color: '#8A8A99', fontSize: 13, cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >Go to Dashboard</button>
          </div>
        </div>
      </AgentShell>
    );
  }

  // ── VIEW: detail ──────────────────────────────────────────────────────────
  if (view === 'detail' && reportData) {
    const reportText = reportData.report_text || reportData.ai_report_draft || '';
    return (
      <AgentShell go={go}>
        <div style={{ paddingBottom: 80 }}>
          <button
            onClick={() => setView('report')}
            style={{
              background: 'transparent', border: 'none', color: '#8A8A99',
              cursor: 'pointer', fontSize: 13, padding: '0 0 20px',
              display: 'block', fontFamily: 'var(--font-sans)',
            }}
          >← Back</button>

          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Full Report</h2>
          <div style={{ fontSize: 12, color: '#6a6a7a', marginBottom: 28 }}>
            Business {reportData.business_id || form.businessId}{' · '}{form.visitDate}
          </div>

          {/* AI report */}
          <div style={{ marginBottom: 28 }}>
            <DetailSectionHeader>AI-Generated Report</DetailSectionHeader>
            <div style={{ background: CARD, borderRadius: 10, padding: '16px 18px', border: `0.5px solid ${BORDER}` }}>
              {reportText.split(/\n\n+/).filter(Boolean).map((p, i) => (
                <p key={i} style={{ fontSize: 13, color: '#d0d0dc', lineHeight: 1.75, margin: 0, ...(i > 0 ? { marginTop: 14 } : {}) }}>{p}</p>
              ))}
            </div>
          </div>

          {/* GPS */}
          {form.gps && (
            <div style={{ marginBottom: 20 }}>
              <DetailSectionHeader>GPS Location</DetailSectionHeader>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: accent, padding: '10px 14px', background: CARD, borderRadius: 8, border: `0.5px solid ${BORDER}` }}>
                {form.gps.lat.toFixed(5)}, {form.gps.lng.toFixed(5)}
              </div>
            </div>
          )}

          {/* Checklist score */}
          <div style={{ marginBottom: 20 }}>
            <DetailSectionHeader>Checklist Score</DetailSectionHeader>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, color: accent, padding: '10px 14px', background: CARD, borderRadius: 8, border: `0.5px solid ${BORDER}` }}>
              {form.checklist.reduce((s, v) => s + (v || 0), 0).toFixed(1)}
              <span style={{ fontSize: 13, color: '#4a4a55' }}>/22</span>
            </div>
          </div>

          {/* Photos */}
          {form.photos.some(Boolean) && (
            <div style={{ marginBottom: 20 }}>
              <DetailSectionHeader>Photos</DetailSectionHeader>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {form.photos.filter(Boolean).map((url, i) => (
                  <img key={i} src={url} alt={`Photo ${i + 1}`}
                    style={{ width: 'calc(33% - 7px)', borderRadius: 8, objectFit: 'cover', aspectRatio: '1' }} />
                ))}
              </div>
            </div>
          )}

          {/* Observation */}
          <div style={{ marginBottom: 28 }}>
            <DetailSectionHeader>Agent Observation</DetailSectionHeader>
            <div style={{ fontSize: 13, color: '#c0c0cc', lineHeight: 1.7, padding: '12px 14px', background: CARD, borderRadius: 8, border: `0.5px solid ${BORDER}` }}>
              {form.observation}
            </div>
          </div>

          <button
            onClick={() => window.print()}
            style={{
              width: '100%', padding: '14px', background: accent, border: 'none',
              borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 500,
              cursor: 'pointer', fontFamily: 'var(--font-sans)',
            }}
          >Print / Export PDF</button>
        </div>
      </AgentShell>
    );
  }

  // ── VIEW: submit_error ───────────────────────────────────────────────────
  if (view === 'submit_error') {
    return (
      <AgentShell go={go}>
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'rgba(226,75,74,0.1)', border: '1.5px solid rgba(226,75,74,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, margin: '0 auto 20px',
          }}>✗</div>
          <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 10 }}>Submission Failed</div>
          <div style={{ fontSize: 13, color: '#E24B4A', marginBottom: 14, lineHeight: 1.55 }}>
            {errorMessage}
          </div>
          <div style={{ fontSize: 12, color: '#6a6a7a', marginBottom: 28 }}>
            Your form data has not been lost.
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={() => { setView('form'); setFormError(''); }}
              style={{
                padding: '13px 22px', background: accent, border: 'none',
                borderRadius: 10, color: '#fff', fontSize: 13, fontWeight: 500,
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
              }}
            >Try Again</button>
            <button
              onClick={saveAndExit}
              style={{
                padding: '13px 22px', background: 'transparent',
                border: `1px solid ${BORDER}`, borderRadius: 10,
                color: '#8A8A99', fontSize: 13, cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >Save and Exit</button>
          </div>
        </div>
      </AgentShell>
    );
  }

  // ── VIEW: form (default) ──────────────────────────────────────────────────
  const sectionContent = [
    <SectionInfo key="info" form={form} setForm={setForm} />,
    <SectionChecklist key="checklist" form={form} setForm={setForm} />,
    <SectionInterview key="interview" form={form} setForm={setForm} />,
    <SectionFailureSignals key="failure" form={form} setForm={setForm} />,
    <SectionPhotos key="photos" form={form} setForm={setForm} />,
    <SectionObservation key="obs" form={form} setForm={setForm} />,
  ];

  return (
    <AgentShell go={go}>
      {/* Draft restore banner */}
      {savedDraft && (
        <div style={{
          padding: '12px 16px', background: `${accent}14`,
          border: `0.5px solid ${accent}44`, borderRadius: 10,
          marginBottom: 16, display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 13, color: '#c0c0cc' }}>
            You have an unsaved draft. Restore?
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={restoreSavedDraft}
              style={{
                padding: '7px 14px', background: accent, border: 'none',
                borderRadius: 7, color: '#fff', fontSize: 12, fontWeight: 500,
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
              }}
            >Restore</button>
            <button
              onClick={discardSavedDraft}
              style={{
                padding: '7px 14px', background: 'transparent',
                border: `0.5px solid ${BORDER}`, borderRadius: 7,
                color: '#8A8A99', fontSize: 12, cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
              }}
            >Discard</button>
          </div>
        </div>
      )}

      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6a6a7a', marginBottom: 8, fontFamily: 'var(--font-mono)' }}>
          <span>FIELD VISIT FORM</span>
          <span style={{ color: pct === 100 ? accent : '#6a6a7a' }}>{pct}% COMPLETE</span>
        </div>
        <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2 }}>
          <div style={{
            height: '100%', width: `${pct}%`,
            background: `linear-gradient(90deg, ${accent}88, ${accent})`,
            borderRadius: 2, transition: 'width .3s ease',
            boxShadow: `0 0 8px ${accent}66`,
          }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 24, paddingBottom: 4 }}>
        {SECTIONS.map((s, i) => {
          const active = i === section;
          return (
            <button
              key={s.id}
              onClick={() => setSection(i)}
              style={{
                flexShrink: 0, padding: '8px 14px', borderRadius: 8,
                border: 'none', cursor: 'pointer',
                background: active ? accent : 'rgba(255,255,255,0.05)',
                color: active ? '#fff' : '#8A8A99',
                fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                whiteSpace: 'nowrap',
              }}
            >{s.icon} {s.label}</button>
          );
        })}
      </div>

      <div style={{ marginBottom: 32 }}>{sectionContent[section]}</div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
        {section > 0 && (
          <button
            onClick={() => setSection(s => s - 1)}
            style={{
              flex: 1, padding: '14px', background: 'transparent',
              border: `1px solid ${BORDER}`, borderRadius: 10,
              color: '#c0c0cc', fontSize: 14, cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >← Back</button>
        )}
        {section < SECTIONS.length - 1 ? (
          <button
            onClick={() => setSection(s => s + 1)}
            style={{
              flex: 1, padding: '14px', background: accent, border: 'none',
              borderRadius: 10, color: '#fff', fontSize: 14, cursor: 'pointer',
              fontFamily: 'var(--font-sans)', fontWeight: 500,
            }}
          >Next →</button>
        ) : (
          <button
            onClick={submit}
            disabled={submitting}
            style={{
              flex: 1, padding: '14px', background: accent, border: 'none',
              borderRadius: 10, color: '#fff', fontSize: 14, fontWeight: 500,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.7 : 1,
              fontFamily: 'var(--font-sans)', boxShadow: `0 4px 20px ${accent}44`,
            }}
          >{submitting ? 'Submitting...' : 'Submit visit report →'}</button>
        )}
      </div>

      {formError && (
        <div style={{
          padding: '12px 16px', background: 'rgba(226,75,74,0.1)',
          border: '0.5px solid rgba(226,75,74,0.3)', borderRadius: 8,
          fontSize: 13, color: '#E24B4A', marginTop: 8,
        }}>{formError}</div>
      )}
    </AgentShell>
  );
}

function AgentShell({ go, children }) {
  const { accent } = React.useContext(ThemeCtx);
  return (
    <div style={{ background: BG, minHeight: '100vh', color: '#fff' }}>
      <div style={{
        padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14,
        borderBottom: `0.5px solid ${BORDER}`, background: '#08080C',
        position: 'sticky', top: 0, zIndex: 20,
      }}>
        <button onClick={() => go('dashboard')} style={{
          background: 'transparent', border: 'none', color: '#8A8A99',
          cursor: 'pointer', padding: 4, fontSize: 18,
        }}>←</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M10 2c3.3 0 6 2.6 6 5.8 0 4.3-6 10.2-6 10.2s-6-5.9-6-10.2C4 4.6 6.7 2 10 2z"
              stroke={accent} strokeWidth="1.5"/>
            <circle cx="10" cy="8" r="2" stroke={accent} strokeWidth="1.5"/>
          </svg>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: '0.12em', color: '#fff' }}>
            FIELD VISIT
          </span>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: accent, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: accent }} />
          LIVE
        </div>
      </div>
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px 100px' }}>
        {children}
      </div>
    </div>
  );
}
