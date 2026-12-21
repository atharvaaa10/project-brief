import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://127.0.0.1:4173/'
const previews = process.env.PROJECT_BRIEF_PREVIEW_DIR
const browser = await chromium.launch({ channel: 'msedge', headless: true })
if (previews) await mkdir(previews, { recursive: true })

try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    const errors = []
    const requests = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (request) => requests.push(request.url()))
    await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }))
    assert.equal((await page.goto(url)).status(), 200)
    await page.getByRole('heading', { name: 'From sources to a reviewed brief.' }).waitFor()
    await page.locator('.hero-art').evaluate((image) => image.decode())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (previews && width !== 320) await page.screenshot({ path: join(previews, 'project-brief-home-' + width + '.png'), fullPage: true })

    await page.getByRole('link', { name: 'Take the quick guide' }).click()
    const guide = page.getByRole('region', { name: 'Quick guide' })
    await guide.getByRole('heading', { name: 'Add source material' }).waitFor()
    await guide.getByRole('button', { name: 'Next step' }).click()
    await guide.getByRole('heading', { name: 'Find evidence' }).waitFor()
    await guide.getByRole('button', { name: 'Next step' }).click()
    await guide.getByText(/downloads about 300 MB/).waitFor()
    if (previews && width === 1440) await page.screenshot({ path: join(previews, 'project-brief-guide.png'), fullPage: true })

    await guide.getByRole('link', { name: 'Open example' }).click()
    await page.getByRole('heading', { name: 'Northstar website redesign' }).waitFor()
    const date = page.getByRole('region', { name: 'Launch date', exact: true })
    await date.getByRole('button', { name: 'Kickoff notes' }).focus()
    await page.keyboard.press('Enter')
    assert.match(await page.locator('mark:visible').textContent(), /June 17/)
    if (previews && width === 1440) await page.screenshot({ path: join(previews, 'project-brief-example.png'), fullPage: true })
    await date.getByRole('radio', { name: 'June 17' }).check()
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export Markdown' }).click()
    const markdown = await readFile(await (await pending).path(), 'utf8')
    assert.match(markdown, /June 17.+reviewer decision/)

    await page.goBack()
    await guide.getByRole('heading', { name: 'Generate and review' }).waitFor()
    await guide.getByRole('button', { name: 'Next step' }).click()
    await guide.getByRole('link', { name: 'Open workspace' }).click()

    const steps = page.getByRole('navigation', { name: 'Workspace steps' })
    await page.getByRole('heading', { name: 'Add your sources' }).waitFor()
    await page.getByLabel('Note title').fill('Client notes')
    await page.getByLabel('Paste a note').fill('Launch deadline: June 17.')
    await page.getByRole('button', { name: 'Add note' }).click()
    await page.getByRole('list', { name: 'Imported sources' }).getByText('Client notes').waitFor()
    if (width === 1440) {
      const pdf = await readFile('public/sources/northstar-scope.pdf')
      const transfer = await page.evaluateHandle((encoded) => {
        const files = new DataTransfer()
        const data = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0))
        files.items.add(new File([data], 'scope.pdf', { type: 'application/pdf' }))
        return files
      }, pdf.toString('base64'))
      await page.locator('.dropzone').dispatchEvent('drop', { dataTransfer: transfer })
      await page.getByRole('list', { name: 'Imported sources' }).getByText('scope.pdf').waitFor()
      await transfer.dispose()
    }
    if (previews && width === 1440) await page.screenshot({ path: join(previews, 'project-brief-workspace.png'), fullPage: true })
    await steps.getByRole('link', { name: 'Find evidence' }).click()
    await page.getByRole('button', { name: 'Launch date', exact: true }).click()
    await page.getByRole('button', { name: /Client notes.*June 17/ }).click()
    assert.match(await page.locator('mark:visible').textContent(), /June 17/)
    await steps.getByRole('link', { name: 'Review brief' }).click()
    await page.getByText('Live generation requires a WebGPU browser.', { exact: false }).waitFor()
    assert.ok(await page.getByRole('button', { name: 'Generate brief', exact: true }).isDisabled())
    await steps.getByRole('link', { name: 'Add sources' }).click()
    await page.getByRole('list', { name: 'Imported sources' }).getByText('Client notes').waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.deepEqual(errors, [])
    assert.deepEqual(requests.filter((request) => /huggingface|on-device-model|draft\.worker|\/api\/projects/i.test(request)), [])
    console.log('Navigation, tutorial, citations, editing context, and fallback passed at ' + width + 'px.')
    await page.close()
  }
  const deepLink = await browser.newPage()
  await deepLink.goto(new URL('#/workspace/evidence', url).href)
  await deepLink.getByRole('heading', { name: 'Find supporting evidence' }).waitFor()
  console.log('Direct workspace links open correctly.')
} finally {
  await browser.close()
}
