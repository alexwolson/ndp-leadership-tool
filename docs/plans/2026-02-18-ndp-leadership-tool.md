# NDP Leadership Tool Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a ranked-choice vote compass web app for the 2026 Federal NDP leadership election that guides users through policy questions and pairwise candidate comparisons to produce a full candidate ranking.

**Architecture:** Two-phase linear flow: (1) Vote Compass where users answer policy questions with Agree/Neutral/Disagree + optional importance weighting, then (2) Pairwise Comparisons using insertion sort to build a complete ranking. Candidate positions are extracted once via AI script and stored as static TypeScript data files.

**Tech Stack:** React 18, TypeScript, Tailwind CSS, Vite, Vitest + React Testing Library, Vercel

---

## Task 1: Scaffold Project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`

**Step 1: Create Vite project**

```bash
npm create vite@latest . -- --template react-ts
npm install
```

**Step 2: Install Tailwind CSS**

```bash
npm install -D tailwindcss @tailwindcss/vite
```

Add to `vite.config.ts`:
```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

Create `src/index.css`:
```css
@import "tailwindcss";
```

Import in `src/main.tsx`:
```tsx
import './index.css'
```

**Step 3: Install Vitest + React Testing Library**

```bash
npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

Add to `vite.config.ts` (inside `defineConfig`):
```ts
test: {
  environment: 'jsdom',
  globals: true,
  setupFiles: ['./src/test-setup.ts'],
},
```

Create `src/test-setup.ts`:
```ts
import '@testing-library/jest-dom'
```

Add to `tsconfig.json` `compilerOptions`:
```json
"types": ["vitest/globals"]
```

Add to `package.json` scripts:
```json
"test": "vitest run",
"test:watch": "vitest",
"test:ui": "vitest --ui"
```

**Step 4: Remove Vite boilerplate**

Replace `src/App.tsx` with:
```tsx
export default function App() {
  return <div>NDP Leadership Tool</div>
}
```

Remove `src/App.css` and `public/vite.svg` and `src/assets/`.

**Step 5: Verify build works**

```bash
npm run build
```

Expected: `dist/` directory created, no errors.

**Step 6: Commit**

```bash
git add -A
git commit -m "feat: scaffold React + TypeScript + Tailwind + Vitest project"
```

---

## Task 2: Define Shared Types

**Files:**
- Create: `src/types.ts`

**Step 1: Write the types**

```ts
// src/types.ts

export type Position = 'agree' | 'disagree' | 'neutral'
export type Importance = 'low' | 'normal' | 'high'

export type Candidate = {
  id: string
  name: string
  photo: string      // path to image in /public
  website: string
  tagline: string
}

export type Issue = {
  id: string
  question: string
  positions: Record<string, Position>   // candidateId → position
  informationGain: number               // 0–1, pre-computed
}

export type CompassAnswer = {
  position: Position | null
  importance: Importance
}

export type ComparisonResult = {
  a: string      // candidateId
  b: string      // candidateId
  winner: string // candidateId
}

export type Screen = 'landing' | 'compass' | 'pairwise' | 'ranking'
```

**Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared TypeScript types"
```

---

## Task 3: Scoring Library (TDD)

Computes per-candidate alignment scores (0–100) from compass answers.

**Files:**
- Create: `src/lib/scoring.ts`
- Create: `src/lib/scoring.test.ts`

**Step 1: Write the failing tests**

```ts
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
})
```

**Step 2: Run tests to confirm they fail**

```bash
npm test src/lib/scoring.test.ts
```

Expected: FAIL — `computeAlignmentScores` not found.

**Step 3: Implement scoring**

```ts
// src/lib/scoring.ts
import type { Issue, CompassAnswer, Candidate, Position, Importance } from '../types'

