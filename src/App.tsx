import { useCallback, useEffect, useState } from 'react'
import { Mic, Sparkles } from 'lucide-react'
import logo from './assets/sej-logo.png'
import ClaudeConsole, { SCENARIOS } from './components/ClaudeConsole'
import MobileAgent from './components/MobileAgent'
import { CTA, Guardrails, Hero, Incident, Loop, Roadmap, SectionHead, Setup, WhyMissing } from './components/Sections'
import { flaggedLeads, snap } from './lib/data'

const NAV = [
  ['incident', 'The problem'], ['claude', 'Claude'], ['agentforce', 'Agentforce'], ['guardrails', 'Guardrails'], ['setup', 'Setup'], ['rollout', 'Rollout'],
]

export default function App() {
  const [claudeRun, setClaudeRun] = useState<{ id: string; n: number } | null>(null)
  const [mobileRun, setMobileRun] = useState<{ id: string; n: number } | null>(null)
  const [tour, setTour] = useState<0 | 1 | 2>(0)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener('scroll', f); return () => window.removeEventListener('scroll', f) }, [])

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const startTour = () => { setTour(1); go('claude'); setTimeout(() => setClaudeRun({ id: 'tesla', n: Date.now() }), 900) }
  const claudeDone = useCallback(() => {
    setTour(t => {
      if (t === 1) { setTimeout(() => { go('agentforce'); setTimeout(() => setMobileRun({ id: 'visit', n: Date.now() }), 900) }, 2500); return 2 }
      return t
    })
  }, [])
  const mobileDone = useCallback(() => { setTour(t => { if (t === 2) { setTimeout(() => go('guardrails'), 3000); return 0 } return t }) }, [])

  return (
    <div className="min-h-screen">
      <header className={`fixed inset-x-0 top-0 z-50 transition ${scrolled ? 'bg-white/90 shadow-sm backdrop-blur' : 'bg-transparent'}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <a href="#top" className={`rounded-lg px-2 py-1 ${scrolled ? '' : 'bg-white'}`}><img src={logo} alt="SEJ Services" className="h-8 w-auto" /></a>
          <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={`rounded-full px-3 py-1.5 text-[14px] font-medium transition ${scrolled ? 'text-sej-ink/70 hover:bg-sej-mist hover:text-sej-ink' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>{label}</a>
            ))}
          </nav>
          <a href="#next" className={`ml-auto rounded-full px-4 py-2 text-[14px] font-semibold lg:ml-0 ${scrolled ? 'bg-sej-ink text-white' : 'bg-sej-lime text-sej-ink'}`}>Next steps</a>
        </div>
      </header>
      <main id="top">
        <Hero onTour={startTour} />
        <Incident />

        <section id="claude" className="scroll-mt-16 bg-white py-24">
          <div className="mx-auto max-w-[1320px] px-6">
            <SectionHead eyebrow="Claude + Salesforce" title={<>Ask a question. Get the answer, <span className="text-[#C96442]">and see exactly how.</span></>}
              sub="This is Claude connected to SEJ's Salesforce. Pick a question and watch the right-hand panel: every query, every guardrail check, and the approval Claude needs before changing anything." />
            <div className="mb-5 flex flex-wrap justify-center gap-2">
              {SCENARIOS.map(s => (
                <button key={s.id} onClick={() => { setTour(0); setClaudeRun({ id: s.id, n: Date.now() }) }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-cl-bg px-4 py-2 text-[14px] font-medium text-cl-ink ring-1 ring-cl-line transition hover:ring-[#C96442]">
                  <Sparkles size={14} className="text-[#C96442]" />{s.chip}
                </button>
              ))}
            </div>
            <ClaudeConsole autoRun={claudeRun} onDone={claudeDone} tour={tour === 1} />
            <p className="mt-4 text-center text-[13px] text-sej-ink/50">Figures come from the SEJ demo org snapshot taken {snap.generatedAt}: {snap.leadStats.total} ZoomInfo leads, {flaggedLeads.length} flagged by the guardrail, {snap.accounts.length} accounts. The interface is a scripted replay, so it never fails mid-meeting.</p>
          </div>
        </section>

        <section id="agentforce" className="scroll-mt-16 bg-sej-mist py-24">
          <div className="mx-auto max-w-6xl px-6">
            <SectionHead eyebrow="Agentforce in your pocket" title={<>Logging a visit is now <span className="text-sej-green-dark">one sentence.</span></>}
              sub="Reps are on the road, on a site walk, between buildings. So they don't type. They tap the mic in the Salesforce app and talk. The agent finds the account, writes it up, confirms, and saves." />
            <div className="mb-8 flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] text-sej-ink/70 ring-1 ring-black/5"><Mic size={15} className="text-sej-green" />Tap <b className="text-sej-ink">Save</b> on the phone when the review card appears</div>
            </div>
            <MobileAgent autoRun={mobileRun} onDone={mobileDone} />
          </div>
        </section>

        <Loop />
        <Guardrails />
        <Setup />
        <WhyMissing />
        <Roadmap />
        <CTA />
      </main>
      <footer className="bg-[#171b17] py-8 text-center text-[13px] text-white/45">
        Prepared for SEJ Services · Demo environment with illustrative data · Salesforce, Agentforce and Claude working together
      </footer>
      {tour > 0 && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-sej-ink px-5 py-2.5 text-[14px] font-medium text-white shadow-xl ring-1 ring-white/10">
          <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-sej-lime" />
          Tour {tour}/2 · {tour === 1 ? 'Claude checks Tesla before a send' : 'A rep logs a visit by voice'}
          <button onClick={() => setTour(0)} className="ml-4 text-white/60 hover:text-white">Skip</button>
        </div>
      )}
    </div>
  )
}
