# Knowledge Extraction Pipeline Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an AI-assisted pipeline that extracts policy positions from scraped candidate source material, produces human-reviewable intermediate JSON artifacts, and generates the final `src/data/issues.ts` file consumed by the vote compass app.

**Architecture:** Four phases separated by two human review gates. Phases 1 and 3 dispatch parallel API calls (one per file and one per candidate respectively). Phase 2 is a single synthesis call. Phase 4 is a pure-computation script. PDFs are passed directly to the Claude API as base64 document blocks — no PDF parsing library needed. All scripts use `@anthropic-ai/sdk` and `tsx`.

**Tech Stack:** TypeScript, tsx (already installed), `@anthropic-ai/sdk` (already installed), Node.js built-in `fs`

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

## Task 4: Phase 1 script — extract-topics.ts

Reads each file in `data/candidates_raw/`, calls Claude to extract raw policy stances with verbatim evidence, writes one JSON per file to `data/raw-topics/`.

**Files:**
- Create: `scripts/extract-topics.ts`
- Modify: `package.json`

### Step 1: Create the script

Create `scripts/extract-topics.ts`:

```ts
import Anthropic from '@anthropic-ai/sdk'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs'
import { join, extname, basename, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const client = new Anthropic()

const RAW_DIR = join(__dirname, '../data/candidates_raw')
const OUTPUT_DIR = join(__dirname, '../data/raw-topics')

const CANDIDATES = ['ashton', 'johnston', 'lewis', 'mcpherson', 'mcquail']

function getCandidateId(filename: string): string {
  for (const id of CANDIDATES) {
    if (filename.startsWith(id)) return id
  }
  throw new Error(`Cannot determine candidate ID from filename: ${filename}`)
}

const SYSTEM_PROMPT = `You are extracting policy positions from a political candidate's source material.

For every specific, concrete policy position you find, extract an entry with:
- label: a short descriptive label (e.g. "Halt new fossil fuel infrastructure")
- stance: "supports", "opposes", or "unclear"
- evidence: an array of one or more exact verbatim quotes from the source
- explicitness: "explicit" if the candidate states the position directly, "implied" if you are inferring it

Rules:
- Only include positions where you can provide an exact verbatim quote. If you cannot find a quote, do not include the topic.
- Do not infer positions from general ideology or party affiliation — only from what is written.
- Err on the side of including more topics. Recall matters more than precision at this stage.
- Do not formulate questions. Do not classify as agree/disagree/neutral. Just extract raw stances.

Respond with ONLY valid JSON. No markdown fences, no commentary.`

async function extractFromTxt(candidateId: string, filename: string, filePath: string): Promise<object> {
  const content = readFileSync(filePath, 'utf-8')

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Candidate ID: ${candidateId}\nSource file: ${filename}\n\nSource content:\n---\n${content}\n---\n\nRespond with JSON matching this schema:\n{"sourceFile":"${filename}","candidateId":"${candidateId}","topics":[{"label":"...","stance":"supports"|"opposes"|"unclear","evidence":["exact quote"],"explicitness":"explicit"|"implied"}]}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return JSON.parse(text.trim())
}

async function extractFromPdf(candidateId: string, filename: string, filePath: string): Promise<object> {
  const pdfData = readFileSync(filePath)
  const base64 = pdfData.toString('base64')

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'document',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: base64,
            },
          } as any,
          {
            type: 'text',
            text: `Candidate ID: ${candidateId}\nSource file: ${filename}\n\nExtract policy positions from the PDF above.\n\nRespond with JSON matching this schema:\n{"sourceFile":"${filename}","candidateId":"${candidateId}","topics":[{"label":"...","stance":"supports"|"opposes"|"unclear","evidence":["exact quote"],"explicitness":"explicit"|"implied"}]}`,
          },
        ],
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return JSON.parse(text.trim())
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const files = readdirSync(RAW_DIR).filter(f => f.endsWith('.txt') || f.endsWith('.pdf'))

  if (files.length === 0) {
    console.error('No .txt or .pdf files found in data/candidates_raw/')
    process.exit(1)
  }

  console.log(`Found ${files.length} file(s) to process.\n`)

  for (const filename of files) {
    const filePath = join(RAW_DIR, filename)
    const candidateId = getCandidateId(filename)
    const outputPath = join(OUTPUT_DIR, `${filename}.json`)

    console.log(`Processing ${filename} (${candidateId})...`)

    const isPdf = extname(filename).toLowerCase() === '.pdf'
    const result = isPdf
      ? await extractFromPdf(candidateId, filename, filePath)
      : await extractFromTxt(candidateId, filename, filePath)

    writeFileSync(outputPath, JSON.stringify(result, null, 2))
    console.log(`  → ${outputPath}`)
  }

  console.log('\nPhase 1 complete. Review data/raw-topics/ then run: npm run synthesize-topics')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
```