const POSITION_VALUE: Record<Position, number> = {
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
    if (!answer || answer.position === null) continue

    const weight = IMPORTANCE_WEIGHT[answer.importance ?? 'normal']
    const userVal = POSITION_VALUE[answer.position]

    for (const c of candidates) {
      const candidatePos = issue.positions[c.id]
      if (candidatePos === undefined) continue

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
```

**Step 4: Run tests to confirm they pass**

```bash
npm test src/lib/scoring.test.ts
```

Expected: All tests PASS.

**Step 5: Commit**

```bash
git add src/lib/scoring.ts src/lib/scoring.test.ts
git commit -m "feat: add alignment score computation with TDD"
```

---

## Task 4: Sort Library (TDD)

Implements insertion sort with binary search, producing a sequence of pairwise comparisons that builds a full candidate ranking.

**Files:**
- Create: `src/lib/sort.ts`
- Create: `src/lib/sort.test.ts`

**Background:** Insertion sort inserts each candidate (in alignment score order) into an already-sorted subarray using binary search. Each binary search step becomes one user-facing pairwise comparison. State is immutable — `recordComparison` returns a new state.

**Step 1: Write the failing tests**

```ts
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
```

**Step 2: Run tests to confirm they fail**

```bash
npm test src/lib/sort.test.ts
```

Expected: FAIL — modules not found.

**Step 3: Implement the sort library**

```ts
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
```

**Step 4: Run tests to confirm they pass**

```bash
npm test src/lib/sort.test.ts
```

Expected: All tests PASS.

**Step 5: Run all tests**

```bash
npm test
```

Expected: All tests PASS.

**Step 6: Commit**

```bash
git add src/lib/sort.ts src/lib/sort.test.ts
git commit -m "feat: add insertion sort pairwise comparison engine with TDD"
```

---

## Task 5: App State (Context + useReducer)

**Files:**
- Create: `src/context/AppState.tsx`

**Step 1: Write the context**

```tsx
// src/context/AppState.tsx
import { createContext, useContext, useReducer, ReactNode } from 'react'
import type { Screen, CompassAnswer, ComparisonResult } from '../types'
import type { SortState } from '../lib/sort'

type State = {
  screen: Screen
  compassAnswers: Record<string, CompassAnswer>
  alignmentScores: Record<string, number>       // set after compass phase
  sortState: SortState | null                    // null until pairwise phase begins
  comparisonHistory: ComparisonResult[]
  excluded: string[]                             // candidateIds user has excluded
}

type Action =
  | { type: 'GO_TO'; screen: Screen }
  | { type: 'ANSWER_QUESTION'; issueId: string; answer: CompassAnswer }
  | { type: 'SET_ALIGNMENT_SCORES'; scores: Record<string, number> }
  | { type: 'INIT_SORT'; sortState: SortState }
  | { type: 'RECORD_COMPARISON'; result: ComparisonResult; nextSortState: SortState }
  | { type: 'TOGGLE_EXCLUDED'; candidateId: string }

const initialState: State = {
  screen: 'landing',
  compassAnswers: {},
  alignmentScores: {},
  sortState: null,
  comparisonHistory: [],
  excluded: [],
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'GO_TO':
      return { ...state, screen: action.screen }
    case 'ANSWER_QUESTION':
      return {
        ...state,
        compassAnswers: { ...state.compassAnswers, [action.issueId]: action.answer },
      }
    case 'SET_ALIGNMENT_SCORES':
      return { ...state, alignmentScores: action.scores }
    case 'INIT_SORT':
      return { ...state, sortState: action.sortState }
    case 'RECORD_COMPARISON':
      return {
        ...state,
        sortState: action.nextSortState,
        comparisonHistory: [...state.comparisonHistory, action.result],
      }
    case 'TOGGLE_EXCLUDED':
      return {
        ...state,
        excluded: state.excluded.includes(action.candidateId)
          ? state.excluded.filter(id => id !== action.candidateId)
          : [...state.excluded, action.candidateId],
      }
    default:
      return state
  }
}

const StateContext = createContext<State>(initialState)
const DispatchContext = createContext<React.Dispatch<Action>>(() => {})

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  )
}

export const useAppState = () => useContext(StateContext)
export const useAppDispatch = () => useContext(DispatchContext)
```

**Step 2: Wrap App in provider**

```tsx
// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AppStateProvider } from './context/AppState.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppStateProvider>
      <App />
    </AppStateProvider>
  </StrictMode>,
)
```

**Step 3: Verify it builds**

```bash
npm run build
```

Expected: No TypeScript errors.

**Step 4: Commit**

```bash
git add src/context/AppState.tsx src/main.tsx
git commit -m "feat: add app state context with useReducer"
```

---

## Task 6: Placeholder Static Data

**Files:**
- Create: `src/data/candidates.ts`
- Create: `src/data/issues.ts`

These will be replaced with real data after the extraction scripts run (Task 7–8), but are needed for UI development. Use 3 placeholder candidates and 5 placeholder issues.

**Step 1: Create candidates.ts**

```ts
// src/data/candidates.ts
import type { Candidate } from '../types'

export const candidates: Candidate[] = [
  {
    id: 'davies',
    name: 'Don Davies',
    photo: '/candidates/davies.jpg',
    website: 'https://example.com',
    tagline: 'Healthcare for all Canadians',
  },
  {
    id: 'green',
    name: 'Matthew Green',
    photo: '/candidates/green.jpg',
    website: 'https://example.com',
    tagline: 'Abolish poverty, build power',
  },
  {
    id: 'ashton',
    name: 'Niki Ashton',
    photo: '/candidates/ashton.jpg',
    website: 'https://example.com',
    tagline: 'Bold socialist leadership',
  },
]
```

**Step 2: Create issues.ts**

```ts
// src/data/issues.ts
import type { Issue } from '../types'

