import {
  ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, CircleHelp,
  Cpu, Files, FileText, Search, ShieldCheck, Sparkles,
} from 'lucide-react'
import { useState } from 'react'

const tools = [
  { route: 'sources', title: 'Add source documents', detail: 'Bring in text PDFs or paste the notes from your kickoff.', icon: Files },
  { route: 'evidence', title: 'Find supporting evidence', detail: 'Search your documents and jump to the original passages.', icon: Search },
  { route: 'review', title: 'Review and export a brief', detail: 'Check citations, resolve open dates, and download Markdown.', icon: FileText },
]

export function Overview() {
  return (
    <section className="workspace overview-page" aria-labelledby="overview-heading">
      <div className="welcome-hero">
        <img className="hero-art" src={import.meta.env.BASE_URL + 'art/brief-cover.webp'} alt="" fetchPriority="high" />
        <div className="hero-content">
          <h1 id="overview-heading" tabIndex={-1}>From sources to<br className="hero-break" /> a reviewed brief.</h1>
          <p>Bring together PDFs and notes, find the passages that matter, and review a draft with citations you can open.</p>
          <div className="hero-actions">
            <a className="button hero-primary" href="#/workspace/sources">Start a brief <ArrowRight size={17} aria-hidden="true" /></a>
            <a className="button hero-secondary" href="#/example">Explore example <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </div>

      <section className="quick-start" aria-labelledby="quick-start-heading">
        <div className="section-heading">
          <div>
            <h2 id="quick-start-heading">Your workflow</h2>
            <p>Start with sources or jump back into your work.</p>
          </div>
          <a className="guide-link" href="#/guide"><BookOpen size={16} aria-hidden="true" /> Take the quick guide <ArrowRight size={15} aria-hidden="true" /></a>
        </div>
        <div className="workflow-cards">
          {tools.map(({ route, title, detail, icon: Icon }) => (
            <a className="workflow-card" href={'#/workspace/' + route} key={route}>
              <div className="card-icons"><span className="feature-icon"><Icon size={21} aria-hidden="true" /></span><ArrowUpRight size={18} aria-hidden="true" /></div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </a>
          ))}
        </div>
      </section>

      <aside className="first-run">
        <div className="first-run-icon"><Cpu size={21} aria-hidden="true" /></div>
        <div><h2>Before you generate</h2><p>Live AI needs WebGPU and downloads about 300 MB on first use. The example and source search open immediately.</p></div>
        <a href="#/guide" className="guide-link">See what to expect <ArrowRight size={15} aria-hidden="true" /></a>
      </aside>
    </section>
  )
}

const guideSteps = [
  {
    title: 'Add source material',
    shortcut: 'Sources',
    icon: Files,
    detail: 'Add up to three documents in any combination of text PDFs and pasted notes. Use recognizable names so citations are easy to identify.',
    example: 'Try a kickoff email, meeting notes, and a scope PDF.',
    checks: ['PDFs need selectable text and can be up to 5 MB or 30 pages.', 'Use a short title when pasting a note.'],
  },
  {
    title: 'Find evidence',
    shortcut: 'Evidence',
    icon: Search,
    detail: 'Search by phrase or pick a brief section. Each result opens the original excerpt alongside the results, with the page number for a PDF.',
    example: 'Search “launch date” to see where each proposed date came from.',
    checks: ['Source search works before any model download.', 'Try a different phrase when the first search comes back empty.'],
  },
  {
    title: 'Generate and review',
    shortcut: 'Review',
    icon: Sparkles,
    detail: 'Generate a draft, then open citations alongside each item. Resolve a date only after reviewing the sources. Leave uncertain details open.',
    example: 'The example brief contains two proposed launch dates so you can practice.',
    checks: ['Live generation needs WebGPU and downloads about 300 MB on first use.', 'Changed wording is marked reviewer-entered.'],
  },
  {
    title: 'Export or save',
    shortcut: 'Export',
    icon: ArrowDownToLine,
    detail: 'Export the reviewed brief as Markdown. Open questions and date choices travel with the brief.',
    example: 'The local edition can also save the project and reopen its revision history.',
    checks: ['Download your brief before closing the public demo tab.', 'Use a downloaded brief or the local edition when you need to keep your work.'],
  },
]

export function Guide({ active }: { active: boolean }) {
  const [index, setIndex] = useState(0)
  const step = guideSteps[index]
  const Icon = step.icon
  const last = index === guideSteps.length - 1

  return (
    <section className="workspace guide-page" aria-labelledby="guide-heading" hidden={!active}>
      <div className="page-intro">
        <span className="page-symbol"><BookOpen size={22} aria-hidden="true" /></span>
        <h1 id="guide-heading" tabIndex={-1}>Quick guide</h1>
        <p className="summary">Follow a brief from its first source to the Markdown export.</p>
      </div>
      <div className="guide-grid">
        <nav className="panel guide-index" aria-label="Tutorial steps">
          <div className="guide-index-heading"><strong>Your introduction</strong><span>{index + 1} / {guideSteps.length}</span></div>
          <progress aria-label="Tutorial progress" value={index + 1} max={guideSteps.length} />
          {guideSteps.map(({ shortcut, icon: StepIcon }, position) => (
            <button type="button" className="guide-step" aria-current={position === index ? 'step' : undefined}
              key={shortcut} onClick={() => setIndex(position)}>
              {position < index ? <Check size={17} aria-hidden="true" /> : <StepIcon size={17} aria-hidden="true" />}
              {shortcut}
            </button>
          ))}
        </nav>
        <article className="panel guide-detail" aria-live="polite">
          <span className="feature-icon"><Icon size={23} aria-hidden="true" /></span>
          <h2>{step.title}</h2>
          <p>{step.detail}</p>
          <ul className="guide-checks">
            {step.checks.map((check) => <li key={check}><Check size={17} aria-hidden="true" /> {check}</li>)}
          </ul>
          <aside className="guide-example"><CircleHelp size={19} aria-hidden="true" /><p>{step.example}</p></aside>
          <div className="guide-controls">
            <button className="button outline" type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <ArrowLeft size={16} aria-hidden="true" /> Previous
            </button>
            {last ? <a className="button primary" href="#/workspace/sources">Open workspace <ArrowRight size={17} aria-hidden="true" /></a> :
              <button className="button primary" type="button" onClick={() => setIndex(index + 1)}>Next step <ArrowRight size={16} aria-hidden="true" /></button>}
          </div>
        </article>
      </div>
      <div className="guide-extra"><ShieldCheck size={18} aria-hidden="true" /><p>Ready to look around? The example opens without a sign-in or model download.</p>
        <a className="guide-link" href="#/example">Open example <ArrowRight size={15} aria-hidden="true" /></a>
      </div>
    </section>
  )
}
