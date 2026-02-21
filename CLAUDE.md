# NDP Leadership Tool

## Knowledge Extraction Pipeline

The pipeline extracts candidate policy positions from scraped source material and generates `src/data/issues.ts`.

### Prerequisites

- `data/candidates_raw/` must be populated (run `npm run scrape` first)

### Phase 1 — Extract topics (parallel, one agent per file)

For each file in `data/candidates_raw/` (`.txt` and `.pdf`):
1. Read `scripts/prompts/phase1-extract-topics.md`
2. Copy the prompt verbatim — substitute ONLY `{FILENAME}` with the filename and `{CANDIDATE_ID}` with the filename prefix before any `-` or `.`, do not rewrite or paraphrase any other part
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all file agents in parallel using the Task tool

Output: `data/raw-topics/<filename>.json` per file

### Phase 2 — Synthesise topics (single agent)

1. Read `scripts/prompts/phase2-synthesize-topics.md`
2. Dispatch one general-purpose sub-agent with the prompt as-is

Output: `scripts/candidate-questions.json` — format: `{ "issues": [{ "id", "problem", "context" }] }`

**⚠️ HUMAN REVIEW REQUIRED before Phase 3:**
Edit `scripts/candidate-questions.json` — remove/rephrase/add issues as needed.

### Phase 3a — Advocate (parallel, one agent per candidate)

Candidates: all IDs derived from files in `data/candidates_raw/` (the filename prefix before any `-` or `.`). Candidate names: ashton → Rob Ashton, johnston → Tanille Johnston, lewis → Avi Lewis, mcpherson → Heather McPherson, mcquail → Tony McQuail.

For each candidate:
1. Read `scripts/prompts/phase3a-advocate.md`
2. Copy the prompt verbatim — substitute ONLY `{CANDIDATE_ID}` and `{CANDIDATE_NAME}`, do not rewrite or paraphrase any other part
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all candidate agents in parallel using the Task tool

Output: `scripts/candidate-positions-draft/<id>.json` per candidate — format: `{ "candidateId", "approaches": [{ "issueId", "summary": [{ "claim", "source", "quote", "uncertain", "note?" }] }] }`

**⚠️ Wait for all Phase 3a agents to complete before starting Phase 3b.**

### Phase 3b — Lawyer (parallel, one agent per candidate)

For each candidate:
1. Read `scripts/prompts/phase3b-lawyer.md`
2. Copy the prompt verbatim — substitute ONLY `{CANDIDATE_ID}`, do not rewrite or paraphrase any other part
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all candidate agents in parallel using the Task tool

Output: `scripts/candidate-positions/<id>.json` per candidate — format: `{ "candidateId", "approaches": [{ "issueId", "summary": [{ "claim", "source", "quote" }] }] }`

**⚠️ HUMAN REVIEW REQUIRED before Phase 4:**
Review each file in `scripts/candidate-positions/` — check that:
- `claim` bullets are concrete policy actions, not value statements
- `quote` is a genuine verbatim excerpt that supports the claim
- `source` points to the correct file in `data/raw-topics/` or a valid URL

### Phase 4 — Compute info gain (npm script)

```bash
npm run compute-info-gain
```

Output: `src/data/issues.ts` (auto-generated, do not edit manually)

Commit the result:

```bash
git add data/raw-topics/ scripts/candidate-questions.json scripts/candidate-positions-draft/ scripts/candidate-positions/ src/data/issues.ts
git commit -m "data: run knowledge extraction pipeline and populate issues data"
```
