import { useEffect, useId, useRef } from 'react'
import type { Passage, ProjectSource } from './retrieval'

export function PassageView({ match, sources, active = true }: {
  match: Passage
  sources: readonly ProjectSource[]
  active?: boolean
}) {
  const heading = useId()
  const excerpt = useRef<HTMLElement>(null)
  const page = sources.find((source) => source.id === match.sourceId)?.pages.find((page) => page.number === match.page)

  useEffect(() => {
    if (active) {
      excerpt.current?.focus({ preventScroll: true })
      excerpt.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [active, match])

  if (!page) return null
  return (
    <section className="panel imported-viewer" aria-labelledby={heading}>
      <div className="panel-header">
        <div>
          <h2 id={heading}>{match.sourceTitle}</h2>
          <p className="panel-subtitle">{match.page === null ? 'Pasted note' : 'Extracted text · Page ' + match.page}</p>
        </div>
      </div>
      <div className="source-document imported-document" tabIndex={0} aria-label="Source text">
        {page.text.slice(0, match.start)}<mark ref={excerpt} tabIndex={-1}>{match.text}</mark>{page.text.slice(match.end)}
      </div>
    </section>
  )
}
