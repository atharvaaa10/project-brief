import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { draftFixtures } from './draft-fixtures.mjs'

const url = process.argv[2] ?? 'http://127.0.0.1:4173/'
const launchOptions = { channel: 'msedge', headless: true, viewport: { width: 1440, height: 900 } }
const profile = process.env.PROJECT_BRIEF_EVAL_PROFILE
const context = await chromium.launchPersistentContext(profile ?? '', launchOptions)
const sections = { goals: 'Project goal', deliverables: 'Deliverables', dates: 'Launch date', questions: 'Open questions' }

try {
  for (const fixture of draftFixtures) {
    const page = await context.newPage()
    const outboundWrites = []
    page.on('request', (request) => {
      if (!['GET', 'HEAD'].includes(request.method())) outboundWrites.push(request.method())
    })
    await page.goto(url)
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Workspace' }).click()
    for (const note of fixture.notes) {
      await page.getByLabel('Note title').fill(note.title)
      await page.getByLabel('Paste a note').fill(note.text)
      await page.getByRole('button', { name: 'Add note' }).click()
    }
    for (const file of fixture.files ?? []) {
      await page.getByLabel('Add text PDFs').setInputFiles(file.path)
      await page.getByText(file.label.split(' · ')[0], { exact: true }).waitFor()
    }
    await page.getByRole('navigation', { name: 'Workspace steps' }).getByRole('link', { name: 'Review brief' }).click()
    await page.getByRole('button', { name: 'Generate brief', exact: true }).click()
    const draft = page.getByRole('article', { name: 'Draft for review' })
    const error = page.locator('.generation-error')
    const loading = page.getByRole('progressbar', { name: 'Loading model' })
    const generating = page.getByText('Generating a draft from retrieved passages…', { exact: true })
    await loading.or(error).first().waitFor({ timeout: 15_000 })
    if (await error.isVisible()) throw new Error(await error.textContent())
    await generating.or(error).first().waitFor({ timeout: 370_000 })
    if (await error.isVisible()) throw new Error(await error.textContent())
    await draft.or(error).waitFor({ timeout: 370_000 })
    if (await error.isVisible()) throw new Error(await error.textContent())

    const report = {}
    let citations = 0
    for (const [key, title] of Object.entries(sections)) {
      const section = draft.getByRole('region', { name: title, exact: true })
      const rows = await section.locator('.draft-row').all()
      const values = []
      for (const row of rows) {
        const text = (await row.locator(key === 'dates' ? 'label' : 'p').textContent()).trim()
        await row.locator('.citation').click()
        assert.equal(await page.locator('.generated-review mark').textContent(), text)
        const sourceTitle = (await row.locator('.citation').textContent()).trim()
        const note = fixture.notes.find(({ title }) => title === sourceTitle)
        const file = fixture.files?.find(({ label }) => label === sourceTitle)
        assert.ok(note?.text.includes(text) || file?.text.includes(text.replace(/\s+/g, ' ')))
        citations++
        values.push(text)
      }
      report[key] = {
        items: values.length,
        matches: fixture.expected[key].filter((expected) =>
          values.some((text) => text.toLowerCase().replace(/\s+/g, ' ').includes(expected))).length,
        expected: fixture.expected[key].length,
      }
    }

    const dates = draft.getByRole('region', { name: 'Launch date', exact: true })
    const count = await dates.getByRole('radio').count()
    if (fixture.expected.dates.length === 0) {
      assert.equal(count, 0)
      await dates.getByText('When should the project launch?', { exact: true }).waitFor()
    }
    if (count) await dates.getByRole('radio').first().check()
    if (report.goals.items) {
      await draft.getByRole('button', { name: 'Edit draft' }).click()
      await draft.getByRole('textbox', { name: 'Project goal item 1' }).fill('Reviewer revised the project goal.')
      await draft.getByRole('button', { name: 'Save edits' }).click()
      assert.match(await draft.getByRole('region', { name: 'Project goal', exact: true }).textContent(), /Reviewer-entered/)
    }
    const pending = page.waitForEvent('download')
    await draft.getByRole('button', { name: 'Export Markdown' }).click()
    const file = await pending
    assert.equal(file.suggestedFilename(), 'project-brief.md')
    const markdown = await readFile(await file.path(), 'utf8')
    assert.match(markdown, /## Launch date/)
    if (count) assert.match(markdown, /Selected by reviewer/)
    if (report.goals.items) assert.match(markdown, /Reviewer revised the project goal\. — Reviewer-entered/)
    assert.deepEqual(outboundWrites, [])
    console.log(JSON.stringify({
      fixture: fixture.name,
      metrics: await page.getByText(/Model load .*Generation/).textContent(),
      verifiedCitations: citations,
      conflict: count > 1,
      report,
    }))
    await page.close()
  }
} finally {
  await context.close()
}
