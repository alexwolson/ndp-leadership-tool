# Knowledge Extraction Pipeline Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an AI-assisted pipeline that extracts policy positions from scraped candidate source material, produces human-reviewable intermediate JSON artifacts, and generates the final `src/data/issues.ts` file consumed by the vote compass app.

**Architecture:** Four phases separated by two human review gates. Phases 1–3 are executed by Claude Code using the Task tool to dispatch sub-agents — no SDK scripts. Sub-agents use the Read and Write tools natively (including PDF reading). Phase 4 is a pure-computation npm script. Prompt templates for each phase are stored as markdown files so future sessions know exactly what to dispatch.

**Tech Stack:** TypeScript, tsx (already installed), Node.js built-in `fs` (Phase 4 only). Phases 1–3 require no additional dependencies — they run as Claude Code sub-agents.

---

## Task 1: Add `unknown` to Position type and update scoring (TDD)

**Files:**
- Modify: `src/types.ts`
- Modify: `src/lib/scoring.test.ts`
- Modify: `src/lib/scoring.ts`

### Step 1: Write the failing test

Add this test to `src/lib/scoring.test.ts`, inside the existing `describe('computeAlignmentScores', ...)` block:

```ts
it('treats unknown position as no contribution (neither penalises nor rewards)', () => {
  const issues: Issue[] = [
    { id: 'q1', question: 'Q1', informationGain: 1, positions: { a: 'unknown' as Position, b: 'agree' } },
  ]
  const answers: Record<string, CompassAnswer> = {
    q1: { position: 'agree', importance: 'normal' },
  }
  const scores = computeAlignmentScores(issues, answers, candidates)
  // a has unknown position — q1 contributes nothing, a scores 50 (neutral baseline)
  expect(scores['a']).toBe(50)
  // b agrees with user on q1 — b scores above baseline
  expect(scores['b']).toBeGreaterThan(50)
})
```

### Step 2: Run the test to confirm it fails

```bash
npm test src/lib/scoring.test.ts
```

Expected: FAIL — TypeScript error: `'unknown'` is not assignable to type `Position`.

### Step 3: Add `unknown` to the Position type

In `src/types.ts`, change:

```ts
export type Position = 'agree' | 'disagree' | 'neutral'
```

to:

```ts
export type Position = 'agree' | 'disagree' | 'neutral' | 'unknown'
```

### Step 4: Run the test again to confirm it now fails for the right reason

```bash
npm test src/lib/scoring.test.ts
```

Expected: FAIL — `scores['a']` is not 50. The test compiles but the assertion fails because scoring doesn't yet handle `unknown`.

### Step 5: Update scoring.ts to skip unknown positions

In `src/lib/scoring.ts`, find this line:

```ts
if (candidatePos === undefined) continue
```

Change it to:

```ts
if (candidatePos === undefined || candidatePos === 'unknown') continue
```

### Step 6: Run all tests to confirm they pass

```bash
npm test
```

Expected: All tests PASS. The new test passes; no regressions in existing tests.

### Step 7: Commit

```bash
git add src/types.ts src/lib/scoring.ts src/lib/scoring.test.ts
git commit -m "feat: add unknown position type and exclude from alignment scoring"
```

---

## Task 2: Update PairwiseCard to display `unknown` positions

**Files:**
- Modify: `src/components/PairwiseCard.tsx`

### Step 1: Add `unknown` to the label and colour maps

In `src/components/PairwiseCard.tsx`, find:

```ts
const POSITION_LABEL: Record<Position, string> = {
  agree: 'Agrees',
  disagree: 'Disagrees',
  neutral: 'Neutral',
}

const POSITION_COLOR: Record<Position, string> = {
  agree: 'text-green-700 bg-green-50',
  disagree: 'text-red-700 bg-red-50',
  neutral: 'text-gray-600 bg-gray-50',
}
```

Replace with:

```ts
const POSITION_LABEL: Record<Position, string> = {
  agree: 'Agrees',
  disagree: 'Disagrees',
  neutral: 'Neutral',
  unknown: 'Not stated',
}

const POSITION_COLOR: Record<Position, string> = {
  agree: 'text-green-700 bg-green-50',
  disagree: 'text-red-700 bg-red-50',
  neutral: 'text-gray-600 bg-gray-50',
  unknown: 'text-gray-400 bg-gray-50 italic',
}
```

`unknown` is lighter and italicised to clearly distinguish it from `neutral`.

