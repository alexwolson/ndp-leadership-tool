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
- If the candidate has no meaningful position on an issue, include it with an empty `summary` array
- Each bullet must cite its source: the `source` field is the filename from `data/raw-topics/` (e.g. `lewis-ideas-housing.txt.json`), and `quote` is a short verbatim excerpt (under 20 words) from the `evidence` field in that file

**On precision — this is critical for political claims:**
- `quote` must be copied character-for-character from the `evidence` field. Do not paraphrase, tidy up, or complete a partial sentence. If the source uses imprecise language, reproduce it exactly.
- `claim` must be a faithful compression of what the quote actually says. Do not infer intent, add specifics not in the quote (numbers, timelines, named mechanisms), or generalise beyond the literal text. If the quote is narrow, the claim must be narrow too.

Write the result to `scripts/candidate-positions/{CANDIDATE_ID}.json`:

```json
{
  "candidateId": "{CANDIDATE_ID}",
  "approaches": [
    {
      "issueId": "housing-affordability",
      "summary": [
        {
          "claim": "Ban corporate landlords from buying affordable apartments and starter homes",
          "source": "{CANDIDATE_ID}-housing.txt.json",
          "quote": "exact short verbatim excerpt from the evidence field"
        },
        {
          "claim": "Triple public and co-op housing to 20% of supply by 2040",
          "source": "{CANDIDATE_ID}-home.txt.json",
          "quote": "exact short verbatim excerpt from the evidence field"
        }
      ]
    }
  ]
}
```

After writing the file, print: how many issues had approaches, and the issue IDs covered.
