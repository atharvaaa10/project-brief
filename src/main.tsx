import {
  ArrowDownToLine, ArrowUpRight, CalendarDays, Check, CircleHelp, FileText,
  Flag, Layers3, Link2, Mail, PencilLine, RotateCcw, Search, Target,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  briefSections, createMarkdown, deadlineOptions, project, sources,
  type BriefEdits, type Citation, type Deadline, type SourceId,
} from './sample'
import './styles.css'
import { SourceWorkspace } from './source-workspace'

const sourceIds: SourceId[] = ['email', 'kickoff', 'scope']
const sectionIcons = [Target, Layers3, CircleHelp]

function App() {
  const [screen, setScreen] = useState<'sample' | 'sources'>('sample')
  const [citation, setCitation] = useState<Citation>({ source: 'email', excerpt: 0 })
  const [deadline, setDeadline] = useState<Deadline | null>(null)
  const [edits, setEdits] = useState<BriefEdits>({})
  const [draft, setDraft] = useState<BriefEdits | null>(null)
  const [status, setStatus] = useState('')
  const sourceHeading = useRef<HTMLHeadingElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const activeSource = sources[citation.source]

  function openCitation(next: Citation) {
    setCitation(next)
    sourceHeading.current?.focus()
  }

  function cite(reference: Citation) {
    const active = reference.source === citation.source && reference.excerpt === citation.excerpt
    return (
      <button className="citation" type="button" aria-pressed={active}
        onClick={() => openCitation(reference)}>
        <Link2 size={13} aria-hidden="true" /> {sources[reference.source].title}
      </button>
    )
  }

  function finishEdit(save: boolean) {
    if (save && draft) {
      const changes: BriefEdits = {}
      for (const section of briefSections) {
        const value = draft[section.id]?.trim()
        if (value && value !== section.text) changes[section.id] = value
      }
      setEdits(changes)
      setStatus('Brief edits saved.')
    }
    setDraft(null)
    requestAnimationFrame(() => editButton.current?.focus())
  }

  function exportBrief() {
    const url = URL.createObjectURL(new Blob([createMarkdown(edits, deadline)], { type: 'text/markdown;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = project.filename
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('Brief exported as Markdown.')
  }

  function resetExample() {
    setCitation({ source: 'email', excerpt: 0 })
    setDeadline(null)
    setEdits({})
    setDraft(null)
    setStatus('Sample reset.')
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand"><span className="brand-mark"><FileText size={19} aria-hidden="true" /></span> Project Brief</div>
          <div className="workspace-nav">
            {screen === 'sample' ? (
              <>
                <button className="button reset" type="button" onClick={resetExample}>
                  <RotateCcw size={15} aria-hidden="true" /> <span className="reset-label">Reset example</span>
                </button>
                <button className="button workspace-action" type="button" onClick={() => setScreen('sources')}>
                  <Search size={15} aria-hidden="true" /> Search sources
                </button>
              </>
            ) : <button className="button workspace-action" type="button" onClick={() => setScreen('sample')}>Back to example</button>}
          </div>
        </div>
      </header>

      <main className="workspace" hidden={screen !== 'sample'}>
        <div className="project-header">
          <div>
            <p className="eyebrow"><span /> Sample project</p>
            <h1>{project.title}</h1>
            <p className="summary">{project.summary}</p>
          </div>
          <button className="button primary" type="button" onClick={exportBrief} disabled={draft !== null}>
            <ArrowDownToLine size={18} aria-hidden="true" /> Export Markdown
          </button>
        </div>

        <form className="workbench" onSubmit={(event) => { event.preventDefault(); finishEdit(true) }}>
          <article className="panel brief" aria-labelledby="brief-heading">
            <div className="panel-header">
              <div>
                <h2 id="brief-heading">Project brief</h2>
                <p className="panel-subtitle">Prepared sample</p>
              </div>
              {draft ? (
                <div className="edit-controls">
                  <button className="button subtle" type="button" onClick={() => finishEdit(false)}>Cancel</button>
                  <button className="button primary small" type="submit">Save changes</button>
                </div>
              ) : (
                <button className="button outline" type="button" ref={editButton} onClick={() => setDraft({ ...edits })}>
                  <PencilLine size={15} aria-hidden="true" /> Edit brief
                </button>
              )}
            </div>

            <div className="brief-body">
              {briefSections.map((section, index) => {
                const Icon = sectionIcons[index]
                const content = (
                  <section className="brief-section" key={section.id} aria-label={section.title}>
                    <h3><Icon size={17} aria-hidden="true" /> {section.title}</h3>
                    {draft ? (
                      <textarea aria-label={section.title} rows={2} value={draft[section.id] ?? section.text}
                        required onChange={(event) => setDraft({ ...draft, [section.id]: event.target.value })} />
                    ) : <p>{edits[section.id] ?? section.text}</p>}
                    {edits[section.id] === undefined
                      ? cite(section.citation)
                      : <span className="reviewer-label">Reviewer-entered</span>}
                  </section>
                )
                if (section.id !== 'open-question') return content
                return (
                  <div className="closing-sections" key={section.id}>
                    <section className="brief-section timing" aria-labelledby="deadline-heading">
                      <div className="timing-heading">
                        <h3 id="deadline-heading"><CalendarDays size={17} aria-hidden="true" /> Launch date</h3>
                        <span className={deadline ? 'state resolved' : 'state'}>
                          {deadline ? <Check size={13} aria-hidden="true" /> : <Flag size={13} aria-hidden="true" />}
                          {deadline ? 'Resolved' : 'Needs review'}
                        </span>
                      </div>
                      <fieldset>
                        <legend>{deadline ? `${deadline} selected by reviewer` : 'Two sources list different launch dates.'}</legend>
                        <div className="deadline-options">
                          {deadlineOptions.map((option) => (
                            <div className={deadline === option.date ? 'option selected' : 'option'} key={option.date}>
                              <label>
                                <input type="radio" name="deadline" value={option.date} checked={deadline === option.date}
                                  onChange={() => setDeadline(option.date)} />
                                {option.date}
                              </label>
                              {cite(option.citation)}
                            </div>
                          ))}
                        </div>
                      </fieldset>
                      {deadline && <button className="button text-button" type="button" onClick={() => setDeadline(null)}>Reopen conflict</button>}
                    </section>
                    {content}
                  </div>
                )
              })}
            </div>
          </article>

          <aside className="panel evidence" aria-labelledby="sources-heading">
            <div className="panel-header">
              <div>
                <h2 id="sources-heading">Sources</h2>
                <p className="panel-subtitle">3 project documents</p>
              </div>
            </div>
            <nav className="source-nav" aria-label="Project sources">
              {sourceIds.map((id) => {
                const Icon = id === 'email' ? Mail : FileText
                const active = citation.source === id
                return (
                  <button className={active ? 'source-button active' : 'source-button'} type="button" key={id}
                    aria-pressed={active} onClick={() => setCitation({ source: id, excerpt: 0 })}>
                    <Icon size={16} aria-hidden="true" />
                    <span>{sources[id].title}</span>
                  </button>
                )
              })}
            </nav>

            <div className="source-document">
              <div className="document-heading">
                <div>
                  <h3 ref={sourceHeading} tabIndex={-1}>{activeSource.title}</h3>
                  <p>{activeSource.detail}</p>
                </div>
                {citation.source === 'scope' && (
                  <a className="pdf-link" href={`${import.meta.env.BASE_URL}sources/northstar-scope.pdf`}
                    target="_blank" rel="noreferrer">Open PDF <ArrowUpRight size={14} aria-hidden="true" /></a>
                )}
              </div>
              {activeSource.excerpts.map((text, index) => (
                <p className="excerpt" key={text}>{index === citation.excerpt ? <mark>{text}</mark> : text}</p>
              ))}
            </div>
          </aside>
        </form>
        <p className="status-message" role="status">{status}</p>
      </main>
      <SourceWorkspace active={screen === 'sources'} />
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
