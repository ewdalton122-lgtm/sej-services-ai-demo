import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, Ban, BellRing, Brain, CalendarDays, Check, CheckCircle2, ClipboardList, Eye, FileSearch, KeyRound, Lock, Mail, MessageSquareWarning,
  Mic, Phone, Play, Search, ShieldCheck, Smartphone, Sparkles, UserCheck, Users, Zap,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import logoWhite from '../assets/sej-logo-white.png'
import { ago, checkOutreach, daysAgo, displayText, first, flaggedLeads, keyAccounts, money, openOpps, repTotals, snap, tesla } from '../lib/data'

export function SectionHead({ eyebrow, title, sub, dark = false }: { eyebrow: string; title: ReactNode; sub?: ReactNode; dark?: boolean }) {
  return (
    <div className="mx-auto mb-10 max-w-3xl text-center">
      <div className={`text-[13px] font-semibold uppercase tracking-[.18em] ${dark ? 'text-sej-lime' : 'text-sej-green-dark'}`}>{eyebrow}</div>
      <h2 className={`mt-2 font-display text-[34px] font-semibold leading-[1.1] tracking-tight sm:text-[44px] ${dark ? 'text-white' : 'text-sej-ink'}`}>{title}</h2>
      {sub && <p className={`mt-4 text-[17px] leading-relaxed ${dark ? 'text-white/70' : 'text-sej-ink/70'}`}>{sub}</p>}
    </div>
  )
}

