// Sample Pragma data

const BUSINESSES = [
  { id: 'b1', name: 'Shree Ganesh Textiles', gstin: '27AABCS1234A1Z5', city: 'Surat', sector: 'Textiles', bvi: 82, prevBvi: 79, traj: 'SCALING', prevTraj: 'GROWING', fdp: 0.08,
    sub: { fd: 17.2, rm: 22.1, ce: 17.8, os: 17.0, mp: 12.4 } },
  { id: 'b2', name: 'Patel Hardware Mart', gstin: '24AAACP5678B2Z9', city: 'Ahmedabad', sector: 'Retail', bvi: 71, prevBvi: 70, traj: 'GROWING', prevTraj: 'STABLE', fdp: 0.14,
    sub: { fd: 15.0, rm: 19.2, ce: 14.5, os: 15.4, mp: 10.8 } },
  { id: 'b3', name: 'Chennai Sweets & Namkeen', gstin: '33AACCC9876Z1Z2', city: 'Chennai', sector: 'F&B', bvi: 66, prevBvi: 66, traj: 'STABLE', prevTraj: 'STABLE', fdp: 0.22,
    sub: { fd: 13.1, rm: 16.4, ce: 14.0, os: 13.2, mp: 9.1 } },
  { id: 'b4', name: 'Delhi Pharma Traders', gstin: '07AABCD4321L1Z7', city: 'New Delhi', sector: 'Pharma', bvi: 58, prevBvi: 60, traj: 'STABLE', prevTraj: 'GROWING', fdp: 0.34,
    sub: { fd: 11.8, rm: 13.9, ce: 12.1, os: 11.6, mp: 8.4 } },
  { id: 'b5', name: 'Nagpur Auto Components', gstin: '27AACCN2222X1Z8', city: 'Nagpur', sector: 'Auto', bvi: 49, prevBvi: 54, traj: 'DETERIORATING', prevTraj: 'STABLE', fdp: 0.52,
    sub: { fd: 9.4, rm: 11.2, ce: 10.1, os: 10.2, mp: 7.8 } },
  { id: 'b6', name: 'Kochi Marine Exports', gstin: '32AACCK7777J1Z3', city: 'Kochi', sector: 'Exports', bvi: 41, prevBvi: 45, traj: 'DETERIORATING', prevTraj: 'DETERIORATING', fdp: 0.61,
    sub: { fd: 8.1, rm: 8.8, ce: 9.2, os: 8.4, mp: 6.5 } },
  { id: 'b7', name: 'Jaipur Handicrafts Co.', gstin: '08AACCJ5555H1Z4', city: 'Jaipur', sector: 'Handicrafts', bvi: 33, prevBvi: 38, traj: 'DISTRESSED', prevTraj: 'DETERIORATING', fdp: 0.74,
    sub: { fd: 5.8, rm: 6.2, ce: 7.6, os: 7.8, mp: 5.6 } },
  { id: 'b8', name: 'Ludhiana Metal Works', gstin: '03AACCL8888M1Z6', city: 'Ludhiana', sector: 'Manufacturing', bvi: 28, prevBvi: 30, traj: 'DISTRESSED', prevTraj: 'DISTRESSED', fdp: 0.81,
    sub: { fd: 4.6, rm: 5.1, ce: 6.8, os: 6.9, mp: 4.7 } },
  { id: 'b9', name: 'Bengaluru IT Services', gstin: '29AACCB3333Q1Z1', city: 'Bengaluru', sector: 'Services', bvi: 77, prevBvi: 73, traj: 'GROWING', prevTraj: 'STABLE', fdp: 0.11,
    sub: { fd: 16.1, rm: 20.8, ce: 16.4, os: 15.9, mp: 11.6 } },
  { id: 'b10', name: 'Pune Logistics Hub', gstin: '27AACCP1111R1Z8', city: 'Pune', sector: 'Logistics', bvi: 69, prevBvi: 69, traj: 'STABLE', prevTraj: 'STABLE', fdp: 0.18,
    sub: { fd: 14.0, rm: 17.8, ce: 13.5, os: 14.8, mp: 10.1 } },
];

