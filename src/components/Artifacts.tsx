import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, CalendarDays, CheckCircle2, Mail, Phone, ShieldCheck, TrendingUp, Users } from 'lucide-react'
import { activitiesLast, ago, displayText, first, flaggedLeads, money, openOpps, repTotals, safeLeads, shortDate, snap, tesla, wonOpps } from '../lib/data'

const kindIcon = (k: string) =>
  k === 'Call' ? <Phone size={13} /> : k === 'Email' ? <Mail size={13} /> : <CalendarDays size={13} />

function Kpi({ label, value, sub, tone = 'ink' }: { label: string; value: string; sub?: string; tone?: 'ink' | 'warn' | 'good' }) {
  const color = tone === 'warn' ? 'text-amber-700' : tone === 'good' ? 'text-emerald-700' : 'text-cl-ink'
  return (
    <div className="rounded-xl border border-cl-line bg-white p-3">
      <div className="text-[12px] font-medium uppercase tracking-wide text-cl-muted">{label}</div>
      <div className={`mt-1 font-display text-[22px] font-semibold leading-tight tabular-nums ${color}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-cl-muted">{sub}</div>}
    </div>
  )
}

export function TeslaArtifact() {
  const touches = tesla.touches
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-wider text-cl-accent">Relationship snapshot</div>
          <h3 className="font-display text-xl font-semibold text-cl-ink">{tesla.account.name}</h3>
          <p className="text-sm text-cl-muted">{tesla.account.city} · Owner of record <b className="text-cl-ink">{first(tesla.account.owner)}</b></p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[12px] font-semibold text-red-700 ring-1 ring-red-200">
          <AlertTriangle size={13} /> Active pursuit
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Kpi label="Touches (90d)" value={String(touches.length)} sub={`last ${ago(touches[0].date)}`} />
        <Kpi label="Open pipeline" value={money(tesla.opps.reduce((s, o) => s + o.amount, 0))} sub={`${tesla.opps.length} opportunities`} />
        <Kpi label="Queued in Engage" value={String(tesla.leads.length)} sub="ZoomInfo leads (Paul)" tone="warn" />
      </div>
      <div>
        <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-cl-muted">Ben's activity timeline</div>
        <ol className="relative ml-2 border-l border-cl-line">
          {touches.map((t, i) => (
            <li key={i} className="mb-2.5 ml-4">
              <span className="absolute -left-[9px] mt-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-cl-accent ring-1 ring-cl-line">{kindIcon(t.kind)}</span>
              <div className="text-[13px] text-cl-ink"><span className="font-medium">{displayText(t.subject)}</span></div>
              <div className="text-[12px] text-cl-muted">{shortDate(t.date)} · {t.kind}{t.who ? ` · ${t.who}` : ''}</div>
            </li>
          ))}
        </ol>
      </div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
        <div className="text-[12px] font-semibold uppercase tracking-wide text-amber-800">Conflict: queued for Thursday's Engage send</div>
        <ul className="mt-1.5 space-y-1">
          {tesla.leads.map(l => (
            <li key={l.name} className="flex items-center justify-between text-[13px]">
              <span><b>{l.name}</b> · {l.title}</span>
              <span className="text-amber-800">{l.name === 'Marcus Webb' ? 'Same person Ben spoke to ' + ago(touches[0].date) : 'tesla.com'}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function ConflictsArtifact({ suppressed }: { suppressed: boolean }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-[12px] font-semibold uppercase tracking-wider text-cl-accent">Pre-send guardrail check</div>
        <h3 className="font-display text-xl font-semibold text-cl-ink">Engage · "Facility Services Intro" · Thursday</h3>
        <p className="text-sm text-cl-muted">ZoomInfo import · {snap.leadStats.total} prospects · rule: any SEJ touch on the same company domain in the last 90 days</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Kpi label="Prospects" value={String(snap.leadStats.total)} />
        <Kpi label="Conflicts" value={String(flaggedLeads.length)} sub={`${new Set(flaggedLeads.map(l => l.domain)).size} key accounts`} tone="warn" />
        <Kpi label="Safe to send" value={String(safeLeads.length)} tone="good" />
      </div>
      <div className="overflow-hidden rounded-xl border border-cl-line bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-cl-side text-[12px] uppercase tracking-wide text-cl-muted">
            <tr><th className="px-3 py-2">Prospect</th><th className="px-3 py-2">Company</th><th className="px-3 py-2">Owner of record</th><th className="px-3 py-2">Last SEJ touch</th><th className="px-3 py-2">Status</th></tr>
          </thead>
          <tbody>
            {flaggedLeads.map(l => (
              <tr key={l.name + l.company} className="border-t border-cl-line">
                <td className="px-3 py-2 font-medium text-cl-ink">{l.name}<div className="text-[12px] font-normal text-cl-muted">{l.title}</div></td>
                <td className="px-3 py-2">{l.company}</td>
                <td className="px-3 py-2">{first(l.flagOwner)}</td>
                <td className="px-3 py-2 tabular-nums">{shortDate(l.flagDate)} <span className="text-cl-muted">({l.flagDate ? ago(l.flagDate) : ''})</span></td>
                <td className="px-3 py-2">
                  {suppressed
                    ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] font-semibold text-emerald-700"><ShieldCheck size={12} /> Suppressed</span>
                    : <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-800"><AlertTriangle size={12} /> Hold</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const stageColors = ['#C9C6BB', '#A9B99A', '#7FA968', '#5FA845', '#2F6B22']

export function BriefArtifact() {
  const last7 = activitiesLast(7)
  const top = [...openOpps].sort((a, b) => b.amount - a.amount).slice(0, 5)
  const risky = openOpps.filter(o => snap.atRisk.includes(o.name))
  const data = snap.pipelineByStage.map(s => ({ ...s, label: s.stage.replace('/Quote', ''), k: Math.round(s.amount / 1000) }))
  return (
    <div className="space-y-4">
      <div>
        <div className="text-[12px] font-semibold uppercase tracking-wider text-cl-accent">Monday brief · week of {snap.weeks[snap.weeks.length - 1]}</div>
        <h3 className="font-display text-xl font-semibold text-cl-ink">Where SEJ stands in 30 seconds</h3>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Kpi label="Open pipeline" value={money(snap.openPipeline)} sub={`${openOpps.length} deals`} />
        <Kpi label="Closed won" value={money(snap.wonThisMonth)} sub={`${wonOpps.length} renewals/wins`} tone="good" />
        <Kpi label="At risk" value={String(risky.length)} sub="no touch in 14+ days" tone="warn" />
        <Kpi label="Logged · 7 days" value={String(last7.length)} sub="calls, visits, emails" />
      </div>
      <div className="rounded-xl border border-cl-line bg-white p-3">
        <div className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-cl-muted"><TrendingUp size={13} /> Pipeline by stage ($K)</div>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEE" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B6A63' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6B6A63' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [`$${v}K`, 'Amount']} cursor={{ fill: 'rgba(0,0,0,.04)' }} />
              <Bar dataKey="k" radius={[6, 6, 0, 0]}>
                {data.map((_, i) => <Cell key={i} fill={stageColors[i % stageColors.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-cl-line bg-white p-3">
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-cl-muted">Top open deals</div>
          <ul className="space-y-1.5">
            {top.map(o => (
              <li key={o.name} className="flex items-center justify-between gap-2 text-[13px]">
                <span className="truncate"><b className="font-medium">{o.name}</b><span className="text-cl-muted"> · {o.stage}</span></span>
                <span className="tabular-nums font-semibold">{money(o.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-amber-800">Needs attention</div>
          <ul className="space-y-1.5">
            {risky.map(o => (
              <li key={o.name} className="text-[13px]">
                <b className="font-medium">{o.name}</b>
                <div className="text-[12px] text-amber-900/80">{first(o.owner)} · {o.daysSinceTouch == null ? 'never touched' : `last touch ${o.daysSinceTouch} days ago`} · {money(o.amount)}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export function LoggingArtifact() {
  const max = Math.max(...Object.values(snap.heatmap).flat(), 1)
  const totals = [...repTotals].sort((a, b) => b.total - a.total)
  const quiet = totals.filter(t => t.total <= 1)
  return (
    <div className="space-y-4">
      <div>
        <div className="text-[12px] font-semibold uppercase tracking-wider text-cl-accent">Activity capture · last 6 weeks</div>
        <h3 className="font-display text-xl font-semibold text-cl-ink">Who is (and isn't) logging customer touches</h3>
        <p className="text-sm text-cl-muted">Calls, visits, meetings and emails logged in Salesforce, by rep and week</p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-cl-line bg-white p-3">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-[12px] text-cl-muted">
              <th className="pb-2 text-left font-medium">Rep</th>
              {snap.weeks.map(w => <th key={w} className="pb-2 font-medium">{w}</th>)}
              <th className="pb-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {snap.reps.map(r => {
              const row = snap.heatmap[r] ?? []
              const total = row.reduce((a, b) => a + b, 0)
              return (
                <tr key={r}>
                  <td className="py-1 pr-2 font-medium">{first(r)}</td>
                  {row.map((v, i) => (
                    <td key={i} className="p-0.5">
                      <div className="flex h-8 items-center justify-center rounded-md text-[12px] font-semibold tabular-nums"
                        style={{ background: v === 0 ? '#F3F1EA' : `rgba(95,168,69,${0.25 + 0.75 * (v / max)})`, color: v / max > 0.5 ? '#fff' : '#3d4a36' }}>
                        {v || ''}
                      </div>
                    </td>
                  ))}
                  <td className={`py-1 pl-2 text-right font-semibold tabular-nums ${total <= 1 ? 'text-red-700' : ''}`}>{total}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex gap-2 rounded-xl border border-cl-line bg-white p-3 text-[13px]">
          <Users size={16} className="mt-0.5 shrink-0 text-cl-accent" />
          <div><b>{quiet.map(q => first(q.rep)).join(', ')}</b> logged {quiet.reduce((s, q) => s + q.total, 0)} touches in 6 weeks combined. Their accounts still have open deals, so the activity almost certainly happened and just never made it into Salesforce.</div>
        </div>
        <div className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[13px]">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-700" />
          <div>Recommendation: roll out the <b>Agentforce Field Assistant</b> on mobile to these reps first. A spoken recap after each visit takes about 20 seconds, and the agent logs it for them.</div>
        </div>
      </div>
    </div>
  )
}
