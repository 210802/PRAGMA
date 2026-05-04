// Pragma Field Agent Screen
// Mobile-first form for field visit data collection + Claude-powered report generation

(function () {
  const API = '';  // same-origin

  // ── Colour helpers ──────────────────────────────────────────────────────
  const BG    = '#0A0A0F';
  const CARD  = '#111118';
  const CARD2 = '#0E0E14';
  const BORDER = 'rgba(255,255,255,0.07)';

  // ── Checklist items (22) ────────────────────────────────────────────────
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

  // ── Interview questions (30) ────────────────────────────────────────────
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

  // ── Failure signal questions (7) ────────────────────────────────────────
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

  // ── Empty form state ─────────────────────────────────────────────────────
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

  // ── SECTION: Business Info ───────────────────────────────────────────────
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

  // ── SECTION: 22-Point Checklist ─────────────────────────────────────────
  function SectionChecklist({ form, setForm }) {
    const { accent } = React.useContext(ThemeCtx);
    const total = form.checklist.reduce((s, v) => s + (v === null ? 0 : v), 0);

    function setValue(i, v) {
      const next = [...form.checklist];
      next[i] = v;
      // auto-check item 20 (photos) when all 3 photos are filled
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
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: 11, color: '#4a4a55',
          paddingTop: 2, flexShrink: 0, width: 22,
        }}>{String(index + 1).padStart(2, '0')}</div>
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

  // ── SECTION: Business Interview ─────────────────────────────────────────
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

  // ── SECTION: Failure Signal Questions ───────────────────────────────────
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

  // ── SECTION: Photos ──────────────────────────────────────────────────────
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
        const res = await fetch(`${API}/api/upload/photo`, { method: 'POST', body: fd });
        const data = await res.json();
        const photos = [...form.photos];
        photos[index] = data.url;
        const checklist = [...form.checklist];
        // Auto-check item 20 (index 19) when all 3 photos done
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

  // ── SECTION: Observation ─────────────────────────────────────────────────
  function SectionObservation({ form, setForm }) {
    const { accent } = React.useContext(ThemeCtx);
    const words = form.observation.trim().split(/\s+/).filter(Boolean).length;
    const enough = words >= 50;

    return (
      <div>
        <div style={{
          fontSize: 13, color: '#8A8A99', marginBottom: 12, lineHeight: 1.55,
        }}>
          Describe what you observed that the checklist cannot capture. Context, nuance, informal conversations, and intuitions are valuable.
        </div>
        <textarea
          value={form.observation}
          onChange={e => {
            setForm(f => ({ ...f, observation: e.target.value }));
          }}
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

  // ── Report Preview ───────────────────────────────────────────────────────
  function ReportPreview({ reportId, reportData, onApprove, onSend }) {
    const { accent } = React.useContext(ThemeCtx);
    const [editedText, setEditedText] = React.useState(reportData.ai_report_draft || '');
    const [approving, setApproving] = React.useState(false);
    const [sending, setSending] = React.useState(false);
    const [done, setDone] = React.useState(null);

    const scheduledAt = reportData.scheduled_send_at
      ? new Date(reportData.scheduled_send_at)
      : null;

    async function doApprove() {
      setApproving(true);
      try {
        const token = localStorage.getItem('pragma-token') || '';
        await fetch(`${API}/api/agent/report/${reportId}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-API-Key': token },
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
        const token = localStorage.getItem('pragma-token') || '';
        await fetch(`${API}/api/agent/report/${reportId}/send`, {
          method: 'POST',
          headers: { 'X-API-Key': token },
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

        {scheduledAt && (
          <CountdownTimer target={scheduledAt} />
        )}

        <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 4 }}>
          AI-generated report — edit as needed before sending:
        </div>
        <textarea
          value={editedText}
          onChange={e => setEditedText(e.target.value)}
          rows={18}
          style={{
            width: '100%', background: CARD,
            border: `0.5px solid ${BORDER}`,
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
              opacity: approving ? 0.6 : 1,
              fontFamily: 'var(--font-sans)',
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
              opacity: sending ? 0.6 : 1,
              fontFamily: 'var(--font-sans)',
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
        padding: '12px 16px', background: CARD2,
        border: `0.5px solid ${BORDER}`, borderRadius: 10,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ fontSize: 12, color: '#8A8A99' }}>Sends automatically in</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: accent, fontWeight: 500 }}>
          {remaining}
        </span>
      </div>
    );
  }

  // ── Shared primitives ────────────────────────────────────────────────────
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

  // ── Main AgentScreen component ───────────────────────────────────────────
  function AgentScreen({ go }) {
    const { accent } = React.useContext(ThemeCtx);

    const SECTIONS = [
      { id: 'info',     label: 'Business Info',       icon: '🏢' },
      { id: 'checklist',label: '22-Point Checklist',  icon: '✓' },
      { id: 'interview',label: 'Business Interview',  icon: '💬' },
      { id: 'failure',  label: 'Failure Signals',     icon: '⚠' },
      { id: 'photos',   label: 'Photos',              icon: '📷' },
      { id: 'observation', label: 'Observation',      icon: '📝' },
    ];

    const [section, setSection] = React.useState(0);
    const [form, setFormRaw] = React.useState(() => {
      const saved = localStorage.getItem('pragma-agent-draft');
      try { return saved ? JSON.parse(saved) : emptyForm(); } catch { return emptyForm(); }
    });
    const [submitState, setSubmitState] = React.useState('idle'); // idle|submitting|polling|done
    const [reportId, setReportId] = React.useState(null);
    const [reportData, setReportData] = React.useState(null);
    const [error, setError] = React.useState('');

    // Auto-save every 30s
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

    // ── Progress calculation ─────────────────────────────────────────────
    function progress() {
      let filled = 0, total = 0;
      // Section 0
      if (form.businessId) filled++;
      total += 1;
      // Section 1 - at least 18/22 checked
      const checked = form.checklist.filter(v => v !== null).length;
      if (checked >= 18) filled++;
      total += 1;
      // Section 2 - at least 20/30 answered
      const answered = form.interview.filter(v => v && v.trim()).length;
      if (answered >= 20) filled++;
      total += 1;
      // Section 3 - at least 5/7
      const fa = form.failureSignals.filter(v => v && v.trim()).length;
      if (fa >= 5) filled++;
      total += 1;
      // Section 4 - all 3 photos
      if (form.photos.every(p => p !== null)) filled++;
      total += 1;
      // Section 5 - 50+ words
      const words = form.observation.trim().split(/\s+/).filter(Boolean).length;
      if (words >= 50) filled++;
      total += 1;
      return Math.round((filled / total) * 100);
    }

    // ── Validate before submit ───────────────────────────────────────────
    function validate() {
      if (!form.businessId.trim()) return 'Business ID is required';
      const words = form.observation.trim().split(/\s+/).filter(Boolean).length;
      if (words < 50) return 'Observation must be at least 50 words';
      if (!form.photos.every(p => p !== null)) return 'All 3 photos are required';
      return null;
    }

    // ── Submit ───────────────────────────────────────────────────────────
    async function submit() {
      const err = validate();
      if (err) { setError(err); return; }
      setError('');
      setSubmitState('submitting');

      const token = localStorage.getItem('pragma-token') || 'test-api-key-pragma-2026';
      const checklistTotal = form.checklist.reduce((s, v) => s + (v === null ? 0 : v), 0);

      try {
        const payload = {
          business_id: form.businessId,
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

        let res, data;
        // Try API; fall back to local mock if offline
        try {
          res = await fetch(`${API}/api/agent/submit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-API-Key': token },
            body: JSON.stringify(payload),
          });
          data = await res.json();
        } catch (fetchErr) {
          // Offline fallback — generate a local report_id
          data = { report_id: 'offline-' + Date.now(), scheduled_send_at: null };
        }

        const rid = data.report_id;
        setReportId(rid);
        setSubmitState('polling');
        localStorage.removeItem('pragma-agent-draft');

        // Poll for AI report
        let attempts = 0;
        const poll = async () => {
          if (attempts++ > 60) { setSubmitState('done'); return; }
          try {
            const r = await fetch(`${API}/api/agent/report/${rid}`, {
              headers: { 'X-API-Key': token },
            });
            const d = await r.json();
            if (d.ai_report_draft) {
              setReportData(d);
              setSubmitState('done');
            } else {
              setTimeout(poll, 5000);
            }
          } catch {
            setTimeout(poll, 5000);
          }
        };
        poll();

      } catch (e) {
        setError('Submission failed. Check your connection and try again.');
        setSubmitState('idle');
      }
    }

    const pct = progress();

    // ── Post-submit states ───────────────────────────────────────────────
    if (submitState === 'submitting') {
      return (
        <AgentShell go={go}>
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 20 }}>⏳</div>
            <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>Submitting visit data...</div>
            <div style={{ fontSize: 13, color: '#8A8A99' }}>Please keep the app open</div>
          </div>
        </AgentShell>
      );
    }

    if (submitState === 'polling') {
      return (
        <AgentShell go={go}>
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 20 }}>✓</div>
            <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>
              Submitted! Report ID: <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#8A8A99' }}>{reportId}</span>
            </div>
            <div style={{ fontSize: 13, color: '#8A8A99', marginBottom: 24 }}>
              Generating AI report... this takes 10–30 seconds
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
              {[0,1,2].map(i => (
                <div key={i} style={{
                  width: 8, height: 8, borderRadius: '50%', background: accent,
                  animation: `pulse-dot 1.2s ${i * 0.2}s ease-in-out infinite`,
                }} />
              ))}
            </div>
            <style>{`@keyframes pulse-dot { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1.2)} }`}</style>
          </div>
        </AgentShell>
      );
    }

    if (submitState === 'done' && reportData) {
      return (
        <AgentShell go={go}>
          <div style={{ padding: '0 0 40px' }}>
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, color: accent, fontFamily: 'var(--font-mono)', letterSpacing: '0.16em', marginBottom: 8 }}>
                REPORT READY · {reportId}
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 500, letterSpacing: '-0.01em', marginBottom: 4 }}>Review & send</h2>
              <div style={{ fontSize: 13, color: '#8A8A99' }}>
                Checklist score: {form.checklist.reduce((s,v)=>s+(v||0),0).toFixed(1)}/22
              </div>
            </div>
            <ReportPreview
              reportId={reportId}
              reportData={reportData}
              onApprove={() => {}}
              onSend={() => {}}
            />
          </div>
        </AgentShell>
      );
    }

    // ── Main form UI ─────────────────────────────────────────────────────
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
        {/* Progress bar */}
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

        {/* Section tabs */}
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
                  fontSize: 12, fontWeight: 500,
                  fontFamily: 'var(--font-sans)',
                  whiteSpace: 'nowrap',
                }}
              >
                {s.icon} {s.label}
              </button>
            );
          })}
        </div>

        {/* Current section */}
        <div style={{ marginBottom: 32 }}>
          {sectionContent[section]}
        </div>

        {/* Navigation */}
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
                flex: 1, padding: '14px', background: accent,
                border: 'none', borderRadius: 10,
                color: '#fff', fontSize: 14, cursor: 'pointer',
                fontFamily: 'var(--font-sans)', fontWeight: 500,
              }}
            >Next →</button>
          ) : (
            <button
              onClick={submit}
              disabled={submitState !== 'idle'}
              style={{
                flex: 1, padding: '14px', background: accent,
                border: 'none', borderRadius: 10,
                color: '#fff', fontSize: 14, fontWeight: 500,
                cursor: submitState !== 'idle' ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-sans)',
                boxShadow: `0 4px 20px ${accent}44`,
              }}
            >Submit visit report →</button>
          )}
        </div>

        {error && (
          <div style={{
            padding: '12px 16px', background: 'rgba(226,75,74,0.1)',
            border: '0.5px solid rgba(226,75,74,0.3)', borderRadius: 8,
            fontSize: 13, color: '#E24B4A', marginTop: 8,
          }}>{error}</div>
        )}
      </AgentShell>
    );
  }

  function AgentShell({ go, children }) {
    const { accent } = React.useContext(ThemeCtx);
    return (
      <div style={{ background: BG, minHeight: '100vh', color: '#fff' }}>
        {/* Header */}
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
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 10, color: accent,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: accent }} />
            LIVE
          </div>
        </div>

        {/* Content */}
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '24px 20px 100px' }}>
          {children}
        </div>
      </div>
    );
  }

  window.AgentScreen = AgentScreen;
})();
