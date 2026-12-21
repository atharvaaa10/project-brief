import { retrieve, sectionQueries, type Passage } from './retrieval.ts'

export const draftSections = [
  { key: 'goals', title: 'Project goal', missing: 'What is the project goal?' },
  { key: 'deliverables', title: 'Deliverables', missing: 'What should the project deliver?' },
  { key: 'dates', title: 'Launch date', missing: 'When should the project launch?' },
  { key: 'questions', title: 'Open questions', missing: 'No open questions found in the retrieved evidence.' },
] as const

export type SectionKey = (typeof draftSections)[number]['key']
export type DraftItem = { id: string; text: string; evidence?: Passage | null }
export type Draft = Record<SectionKey, DraftItem[]>

const itemSchema = {
  type: 'object',
  properties: { id: { type: 'string' }, quote: { type: 'string' } },
  required: ['id', 'quote'],
  additionalProperties: false,
}

export const draftSchema = JSON.stringify({
  type: 'object',
  properties: Object.fromEntries(draftSections.map(({ key }) => [key, { type: 'array', items: itemSchema }])),
  required: draftSections.map(({ key }) => key),
  additionalProperties: false,
})

export function selectEvidence(passages: readonly Passage[]) {
  const ranked = draftSections.map(({ title }) => retrieve(passages, sectionQueries[title], 3))
  // Take the best hit for each section first, then keep additional candidates.
  const selected = new Set<Passage>()
  for (let rank = 0; rank < 3; rank++) {
    for (const matches of ranked) {
      if (matches[rank]) selected.add(matches[rank])
      if (selected.size === 8) break
    }
    if (selected.size === 8) break
  }
  for (const passage of passages) {
    if (selected.size >= 8 || (ranked.every((matches) => matches.length > 0) && selected.size >= 3)) break
    selected.add(passage)
  }
  return [...selected].map((passage, index) => ({
    id: String(index + 1),
    passage,
    sections: draftSections.filter((_, section) => !ranked[section].length || ranked[section].includes(passage))
      .map(({ key }) => key),
  }))
}

export type Evidence = ReturnType<typeof selectEvidence>

const datePattern = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,\s+\d{4})?\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/gi
const dateCue = /\b(?:launch|go-live|deadline|release date|ship date)\b/i
const questionCue = /\b(?:open question|unresolved|pending|still need to confirm|to be decided)\b/i
const goalLabel = /^(?:project\s+)?(?:goal|objective|purpose)\s*[:–—-]/im
const deliverableLabel = /^(?:(?:the\s+)?(?:project|redesign)\s+includes?\b|(?:project\s+)?(?:deliverables|scope)\s*(?::|(?:will\s+)?includes?\b))/im

function dateKey(date: string) {
  return date.toLowerCase().replace(/([a-z]{3})[a-z]*\.?(?=\s+\d)/, '$1')
    .replace(/(\d)(?:st|nd|rd|th)\b/, '$1').replace(/\s+/g, ' ')
}

function addQuote(draft: Draft, key: SectionKey, passage: Passage, quote: string, offset: number) {
  if (draft[key].length === 5 || draft[key].some((item) => item.text.toLowerCase() === quote.toLowerCase())) return
  if (key === 'dates') {
    const existing = new Set(draft.dates.flatMap(({ text }) => [...text.matchAll(datePattern)].map(([date]) => dateKey(date))))
    const dates = [...quote.matchAll(datePattern)]
    if (dates.length && dates.every(([date]) => existing.has(dateKey(date)))) return
  }
  const start = passage.start + offset
  draft[key].push({
    id: key + '-' + draft[key].length,
    text: quote,
    evidence: { ...passage, start, end: start + quote.length, text: quote },
  })
}