export const issues: Issue[] = [
  {
    id: 'pharmacare',
    question: 'The federal government should implement universal pharmacare immediately.',
    informationGain: 0.9,
    positions: { davies: 'agree', green: 'agree', ashton: 'agree' },
  },
  {
    id: 'nato',
    question: 'Canada should increase its NATO military spending commitments.',
    informationGain: 0.8,
    positions: { davies: 'neutral', green: 'disagree', ashton: 'disagree' },
  },
  {
    id: 'carbon-tax',
    question: 'Canada should maintain a consumer carbon tax as a climate policy tool.',
    informationGain: 0.75,
    positions: { davies: 'agree', green: 'agree', ashton: 'neutral' },
  },
  {
    id: 'housing',
    question: 'The federal government should directly build and own public housing.',
    informationGain: 0.7,
    positions: { davies: 'neutral', green: 'agree', ashton: 'agree' },
  },
  {
    id: 'wealth-tax',
    question: 'Canada should implement an annual wealth tax on net assets over $10 million.',
    informationGain: 0.6,
    positions: { davies: 'agree', green: 'agree', ashton: 'agree' },
  },
]
```

Note: informationGain values here are placeholders. The `compute-info-gain` script (Task 8) will overwrite these with real computed values once all candidate positions are populated.

**Step 3: Commit**

```bash
git add src/data/candidates.ts src/data/issues.ts
git commit -m "feat: add placeholder candidate and issue data"
```

---

## Task 7: Data Extraction Script

One-time script. Run it manually, review its output, then copy results into `src/data/`. Requires `ANTHROPIC_API_KEY` set in environment. Reads candidate website URLs from a config, fetches content (or accepts pasted platform text), and asks Claude to extract positions on a predefined set of questions.

**Files:**
- Create: `scripts/candidates-config.json`
- Create: `scripts/extract-positions.ts`

**Step 1: Install script dependencies**

```bash
npm install -D tsx @anthropic-ai/sdk
```

**Step 2: Create candidate config**

Populate this with the actual current candidates and their website URLs:

```json
// scripts/candidates-config.json
{
  "candidates": [
    { "id": "davies", "name": "Don Davies", "website": "https://dondavies.ndp.ca" },
    { "id": "green", "name": "Matthew Green", "website": "https://matthewgreen.ndp.ca" },
    { "id": "ashton", "name": "Niki Ashton", "website": "https://nikiashton.ndp.ca" }
  ],
  "questions": [
    "The federal government should implement universal pharmacare immediately.",
    "Canada should increase its NATO military spending commitments.",
    "Canada should maintain a consumer carbon tax as a climate policy tool.",
    "The federal government should directly build and own public housing.",
    "Canada should implement an annual wealth tax on net assets over $10 million.",
    "Canada should pursue Indigenous resource co-governance agreements.",
    "Canada should ban new fossil fuel infrastructure projects.",
    "Canada should adopt a shorter standard work week (e.g. 4 days).",
    "Canada should expand public dental care to all Canadians.",
    "The NDP should support a coalition government with the Liberal Party."
  ]
}
```

**Step 3: Create extraction script**

```ts
// scripts/extract-positions.ts
import Anthropic from '@anthropic-ai/sdk'
import config from './candidates-config.json'

const client = new Anthropic()

