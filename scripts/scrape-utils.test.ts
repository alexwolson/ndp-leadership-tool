import { describe, it, expect } from 'vitest'
import { extractPdfLinks, getPdfFilename, extractInternalLinks, slugFromUrl } from './scrape-utils'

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

  it('filters out unparseable non-http schemes (mailto, tel)', () => {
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

  it('excludes the current page url from results', () => {
    expect(extractInternalLinks('https://lewisforleader.ca', [
      'https://lewisforleader.ca',
      'https://lewisforleader.ca/',
      'https://lewisforleader.ca/ideas',
    ])).toEqual(['https://lewisforleader.ca/ideas'])
  })
})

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

  it('handles trailing slash correctly', () => {
    expect(slugFromUrl('https://lewisforleader.ca/ideas/')).toBe('ideas')
  })
})
