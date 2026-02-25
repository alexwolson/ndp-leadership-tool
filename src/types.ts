// src/types.ts

export type Importance = 'low' | 'normal' | 'high'

export type Candidate = {
  id: string
  name: string
  photo: string      // path to image in /public
  website: string
  tagline: string
}

export type Statement = {
  source: string
  quote: string
}

export type ApproachBundle = {
  candidateId: string   // internal only — not shown in UI
  headline: string      // one-sentence summary of all planks
  statements: Statement[]  // sourced claims (below-the-fold detail)
}

export type Issue = {
  id: string
  problem: string       // e.g. "Housing affordability"
  context: string       // 1–2 sentence framing
  bundles: ApproachBundle[]
  informationGain: number
}

export type IssueAnswer = {
  ranking: string[]     // candidateIds in order, most preferred first
  importance: Importance
}

export type ComparisonResult = {
  a: string      // candidateId
  b: string      // candidateId
  winner: string // candidateId
}

export type Screen = 'landing' | 'compass-intro' | 'compass' | 'pairwise-intro' | 'pairwise' | 'ranking'