### Step 2: Add the npm script

In `package.json`, add to the `"scripts"` block:

```json
"extract-topics": "tsx scripts/extract-topics.ts"
```

### Step 3: Verify the script compiles

```bash
npx tsc --noEmit
```

Expected: No TypeScript errors.

### Step 4: Commit

```bash
git add scripts/extract-topics.ts package.json
git commit -m "feat: add Phase 1 per-file topic extraction script"
```

---

## Task 5: Phase 2 script — synthesize-topics.ts

Reads all `data/raw-topics/*.json` files and calls Claude once to deduplicate, group, and formulate balanced vote-compass questions. Output is the human-editable `scripts/candidate-questions.json`.

**Files:**
- Create: `scripts/synthesize-topics.ts`
- Modify: `package.json`

### Step 1: Create the script

Create `scripts/synthesize-topics.ts`:

```ts
import Anthropic from '@anthropic-ai/sdk'
import { readFileSync, writeFileSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const client = new Anthropic()

const RAW_TOPICS_DIR = join(__dirname, '../data/raw-topics')
const OUTPUT_PATH = join(__dirname, 'candidate-questions.json')

async function main() {
  const files = readdirSync(RAW_TOPICS_DIR).filter(f => f.endsWith('.json'))

  if (files.length === 0) {
    console.error('No files found in data/raw-topics/. Run extract-topics first.')
    process.exit(1)
  }

  const allTopics = files.map(f =>
    JSON.parse(readFileSync(join(RAW_TOPICS_DIR, f), 'utf-8'))
  )

  console.log(`Synthesising ${files.length} topic file(s) into questions...\n`)

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 4096,
    system: `You are synthesising raw policy topics from multiple candidates into a balanced list of vote-compass questions.

Your job:
1. Group similar topics across candidates (e.g. "fossil fuel moratorium" and "ban new pipelines" are the same topic)
2. For each group, formulate ONE neutral declarative question — present tense, framed as a policy statement (e.g. "Canada should immediately halt approval of new fossil fuel infrastructure projects.")
3. Assign a kebab-case id to each question (e.g. "fossil-fuel-ban")
4. Write a brief rationale explaining why the question was included
5. List which source files mentioned the topic in "sourcedFrom"

Target 15–25 questions. Prioritise topics where at least two candidates have taken explicit positions. Deprioritise topics mentioned by only one candidate unless the topic is unusually significant.

Do NOT assign positions to any candidate. Do NOT reference specific candidate stances in the question text — questions must be neutrally framed.

Respond with ONLY valid JSON. No markdown fences, no commentary.`,
    messages: [
      {
        role: 'user',
        content: `Synthesise the following raw topic extractions into a question list.\n\nRespond with JSON matching this schema:\n{"questions":[{"id":"kebab-case-id","question":"Canada should ...","rationale":"...","sourcedFrom":["lewis.txt"]}]}\n\nRaw topic data:\n${JSON.stringify(allTopics, null, 2)}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const result = JSON.parse(text.trim())

  writeFileSync(OUTPUT_PATH, JSON.stringify(result, null, 2))
  console.log(`Wrote ${result.questions.length} questions to ${OUTPUT_PATH}`)
  console.log('\n*** HUMAN REVIEW REQUIRED ***')
  console.log('Edit scripts/candidate-questions.json:')
  console.log('  - Remove low-quality or duplicate questions')
  console.log('  - Rephrase any question that is not neutrally framed')
  console.log('  - Add any important topics the agent missed')
  console.log('\nWhen done, run: npm run classify-positions')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
```

### Step 2: Add the npm script

In `package.json`, add to the `"scripts"` block:

```json
"synthesize-topics": "tsx scripts/synthesize-topics.ts"
```

### Step 3: Verify the script compiles

```bash
npx tsc --noEmit
```

Expected: No TypeScript errors.

### Step 4: Commit

```bash
git add scripts/synthesize-topics.ts package.json
git commit -m "feat: add Phase 2 topic synthesis script"
```

---

## Task 6: Phase 3 script — classify-positions.ts

Reads the approved `scripts/candidate-questions.json` and all source files for each of the five candidates. Makes one API call per candidate to classify their position on each question. Writes five files to `scripts/candidate-positions/`.

**Files:**
- Create: `scripts/classify-positions.ts`
- Modify: `package.json`

### Step 1: Create the script

Create `scripts/classify-positions.ts`:

```ts
import Anthropic from '@anthropic-ai/sdk'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'fs'
import { join, extname, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const client = new Anthropic()

const RAW_DIR = join(__dirname, '../data/candidates_raw')
const QUESTIONS_PATH = join(__dirname, 'candidate-questions.json')
const OUTPUT_DIR = join(__dirname, 'candidate-positions')

const CANDIDATES = ['ashton', 'johnston', 'lewis', 'mcpherson', 'mcquail']

const SYSTEM_PROMPT = `You are classifying one candidate's positions on a pre-defined set of policy questions.

For each question, determine the candidate's position:
- "agree" — the candidate has expressed support for the policy statement
- "disagree" — the candidate has expressed opposition to the policy statement
- "neutral" — the candidate has explicitly addressed the topic but taken no clear directional position
- "unknown" — the candidate's source material does not address this topic

For "agree", "disagree", and "neutral": you MUST provide an exact verbatim quote as evidence. If you cannot find a quote, use "unknown" instead.
For "unknown": set evidence and confidence to null.

Do not infer positions from party affiliation, general ideology, or positions on related topics. Only classify what is explicitly or near-explicitly stated.

Respond with ONLY valid JSON. No markdown fences, no commentary.`

type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'document'; source: { type: 'base64'; media_type: 'application/pdf'; data: string } }

