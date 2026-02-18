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