const ALERT_TYPES = [
  { key: 'revenue_spike',  name: 'Revenue Spike',       desc: 'GST filings show >40% MoM revenue increase',  sev: 'pos', color: '#1D9E75', rupee: '+₹4.8L opportunity · 90 days', formula: 'Δ revenue × sector gross margin, projected 90 days' },
  { key: 'revenue_cliff',  name: 'Revenue Cliff',       desc: '>30% drop vs trailing 12-week average',        sev: 'crit', color: '#E24B4A', rupee: '~₹2.4L revenue at risk · 60 days', formula: 'Trailing 12w avg × drop % × 60 / 365' },
  { key: 'sentiment_drop', name: 'Sentiment Collapse',  desc: 'Customer reviews + social mentions going sour', sev: 'warn', color: '#EF9F27', rupee: '~₹1.1L revenue at risk · 90 days', formula: 'Sentiment delta × customer LTV × churn propensity' },
  { key: 'hiring_surge',   name: 'Hiring Surge',        desc: '3+ new EPFO contributions in 30 days',         sev: 'pos', color: '#1D9E75', rupee: '+₹12L capex capacity · 180 days', formula: 'New headcount × avg output × sector capex multiplier' },
  { key: 'hiring_freeze',  name: 'Hiring Freeze',       desc: 'Zero new contributions, attrition rising',      sev: 'warn', color: '#EF9F27', rupee: '~₹3.2L opex drag · 120 days', formula: 'Attrition × replacement cost + productivity gap' },
  { key: 'gst_miss',       name: 'GST Filing Miss',     desc: 'GSTR-1 or GSTR-3B past due date',              sev: 'crit', color: '#E24B4A', rupee: '~₹85K penalty + ITC at risk · 30 days', formula: 'Late fee + 18% interest + ITC lock × days late' },
  { key: 'supplier_stress',name: 'Supplier Payment Stress', desc: 'Late payments flagged by supplier network', sev: 'warn', color: '#EF9F27', rupee: '~₹1.8L working-capital gap · 45 days', formula: 'Avg payable days delta × daily supplier spend' },
];

const RECENT_ALERTS = [
  { biz: 'b7', type: 'gst_miss',       date: '14 Apr 2026', week: 11, action: 'Schedule compliance call within 48 hours' },
  { biz: 'b5', type: 'revenue_cliff',  date: '12 Apr 2026', week: 10, action: 'Trigger field officer visit; pre-approve restructure terms' },
  { biz: 'b2', type: 'revenue_spike',  date: '11 Apr 2026', week: 10, action: 'Offer working-capital top-up; raise credit limit' },
  { biz: 'b6', type: 'supplier_stress',date: '10 Apr 2026', week: 9, action: 'Share supplier-chain liquidity program' },
  { biz: 'b8', type: 'sentiment_drop', date: '09 Apr 2026', week: 8, action: 'Flag for closure-risk review board' },
  { biz: 'b9', type: 'hiring_surge',   date: '08 Apr 2026', week: 7, action: 'Pitch term-loan for expansion capex' },
];

// 12-week BVI history per business (for sparklines)
const HISTORY = {
  b1: [58,61,64,66,68,70,72,74,77,79,80,82],
  b2: [61,62,63,65,66,67,68,69,70,70,71,71],
  b5: [62,61,60,58,56,54,52,51,50,49,49,49],
  b7: [52,49,47,45,44,42,40,38,36,35,34,33],
  b8: [45,42,40,38,36,33,31,30,29,28,28,28],
};

