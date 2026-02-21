# Compass Preference Indicators in Pairwise Card Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Show a `★ your pick` badge on whichever candidate's approach the user ranked higher during the compass phase, and move unevaluated issues behind a collapsed fold.

**Architecture:** All changes are confined to `PairwiseCard.tsx`. `issueAnswers` (which holds compass rankings) is already available via `useAppState()`. No new state, utilities, or types are needed.

**Tech Stack:** React, TypeScript, Tailwind CSS. Run `npm run dev` to verify visually. Run `npm test` to check nothing is broken.

---

### Task 1: Add fold-open state and reset it on comparison change

**Files:**
- Modify: `src/components/PairwiseCard.tsx`

`showUnevaluated` is a boolean that tracks whether the fold is open. It must reset to `false` whenever the pair changes so each new comparison starts with the fold closed.

**Step 1: Add `useState` to the existing React import**

The file currently imports only `useEffect`. Change line 1 to:

```tsx
import { useEffect, useState } from 'react'
```

**Step 2: Add the `showUnevaluated` state below the existing hooks**

Add this line directly after the `const done = comparisonHistory.length` line (currently line 28):

```tsx
const [showUnevaluated, setShowUnevaluated] = useState(false)
```

**Step 3: Add an effect to reset the fold on comparison change**

Add this block directly after the existing `useEffect` (the one that navigates to 'ranking'):

```tsx
useEffect(() => {
  setShowUnevaluated(false)
}, [comparison.a, comparison.b])
```

**Step 4: Run the tests to confirm nothing is broken**

```bash
npm test
```

Expected: all tests pass (no component tests exist for PairwiseCard, so the suite should be identical to before).

---

### Task 2: Split `relevantIssues` into evaluated and unevaluated groups

**Files:**
- Modify: `src/components/PairwiseCard.tsx`

**Step 1: Replace the `relevantIssues` declaration with two arrays**

The current block (lines 31–41) is:

```tsx
// Issues where both candidates have an approach bundle — these are the relevant comparisons
const relevantIssues = issues
  .filter(issue =>
    issue.bundles.some(b => b.candidateId === comparison.a) &&
    issue.bundles.some(b => b.candidateId === comparison.b)
  )
  .sort((a, b) => {
    const impA = IMPORTANCE_ORDER[issueAnswers[a.id]?.importance ?? 'normal']
    const impB = IMPORTANCE_ORDER[issueAnswers[b.id]?.importance ?? 'normal']
    if (impA !== impB) return impA - impB
    return b.informationGain - a.informationGain
  })
```

Replace it with:

```tsx
// Issues where both candidates have an approach bundle — these are the relevant comparisons
const relevantIssues = issues
  .filter(issue =>
    issue.bundles.some(b => b.candidateId === comparison.a) &&
    issue.bundles.some(b => b.candidateId === comparison.b)
  )
  .sort((a, b) => {
    const impA = IMPORTANCE_ORDER[issueAnswers[a.id]?.importance ?? 'normal']
    const impB = IMPORTANCE_ORDER[issueAnswers[b.id]?.importance ?? 'normal']
    if (impA !== impB) return impA - impB
    return b.informationGain - a.informationGain
  })

const evaluatedIssues = relevantIssues.filter(i => issueAnswers[i.id] !== undefined)
const unevaluatedIssues = relevantIssues.filter(i => issueAnswers[i.id] === undefined)
```

**Step 2: Run tests**

```bash
npm test
```

Expected: all tests pass.

---

### Task 3: Add `★ your pick` badge inside `renderIssueRow`

**Files:**
- Modify: `src/components/PairwiseCard.tsx`

**Step 1: Derive `preferredId` at the top of `renderIssueRow`**

`renderIssueRow` currently starts at line 49. Add these lines immediately after the two `const bundle` declarations (after `const bundleB = ...`):

```tsx
const compassRanking = issueAnswers[issueId]?.ranking ?? null
let preferredId: string | null = null
if (compassRanking) {
  const idxA = compassRanking.indexOf(comparison!.a)
  const idxB = compassRanking.indexOf(comparison!.b)
  if (idxA !== -1 && (idxB === -1 || idxA < idxB)) preferredId = comparison!.a
  else if (idxB !== -1) preferredId = comparison!.b
}
```

**Step 2: Add the badge to each candidate's approach box**

The two approach boxes are nearly identical. Each has a `<p>` showing the candidate's first name. Add the badge line immediately after each name `<p>`.

For candA's box (currently rendered as `{candA.name.split(' ')[0]}`):

```tsx
<div className="bg-orange-50 rounded-lg p-3">
  <p className="text-xs font-medium text-orange-700 mb-1">
    {candA.name.split(' ')[0]}
  </p>
  {preferredId === comparison!.a && (
    <p className="text-xs text-orange-600 font-medium mb-1">★ your pick</p>
  )}
  <ul className="space-y-1">
    {bundleA?.summary.map((point, i) => (
      <li key={i} className="text-xs text-gray-700 leading-snug">
        {point}
      </li>
    )) ?? <li className="text-xs text-gray-400 italic">No position stated</li>}
  </ul>
</div>
```

For candB's box (currently rendered as `{candB.name.split(' ')[0]}`):

```tsx
<div className="bg-orange-50 rounded-lg p-3">
  <p className="text-xs font-medium text-orange-700 mb-1">
    {candB.name.split(' ')[0]}
  </p>
  {preferredId === comparison!.b && (
    <p className="text-xs text-orange-600 font-medium mb-1">★ your pick</p>
  )}
  <ul className="space-y-1">
    {bundleB?.summary.map((point, i) => (
      <li key={i} className="text-xs text-gray-700 leading-snug">
        {point}
      </li>
    )) ?? <li className="text-xs text-gray-400 italic">No position stated</li>}
  </ul>
</div>
```

**Step 3: Run tests**

```bash
npm test
```

Expected: all tests pass.

---

### Task 4: Replace the issue list render with evaluated + fold + unevaluated

**Files:**
- Modify: `src/components/PairwiseCard.tsx`

The current render block (inside `{/* Issue-by-issue approach comparison */}`) is:

```tsx
{relevantIssues.length === 0 ? (
  <p className="text-sm text-gray-400 italic">No shared issues found.</p>
) : (
  relevantIssues.map(i => renderIssueRow(i.id))
)}
```

Replace it entirely with:

```tsx
{relevantIssues.length === 0 ? (
  <p className="text-sm text-gray-400 italic">No shared issues found.</p>
) : (
  <>
    {evaluatedIssues.map(i => renderIssueRow(i.id))}

    {unevaluatedIssues.length > 0 && (
      <>
        <button
          onClick={() => setShowUnevaluated(v => !v)}
          className="w-full text-left text-xs text-gray-400 hover:text-gray-600 py-3 transition-colors"
        >
          {showUnevaluated ? 'Hide ▴' : `Show all issues ▸`}
        </button>
        {showUnevaluated && unevaluatedIssues.map(i => renderIssueRow(i.id))}
      </>
    )}
  </>
)}
```

**Step 2: Run tests**

```bash
npm test
```

Expected: all tests pass.

**Step 3: Verify visually**

```bash
npm run dev
```

Walk through the app to the pairwise screen. Check:
- [ ] Issues answered in compass show `★ your pick` on the correct candidate
- [ ] Issues not answered in compass are hidden behind the fold
- [ ] Fold opens and closes correctly
- [ ] Fold resets to closed when moving to the next comparison

**Step 4: Commit**

```bash
git add src/components/PairwiseCard.tsx
git commit -m "feat: show compass preference badges and fold unevaluated issues in pairwise card"
```
