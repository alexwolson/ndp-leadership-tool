# Scraper Multi-Page Crawl — Design Document

**Date:** 2026-02-18

## Problem

The existing scraper visits only the homepage of each candidate's site. Policy content lives on sub-pages (e.g. `/ideas`, `/platform`) that are not captured, leaving some candidates with very thin data.

## Design

### Crawl Strategy

For each candidate, a two-pass crawl:

1. **Pass 1 — Homepage:** Navigate to the root URL, extract `document.body.innerText`, save as `data/candidates_raw/<id>-home.txt`
2. **Pass 2 — Sub-pages:** Collect all `<a href>` values from the homepage that are internal (same origin, HTTP/HTTPS, not pure anchors `#...`), deduplicate them into a Set, then visit each one and save its text as `data/candidates_raw/<id>-<slug>.txt`

The slug is the last non-empty path segment of the URL (e.g. `/ideas` → `ideas`, `/platform/housing` → `housing`). The homepage slug is `home`.

PDFs linked from any page are downloaded alongside (unchanged from existing behaviour).

### Output Example

```
data/candidates_raw/
  lewis-home.txt
  lewis-ideas.txt
  lewis-about.txt
  lewis-endorsements.txt
  ashton-home.txt
  ashton-platform.txt
  ...
```

### Implementation Changes

**`scripts/scrape-utils.ts`** — two new exported functions:

- `extractInternalLinks(pageUrl: string, links: string[]): string[]`
  Filters a list of hrefs to those that share the same origin as `pageUrl`, are not pure fragment links (`#`), and use an HTTP(S) scheme.

- `slugFromUrl(url: string): string`
  Returns the last non-empty path segment of the URL, or `'home'` if the path is `/` or empty.

Existing `extractPdfLinks` and `getPdfFilename` are unchanged.

**`scripts/scrape-candidates.ts`** — updated main loop:

```
for each candidate:
  visit homepage
  save <id>-home.txt
  collect internal links → deduplicate into Set
  for each link:
    visit page
    save <id>-<slug>.txt
    collect PDFs → download
```

PDFs should be collected from all pages (homepage and sub-pages).

### Tests

New tests added to `scripts/scrape-utils.test.ts` for:
- `extractInternalLinks`: filters out external, anchor-only, mailto, tel links; keeps same-origin HTTP links
- `slugFromUrl`: root path → `'home'`; single segment → that segment; nested path → last segment
