# Scraper Multi-Page Crawl Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extend the candidate scraper to follow all internal links one level deep from each homepage, saving each page as a separate `<id>-<slug>.txt` file instead of a single homepage-only file.

**Architecture:** Two new pure utility functions (`extractInternalLinks`, `slugFromUrl`) are added to `scripts/scrape-utils.ts` and tested. The main loop in `scripts/scrape-candidates.ts` is updated to do a two-pass crawl: visit homepage → collect internal links → visit each sub-page. Old single-page `.txt` files are replaced by the new per-page files.

**Tech Stack:** TypeScript, tsx, Playwright (already installed), Node.js fs/url

---

### Task 1: Add and test new utility functions

**Files:**
- Modify: `scripts/scrape-utils.ts`
- Modify: `scripts/scrape-utils.test.ts`

**Step 1: Write failing tests for `extractInternalLinks`**

Add these tests to `scripts/scrape-utils.test.ts` (after the existing `getPdfFilename` describe block):

```typescript
describe('extractInternalLinks', () => {
  it('keeps same-origin http links', () => {
    expect(extractInternalLinks('https://lewisforleader.ca', [
      'https://lewisforleader.ca/ideas',
      'https://lewisforleader.ca/about',
    ])).toEqual([
      'https://lewisforleader.ca/ideas',
      'https://lewisforleader.ca/about',
    ])
  })

  it('filters out external links', () => {
    expect(extractInternalLinks('https://lewisforleader.ca', [
      'https://lewisforleader.ca/ideas',
      'https://external.com/page',
    ])).toEqual(['https://lewisforleader.ca/ideas'])
  })

  it('filters out non-http schemes', () => {
    expect(extractInternalLinks('https://lewisforleader.ca', [
      'https://lewisforleader.ca/ideas',
      'mailto:avi@example.com',
      'tel:+16135551234',
    ])).toEqual(['https://lewisforleader.ca/ideas'])
  })

  it('strips fragments and deduplicates', () => {
    expect(extractInternalLinks('https://lewisforleader.ca', [
      'https://lewisforleader.ca/ideas#section1',
      'https://lewisforleader.ca/ideas#section2',
      'https://lewisforleader.ca/ideas',
    ])).toEqual(['https://lewisforleader.ca/ideas'])
  })

  it('returns empty array for empty input', () => {
    expect(extractInternalLinks('https://lewisforleader.ca', [])).toEqual([])
  })
})
```

Also add the import to the top of the test file:

```typescript
import { extractPdfLinks, getPdfFilename, extractInternalLinks, slugFromUrl } from './scrape-utils'
```

And add tests for `slugFromUrl`:

```typescript
describe('slugFromUrl', () => {
  it('returns home for root path', () => {
    expect(slugFromUrl('https://lewisforleader.ca')).toBe('home')
    expect(slugFromUrl('https://lewisforleader.ca/')).toBe('home')
  })

  it('returns the path segment for a single-level path', () => {
    expect(slugFromUrl('https://lewisforleader.ca/ideas')).toBe('ideas')
  })

  it('joins segments with dashes for nested paths', () => {
    expect(slugFromUrl('https://lewisforleader.ca/platform/housing')).toBe('platform-housing')
  })
})
```

**Step 2: Run tests to confirm they fail**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && npm test -- scripts/scrape-utils.test.ts
```

Expected: FAIL — `extractInternalLinks is not a function` (or similar)

**Step 3: Implement the two new functions**

Add to `scripts/scrape-utils.ts`:

```typescript
export function extractInternalLinks(pageUrl: string, links: string[]): string[] {
  const origin = new URL(pageUrl).origin
  const seen = new Set<string>()
  const result: string[] = []
  for (const href of links) {
    try {
      const url = new URL(href)
      if (url.origin !== origin) continue
      if (!url.protocol.startsWith('http')) continue
      url.hash = ''
      const normalized = url.toString()
      if (seen.has(normalized)) continue
      seen.add(normalized)
      result.push(normalized)
    } catch {
      // invalid URL — skip
    }
  }
  return result
}

export function slugFromUrl(url: string): string {
  const segments = new URL(url).pathname.split('/').filter(Boolean)
  return segments.length === 0 ? 'home' : segments.join('-')
}
```

**Step 4: Run tests to confirm they pass**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && npm test -- scripts/scrape-utils.test.ts
```