// ---------------------------------------------------------------- HERO
export function Hero({ onTour }: { onTour: () => void }) {
  const tiles = [
    { icon: <Mic size={20} />, k: '20 sec', t: 'to log a site visit', d: 'Reps talk to Agentforce on their phone. It writes the call, the follow-up and the next step.', href: '#agentforce' },
    { icon: <ShieldCheck size={20} />, k: String(flaggedLeads.length), t: 'embarrassing emails stopped', d: `Paul's latest ZoomInfo list had ${flaggedLeads.length} people at companies Ben is already working, Tesla included.`, href: '#guardrails' },
    { icon: <Sparkles size={20} />, k: '1 question', t: 'instead of 6 reports', d: 'Ask Claude in plain English and get the answer as a chart, a brief or a list you can act on.', href: '#claude' },
  ]
  return (
    <section className="relative overflow-hidden bg-sej-ink text-white">
      <div className="grid-bg absolute inset-0 opacity-60" />
      <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-sej-green/30 blur-[120px]" />
      <div className="absolute -bottom-52 -left-20 h-[420px] w-[420px] rounded-full bg-sej-lime/15 blur-[120px]" />
      <div className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 sm:pt-24">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6 }} className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] text-white/80 ring-1 ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-sej-lime" /> Prepared for SEJ Services leadership
          </div>
          <h1 className="mt-6 font-display text-[44px] font-semibold leading-[1.02] tracking-tight sm:text-[68px]">
            Growing fast shouldn't mean <span className="text-sej-lime">flying blind.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-[19px] leading-relaxed text-white/75">
            You don't have time to dig through Salesforce, and your reps don't have time to type into it.
            Here's what changes when <b className="text-white">Agentforce</b> captures the work in the field,
            <b className="text-white"> Salesforce</b> keeps it straight, and <b className="text-white">Claude</b> turns it into answers, with guardrails so SEJ never surprises a key account again.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button onClick={onTour} className="group inline-flex items-center gap-2 rounded-full bg-sej-lime px-6 py-3 text-[16px] font-semibold text-sej-ink shadow-lg shadow-sej-lime/20 hover:bg-[#cde23e]">
              <Play size={17} className="fill-sej-ink" /> Watch the 60-second tour
            </button>
            <a href="#incident" className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[16px] font-medium text-white ring-1 ring-white/25 hover:bg-white/10">Start with the Tesla story <ArrowRight size={16} /></a>
          </div>
        </motion.div>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {tiles.map((t, i) => (
            <motion.a key={t.t} href={t.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 + i * .1 }}
              className="group rounded-2xl bg-white/[.06] p-5 ring-1 ring-white/10 backdrop-blur hover:bg-white/[.09]">
              <div className="flex items-center gap-2 text-sej-lime">{t.icon}<span className="font-display text-[30px] font-semibold">{t.k}</span></div>
              <div className="mt-1 text-[16px] font-semibold">{t.t}</div>
              <p className="mt-1.5 text-[15px] leading-relaxed text-white/65">{t.d}</p>
              <div className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium text-sej-lime opacity-80 group-hover:opacity-100">See it <ArrowRight size={14} /></div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- INCIDENT
export function Incident() {
  const [guard, setGuard] = useState(false)
  const touches = [...tesla.touches].reverse()
  const start = touches[0].date
  const day = (iso: string) => daysAgo(start) - daysAgo(iso) + 1
  const lastDay = day(touches[touches.length - 1].date)
  type Ev = { d: number; who: string; icon: ReactNode; title: string; detail: string; bad?: boolean; good?: boolean }
  const evs: Ev[] = [
    ...touches.map(t => ({ d: day(t.date), who: 'Ben', icon: t.kind === 'Call' ? <Phone size={14} /> : t.kind === 'Email' ? <Mail size={14} /> : <CalendarDays size={14} />, title: displayText(t.subject), detail: `${t.kind}${t.who ? ' · ' + t.who : ''}` })),
  ]
  const after: Ev[] = guard ? [
    { d: lastDay + 1, who: 'Paul', icon: <Users size={14} />, title: `Imports ${snap.leadStats.total} ZoomInfo prospects`, detail: `Guardrail flags ${tesla.leads.length} at tesla.com on import, owner of record: Ben`, good: true },
    { d: lastDay + 2, who: 'Engage', icon: <ShieldCheck size={14} />, title: '"Facility Services Intro" goes out to clean recipients only', detail: `${flaggedLeads.length} held · Paul gets a heads-up to talk to Ben`, good: true },
    { d: lastDay + 3, who: 'Marcus', icon: <CheckCircle2 size={14} />, title: 'Tesla hears from SEJ with one voice: Ben', detail: 'Proposal stays on track', good: true },
  ] : [
    { d: lastDay + 1, who: 'Paul', icon: <Users size={14} />, title: `Imports ${snap.leadStats.total} ZoomInfo prospects`, detail: `${tesla.leads.length} are at tesla.com. Nothing tells him Ben owns the account`, bad: true },
    { d: lastDay + 2, who: 'Engage', icon: <Mail size={14} />, title: '"Facility Services Intro" lands in Marcus Webb\'s inbox', detail: 'A cold intro, to the person Ben is negotiating with', bad: true },
    { d: lastDay + 3, who: 'Marcus', icon: <MessageSquareWarning size={14} />, title: '"Aren\'t we already talking to Ben about this?"', detail: 'SEJ looks disorganized to its biggest prospect', bad: true },
  ]
  const all = [...evs, ...after]
  return (
    <section id="incident" className="bg-sej-mist py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead eyebrow="The problem, in one story" title={<>The day two SEJ reps emailed <span className="text-sej-green-dark">Tesla</span></>}
          sub={<>Ben spent {lastDay} days building a {money(tesla.opps.reduce((s, o) => s + o.amount, 0))} relationship. Then a mass email from a teammate went to the same people. Nobody did anything wrong. The system just didn't know.</>} />
        <div className="mb-6 flex justify-center">
          <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-black/10">
            <button onClick={() => setGuard(false)} className={`rounded-full px-4 py-2 text-[14px] font-semibold transition ${!guard ? 'bg-red-600 text-white' : 'text-sej-ink/60'}`}>What happened</button>
            <button onClick={() => setGuard(true)} className={`rounded-full px-4 py-2 text-[14px] font-semibold transition ${guard ? 'bg-sej-green text-white' : 'text-sej-ink/60'}`}>With guardrails on</button>
          </div>
        </div>
        <div className="relative mx-auto max-w-3xl">
          <div className="absolute bottom-0 left-[86px] top-0 w-px bg-black/10" />
          <AnimatePresence mode="popLayout">
            {all.map((e, i) => (
              <motion.div key={(e.bad ? 'b' : e.good ? 'g' : 'n') + i} layout initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ delay: i > evs.length - 1 ? (i - evs.length) * .12 : 0 }}
                className={`relative flex items-start gap-4 ${e.bad || e.good ? 'mb-3' : 'mb-2'}`}>
                <div className="w-[70px] shrink-0 pt-2 text-right text-[13px] font-semibold tabular-nums text-sej-ink/45">Day {e.d}</div>
                <span className={`relative z-10 mt-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-sej-mist ${e.bad ? 'bg-red-600 text-white' : e.good ? 'bg-sej-green text-white' : 'bg-white text-sej-ink ring-1'}`}>{e.icon}</span>
                {e.bad || e.good ? (
                  <div className={`flex-1 rounded-xl px-4 py-2.5 ${e.bad ? 'bg-red-50 ring-1 ring-red-200' : 'bg-emerald-50 ring-1 ring-emerald-200'}`}>
                    <div className="text-[15px] font-semibold text-sej-ink"><span className="mr-1.5 text-sej-ink/45">{e.who}</span>{e.title}</div>
                    <div className="text-[14px] text-sej-ink/60">{e.detail}</div>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-wrap items-baseline gap-x-2 rounded-xl bg-white px-4 py-2 ring-1 ring-black/5">
                    <span className="text-[14.5px] font-semibold text-sej-ink"><span className="mr-1.5 text-sej-ink/45">{e.who}</span>{e.title}</span>
                    <span className="text-[13.5px] text-sej-ink/55">{e.detail}</span>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <p className="mt-6 text-center text-[13px] text-sej-ink/50">Ben's touches are the actual activity records in the SEJ demo org. The last three steps replay the real incident.</p>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- LOOP
export function Loop() {
  const nodes = [
    { icon: <Smartphone size={22} />, t: 'Capture', d: 'Reps talk to Agentforce after every visit and call. No typing, no forms.', c: 'from-sky-500 to-indigo-500' },
    { icon: <ClipboardList size={22} />, t: 'Complete', d: 'Salesforce finally holds every touch, so the record is the truth.', c: 'from-sej-green to-emerald-600' },
    { icon: <Brain size={22} />, t: 'Understand', d: 'Claude reads it, answers leadership questions and builds the brief.', c: 'from-orange-400 to-rose-500' },
    { icon: <ShieldCheck size={22} />, t: 'Protect', d: 'Guardrails stop duplicate outreach before it reaches a customer.', c: 'from-amber-400 to-orange-500' },
  ]
  return (
    <section className="bg-sej-ink py-24 text-white">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead dark eyebrow="Better together" title="Adoption fuels insight. Insight fuels adoption."
          sub="Neither tool alone fixes SEJ's problem. Claude can only answer from what's logged, and the guardrail can only protect what it can see. Agentforce makes logging effortless, so everything downstream works." />
        <div className="relative grid gap-4 md:grid-cols-4">
          <div className="absolute left-[12%] right-[12%] top-[46px] hidden h-0.5 md:block">
            <div className="h-full w-full bg-white/10" />
            <motion.div className="absolute top-[-3px] h-2 w-2 rounded-full bg-sej-lime shadow-[0_0_12px_#BFD42F]" animate={{ left: ['0%', '100%'] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }} />
          </div>
          {nodes.map((n, i) => (
            <motion.div key={n.t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .1 }} className="relative text-center">
              <div className={`mx-auto flex h-[92px] w-[92px] items-center justify-center rounded-3xl bg-gradient-to-br ${n.c} shadow-xl`}>{n.icon}</div>
              <div className="mt-4 font-display text-[22px] font-semibold">{n.t}</div>
              <p className="mx-auto mt-1 max-w-[230px] text-[15px] leading-relaxed text-white/65">{n.d}</p>
            </motion.div>
          ))}
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white/[.05] p-6 ring-1 ring-white/10">
            <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-sky-300"><Smartphone size={15} />Agentforce · inside Salesforce</div>
            <ul className="mt-3 space-y-2 text-[15.5px] text-white/80">
              {['Lives in the Salesforce mobile app reps already have', 'Acts on records: logs calls, events, tasks, next steps', 'Runs as the rep, with their permissions', 'Built in Agent Script, so every save is confirmed and repeatable'].map(x => <li key={x} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-sej-lime" />{x}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl bg-white/[.05] p-6 ring-1 ring-white/10">
            <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-orange-300"><Brain size={15} />Claude · for leadership & ops</div>
            <ul className="mt-3 space-y-2 text-[15.5px] text-white/80">
              {['Answers cross-account questions in plain English', 'Builds visual briefs and reports on demand', 'Checks lists and campaigns against the rules before they go out', 'Reads by default and writes only when you click Allow'].map(x => <li key={x} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-sej-lime" />{x}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- GUARDRAILS
export function Guardrails() {
  const [q, setQ] = useState('tesla.com')
  const res = useMemo(() => checkOutreach(q), [q])
  const policies = [
    { icon: <Search size={18} />, t: 'Company-level matching', d: 'Every lead, contact and account is matched by email and website domain, so "marcus.webb@tesla.com" and "Tesla, Inc." are the same company.' },
    { icon: <CalendarDays size={18} />, t: '90-day lookback', d: 'Any logged call, meeting, email or marketing engagement in the last 90 days counts. Admins can change the window.' },
    { icon: <UserCheck size={18} />, t: 'Owner of record wins', d: 'If another rep is working the company, the lead is flagged with their name and last touch, before anyone hits send.' },
    { icon: <Ban size={18} />, t: 'Auto-suppress from Engage', d: 'Flagged leads land in an "Engage – Suppressed" list. ZoomInfo imports are checked automatically, in bulk.' },
    { icon: <Lock size={18} />, t: 'AI writes need a human', d: 'Claude reads freely but every change asks "Allow once?". Agentforce confirms a summary before saving.' },
    { icon: <Eye size={18} />, t: 'Everything is audited', d: 'Integration user, permission sets, field-level security and Setup Audit Trail show exactly who changed what.' },
  ]
  return (
    <section id="guardrails" className="bg-white py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead eyebrow="Guardrails" title="Protect Tesla and every key account, automatically"
          sub={<>This is already running in SEJ's demo org. When Paul's {snap.leadStats.total} ZoomInfo leads were imported, it flagged {flaggedLeads.length} of them in seconds, every one at an account Ben is working.</>} />
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="grid gap-3 sm:grid-cols-2">
            {policies.map(p => (
              <div key={p.t} className="rounded-2xl bg-sej-mist p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sej-ink text-sej-lime">{p.icon}</div>
                <div className="mt-3 text-[16px] font-semibold text-sej-ink">{p.t}</div>
                <p className="mt-1 text-[14.5px] leading-relaxed text-sej-ink/65">{p.d}</p>
              </div>
            ))}
          </div>
          <div className="rounded-3xl bg-sej-ink p-6 text-white">
            <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-sej-lime"><FileSearch size={15} />Try the guardrail</div>
            <p className="mt-1 text-[15px] text-white/65">Type a company, email or website, the way a rep would before reaching out.</p>
            <input value={q} onChange={e => setQ(e.target.value)} className="mt-4 w-full rounded-xl bg-white/10 px-4 py-3 text-[16px] text-white outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-sej-lime" placeholder="e.g. Palmetto Logistics" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['tesla.com', 'rita@palmettologistics.com', 'Carolina Coastal', 'Blue Ridge Bottling', 'Trident'].map(s => (
                <button key={s} onClick={() => setQ(s)} className="rounded-full bg-white/10 px-2.5 py-1 text-[12.5px] text-white/80 hover:bg-white/20">{s}</button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {res && (
                <motion.div key={res.company + res.safe} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className={`mt-5 rounded-2xl p-4 ${res.safe ? 'bg-emerald-400/10 ring-1 ring-emerald-400/30' : 'bg-amber-400/10 ring-1 ring-amber-400/40'}`}>
                  {res.safe ? (
                    <>
                      <div className="flex items-center gap-2 text-[16px] font-semibold text-emerald-300"><CheckCircle2 size={18} />{res.unknown ? 'No match in Salesforce' : 'Clear to reach out'}</div>
                      <p className="mt-1 text-[14.5px] text-white/75">{res.unknown ? `Nothing in Salesforce matches "${res.company}". It's a net-new company.` : `${res.company}: no SEJ calls, meetings or emails in the last 90 days.`}</p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-[16px] font-semibold text-amber-300"><BellRing size={18} />Hold: {first(res.owner)} is working {res.company}</div>
                      <p className="mt-1 text-[14.5px] text-white/75">{res.touches.length} SEJ touches in the last 90 days · domain {res.domain}. Coordinate with {first(res.owner)} before any outreach.</p>
                      <ul className="mt-3 space-y-1.5">
                        {res.touches.slice(0, 4).map((t, i) => (
                          <li key={i} className="flex justify-between gap-3 text-[13.5px]"><span className="text-white/85">{displayText(t.subject)}</span><span className="shrink-0 text-white/50">{ago(t.date)}</span></li>
                        ))}
                      </ul>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/5 p-3"><div className="font-display text-2xl font-semibold text-sej-lime">{keyAccounts.length}</div><div className="text-[12px] text-white/55">key accounts guarded</div></div>
              <div className="rounded-xl bg-white/5 p-3"><div className="font-display text-2xl font-semibold text-sej-lime">{flaggedLeads.length}/{snap.leadStats.total}</div><div className="text-[12px] text-white/55">leads flagged on import</div></div>
              <div className="rounded-xl bg-white/5 p-3"><div className="font-display text-2xl font-semibold text-sej-lime">0</div><div className="text-[12px] text-white/55">reps who had to remember</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- SETUP
export function Setup() {
  const steps = [
    { icon: <UserCheck size={18} />, t: 'Create a dedicated integration user', d: 'Claude connects as "claude.integration@sej", never as an admin and never on someone\'s personal login.' },
    { icon: <KeyRound size={18} />, t: 'Give it a least-privilege permission set', d: 'Read on Accounts, Contacts, Leads, Opportunities, Activities and Campaigns. No delete, no Modify All, no data export.' },
    { icon: <Lock size={18} />, t: 'Connect through OAuth, admin-approved only', d: 'Use Salesforce\'s supported connector setup (External Client App / OAuth). Limit it to approved users and keep session policies on.' },
    { icon: <Eye size={18} />, t: 'Start read-only for two weeks', d: 'Monday briefs, "who\'s working this account?" and pre-send checks need no write access at all.' },
    { icon: <Zap size={18} />, t: 'Then turn on approved write actions', d: 'Log an activity, suppress a campaign member, create a task. Each one asks for a human "Allow once".' },
    { icon: <FileSearch size={18} />, t: 'Review usage monthly', d: 'Setup Audit Trail, connected-app usage and login history show exactly what the AI did and when.' },
  ]
  const [done, setDone] = useState<number[]>([])
  const toggle = (i: number) => setDone(d => d.includes(i) ? d.filter(x => x !== i) : [...d, i])
  return (
    <section id="setup" className="bg-sej-mist py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead eyebrow="Connecting Claude to Salesforce" title="Six toggles, in the right order"
          sub="You asked which options to turn on without causing issues. This is the safe path: start narrow, prove value, then widen. Check them off as you go." />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-2.5">
            {steps.map((s, i) => {
              const on = done.includes(i)
              return (
                <button key={s.t} onClick={() => toggle(i)} className={`flex w-full items-start gap-4 rounded-2xl p-4 text-left transition ${on ? 'bg-white ring-2 ring-sej-green' : 'bg-white ring-1 ring-black/5 hover:ring-black/15'}`}>
                  <span className="mt-0.5 text-[13px] font-bold tabular-nums text-sej-ink/35">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sej-mist text-sej-green-dark">{s.icon}</span>
                  <span className="flex-1"><span className="block text-[16px] font-semibold text-sej-ink">{s.t}</span><span className="mt-0.5 block text-[14.5px] leading-relaxed text-sej-ink/65">{s.d}</span></span>
                  <span className={`mt-1 flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition ${on ? 'bg-sej-green' : 'bg-black/15'}`}><span className={`h-5 w-5 rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} /></span>
                </button>
              )
            })}
            <div className="flex items-center gap-3 pt-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10"><div className="h-full rounded-full bg-sej-green transition-all" style={{ width: `${(done.length / steps.length) * 100}%` }} /></div>
              <span className="text-[14px] font-semibold tabular-nums text-sej-ink/70">{done.length}/{steps.length} ready</span>
            </div>
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-5 ring-1 ring-red-200">
              <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-red-700"><Ban size={15} />Don't toggle these yet</div>
              <ul className="mt-3 space-y-2.5 text-[15px] text-sej-ink/80">
                {['"Modify All Data" or "View All Data" on the integration user', 'Letting everyone connect with their own full-access login', 'Org-wide "API Enabled" on every profile just to make it work', 'Write actions before the read-only pilot proves the answers are right'].map(x => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />{x}</li>)}
              </ul>
            </div>
            <div className="rounded-2xl bg-sej-ink p-5 text-white">
              <div className="text-[13px] font-semibold uppercase tracking-wider text-sej-lime">Questions you can ask on day one</div>
              <ul className="mt-3 space-y-2 text-[15px] text-white/85">
                {['"Which ZoomInfo leads this week are at companies Ben already works?"', '"Summarize every touch we\'ve had with Palmetto Logistics."', '"Which deals over $100K haven\'t been touched in two weeks?"', '"Build me a one-page brief for Thursday\'s Tesla meeting."'].map(x => <li key={x} className="font-serif italic">{x}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- WHY MISSING
export function WhyMissing() {
  const quiet = repTotals.filter(r => r.total <= 1)
  const cards = [
    { icon: <Mail size={18} />, cause: 'Synced email lives outside your reports', d: 'With Einstein Activity Capture, synced emails and events appear on the timeline but not in standard activity reports, so dashboards undercount.', fix: 'Review capture settings and log key-account emails as activities.' },
    { icon: <Phone size={18} />, cause: 'Calls from personal phones', d: 'Most SEJ conversations happen on cell phones in the field. Nothing records them unless someone types it in later.', fix: 'Agentforce voice logging: one sentence after the call.' },
    { icon: <Users size={18} />, cause: 'Imports and marketing activity are disconnected', d: 'ZoomInfo imports create leads with no link to existing accounts, and Engage activity sits on those duplicates.', fix: 'Domain matching + Prior Outreach Guard on every import.' },
    { icon: <ClipboardList size={18} />, cause: "Notes that never leave the rep's head", d: `In the demo data, ${quiet.map(q => first(q.rep)).join(', ')} logged ${quiet.reduce((s, q) => s + q.total, 0)} touches in six weeks while owning open deals.`, fix: "20-second recaps, plus Claude's weekly 'who's quiet' brief." },
  ]
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead eyebrow="Why activities go missing" title="Four leaks, four fixes"
          sub="You said you're at a loss on activity capture. It's rarely one problem. These are the usual culprits and what closes each one." />
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map((c, i) => (
            <div key={c.cause} className="flex gap-4 rounded-2xl bg-sej-mist p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sej-ink ring-1 ring-black/5">{c.icon}</span>
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-wider text-sej-ink/40">Leak {i + 1}</div>
                <div className="text-[17px] font-semibold text-sej-ink">{c.cause}</div>
                <p className="mt-1 text-[15px] leading-relaxed text-sej-ink/65">{c.d}</p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-[14px] font-medium text-sej-green-dark ring-1 ring-sej-green/30"><CheckCircle2 size={15} />{c.fix}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- ROADMAP + CTA
export function Roadmap() {
  const phases = [
    { w: 'Weeks 1–2', t: 'Stop the leaks', items: ['Activity capture audit (email sync, Engage connector, imports)', 'Prior Outreach Guard live on ZoomInfo imports', 'Engage suppression list wired in'] },
    { w: 'Weeks 3–4', t: 'Put Agentforce in their pocket', items: ['SEJ Field Assistant on Salesforce Mobile', 'Pilot with 3 reps, starting with the quietest loggers', 'Weekly adoption check-in'] },
    { w: 'Weeks 5–6', t: 'Give leadership answers', items: ['Claude connected via integration user (read-only)', 'Monday brief + pre-send checks', 'Approved write actions after sign-off'] },
  ]
  const metrics = [
    { k: '90%+', t: 'of visits logged within 24 hours' },
    { k: '0', t: 'duplicate sends to an owned account' },
    { k: '~3 hrs', t: 'saved per rep per week on admin' },
    { k: '1 min', t: 'to answer "where do we stand?"' },
  ]
  return (
    <section id="rollout" className="bg-sej-mist py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHead eyebrow="Rollout" title="Live in six weeks, without disrupting the team" />
        <div className="grid gap-4 md:grid-cols-3">
          {phases.map((p, i) => (
            <div key={p.t} className="relative rounded-2xl bg-white p-6 ring-1 ring-black/5">
              <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-sej-ink text-[13px] font-bold text-sej-lime">{i + 1}</span><span className="text-[13px] font-semibold uppercase tracking-wider text-sej-green-dark">{p.w}</span></div>
              <div className="mt-3 font-display text-[22px] font-semibold text-sej-ink">{p.t}</div>
              <ul className="mt-3 space-y-2">{p.items.map(x => <li key={x} className="flex gap-2 text-[15px] text-sej-ink/75"><Check size={17} className="mt-0.5 shrink-0 text-sej-green" />{x}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {metrics.map(m => (
            <div key={m.t} className="rounded-2xl bg-sej-ink p-5 text-white">
              <div className="font-display text-[34px] font-semibold text-sej-lime">{m.k}</div>
              <div className="text-[14.5px] text-white/70">{m.t}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-[13px] text-sej-ink/45">Targets for the pilot. We'll baseline them in week 1.</p>
      </div>
    </section>
  )
}

export function CTA() {
  const subject = encodeURIComponent('SEJ Services: next step on Salesforce + Agentforce + Claude')
  const body = encodeURIComponent("Hi team,\n\nWe'd like to set up a working session to walk through the SEJ Field Assistant, the outreach guardrail, and connecting Claude safely.\n\nThanks!")
  return (
    <section id="next" className="relative overflow-hidden bg-sej-ink py-24 text-white">
      <div className="absolute -right-32 top-0 h-[420px] w-[420px] rounded-full bg-sej-green/25 blur-[120px]" />
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <img src={logoWhite} alt="SEJ Services" className="mx-auto h-14 w-auto" />
        <h2 className="mt-8 font-display text-[38px] font-semibold leading-tight sm:text-[50px]">Let's turn this on for SEJ.</h2>
        <p className="mx-auto mt-4 max-w-2xl text-[18px] text-white/70">Everything you just saw runs in a Salesforce org today. A 45-minute working session with your Salesforce team and Cloudblazer is all it takes to map it to your org and pick the pilot reps.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={`mailto:?subject=${subject}&body=${body}`} className="inline-flex items-center gap-2 rounded-full bg-sej-lime px-7 py-3.5 text-[16px] font-semibold text-sej-ink hover:bg-[#cde23e]">Book a working session <ArrowRight size={17} /></a>
          <a href="#claude" className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[16px] font-medium ring-1 ring-white/25 hover:bg-white/10">Replay the Claude demo</a>
        </div>
        <div className="mx-auto mt-14 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
          {[['Open pipeline in demo', money(snap.openPipeline)], ['Open deals', String(openOpps.length)], ['Key accounts protected', String(keyAccounts.length)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10"><div className="text-[12.5px] text-white/50">{k}</div><div className="font-display text-2xl font-semibold">{v}</div></div>
          ))}
        </div>
      </div>
    </section>
  )
}