async function extractPositions(candidateId: string, candidateName: string, platformText: string) {
  const questions = config.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: `You are analyzing the policy platform of ${candidateName}, a candidate in the 2026 Federal NDP leadership election.

Based on the following platform text, classify their position on each question as "agree", "disagree", or "neutral". Use "neutral" if the position is unclear or not addressed.

Platform text:
---
${platformText}
---

Questions:
${questions}

Respond with ONLY a JSON object mapping question number to position, like:
{"1": "agree", "2": "neutral", "3": "disagree", ...}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return JSON.parse(text)
}

async function main() {
  console.log('Paste platform text for each candidate when prompted.')
  console.log('After pasting, press Enter twice to continue.\n')

  const results: Record<string, Record<string, string>> = {}

  for (const candidate of config.candidates) {
    console.log(`\n=== ${candidate.name} (${candidate.id}) ===`)
    console.log(`Website: ${candidate.website}`)
    console.log('Paste platform text below (end with two blank lines):')

    const lines: string[] = []
    const readline = await import('readline')
    const rl = readline.createInterface({ input: process.stdin })

    let blankCount = 0
    await new Promise<void>(resolve => {
      rl.on('line', line => {
        if (line === '') {
          blankCount++
          if (blankCount >= 2) { rl.close(); resolve() }
        } else {
          blankCount = 0
          lines.push(line)
        }
      })
    })

    const platformText = lines.join('\n')
    console.log(`\nExtracting positions for ${candidate.name}...`)
    const positions = await extractPositions(candidate.id, candidate.name, platformText)
    results[candidate.id] = positions
    console.log(`Done. Positions:`, positions)
  }

  // Output structured result
  const output = {
    extractedAt: new Date().toISOString(),
    questions: config.questions,
    positions: results,
  }
  console.log('\n=== FINAL OUTPUT ===')
  console.log(JSON.stringify(output, null, 2))
  console.log('\nCopy the above into scripts/extracted-positions.json, then run compute-info-gain.')
}

main().catch(console.error)
```

**Step 4: Add npm script**

Add to `package.json`:
```json
"extract-positions": "tsx scripts/extract-positions.ts"
```

**Step 5: Run the script** (do this manually with actual candidate platform text)

```bash
ANTHROPIC_API_KEY=your_key npm run extract-positions
```

Review the output carefully. Check each position for accuracy against the candidate's actual stated positions. Correct any misclassifications before proceeding.

**Step 6: Commit**

```bash
git add scripts/candidates-config.json scripts/extract-positions.ts package.json
git commit -m "feat: add AI-assisted candidate position extraction script"
```

---

## Task 8: Info Gain Computation Script

Takes the extracted positions JSON and computes entropy-based information gain for each question, then outputs the final `issues.ts` data file.

**Files:**
- Create: `scripts/compute-info-gain.ts`

**Step 1: Entropy formula**

Information gain for a question = entropy of candidate positions on that question.
Entropy: `H = -Σ p(x) * log2(p(x))` where p(x) is the fraction of candidates with each position.
Normalized to 0–1 by dividing by max entropy (`log2(3)` for 3 possible positions).

**Step 2: Create the script**

```ts
// scripts/compute-info-gain.ts
import { readFileSync, writeFileSync } from 'fs'

const extracted = JSON.parse(readFileSync('scripts/extracted-positions.json', 'utf-8'))
const config = JSON.parse(readFileSync('scripts/candidates-config.json', 'utf-8'))

const candidateIds = config.candidates.map((c: { id: string }) => c.id)
const questions: string[] = config.questions

function entropy(positions: string[]): number {
  const counts: Record<string, number> = {}
  for (const p of positions) {
    counts[p] = (counts[p] ?? 0) + 1
  }
  const n = positions.length
  let h = 0
  for (const count of Object.values(counts)) {
    const p = count / n
    if (p > 0) h -= p * Math.log2(p)
  }
  const maxEntropy = Math.log2(3) // 3 possible positions
  return h / maxEntropy
}

const issues = questions.map((question, idx) => {
  const questionNum = String(idx + 1)
  const positions: Record<string, string> = {}
  for (const candidateId of candidateIds) {
    positions[candidateId] = extracted.positions[candidateId]?.[questionNum] ?? 'neutral'
  }

  const positionValues = Object.values(positions)
  const informationGain = Math.round(entropy(positionValues) * 100) / 100

  return {
    id: `q${questionNum}`,
    question,
    informationGain,
    positions,
  }
})

// Sort by information gain descending
issues.sort((a, b) => b.informationGain - a.informationGain)

// Generate TypeScript file
const output = `// AUTO-GENERATED by scripts/compute-info-gain.ts — do not edit manually
import type { Issue } from '../types'

export const issues: Issue[] = ${JSON.stringify(issues, null, 2)}
`

writeFileSync('src/data/issues.ts', output)
console.log(`Written ${issues.length} issues to src/data/issues.ts`)
console.log('Top 5 by information gain:')
issues.slice(0, 5).forEach(i => console.log(`  ${i.informationGain.toFixed(2)}  ${i.question}`))
```

**Step 3: Add npm script**

```json
"compute-info-gain": "tsx scripts/compute-info-gain.ts"
```

**Step 4: Run the script** (after extract-positions.ts has produced `scripts/extracted-positions.json`)

```bash
npm run compute-info-gain
```

Review `src/data/issues.ts` — spot-check that positions look correct and info gain values make sense (questions where all candidates agree should have gain ≈ 0).

**Step 5: Update `src/data/candidates.ts`** with real candidate data (photos, taglines, websites). Add candidate photos to `public/candidates/`.

**Step 6: Commit**

```bash
git add scripts/compute-info-gain.ts scripts/extracted-positions.json src/data/issues.ts src/data/candidates.ts public/candidates/
git commit -m "feat: add info gain computation script and populate real candidate data"
```

---

## Task 9: Landing Screen

**Files:**
- Create: `src/components/Landing.tsx`
- Modify: `src/App.tsx`

**Step 1: Create Landing component**

```tsx
// src/components/Landing.tsx
import { candidates } from '../data/candidates'
import { useAppDispatch } from '../context/AppState'

export default function Landing() {
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-orange-50">
      <header className="bg-orange-600 text-white py-12 px-6 text-center">
        <h1 className="text-4xl font-bold mb-3">NDP Leadership Vote Compass</h1>
        <p className="text-xl text-orange-100 max-w-2xl mx-auto">
          Answer questions about the issues that matter to you, then compare candidates
          head-to-head to build your ranked ballot for the 2026 NDP leadership election.
        </p>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">The Candidates</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {candidates.map(candidate => (
            <div key={candidate.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-center">
              <img
                src={candidate.photo}
                alt={candidate.name}
                className="w-24 h-24 rounded-full mx-auto mb-4 object-cover bg-gray-200"
                onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
              />
              <h3 className="font-semibold text-lg text-gray-900">{candidate.name}</h3>
              <p className="text-gray-500 text-sm mt-1 italic">"{candidate.tagline}"</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={() => dispatch({ type: 'GO_TO', screen: 'compass' })}
            className="bg-orange-600 hover:bg-orange-700 text-white font-semibold text-lg px-10 py-4 rounded-xl transition-colors"
          >
            Start the Compass →
          </button>
          <p className="text-gray-400 text-sm mt-4">
            Takes about 5 minutes. No data is stored — everything stays in your browser.
          </p>
        </div>
      </main>
    </div>
  )
}
```

**Step 2: Wire up App.tsx**

```tsx
// src/App.tsx
import { useAppState } from './context/AppState'
import Landing from './components/Landing'

export default function App() {
  const { screen } = useAppState()

  if (screen === 'landing') return <Landing />
  return <div>Screen: {screen}</div>  // placeholder for other screens
}
```

**Step 3: Verify visually**

```bash
npm run dev
```

Open `http://localhost:5173`. You should see the landing page with candidate cards.

**Step 4: Commit**

```bash
git add src/components/Landing.tsx src/App.tsx
git commit -m "feat: add landing screen with candidate list"
```

---

## Task 10: Vote Compass Screen

**Files:**
- Create: `src/components/CompassQuestion.tsx`

**Step 1: Create CompassQuestion component**

```tsx
// src/components/CompassQuestion.tsx
import { useState } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { computeAlignmentScores } from '../lib/scoring'
import { initSortState } from '../lib/sort'
import type { Position, Importance, CompassAnswer } from '../types'

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'agree', label: 'Agree' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'disagree', label: 'Disagree' },
]

const IMPORTANCES: { value: Importance; label: string }[] = [
  { value: 'low', label: 'Not important' },
  { value: 'normal', label: 'Important' },
  { value: 'high', label: 'Very important' },
]

export default function CompassQuestion() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showImportance, setShowImportance] = useState(false)
  const { compassAnswers } = useAppState()
  const dispatch = useAppDispatch()

  const issue = issues[currentIndex]
  const answer = compassAnswers[issue.id] ?? { position: null, importance: 'normal' as Importance }
  const isLast = currentIndex === issues.length - 1

  function setPosition(position: Position | null) {
    dispatch({
      type: 'ANSWER_QUESTION',
      issueId: issue.id,
      answer: { ...answer, position },
    })
  }

  function setImportance(importance: Importance) {
    dispatch({
      type: 'ANSWER_QUESTION',
      issueId: issue.id,
      answer: { ...answer, importance },
    })
  }

  function proceed() {
    if (isLast) {
      finishCompass()
    } else {
      setCurrentIndex(i => i + 1)
      setShowImportance(false)
    }
  }

  function finishCompass() {
    const scores = computeAlignmentScores(issues, compassAnswers, candidates)
    dispatch({ type: 'SET_ALIGNMENT_SCORES', scores })

    // Seed sort with candidates ordered by alignment score (best first)
    const ordered = [...candidates]
      .sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0))
      .map(c => c.id)
    dispatch({ type: 'INIT_SORT', sortState: initSortState(ordered) })
    dispatch({ type: 'GO_TO', screen: 'pairwise' })
  }

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col">
      {/* Progress bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between mb-2">
          <span className="text-sm text-gray-500">
            Question {currentIndex + 1} of {issues.length}
          </span>
          <span className="text-sm text-gray-500">Vote Compass</span>
        </div>
        <div className="max-w-2xl mx-auto bg-gray-200 rounded-full h-2">
          <div
            className="bg-orange-600 h-2 rounded-full transition-all"
            style={{ width: `${((currentIndex + 1) / issues.length) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-2xl w-full">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-8 leading-relaxed">
              {issue.question}
            </h2>

            {/* Position toggle */}
            <div className="flex gap-3 mb-6">
              {POSITIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setPosition(answer.position === value ? null : value)}
                  className={`flex-1 py-3 rounded-xl font-medium transition-colors border-2 ${
                    answer.position === value
                      ? value === 'agree'
                        ? 'bg-green-100 border-green-500 text-green-800'
                        : value === 'disagree'
                        ? 'bg-red-100 border-red-500 text-red-800'
                        : 'bg-gray-100 border-gray-400 text-gray-800'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Importance (collapsible) */}
            <div className="mb-8">
              <button
                onClick={() => setShowImportance(v => !v)}
                className="text-sm text-orange-600 hover:text-orange-700 underline"
              >
                {showImportance ? 'Hide' : 'How important is this issue to you?'}
              </button>
              {showImportance && (
                <div className="flex gap-2 mt-3">
                  {IMPORTANCES.map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setImportance(value)}
                      className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                        answer.importance === value
                          ? 'bg-orange-100 border-orange-400 text-orange-800'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="flex gap-3">
              {currentIndex > 0 && (
                <button
                  onClick={() => setCurrentIndex(i => i - 1)}
                  className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:border-gray-400 transition-colors"
                >
                  ← Back
                </button>
              )}
              <button
                onClick={proceed}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {answer.position === null ? 'Skip' : isLast ? 'See my results →' : 'Next →'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
```

**Step 2: Add CompassQuestion to App.tsx**

```tsx
// src/App.tsx
import { useAppState } from './context/AppState'
import Landing from './components/Landing'
import CompassQuestion from './components/CompassQuestion'

export default function App() {
  const { screen } = useAppState()

  if (screen === 'landing') return <Landing />
  if (screen === 'compass') return <CompassQuestion />
  return <div className="p-8 text-gray-500">Screen: {screen}</div>
}
```

**Step 3: Verify visually**

```bash
npm run dev
```

Click "Start the Compass". Step through questions, try toggling positions, importance, back button, and skip.

**Step 4: Commit**

```bash
git add src/components/CompassQuestion.tsx src/App.tsx
git commit -m "feat: add vote compass question screen"
```

---

## Task 11: Pairwise Comparison Screen

**Files:**
- Create: `src/components/PairwiseCard.tsx`

**Step 1: Create PairwiseCard component**

```tsx
// src/components/PairwiseCard.tsx
import { useState } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { getNextComparison, recordComparison, isComplete, countTotalComparisons } from '../lib/sort'
import type { Position } from '../types'

const POSITION_LABEL: Record<Position, string> = {
  agree: 'Agrees',
  disagree: 'Disagrees',
  neutral: 'Neutral',
}

const POSITION_COLOR: Record<Position, string> = {
  agree: 'text-green-700 bg-green-50',
  disagree: 'text-red-700 bg-red-50',
  neutral: 'text-gray-600 bg-gray-50',
}

export default function PairwiseCard() {
  const [agreedExpanded, setAgreedExpanded] = useState(false)
  const { sortState, compassAnswers, comparisonHistory } = useAppState()
  const dispatch = useAppDispatch()

  if (!sortState) return null

  if (isComplete(sortState)) {
    dispatch({ type: 'GO_TO', screen: 'ranking' })
    return null
  }

  const comparison = getNextComparison(sortState)
  if (!comparison) return null

  const candA = candidates.find(c => c.id === comparison.a)!
  const candB = candidates.find(c => c.id === comparison.b)!
  const total = countTotalComparisons(candidates.length)
  const done = comparisonHistory.length

  // Split issues into distinguishing vs agreed
  const distinguishing = issues.filter(
    i => i.positions[comparison.a] !== i.positions[comparison.b]
  )
  const agreed = issues.filter(
    i => i.positions[comparison.a] === i.positions[comparison.b]
  )

  function choose(winnerId: string) {
    const result = { a: comparison!.a, b: comparison!.b, winner: winnerId }
    const nextState = recordComparison(sortState!, result)
    dispatch({ type: 'RECORD_COMPARISON', result, nextSortState: nextState })
    setAgreedExpanded(false)
  }

  function renderIssueRow(issueId: string, label: string) {
    const issue = issues.find(i => i.id === issueId)
    if (!issue) return null
    const userAnswer = compassAnswers[issueId]?.position ?? null
    const posA = issue.positions[comparison!.a]
    const posB = issue.positions[comparison!.b]

    return (
      <div key={issueId} className="border-b border-gray-100 last:border-0 py-3">
        <p className="text-sm text-gray-700 mb-2">{issue.question}</p>
        <div className="grid grid-cols-3 gap-2 text-xs font-medium">
          <span className={`px-2 py-1 rounded text-center ${POSITION_COLOR[posA]}`}>
            {candA.name.split(' ')[0]}: {POSITION_LABEL[posA]}
          </span>
          <span className={`px-2 py-1 rounded text-center ${userAnswer ? POSITION_COLOR[userAnswer] : 'bg-gray-100 text-gray-400'}`}>
            You: {userAnswer ? POSITION_LABEL[userAnswer] : 'Skipped'}
          </span>
          <span className={`px-2 py-1 rounded text-center ${POSITION_COLOR[posB]}`}>
            {candB.name.split(' ')[0]}: {POSITION_LABEL[posB]}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col">
      {/* Progress */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between mb-2">
          <span className="text-sm text-gray-500">Comparison {done + 1} of ~{total}</span>
          <span className="text-sm text-gray-500">Pairwise Ranking</span>
        </div>
        <div className="max-w-2xl mx-auto bg-gray-200 rounded-full h-2">
          <div
            className="bg-orange-600 h-2 rounded-full transition-all"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="max-w-2xl w-full">
          <h2 className="text-lg font-semibold text-gray-700 text-center mb-6">
            Who do you prefer?
          </h2>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
            {/* Candidate header */}
            <div className="grid grid-cols-2 divide-x divide-gray-100 bg-orange-50">
              {[candA, candB].map(cand => (
                <div key={cand.id} className="p-4 text-center">
                  <img
                    src={cand.photo}
                    alt={cand.name}
                    className="w-16 h-16 rounded-full mx-auto mb-2 object-cover bg-gray-200"
                    onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
                  />
                  <p className="font-semibold text-gray-900">{cand.name}</p>
                </div>
              ))}
            </div>

            {/* Distinguishing issues */}
            <div className="p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Where they differ
              </p>
              {distinguishing.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No distinguishing issues found.</p>
              ) : (
                distinguishing.map(i => renderIssueRow(i.id, 'diff'))
              )}
            </div>

            {/* Agreed issues (collapsible) */}
            {agreed.length > 0 && (
              <div className="border-t border-gray-100 p-4">
                <button
                  onClick={() => setAgreedExpanded(v => !v)}
                  className="text-sm text-orange-600 hover:text-orange-700 underline w-full text-left"
                >
                  {agreedExpanded ? '▲ Hide' : '▼ Show'} where they agree ({agreed.length} issues)
                </button>
                {agreedExpanded && (
                  <div className="mt-3">
                    {agreed.map(i => renderIssueRow(i.id, 'agree'))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Choice buttons */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => choose(comparison.a)}
              className="py-4 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition-colors"
            >
              I prefer {candA.name.split(' ')[0]}
            </button>
            <button
              onClick={() => choose(comparison.b)}
              className="py-4 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition-colors"
            >
              I prefer {candB.name.split(' ')[0]}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
```

**Step 2: Add to App.tsx**

```tsx
import PairwiseCard from './components/PairwiseCard'

// In App:
if (screen === 'pairwise') return <PairwiseCard />
```

**Step 3: Verify visually**

Go through the full compass, then verify pairwise cards appear with distinguishing issues.

**Step 4: Commit**

```bash
git add src/components/PairwiseCard.tsx src/App.tsx
git commit -m "feat: add pairwise comparison screen"
```

---

## Task 12: Final Ranking Screen

**Files:**
- Create: `src/components/FinalRanking.tsx`

Uses `@dnd-kit/core` and `@dnd-kit/sortable` for drag-to-reorder.

**Step 1: Install dnd-kit**

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

**Step 2: Create FinalRanking component**

```tsx
// src/components/FinalRanking.tsx
import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'

function SortableCandidate({
  id,
  rank,
  onExclude,
}: {
  id: string
  rank: number
  onExclude: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })
  const candidate = candidates.find(c => c.id === id)!

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex items-center gap-4 bg-white border border-gray-200 rounded-xl p-4 shadow-sm"
    >
      <span className="text-2xl font-bold text-orange-600 w-8 text-center">{rank}</span>
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 text-xl select-none">
        ⠿
      </div>
      <img
        src={candidate.photo}
        alt={candidate.name}
        className="w-12 h-12 rounded-full object-cover bg-gray-200"
        onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
      />
      <div className="flex-1">
        <p className="font-semibold text-gray-900">{candidate.name}</p>
        <p className="text-sm text-gray-500 italic">"{candidate.tagline}"</p>
      </div>
      <button
        onClick={onExclude}
        className="text-gray-300 hover:text-red-500 transition-colors text-lg font-bold"
        title="Remove from ballot"
      >
        ✕
      </button>
    </div>
  )
}

export default function FinalRanking() {
  const { sortState, excluded } = useAppState()
  const dispatch = useAppDispatch()

  const initialOrder = sortState?.sorted ?? candidates.map(c => c.id)
  const [order, setOrder] = useState<string[]>(initialOrder)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const ranked = order.filter(id => !excluded.includes(id))
  const excludedList = order.filter(id => excluded.includes(id))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setOrder(prev => {
        const oldIdx = prev.indexOf(String(active.id))
        const newIdx = prev.indexOf(String(over.id))
        return arrayMove(prev, oldIdx, newIdx)
      })
    }
  }

  function copyBallot() {
    const text = ranked
      .map((id, i) => `${i + 1}. ${candidates.find(c => c.id === id)?.name}`)
      .join('\n')
    navigator.clipboard.writeText(text)
  }

  return (
    <div className="min-h-screen bg-orange-50">
      <header className="bg-orange-600 text-white py-8 px-6 text-center">
        <h1 className="text-3xl font-bold">Your Ranked Ballot</h1>
        <p className="text-orange-100 mt-2">Drag to reorder. Click ✕ to exclude a candidate.</p>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={ranked} strategy={verticalListSortingStrategy}>
            <div className="space-y-3 mb-6">
              {ranked.map((id, i) => (
                <SortableCandidate
                  key={id}
                  id={id}
                  rank={i + 1}
                  onExclude={() => dispatch({ type: 'TOGGLE_EXCLUDED', candidateId: id })}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {excludedList.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Not ranking
            </h2>
            <div className="space-y-3">
              {excludedList.map(id => {
                const candidate = candidates.find(c => c.id === id)!
                return (
                  <div
                    key={id}
                    className="flex items-center gap-4 bg-gray-100 border border-gray-200 rounded-xl p-4 opacity-50"
                  >
                    <img
                      src={candidate.photo}
                      alt={candidate.name}
                      className="w-12 h-12 rounded-full object-cover bg-gray-200 grayscale"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-gray-600">{candidate.name}</p>
                    </div>
                    <button
                      onClick={() => dispatch({ type: 'TOGGLE_EXCLUDED', candidateId: id })}
                      className="text-sm text-orange-600 hover:text-orange-700 underline"
                    >
                      Restore
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-10 flex gap-4">
          <button
            onClick={copyBallot}
            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            Copy Ballot to Clipboard
          </button>
          <button
            onClick={() => dispatch({ type: 'GO_TO', screen: 'landing' })}
            className="px-6 py-3 border border-gray-300 text-gray-600 hover:border-gray-400 rounded-xl transition-colors"
          >
            Start Over
          </button>
        </div>
      </main>
    </div>
  )
}
```

**Step 3: Add to App.tsx**

```tsx
import FinalRanking from './components/FinalRanking'

// In App:
if (screen === 'ranking') return <FinalRanking />
```

**Step 4: Verify visually**

Complete the full flow (compass → pairwise → ranking). Test drag-to-reorder, exclude candidates, restore them, copy ballot.

**Step 5: Commit**

```bash
git add src/components/FinalRanking.tsx src/App.tsx
git commit -m "feat: add final ranking screen with drag-to-reorder and candidate exclusion"
```

---

## Task 13: Deploy to Vercel

**Step 1: Install Vercel CLI**

```bash
npm install -g vercel
```

**Step 2: Create vercel.json** (optional — Vite works without it, but good to be explicit)

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite"
}
```

**Step 3: Deploy**

```bash
vercel
```

Follow prompts: link to your Vercel account, create new project `ndp-leadership-tool`.

**Step 4: Verify deployment**

Visit the deployment URL. Complete the full flow end-to-end.

**Step 5: Commit vercel.json**

```bash
git add vercel.json
git commit -m "feat: add Vercel deployment config"
```

---

## Task 14: Run Full Test Suite

**Step 1: Run all tests**

```bash
npm test
```

Expected: All tests pass (scoring.test.ts, sort.test.ts).

**Step 2: Final manual smoke test**

- [ ] Landing page loads with all candidates
- [ ] Compass: can answer, skip, go back, set importance
- [ ] Pairwise: cards show distinguishing issues above fold, agreed issues in collapsible
- [ ] Pairwise: all N candidates are sorted after ~9–14 comparisons
- [ ] Ranking: drag to reorder works
- [ ] Ranking: exclude candidate → greyed out section
- [ ] Ranking: restore excluded candidate
- [ ] Ranking: copy ballot produces clean numbered list

**Step 3: Tag release**

```bash
git tag v1.0.0
```
