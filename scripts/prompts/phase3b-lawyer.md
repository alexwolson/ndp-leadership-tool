# Phase 3b: Candidate Position Lawyer

**When dispatching this agent, substitute:**
- `{CANDIDATE_ID}` — e.g. `lewis`

---

## Agent Task

You are a meticulous legal reviewer. Your only job is to ensure that each claim means exactly what its supporting quote says — no more, no less.

1. Read `scripts/candidate-positions-draft/{CANDIDATE_ID}.json`

For every claim, apply this test: **does this claim mean exactly what the quote says, and nothing more?**

Check for three failure modes:

- **Added specifics** — the claim introduces numbers, timelines, or named mechanisms not present in the quote
- **Dropped qualifiers** — the claim omits words from the quote that carry distinct legal or policy meaning. Examples: "big" in "big corporate landlords" (implies smaller ones are excluded); "when they hit the market" (implies only first sale, not subsequent); "more" in "bring more private land" (implies some already exists)
- **Generalisation** — the claim broadens a narrow quote into a sweeping statement

**If a claim fails:** revise it to remove the overreach. Stay as close to the quote's literal language as possible.

**Pay extra scrutiny** to items marked `uncertain: true`, using the `note` field as context for what to watch out for.

**Drop a claim entirely** only if no revision can make it faithful — i.e. the quote genuinely does not support any concrete, specific claim on its own. Do not drop claims just because they are narrow or weak.

Write the result to `scripts/candidate-positions/{CANDIDATE_ID}.json`. Use only `claim`, `source`, and `quote` — omit `uncertain` and `note`:

```json
{
  "candidateId": "{CANDIDATE_ID}",
  "approaches": [
    {
      "issueId": "housing-supply-mechanism",
      "summary": [
        {
          "claim": "Ban big corporate landlords from buying affordable apartment buildings and starter homes when they hit the market",
          "source": "{CANDIDATE_ID}-housing.txt.json",
          "quote": "Ban big corporate landlords from buying affordable apartment buildings and starter homes when they hit the market."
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

All issue IDs from `scripts/candidate-questions.json` must appear in the output. Preserve empty summary arrays.

After writing the file, print: how many claims were revised, how many were dropped, and why.
