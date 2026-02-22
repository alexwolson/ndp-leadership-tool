# How-This-Works Intro Screens Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add two full-page "how this works" intro screens — one before the Compass phase and one before the Pairwise phase — each showing an annotated mock-up of the UI so users know what to do before starting.

**Architecture:** Two new screen values (`compass-intro`, `pairwise-intro`) added to the `Screen` type and the `App.tsx` router. Two new components (`CompassIntro`, `PairwiseIntro`) render purpose-built annotated mock-ups using existing design tokens. Landing and IssueRanking navigation buttons are updated to point to the new intro screens.

**Tech Stack:** React, TypeScript, Tailwind CSS v4 with custom theme tokens (`canvas`, `surface`, `ink`, `ember`, `ember-soft`, `ember-deep`, `prose`, `muted`, `stroke`), Source Serif 4 / Source Sans 3 fonts.

---

### Task 1: Extend the Screen type

**Files:**
- Modify: `src/types.ts:37`

**Step 1: Update the Screen union type**

Open `src/types.ts`. On line 37, change:

```ts
export type Screen = 'landing' | 'compass' | 'pairwise' | 'ranking'
```

to:

```ts
export type Screen = 'landing' | 'compass-intro' | 'compass' | 'pairwise-intro' | 'pairwise' | 'ranking'
```

**Step 2: Verify TypeScript is happy**

Run: `npm run build 2>&1 | head -30`

Expected: build succeeds (or only errors about the new screen values not being handled in `App.tsx` yet — that's fine, we'll fix it next).

**Step 3: Commit**

```bash
git add src/types.ts
git commit -m "feat: add compass-intro and pairwise-intro to Screen type"
```

---

### Task 2: Create the CompassIntro component

**Files:**
- Create: `src/components/CompassIntro.tsx`

**Step 1: Create the file with the full component**

```tsx
// src/components/CompassIntro.tsx
import { useAppDispatch } from '../context/AppState'

export default function CompassIntro() {
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-ink px-6 py-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-ember text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Phase 1 of 2
          </p>
          <h1 className="font-serif text-4xl font-bold text-surface leading-tight">
            How the Compass works
          </h1>
          <p className="text-surface/55 text-base mt-3 max-w-lg leading-relaxed">
            For each issue, rank the approaches you find most compelling.
          </p>
        </div>
      </header>

      <main className="flex-1 px-6 py-10">
        <div className="max-w-2xl mx-auto">

          {/* Annotated mock-up */}
          <div className="bg-surface rounded-xl border border-stroke overflow-hidden mb-10 shadow-sm">

            {/* Mock issue heading */}
            <div className="px-5 pt-5 pb-3 border-b border-stroke">
              <h2 className="font-serif text-lg font-bold text-prose">Housing affordability</h2>
              <p className="text-xs text-muted mt-0.5">
                Tap the approaches you find most compelling, in order of preference. Tap again to deselect.
              </p>
            </div>

            <div className="p-4 flex flex-col gap-3">

              {/* Mock card — unselected */}
              <div className="w-full text-left p-4 rounded-xl border-2 border-stroke bg-surface">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold bg-stroke text-muted">
                    ·
                  </div>
                  <ul className="flex-1 space-y-1">
                    <li className="text-sm text-prose leading-snug">
                      Build 500,000 non-market homes by 2030 through a public construction agency.
                    </li>
                    <li className="text-sm text-prose leading-snug">
                      Introduce vacancy taxes on empty investment properties.
                    </li>
                  </ul>
                </div>
              </div>

              {/* Mock card — selected (rank 1) with annotation */}
              <div className="relative">
                <div className="w-full text-left p-4 rounded-xl border-2 border-ember bg-ember-soft">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold bg-ember text-white">
                      1
                    </div>
                    <ul className="flex-1 space-y-1">
                      <li className="text-sm text-prose leading-snug">
                        Reform zoning laws to allow higher-density housing near transit hubs.
                      </li>
                      <li className="text-sm text-prose leading-snug">
                        Expand co-op housing funding through a new federal lending program.
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Annotation: rank badge */}
                <div className="absolute -right-2 top-2 flex items-center gap-1.5">
                  <span className="text-xs text-muted font-medium bg-canvas border border-stroke rounded px-2 py-0.5 whitespace-nowrap shadow-sm">
                    1st tap = your top pick
                  </span>
                  <span className="text-muted text-xs">←</span>
                </div>
              </div>

              {/* Annotation below cards */}
              <p className="text-xs text-muted text-center pt-1">
                Tap a second card to add a 2nd choice · tap a selected card to deselect it
              </p>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center">
            <button
              onClick={() => dispatch({ type: 'GO_TO', screen: 'compass' })}
              className="bg-ember hover:bg-ember-deep text-white font-semibold text-lg px-12 py-4 rounded-lg transition-colors"
            >
              Start the Compass →
            </button>
          </div>

        </div>
      </main>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add src/components/CompassIntro.tsx
git commit -m "feat: add CompassIntro screen with annotated mock-up"
```

