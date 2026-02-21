# UX Cognitive Load Reduction Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reduce cognitive load in the compass phase by adding a depth picker, removing the context paragraph and importance rating, and making approach cards compact with an expand toggle.

**Architecture:** Three self-contained changes — a new pure utility (`filter-issues.ts`), a state field addition (`AppState.tsx`), and UI changes to `Landing.tsx` and `IssueRanking.tsx`. No changes to scoring, types, or data files.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Vitest + jsdom (test runner: `npm test`)

---

### Task 1: Add `getFilteredIssues` utility (TDD)

**Files:**
- Create: `src/lib/filter-issues.ts`
- Create: `src/lib/filter-issues.test.ts`

**Step 1: Write the failing test**

Create `src/lib/filter-issues.test.ts`:

```ts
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
```

**Step 2: Run test to verify it fails**

```bash
npm test
```

Expected: FAIL — "Cannot find module './filter-issues'"

**Step 3: Write minimal implementation**

Create `src/lib/filter-issues.ts`:

```ts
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
```

**Step 4: Run test to verify it passes**

```bash
npm test
```

Expected: PASS — all 4 tests in `filter-issues.test.ts` pass, all existing tests still pass.

**Step 5: Commit**

```bash
git add src/lib/filter-issues.ts src/lib/filter-issues.test.ts
git commit -m "feat: add getFilteredIssues utility with depth thresholds"
```

---

### Task 2: Add `depth` to AppState

**Files:**
- Modify: `src/context/AppState.tsx`

**Step 1: Update the State type**

In `src/context/AppState.tsx`, add the import at the top and add `depth` to State:

```ts
// Add this import near the top (after existing imports):
import type { Depth } from '../lib/filter-issues'
```

Change the `State` type from:
```ts
type State = {
  screen: Screen
  issueAnswers: Record<string, IssueAnswer>
  alignmentScores: Record<string, number>
  sortState: SortState | null
  comparisonHistory: ComparisonResult[]
  excluded: string[]
}
```
To:
```ts
type State = {
  screen: Screen
  depth: Depth
  issueAnswers: Record<string, IssueAnswer>
  alignmentScores: Record<string, number>
  sortState: SortState | null
  comparisonHistory: ComparisonResult[]
  excluded: string[]
}
```

**Step 2: Add the action**

Change the `Action` union (find the line `| { type: 'RESET' }` and add before it):
```ts
  | { type: 'SELECT_DEPTH'; depth: Depth }
```

**Step 3: Update initialState**

Change `initialState` to include `depth`:
```ts
const initialState: State = {
  screen: 'landing',
  depth: 'standard',
  issueAnswers: {},
  alignmentScores: {},
  sortState: null,
  comparisonHistory: [],
  excluded: [],
}
```

**Step 4: Update the reducer**

Add a case inside the `switch` block (before `case 'RESET'`):
```ts
    case 'SELECT_DEPTH':
      return { ...state, depth: action.depth }
```

**Step 5: Run tests to verify nothing broke**

```bash
npm test
```

Expected: PASS — all existing tests still pass (AppState changes are additive).

**Step 6: Commit**

```bash
git add src/context/AppState.tsx
git commit -m "feat: add depth field and SELECT_DEPTH action to AppState"
```

---

### Task 3: Add depth picker to Landing

**Files:**
- Modify: `src/components/Landing.tsx`

**Step 1: Read the current file**

Read `src/components/Landing.tsx` to confirm current state before editing.

**Step 2: Add imports**

At the top of `Landing.tsx`, the file currently imports:
```ts
import { candidates } from '../data/candidates'
import { useAppDispatch } from '../context/AppState'
```

Replace with:
```ts
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import type { Depth } from '../lib/filter-issues'
```

**Step 3: Add depth state and constants inside the component**

At the top of the `Landing` function body, add:
```ts
  const { depth } = useAppState()

  const DEPTH_OPTIONS: { value: Depth; label: string; time: string }[] = [
    { value: 'quick',    label: 'Quick · 7',    time: '~3 min' },
    { value: 'standard', label: 'Standard · 13', time: '~5 min' },
    { value: 'full',     label: 'Full · 20',     time: '~8 min' },
  ]
```

