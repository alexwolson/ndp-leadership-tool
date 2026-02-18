// src/lib/sort.ts
import type { ComparisonResult } from '../types'

export type SortState = {
  sorted: string[]   // candidates in preference order (index 0 = most preferred)
  pending: string[]  // candidates not yet inserted
  lo: number         // binary search lower bound for current insertion
  hi: number         // binary search upper bound (exclusive) for current insertion
}

export type Comparison = {
  a: string   // candidate from sorted array (the "incumbent")
  b: string   // candidate being inserted
}

/** Initialize sort state from candidates ordered by alignment score (best first). */
export function initSortState(candidateIds: string[]): SortState {
  if (candidateIds.length === 0) {
    return { sorted: [], pending: [], lo: 0, hi: 0 }
  }
  return {
    sorted: [candidateIds[0]],
    pending: candidateIds.slice(1),
    lo: 0,
    hi: 1,
  }
}

/** Returns the next pairwise comparison needed, or null if the sort is complete. */
export function getNextComparison(state: SortState): Comparison | null {
  if (isComplete(state)) return null
  const current = state.pending[0]
  const mid = Math.floor((state.lo + state.hi) / 2)
  return { a: state.sorted[mid], b: current }
}

/**
 * Records the result of a pairwise comparison and advances the sort state.
 * `result.winner` is the candidateId the user prefers.
 */
export function recordComparison(state: SortState, result: ComparisonResult): SortState {
  const current = state.pending[0]
  const mid = Math.floor((state.lo + state.hi) / 2)
  const incumbentWon = result.winner === state.sorted[mid]

  let newLo = state.lo
  let newHi = state.hi

  if (incumbentWon) {
    // current goes to the right of mid (lower preference)
    newLo = mid + 1
  } else {
    // current goes to the left of mid (higher preference than incumbent)
    newHi = mid
  }

  // If binary search is complete, insert current into sorted array
  if (newLo >= newHi) {
    const insertAt = newLo
    const newSorted = [
      ...state.sorted.slice(0, insertAt),
      current,
      ...state.sorted.slice(insertAt),
    ]
    const newPending = state.pending.slice(1)
    return {
      sorted: newSorted,
      pending: newPending,
      lo: 0,
      hi: newSorted.length,
    }
  }

  return { ...state, lo: newLo, hi: newHi }
}

/** Returns true when all candidates have been sorted. */
export function isComplete(state: SortState): boolean {
  return state.pending.length === 0
}

/** Returns how many comparisons have been made so far (for progress display). */
export function countTotalComparisons(numCandidates: number): number {
  // Worst case: ceil(log2(1)) + ceil(log2(2)) + ... + ceil(log2(n-1))
  let total = 0
  for (let i = 1; i < numCandidates; i++) {
    total += Math.ceil(Math.log2(i + 1))
  }
  return total
}
