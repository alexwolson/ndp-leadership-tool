import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { extractPdfLinks, getPdfFilename } from './scrape-utils.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUTPUT_DIR = join(__dirname, '../data/candidates_raw')

const CANDIDATES: Array<{ id: string; name: string; url: string; gotoOptions?: Parameters<import('playwright').Page['goto']>[1] }> = [
  { id: 'ashton',    name: 'Rob Ashton',        url: 'https://robashton.ca' },
  { id: 'johnston',  name: 'Tanille Johnston',   url: 'https://tanille.ca' },
  { id: 'lewis',     name: 'Avi Lewis',          url: 'https://lewisforleader.ca' },
  { id: 'mcpherson', name: 'Heather McPherson',  url: 'https://heathermcpherson.ca' },
  { id: 'mcquail',   name: 'Tony McQuail',       url: 'https://tonymcquailgreenprogressive.ca', gotoOptions: { waitUntil: 'domcontentloaded' as const, timeout: 60000 } },
]

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const browser = await chromium.launch({
    args: ['--disable-http2'],
  })
  try {
    const context = await browser.newContext()

    for (const candidate of CANDIDATES) {
      console.log(`\nScraping ${candidate.name} (${candidate.url})...`)
      const page = await context.newPage()
      try {
        await page.goto(candidate.url, candidate.gotoOptions ?? { waitUntil: 'networkidle' })

        // Save visible text
        const text = await page.evaluate(() => document.body.innerText)
        const txtPath = join(OUTPUT_DIR, `${candidate.id}.txt`)
        writeFileSync(txtPath, text, 'utf-8')
        console.log(`  Saved text (${text.length} chars) → ${txtPath}`)

        // Find and download PDFs
        const hrefs: string[] = await page.evaluate(() =>
          Array.from(document.querySelectorAll('a[href]'))
            .map(a => (a as HTMLAnchorElement).href)
        )
        const pdfLinks = extractPdfLinks(hrefs)
        console.log(`  Found ${pdfLinks.length} PDF link(s)`)

        for (const pdfUrl of pdfLinks) {
          const filename = getPdfFilename(candidate.id, pdfUrl)
          const pdfPath = join(OUTPUT_DIR, filename)
          const response = await fetch(pdfUrl)
          if (!response.ok) {
            console.warn(`  Skipping ${pdfUrl} — HTTP ${response.status}`)
            continue
          }
          const buffer = Buffer.from(await response.arrayBuffer())
          writeFileSync(pdfPath, buffer)
          console.log(`  Saved PDF → ${pdfPath}`)
        }
      } catch (err) {
        console.error(`  Failed to scrape ${candidate.name}: ${err}`)
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }

  console.log('\nDone.')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(console.error)
}
