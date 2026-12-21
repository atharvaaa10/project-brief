import { FolderOpen, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { OpenProject, ProjectSnapshot, ProjectSummary, Revision } from './project-data'

async function request<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/projects' + path, {
    signal,
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(typeof result?.detail === 'string' ? result.detail : 'Could not save or open the project. Check the project data and try again.')
  }
  return response.json()
}

const emptySnapshot = (): ProjectSnapshot => ({ schemaVersion: 1, sources: [], review: null })
const displayDate = (date: string) => new Date(date).toLocaleString()

export function ProjectLibrary({ active, snapshot, working, onOpen, onBusyChange }: {
  active: boolean
  snapshot: ProjectSnapshot
  working: boolean
  onOpen: (snapshot: ProjectSnapshot) => void
  onBusyChange: (busy: boolean) => void
}) {
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [opened, setOpened] = useState<OpenProject | null>(null)
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [selection, setSelection] = useState('')
  const [revisionSelection, setRevisionSelection] = useState('')
  const [title, setTitle] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    request<ProjectSummary[]>('', undefined, controller.signal).then(setProjects).catch(() => {
      if (!controller.signal.aborted) setError('Could not load local projects. Check that the local server is running.')
    })
    return () => controller.abort()
  }, [active])

  const dirty = opened
    ? snapshot.sources !== opened.snapshot.sources || snapshot.review !== opened.snapshot.review
    : snapshot.sources.length > 0 || snapshot.review !== null
  const disabled = working || pending

  function confirmOpen() {
    return !dirty || window.confirm('Open another workspace and discard unsaved local changes?')
  }

  async function run(action: () => Promise<void>) {
    if (disabled) return
    setError('')
    setStatus('')
    setPending(true)
    onBusyChange(true)
    try {
      await action()
    } catch (reason) {
      setError(reason instanceof TypeError ? 'Could not reach the local server. Check that it is running and try again.' :
        reason instanceof Error ? reason.message : 'Could not complete the project operation.')
    } finally {
      onBusyChange(false)
      setPending(false)
    }
  }

  function open(path: string) {
    if (!confirmOpen()) return
    void run(async () => {
      const project = await request<OpenProject>(path)
      const history = await request<Revision[]>('/' + project.id + '/revisions')
      onOpen(project.snapshot)
      setOpened(project)
      setRevisions(history)
      setSelection(project.id)
      setRevisionSelection(String(project.revision))
      setStatus('Opened revision ' + project.revision + '.')
    })
  }

  function save() {
    void run(async () => {
      const saved = opened
        ? await request<OpenProject>('/' + opened.id + '/revisions', { baseRevision: opened.head, snapshot })
        : await request<OpenProject>('', { title, snapshot })
      const { snapshot: _, revision, savedAt, ...summary } = saved
      setOpened({ ...saved, snapshot })
      setProjects((current) => [summary, ...current.filter((item) => item.id !== saved.id)])
      setRevisions((current) => [{ revision, savedAt }, ...current.filter((item) => item.revision !== revision)])
      setSelection(saved.id)
      setRevisionSelection(String(revision))
      setStatus('Saved revision ' + revision + '.')
    })
  }

  return (
    <section className="panel project-library" aria-labelledby="local-projects-heading">
      <div className="panel-header">
        <div>
          <h2 id="local-projects-heading">Local projects</h2>
          <p className="panel-subtitle">{opened
            ? opened.title + ' · Revision ' + opened.revision + ' of ' + opened.head + (dirty ? ' · Unsaved changes' : '')
            : 'Save your sources and reviewed draft on this computer.'}</p>
        </div>
        <button type="button" className="button outline" disabled={disabled || (!opened && !dirty)} onClick={() => {
          if (!confirmOpen()) return
          onOpen(emptySnapshot())
          setOpened(null)
          setRevisions([])
          setTitle('')
          setSelection('')
          setRevisionSelection('')
          setError('')
          setStatus('New workspace started.')
        }}>New project</button>
      </div>
      <div className="source-panel-body">
        <div className="project-library-grid">
          <form onSubmit={(event) => { event.preventDefault(); save() }}>
            {!opened && <label className="field-label" htmlFor="project-title">Project name</label>}
            <div className="query-controls">
              {!opened && <input id="project-title" className="field" type="text" value={title}
                onChange={(event) => setTitle(event.target.value)} maxLength={100} disabled={disabled} required />}
              <button className="button primary" type="submit" disabled={disabled || (opened
                ? !dirty && opened.revision === opened.head
                : !title.trim() || (!snapshot.sources.length && !snapshot.review))}>
                <Save size={15} aria-hidden="true" /> {opened ? 'Save new revision' : 'Save project'}
              </button>
            </div>
          </form>
          <div>
            <label className="field-label" htmlFor="saved-project">Saved projects</label>
            <div className="query-controls">
              <select className="field" id="saved-project" value={selection} disabled={disabled}
                onChange={(event) => setSelection(event.target.value)}>
                <option value="">{projects.length ? 'Choose a project' : 'No saved projects'}</option>
                {projects.map((project) => <option value={project.id} key={project.id}>{project.title}</option>)}
              </select>
              <button className="button outline" type="button" disabled={disabled || !selection}
                onClick={() => open('/' + selection)}><FolderOpen size={15} aria-hidden="true" /> Open project</button>
            </div>
          </div>
          {opened && <div>
            <label className="field-label" htmlFor="saved-revision">Revision history</label>
            <div className="query-controls">
              <select className="field" id="saved-revision" value={revisionSelection} disabled={disabled}
                onChange={(event) => setRevisionSelection(event.target.value)}>
                {revisions.map(({ revision, savedAt }) => (
                  <option value={revision} key={revision}>Revision {revision} · {displayDate(savedAt)}</option>
                ))}
              </select>
              <button className="button outline" type="button" disabled={disabled || Number(revisionSelection) === opened.revision}
                onClick={() => open('/' + opened.id + '/revisions/' + revisionSelection)}>Open revision</button>
            </div>
          </div>}
        </div>
        {working && <p className="field-hint">Finish importing, generating, or editing before saving or opening a project.</p>}
        {error && <p className="generation-error" role="alert">{error}</p>}
        <p className="field-hint" role="status">{pending ? 'Working with local project storage…' : status}</p>
      </div>
    </section>
  )
}
