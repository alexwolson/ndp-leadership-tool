// src/lib/scoring.ts
import type { Issue, CompassAnswer, Candidate, Position, Importance } from '../types'

const POSITION_VALUE: Record<Exclude<Position, 'unknown'>, number> = {
  agree: 1,
  neutral: 0,
  disagree: -1,
}

const IMPORTANCE_WEIGHT: Record<Importance, number> = {
  low: 0.5,
  normal: 1,
  high: 2,
}

export function computeAlignmentScores(
  issues: Issue[],
  answers: Record<string, CompassAnswer>,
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
    if (!answer || answer.position === null || answer.position === 'unknown') continue

    const weight = IMPORTANCE_WEIGHT[answer.importance ?? 'normal']
    const userVal = POSITION_VALUE[answer.position]

    for (const c of candidates) {
      const candidatePos = issue.positions[c.id]
      if (candidatePos === undefined || candidatePos === 'unknown') continue

      const candidateVal = POSITION_VALUE[candidatePos]
      rawScores[c.id] += userVal * candidateVal * weight
      maxPossible[c.id] += weight
    }
  }

  // Normalize to 0–100. Raw scores range from -maxPossible to +maxPossible.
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
