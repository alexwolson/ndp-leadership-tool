# Phase 3 Redesign: Advocate + Lawyer Sub-Agents

**Date:** 2026-02-20

## Problem

The current Phase 3 prompt asks a single agent to both find the strongest case for a candidate and ensure claims are precisely grounded in quotes. These goals pull in opposite directions. In practice the agent paraphrases loosely — dropping meaningful qualifiers like "big" or "when they hit the market" — and adds specifics not present in the source quote (numbers, timelines, named mechanisms).

## Design

Phase 3 splits into two sub-phases, each running one agent per candidate in parallel.

---

### Phase 3a — Advocate (parallel, one per candidate)

**Role framing:** "You are a campaign researcher working for {CANDIDATE_NAME}. Your job is to find and document the strongest, most specific policy positions your candidate has taken on each issue. You are not inventing positions — only surfacing what they have actually said, from as many sources as you can find."

**Inputs:**
- `scripts/candidate-questions.json` — issue list
- `data/raw-topics/{CANDIDATE_ID}-*.json` — scraped positions from Phase 1

**Web search:** The advocate uses the Playwright MCP to search the open web (no domain restrictions) for additional statements by the candidate, using the candidate's name and issue keywords. It reads promising pages and extracts direct quotes.

**Task:** For each issue, draft the strongest honest case — 2–4 bullets of concrete, specific policy actions. Prioritise specificity. Where no meaningful position exists, leave an empty summary array.

**Output:** `scripts/candidate-positions-draft/{CANDIDATE_ID}.json`

**Draft schema:**
```json
{
  "candidateId": "ashton",
  "approaches": [
    {
      "issueId": "housing-supply-mechanism",
      "summary": [
        {
          "claim": "Ban big corporate landlords from buying affordable apartment buildings and starter homes when they hit the market",
          "source": "ashton-housing.txt.json",
          "quote": "Ban big corporate landlords from buying affordable apartment buildings and starter homes when they hit the market.",
          "uncertain": false
        },
        {
          "claim": "Not opposed to pipelines; will let membership decide",
          "source": "https://example.com/article",
          "quote": "Rob Ashton says he's not opposed to pipelines, will let membership decide",
          "uncertain": true,
          "note": "This is a news summary, not a direct Ashton quote — the original source may be more precise"
        }
      ]
    },
    {
      "issueId": "fossil-fuel-transition-pace",
      "summary": []
    }
  ]
}
```

`uncertain: true` is set when:
- The source is a paraphrase or news summary rather than a direct candidate quote
- The quote is ambiguous or uses unclear antecedents
- The claim requires any inference beyond the literal text

`note` is optional context for the lawyer explaining the uncertainty.

All 11 issue IDs must appear in the output. Web-sourced items use the URL as `source`.

---

### Phase 3b — Lawyer (parallel, one per candidate)

**Role framing:** "You are a meticulous legal reviewer. Your only job is to ensure that each claim means exactly what its supporting quote says — no more, no less."

**Input:** `scripts/candidate-positions-draft/{CANDIDATE_ID}.json`

**Task:** For every claim, apply one test: does this claim mean exactly what the quote says, and nothing more?

Check for:
- **Added specifics** — numbers, timelines, named mechanisms not in the quote
- **Dropped qualifiers** — words like "big", "when they hit the market", "more" that carry legal/policy meaning
- **Generalisation** — broadening a narrow quote into a sweeping claim

If the claim fails: revise it to remove the overreach. Pay extra scrutiny to items flagged `uncertain: true`, using the `note` as context.

Drop a claim entirely only if no revision can make it faithful — i.e. the quote does not support any concrete claim on its own.

**Output:** `scripts/candidate-positions/{CANDIDATE_ID}.json` — final schema with `claim`, `source`, `quote` only (no `uncertain` or `note` fields).

---

### Directory structure

```
scripts/
  candidate-positions-draft/   ← advocate output (preserved for inspection)
  candidate-positions/         ← lawyer output (final)
  prompts/
    phase3a-advocate.md
    phase3b-lawyer.md
```

The existing `phase3-classify-positions.md` is replaced by these two files.

---

## Pipeline execution (CLAUDE.md update)

Phase 3 becomes:

**Phase 3a — Advocate (parallel, one agent per candidate)**
1. Read `scripts/prompts/phase3a-advocate.md`
2. Substitute `{CANDIDATE_ID}` and `{CANDIDATE_NAME}`
3. Dispatch parallel agents

⚠️ Wait for all Phase 3a agents to complete before starting Phase 3b.

**Phase 3b — Lawyer (parallel, one agent per candidate)**
1. Read `scripts/prompts/phase3b-lawyer.md`
2. Substitute `{CANDIDATE_ID}`
3. Dispatch parallel agents

⚠️ **HUMAN REVIEW REQUIRED before Phase 4:** Review `scripts/candidate-positions/`. Check that claims are concrete policy actions and quotes are genuine verbatim excerpts.
