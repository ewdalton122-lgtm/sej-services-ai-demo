import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUp, Check, ChevronDown, ChevronRight, Copy, Database, Download, FileText, Lock, MessageSquare, PanelLeft, Plus,
  Hash as Slack, Search, Settings2, ShieldAlert, ShieldCheck, Sparkles, SquarePen, X, Zap,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { BriefArtifact, ConflictsArtifact, LoggingArtifact, TeslaArtifact } from './Artifacts'
import {
  activitiesLast, ago, daysAgo, flaggedLeads, money, openOpps, safeLeads, sleep, snap, tesla,
} from '../lib/data'

// ---------------------------------------------------------------- scenario model
type ToolStep = { kind: 'tool'; tool: string; label: string; code: string; result: string; ms: number }
type PolicyStep = { kind: 'policy'; label: string; verdict: 'BLOCK' | 'PASS' | 'HOLD'; detail: string }
type TextStep = { kind: 'text'; text: string }
type ArtifactStep = { kind: 'artifact'; id: ArtifactId; title: string }
type ApprovalStep = { kind: 'approval'; title: string; items: { icon: 'db' | 'slack'; text: string }[]; then: Step[] }
type WriteStep = { kind: 'write'; label: string; code: string; result: string; ms: number }
type NotifyStep = { kind: 'notify'; label: string; text: string }
type Step = ToolStep | PolicyStep | TextStep | ArtifactStep | ApprovalStep | WriteStep | NotifyStep | { kind: 'think'; text: string } | { kind: 'mark'; id: string }
type ArtifactId = 'tesla' | 'conflicts' | 'brief' | 'logging'

type Scenario = { id: string; chip: string; prompt: string; chatTitle: string; steps: Step[] }

const teslaAcctId = '001…TeslaSE'
const teslaTouches = tesla.touches
const teslaPipe = tesla.opps.reduce((s, o) => s + o.amount, 0)
const conflictDomains = [...new Set(flaggedLeads.map(l => l.domain))]
const atRisk = openOpps.filter(o => snap.atRisk.includes(o.name))
const topDeal = [...openOpps].sort((a, b) => b.amount - a.amount)[0]
const quietReps = Object.entries(snap.heatmap).filter(([, w]) => w.reduce((a, b) => a + b, 0) <= 1).map(([r]) => r.split(' ')[0])
const firstTouch = teslaTouches[teslaTouches.length - 1]