**Step 4: Add the depth picker UI**

In the JSX, insert the depth picker between the candidate grid `</div>` and the `<div className="text-center">` start button block:

```tsx
        {/* Depth picker */}
        <div className="mb-10 text-center">
          <p className="text-sm font-medium text-gray-500 mb-3">
            How many questions do you want to answer?
          </p>
          <div className="flex gap-2 justify-center">
            {DEPTH_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => dispatch({ type: 'SELECT_DEPTH', depth: value })}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                  depth === value
                    ? 'bg-orange-600 border-orange-600 text-white'
                    : 'bg-white border-gray-300 text-gray-600 hover:border-gray-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
```

**Step 5: Update the time estimate**

Find the existing blurb:
```tsx
          <p className="text-gray-400 text-sm mt-4">
            Takes about 5 minutes. No data is stored — everything stays in your browser.
          </p>
```

Replace with:
```tsx
          <p className="text-gray-400 text-sm mt-4">
            {DEPTH_OPTIONS.find(o => o.value === depth)?.time ?? '~5 min'}. No data is stored — everything stays in your browser.
          </p>
```

**Step 6: Run the dev server and verify visually**

```bash
npm run dev
```

Open http://localhost:5173. Verify:
- Three pill buttons appear below the candidate grid
- "Standard · 13" is highlighted orange by default
- Clicking a different pill highlights it

**Step 7: Commit**

```bash
git add src/components/Landing.tsx
git commit -m "feat: add depth picker to Landing screen"
```

---

### Task 4: Strip context and importance from IssueRanking

**Files:**
- Modify: `src/components/IssueRanking.tsx`

**Step 1: Read the current file**

Read `src/components/IssueRanking.tsx` to confirm current state before editing.

**Step 2: Update imports**

Add `getFilteredIssues` and `Depth` import. The current imports are:
```ts
import { useState, useEffect } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { computeAlignmentScores } from '../lib/scoring'
import { initSortState } from '../lib/sort'
import type { Importance, IssueAnswer, ApproachBundle } from '../types'
```

Replace with:
```ts
import { useState, useEffect } from 'react'
import { issues as allIssues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { computeAlignmentScores } from '../lib/scoring'
import { initSortState } from '../lib/sort'
import { getFilteredIssues } from '../lib/filter-issues'
import type { IssueAnswer, ApproachBundle } from '../types'
```

(Note: removed `Importance` from types import — no longer needed.)

**Step 3: Remove `IMPORTANCES` constant and derive filtered issues**

Remove this block entirely:
```ts
const IMPORTANCES: { value: Importance; label: string }[] = [
  { value: 'low', label: 'Not important' },
  { value: 'normal', label: 'Important' },
  { value: 'high', label: 'Very important' },
]
```

At the top of the `IssueRanking` component function body, after the existing hook calls, add:
```ts
  const { issueAnswers, depth } = useAppState()
  const issues = getFilteredIssues(allIssues, depth)
```

(The existing `const { issueAnswers } = useAppState()` line should become `const { issueAnswers, depth } = useAppState()`.)

**Step 4: Remove `setImportance` handler**

Remove the `setImportance` function entirely:
```ts
  function setImportance(importance: Importance) {
    dispatch({
      type: 'ANSWER_ISSUE',
      issueId: issue.id,
      answer: { ...answer, importance },
    })
  }
```

**Step 5: Remove context paragraph and importance toggle from JSX**

Remove the context paragraph:
```tsx
          <p className="text-gray-500 mb-6 text-sm leading-relaxed">{issue.context}</p>
```

Remove the entire importance toggle block:
```tsx
          {/* Importance toggle */}
          <div className="mb-6">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
              How important is this issue to you?
            </p>
            <div className="flex gap-2">
              {IMPORTANCES.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setImportance(value)}
                  className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                    answer.importance === value
                      ? 'bg-orange-100 border-orange-400 text-orange-800 font-medium'
                      : 'bg-white border-gray-200 text-gray-500 hover:border-gray-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
```

**Step 6: Run tests and dev server**

```bash
npm test
```