Expected: PASS — all tests (6 existing + 8 new = 14 total) pass

**Step 5: Commit**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && git add scripts/scrape-utils.ts scripts/scrape-utils.test.ts && git commit -m "feat: add extractInternalLinks and slugFromUrl utilities

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Task 2: Update the main scraper to do a multi-page crawl

**Files:**
- Modify: `scripts/scrape-candidates.ts`

**Step 1: Read the current file**

Read `scripts/scrape-candidates.ts` to understand the current structure before editing.

**Step 2: Replace the file with the updated version**

Replace `scripts/scrape-candidates.ts` entirely with:

```typescript
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { extractPdfLinks, getPdfFilename, extractInternalLinks, slugFromUrl } from './scrape-utils.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUTPUT_DIR = join(__dirname, '../data/candidates_raw')

const CANDIDATES: Array<{ id: string; name: string; url: string; gotoOptions?: Parameters<import('playwright').Page['goto']>[1] }> = [
  { id: 'ashton',    name: 'Rob Ashton',        url: 'https://robashton.ca' },
  { id: 'johnston',  name: 'Tanille Johnston',   url: 'https://tanille.ca' },
  { id: 'lewis',     name: 'Avi Lewis',          url: 'https://lewisforleader.ca' },
  { id: 'mcpherson', name: 'Heather McPherson',  url: 'https://heathermcpherson.ca' },
  { id: 'mcquail',   name: 'Tony McQuail',       url: 'https://tonymcquailgreenprogressive.ca', gotoOptions: { waitUntil: 'domcontentloaded' as const, timeout: 60000 } },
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

        const homeLinks = await getPageLinks(page)
        await downloadPdfs(candidate.id, extractPdfLinks(homeLinks))

        // Pass 2: internal sub-pages
        const internalLinks = extractInternalLinks(candidate.url, homeLinks)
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
```

**Step 3: Run the full test suite**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && npm test
```

Expected: All 22 tests still pass (scrape-candidates.ts has no unit tests, just integration).

**Step 4: Commit**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && git add scripts/scrape-candidates.ts && git commit -m "feat: crawl all internal links one level deep per candidate

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

### Task 3: Run end-to-end, replace old data files

**Step 1: Run the scraper**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && npm run scrape
```

This will take several minutes — `networkidle` waits 500ms after all network activity on each page. Watch for any error lines.

**Step 2: Verify output**

```bash
ls /Users/alex/code/personal/ndp-leadership-tool/data/candidates_raw/
```

Expected: Multiple `<id>-<slug>.txt` files per candidate. At minimum `lewis-home.txt`, `lewis-ideas.txt`. McQuail will have fewer pages due to `domcontentloaded`.

**Step 3: Spot-check a sub-page**

```bash
head -40 /Users/alex/code/personal/ndp-leadership-tool/data/candidates_raw/lewis-ideas.txt
```

Expected: Real policy content — not just nav chrome.

**Step 4: Remove the old single-page `.txt` files**

The old files (`ashton.txt`, `johnston.txt`, etc.) are now stale — replaced by the per-page files. Remove them:

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && rm data/candidates_raw/ashton.txt data/candidates_raw/johnston.txt data/candidates_raw/lewis.txt data/candidates_raw/mcpherson.txt data/candidates_raw/mcquail.txt
```

**Step 5: Commit all changes**

```bash
cd /Users/alex/code/personal/ndp-leadership-tool && git add -A data/candidates_raw/ && git commit -m "data: replace single-page scrapes with multi-page per-candidate files

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>"
```

---

## Notes

- The `extractInternalLinks` function strips URL fragments (`#section`) before deduplicating, so `/ideas#intro` and `/ideas#outro` are treated as the same page.
- `slugFromUrl` joins all path segments with `-`, so `/platform/housing` → `platform-housing`. This avoids filename collisions between pages at different depths.
- If a candidate has many pages (>20), the scrape for that candidate may take 5+ minutes due to `networkidle`. This is expected.
- McQuail uses `domcontentloaded` to avoid timeouts — its sub-pages will use the same strategy automatically.
