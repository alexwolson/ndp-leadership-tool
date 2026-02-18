export function extractPdfLinks(links: string[]): string[] {
  return links.filter(href => href.toLowerCase().endsWith('.pdf'))
}

export function getPdfFilename(candidateId: string, pdfUrl: string): string {
  const url = new URL(pdfUrl)
  const basename = url.pathname.split('/').filter(Boolean).pop() ?? 'document.pdf'
  return `${candidateId}-${basename}`
}
