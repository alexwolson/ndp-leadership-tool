# NDP Leadership Tool

## Knowledge Extraction Pipeline

The pipeline extracts candidate policy positions from scraped source material and generates `src/data/issues.ts`.

### Prerequisites

- `data/candidates_raw/` must be populated (run `npm run scrape` first)

### Phase 1 — Extract topics (parallel, one agent per file)

For each file in `data/candidates_raw/` (`.txt` and `.pdf`):
1. Read `scripts/prompts/phase1-extract-topics.md`
2. Substitute `{FILENAME}` with the filename and `{CANDIDATE_ID}` with the filename prefix before any `-` or `.`
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all file agents in parallel using the Task tool

Output: `data/raw-topics/<filename>.json` per file

### Phase 2 — Synthesise topics (single agent)

1. Read `scripts/prompts/phase2-synthesize-topics.md`
2. Dispatch one general-purpose sub-agent with the prompt as-is

Output: `scripts/candidate-questions.json`

The `rationale` and `sourcedFrom` fields in this file are for human review only — they are not consumed by Phase 3 or by `compute-info-gain`.

**⚠️ HUMAN REVIEW REQUIRED before Phase 3:**
Edit `scripts/candidate-questions.json` — remove/rephrase/add questions as needed.

### Phase 3 — Classify positions (parallel, one agent per candidate)

Candidates: all IDs derived from files in `data/candidates_raw/` (the filename prefix before any `-` or `.`)

For each candidate:
1. Read `scripts/prompts/phase3-classify-positions.md`
2. Substitute `{CANDIDATE_ID}`
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all candidate agents in parallel using the Task tool

Output: `scripts/candidate-positions/<id>.json` per candidate

**⚠️ HUMAN REVIEW REQUIRED before Phase 4:**
Review each file in `scripts/candidate-positions/` — verify evidence quotes, correct misclassifications, pay extra attention to `"implied"` confidence entries.

### Phase 4 — Compute info gain (npm script)

```bash
npm run compute-info-gain
```

Output: `src/data/issues.ts` (auto-generated, do not edit manually)

Commit the result:

```bash
git add data/raw-topics/ scripts/candidate-questions.json scripts/candidate-positions/ src/data/issues.ts
git commit -m "data: run knowledge extraction pipeline and populate issues data"
```
