# UX Cognitive Load Reduction Design

**Date:** 2026-02-21
**Status:** Approved

## Problem

The compass phase (IssueRanking screen) generates too much cognitive load for users:

1. **Too many questions** — 20 issues is exhausting to work through end-to-end.
2. **Too much text per question** — a long context paragraph names all five candidates, and approach cards each show up to four bullet points.
3. **Too many decisions per screen** — users must both rank approaches *and* rate the issue's importance.

## Decisions

| Dimension | Decision |
|---|---|
| Issue count | User-chosen depth: Quick / Standard / Full |
| Context paragraph | Remove entirely |
| Importance rating | Remove from UI (scoring defaults to weight 1.0) |
| Approach card text | Show first bullet only; expand toggle for the rest |
| Ranked selection | Keep as-is (tap to rank in order of preference) |

## Design

### 1. State layer (`AppState.tsx`)

Add `depth: 'quick' | 'standard' | 'full'` to state, defaulting to `'standard'`.

Add action `SELECT_DEPTH` with payload `depth`.

Issue filtering is derived inline (not stored) wherever issues are consumed:

- **Quick** — top 7 issues by `informationGain` (score ≥ 0.8)
- **Standard** — top 13 issues (score ≥ 0.6)
- **Full** — all 20 issues

No changes to `types.ts` or `scoring.ts`. Removing importance from the UI lets `answer.importance ?? 'normal'` (weight 1.0) apply automatically everywhere.

### 2. Landing screen (`Landing.tsx`)

Below the candidate grid and above the Start button, add a depth picker:

```
How many questions do you want to answer?

[ Quick · 7 ]  [ Standard · 13 ]  [ Full · 20 ]
```

- Three pill buttons in a row, toggle-style (orange when selected, grey otherwise).
- Default selection: Standard.
- Tapping dispatches `SELECT_DEPTH`.
- The existing time estimate blurb updates to reflect the selected depth (~3 min / ~5 min / ~8 min).

### 3. IssueRanking screen (`IssueRanking.tsx`)

**Removed:**
- Context paragraph (`issue.context`)
- Importance toggle and its three buttons
- `setImportance` handler and `IMPORTANCES` constant

**Compact approach cards:**
- Each card shows its **first bullet point** by default.
- If `bundle.summary.length > 1`, a small inline `show more ↓` link appears at the bottom-right of the card.
- Tapping the link expands that card to show all bullets; tapping again collapses it.
- Expand state is local (`expandedCards: Set<string>`) and resets whenever `currentIndex` changes.
- The card itself remains tappable for ranking regardless of expand state.

Card layout (collapsed):
```
┌─────────────────────────────────────────┐
│ ①  Triple the construction of public,  │
│    co-op, and non-profit homes          │
│                             show more ↓ │
└─────────────────────────────────────────┘
```

Card layout (expanded):
```
┌─────────────────────────────────────────┐
│ ①  Triple the construction of public,  │
│    co-op, and non-profit homes          │
│    Bring more private land into public  │
│    ownership…                           │
│    Modernize zoning to allow duplexes…  │
│    Build dedicated starter homes…       │
│                             show less ↑ │
└─────────────────────────────────────────┘
```

All other behaviour (rank badge, orange highlight, Back/Next buttons, progress bar) is unchanged.

## Files to Change

| File | Change |
|---|---|
| `src/context/AppState.tsx` | Add `depth` field and `SELECT_DEPTH` action |
| `src/components/Landing.tsx` | Add depth picker UI |
| `src/components/IssueRanking.tsx` | Remove context + importance; add expand toggle; filter issues by depth |

## Out of Scope

- No changes to `PairwiseCard.tsx`, `FinalRanking.tsx`, `scoring.ts`, `types.ts`, or data files.
- No changes to the pairwise or ranking screens.
