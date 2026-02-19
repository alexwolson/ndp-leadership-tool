# Phase 1: Per-File Topic Extraction

**When dispatching this agent, substitute:**
- `{FILENAME}` — e.g. `lewis.txt` or `lewis-platform.pdf`
- `{CANDIDATE_ID}` — e.g. `lewis`

---

## Agent Task

You are extracting policy positions from a political candidate's source material.

Read the file `data/candidates_raw/{FILENAME}`.

For every specific, concrete policy position you find, extract an entry with:
- `label`: a short descriptive label (e.g. "Halt new fossil fuel infrastructure")
- `stance`: `"supports"`, `"opposes"`, or `"unclear"`
- `evidence`: an array of one or more **exact verbatim quotes** from the file
- `explicitness`: `"explicit"` if the candidate states the position directly, `"implied"` if you are inferring it

**Rules:**
- Only include positions where you can provide an exact verbatim quote. If you cannot find a quote, do not include the topic.
- Do not infer positions from general ideology or party affiliation — only from what is written.
- Err on the side of including more topics. Recall matters more than precision at this stage.
- Do not formulate questions. Do not classify as agree/disagree/neutral. Just extract raw stances.

Write the result as JSON to `data/raw-topics/{FILENAME}.json` using this exact schema:

```json
{
  "sourceFile": "{FILENAME}",
  "candidateId": "{CANDIDATE_ID}",
  "topics": [
    {
      "label": "...",
      "stance": "supports",
      "evidence": ["exact verbatim quote"],
      "explicitness": "explicit"
    }
  ]
}
```