// Events overlaid on BVI chart per business (week index 0-11)
const EVENTS = {
  b2: [
    { week: 4, type: 'hiring_surge', date: '02 Mar · 11:40 AM' },
    { week: 8, type: 'revenue_cliff', date: '29 Mar · 3:14 PM' },
    { week: 10, type: 'revenue_spike', date: '11 Apr · 9:02 AM' },
  ],
  b5: [
    { week: 3, type: 'sentiment_drop', date: '24 Feb · 10:10 AM' },
    { week: 7, type: 'supplier_stress', date: '22 Mar · 2:30 PM' },
    { week: 10, type: 'revenue_cliff', date: '12 Apr · 8:48 AM' },
  ],
  b7: [
    { week: 2, type: 'hiring_freeze', date: '17 Feb · 9:15 AM' },
    { week: 6, type: 'supplier_stress', date: '16 Mar · 4:02 PM' },
    { week: 11, type: 'gst_miss', date: '14 Apr · 11:59 PM' },
  ],
};

// What changed this week per business — drives the intelligence narrative
const WEEK_CHANGES = {
  b1: [
    { delta: +3, text: 'Revenue momentum hit a 12-week high after 2 new wholesale contracts cleared GSTR-1.' },
    { delta: +1, text: 'Customer equity up — 4th straight week of rising repeat-order ratio.' },
    { delta: -1, text: 'Market-position score softened slightly as 2 new competitors registered in Surat.' },
  ],
  b2: [
    { delta: +2, text: 'GSTR-3B filed early; financial discipline score rebounded vs the 2-week dip in March.' },
    { delta: +1, text: 'Revenue momentum improving — April week-1 sales beat trailing avg by 18%.' },
    { delta: -2, text: 'Supplier payment window stretched from 28 to 41 days; flagged as an early warning.' },
  ],
  b5: [
    { delta: -3, text: 'Revenue cliff detected — April filings show a 31% dip vs trailing 12-week average.' },
    { delta: -2, text: 'Sentiment collapse — 43 negative reviews logged across Google + JustDial in 14 days.' },
    { delta: +1, text: 'Financial discipline stable; all GST + TDS filings still current.' },
  ],
  b7: [
    { delta: -4, text: 'GSTR-3B filing missed for the 2nd month; penalty + ITC loss compounding.' },
    { delta: -2, text: 'Hiring freeze persists — zero EPFO contributions in 11 weeks.' },
    { delta: -1, text: 'Market position eroded after 2 retail outlets closed per MCA filings.' },
  ],
  b8: [
    { delta: -2, text: 'Working-capital cycle now at 67 days — up from 44 at the start of the quarter.' },
    { delta: -1, text: 'Customer concentration risk: top-2 buyers now account for 71% of revenue.' },
  ],
};

// Recommended actions per alert type — for structured Action Card
const ACTION_PLAYBOOKS = {
  revenue_cliff: {
    headline: 'Arrest the revenue fall before your next GSTR cycle.',
    steps: [
      'Pull the top-20 customer list and call anyone who hasn\'t ordered in 45 days.',
      'Discount slow-moving SKUs by 8–12% for a 2-week flash window.',
      'File a pre-emptive restructure request with your lender — rates improve when BVI is 40+.',
    ],
    who: 'You directly + your CA',
    difficulty: 'medium',
    timeline: 'Act within 7 days',
  },
  gst_miss: {
    headline: 'File GSTR-3B today to stop interest + ITC bleed.',
    steps: [
      'Login to the GST portal and file GSTR-3B, even nil, to stop the clock.',
      'Pay the late fee — ₹50/day (CGST+SGST) capped at ₹5,000.',
      'Reconcile ITC for the missed period; unclaimed ITC lapses at year end.',
    ],
    who: 'Your CA',
    difficulty: 'easy',
    timeline: 'Act within 48 hours',
  },
  sentiment_drop: {
    headline: 'Respond to negative reviews within 72 hours to contain churn.',
    steps: [
      'Reply publicly to every 1- or 2-star review from the last 14 days.',
      'Offer a direct refund or replacement to the 3 most-vocal complainants.',
      'Brief your team on the most-cited issue; reviewable fixes beat marketing.',
    ],
    who: 'You directly',
    difficulty: 'easy',
    timeline: 'Act within 3 days',
  },
  revenue_spike: {
    headline: 'Lock the momentum in with a working-capital top-up.',
    steps: [
      'Open the pre-approved credit offer inside Pragma (expires in 14 days).',
      'Stock up ahead of the next 60-day demand curve for your sector.',
      'Renegotiate supplier terms — you have leverage at this BVI band.',
    ],
    who: 'You directly',
    difficulty: 'easy',
    timeline: 'Act within 14 days',
  },
  supplier_stress: {
    headline: 'Unlock working capital to clear the supplier backlog.',
    steps: [
      'List the 3 most-overdue supplier invoices and total the gap.',
      'Apply for a 90-day invoice-discounting line via the partner bank.',
      'Stagger payments — pay the two smallest in full, part-pay the largest.',
    ],
    who: 'Your CA + accounts team',
    difficulty: 'medium',
    timeline: 'Act within 10 days',
  },
  hiring_freeze: {
    headline: 'Stabilise the team before attrition compounds.',
    steps: [
      'One-on-one with each of the 3 most-tenured employees this week.',
      'Pay the pending EPFO contributions — compliance is a retention signal.',
      'Backfill the 2 critical roles at 85% of budgeted CTC via local referrals.',
    ],
    who: 'You directly',
    difficulty: 'hard',
    timeline: 'Act within 30 days',
  },
  hiring_surge: {
    headline: 'Convert the hiring wave into productive capacity.',
    steps: [
      'Lock a 30-60-90 onboarding plan per new hire this week.',
      'Consider a capex line to match new capacity with tooling.',
      'Revisit pricing — headcount-led growth carries margin risk if unpriced.',
    ],
    who: 'You + your COO',
    difficulty: 'medium',
    timeline: 'Act within 21 days',
  },
};