Expected: PASS — all tests pass (scoring tests don't touch IssueRanking).

```bash
npm run dev
```

Verify: the context paragraph and importance toggle are gone from the question screen.

**Step 7: Commit**

```bash
git add src/components/IssueRanking.tsx
git commit -m "feat: remove context paragraph and importance rating from IssueRanking"
```

---

### Task 5: Add compact cards with expand toggle

**Files:**
- Modify: `src/components/IssueRanking.tsx`

**Step 1: Add expand state**

In `IssueRanking`, add local state for expanded cards after the `shuffledBundles` state:
```ts
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())
```

Add a `useEffect` to reset expanded state when the issue changes (add after the existing `useEffect` that shuffles bundles):
```ts
  useEffect(() => {
    setExpandedCards(new Set())
  }, [currentIndex])
```

**Step 2: Add toggle handler**

Add a handler function inside the component (after `setImportance` was, or near `toggleCard`):
```ts
  function toggleExpand(e: React.MouseEvent, candidateId: string) {
    e.stopPropagation()
    setExpandedCards(prev => {
      const next = new Set(prev)
      if (next.has(candidateId)) next.delete(candidateId)
      else next.add(candidateId)
      return next
    })
  }
```

**Step 3: Update card rendering**

Find the card's `<ul>` rendering block (currently shows all `bundle.summary` items):
```tsx
                    {/* Summary bullets */}
                    <ul className="flex-1 space-y-1">
                      {bundle.summary.map((point: string, i: number) => (
                        <li key={i} className="text-sm text-gray-700 leading-snug">
                          {point}
                        </li>
                      ))}
                    </ul>
```

Replace with:
```tsx
                    {/* Summary bullets */}
                    <ul className="flex-1 space-y-1">
                      {(expandedCards.has(bundle.candidateId)
                        ? bundle.summary
                        : bundle.summary.slice(0, 1)
                      ).map((point: string, i: number) => (
                        <li key={i} className="text-sm text-gray-700 leading-snug">
                          {point}
                        </li>
                      ))}
                      {bundle.summary.length > 1 && (
                        <li>
                          <button
                            onClick={e => toggleExpand(e, bundle.candidateId)}
                            className="text-xs text-orange-600 hover:underline mt-1"
                          >
                            {expandedCards.has(bundle.candidateId) ? 'show less ↑' : 'show more ↓'}
                          </button>
                        </li>
                      )}
                    </ul>
```

**Step 4: Run tests**

```bash
npm test
```

Expected: PASS — all existing tests still pass.

**Step 5: Verify expand toggle in dev server**

```bash
npm run dev
```

Verify:
- Approach cards show only the first bullet point by default
- Cards with multiple bullets show "show more ↓" link
- Clicking "show more ↓" reveals all bullets and changes link to "show less ↑"
- Clicking "show less ↑" collapses back
- Tapping the card body (to rank) still works correctly — the expand toggle does not accidentally rank/unrank
- Moving to the next question resets all cards to collapsed

**Step 6: Commit**

```bash
git add src/components/IssueRanking.tsx
git commit -m "feat: compact approach cards with expand toggle in IssueRanking"
```

---

### Task 6: End-to-end smoke test

**Step 1: Run full test suite**

```bash
npm test
```

Expected: PASS — all tests pass.

**Step 2: Manual walkthrough**

```bash
npm run dev
```

Walk through the full flow:
1. Landing: depth picker defaults to Standard · 13, switching chips changes the time estimate
2. Click Start — compass opens, progress bar reads "Issue 1 of 13" (for Standard)
3. No context paragraph visible
4. No importance toggle visible
5. Cards show one bullet by default; cards with more show "show more ↓"
6. Expand and collapse works; ranking still works after expanding
7. Answer all questions; FinalRanking screen appears with scores
8. Repeat with Quick (should show "Issue 1 of 7") and Full ("Issue 1 of 20")

**Step 3: Build check**

```bash
npm run build
```

Expected: build completes with no TypeScript errors.

**Step 4: Final commit (if any cleanup needed)**

```bash
git add -p
git commit -m "fix: address any issues from end-to-end smoke test"
```
