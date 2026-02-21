import { describe, it, expect } from 'vitest'
import { getFilteredIssues } from './filter-issues'
import type { Issue } from '../types'

function makeIssue(id: string, gain: number): Issue {
  return { id, problem: id, context: '', informationGain: gain, bundles: [] }
}

const issues = [
  makeIssue('a', 1.0),
  makeIssue('b', 0.8),
  makeIssue('c', 0.6),
  makeIssue('d', 0.4),
  makeIssue('e', 0.2),
]

describe('getFilteredIssues', () => {
  it('quick returns issues with informationGain >= 0.8', () => {
    expect(getFilteredIssues(issues, 'quick').map(i => i.id)).toEqual(['a', 'b'])
  })

  it('standard returns issues with informationGain >= 0.6', () => {
    expect(getFilteredIssues(issues, 'standard').map(i => i.id)).toEqual(['a', 'b', 'c'])
  })

  it('full returns all issues regardless of gain', () => {
    expect(getFilteredIssues(issues, 'full')).toHaveLength(5)
  })

  it('preserves original order', () => {
    const shuffled = [makeIssue('x', 0.6), makeIssue('y', 1.0), makeIssue('z', 0.8)]
    expect(getFilteredIssues(shuffled, 'quick').map(i => i.id)).toEqual(['y', 'z'])
  })
})
