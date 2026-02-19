import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { extractPdfLinks, getPdfFilename, extractInternalLinks, slugFromUrl } from './scrape-utils.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUTPUT_DIR = join(__dirname, '../data/candidates_raw')

const CANDIDATES: Array<{ id: string; name: string; url: string; extraUrls?: string[]; excludeUrls?: string[]; gotoOptions?: Parameters<import('playwright').Page['goto']>[1] }> = [
  { id: 'ashton',    name: 'Rob Ashton',        url: 'https://robashton.ca' },
  { id: 'johnston',  name: 'Tanille Johnston',   url: 'https://tanille.ca' },
  // lewis/fr is a French mirror of the site — exclude to avoid duplicate content
  { id: 'lewis',     name: 'Avi Lewis',          url: 'https://lewisforleader.ca', excludeUrls: ['https://lewisforleader.ca/fr'] },
  { id: 'mcpherson', name: 'Heather McPherson',  url: 'https://www.heathermcpherson.ca' },
  // mcquail's nav uses fragment links (#page-2 etc.) — sub-pages are not auto-discoverable
  { id: 'mcquail',   name: 'Tony McQuail',       url: 'https://tonymcquailgreenprogressive.ca', extraUrls: ['https://tonymcquailgreenprogressive.ca/four-rs', 'https://tonymcquailgreenprogressive.ca/about-tony', 'https://tonymcquailgreenprogressive.ca/news'], gotoOptions: { waitUntil: 'domcontentloaded' as const, timeout: 60000 } },
]

async function downloadPdfs(candidateId: string, pdfLinks: string[]): Promise<void> {
  for (const pdfUrl of pdfLinks) {
    const filename = getPdfFilename(candidateId, pdfUrl)
    const pdfPath = join(OUTPUT_DIR, filename)
    try {
      const response = await fetch(pdfUrl)
      if (!response.ok) {
        console.warn(`  Skipping PDF ${pdfUrl} — HTTP ${response.status}`)
        continue
      }
      const buffer = Buffer.from(await response.arrayBuffer())
      writeFileSync(pdfPath, buffer)
      console.log(`  Saved PDF → ${pdfPath}`)
    } catch (err) {
      console.warn(`  Failed to download PDF ${pdfUrl}: ${err}`)
    }
  }
}

async function getPageText(page: import('playwright').Page): Promise<string> {
  return page.evaluate(() => document.body.innerText)
}

async function getPageLinks(page: import('playwright').Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('a[href]'))
      .map(a => (a as HTMLAnchorElement).href)
  )
}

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
        // Pass 1: homepage
        await page.goto(candidate.url, candidate.gotoOptions ?? { waitUntil: 'networkidle' })
        const homeText = await getPageText(page)
        const homePath = join(OUTPUT_DIR, `${candidate.id}-home.txt`)
        writeFileSync(homePath, homeText, 'utf-8')
        console.log(`  Saved home (${homeText.length} chars) → ${homePath}`)

        // Wait for JS-rendered nav links before collecting (Squarespace/NationBuilder render nav dynamically)
        try {
          await page.waitForSelector('a[href^="/"], a[href^="http"]', { timeout: 5000 })
        } catch {
          // no linked anchors appeared — proceed with whatever is available
        }
        const homeLinks = await getPageLinks(page)
        await downloadPdfs(candidate.id, extractPdfLinks(homeLinks))

        // Pass 2: internal sub-pages (auto-discovered + any manually specified extras, minus exclusions)
        const excludeSet = new Set(candidate.excludeUrls ?? [])
        const internalLinks = [
          ...extractInternalLinks(page.url(), homeLinks),
          ...(candidate.extraUrls ?? []),
        ].filter(u => !excludeSet.has(u))
        console.log(`  Found ${internalLinks.length} internal link(s)`)

        for (const subUrl of internalLinks) {
          const slug = slugFromUrl(subUrl)
          const subPage = await context.newPage()
          try {
            await subPage.goto(subUrl, candidate.gotoOptions ?? { waitUntil: 'networkidle' })
            const subText = await getPageText(subPage)
            const subPath = join(OUTPUT_DIR, `${candidate.id}-${slug}.txt`)
            writeFileSync(subPath, subText, 'utf-8')
            console.log(`  Saved ${slug} (${subText.length} chars) → ${subPath}`)

            const subLinks = await getPageLinks(subPage)
            await downloadPdfs(candidate.id, extractPdfLinks(subLinks))
          } catch (err) {
            console.error(`  Failed to scrape ${subUrl}: ${err}`)
          } finally {
            await subPage.close()
          }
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
