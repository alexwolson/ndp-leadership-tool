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
