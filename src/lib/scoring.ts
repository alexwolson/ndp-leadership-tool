// src/lib/scoring.ts
import type { Issue, IssueAnswer, Candidate, Importance } from '../types'

const IMPORTANCE_WEIGHT: Record<Importance, number> = {
  low: 0.5,
  normal: 1,
  high: 2,
}

/**
 * Converts a rank index (0 = top preference) within a ranked set of size n
 * to a score in [-1, +1]. Rank 0 → +1, rank n-1 → -1, linearly interpolated.
 * If only one candidate is ranked, they receive +1.
 */
function rankToScore(rankIndex: number, n: number): number {
  if (n === 1) return 1
  return 1 - (2 * rankIndex) / (n - 1)
}

export function computeAlignmentScores(
  issues: Issue[],
  answers: Record<string, IssueAnswer>,
  candidates: Candidate[]
): Record<string, number> {
  const rawScores: Record<string, number> = {}
  const maxPossible: Record<string, number> = {}

  for (const c of candidates) {
    rawScores[c.id] = 0
    maxPossible[c.id] = 0
  }

  for (const issue of issues) {
    const answer = answers[issue.id]
    if (!answer || answer.ranking.length === 0) continue

    const weight = IMPORTANCE_WEIGHT[answer.importance ?? 'normal']
    const n = answer.ranking.length

    for (const c of candidates) {
      const rankIndex = answer.ranking.indexOf(c.id)
      if (rankIndex === -1) continue // unranked — neutral, excluded from denominator

      const score = rankToScore(rankIndex, n)
      rawScores[c.id] += score * weight
      maxPossible[c.id] += weight
    }
  }

  // Normalise to 0–100. Raw scores range from -maxPossible to +maxPossible.
  // Map: (-max → 0), (0 → 50), (+max → 100)
  const result: Record<string, number> = {}
  for (const c of candidates) {
    if (maxPossible[c.id] === 0) {
      result[c.id] = 50
    } else {
      result[c.id] = Math.round(
        ((rawScores[c.id] / maxPossible[c.id] + 1) / 2) * 100
      )
    }
  }
  return result
}
