import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { sourceLimits, type SourcePage } from './retrieval'

GlobalWorkerOptions.workerSrc = workerUrl

export class PdfInputError extends Error {}

export async function readPdf(file: File): Promise<SourcePage[]> {
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useWorkerFetch: false,
  })
  try {
    const document = await task.promise
    if (document.numPages > sourceLimits.pdfPages) {
      throw new PdfInputError('This PDF has more than 30 pages. Import a shorter excerpt.')
    }

    const pages: SourcePage[] = []
    let characterCount = 0
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '')
        .join('')
        .replace(/[ \t]+\n/g, '\n')
        .trim()
      characterCount += text.length
      if (characterCount > sourceLimits.sourceCharacters) {
        throw new PdfInputError('This PDF has more than 80,000 extracted characters. Import a shorter excerpt.')
      }
      if (text) pages.push({ number, text })
    }

    if (!pages.length) {
      throw new PdfInputError('No selectable text found. Paste the text or use a text-based PDF.')
    }
    return pages
  } finally {
    await task.destroy()
  }
}