### Step 2: Verify the TypeScript build passes

```bash
npm run build
```

Expected: No TypeScript errors.

### Step 3: Commit

```bash
git add src/components/PairwiseCard.tsx
git commit -m "feat: display unknown candidate positions as 'Not stated' in pairwise card"
```

---

## Task 3: Create output directory structure

**Files:**
- Create: `data/raw-topics/.gitkeep`
- Create: `scripts/candidate-positions/.gitkeep`

### Step 1: Create the directories

```bash
mkdir -p data/raw-topics scripts/candidate-positions
touch data/raw-topics/.gitkeep scripts/candidate-positions/.gitkeep
```

### Step 2: Commit

```bash
git add data/raw-topics/.gitkeep scripts/candidate-positions/.gitkeep
git commit -m "chore: create output directories for knowledge extraction pipeline"
```

---

## Task 4: Phase 1 prompt template — extract-topics

Documents the prompt Claude Code dispatches to each sub-agent when running Phase 1. One agent per file in `data/candidates_raw/`. The agent reads the file and writes its JSON output to `data/raw-topics/`.

**Files:**
- Create: `scripts/prompts/phase1-extract-topics.md`

### Step 1: Create the prompt template

Create `scripts/prompts/phase1-extract-topics.md`:

````markdown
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
````

### Step 2: Commit

```bash
git add scripts/prompts/phase1-extract-topics.md
git commit -m "feat: add Phase 1 topic extraction prompt template"
```

---

## Task 5: Phase 2 prompt template — synthesize-topics

Documents the prompt Claude Code dispatches to a single agent when running Phase 2. The agent reads all files in `data/raw-topics/` and writes the merged question list to `scripts/candidate-questions.json`.

**Files:**
- Create: `scripts/prompts/phase2-synthesize-topics.md`

### Step 1: Create the prompt template

Create `scripts/prompts/phase2-synthesize-topics.md`:

````markdown
# Phase 2: Topic Synthesis

**No substitutions required — dispatch this prompt as-is.**

---

## Agent Task

You are synthesising raw policy topics from multiple candidates into a balanced list of vote-compass questions.

Read all files in `data/raw-topics/`. Each file contains topics extracted from one candidate's source material.

**Your job:**
1. Group similar topics across candidates (e.g. "fossil fuel moratorium" and "ban new pipelines" are the same topic)
2. For each group, formulate ONE neutral declarative question — present tense, framed as a policy statement (e.g. "Canada should immediately halt approval of new fossil fuel infrastructure projects.")
3. Assign a kebab-case `id` to each question (e.g. `"fossil-fuel-ban"`)
4. Write a brief `rationale` explaining why the question was included
5. List which source files mentioned the topic in `sourcedFrom`

**Target 15–25 questions.** Prioritise topics where at least two candidates have taken explicit positions. Deprioritise topics mentioned by only one candidate unless the topic is unusually significant.

Do NOT assign positions to any candidate. Do NOT reference specific candidate stances in the question text — questions must be neutrally framed.

Write the result to `scripts/candidate-questions.json` using this exact schema:

```json
{
  "questions": [
    {
      "id": "kebab-case-id",
      "question": "Canada should ...",
      "rationale": "...",
      "sourcedFrom": ["lewis.txt", "mcpherson.txt"]
    }
  ]
}
```

After writing the file, print a summary: how many questions were generated, and the first 5 question texts.
````

### Step 2: Commit

```bash
git add scripts/prompts/phase2-synthesize-topics.md
git commit -m "feat: add Phase 2 topic synthesis prompt template"
```

---

## Task 6: Phase 3 prompt template — classify-positions

Documents the prompt Claude Code dispatches per candidate when running Phase 3. One agent per candidate. The agent reads all of the candidate's source files plus the approved question list, then writes its position classifications to `scripts/candidate-positions/<id>.json`.

**Files:**
- Create: `scripts/prompts/phase3-classify-positions.md`

### Step 1: Create the prompt template

Create `scripts/prompts/phase3-classify-positions.md`:

````markdown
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
````

### Step 2: Commit

```bash
git add scripts/prompts/phase3-classify-positions.md
git commit -m "feat: add Phase 3 position classification prompt template"
```

---

## Task 6b: Document pipeline execution in CLAUDE.md

Creates a CLAUDE.md file at the repo root so future Claude Code sessions know exactly how to execute each phase of the pipeline.