export const SCENARIOS: Scenario[] = [
  {
    id: 'tesla', chip: "Who's already working Tesla?", chatTitle: 'Tesla relationship check',
    prompt: "Before Paul's Engage email goes out Thursday, is anyone at SEJ already working Tesla?",
    steps: [
      { kind: 'think', text: 'Look up the Tesla account, recent SEJ activity, open deals, and anyone from tesla.com queued in campaigns.' },
      { kind: 'tool', tool: 'search_records', label: 'Searched accounts', ms: 312,
        code: `FIND {Tesla} IN NAME FIELDS\nRETURNING Account(Id, Name, Owner.Name, Website)`,
        result: `1 account · ${tesla.account.name} · owner Ben` },
      { kind: 'tool', tool: 'query', label: 'Read activity history', ms: 428,
        code: `SELECT Subject, ActivityDate, Type, Owner.Name, Who.Name\nFROM Task / Event\nWHERE AccountId = '${teslaAcctId}'\n  AND ActivityDate = LAST_N_DAYS:90`,
        result: `${teslaTouches.length} touches · all by Ben · latest ${ago(teslaTouches[0].date)}` },
      { kind: 'tool', tool: 'query', label: 'Read open opportunities', ms: 207,
        code: `SELECT Name, StageName, Amount, NextStep\nFROM Opportunity\nWHERE AccountId = '${teslaAcctId}' AND IsClosed = false`,
        result: `${tesla.opps.length} open · ${money(teslaPipe)} · ${tesla.opps[0].stage}` },
      { kind: 'tool', tool: 'query', label: 'Checked queued campaign leads', ms: 266,
        code: `SELECT Name, Title, Owner.Name, Prior_Outreach__c\nFROM Lead\nWHERE Email_Domain__c = 'tesla.com'\n  AND LeadSource = 'ZoomInfo'`,
        result: `${tesla.leads.length} leads · owner Paul · Prior_Outreach__c = true` },
      { kind: 'policy', label: 'Prior Outreach Guard · 90-day domain rule', verdict: 'BLOCK', detail: `tesla.com has an active owner of record (Ben, ${teslaTouches.length} touches). ${tesla.leads.length} Engage recipients held.` },
      { kind: 'text', text: `**Yes. Ben is actively working Tesla, and ${tesla.leads.length} Tesla contacts are queued in Paul's Thursday send.**\n\nBen has logged ${teslaTouches.length} touches over the last ${daysAgo(firstTouch.date)} days, including a site walk, two proposal rounds and a call with Marcus Webb ${ago(teslaTouches[0].date)} ("decision expected within 3 weeks"). There are ${tesla.opps.length} open opportunities worth ${money(teslaPipe)}.\n\nOne of the queued prospects is **Marcus Webb himself**, the person Ben is negotiating with.` },
      { kind: 'artifact', id: 'tesla', title: 'Tesla relationship snapshot' },
      { kind: 'text', text: `I'd pull these ${tesla.leads.length} from Thursday's send and give Paul a heads-up so he can coordinate with Ben. Want me to do that?` },
      { kind: 'approval', title: 'Claude wants to make changes', items: [
          { icon: 'db', text: `Suppress ${tesla.leads.length} Tesla leads from Engage list "Facility Services Intro"` },
          { icon: 'slack', text: 'Send Paul a Slack note explaining why' }],
        then: [
          { kind: 'write', label: 'Updated Engage list membership', ms: 384,
            code: `PATCH CampaignMember × ${tesla.leads.length}\n  Status = 'Suppressed – Prior Outreach'\n  (Marcus Webb, Brian Cho, Elena Ruiz)`, result: `${tesla.leads.length} records updated · 200 OK` },
          { kind: 'notify', label: 'Slack → @Paul', text: `Heads up: Ben is mid-proposal with Tesla (spoke with Marcus Webb ${ago(teslaTouches[0].date)}). I pulled ${tesla.leads.length} Tesla contacts from Thursday's Facility Services Intro send. Loop in Ben before any outreach.` },
          { kind: 'text', text: `Done. The ${tesla.leads.length} Tesla contacts are out of Thursday's send and Paul has a note explaining why. Nothing else on the list changed, and both actions are recorded in the Salesforce audit trail.` },
        ] },
    ],
  },
  {
    id: 'conflicts', chip: "Check Thursday's send for conflicts", chatTitle: 'Engage pre-send check',
    prompt: "Scan Thursday's Engage send. Flag anyone at a company another rep is already working.",
    steps: [
      { kind: 'think', text: 'Pull the campaign audience, match every recipient domain to existing accounts and contacts, then apply the 90-day prior outreach rule.' },
      { kind: 'tool', tool: 'query', label: 'Loaded campaign audience', ms: 341,
        code: `SELECT Name, Company, Email_Domain__c, Owner.Name\nFROM Lead\nWHERE LeadSource = 'ZoomInfo'\n  AND Campaign = 'Facility Services Intro'`,
        result: `${snap.leadStats.total} prospects · ${new Set(snap.leads.map(l => l.domain)).size} company domains` },
      { kind: 'tool', tool: 'query', label: 'Matched domains to accounts', ms: 455,
        code: `SELECT Id, Name, Owner.Name, Website FROM Account\nWHERE Website LIKE :domains\nUNION Contact WHERE Email LIKE :domains`,
        result: `${conflictDomains.length} domains belong to active accounts` },
      { kind: 'tool', tool: 'query', label: 'Read 90-day activity', ms: 512,
        code: `SELECT AccountId, Owner.Name, MAX(ActivityDate)\nFROM Task / Event\nWHERE AccountId IN :matched\n  AND ActivityDate = LAST_N_DAYS:90\nGROUP BY AccountId, Owner.Name`,
        result: `${snap.activities.filter(a => a.rep === 'Ben Hollis').length} recent touches · owner Ben on all ${conflictDomains.length}` },
      { kind: 'policy', label: 'Prior Outreach Guard · 90-day domain rule', verdict: 'HOLD', detail: `${flaggedLeads.length} recipients held · ${safeLeads.length} cleared` },
      { kind: 'text', text: `**${flaggedLeads.length} of ${snap.leadStats.total} recipients are at companies Ben is actively working**: Tesla, Lowcountry Aerospace, Palmetto Logistics and Carolina Coastal Medical. Together those accounts carry ${money(openOpps.filter(o => o.owner === 'Ben Hollis').reduce((s, o) => s + o.amount, 0))} in open pipeline.\n\nThe other ${safeLeads.length} are clean: no SEJ contact in the last 90 days.` },
      { kind: 'artifact', id: 'conflicts', title: 'Pre-send conflict report' },
      { kind: 'approval', title: 'Claude wants to make changes', items: [
          { icon: 'db', text: `Suppress ${flaggedLeads.length} conflicting prospects from Thursday's send` },
          { icon: 'slack', text: 'Post the conflict list to #sales-carolinas for Ben and Paul' }],
        then: [
          { kind: 'write', label: 'Updated Engage list membership', ms: 402,
            code: `PATCH CampaignMember × ${flaggedLeads.length}\n  Status = 'Suppressed – Prior Outreach'`, result: `${flaggedLeads.length} records updated · 200 OK` },
          { kind: 'mark', id: 'suppressed' },
          { kind: 'notify', label: 'Slack → #sales-carolinas', text: `Pre-send check for Thursday's Facility Services Intro: ${flaggedLeads.length} prospects held because Ben is already working them (Tesla, Lowcountry Aero, Palmetto, Carolina Coastal). ${safeLeads.length} cleared to send.` },
          { kind: 'text', text: `Done. ${flaggedLeads.length} prospects are suppressed and ${safeLeads.length} are cleared for Thursday. This same check now runs automatically on every ZoomInfo import, so nobody has to remember it.` },
        ] },
    ],
  },
  {
    id: 'brief', chip: 'Give me my Monday brief', chatTitle: 'Monday pipeline brief',
    prompt: "Give me my Monday brief: pipeline, what's at risk, and what I should push on this week. Keep it short.",
    steps: [
      { kind: 'think', text: 'Summarize open pipeline by stage, recent wins, deals going quiet, and last week’s activity.' },
      { kind: 'tool', tool: 'query', label: 'Pipeline by stage', ms: 298,
        code: `SELECT StageName, COUNT(Id), SUM(Amount)\nFROM Opportunity\nWHERE IsClosed = false OR CloseDate = THIS_MONTH\nGROUP BY StageName`,
        result: `${openOpps.length} open · ${money(snap.openPipeline)}` },
      { kind: 'tool', tool: 'query', label: 'Deals going quiet', ms: 233,
        code: `SELECT Name, Owner.Name, Amount, LastActivityDate\nFROM Opportunity\nWHERE IsClosed = false\n  AND (LastActivityDate < LAST_N_DAYS:14\n       OR LastActivityDate = null)`,
        result: `${atRisk.length} deals · ${money(atRisk.reduce((s, o) => s + o.amount, 0))}` },
      { kind: 'tool', tool: 'query', label: 'Activity last 7 days', ms: 187,
        code: `SELECT COUNT(Id), Owner.Name FROM Task\nWHERE ActivityDate = LAST_N_DAYS:7\nGROUP BY Owner.Name`,
        result: `${activitiesLast(7).length} logged touches` },
      { kind: 'artifact', id: 'brief', title: 'Monday brief' },
      { kind: 'text', text: `**Three things for this week:**\n- **${topDeal.name}** (${money(topDeal.amount)}) is in ${topDeal.stage}. ${topDeal.nextStep}. It's your biggest swing.\n- **${atRisk.length} deals have gone quiet** for 14+ days, including ${atRisk[0].name}. A 10-minute check-in from each owner would fix most of them.\n- Tesla's 3-building proposal is with procurement. Ben's next step: ${(tesla.opps[0].nextStep ?? '').replace(/^./, c => c.toLowerCase())}.` },
    ],
  },
  {
    id: 'logging', chip: "Who isn't logging their visits?", chatTitle: 'Activity capture review',
    prompt: "Which reps aren't logging their visits and calls? I need to know if Salesforce is telling me the truth.",
    steps: [
      { kind: 'think', text: 'Compare logged activity per rep per week against the accounts and open deals they own.' },
      { kind: 'tool', tool: 'query', label: 'Activity by rep and week', ms: 356,
        code: `SELECT Owner.Name, WEEK_IN_YEAR(ActivityDate), COUNT(Id)\nFROM Task / Event\nWHERE ActivityDate = LAST_N_WEEKS:6\nGROUP BY Owner.Name, WEEK_IN_YEAR(ActivityDate)`,
        result: `${snap.reps.length} reps · ${snap.activities.filter(a => !a.future).length} activities` },
      { kind: 'tool', tool: 'query', label: 'Open deals by owner', ms: 211,
        code: `SELECT Owner.Name, COUNT(Id), SUM(Amount)\nFROM Opportunity WHERE IsClosed = false\nGROUP BY Owner.Name`,
        result: `${openOpps.length} open deals across ${new Set(openOpps.map(o => o.owner)).size} reps` },
      { kind: 'artifact', id: 'logging', title: 'Activity capture heatmap' },
      { kind: 'text', text: `**Not entirely.** Ben logs consistently every week. ${quietReps.join(', ')} have logged one touch or none in six weeks, yet they own open deals. The work is happening; it just isn't being captured.\n\nThat's exactly why duplicate outreach slipped through: the guardrail can only protect what's logged. Agentforce on mobile turns a 20-second voice note into a logged visit, so the data shows up without changing how reps work.` },
    ],
  },
]

