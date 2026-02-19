# Phase 3: Per-Candidate Approach Extraction

**When dispatching this agent, substitute:**
- `{CANDIDATE_ID}` — e.g. `lewis`

---

## Agent Task

You are summarising one candidate's approach to each issue domain.

1. Read `scripts/candidate-questions.json` to get the list of issue domains
2. Read all files in `data/raw-topics/` whose filename starts with `{CANDIDATE_ID}-`
3. For each issue, write a 2–4 bullet summary of this candidate's concrete approach

**Rules:**
- Only include an issue if the candidate has a meaningful, specific position (not just a general value statement)
- Each bullet must be a concrete policy action, not a value: "Ban corporate landlords from buying starter homes" not "Believes in affordable housing"
- Keep each bullet to one line, under 15 words
- If the candidate has no meaningful position on an issue, omit that issue entirely

Write the result to `scripts/candidate-positions/{CANDIDATE_ID}.json`:

```json
{
  "candidateId": "{CANDIDATE_ID}",
  "approaches": [
    {
      "issueId": "housing-affordability",
      "summary": [
        "Ban corporate landlords from buying affordable apartments and starter homes",
        "Triple public and co-op housing to 20% of supply by 2040",
        "National rent control and end to renovictions"
      ]
    }
  ]
}
```

After writing the file, print: how many issues had approaches, and the issue IDs covered.