**Files:**
- Create: `CLAUDE.md`

### Step 1: Create CLAUDE.md

Create `CLAUDE.md` at the repo root:

```markdown
# NDP Leadership Tool

## Knowledge Extraction Pipeline

The pipeline extracts candidate policy positions from scraped source material and generates `src/data/issues.ts`.

### Prerequisites

- `data/candidates_raw/` must be populated (run `npm run scrape` first)
- `ANTHROPIC_API_KEY` must be set in environment (for the final `compute-info-gain` step only)

### Phase 1 — Extract topics (parallel, one agent per file)

For each file in `data/candidates_raw/` (`.txt` and `.pdf`):
1. Read `scripts/prompts/phase1-extract-topics.md`
2. Substitute `{FILENAME}` and `{CANDIDATE_ID}` (candidate ID is the filename prefix before any `-`)
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all file agents in parallel

Output: `data/raw-topics/<filename>.json` per file

### Phase 2 — Synthesise topics (single agent)

1. Read `scripts/prompts/phase2-synthesize-topics.md`
2. Dispatch one general-purpose sub-agent with the prompt as-is

Output: `scripts/candidate-questions.json`

**⚠️ HUMAN REVIEW REQUIRED before Phase 3:**
Edit `scripts/candidate-questions.json` — remove/rephrase/add questions as needed.

### Phase 3 — Classify positions (parallel, one agent per candidate)

Candidates: `ashton`, `johnston`, `lewis`, `mcpherson`, `mcquail`

For each candidate:
1. Read `scripts/prompts/phase3-classify-positions.md`
2. Substitute `{CANDIDATE_ID}`
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all candidate agents in parallel

Output: `scripts/candidate-positions/<id>.json` per candidate

**⚠️ HUMAN REVIEW REQUIRED before Phase 4:**
Review each file in `scripts/candidate-positions/` — verify evidence quotes, correct misclassifications, pay attention to `"implied"` confidence entries.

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
```

### Step 2: Commit

```bash
git add CLAUDE.md
git commit -m "docs: add CLAUDE.md with pipeline execution instructions"
```

---

## Task 7: Update compute-info-gain.ts

Rewrite to read from the new `scripts/candidate-questions.json` + `scripts/candidate-positions/*.json` format instead of the old `scripts/extracted-positions.json`. Exclude `unknown` positions from entropy calculation.

**Files:**
- Modify: `scripts/compute-info-gain.ts`

### Step 1: Replace the script contents

Replace the entire contents of `scripts/compute-info-gain.ts` with:

```ts
import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const QUESTIONS_PATH = join(__dirname, 'candidate-questions.json')
const POSITIONS_DIR = join(__dirname, 'candidate-positions')
const OUTPUT_PATH = join(__dirname, '../src/data/issues.ts')

/**
 * Computes entropy-based information gain for a set of candidate positions.
 * Positions with value "unknown" are excluded — they represent absence of evidence,
 * not a policy stance, and should not influence differentiation scoring.
 *
 * Returns a value between 0 (all candidates agree) and 1 (maximally split).
 * Returns 0 if fewer than 2 candidates have known positions.
 */
function informationGain(positions: string[]): number {
  const known = positions.filter(p => p !== 'unknown')
  if (known.length < 2) return 0

  const counts: Record<string, number> = {}
  for (const p of known) {
    counts[p] = (counts[p] ?? 0) + 1
  }

  const n = known.length
  let h = 0
  for (const count of Object.values(counts)) {
    const p = count / n
    if (p > 0) h -= p * Math.log2(p)
  }

  const maxEntropy = Math.log2(3) // 3 possible known positions: agree, disagree, neutral
  return h / maxEntropy
}

function main() {
  const { questions } = JSON.parse(readFileSync(QUESTIONS_PATH, 'utf-8'))

  // Read all candidate position files
  const positionFiles = readdirSync(POSITIONS_DIR).filter(f => f.endsWith('.json'))

  if (positionFiles.length === 0) {
    console.error('No position files found in scripts/candidate-positions/. Run classify-positions first.')
    process.exit(1)
  }

  // Build a lookup: candidateId → { questionId → position }
  const allPositions: Record<string, Record<string, string>> = {}
  const candidateIds: string[] = []

  for (const file of positionFiles) {
    const { candidateId, positions } = JSON.parse(
      readFileSync(join(POSITIONS_DIR, file), 'utf-8')
    )
    candidateIds.push(candidateId)
    allPositions[candidateId] = {}
    for (const p of positions) {
      allPositions[candidateId][p.questionId] = p.position
    }
  }

  const issues = questions.map((q: { id: string; question: string }) => {
    const positions: Record<string, string> = {}
    for (const candidateId of candidateIds) {
      positions[candidateId] = allPositions[candidateId]?.[q.id] ?? 'unknown'
    }

    const gain = Math.round(informationGain(Object.values(positions)) * 100) / 100

    return {
      id: q.id,
      question: q.question,
      informationGain: gain,
      positions,
    }
  })

  // Sort by information gain descending — most differentiating questions first
  issues.sort((a: { informationGain: number }, b: { informationGain: number }) =>
    b.informationGain - a.informationGain
  )

  const output = `// AUTO-GENERATED by scripts/compute-info-gain.ts — do not edit manually
