import snapshotRaw from '../data/snapshot.json'
import transcriptsRaw from '../data/agent_transcripts.json'

export type Activity = {
  date: string
  rep: string
  kind: 'Call' | 'Email' | 'Visit' | 'Meeting'
  subject: string
  who: string | null
  account: string | null
  viaAgent?: boolean
  future?: boolean
}
export type Opp = {
  name: string; account: string; stage: string; amount: number; close: string; owner: string
  nextStep: string | null; lastActivity: string | null; closed: boolean; won: boolean; daysSinceTouch: number | null
}
export type LeadRow = {
  name: string; title: string; company: string; domain: string; city: string; owner: string
  flagged: boolean; flagOwner: string | null; flagDate: string | null; flagSummary: string | null
}
export type Account = { name: string; industry: string; city: string; owner: string; type: string; priorOutreach: boolean; lastTouch: string | null }

type Snapshot = {
  generatedAt: string
  reps: string[]
  weeks: string[]
  heatmap: Record<string, number[]>
  accounts: Account[]
  opportunities: Opp[]
  pipelineByStage: { stage: string; count: number; amount: number }[]
  openPipeline: number
  wonThisMonth: number
  atRisk: string[]
  activities: Activity[]
  teslaTimeline: Activity[]
  leads: LeadRow[]
  leadStats: { total: number; flagged: number }
}

export const snap = snapshotRaw as unknown as Snapshot

export type FlowStep = {
  role: 'rep' | 'agent'
  text: string
  voice?: boolean
  action?: string
  guard?: boolean
  card?: { title: string; rows: [string, string][] }
  after?: string
}
export type Flow = {
  id: string; title: string; rep: string; steps: FlowStep[]
  records: { type: string; icon: string; title: string; meta: string }[]
}
export const transcripts = transcriptsRaw as unknown as { source: string; welcome: string; flows: Flow[] }

/** SEJ staff are shown by first name only on this public page. */
export const first = (full?: string | null) => (full ? full.split(' ')[0] : '')
export const displayText = (s?: string | null) =>
  (s ?? '').replace(/Ben Hollis/g, 'Ben').replace(/Paul Morrison/g, 'Paul').replace(/Eric Dalton/g, 'Ben')

export const money = (n: number, compact = true) =>
  compact
    ? n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M` : `$${Math.round(n / 1000)}K`
    : n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export const shortDate = (iso?: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00' : ''))
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
export const daysAgo = (iso: string) => {
  const today = new Date(snap.generatedAt + 'T12:00:00')
  const d = new Date(iso + 'T12:00:00')
  return Math.round((today.getTime() - d.getTime()) / 86400000)
}
export const ago = (iso: string) => {
  const n = daysAgo(iso)
  if (n <= 0) return 'today'
  if (n === 1) return 'yesterday'
  return `${n} days ago`
}

// ---- derived facts used across the page (no hand-typed numbers)
export const tesla = {
  account: snap.accounts.find(a => a.name.startsWith('Tesla'))!,
  touches: snap.teslaTimeline.filter(a => !a.future && !a.viaAgent),
  opps: snap.opportunities.filter(o => o.account.startsWith('Tesla')),
  leads: snap.leads.filter(l => l.domain === 'tesla.com'),
}
export const flaggedLeads = snap.leads.filter(l => l.flagged)
export const safeLeads = snap.leads.filter(l => !l.flagged)
export const openOpps = snap.opportunities.filter(o => !o.closed)
export const wonOpps = snap.opportunities.filter(o => o.won)
export const activitiesLast = (days: number) => snap.activities.filter(a => !a.future && daysAgo(a.date) < days)
export const repTotals = snap.reps.map(r => ({ rep: r, total: (snap.heatmap[r] ?? []).reduce((a, b) => a + b, 0) }))
export const keyAccounts = snap.accounts.filter(a => a.owner === 'Ben Hollis')

/** Client-side mirror of the Salesforce Prior Outreach Guard, run against the snapshot. */
export function checkOutreach(input: string) {
  const q = input.trim().toLowerCase()
  if (!q) return null
  const domainFromInput = q.includes('@') ? q.split('@')[1] : q.includes('.') && !q.includes(' ') ? q.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] : null
  const accountByDomain: Record<string, string> = {}
  for (const l of snap.leads) accountByDomain[l.domain] = l.company
  const acctMatch = snap.accounts.find(a =>
    (domainFromInput && a.name && domainForAccount(a.name) === domainFromInput) || a.name.toLowerCase().includes(q))
  const leadMatch = snap.leads.find(l => (domainFromInput && l.domain === domainFromInput) || l.company.toLowerCase().includes(q))
  const company = acctMatch?.name ?? leadMatch?.company ?? null
  if (!company) return { company: input, domain: domainFromInput, touches: [] as Activity[], owner: null as string | null, safe: true, unknown: true }
  const touches = snap.activities.filter(a => !a.future && a.account && (a.account === acctMatch?.name) && daysAgo(a.date) <= 90)
  const owner = touches[0]?.rep ?? (acctMatch?.priorOutreach ? acctMatch.owner : null)
  return { company, domain: domainFromInput ?? (acctMatch ? domainForAccount(acctMatch.name) : leadMatch?.domain ?? null), touches, owner, safe: touches.length === 0, unknown: false }
}

const ACCOUNT_DOMAINS: Record<string, string> = {
  'Tesla': 'tesla.com', 'Lowcountry Aerospace': 'lowcountryaero.com', 'Palmetto Logistics': 'palmettologistics.com',
  'Carolina Coastal Medical': 'carolinacoastalmed.org', 'Trident Distribution': 'tridentdistribution.com',
  'Berkeley County Schools': 'berkeleyschools-demo.org', 'Summerville Manufacturing': 'summervillemfg.com',
  'Coastal Office Park': 'coastalofficepark.com', 'Mt. Pleasant Community Church': 'mpcommunitychurch.org', 'Peach State Cold': 'peachstatecold.com',
}
export function domainForAccount(name: string) {
  const k = Object.keys(ACCOUNT_DOMAINS).find(k => name.startsWith(k))
  return k ? ACCOUNT_DOMAINS[k] : null
}

export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
