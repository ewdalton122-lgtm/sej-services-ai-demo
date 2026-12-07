import { AnimatePresence, motion } from 'framer-motion'
import {
  BatteryFull, Briefcase, CalendarDays, Check, ChevronLeft, ClipboardCheck, Mic, MoreHorizontal, Phone, Send, ShieldAlert, Signal, Sparkles, Timer, Wifi,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { displayText, sleep, transcripts, type Flow } from '../lib/data'

type Bubble =
  | { k: 'agent'; text: string; card?: { title: string; rows: [string, string][] }; after?: string; guard?: boolean; awaiting?: boolean }
  | { k: 'rep'; text: string; voice?: boolean }
  | { k: 'action'; text: string; done: boolean }

const recordStyle: Record<string, { bg: string; icon: ReactNode; label: string }> = {
  call: { bg: 'bg-[#48C3CC]', icon: <Phone size={16} />, label: 'Task · Call' },
  task: { bg: 'bg-[#3BA755]', icon: <ClipboardCheck size={16} />, label: 'Task' },
  opportunity: { bg: 'bg-[#FF5D2D]', icon: <Briefcase size={16} />, label: 'Opportunity' },
  event: { bg: 'bg-[#CB65FF]', icon: <CalendarDays size={16} />, label: 'Event' },
  shield: { bg: 'bg-[#212721]', icon: <ShieldAlert size={16} className="text-[#BFD42F]" />, label: 'Prior Outreach Guard' },
}

function Wave() {
  return (
    <div className="flex h-8 items-center gap-[3px]">
      {Array.from({ length: 22 }).map((_, i) => (
        <motion.span key={i} className="w-[3px] rounded-full bg-sf-blue"
          animate={{ height: [6, 10 + ((i * 7) % 20), 6] }} transition={{ duration: 0.6 + (i % 5) * 0.08, repeat: Infinity, ease: 'easeInOut', delay: i * 0.03 }} />
      ))}
    </div>
  )
}

export default function MobileAgent({ autoRun, onDone }: { autoRun?: { id: string; n: number } | null; onDone?: () => void }) {
  const [flowId, setFlowId] = useState(transcripts.flows[0].id)
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const [listening, setListening] = useState<string | null>(null)
  const [records, setRecords] = useState<Flow['records']>([])
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [running, setRunning] = useState(false)
  const runRef = useRef(0)
  const saveRef = useRef<(() => void) | null>(null)
  const autoRef = useRef(false)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }) }, [bubbles, listening])

  const play = useCallback(async (id: string, auto = false) => {
    const flow = transcripts.flows.find(f => f.id === id)!
    const my = ++runRef.current
    const alive = () => runRef.current === my
    autoRef.current = auto
    setFlowId(id); setBubbles([{ k: 'agent', text: transcripts.welcome }]); setRecords([]); setElapsed(null); setRunning(true)
    const t0 = performance.now()
    let waited = 0
    await sleep(700)
    for (const st of flow.steps) {
      if (!alive()) return
      if (st.role === 'rep') {
        if (st.voice) {
          const words = st.text.split(' ')
          for (let i = 1; i <= words.length; i++) { if (!alive()) return; setListening(words.slice(0, i).join(' ')); await sleep(105) }
          await sleep(500)
          setListening(null)
          setBubbles(b => [...b, { k: 'rep', text: st.text, voice: true }])
        } else {
          // waiting for the rep to tap Save on the review card (not counted in the log time)
          const w0 = performance.now()
          await new Promise<void>(res => {
            saveRef.current = res
            if (autoRef.current) setTimeout(res, 1600)
          })
          saveRef.current = null
          waited += performance.now() - w0 - 1200 // count ~1.2s for a real tap
          if (!alive()) return
          setBubbles(b => b.map(x => x.k === 'agent' && x.awaiting ? { ...x, awaiting: false } : x).concat({ k: 'rep', text: st.text }))
        }
        await sleep(400)
      } else {
        if (st.action) {
          setBubbles(b => [...b, { k: 'action', text: st.action!, done: false }])
          await sleep(st.guard ? 1300 : 1000)
          if (!alive()) return
          setBubbles(b => b.map((x, i) => i === b.length - 1 && x.k === 'action' ? { ...x, done: true } : x))
          await sleep(250)
        }
        const isFinal = flow.steps.indexOf(st) === flow.steps.length - 1
        setBubbles(b => [...b, { k: 'agent', text: displayText(st.text), card: st.card, after: st.after, guard: st.guard, awaiting: !!st.card }])
        if (isFinal) {
          for (const r of flow.records) { if (!alive()) return; await sleep(380); setRecords(rs => [...rs, r]) }
          setElapsed((performance.now() - t0 - waited) / 1000)
        }
        await sleep(600)
      }
    }
    setRunning(false)
    onDone?.()
  }, [onDone])

  useEffect(() => { if (autoRun) play(autoRun.id, true) }, [autoRun, play])
  const rootRef = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const io = new IntersectionObserver(es => {
      if (es[0].isIntersecting && !startedRef.current) { startedRef.current = true; if (runRef.current === 0) play(transcripts.flows[0].id) }
    }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [play])

  const flow = transcripts.flows.find(f => f.id === flowId)!
  return (
    <div ref={rootRef} className="grid items-start gap-8 lg:grid-cols-[auto_minmax(0,1fr)]">
      {/* phone */}
      <div className="mx-auto">
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {transcripts.flows.map(f => (
            <button key={f.id} onClick={() => play(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${flowId === f.id ? 'bg-sej-ink text-white' : 'bg-white text-sej-ink ring-1 ring-black/10 hover:ring-sej-green'}`}>{f.title}</button>
          ))}
        </div>
        <div className="relative h-[640px] w-[316px] rounded-[52px] bg-[#1b1b1d] p-[11px] shadow-[0_40px_80px_-20px_rgba(0,0,0,.45)] ring-1 ring-black/40">
          <div className="absolute left-1/2 top-[18px] z-20 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-black" />
          <div className="relative flex h-full flex-col overflow-hidden rounded-[42px] bg-sf-bg">
            {/* status bar */}
            <div className="flex h-11 shrink-0 items-end justify-between bg-white px-7 pb-1 text-[13px] font-semibold text-black">
              <span>9:41</span>
              <span className="flex items-center gap-1"><Signal size={13} /><Wifi size={13} /><BatteryFull size={17} /></span>
            </div>
            {/* app header */}
            <div className="flex h-12 shrink-0 items-center gap-2 border-b border-sf-line bg-white px-3">
              <ChevronLeft size={20} className="text-sf-blue" />
              <div className="flex flex-1 items-center justify-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#0B5CAB] to-[#9B63F8] text-white"><Sparkles size={13} /></span>
                <span className="text-[15px] font-semibold text-sf-text">Agentforce</span>
              </div>
              <MoreHorizontal size={20} className="text-sf-muted" />
            </div>
            <div className="flex h-7 shrink-0 items-center justify-center bg-[#EAF5FE] text-[11px] font-medium text-sf-blue-dark">SEJ Field Assistant · {flow.rep.split(' ')[0]}</div>
            {/* conversation */}
            <div ref={scroller} className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3 scroll-thin">
              <AnimatePresence initial={false}>
                {bubbles.map((b, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    {b.k === 'rep' && (
                      <div className="flex justify-end">
                        <div className="max-w-[82%] rounded-2xl rounded-br-md bg-sf-blue px-3 py-2 text-[13.5px] leading-snug text-white">
                          {b.voice && <div className="mb-0.5 flex items-center gap-1 text-[10.5px] font-medium text-white/75"><Mic size={10} />Voice</div>}
                          {b.text}
                        </div>
                      </div>
                    )}
                    {b.k === 'action' && (
                      <div className="flex items-center gap-1.5 pl-8 text-[11.5px] text-sf-muted">
                        {b.done ? <Check size={12} className="text-[#2E844A]" /> : <span className="h-3 w-3 animate-spin rounded-full border-2 border-sf-blue border-t-transparent" />}
                        {b.done ? 'Ran' : 'Running'} <b className="font-semibold text-sf-text">{b.text}</b>
                      </div>
                    )}
                    {b.k === 'agent' && (
                      <div className="flex gap-2">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0B5CAB] to-[#9B63F8] text-white"><Sparkles size={12} /></span>
                        <div className="min-w-0 max-w-[86%] space-y-2">
                          <div className={`rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[13.5px] leading-snug text-sf-text shadow-sm ${b.guard ? 'ring-2 ring-amber-300' : ''}`}>
                            {b.guard && <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-amber-700"><ShieldAlert size={12} />Prior outreach found</div>}
                            {b.text}
                          </div>
                          {b.card && (
                            <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-sf-line">
                              <div className="border-b border-sf-line bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-semibold text-sf-text">{b.card.title}</div>
                              <dl className="divide-y divide-sf-line">
                                {b.card.rows.map(([k, v]) => (
                                  <div key={k} className="px-3 py-1.5"><dt className="text-[10.5px] font-medium uppercase tracking-wide text-sf-muted">{k}</dt><dd className="text-[12.5px] leading-snug text-sf-text">{v}</dd></div>
                                ))}
                              </dl>
                              <div className="flex gap-2 border-t border-sf-line p-2">
                                <button disabled={!b.awaiting} className="flex-1 rounded-lg border border-sf-line py-1.5 text-[12.5px] font-semibold text-sf-blue disabled:opacity-50">Edit</button>
                                <button disabled={!b.awaiting} onClick={() => saveRef.current?.()}
                                  className={`relative flex-1 rounded-lg bg-sf-blue py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-50 ${b.awaiting ? 'animate-pulse' : ''}`}>
                                  {b.awaiting ? 'Save' : 'Saved'}
                                </button>
                              </div>
                            </div>
                          )}
                          {b.after && <div className="rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[13.5px] text-sf-text shadow-sm">{b.after}</div>}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {/* input / voice */}
            <div className="shrink-0 border-t border-sf-line bg-white px-3 pb-6 pt-2">
              {listening ? (
                <div className="space-y-1.5">
                  <div className="min-h-[38px] text-[13px] leading-snug text-sf-text">{listening}<span className="caret" /></div>
                  <div className="flex items-center gap-3"><span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-sf-blue text-white"><span className="absolute inset-0 animate-ping rounded-full bg-sf-blue/40" /><Mic size={18} /></span><Wave /></div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-full bg-sf-bg px-3.5 py-2 text-[13px] text-sf-muted">Message Agentforce…</div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sf-blue text-white"><Mic size={16} /></span>
                  <Send size={17} className="text-sf-muted" />
                </div>
              )}
            </div>
            <div className="absolute bottom-1.5 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-black/80" />
          </div>
        </div>
      </div>

      {/* what landed */}
      <div className="space-y-4 lg:pt-12">
        <div className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[13px] font-semibold uppercase tracking-wider text-sej-green-dark">What just landed in Salesforce</div>
              <div className="text-[14px] text-sej-ink/60">Created by the agent after the rep tapped Save</div>
            </div>
            {running && <span className="flex items-center gap-1.5 rounded-full bg-sej-mist px-2.5 py-1 text-[12px] font-medium text-sej-green-dark"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sej-green" />Live</span>}
          </div>
          <div className="mt-4 min-h-[190px] space-y-2.5">
            {records.length === 0 && <div className="flex h-[180px] items-center justify-center rounded-xl border border-dashed border-black/10 text-[14px] text-sej-ink/45">Records appear here as the agent saves them</div>}
            <AnimatePresence>
              {records.map((r, i) => {
                const s = recordStyle[r.icon] ?? recordStyle.task
                return (
                  <motion.div key={r.title + i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3 rounded-xl border border-black/[.07] bg-[#FAFAF9] p-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white ${s.bg}`}>{s.icon}</span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold uppercase tracking-wide text-sej-ink/45">{s.label}</div>
                      <div className="text-[14.5px] font-medium leading-snug text-sej-ink">{r.title}</div>
                      <div className="text-[13px] text-sej-ink/60">{r.meta}</div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-sej-ink p-4 text-white">
            <div className="flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wider text-white/55"><Timer size={13} />This log took</div>
            <div className="mt-1 font-display text-3xl font-semibold tabular-nums text-sej-lime">{elapsed ? `${Math.round(elapsed)} sec` : '…'}</div>
            <div className="text-[13px] text-white/60">vs ~4 min typing it in later (if it gets typed at all)</div>
          </div>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/5">
            <div className="text-[12px] font-medium uppercase tracking-wider text-sej-ink/50">Hands-free</div>
            <div className="mt-1 text-[14.5px] leading-snug text-sej-ink">Dictate from the truck. The agent finds the account, cleans up the note and asks before saving.</div>
          </div>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-black/5">
            <div className="text-[12px] font-medium uppercase tracking-wider text-sej-ink/50">Instantly useful</div>
            <div className="mt-1 text-[14.5px] leading-snug text-sej-ink">The moment it's saved, Claude's briefs and the outreach guardrail can see it.</div>
          </div>
        </div>
        <p className="text-[12.5px] text-sej-ink/50">Agent replies are verbatim from the live SEJ Field Assistant running in the SEJ demo org.</p>
      </div>
    </div>
  )
}