import type { Issue } from '../types'

export const issues: Issue[] = ${JSON.stringify(issues, null, 2)}
`

  writeFileSync(OUTPUT_PATH, output)
  console.log(`Written ${issues.length} issues to src/data/issues.ts`)
  console.log('\nTop 5 by information gain:')
  issues
    .slice(0, 5)
    .forEach((i: { informationGain: number; question: string }) =>
      console.log(`  ${i.informationGain.toFixed(2)}  ${i.question}`)
    )
  console.log('\nDone. Commit src/data/issues.ts to complete the pipeline.')
}

main()
```

### Step 2: Verify the script compiles

```bash
npx tsc --noEmit
```

Expected: No TypeScript errors.

### Step 3: Run full test suite to confirm no regressions

```bash
npm test
```

Expected: All tests pass.

### Step 4: Commit

```bash
git add scripts/compute-info-gain.ts
git commit -m "feat: update compute-info-gain to read new pipeline format and exclude unknown positions"
```

---

## Task 8: End-to-end smoke test

Verify the full pipeline runs correctly once `data/candidates_raw/` is populated by the scraper.

### Step 1: Run Phase 1

```bash
ANTHROPIC_API_KEY=your_key npm run extract-topics
```

Expected: One `.json` file per source file in `data/raw-topics/`. Check a sample file — each topic should have at least one evidence quote that appears verbatim in the source.

### Step 2: Run Phase 2

```bash
ANTHROPIC_API_KEY=your_key npm run synthesize-topics
```

Expected: `scripts/candidate-questions.json` created with 15–25 questions.

### Step 3: Human Review #1

Open `scripts/candidate-questions.json`. For each question:
- Is it neutrally framed?
- Does the `rationale` make sense?
- Are there obvious duplicates?
- Are there important topics missing?

Edit directly in the file. Add, remove, or rephrase questions as needed. The `rationale` and `sourcedFrom` fields can be removed after review — they are not used by downstream scripts.

### Step 4: Run Phase 3

```bash
ANTHROPIC_API_KEY=your_key npm run classify-positions
```

Expected: Five `.json` files in `scripts/candidate-positions/`. Each should have one entry per question.

### Step 5: Human Review #2

Open each file in `scripts/candidate-positions/`. For each position:
- Does the evidence quote support the classification?
- Are `implied` confidence entries plausible?
- Are there positions that should be `unknown` but were classified?

Edit `position` fields and `evidence` fields directly. Do not change `questionId` values.

### Step 6: Run Phase 4

```bash
npm run compute-info-gain
```

Expected: `src/data/issues.ts` generated. Spot-check:
- Questions where all candidates agree should have `informationGain` near `0`
- Questions with mixed positions should have higher values

### Step 7: Commit all pipeline artifacts

```bash
git add data/raw-topics/ scripts/candidate-questions.json scripts/candidate-positions/ src/data/issues.ts
git commit -m "data: run knowledge extraction pipeline and populate issues data"
```

---

## Pipeline Summary

```
[Claude Code] Run Phase 1     # dispatch parallel sub-agents, one per file in data/candidates_raw/
[Claude Code] Run Phase 2     # dispatch single synthesis sub-agent
# ← human review of scripts/candidate-questions.json
[Claude Code] Run Phase 3     # dispatch parallel sub-agents, one per candidate
# ← human review of scripts/candidate-positions/*.json
npm run compute-info-gain     # Phase 4 — compute entropy, write src/data/issues.ts
```

See `CLAUDE.md` for detailed execution instructions.
