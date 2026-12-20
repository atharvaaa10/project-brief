import assert from 'node:assert/strict'
import { test } from 'node:test'
import { indexSources } from '../src/retrieval.ts'
import { draftMarkdown, selectEvidence, validateDraft } from '../src/draft.ts'
import { draftFixtures } from './draft-fixtures.mjs'

const fixture = draftFixtures[0]
const sources = fixture.notes.map(({ title, text }, index) => ({
  id: String(index), title, kind: 'note', pages: [{ number: null, text }],
}))
const evidence = selectEvidence(indexSources(sources))
const idFor = (phrase) => evidence.find(({ passage }) => passage.text.includes(phrase)).id

test('draft validation rejects unknown evidence and fabricated or mismatched quotes', () => {
  const dates = [
    { id: idFor('June 10'), quote: 'June 10' },
    { id: idFor('June 17'), quote: 'June 17' },
    { id: '99', quote: 'June 10' },
    { id: idFor('June 17'), quote: 'June 10' },
    { id: idFor('June 10'), quote: 'June 24' },
  ]
  const parsed = validateDraft(JSON.stringify({ goals: [], deliverables: [], dates, questions: [] }), evidence)
  assert.equal(parsed.rejected, 3)
  assert.deepEqual(parsed.draft.dates.map(({ text }) => text), ['June 10', 'June 17'])
  for (const { evidence: citation, text } of parsed.draft.dates) {
    const source = sources.find(({ id }) => id === citation.sourceId)
    assert.equal(source.pages[0].text.slice(citation.start, citation.end), text)
  }
  assert.throws(() => validateDraft('{"goals":[]}', evidence), /Missing brief section/)
})

test('model context is bounded and retains both date sources', () => {
  const passages = indexSources(sources)
  assert.ok(evidence.length <= 8)
  for (const date of ['June 10', 'June 17']) {
    assert.ok(evidence.some(({ passage }) => passage.text.includes(date)))
  }
  assert.ok(selectEvidence(passages.concat(passages)).length <= 8)
})

test('explicit date candidates and open questions survive omissions and wrong classification', () => {
  const { draft, rejected } = validateDraft(JSON.stringify({
    goals: [], dates: [], questions: [],
    deliverables: [{ id: idFor('June 10'), quote: 'June 10' }],
  }), evidence)
  assert.equal(rejected, 1)
  assert.equal(draft.deliverables.length, 1)
  assert.match(draft.deliverables[0].text, /new homepage/)
  assert.deepEqual(draft.dates.map(({ text }) => text), ['June 10', 'June 17'])
  assert.match(draft.questions[0].text, /approve the final copy/)
})

test('draft export retains open dates and marks reviewer-entered text', () => {
  const { draft } = validateDraft(JSON.stringify({
    goals: [], deliverables: [], questions: [],
    dates: [{ id: idFor('June 10'), quote: 'June 10' }, { id: idFor('June 17'), quote: 'June 17' }],
  }), evidence)
  assert.match(draftMarkdown(draft, null), /Needs review[\s\S]+June 10[\s\S]+June 17/)
  assert.match(draftMarkdown(draft, 'dates-1'), /June 17 — Kickoff notes · Selected by reviewer/)
  draft.goals.push({ id: 'manual', text: 'Reviewer goal [updated]' })
  assert.match(draftMarkdown(draft, null), /Reviewer goal \\\[updated\\\] — Reviewer-entered/)
})

test('wrapped PDF quotes keep the original text and page offsets', () => {
  const text = 'Website redesign scope\nThe redesign includes a homepage and a contact\npage with an inquiry form.'
  const entries = selectEvidence(indexSources([{ id: 'pdf', title: 'Scope', kind: 'pdf', pages: [{ number: 2, text }] }]))
  const { draft, rejected } = validateDraft(JSON.stringify({
    goals: [], dates: [], questions: [],
    deliverables: [{ id: entries[0].id, quote: 'a contact page with an inquiry form.' }],
  }), entries)
  assert.equal(rejected, 0)
  const item = draft.deliverables[0]
  assert.equal(item.text, 'a contact\npage with an inquiry form.')
  assert.equal(item.evidence.page, 2)
  assert.equal(text.slice(item.evidence.start, item.evidence.end), item.text)
})
