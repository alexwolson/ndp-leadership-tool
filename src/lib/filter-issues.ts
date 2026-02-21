import type { Issue } from '../types'

export type Depth = 'quick' | 'standard' | 'full'

const THRESHOLDS: Record<Depth, number> = {
  quick: 0.8,
  standard: 0.6,
  full: 0,
}

export function getFilteredIssues(issues: Issue[], depth: Depth): Issue[] {
  const threshold = THRESHOLDS[depth]
  return issues.filter(i => i.informationGain >= threshold)
}