export function matchScenario(text: string): string {
  const t = text.toLowerCase()
  if (/tesla|already work|who.?s working|anyone/.test(t)) return 'tesla'
  if (/engage|send|conflict|campaign|email|zoominfo|duplicate/.test(t)) return 'conflicts'
  if (/log|activity|adoption|capture|visit|truth/.test(t)) return 'logging'
  return 'brief'
}

// ---------------------------------------------------------------- UI model
type ToolRow = { id: number; label: string; tool: string; done: boolean; result?: string; write?: boolean }
type Block =
  | { t: 'text'; text: string; streaming: boolean }
  | { t: 'tools'; rows: ToolRow[]; thinking?: string }
  | { t: 'artifact'; id: ArtifactId; title: string }
  | { t: 'approval'; title: string; items: ApprovalStep['items']; state: 'pending' | 'allowed' | 'denied' }
type Msg = { role: 'user' | 'assistant'; text?: string; blocks: Block[] }
type LogKind = 'CONNECT' | 'AUTH' | 'QUERY' | 'POLICY' | 'WRITE' | 'NOTIFY' | 'RENDER' | 'AUDIT' | 'MODEL'
type LogEntry = { id: number; t: number; kind: LogKind; title: string; code?: string; result?: string; verdict?: string }

const kindStyle: Record<LogKind, string> = {
  CONNECT: 'bg-sky-400/15 text-sky-300', AUTH: 'bg-sky-400/15 text-sky-300', QUERY: 'bg-emerald-400/15 text-emerald-300',
  POLICY: 'bg-amber-400/15 text-amber-300', WRITE: 'bg-fuchsia-400/15 text-fuchsia-300', NOTIFY: 'bg-violet-400/15 text-violet-300',
  RENDER: 'bg-white/10 text-white/70', AUDIT: 'bg-white/10 text-white/70', MODEL: 'bg-orange-400/15 text-orange-300',
}

