# Candidate Scraper Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a Playwright-based script that visits each NDP leadership candidate's website, saves visible page text to `data/candidates_raw/<id>.txt`, and downloads any directly linked PDFs to `data/candidates_raw/<id>-<filename>.pdf`.

**Architecture:** A single `scripts/scrape-candidates.ts` orchestrates everything. Pure utility functions (`extractPdfLinks`, `getPdfFilename`) live in `scripts/scrape-utils.ts` so they can be unit tested without pulling in Playwright. The main script launches one Chromium instance, visits each of the 5 hardcoded candidate sites sequentially, and writes output files.

**Tech Stack:** TypeScript, tsx (already installed), Playwright (new devDep), Node.js built-in `fs` and `fetch`

---

### Task 1: Install Playwright and add npm script

**Files:**
- Modify: `package.json`

**Step 1: Install the playwright package**

```bash
npm install --save-dev playwright
```

Expected: `playwright` appears in `devDependencies` in `package.json`.

**Step 2: Install Chromium browser binaries**

```bash
npx playwright install chromium
```

Expected: Output like `Downloading Chromium ...` — this is a ~150MB one-time download.

**Step 3: Add the scrape script to package.json**

In `package.json`, add to the `"scripts"` block:

```json
"scrape": "tsx scripts/scrape-candidates.ts"
```

**Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: install playwright for candidate scraper"
```

---

### Task 2: Write utility functions with tests

**Files:**
- Create: `scripts/scrape-utils.ts`
- Create: `scripts/scrape-utils.test.ts`

**Step 1: Write the failing tests**

Create `scripts/scrape-utils.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { extractPdfLinks, getPdfFilename } from './scrape-utils'

describe('extractPdfLinks', () => {
  it('returns only hrefs ending in .pdf', () => {
    const links = [
      'https://example.com/page',
      'https://example.com/platform.pdf',
      'https://example.com/image.png',
      'https://example.com/manifesto.PDF',
    ]
    expect(extractPdfLinks(links)).toEqual([
      'https://example.com/platform.pdf',
      'https://example.com/manifesto.PDF',
    ])
  })

  it('returns empty array when no pdfs', () => {
    expect(extractPdfLinks(['https://example.com/page'])).toEqual([])
  })

  it('returns empty array for empty input', () => {
    expect(extractPdfLinks([])).toEqual([])
  })
})

describe('getPdfFilename', () => {
  it('prefixes candidate id to the pdf basename', () => {
    expect(getPdfFilename('johnston', 'https://tanille.ca/platform.pdf'))
      .toBe('johnston-platform.pdf')
  })

  it('uses only the last path segment', () => {
    expect(getPdfFilename('lewis', 'https://lewisforleader.ca/docs/policy/2026-platform.pdf'))
      .toBe('lewis-2026-platform.pdf')
  })

  it('falls back to document.pdf when url has no filename', () => {
    expect(getPdfFilename('ashton', 'https://robashton.ca/'))
      .toBe('ashton-document.pdf')
  })
})
```

**Step 2: Run tests to confirm they fail**

```bash
npm test -- scripts/scrape-utils.test.ts
```

Expected: FAIL — `Cannot find module './scrape-utils'`

**Step 3: Implement the utility functions**

Create `scripts/scrape-utils.ts`:

```typescript
export function extractPdfLinks(links: string[]): string[] {
  return links.filter(href => href.toLowerCase().endsWith('.pdf'))
}

export function getPdfFilename(candidateId: string, pdfUrl: string): string {
  const url = new URL(pdfUrl)
  const basename = url.pathname.split('/').filter(Boolean).pop() ?? 'document.pdf'
  return `${candidateId}-${basename}`
}
```

**Step 4: Run tests to confirm they pass**

```bash
npm test -- scripts/scrape-utils.test.ts
```

Expected: PASS — 6 tests pass

**Step 5: Commit**

```bash
git add scripts/scrape-utils.ts scripts/scrape-utils.test.ts
git commit -m "feat: add scraper utility functions with tests"
```

---

### Task 3: Write the main scraper script

**Files:**
- Create: `scripts/scrape-candidates.ts`

**Step 1: Create the script**

Create `scripts/scrape-candidates.ts`:

```typescript
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { extractPdfLinks, getPdfFilename } from './scrape-utils.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUTPUT_DIR = join(__dirname, '../data/candidates_raw')

const CANDIDATES = [
  { id: 'ashton',    name: 'Rob Ashton',        url: 'https://robashton.ca' },
  { id: 'johnston',  name: 'Tanille Johnston',   url: 'https://tanille.ca' },
  { id: 'lewis',     name: 'Avi Lewis',          url: 'https://lewisforleader.ca' },
  { id: 'mcpherson', name: 'Heather McPherson',  url: 'https://heathermcpherson.ca' },
  { id: 'mcquail',   name: 'Tony McQuail',       url: 'https://tonymcquailgreenprogressive.ca' },
]

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const browser = await chromium.launch()
  const context = await browser.newContext()

  for (const candidate of CANDIDATES) {
    console.log(`\nScraping ${candidate.name} (${candidate.url})...`)
    const page = await context.newPage()

    await page.goto(candidate.url, { waitUntil: 'networkidle' })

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

    await page.close()
  }

  await browser.close()
  console.log('\nDone.')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(console.error)
}
```

**Step 2: Run the full test suite to confirm nothing broke**

```bash
npm test
```

Expected: All existing tests pass (no regressions).

**Step 3: Commit**

```bash
git add scripts/scrape-candidates.ts
git commit -m "feat: add candidate website scraper"
```

---

### Task 4: Verify the scraper runs end-to-end

**Step 1: Run the scraper**

```bash
npm run scrape
```

Expected: Console output like:
```
Scraping Rob Ashton (https://robashton.ca)...
  Saved text (XXXX chars) → .../data/candidates_raw/ashton.txt
  Found N PDF link(s)
  ...
Scraping Tanille Johnston (https://tanille.ca)...
...
Done.
```

**Step 2: Verify output files exist**

```bash
ls -lh data/candidates_raw/
```

Expected: At minimum, 5 `.txt` files (one per candidate). Any linked PDFs appear alongside them.

**Step 3: Spot-check text content**

```bash
head -50 data/candidates_raw/lewis.txt
```

Expected: Real page content — candidate's name, policy language, navigation items.

**Step 4: Commit output**

The `.txt` files (and any PDFs) should be committed so the AI extraction step can run without re-scraping.

```bash
git add data/candidates_raw/
git commit -m "data: add scraped candidate website text"
```

---

## Notes

- `data/candidates_raw/` may need to be removed from `.gitignore` if it's currently excluded. Check with `cat .gitignore` before the final commit.
- The `networkidle` wait strategy means each page waits until there are no network requests for 500ms. On slow sites this can take 10–30 seconds per candidate — that's expected.
- If `tonymcquailgreenprogressive.ca` has issues (timeout, JS errors), add a `timeout: 60000` option to `page.goto(...)`.
