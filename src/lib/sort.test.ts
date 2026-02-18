// src/lib/sort.test.ts
import { describe, it, expect } from 'vitest'
import { initSortState, getNextComparison, recordComparison, isComplete } from './sort'

describe('initSortState', () => {
  it('starts with first candidate sorted, rest pending', () => {
    const state = initSortState(['a', 'b', 'c'])
    expect(state.sorted).toEqual(['a'])
    expect(state.pending).toEqual(['b', 'c'])
  })

  it('handles single candidate (already complete)', () => {
    const state = initSortState(['a'])
    expect(isComplete(state)).toBe(true)
  })
})

describe('getNextComparison', () => {
  it('returns null when sort is complete', () => {
    const state = initSortState(['a'])
    expect(getNextComparison(state)).toBeNull()
  })

  it('returns a comparison when candidates remain to insert', () => {
    const state = initSortState(['a', 'b'])
    const comp = getNextComparison(state)
    expect(comp).not.toBeNull()
    expect(comp!.a).toBe('a')
    expect(comp!.b).toBe('b')
  })
})

describe('recordComparison', () => {
  it('correctly inserts winner-preferred candidate for 2 candidates', () => {
    // sorted = [a], inserting b. User prefers a → b goes after a.
    let state = initSortState(['a', 'b'])
    const comp = getNextComparison(state)!
    state = recordComparison(state, { ...comp, winner: 'a' })
    expect(isComplete(state)).toBe(true)
    expect(state.sorted).toEqual(['a', 'b'])
  })

  it('places b before a when user prefers b', () => {
    let state = initSortState(['a', 'b'])
    const comp = getNextComparison(state)!
    state = recordComparison(state, { ...comp, winner: 'b' })
    expect(isComplete(state)).toBe(true)
    expect(state.sorted).toEqual(['b', 'a'])
  })

  it('correctly sorts 3 candidates with consistent preferences', () => {
    // Preference: a > b > c (alignment order)
    let state = initSortState(['a', 'b', 'c'])

    // Insert b into [a]: compare b vs a, user prefers a → sorted = [a, b]
    let comp = getNextComparison(state)!
    expect([comp.a, comp.b]).toContain('a')
    expect([comp.a, comp.b]).toContain('b')
    state = recordComparison(state, { ...comp, winner: 'a' })

    // Insert c into [a, b]: binary search, compare vs a (index 0), user prefers a → c goes after a
    // Then compare vs b (index 1), user prefers b → c goes after b
    while (!isComplete(state)) {
      comp = getNextComparison(state)!
      // user prefers whichever is already in sorted (a or b)
      const winner = state.sorted.includes(comp.a) ? comp.a : comp.b
      state = recordComparison(state, { ...comp, winner })
    }

    expect(state.sorted).toEqual(['a', 'b', 'c'])
  })

  it('produces at most ceil(log2(n)) * (n-1) total comparisons for n candidates', () => {
    // For 6 candidates, worst case is about 11 comparisons
    const ids = ['a', 'b', 'c', 'd', 'e', 'f']
    let state = initSortState(ids)
    let count = 0

    while (!isComplete(state)) {
      const comp = getNextComparison(state)!
      // always prefer the first option (consistent preference)
      state = recordComparison(state, { ...comp, winner: comp.a })
      count++
    }

    expect(count).toBeLessThanOrEqual(11)
  })
})

describe('isComplete', () => {
  it('returns false when pending candidates remain', () => {
    const state = initSortState(['a', 'b'])
    expect(isComplete(state)).toBe(false)
  })

  it('returns true when all candidates are sorted', () => {
    let state = initSortState(['a', 'b'])
    const comp = getNextComparison(state)!
    state = recordComparison(state, { ...comp, winner: comp.a })
    expect(isComplete(state)).toBe(true)
  })
})