function RichText({ text, streaming }: { text: string; streaming?: boolean }) {
  const lines = text.split('\n')
  const out: ReactNode[] = []
  let list: ReactNode[] = []
  const fmt = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => p.startsWith('**') && p.endsWith('**') ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>)
  lines.forEach((l, i) => {
    if (l.startsWith('- ')) { list.push(<li key={i} className="pl-1">{fmt(l.slice(2))}</li>); return }
    if (list.length) { out.push(<ul key={'u' + i} className="my-2 list-disc space-y-1.5 pl-5">{list}</ul>); list = [] }
    if (l.trim() === '') return
    out.push(<p key={i} className="my-2">{fmt(l)}</p>)
  })
  if (list.length) out.push(<ul key="ul-end" className="my-2 list-disc space-y-1.5 pl-5">{list}</ul>)
  return <div className={`font-serif text-[16.5px] leading-[1.6] text-cl-ink ${streaming ? 'caret' : ''}`}>{out}</div>
}

function ClaudeMark({ size = 22 }: { size?: number }) {
  // simple radial spark mark (stylized, not an official logo)
  const rays = Array.from({ length: 12 })
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {rays.map((_, i) => (
        <rect key={i} x="11.1" y="2" width="1.8" height="8.2" rx=".9" fill="#C96442" transform={`rotate(${i * 30} 12 12)`} />
      ))}
    </svg>
  )
}

function ArtifactBody({ id, suppressed }: { id: ArtifactId; suppressed: boolean }) {
  if (id === 'tesla') return <TeslaArtifact />
  if (id === 'conflicts') return <ConflictsArtifact suppressed={suppressed} />
  if (id === 'brief') return <BriefArtifact />
  return <LoggingArtifact />
}

