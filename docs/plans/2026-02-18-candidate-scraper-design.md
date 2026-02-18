# Candidate Scraper — Design Document

**Date:** 2026-02-18

## Overview

A TypeScript script that uses Playwright to scrape visible text and download linked PDFs from each NDP leadership candidate's website. Output files feed into the existing `extract-positions.ts` pipeline.

---

## Candidates

| ID | Name | URL |
|---|---|---|
| `ashton` | Rob Ashton | https://robashton.ca |
| `johnston` | Tanille Johnston | https://tanille.ca |
| `lewis` | Avi Lewis | https://lewisforleader.ca |
| `mcpherson` | Heather McPherson | https://heathermcpherson.ca |
| `mcquail` | Tony McQuail | https://tonymcquailgreenprogressive.ca |

---

## Scraping Approach

**Strategy:** Playwright (Chromium headless) for all 5 sites. Uniform approach — handles both static HTML and JS-rendered pages.

**Execution:** Sequential. One browser instance shared across all candidates.

**Wait strategy:** `waitUntil: 'networkidle'` for all sites. Handles JS-rendered content correctly without special-casing.

**Text extraction:** `document.body.innerText` — captures all visible text as a user would see it, ignoring scripts and styles. Navigation/footer boilerplate is left in; the downstream AI extraction step handles it.

**PDF handling:**
1. After loading the page, collect all `<a href>` values ending in `.pdf`
2. Download each PDF via `fetch`
3. Save to `data/candidates_raw/<id>-<filename>.pdf`

---

## Output Layout

```
data/candidates_raw/
  ashton.txt
  johnston.txt
  lewis.txt
  mcpherson.txt
  mcquail.txt
  johnston-platform.pdf     ← if a PDF link is found on the page
  mcquail-manifesto.pdf     ← etc.
```

---

## Implementation

**File:** `scripts/scrape-candidates.ts`

**New dependency:** `playwright` (devDependency)

**New npm script:** `"scrape": "tsx scripts/scrape-candidates.ts"`

**One-time browser install:** `npx playwright install chromium`

**Candidates list:** Hardcoded in the script. Does not read from or write to `candidates-config.json`.

---

## Integration with Existing Pipeline

This script populates `data/candidates_raw/` with `.txt` files. The existing `extract-positions.ts` currently prompts for manual text paste — it should subsequently be updated to read from these files instead.
