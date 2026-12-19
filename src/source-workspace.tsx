import { ArrowUpRight, FileText, Search, Upload, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { indexSources, retrieve, sectionQueries, sourceLimits, type ProjectSource } from './retrieval'

export function SourceWorkspace({ active }: { active: boolean }) {
  const [sources, setSources] = useState<ProjectSource[]>([])
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const excerpt = useRef<HTMLElement>(null)
  const atLimit = sources.length >= sourceLimits.count

  const passages = useMemo(() => indexSources(sources), [sources])
  const results = useMemo(() => retrieve(passages, submittedQuery), [passages, submittedQuery])
  const match = results.find((result) => result.id === selected)
  const sourcePage = sources.find((source) => source.id === match?.sourceId)
    ?.pages.find((page) => page.number === match?.page)

  useEffect(() => {
    if (active) heading.current?.focus()
  }, [active])

  useEffect(() => {
    if (active && match) {
      excerpt.current?.focus({ preventScroll: true })
      excerpt.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [active, match])

  async function importFiles(files: File[]) {
    if (busy || atLimit || !files.length) return
    setBusy(true)
    setErrors([])
    setStatus('Reading PDFs…')
    const imported: ProjectSource[] = []
    const issues: string[] = []
    try {
      const { readPdf, PdfInputError } = await import('./pdf')
      for (const file of files) {
        if (sources.length + imported.length >= sourceLimits.count) {
          issues.push('Three-source limit reached. Remove a source to add another.')
          break
        }
        if (!/\.pdf$/i.test(file.name)) {
          issues.push(`${file.name} — Choose a PDF file.`)
          continue
        }
        if (file.size > sourceLimits.pdfBytes) {
          issues.push(`${file.name} — Choose a PDF no larger than 5 MB.`)
          continue
        }
        try {
          const pages = await readPdf(file)
          imported.push({ id: crypto.randomUUID(), title: file.name, kind: 'pdf', pages })
        } catch (error) {
          const message = error instanceof PdfInputError ? error.message :
            error instanceof Error && error.name === 'PasswordException' ? 'Choose a PDF that does not require a password.' :
            'Could not read this PDF. Try another copy or paste the text.'
          issues.push(`${file.name} — ${message}`)
        }
      }
    } catch {
      issues.push('The PDF reader could not load. Try again or paste the text.')
    } finally {
      setSources((current) => [...current, ...imported])
      setErrors(issues)
      setStatus(imported.length ? `${imported.length} PDF${imported.length === 1 ? '' : 's'} added.` : '')
      setBusy(false)
    }
  }

  function addNote() {
    if (atLimit || busy) return
    const text = note.trim()
    if (!text) {
      setErrors(['Paste some text to add a note.'])
      return
    }
    setSources((current) => [...current, {
      id: crypto.randomUUID(),
      title: title.trim() || 'Pasted note',
      kind: 'note',
      pages: [{ number: null, text }],
    }])
    setTitle('')
    setNote('')
    setErrors([])
    setStatus('Note added.')
  }

  function search(next: string) {
    setQuery(next)
    setSubmittedQuery(next.trim())
    setSelected(null)
  }

  return (
    <main className="workspace" hidden={!active}>
      <div className="project-header">
        <div>
          <h1 ref={heading} tabIndex={-1}>Search project sources</h1>
          <p className="summary">Find supporting passages in up to three PDFs or notes. Your documents stay in this browser tab.</p>
        </div>
      </div>
      <div className="source-workbench">
        <section className="panel" aria-labelledby="import-heading">
          <div className="panel-header">
            <h2 id="import-heading">Your sources</h2>
            <span className="reviewer-label">{sources.length} of {sourceLimits.count}</span>
          </div>
          <div className="source-panel-body">
            <label className="field-label" htmlFor="pdf-upload"><Upload size={16} aria-hidden="true" /> Add text PDFs</label>
            <input id="pdf-upload" className="upload-input" type="file" accept=".pdf,application/pdf" multiple
              aria-describedby="pdf-limits" disabled={atLimit || busy}
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files ?? [])
                event.currentTarget.value = ''
                void importFiles(files)
              }} />
            <p id="pdf-limits" className="field-hint">Up to 5 MB, 30 pages and 80,000 extracted characters per PDF.</p>
            <form className="note-form" onSubmit={(event) => { event.preventDefault(); addNote() }}>
              <label className="field-label" htmlFor="note-title">Note title <span>(optional)</span></label>
              <input id="note-title" className="field" value={title} maxLength={100} disabled={atLimit || busy}
                onChange={(event) => setTitle(event.target.value)} placeholder="Kickoff notes" />
              <label className="field-label" htmlFor="note-text">Paste a note</label>
              <textarea id="note-text" className="field" rows={4} required value={note} maxLength={sourceLimits.noteCharacters}
                disabled={atLimit || busy} onChange={(event) => setNote(event.target.value)} placeholder="Paste your project notes here" />
              <button className="button primary" type="submit" disabled={atLimit || busy}>Add note</button>
            </form>
            {errors.length > 0 && <ul role="alert" className="source-errors">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
            <p className="field-hint" role="status">{atLimit ? 'Source limit reached. Remove a source to add another.' : status}</p>
            {sources.length > 0 && (
              <ul className="imported-sources" aria-label="Imported sources">
                {sources.map((source) => (
                  <li key={source.id}>
                    <FileText size={16} aria-hidden="true" />
                    <span>{source.title}</span>
                    <button className="button outline remove-source" type="button" disabled={busy} aria-label={`Remove ${source.title}`}
                      onClick={() => {
                        setSources((current) => current.filter((item) => item.id !== source.id))
                        setErrors([])
                        setStatus(`${source.title} removed.`)
                      }}><X size={16} aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <section className="panel" aria-labelledby="search-heading">
          <div className="panel-header"><h2 id="search-heading">Find evidence</h2></div>
          <div className="source-panel-body">
            <form className="query-form" onSubmit={(event) => { event.preventDefault(); search(query) }}>
              <label className="field-label" htmlFor="evidence-query">Search phrases</label>
              <div className="query-controls">
                <input id="evidence-query" className="field" required maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)}
                  placeholder="e.g. launch date" disabled={!sources.length} />
                <button className="button primary" type="submit" disabled={!sources.length}>
                  <Search size={16} aria-hidden="true" /> Search
                </button>
              </div>
            </form>
            <div className="section-queries" role="group" aria-label="Search by brief section">
              {Object.entries(sectionQueries).map(([label, terms]) => (
                <button key={label} type="button" className="citation" disabled={!sources.length}
                  aria-pressed={submittedQuery === terms} onClick={() => search(terms)}>{label}</button>
              ))}
            </div>
            <p className="field-hint" role="status">
              {!sources.length ? 'Add a source to start searching.' :
                !submittedQuery ? 'Enter a phrase or choose a brief section.' :
                results.length === 0 ? 'No matching passages. Try a different phrase.' :
                `${results.length} matching passage${results.length === 1 ? '' : 's'} shown.`}
            </p>
            {results.length > 0 && (
              <ol className="evidence-results" aria-label="Matching passages">
                {results.map((result) => (
                  <li key={result.id}>
                    <button className="evidence-result" type="button" aria-pressed={result.id === selected}
                      onClick={() => setSelected(result.id)}>
                      <span className="result-title">{result.sourceTitle}{result.page !== null && ` · Page ${result.page}`}
                        <ArrowUpRight size={15} aria-hidden="true" /></span>
                      <span className="result-excerpt">{result.text}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
        {match && sourcePage && (
          <section className="panel imported-viewer" aria-labelledby="passage-heading">
            <div className="panel-header">
              <div>
                <h2 id="passage-heading">{match.sourceTitle}</h2>
                <p className="panel-subtitle">{match.page === null ? 'Pasted note' : `Extracted text · Page ${match.page}`}</p>
              </div>
            </div>
            <div className="source-document imported-document" tabIndex={0} aria-label="Source text">
              {sourcePage.text.slice(0, match.start)}<mark ref={excerpt} tabIndex={-1}>{match.text}</mark>{sourcePage.text.slice(match.end)}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
