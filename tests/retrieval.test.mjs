import assert from 'node:assert/strict'
import { test } from 'node:test'
import { indexSources, resultLimit, retrieve, sectionQueries } from '../src/retrieval.ts'

const sources = [
  {
    id: 'email',
    title: 'Client email',
    kind: 'note',
    pages: [{ number: null, text: 'Our goal is to increase qualified inquiries by making the portfolio easier to browse.\n\nThe client requested a launch deadline of June 10.' }],
  },
  {
    id: 'kickoff',
    title: 'Kickoff notes',
    kind: 'note',
    pages: [{ number: null, text: 'The team proposed June 17 as the website launch date.\n\nThe final copy approval is pending. Confirm who owns it.' }],
  },
  {
    id: 'scope',
    title: 'Scope',
    kind: 'pdf',
    pages: [
      { number: 1, text: 'Deliverables include a homepage, three case studies, and an inquiry form.' },
      { number: 3, text: 'The site navigation should be familiar to returning visitors. '.repeat(36) + '\r\n\r\nThe inquiry form must provide a downloadable submission receipt.' },
    ],
  },
]

const labels = [
  ['Goal', sectionQueries['Project goal'], [['email', null, 'increase qualified inquiries']]],
  ['Deliverables', sectionQueries.Deliverables, [['scope', 1, 'three case studies']]],
  ['Conflicting dates', sectionQueries['Launch date'], [['email', null, 'June 10'], ['kickoff', null, 'June 17']]],
  ['Open question', sectionQueries['Open questions'], [['kickoff', null, 'copy approval is pending']]],
  ['Buried requirement', 'downloadable submission receipt', [['scope', 3, 'downloadable submission receipt']]],
  ['Missing information', 'hosting budget currency', []],
]

const passages = indexSources(sources)

test('labeled keyword retrieval baseline', () => {
  let expected = 0
  let found = 0
  for (const [name, query, evidence] of labels) {
    const results = retrieve(passages, query)
    if (evidence.length === 0) {
      assert.equal(results.length, 0, name)
      continue
    }
    for (const [source, page, text] of evidence) {
      expected++
      if (results.some((result) => result.sourceId === source && result.page === page && result.text.includes(text))) found++
    }
  }
  const recall = found / expected
  console.log('Evidence recall@' + resultLimit + ': ' + found + '/' + expected + ' (' + recall * 100 + '%); ' + labels.length + ' queries.')
  assert.equal(recall, 1)
})

test('indexed offsets identify the exact excerpt on the correct page', () => {
  for (const passage of passages) {
    const source = sources.find((item) => item.id === passage.sourceId)
    const page = source.pages.find((item) => item.number === passage.page)
    assert.equal(page.text.slice(passage.start, passage.end), passage.text)
    assert.ok(passage.text.length <= 420)
  }
  assert.equal(new Set(passages.map((passage) => passage.id)).size, passages.length)
  assert.equal(indexSources([{ id: 'empty', title: 'Empty', kind: 'note', pages: [{ number: null, text: ' \n\t' }] }]).length, 0)
})

test('search handles plural keywords, stop words, and the result limit', () => {
  assert.equal(retrieve(passages, 'submission receipts')[0]?.page, 3)
  assert.deepEqual(retrieve(passages, 'what is the'), [])
  assert.equal(retrieve(passages, 'site navigation').length, resultLimit)
})

test('the date preset retains competing sources among repeated matches', () => {
  const noisySources = [
    { ...sources[0], pages: [{ number: null, text: 'Launch deadline and release date: June 10.\n\n'.repeat(8) }] },
    { ...sources[1], pages: [{ number: null, text: 'Deadline: June 17.' }] },
  ]
  const dates = retrieve(indexSources(noisySources), sectionQueries['Launch date'])
  assert.deepEqual(dates.slice(0, 2).map(({ sourceId }) => sourceId), ['email', 'kickoff'])
})
