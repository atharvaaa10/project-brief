export type SourcePage = { number: number | null; text: string }
export type ProjectSource = {
  id: string
  title: string
  kind: 'pdf' | 'note'
  pages: SourcePage[]
}
export type Passage = {
  id: string
  sourceId: string
  sourceTitle: string
  page: number | null
  start: number
  end: number
  text: string
}

export const sourceLimits = { count: 3, pdfBytes: 5 * 1024 * 1024, pdfPages: 30, sourceCharacters: 80_000, noteCharacters: 20_000 }
export const sectionQueries = {
  'Project goal': 'goal objective purpose success outcome',
  'Deliverables': 'deliverables scope includes requirements handover',
  'Launch date': 'launch deadline due go-live release date',
  'Open questions': 'question unresolved confirm pending approval',
}

const MAX_PASSAGE = 420
const stopWords = new Set('a an and are at be by can did do does for from had has have how in is it of on or our please should that the their them then there these they this to was were what when where which who will with would you your'.split(' '))

function tokens(text: string) {
  const words = text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  return words.filter((word) => !stopWords.has(word)).map((word) => {
    if (word.length > 5 && word.endsWith('ies')) return word.slice(0, -3) + 'y'
    if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
    return word
  })
}

export function indexSources(sources: readonly ProjectSource[]): Passage[] {
  const passages: Passage[] = []
  for (const source of sources) {
    for (const page of source.pages) {
      for (const paragraph of page.text.matchAll(/\S[\s\S]*?(?=\r?\n[ \t]*\r?\n|$)/g)) {
        const text = paragraph[0]
        let start = 0
        while (start < text.length) {
          let end = Math.min(start + MAX_PASSAGE, text.length)
          if (end < text.length) {
            const sentenceEnd = text.slice(start, end).lastIndexOf('. ')
            const wordEnd = text.slice(start, end + 1).search(/\s+\S*$/)
            const boundary = sentenceEnd > MAX_PASSAGE / 2 ? sentenceEnd + 1 : wordEnd
            if (boundary > 0) end = start + boundary
          }
          const excerpt = text.slice(start, end).trimEnd()
          if (excerpt) {
            const offset = paragraph.index + start
            passages.push({
              id: [source.id, page.number ?? 'note', offset].join(':'),
              sourceId: source.id,
              sourceTitle: source.title,
              page: page.number,
              start: offset,
              end: offset + excerpt.length,
              text: excerpt,
            })
          }
          start = end
          while (/\s/u.test(text.charAt(start))) start++
        }
      }
    }
  }
  return passages
}

export const resultLimit = 5

export function retrieve(passages: readonly Passage[], query: string, limit = resultLimit) {
  const terms = [...new Set(tokens(query))]
  if (!terms.length || limit <= 0) return []
  const vocabulary = passages.map((passage) => new Set(tokens(passage.text)))
  const weights = new Map(terms.map((term) => [
    term, 1 + Math.log((vocabulary.length + 1) / (1 + vocabulary.filter((words) => words.has(term)).length)),
  ]))

  const ranked = passages
    .map((passage, index) => ({
      passage,
      score: terms.reduce((sum, term) => sum + (vocabulary[index].has(term) ? weights.get(term)! : 0), 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .map(({ passage }) => passage)

  if (query !== sectionQueries['Launch date']) return ranked.slice(0, limit)

  // Keep a date candidate from each matching source before filling the remaining slots.
  const firstBySource = new Map<string, Passage>()
  for (const passage of ranked) {
    if (!firstBySource.has(passage.sourceId)) firstBySource.set(passage.sourceId, passage)
  }
  const firstMatches = [...firstBySource.values()]
  const remaining = ranked.filter((passage) => firstBySource.get(passage.sourceId) !== passage)
  return [...firstMatches, ...remaining].slice(0, limit)
}