// Trajectory shifts this week (for dashboard strip)
const TRAJECTORY_SHIFTS = [
  { biz: 'b1', from: 'GROWING', to: 'SCALING' },
  { biz: 'b2', from: 'STABLE',  to: 'GROWING' },
  { biz: 'b4', from: 'GROWING', to: 'STABLE' },
  { biz: 'b5', from: 'STABLE',  to: 'DETERIORATING' },
  { biz: 'b7', from: 'DETERIORATING', to: 'DISTRESSED' },
  { biz: 'b9', from: 'STABLE',  to: 'GROWING' },
];

// Live ticker rows — looped on landing
const TICKER_ROWS = [
  { sev: 'crit', text: 'GSTIN 27AA••• · Revenue Cliff detected', ago: '4 min ago' },
  { sev: 'pos',  text: 'GSTIN 29AB••• · Hiring Surge · +5 EPFO', ago: '6 min ago' },
  { sev: 'warn', text: 'GSTIN 33AC••• · Sentiment Collapse · 41 negative mentions', ago: '9 min ago' },
  { sev: 'crit', text: 'GSTIN 08AA••• · GST Filing Miss · GSTR-3B', ago: '11 min ago' },
  { sev: 'pos',  text: 'GSTIN 27AD••• · Revenue Spike · +47% MoM', ago: '14 min ago' },
  { sev: 'warn', text: 'GSTIN 24AE••• · Supplier Payment Stress · 41 day cycle', ago: '17 min ago' },
  { sev: 'crit', text: 'GSTIN 03AF••• · BVI fell to 28 · DISTRESSED', ago: '19 min ago' },
  { sev: 'pos',  text: 'GSTIN 32AG••• · Revenue Spike · new export contract', ago: '22 min ago' },
  { sev: 'warn', text: 'GSTIN 07AH••• · Hiring Freeze · 11-week streak', ago: '24 min ago' },
  { sev: 'pos',  text: 'GSTIN 09AI••• · BVI crossed 80 · SCALING', ago: '27 min ago' },
];

// Current "you" for mobile demo
const ME = {
  name: 'Rohan',
  business: BUSINESSES[1], // Patel Hardware Mart
};

Object.assign(window, {
  BUSINESSES, ALERT_TYPES, RECENT_ALERTS, HISTORY, ME,
  EVENTS, WEEK_CHANGES, ACTION_PLAYBOOKS, TRAJECTORY_SHIFTS, TICKER_ROWS,
});
