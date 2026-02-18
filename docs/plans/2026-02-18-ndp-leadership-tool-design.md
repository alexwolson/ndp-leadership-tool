# NDP Leadership Tool — Design Document

**Date:** 2026-02-18
**Stack:** React + TypeScript, Tailwind CSS, Vite, Vercel

## Overview

A web app to help people evaluate how to vote in the 2026 Federal NDP leadership election. The election uses ranked choice voting, so the tool produces a full candidate ranking (with the option to exclude candidates the user doesn't want to rank).

The core interaction is a two-phase flow:
1. **Vote Compass** — user answers policy questions to establish their positions and importance weightings
2. **Pairwise Comparisons** — head-to-head candidate comparisons using the compass answers as context, building a full ranking via insertion sort

---

## Data Model

Candidate and issue data is extracted once using an AI-assisted script, stored as static TypeScript files, and not updated at runtime.

### Candidates

```ts
type Candidate = {
  id: string
  name: string
  photo: string   // path to local asset
  website: string
  tagline: string
}
```

### Issues

```ts
type Position = "agree" | "disagree" | "neutral"

type Issue = {
  id: string
  question: string                        // shown to user
  positions: Record<string, Position>     // candidateId → position
  informationGain: number                 // 0–1, pre-computed offline
}
```

Information gain is computed using entropy: 0 if all candidates share the same position, 1 if maximally split. Issues are sorted by information gain descending so the most differentiating questions appear first.

### User State (React Context + useReducer)

```ts
type Importance = "low" | "normal" | "high"

type CompassAnswer = {
  position: Position | null
  importance: Importance
}

type AppState = {
  compassAnswers: Record<string, CompassAnswer>   // issueId → answer
  alignmentScores: Record<string, number>          // candidateId → 0–100
  ranking: string[]                                // ordered candidateIds
  excluded: string[]                               // candidateIds user doesn't want to rank
  pairwiseHistory: Array<{ a: string; b: string; winner: string }>
}
```

---

## App Flow

Four screens, linear progression. No routing library — `currentScreen` state drives which component renders.

### 1. Landing

- Brief explanation of the tool
- List of all candidates with photos and taglines
- "Start" button

### 2. Vote Compass

- Questions presented one at a time
- Progress bar showing completion
- Each card:
  - Question text
  - Agree / Neutral / Disagree toggle (default: no answer)
  - Collapsible "How important is this to you?" selector: Low / Normal / High (default: Normal)
  - Skip button (unanswered questions don't penalize any candidate)
  - Back button
- After all questions (or when user proceeds), compute alignment scores

### 3. Pairwise Comparisons

- Head-to-head cards, one at a time
- Progress bar (e.g. "Comparison 3 of ~8")
- Each card shows:
  - Candidate A vs Candidate B (names + photos)
  - **Above the fold:** Issues where A and B have different positions, sorted by user's stated importance (high first), then by information gain
  - **Below a collapsible fold:** Issues where A and B agree
  - For every issue: question text, candidate A's position, candidate B's position, and the user's own answer highlighted
  - Two buttons: "I prefer A" / "I prefer B"
- Comparison sequence determined by insertion sort (see Algorithm section)

### 4. Final Ranking

- Ordered list of candidates determined by pairwise phase
- Each candidate shows their alignment score and key agreements/disagreements with the user
- Users can:
  - **Drag to reorder** any candidate
  - **"X" a candidate** to exclude them from the ranking — they move to a greyed-out "Not ranking" section below and can be restored
- Copy/export the final ranked ballot

---

## Algorithm

### Alignment Score

Computed after the compass phase. For each candidate, sum across all answered questions:

- User agrees with candidate: `+1`
- User is neutral or candidate is neutral: `0`
- User disagrees with candidate: `-1`

Weighted by importance: `low = 0.5×`, `normal = 1×`, `high = 2×`.

Normalized to a 0–100% match score for display.

### Pairwise Sort (Insertion Sort)

Candidates are initially ordered by alignment score (best match first). Insertion sort processes each candidate left-to-right, using binary search to find the correct position in the already-sorted subarray. Each binary search step corresponds to one pairwise comparison shown to the user.

For ~6–8 candidates: roughly 9–14 comparisons worst case, fewer in practice due to alignment-score seeding.

If two candidates have no differing positions on any issue, skip the comparison and maintain current relative order.

### Issue Selection Per Pairwise Card

All issues are shown for each pair:
- **Above the fold:** Issues where candidate A and B have different positions, sorted by user importance (high → normal → low), then by information gain
- **Collapsed section ("Where they agree"):** Issues where A and B share the same position

---

## Project Structure

```
src/
  data/
    candidates.ts           # static candidate array
    issues.ts               # static issues array with pre-computed info gain
  components/
    Landing.tsx
    CompassQuestion.tsx
    PairwiseCard.tsx
    FinalRanking.tsx
  context/
    AppState.tsx            # React Context + useReducer
  lib/
    scoring.ts              # alignment score computation
    sort.ts                 # insertion sort + pairwise comparison sequencing
  App.tsx

scripts/
  extract-positions.ts      # one-time AI extraction (not shipped in app)
  compute-info-gain.ts      # one-time info gain computation (not shipped)
```

**Styling:** Tailwind CSS
**Build:** Vite
**Deployment:** Vercel (static)
**State:** React Context + `useReducer` (no external state library)