async function classifyCandidate(candidateId: string, questions: any[]): Promise<object> {
  mkdirSync(OUTPUT_DIR, { recursive: true })

  // Collect all source files for this candidate
  const files = readdirSync(RAW_DIR).filter(f => f.startsWith(candidateId))

  if (files.length === 0) {
    throw new Error(`No source files found for candidate: ${candidateId}`)
  }

  const contentBlocks: ContentBlock[] = []

  for (const filename of files) {
    const filePath = join(RAW_DIR, filename)
    const isPdf = extname(filename).toLowerCase() === '.pdf'

    if (isPdf) {
      const pdfData = readFileSync(filePath)
      contentBlocks.push({
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: pdfData.toString('base64'),
        },
      })
      contentBlocks.push({
        type: 'text',
        text: `[The above document is from file: ${filename}]`,
      })
    } else {
      const text = readFileSync(filePath, 'utf-8')
      contentBlocks.push({
        type: 'text',
        text: `[Source file: ${filename}]\n${text}`,
      })
    }
  }

  const questionList = questions
    .map((q, i) => `${i + 1}. [${q.id}] ${q.question}`)
    .join('\n')

  const schema = JSON.stringify({
    candidateId,
    positions: questions.map(q => ({
      questionId: q.id,
      position: 'agree|disagree|neutral|unknown',
      evidence: 'exact verbatim quote or null',
      confidence: 'explicit|implied|null',
    })),
  }, null, 2)

  contentBlocks.push({
    type: 'text',
    text: `Candidate ID: ${candidateId}\n\nClassify this candidate's position on each question below. Use only the source material provided above.\n\nQuestions:\n${questionList}\n\nRespond with JSON matching this schema:\n${schema}`,
  })

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: contentBlocks as any }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return JSON.parse(text.trim())
}

async function main() {
  if (!existsSync(QUESTIONS_PATH)) {
    console.error('scripts/candidate-questions.json not found. Run synthesize-topics first and complete human review.')
    process.exit(1)
  }

  const { questions } = JSON.parse(readFileSync(QUESTIONS_PATH, 'utf-8'))
  console.log(`Classifying positions for ${CANDIDATES.length} candidates across ${questions.length} questions.\n`)

  for (const candidateId of CANDIDATES) {
    console.log(`Processing ${candidateId}...`)
    const result = await classifyCandidate(candidateId, questions)
    const outputPath = join(OUTPUT_DIR, `${candidateId}.json`)
    writeFileSync(outputPath, JSON.stringify(result, null, 2))
    console.log(`  → ${outputPath}`)
  }

  console.log('\nPhase 3 complete.')
  console.log('\n*** HUMAN REVIEW REQUIRED ***')
  console.log('Review scripts/candidate-positions/*.json:')
  console.log('  - Verify evidence quotes are accurate')
  console.log('  - Correct any misclassified positions')
  console.log('  - Pay extra attention to "implied" confidence entries')
  console.log('\nWhen done, run: npm run compute-info-gain')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
```

### Step 2: Add the npm script

In `package.json`, add to the `"scripts"` block:

```json
"classify-positions": "tsx scripts/classify-positions.ts"
```

### Step 3: Verify the script compiles

```bash
npx tsc --noEmit
```

Expected: No TypeScript errors.

### Step 4: Commit

```bash
git add scripts/classify-positions.ts package.json
git commit -m "feat: add Phase 3 per-candidate position classification script"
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
npm run extract-topics        # Phase 1 — per-file topic extraction
npm run synthesize-topics     # Phase 2 — deduplicate + formulate questions
# ← human review of scripts/candidate-questions.json
npm run classify-positions    # Phase 3 — per-candidate position classification
# ← human review of scripts/candidate-positions/*.json
npm run compute-info-gain     # Phase 4 — compute entropy, write src/data/issues.ts
```
