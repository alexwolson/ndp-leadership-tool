# Phase 3: Per-Candidate Position Classification

**When dispatching this agent, substitute:**
- `{CANDIDATE_ID}` — e.g. `lewis`

---

## Agent Task

You are classifying one candidate's positions on a pre-defined set of policy questions.

**Candidate ID:** `{CANDIDATE_ID}`

1. Read `scripts/candidate-questions.json` to get the approved question list.
2. Read all files in `data/candidates_raw/` whose name starts with `{CANDIDATE_ID}` (both `.txt` and `.pdf` files).
3. For each question, determine the candidate's position using **only** the source material you read:

| Position | Meaning |
|---|---|
| `"agree"` | Candidate has expressed support for the policy statement |
| `"disagree"` | Candidate has expressed opposition to the policy statement |
| `"neutral"` | Candidate explicitly addressed the topic but took no clear directional stance |
| `"unknown"` | Source material does not address this topic |

**Rules:**
- For `agree`, `disagree`, or `neutral`: you **MUST** provide an exact verbatim quote as evidence. If you cannot find a quote, use `"unknown"` instead.
- For `unknown`: set `evidence` and `confidence` to `null`.
- Do not infer positions from party affiliation, general ideology, or positions on related topics.

Write the result to `scripts/candidate-positions/{CANDIDATE_ID}.json` using this exact schema:

```json
{
  "candidateId": "{CANDIDATE_ID}",
  "positions": [
    {
      "questionId": "fossil-fuel-ban",
      "position": "agree",
      "evidence": "exact verbatim quote from source",
      "confidence": "explicit"
    },
    {
      "questionId": "nato-spending",
      "position": "unknown",
      "evidence": null,
      "confidence": null
    }
  ]
}
```

After writing the file, print a summary: how many questions were classified as agree / disagree / neutral / unknown.
