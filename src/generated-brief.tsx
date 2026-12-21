import { ArrowDownToLine, Link2, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { draftMarkdown, draftSections, evidenceLabel, selectEvidence, validateDraft, type Draft, type SectionKey } from './draft'
import { downloadMarkdown } from './download'
import type { ModelProgress } from './on-device-model'
import { PassageView } from './passage-view'
import type { Review } from './project-data'
import type { Passage, ProjectSource } from './retrieval'

export function GeneratedBrief({ active, passages, sources, importing, locked, review: state, onReviewChange: setState, onBusyChange }: {
  active: boolean
  passages: readonly Passage[]
  sources: readonly ProjectSource[]
  importing: boolean
  locked: boolean
  review: Review | null
  onReviewChange: (review: Review | null) => void
  onBusyChange: (busy: boolean) => void
}) {
  const [edits, setEdits] = useState<Draft | null>(null)
  const [citation, setCitation] = useState<Passage | null>(null)
  const [progress, setProgress] = useState<ModelProgress | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const operation = useRef<AbortController | null>(null)
  const hasGpuApi = 'gpu' in navigator && Boolean(navigator.gpu)
  const chosenDate = state?.chosenDate ?? null

  useEffect(() => {
    onBusyChange(Boolean(edits || progress))
  }, [edits, progress, onBusyChange])

  useEffect(() => () => operation.current?.abort(), [])

  function setChosenDate(date: string | null) {
    if (state) setState({ ...state, chosenDate: date })
  }

  async function generate() {
    if (operation.current || !passages.length || importing || edits) return
    const controller = new AbortController()
    operation.current = controller
    setProgress({ stage: 'loading', percent: 0 })
    setNotice('')
    setError('')
    const timeout = window.setTimeout(() => controller.abort(new Error('The model took too long. Check your connection and try again.')), 360_000)
    try {
      const { hasWebGpu, requestDraft } = await import('./on-device-model')
      controller.signal.throwIfAborted()
      if (!await hasWebGpu()) {
        setError('This browser could not start WebGPU. Try a device with hardware acceleration enabled.')
        return
      }
      const evidence = selectEvidence(passages)
      const result = await requestDraft(evidence, setProgress, controller.signal)
      const parsed = validateDraft(result.raw, evidence)
      if (parsed.rejected && !Object.values(parsed.draft).some((rows) => rows.length)) {
        setError('The model returned no verified quotes. Try clearer or shorter sources.')
        return
      }
      setState({ ...parsed, sources, chosenDate: null, loadMs: result.loadMs, generationMs: result.generationMs })
      setCitation(null)
      setNotice('Draft ready to review.')
    } catch (reason) {
      if (controller.signal.aborted && controller.signal.reason?.name === 'AbortError') {
        setNotice('Generation canceled.')
      } else if (controller.signal.aborted && controller.signal.reason instanceof Error) {
        setError(controller.signal.reason.message)
      } else {
        setError(reason instanceof SyntaxError ? 'The model returned an unreadable draft. Try again with shorter sources.' :
          'Could not complete the draft. Check your connection and WebGPU support, then try again.')
      }
    } finally {
      window.clearTimeout(timeout)
      operation.current = null
      setProgress(null)
    }
  }

  function updateSection(key: SectionKey, rows: Draft[SectionKey]) {
    if (edits) setEdits({ ...edits, [key]: rows })
  }

  function saveEdits() {
    if (!edits || !state) return
    const draft: Draft = { goals: [], deliverables: [], dates: [], questions: [] }
    for (const { key } of draftSections) {
      for (const item of edits[key]) {
        const text = item.text.trim()
        if (!text) continue
        const previous = state.draft[key].find(({ id }) => id === item.id)
        draft[key].push({ ...item, text, evidence: previous?.text === text ? previous.evidence : undefined })
      }
    }
    const previousDate = state.draft.dates.find(({ id }) => id === chosenDate)
    const stillSelected = draft.dates.some((item) => item.id === chosenDate && item.text === previousDate?.text)
    setState({ ...state, draft, chosenDate: stillSelected ? chosenDate : null })
    setCitation(null)
    setEdits(null)
    setNotice('Draft edits saved.')
  }

  const current = edits ?? state?.draft
  return (
    <section className="draft-workspace" aria-labelledby="generate-heading" inert={locked}>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 id="generate-heading">Generate a brief</h2>
            <p className="panel-subtitle">First use downloads about 300 MB. Generation runs on this device.</p>
          </div>
          {progress ?
            <button className="button outline" type="button" onClick={() => operation.current?.abort()}>Cancel generation</button> :
            <button className="button primary" type="button"
              disabled={!hasGpuApi || !passages.length || importing || edits !== null}
              onClick={() => void generate()}>
              <Sparkles size={16} aria-hidden="true" /> {state ? 'Regenerate brief' : error ? 'Try again' : 'Generate brief'}
            </button>}
        </div>
        <div className="source-panel-body">
          {!hasGpuApi && <p className="field-hint">Live generation requires a WebGPU browser. Source search and the prepared example are available.</p>}
          {hasGpuApi && !passages.length && <p className="field-hint">Add a PDF or note to generate a brief.</p>}
          {progress && <div className="generation-progress" role="status">
            {progress.stage === 'loading' ? (
              <>Loading model · {progress.percent}% <progress aria-label="Loading model" value={progress.percent} max={100} /></>
            ) : 'Generating a draft from retrieved passages…'}
          </div>}
          {error && <p className="generation-error" role="alert">{error}</p>}
          <div className="field-hint" role="status">{notice}</div>
          {state && <p className="field-hint">Model load {(state.loadMs / 1000).toFixed(1)} s · Generation {(state.generationMs / 1000).toFixed(1)} s</p>}
          {state && state.sources !== sources && (
            state.sources.length !== sources.length || state.sources.some((source, index) => source.id !== sources[index]?.id)
          ) &&
            <p className="field-hint">Sources changed after this draft. Regenerate to use the current sources, or discard this draft to clear its evidence.</p>}
          {state && state.rejected > 0 &&
            <p className="field-hint">{state.rejected} model {state.rejected === 1 ? 'entry was' : 'entries were'} omitted because the exact quote could not be verified.</p>}
        </div>
      </div>
      {state && current && (
        <div className="source-workbench generated-review">
          <article className="panel generated-draft" aria-labelledby="draft-heading">
            <div className="panel-header">
              <div>
                <h2 id="draft-heading">Draft for review</h2>
                <p className="panel-subtitle">Check each excerpt against the source.</p>
              </div>
              <div className="edit-controls">
                {edits ? <>
                  <button className="button subtle" type="button" onClick={() => setEdits(null)}>Cancel edits</button>
                  <button className="button primary small" type="button" onClick={saveEdits}>Save edits</button>
                </> : <>
                  <button className="button outline" type="button" disabled={!!progress} onClick={() => setEdits(state.draft)}>Edit draft</button>
                  <button className="button primary small" type="button" onClick={() => {
                    downloadMarkdown('project-brief.md', draftMarkdown(state.draft, chosenDate))
                    setNotice('Draft exported as Markdown.')
                  }}><ArrowDownToLine size={15} aria-hidden="true" /> Export Markdown</button>
                </>}
              </div>
            </div>
            <div className="source-panel-body">
              {draftSections.map(({ key, title, missing }) => (
                <section className="brief-section" key={key} aria-label={title}>
                  <h3>{title}</h3>
                  {key === 'dates' && current.dates.length > 0 &&
                    <p className="date-review">{chosenDate ? 'Date selected by reviewer.' :
                      current.dates.length > 1 ? 'Multiple date candidates. Choose one after reviewing the sources.' : 'Confirm this proposed date.'}</p>}
                  {!current[key].length && <p>{missing}</p>}
                  {current[key].map((item, index) => (
                    <div key={item.id} className="draft-row">
                      {edits ? (
                        <div className="query-controls">
                          <textarea className="field" rows={2} maxLength={420} value={item.text} aria-label={title + ' item ' + (index + 1)}
                            onChange={(event) => updateSection(key, edits[key].map((row) =>
                              row.id === item.id ? { ...row, text: event.target.value } : row))} />
                          <button className="button outline" type="button" aria-label={'Remove ' + title + ' item ' + (index + 1)}
                            onClick={() => updateSection(key, edits[key].filter((row) => row.id !== item.id))}><X size={15} aria-hidden="true" /></button>
                        </div>
                      ) : <>
                        {key === 'dates' ?
                          <label className="date-choice"><input type="radio" name="generated-deadline" checked={chosenDate === item.id}
                            onChange={() => setChosenDate(item.id)} /> {item.text}</label> :
                          <p>{item.text}</p>}
                        {item.evidence ? <button className="citation" type="button" aria-pressed={citation === item.evidence}
                          onClick={() => setCitation(item.evidence ?? null)}><Link2 size={13} aria-hidden="true" /> {evidenceLabel(item.evidence)}</button> :
                          <span className="reviewer-label">Reviewer-entered</span>}
                      </>}
                    </div>
                  ))}
                  {edits && edits[key].length < 5 && <button type="button" className="button text-button"
                    onClick={() => updateSection(key, [...edits[key], { id: crypto.randomUUID(), text: '' }])}>Add item</button>}
                  {!edits && key === 'dates' && chosenDate &&
                    <button type="button" className="button text-button" onClick={() => setChosenDate(null)}>Reopen date review</button>}
                </section>
              ))}
              <button className="button outline" type="button" disabled={!!progress || !!edits} onClick={() => {
                setState(null)
                setCitation(null)
                setNotice('Draft discarded.')
              }}>Discard draft</button>
            </div>
          </article>
          {citation && <PassageView match={citation} sources={state.sources} active={active} />}
        </div>
      )}
    </section>
  )
}
