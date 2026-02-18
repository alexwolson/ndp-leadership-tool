// src/lib/scoring.test.ts
import { describe, it, expect } from 'vitest'
import { computeAlignmentScores } from './scoring'
import type { Issue, CompassAnswer, Candidate } from '../types'

const candidates: Candidate[] = [
  { id: 'a', name: 'Alice', photo: '', website: '', tagline: '' },
  { id: 'b', name: 'Bob', photo: '', website: '', tagline: '' },
]

describe('computeAlignmentScores', () => {
  it('returns 50 for all candidates when no questions answered', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'agree', b: 'disagree' } },
    ]
    const answers: Record<string, CompassAnswer> = {}
    const scores = computeAlignmentScores(issues, answers, candidates)
    expect(scores['a']).toBe(50)
    expect(scores['b']).toBe(50)
  })

  it('gives higher score to candidate who agrees when user agrees', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'agree', b: 'disagree' } },
    ]
    const answers: Record<string, CompassAnswer> = {
      q1: { position: 'agree', importance: 'normal' },
    }
    const scores = computeAlignmentScores(issues, answers, candidates)
    expect(scores['a']).toBeGreaterThan(scores['b'])
  })

  it('gives lower score to candidate who disagrees when user agrees', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'disagree', b: 'agree' } },
    ]
    const answers: Record<string, CompassAnswer> = {
      q1: { position: 'agree', importance: 'normal' },
    }
    const scores = computeAlignmentScores(issues, answers, candidates)
    expect(scores['b']).toBeGreaterThan(scores['a'])
  })

  it('weights high-importance answers more than low-importance', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'agree', b: 'disagree' } },
      { id: 'q2', question: 'Q2', informationGain: 1, positions: { a: 'disagree', b: 'agree' } },
    ]
    const answers: Record<string, CompassAnswer> = {
      q1: { position: 'agree', importance: 'high' },   // strongly favours a
      q2: { position: 'agree', importance: 'low' },    // weakly favours b
    }
    const scores = computeAlignmentScores(issues, answers, candidates)
    // high importance on q1 should outweigh low importance on q2
    expect(scores['a']).toBeGreaterThan(scores['b'])
  })

  it('returns scores in range 0–100', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'agree', b: 'disagree' } },
    ]
    const answers: Record<string, CompassAnswer> = {
      q1: { position: 'agree', importance: 'high' },
    }
    const scores = computeAlignmentScores(issues, answers, candidates)
    for (const score of Object.values(scores)) {
      expect(score).toBeGreaterThanOrEqual(0)
      expect(score).toBeLessThanOrEqual(100)
    }
  })

  it('treats skipped questions (null position) as no contribution', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'agree', b: 'disagree' } },
    ]
    const answers: Record<string, CompassAnswer> = {
      q1: { position: null, importance: 'normal' },
    }
    const scores = computeAlignmentScores(issues, answers, candidates)
    expect(scores['a']).toBe(50)
    expect(scores['b']).toBe(50)
  })

  it('treats unknown position as no contribution (neither penalises nor rewards)', () => {
    const issues: Issue[] = [
      { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'unknown' as Position, b: 'agree' } },
    ]
    const answers: Record<string, CompassAnswer> = {
      q1: { position: 'agree', importance: 'normal' },
    }
    const scores = computeAlignmentScores(issues, answers, candidates)
    // a has unknown position — q1 contributes nothing, a scores 50 (neutral baseline)
    expect(scores['a']).toBe(50)
    // b agrees with user on q1 — b scores above baseline
    expect(scores['b']).toBeGreaterThan(50)
  })
})
