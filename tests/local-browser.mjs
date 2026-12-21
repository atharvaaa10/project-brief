import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempDisposable, readFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'

const probe = createServer()
probe.listen(0, '127.0.0.1')
await once(probe, 'listening')
const { port } = probe.address()
await new Promise((done) => probe.close(done))

const url = 'http://127.0.0.1:' + port
const temporary = await mkdtempDisposable(join(tmpdir(), 'project-brief-local-'))
const db = join(temporary.path, 'projects.sqlite3')
const fixture = JSON.parse(await readFile(new URL('./project-v1.json', import.meta.url), 'utf8'))
let server
let browser

async function startServer() {
  const python = process.env.PROJECT_BRIEF_PYTHON ?? 'python'
  server = spawn(python, ['-m', 'uvicorn', 'server.app:app', '--host', '127.0.0.1', '--port', String(port)], {
    env: { ...process.env, PROJECT_BRIEF_DB_PATH: db },
    windowsHide: true,
    stdio: 'inherit',
  })
  let failed
  server.on('error', (error) => { failed = error })
  for (let attempt = 0; attempt < 60; attempt++) {
    if (failed) throw failed
    if (server.exitCode !== null) throw new Error('The local server stopped during startup.')
    const response = await fetch(url + '/api/projects', { signal: AbortSignal.timeout(500) }).catch(() => null)
    if (response?.ok) return
    await delay(150)
  }
  throw new Error('The local server did not start.')
}

async function stopServer() {
  if (server?.pid && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
  server = undefined
}

async function enterWorkspace(page) {
  const response = await page.goto(url)
  assert.equal(response.status(), 200, 'Run npm run build:local before the browser test.')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Workspace' }).click()
  return page.getByRole('region', { name: 'Local projects' })
}

try {
  await startServer()
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  const page = await browser.newPage({ viewport: { width: 320, height: 840 } })
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
  let library = await enterWorkspace(page)

  await page.getByLabel('Note title').fill('Source only')
  await page.getByLabel('Paste a note').fill('Create a welcome page for new volunteers.')
  await page.getByRole('button', { name: 'Add note' }).click()
  await page.getByLabel('Add text PDFs').setInputFiles('public/sources/northstar-scope.pdf')
  await page.getByText('northstar-scope.pdf', { exact: true }).waitFor()
  await library.getByLabel('Project name').fill('Saved sources')
  await library.getByRole('button', { name: 'Save project', exact: true }).click()
  await library.getByText('Saved revision 1.', { exact: true }).waitFor()

  const created = await page.request.post(url + '/api/projects', { data: { title: 'Review recovery', snapshot: fixture } })
  assert.equal(created.status(), 201, await created.text())
  library = await enterWorkspace(page)

  async function openReviewedProject() {
    await library.getByRole('option', { name: 'Review recovery' }).waitFor({ state: 'attached' })
    await library.getByLabel('Saved projects').selectOption({ label: 'Review recovery' })
    await library.getByRole('button', { name: 'Open project' }).click()
    await library.getByText(/Opened revision/).waitFor()
    await page.getByRole('navigation', { name: 'Workspace steps' }).getByRole('link', { name: 'Review brief' }).click()
    return page.getByRole('article', { name: 'Draft for review' })
  }

  let draft = await openReviewedProject()
  await draft.getByRole('button', { name: 'Client notes', exact: true }).click()
  assert.equal(await page.locator('.generated-review mark').textContent(), 'June 10')
  await draft.getByRole('radio', { name: 'June 17' }).check()
  await draft.getByRole('button', { name: 'Edit draft' }).click()
  assert.ok(await library.getByRole('button', { name: 'Save new revision' }).isDisabled())
  await draft.getByRole('textbox', { name: 'Project goal item 1' }).fill('Prepare a quick-start guide.')
  await draft.getByRole('button', { name: 'Save edits' }).click()
  await library.getByRole('button', { name: 'Save new revision' }).click()
  await library.getByText('Saved revision 2.', { exact: true }).waitFor()

  await stopServer()
  await startServer()
  library = await enterWorkspace(page)
  draft = await openReviewedProject()
  assert.ok(await draft.getByRole('radio', { name: 'June 17' }).isChecked())
  await draft.getByText('Prepare a quick-start guide.', { exact: true }).waitFor()
  await draft.getByRole('button', { name: 'Team notes', exact: true }).click()
  assert.equal(await page.locator('.generated-review mark').textContent(), 'June 17')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  const pending = page.waitForEvent('download')
  await draft.getByRole('button', { name: 'Export Markdown' }).click()
  const generated = await pending
  const markdown = await readFile(await generated.path(), 'utf8')
  assert.match(markdown, /Prepare a quick-start guide\. — Reviewer-entered/)
  assert.match(markdown, /June 17 — Team notes · Selected by reviewer/)

  await library.getByLabel('Revision history').selectOption('1')
  await library.getByRole('button', { name: 'Open revision' }).click()
  await library.getByText('Opened revision 1.', { exact: true }).waitFor()
  assert.ok(await draft.getByRole('radio', { name: 'June 10' }).isChecked())
  await draft.getByText('Prepare onboarding.', { exact: true }).waitFor()
  await library.getByRole('button', { name: 'Save new revision' }).click()
  await library.getByText('Saved revision 3.', { exact: true }).waitFor()
  assert.equal(await library.getByLabel('Revision history').locator('option').count(), 3)

  await library.getByLabel('Saved projects').selectOption({ label: 'Saved sources' })
  await library.getByRole('button', { name: 'Open project' }).click()
  await library.getByText('Opened revision 1.', { exact: true }).waitFor()
  const workspaceSteps = page.getByRole('navigation', { name: 'Workspace steps' })
  await workspaceSteps.getByRole('link', { name: 'Add sources' }).click()
  await page.getByText('northstar-scope.pdf', { exact: true }).waitFor()
  await workspaceSteps.getByRole('link', { name: 'Find evidence' }).click()
  await page.getByRole('button', { name: 'Deliverables', exact: true }).click()
  await page.getByRole('button', { name: /northstar-scope\.pdf.*Page 1/ }).click()
  assert.match(await page.locator('mark:visible').textContent(), /three case studies/)
  console.log('Verified browser saves, PDF and draft recovery, citations, Markdown export, and revision restore.')
} finally {
  await browser?.close()
  await stopServer()
  if (dirname(resolve(temporary.path)) === resolve(tmpdir())) await temporary.remove()
}