// ---------------------------------------------------------------- component
export default function ClaudeConsole({ autoRun, onDone, tour = false }: { autoRun?: { id: string; n: number } | null; onDone?: () => void; tour?: boolean }) {
  const tourRef = useRef(tour)
  tourRef.current = tour
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [log, setLog] = useState<LogEntry[]>([])
  const [composer, setComposer] = useState('')
  const [busy, setBusy] = useState(false)
  const [artifact, setArtifact] = useState<{ id: ArtifactId; title: string } | null>(null)
  const [suppressed, setSuppressed] = useState(false)
  const [title, setTitle] = useState('New chat')
  const [openTool, setOpenTool] = useState<number | null>(null)
  const runRef = useRef(0)
  const startRef = useRef(0)
  const idRef = useRef(1)
  const approvalRef = useRef<((ok: boolean) => void) | null>(null)
  const chatScroll = useRef<HTMLDivElement>(null)
  const logScroll = useRef<HTMLDivElement>(null)

  useEffect(() => { chatScroll.current?.scrollTo({ top: chatScroll.current.scrollHeight, behavior: 'smooth' }) }, [msgs])
  useEffect(() => { logScroll.current?.scrollTo({ top: logScroll.current.scrollHeight, behavior: 'smooth' }) }, [log])

  const addLog = useCallback((e: Omit<LogEntry, 'id' | 't'>) => {
    setLog(l => [...l, { ...e, id: idRef.current++, t: (performance.now() - startRef.current) / 1000 }])
  }, [])
  const patchLast = (fn: (m: Msg) => Msg) => setMsgs(ms => ms.map((m, i) => (i === ms.length - 1 ? fn(m) : m)))
  const pushBlock = (b: Block) => patchLast(m => ({ ...m, blocks: [...m.blocks, b] }))
  const patchBlock = (fn: (b: Block) => Block) => patchLast(m => ({ ...m, blocks: m.blocks.map((b, i) => (i === m.blocks.length - 1 ? fn(b) : b)) }))

  const run = useCallback(async (scenarioId: string, typed?: string) => {
    const sc = SCENARIOS.find(s => s.id === scenarioId)!
    const my = ++runRef.current
    const alive = () => runRef.current === my
    setBusy(true)
    setSuppressed(false)
    setArtifact(null)
    setTitle(sc.chatTitle)
    startRef.current = performance.now()
    setLog([])
    // type the prompt into the composer like a person would
    const prompt = typed ?? sc.prompt
    if (!typed) {
      for (let i = 1; i <= prompt.length; i += 2) { if (!alive()) return; setComposer(prompt.slice(0, i)); await sleep(12) }
      await sleep(250)
    }
    setComposer('')
    setMsgs([{ role: 'user', text: prompt, blocks: [] }, { role: 'assistant', blocks: [] }])
    addLog({ kind: 'MODEL', title: 'Prompt received · tools available: Salesforce (SEJ org), Slack' })
    await sleep(350)
    addLog({ kind: 'AUTH', title: 'Salesforce connector · OAuth 2.0 · integration user claude.integration@sej', result: 'Scopes: api, refresh_token · Permission set: Claude_ReadOnly + Claude_Approved_Writes' })

    const exec = async (steps: Step[]) => {
      for (const st of steps) {
        if (!alive()) return
        if (st.kind === 'think') {
          pushBlock({ t: 'tools', rows: [], thinking: st.text })
          await sleep(700)
        } else if (st.kind === 'tool' || st.kind === 'write') {
          const id = idRef.current++
          const label = st.label
          setMsgs(ms => {
            const m = ms[ms.length - 1]
            const last = m.blocks[m.blocks.length - 1]
            const row: ToolRow = { id, label, tool: st.kind === 'tool' ? st.tool : 'update_records', done: false, write: st.kind === 'write' }
            const blocks = last && last.t === 'tools' ? m.blocks.map((b, i) => i === m.blocks.length - 1 && b.t === 'tools' ? { ...b, rows: [...b.rows, row] } : b) : [...m.blocks, { t: 'tools' as const, rows: [row] }]
            return ms.map((x, i) => (i === ms.length - 1 ? { ...x, blocks } : x))
          })
          addLog({ kind: st.kind === 'tool' ? 'QUERY' : 'WRITE', title: `${st.kind === 'tool' ? 'salesforce.' + st.tool : 'salesforce.update_records'} · ${label}`, code: st.code })
          await sleep(st.ms + 450)
          if (!alive()) return
          setMsgs(ms => ms.map((m, i) => i !== ms.length - 1 ? m : { ...m, blocks: m.blocks.map(b => b.t === 'tools' ? { ...b, rows: b.rows.map(r => r.id === id ? { ...r, done: true, result: st.result } : r) } : b) }))
          addLog({ kind: st.kind === 'tool' ? 'QUERY' : 'WRITE', title: `${st.ms} ms · ${st.result}` })
        } else if (st.kind === 'policy') {
          await sleep(300)
          addLog({ kind: 'POLICY', title: st.label, verdict: st.verdict, result: st.detail })
          await sleep(500)
        } else if (st.kind === 'text') {
          pushBlock({ t: 'text', text: '', streaming: true })
          const words = st.text.split(/(\s+)/)
          let acc = ''
          for (let i = 0; i < words.length; i++) {
            if (!alive()) return
            acc += words[i]
            if (i % 3 === 0 || i === words.length - 1) { const a = acc; patchBlock(b => b.t === 'text' ? { ...b, text: a } : b); await sleep(28) }
          }
          patchBlock(b => b.t === 'text' ? { ...b, streaming: false } : b)
          await sleep(250)
        } else if (st.kind === 'artifact') {
          addLog({ kind: 'RENDER', title: `Artifact rendered · ${st.title}`, result: 'Built from the query results above; no data copied out of Salesforce' })
          pushBlock({ t: 'artifact', id: st.id, title: st.title })
          setArtifact({ id: st.id, title: st.title })
          await sleep(900)
        } else if (st.kind === 'approval') {
          pushBlock({ t: 'approval', title: st.title, items: st.items, state: 'pending' })
          addLog({ kind: 'POLICY', title: 'Write requested · human approval required', verdict: 'WAIT', result: 'Claude can read freely; every write needs a click from the user' })
          const ok = await new Promise<boolean>(res => { approvalRef.current = res; if (tourRef.current) setTimeout(() => res(true), 2200) })
          approvalRef.current = null
          if (!alive()) return
          setMsgs(ms => ms.map((m, i) => i !== ms.length - 1 ? m : { ...m, blocks: m.blocks.map(b => b.t === 'approval' && b.state === 'pending' ? { ...b, state: ok ? 'allowed' : 'denied' } : b) }))
          if (ok) {
            addLog({ kind: 'AUDIT', title: 'Approved by user · Allow once', result: 'Recorded in Salesforce Setup Audit Trail + connector log' })
            await exec(st.then)
          } else {
            addLog({ kind: 'AUDIT', title: 'Denied by user · no changes made' })
            pushBlock({ t: 'text', text: '', streaming: true })
            patchBlock(b => b.t === 'text' ? { ...b, text: "No problem. I haven't changed anything. The report stays here if you want to share it with the team.", streaming: false } : b)
          }
        } else if (st.kind === 'notify') {
          addLog({ kind: 'NOTIFY', title: `slack.post_message · ${st.label}`, result: st.text })
          await sleep(500)
        } else if (st.kind === 'mark') {
          if (st.id === 'suppressed') setSuppressed(true)
        }
      }
    }
    await exec(sc.steps)
    if (!alive()) return
    addLog({ kind: 'AUDIT', title: 'Turn complete', result: `${((performance.now() - startRef.current) / 1000).toFixed(1)} s end-to-end` })
    setBusy(false)
    onDone?.()
  }, [addLog, onDone])

  useEffect(() => { if (autoRun) run(autoRun.id) }, [autoRun, run])

  const approve = (ok: boolean) => approvalRef.current?.(ok)
  const submit = () => { if (!composer.trim() || busy) return; const t = composer.trim(); run(matchScenario(t), t) }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* ---------------- Claude window */}
      <div className="overflow-hidden rounded-2xl bg-cl-bg shadow-[0_30px_80px_-20px_rgba(0,0,0,.35)] ring-1 ring-black/10">
        <div className="flex h-9 items-center gap-2 border-b border-cl-line bg-[#EBE9E1] px-3">
          <span className="h-3 w-3 rounded-full bg-[#FF5F57]" /><span className="h-3 w-3 rounded-full bg-[#FEBC2E]" /><span className="h-3 w-3 rounded-full bg-[#28C840]" />
          <div className="mx-auto flex items-center gap-1.5 rounded-md bg-white/70 px-3 py-0.5 text-[12px] text-cl-muted"><Lock size={11} /> claude.ai/chat</div>
          <div className="w-12" />
        </div>
        <div className="flex h-[640px]">
          {/* sidebar */}
          <aside className={`hidden w-[214px] shrink-0 flex-col border-r border-cl-line bg-cl-side ${artifact ? '' : 'md:flex'}`}>
            <div className="flex items-center justify-between px-3 py-3">
              <span className="font-serif text-[19px] font-medium tracking-tight text-cl-ink">Claude</span>
              <PanelLeft size={17} className="text-cl-muted" />
            </div>
            <button className="mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[14px] font-medium text-cl-accent hover:bg-black/5"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-cl-accent text-white"><Plus size={14} /></span>New chat</button>
            <div className="mt-1 space-y-0.5 px-2 text-[14px] text-cl-ink/80">
              <div className="flex items-center gap-2 rounded-lg px-2 py-1.5"><MessageSquare size={15} /> Chats</div>
              <div className="flex items-center gap-2 rounded-lg px-2 py-1.5"><FileText size={15} /> Projects</div>
              <div className="flex items-center gap-2 rounded-lg px-2 py-1.5"><Sparkles size={15} /> Artifacts</div>
            </div>
            <div className="mt-4 px-4 text-[12px] font-medium text-cl-muted">Recents</div>
            <div className="mt-1 space-y-0.5 overflow-y-auto px-2 text-[13.5px] scroll-thin">
              {[title !== 'New chat' ? title : null, 'Q4 SC/GA territory plan', 'Tesla proposal v2 review', 'Engage list cleanup', 'Weekly forecast notes'].filter(Boolean).map((t, i) => (
                <div key={i} className={`truncate rounded-lg px-2 py-1.5 ${i === 0 && title !== 'New chat' ? 'bg-black/[.06] font-medium text-cl-ink' : 'text-cl-ink/75'}`}>{t}</div>
              ))}
            </div>
            <div className="mt-auto flex items-center gap-2 border-t border-cl-line px-3 py-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sej-ink text-[12px] font-semibold text-sej-lime">SL</div>
              <div className="leading-tight"><div className="text-[13px] font-medium text-cl-ink">SEJ Leadership</div><div className="text-[12px] text-cl-muted">Team plan</div></div>
            </div>
          </aside>
          {/* main */}
          <div className="flex min-w-0 flex-1">
            <div className={`flex min-w-0 flex-col ${artifact ? 'hidden lg:flex lg:w-[46%]' : 'w-full'}`}>
              <div className="flex h-12 shrink-0 items-center justify-between px-4">
                <button className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[14px] font-medium text-cl-ink hover:bg-black/5">{title}<ChevronDown size={14} className="text-cl-muted" /></button>
                <SquarePen size={17} className="text-cl-muted" />
              </div>
              <div ref={chatScroll} className="flex-1 overflow-y-auto px-4 pb-4 scroll-thin">
                {msgs.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <ClaudeMark size={34} />
                    <h3 className="mt-3 font-serif text-[28px] text-cl-ink">Good morning. What can I find for you?</h3>
                    <p className="mt-1 text-[14px] text-cl-muted">Connected to SEJ Services' Salesforce · read-only by default</p>
                  </div>
                ) : (
                  <div className="mx-auto max-w-[680px] space-y-5 pt-2">
                    {msgs.map((m, i) => m.role === 'user' ? (
                      <div key={i} className="flex justify-end"><div className="max-w-[85%] rounded-2xl bg-cl-user px-4 py-2.5 text-[15px] text-cl-ink">{m.text}</div></div>
                    ) : (
                      <div key={i} className="flex gap-3">
                        <div className="mt-1 shrink-0"><ClaudeMark /></div>
                        <div className="min-w-0 flex-1">
                          {m.blocks.map((b, j) => {
                            if (b.t === 'text') return <RichText key={j} text={b.text} streaming={b.streaming} />
                            if (b.t === 'tools') return (
                              <div key={j} className="my-2 rounded-xl border border-cl-line bg-white/60">
                                {b.thinking && <div className="flex items-center gap-2 px-3 py-2 text-[13px] italic text-cl-muted"><Sparkles size={13} className="text-cl-accent" />{b.thinking}</div>}
                                {b.rows.map(r => (
                                  <div key={r.id} className="border-t border-cl-line first:border-t-0">
                                    <button onClick={() => setOpenTool(openTool === r.id ? null : r.id)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px]">
                                      {r.done ? <Check size={14} className="text-emerald-600" /> : <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cl-accent border-t-transparent" />}
                                      <span className={`flex h-5 w-5 items-center justify-center rounded ${r.write ? 'bg-fuchsia-100 text-fuchsia-700' : 'bg-sky-100 text-sky-700'}`}><Database size={12} /></span>
                                      <span className="text-cl-ink">{r.label}</span>
                                      <span className="ml-auto truncate text-[12px] text-cl-muted">{r.done ? r.result : `Salesforce · ${r.tool}`}</span>
                                      <ChevronRight size={13} className={`shrink-0 text-cl-muted transition ${openTool === r.id ? 'rotate-90' : ''}`} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )
                            if (b.t === 'artifact') return (
                              <button key={j} onClick={() => setArtifact({ id: b.id, title: b.title })} className="my-2 flex w-full items-center gap-3 rounded-xl border border-cl-line bg-white px-3 py-2.5 text-left hover:border-cl-accent/50">
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cl-side"><FileText size={17} className="text-cl-accent" /></span>
                                <span><span className="block text-[14px] font-medium text-cl-ink">{b.title}</span><span className="text-[12px] text-cl-muted">Interactive artifact · click to open</span></span>
                              </button>
                            )
                            return (
                              <div key={j} className={`my-3 rounded-xl border p-3 ${b.state === 'pending' ? 'border-cl-accent/40 bg-white shadow-sm' : 'border-cl-line bg-white/60'}`}>
                                <div className="flex items-center gap-2 text-[14px] font-semibold text-cl-ink"><ShieldAlert size={16} className="text-cl-accent" />{b.title}</div>
                                <ul className="mt-2 space-y-1.5">
                                  {b.items.map((it, k) => (
                                    <li key={k} className="flex items-center gap-2 text-[13.5px] text-cl-ink">
                                      <span className={`flex h-6 w-6 items-center justify-center rounded-md ${it.icon === 'slack' ? 'bg-violet-100 text-violet-700' : 'bg-fuchsia-100 text-fuchsia-700'}`}>{it.icon === 'slack' ? <Slack size={13} /> : <Database size={13} />}</span>
                                      {it.text}
                                    </li>
                                  ))}
                                </ul>
                                {b.state === 'pending' ? (
                                  <div className="mt-3 flex gap-2">
                                    <button onClick={() => approve(true)} className="rounded-lg bg-cl-ink px-3.5 py-1.5 text-[13px] font-medium text-white hover:bg-black">Allow once</button>
                                    <button onClick={() => approve(false)} className="rounded-lg border border-cl-line bg-white px-3.5 py-1.5 text-[13px] font-medium text-cl-ink hover:bg-cl-side">Deny</button>
                                    <span className="ml-auto self-center text-[12px] text-cl-muted">Writes always need your OK</span>
                                  </div>
                                ) : (
                                  <div className={`mt-2 text-[12.5px] font-medium ${b.state === 'allowed' ? 'text-emerald-700' : 'text-cl-muted'}`}>{b.state === 'allowed' ? '✓ Allowed once by you' : 'Denied, no changes made'}</div>
                                )}
                              </div>
                            )
                          })}
                          {busy && i === msgs.length - 1 && m.blocks.length === 0 && <div className="flex gap-1 pt-2">{[0, 1, 2].map(d => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-cl-accent" style={{ animationDelay: `${d * 120}ms` }} />)}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* composer */}
              <div className="shrink-0 px-4 pb-4">
                <div className="mx-auto max-w-[680px] rounded-2xl border border-cl-line bg-white p-2.5 shadow-[0_2px_10px_rgba(0,0,0,.04)]">
                  <textarea value={composer} onChange={e => setComposer(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
                    rows={2} placeholder="Ask about SEJ's pipeline, accounts or campaigns…" className="w-full resize-none bg-transparent px-1.5 text-[15px] text-cl-ink outline-none placeholder:text-cl-muted/70" />
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cl-line text-cl-muted"><Plus size={16} /></span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cl-line text-cl-muted"><Settings2 size={15} /></span>
                    <span className="flex items-center gap-1.5 rounded-lg border border-cl-line px-2 py-1 text-[12.5px] text-cl-ink"><span className="h-2 w-2 rounded-full bg-emerald-500" />Salesforce</span>
                    <span className="hidden items-center gap-1.5 rounded-lg border border-cl-line px-2 py-1 text-[12.5px] text-cl-ink sm:flex"><Slack size={12} />Slack</span>
                    <span className="ml-auto hidden items-center gap-1 text-[12.5px] text-cl-muted sm:flex">Claude <ChevronDown size={12} /></span>
                    <button onClick={submit} disabled={busy || !composer.trim()} className="flex h-8 w-8 items-center justify-center rounded-lg bg-cl-accent text-white disabled:opacity-40"><ArrowUp size={16} /></button>
                  </div>
                </div>
              </div>
            </div>
            {/* artifact pane */}
            <AnimatePresence>
              {artifact && (
                <motion.div key={artifact.id} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                  className="flex min-w-0 flex-1 flex-col border-l border-cl-line bg-[#FBFAF7]">
                  <div className="flex h-12 shrink-0 items-center gap-2 border-b border-cl-line px-4">
                    <FileText size={15} className="text-cl-accent" />
                    <span className="truncate text-[14px] font-medium text-cl-ink">{artifact.title}</span>
                    <div className="ml-auto flex items-center gap-1 text-cl-muted">
                      <span className="rounded-md p-1.5 hover:bg-black/5"><Copy size={15} /></span>
                      <span className="rounded-md p-1.5 hover:bg-black/5"><Download size={15} /></span>
                      <button onClick={() => setArtifact(null)} className="rounded-md p-1.5 hover:bg-black/5"><X size={16} /></button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 scroll-thin"><ArtifactBody id={artifact.id} suppressed={suppressed} /></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ---------------- Behind the scenes */}
      <div className="flex h-[676px] flex-col overflow-hidden rounded-2xl bg-[#0F1410] text-white ring-1 ring-white/10">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <div className="flex items-center gap-2 font-display text-[16px] font-semibold"><Zap size={15} className="text-sej-lime" />Behind the scenes</div>
            <div className="text-[12px] text-white/50">What Claude is actually doing in Salesforce</div>
          </div>
          <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${busy ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/10 text-white/60'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${busy ? 'animate-pulse bg-emerald-400' : 'bg-white/40'}`} />{busy ? 'LIVE' : 'IDLE'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 border-b border-white/10 p-3 text-[12px]">
          <div className="rounded-lg bg-white/5 p-2"><div className="text-white/45">Connected org</div><div className="font-medium">SEJ Services · Production</div></div>
          <div className="rounded-lg bg-white/5 p-2"><div className="text-white/45">Runs as</div><div className="font-medium">claude.integration@sej</div></div>
          <div className="col-span-2 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-emerald-300"><ShieldCheck size={11} />Read: Accounts, Leads, Opps, Activities</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-300"><Lock size={11} />Writes need approval</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-white/70"><Search size={11} />Field-level security enforced</span>
          </div>
        </div>
        <div ref={logScroll} className="flex-1 space-y-2 overflow-y-auto p-3 font-mono text-[12px] scroll-dark">
          {log.length === 0 && <div className="mt-10 text-center font-sans text-[13px] text-white/45">Pick a question on the left.<br />Every connector call, query and guardrail check will stream here.</div>}
          <AnimatePresence initial={false}>
            {log.map(e => (
              <motion.div key={e.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-white/[.07] bg-white/[.03] p-2">
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-white/35">+{e.t.toFixed(2)}s</span>
                  <span className={`rounded px-1.5 py-px text-[10.5px] font-semibold ${kindStyle[e.kind]}`}>{e.kind}</span>
                  {e.verdict && <span className={`rounded px-1.5 py-px text-[10.5px] font-bold ${e.verdict === 'PASS' ? 'bg-emerald-500 text-black' : e.verdict === 'WAIT' ? 'bg-white/80 text-black' : 'bg-amber-400 text-black'}`}>{e.verdict}</span>}
                </div>
                <div className="mt-1 font-sans text-[12.5px] text-white/85">{e.title}</div>
                {e.code && <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap rounded-md bg-black/40 p-2 text-[11.5px] leading-relaxed text-emerald-200/90">{e.code}</pre>}
                {e.result && <div className="mt-1 font-sans text-[12px] text-white/55">{e.result}</div>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
