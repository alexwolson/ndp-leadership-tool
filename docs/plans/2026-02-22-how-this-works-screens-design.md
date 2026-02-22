# Design: "How This Works" Intro Screens

Date: 2026-02-22

## Summary

Add two full-page intro screens — one before the Compass phase and one before the Pairwise phase — that show an annotated mock-up of the UI so users know what to do before they start each phase. Both screens require a mandatory dismiss (no skip).

## Screen Flow

```
Landing → compass-intro → IssueRanking → pairwise-intro → PairwiseCard → FinalRanking
```

- Landing's "Begin the Compass →" button navigates to `compass-intro`
- IssueRanking's last-issue "See my results →" button navigates to `pairwise-intro`
- Each intro screen has a single CTA that navigates forward; no back button

## New App State Values

Two new screen values added to the state machine:
- `compass-intro`
- `pairwise-intro`

## Compass Intro Screen (`compass-intro`)

**Headline:** "How the Compass works"
**Subhead:** "For each issue, rank the approaches you find most compelling."

**Annotated mock-up:**
- A single fake issue card (e.g. "Housing affordability")
- Two approach cards: one unselected, one selected showing rank badge "1" in ember colour
- Callout label on rank badge: "tap to rank — tap again to deselect"
- Callout label showing ordering mechanic: "first tap = 1st choice, second tap = 2nd choice"

**CTA:** "Start the Compass →" → navigates to `compass`

## Pairwise Intro Screen (`pairwise-intro`)

**Headline:** "How Pairwise Ranking works"
**Subhead:** "Compare two candidates at a time — your choices build your ranked ballot."

**Annotated mock-up:**
- Two candidate columns (placeholder avatar circles) side by side
- One fake issue row with a short approach blurb in each column
- "★ your pick" label visible on one side
- Callout label on choice buttons: "pick who you prefer overall"
- Callout label on "★ your pick" badge: "reflects your Compass answers"

**CTA:** "Start Comparing →" → navigates to `pairwise`

## Implementation Notes

- Both intro screens are purpose-built components using existing Tailwind design tokens
- No real component logic is reused — all mock-up content is hardcoded demo data
- Callout annotations are inline within the mock layout (small labelled arrows or badges)
- No localStorage persistence — screens appear every time (mandatory, no "don't show again")
