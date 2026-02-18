export function extractPdfLinks(links: string[]): string[] {
  return links.filter(href => href.toLowerCase().endsWith('.pdf'))
}

export function getPdfFilename(candidateId: string, pdfUrl: string): string {
  const url = new URL(pdfUrl)
  const basename = url.pathname.split('/').filter(Boolean).pop() ?? 'document.pdf'
  return `${candidateId}-${basename}`
}

export function extractInternalLinks(pageUrl: string, links: string[]): string[] {
  const origin = new URL(pageUrl).origin
  const pageUrlNormalized = (() => { const u = new URL(pageUrl); u.hash = ''; return u.toString() })()
  const seen = new Set<string>([pageUrlNormalized])
  const result: string[] = []
  for (const href of links) {
    try {
      const url = new URL(href)
      if (url.origin !== origin) continue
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

// Note: slugs are not reversible — '/a-b' and '/a/b' both produce 'a-b'.
// This is acceptable for generating unique-enough output filenames.
export function slugFromUrl(url: string): string {
  const segments = new URL(url).pathname.split('/').filter(Boolean)
  return segments.length === 0 ? 'home' : segments.join('-')
}
