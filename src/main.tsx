import {
  ArrowDownToLine, ArrowUpRight, CalendarDays, Check, CircleHelp, FileText,
  Flag, Layers3, Link2, Mail, PencilLine, RotateCcw, Target,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  briefSections, createMarkdown, deadlineOptions, project, sources,
  type BriefEdits, type Citation, type Deadline, type SourceId,
} from './sample'
import '@fontsource-variable/dm-sans'
import './styles.css'
import './shell.css'
import { SourceWorkspace } from './source-workspace'
import { downloadMarkdown } from './download'
import { AppShell } from './app-shell'
import { useRoute, type WorkspaceStep } from './routes'
import { Guide, Overview } from './welcome'

const sourceIds: SourceId[] = ['email', 'kickoff', 'scope']
const sectionIcons = [Target, Layers3, CircleHelp]

function ExampleBrief({ active }: { active: boolean }) {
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
    downloadMarkdown(project.filename, createMarkdown(edits, deadline))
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
      <section className="workspace example-page" hidden={!active} aria-labelledby="example-heading">
        <div className="project-header">
          <div>
            <p className="page-kicker">Example brief</p>
            <h1 id="example-heading" tabIndex={-1}>{project.title}</h1>
            <p className="summary">{project.summary}</p>
          </div>
          <div className="example-actions">
            <button className="button outline" type="button" onClick={resetExample}><RotateCcw size={15} aria-hidden="true" /> Reset example</button>
            <button className="button primary" type="button" onClick={exportBrief} disabled={draft !== null}>
              <ArrowDownToLine size={18} aria-hidden="true" /> Export Markdown
            </button>
          </div>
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
      </section>
  )
}

function App() {
  const route = useRoute()
  const workspace = route.startsWith('workspace/')
  const step = workspace ? route.split('/')[1] as WorkspaceStep : 'sources'
  return (
    <AppShell route={route}>
      {route === 'overview' && <Overview />}
      <Guide active={route === 'guide'} />
      <ExampleBrief active={route === 'example'} />
      <SourceWorkspace active={workspace} step={step} />
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
