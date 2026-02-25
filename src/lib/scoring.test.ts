import { describe, it, expect } from 'vitest'
import { computeAlignmentScores } from './scoring'
import type { Issue, IssueAnswer, Candidate } from '../types'

const candidates: Candidate[] = [
  { id: 'a', name: 'Alice', photo: '', website: '', tagline: '' },
  { id: 'b', name: 'Bob', photo: '', website: '', tagline: '' },
  { id: 'c', name: 'Carol', photo: '', website: '', tagline: '' },
]

const issue: Issue = {
  id: 'housing',
  problem: 'Housing',
  context: 'Test issue',
  informationGain: 1,
  bundles: [
    { candidateId: 'a', headline: 'Build public housing', statements: [{ source: 'test', quote: 'Build public housing' }] },
    { candidateId: 'b', headline: 'Ban corporate landlords', statements: [{ source: 'test', quote: 'Ban corporate landlords' }] },
    { candidateId: 'c', headline: 'Market solutions', statements: [{ source: 'test', quote: 'Market solutions' }] },
  ],
}

describe('computeAlignmentScores', () => {
  it('scores top-ranked candidate 100, middle 50, bottom 0 when all three ranked', () => {
    const answers: Record<string, IssueAnswer> = {
      housing: { ranking: ['a', 'b', 'c'], importance: 'normal' },
    }
    const scores = computeAlignmentScores([issue], answers, candidates)
    expect(scores['a']).toBe(100)
    expect(scores['b']).toBe(50)
    expect(scores['c']).toBe(0)
  })

  it('scores top-ranked 100, bottom 0 when two ranked', () => {
    const answers: Record<string, IssueAnswer> = {
      housing: { ranking: ['a', 'c'], importance: 'normal' },
    }
    const scores = computeAlignmentScores([issue], answers, candidates)
    expect(scores['a']).toBe(100)
    expect(scores['c']).toBe(0)
    expect(scores['b']).toBe(50) // unranked = neutral
  })

  it('unranked candidates score 50 (neutral, not penalised)', () => {
    const answers: Record<string, IssueAnswer> = {
      housing: { ranking: ['a'], importance: 'normal' },
    }
    const scores = computeAlignmentScores([issue], answers, candidates)
    expect(scores['a']).toBe(100)
    expect(scores['b']).toBe(50)
    expect(scores['c']).toBe(50)
  })

  it('sole ranked candidate scores 100', () => {
    const answers: Record<string, IssueAnswer> = {
      housing: { ranking: ['b'], importance: 'normal' },
    }
    const scores = computeAlignmentScores([issue], answers, candidates)
    expect(scores['b']).toBe(100)
  })

  it('no answer for an issue leaves all candidates at 50', () => {
    const answers: Record<string, IssueAnswer> = {}
    const scores = computeAlignmentScores([issue], answers, candidates)
    expect(scores['a']).toBe(50)
    expect(scores['b']).toBe(50)
    expect(scores['c']).toBe(50)
  })

  it('importance weight does not change relative ordering on a single issue', () => {
    const normalAnswers: Record<string, IssueAnswer> = {
      housing: { ranking: ['a', 'b', 'c'], importance: 'normal' },
    }
    const highAnswers: Record<string, IssueAnswer> = {
      housing: { ranking: ['a', 'b', 'c'], importance: 'high' },
    }
    const normal = computeAlignmentScores([issue], normalAnswers, candidates)
    const high = computeAlignmentScores([issue], highAnswers, candidates)
    expect(high['a']).toBe(normal['a'])
    expect(high['b']).toBe(normal['b'])
    expect(high['c']).toBe(normal['c'])
  })

  it('high-importance win outweighs low-importance loss across two issues', () => {
    const secondIssue: Issue = {
      id: 'climate',
      problem: 'Climate',
      context: 'Test',
      informationGain: 1,
      bundles: [
        { candidateId: 'a', headline: 'Clean energy', statements: [{ source: 'test', quote: 'Clean energy' }] },
        { candidateId: 'b', headline: 'More oil', statements: [{ source: 'test', quote: 'More oil' }] },
      ],
    }
    // 'a' ranked 1st on housing (high), 2nd on climate (low)
    // 'b' ranked 2nd on housing (high), 1st on climate (low)
    const answers: Record<string, IssueAnswer> = {
      housing: { ranking: ['a', 'b'], importance: 'high' },
      climate: { ranking: ['b', 'a'], importance: 'low' },
    }
    const scores = computeAlignmentScores([issue, secondIssue], answers, candidates)
    expect(scores['a']).toBeGreaterThan(scores['b'])
  })
})