---

### Task 3: Create the PairwiseIntro component

**Files:**
- Create: `src/components/PairwiseIntro.tsx`

**Step 1: Create the file with the full component**

```tsx
// src/components/PairwiseIntro.tsx
import { useAppDispatch } from '../context/AppState'

export default function PairwiseIntro() {
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-ink px-6 py-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-ember text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Phase 2 of 2
          </p>
          <h1 className="font-serif text-4xl font-bold text-surface leading-tight">
            How Pairwise Ranking works
          </h1>
          <p className="text-surface/55 text-base mt-3 max-w-lg leading-relaxed">
            Compare two candidates at a time — your choices build your ranked ballot.
          </p>
        </div>
      </header>

      <main className="flex-1 px-6 py-10">
        <div className="max-w-2xl mx-auto">

          {/* Annotated mock-up */}
          <div className="bg-surface rounded-xl border border-stroke overflow-hidden mb-10 shadow-sm">

            {/* Mock candidate header */}
            <div className="grid grid-cols-2 divide-x divide-stroke bg-canvas">
              {/* Candidate A */}
              <div className="p-4 text-center">
                <div className="w-14 h-14 rounded-full mx-auto mb-2 bg-stroke flex items-center justify-center text-muted text-xl font-bold">
                  A
                </div>
                <p className="font-semibold text-prose text-sm">Candidate A</p>
              </div>
              {/* Candidate B */}
              <div className="p-4 text-center">
                <div className="w-14 h-14 rounded-full mx-auto mb-2 bg-stroke flex items-center justify-center text-muted text-xl font-bold">
                  B
                </div>
                <p className="font-semibold text-prose text-sm">Candidate B</p>
              </div>
            </div>

            {/* Mock issue row */}
            <div className="p-4 border-t border-stroke">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
                Their approaches
              </p>
              <div className="border-b border-stroke pb-4">
                <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
                  Housing affordability
                </p>
                <div className="grid grid-cols-2 gap-3">

                  {/* Side A — with "your pick" badge */}
                  <div className="relative bg-canvas rounded-md p-3 border border-stroke">
                    <p className="text-xs font-semibold text-ember mb-1">Candidate A</p>
                    <p className="text-xs text-ember font-medium mb-1">★ your pick</p>
                    <ul className="space-y-1">
                      <li className="text-xs text-prose leading-snug">
                        Reform zoning laws near transit to allow higher density.
                      </li>
                    </ul>
                    {/* Annotation */}
                    <div className="absolute -top-5 left-0 right-0 flex justify-center">
                      <span className="text-xs text-muted font-medium bg-canvas border border-stroke rounded px-2 py-0.5 shadow-sm whitespace-nowrap">
                        ★ = your Compass choice
                      </span>
                    </div>
                  </div>

                  {/* Side B */}
                  <div className="bg-canvas rounded-md p-3 border border-stroke">
                    <p className="text-xs font-semibold text-ember mb-1">Candidate B</p>
                    <ul className="space-y-1">
                      <li className="text-xs text-prose leading-snug">
                        Build 500,000 non-market homes via a public construction agency.
                      </li>
                    </ul>
                  </div>

                </div>
              </div>
            </div>

            {/* Mock choice buttons with annotation */}
            <div className="relative p-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <button
                  disabled
                  className="py-3 bg-ember text-white font-semibold rounded-lg text-sm opacity-80 cursor-default"
                >
                  I prefer Candidate A
                </button>
                <button
                  disabled
                  className="py-3 bg-ember text-white font-semibold rounded-lg text-sm opacity-80 cursor-default"
                >
                  I prefer Candidate B
                </button>
              </div>
              {/* Annotation */}
              <p className="text-xs text-muted text-center mt-2">
                pick who you prefer overall — you'll do this for every pair
              </p>
            </div>

          </div>

          {/* CTA */}
          <div className="text-center">
            <button
              onClick={() => dispatch({ type: 'GO_TO', screen: 'pairwise' })}
              className="bg-ember hover:bg-ember-deep text-white font-semibold text-lg px-12 py-4 rounded-lg transition-colors"
            >
              Start Comparing →
            </button>
          </div>

        </div>
      </main>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add src/components/PairwiseIntro.tsx
git commit -m "feat: add PairwiseIntro screen with annotated mock-up"
```

