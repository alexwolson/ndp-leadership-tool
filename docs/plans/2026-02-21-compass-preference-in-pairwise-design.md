# Compass Preference Indicators in Pairwise Card

**Date:** 2026-02-21
**Status:** Approved

## Problem

The pairwise "Who do you prefer?" screen shows candidate approaches side by side, but gives the user no reminder of what they already decided in the compass phase. Users have to recall their earlier judgements from memory, which adds unnecessary cognitive load.

## Design

### Behaviour

In the pairwise card, `relevantIssues` (issues where both candidates have approaches) is split into two groups:

- **Evaluated issues** — issues with an entry in `issueAnswers` (the user answered them in the compass phase)
- **Unevaluated issues** — issues without an entry (filtered out by depth, or not yet reached)

Evaluated issues are rendered first, in the existing sort order. Each evaluated issue row shows a `★ your pick` badge inside whichever candidate's approach box the user ranked higher in the compass phase.

Unevaluated issues are placed behind a collapsed-by-default disclosure. When the fold is collapsed, a muted button reads `Show all issues ▸`. When expanded it reads `Hide ▴` and the unevaluated issue rows appear below. No badge or label appears on unevaluated rows.

If all issues for a pairing are unevaluated, the evaluated section is empty and the fold button appears at the top with all issues inside it.

### Preference derivation (per issue row)

```ts
const compassRanking = issueAnswers[issueId]?.ranking ?? null

let preferredId: string | null = null
if (compassRanking) {
  const idxA = compassRanking.indexOf(comparison.a)
  const idxB = compassRanking.indexOf(comparison.b)
  if (idxA !== -1 && (idxB === -1 || idxA < idxB)) preferredId = comparison.a
  else if (idxB !== -1) preferredId = comparison.b
}
```

The badge renders inside the candidate's approach box header:

```tsx
{preferredId === candId && (
  <span className="text-xs text-orange-600 font-medium">★ your pick</span>
)}
```

### Fold state

A single `useState<boolean>` (`showUnevaluated`, default `false`) in `PairwiseCard`. Resets to `false` whenever the comparison pair changes, via a `useEffect` keyed on `comparison.a` and `comparison.b`.

## Files to Change

| File | Change |
|---|---|
| `src/components/PairwiseCard.tsx` | Split issues into evaluated/unevaluated, add `★ your pick` badge, add fold disclosure |

No other files need to change. `issueAnswers` is already available via `useAppState()`.