function addExplicitItems(draft: Draft, evidence: Evidence) {
  const missingGoal = draft.goals.length === 0
  const missingDeliverables = draft.deliverables.length === 0
  for (const { passage, sections } of evidence) {
    for (const sentence of passage.text.matchAll(/[^.!?]+[.!?]?/g)) {
      const quote = sentence[0].trim()
      const offset = sentence.index + sentence[0].indexOf(quote)
      const goal = missingGoal ? goalLabel.exec(quote) : null
      const deliverable = missingDeliverables ? deliverableLabel.exec(quote) : null
      if (goal) addQuote(draft, 'goals', passage, quote.slice(goal.index), offset + goal.index)
      if (deliverable) addQuote(draft, 'deliverables', passage, quote.slice(deliverable.index), offset + deliverable.index)
      if (sections.includes('dates') && dateCue.test(quote)) {
        for (const date of quote.matchAll(datePattern)) addQuote(draft, 'dates', passage, date[0], offset + date.index)
      }
      if (sections.includes('questions') && (quote.endsWith('?') || questionCue.test(quote))) {
        if (draft.questions.some((item) => quote.includes(item.text) || item.text.includes(quote))) continue
        addQuote(draft, 'questions', passage, quote, offset)
      }
    }
  }
}

function locateQuote(text: string, proposed: string) {
  if (!proposed || proposed.length > 420) return null
  const exact = text.indexOf(proposed)
  if (exact >= 0) return { quote: proposed, offset: exact }
  const pattern = proposed.split(/\s+/).map((word) => word.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('\\s+')
  const match = new RegExp(pattern, 'u').exec(text)
  return match ? { quote: match[0], offset: match.index } : null
}

export function validateDraft(raw: string, evidence: Evidence) {
  const output: unknown = JSON.parse(raw)
  if (!output || typeof output !== 'object' || Array.isArray(output)) throw new Error('Invalid draft')
  const data = output as Record<string, unknown>
  const byId = new Map(evidence.map((entry) => [entry.id, entry]))
  const draft: Draft = { goals: [], deliverables: [], dates: [], questions: [] }
  let rejected = 0
  for (const { key } of draftSections) {
    const rows = data[key]
    if (!Array.isArray(rows)) throw new Error('Missing brief section')
    for (const row of rows) {
      if (draft[key].length === 5) break
      const proposed = typeof row?.quote === 'string' ? row.quote.trim() : ''
      const entry = typeof row?.id === 'string' ? byId.get(row.id) : undefined
      const passage = entry?.passage
      const match = passage && locateQuote(passage.text, proposed)
      if (!passage || !match || !entry?.sections.includes(key)) {
        rejected++
        continue
      }
      const { quote, offset } = match
      const dates = key === 'dates' ? [...quote.matchAll(datePattern)] : []
      if (dates.length) {
        for (const date of dates) addQuote(draft, key, passage, date[0], offset + date.index)
      } else {
        addQuote(draft, key, passage, quote, offset)
      }
    }
  }
  addExplicitItems(draft, evidence)
  return { draft, rejected }
}

export function evidenceLabel(evidence: Passage) {
  return evidence.sourceTitle + (evidence.page === null ? '' : ' · Page ' + evidence.page)
}

function escapeMarkdown(text: string) {
  return text.replace(/[\r\n]+/g, ' ').replace(/[\\\x60*_{}\[\]()<>#!|]/g, '\\$&')
}

export function draftMarkdown(draft: Draft, chosenDate: string | null) {
  const sections = draftSections.map(({ key, title, missing }) => {
    const rows = draft[key].map(({ id, text, evidence }) => {
      const choice = id === chosenDate ? ' · Selected by reviewer' : ''
      return '- ' + escapeMarkdown(text) + ' — ' +
        (evidence ? escapeMarkdown(evidenceLabel(evidence)) : 'Reviewer-entered') + choice
    })
    const status = key === 'dates' && rows.length && !chosenDate ? 'Needs review\n\n' : ''
    return '## ' + title + '\n\n' + status + (rows.join('\n') || missing)
  })
  return ['# Project brief', ...sections, ''].join('\n\n')
}