---

### Task 4: Wire up the new screens in App.tsx

**Files:**
- Modify: `src/App.tsx`

**Step 1: Update App.tsx**

Replace the entire contents of `src/App.tsx` with:

```tsx
// src/App.tsx
import { useAppState } from './context/AppState'
import Landing from './components/Landing'
import CompassIntro from './components/CompassIntro'
import IssueRanking from './components/IssueRanking'
import PairwiseIntro from './components/PairwiseIntro'
import PairwiseCard from './components/PairwiseCard'
import FinalRanking from './components/FinalRanking'

export default function App() {
  const { screen } = useAppState()

  if (screen === 'landing') return <Landing />
  if (screen === 'compass-intro') return <CompassIntro />
  if (screen === 'compass') return <IssueRanking />
  if (screen === 'pairwise-intro') return <PairwiseIntro />
  if (screen === 'pairwise') return <PairwiseCard />
  if (screen === 'ranking') return <FinalRanking />
  return null
}
```

**Step 2: Verify TypeScript**

Run: `npm run build 2>&1 | head -30`

Expected: clean build, no errors.

**Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire compass-intro and pairwise-intro screens into router"
```

---

### Task 5: Update navigation in Landing.tsx

**Files:**
- Modify: `src/components/Landing.tsx:88`

**Step 1: Change the CTA button target**

In `src/components/Landing.tsx`, find the button's `onClick` on line 88:

```tsx
onClick={() => dispatch({ type: 'GO_TO', screen: 'compass' })}
```

Change it to:

```tsx
onClick={() => dispatch({ type: 'GO_TO', screen: 'compass-intro' })}
```

**Step 2: Verify in browser**

Run `npm run dev`, open the app, click "Begin the Compass →" — you should land on the CompassIntro screen, not immediately on the first issue.

**Step 3: Commit**

```bash
git add src/components/Landing.tsx
git commit -m "feat: navigate from Landing to compass-intro instead of compass"
```

---

### Task 6: Update navigation in IssueRanking.tsx

**Files:**
- Modify: `src/components/IssueRanking.tsx:79`

**Step 1: Change the last-issue navigation target**

In `src/components/IssueRanking.tsx`, find the `proceed` function. It currently dispatches `GO_TO screen: 'pairwise'` on line 79:

```tsx
dispatch({ type: 'GO_TO', screen: 'pairwise' })
```

Change it to:

```tsx
dispatch({ type: 'GO_TO', screen: 'pairwise-intro' })
```

**Step 2: Verify end-to-end in browser**

Run `npm run dev` and complete the full flow:
1. Landing → click "Begin the Compass →" → CompassIntro appears ✓
2. CompassIntro → click "Start the Compass →" → first issue appears ✓
3. Answer all issues → click "See my results →" → PairwiseIntro appears ✓
4. PairwiseIntro → click "Start Comparing →" → first pairwise card appears ✓

**Step 3: Commit**

```bash
git add src/components/IssueRanking.tsx
git commit -m "feat: navigate from IssueRanking to pairwise-intro instead of pairwise"
```
