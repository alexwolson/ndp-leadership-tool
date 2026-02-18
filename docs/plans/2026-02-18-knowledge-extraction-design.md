# Knowledge Extraction Pipeline — Design Document

**Date:** 2026-02-18

## Overview

A Claude Code-orchestrated pipeline that reads scraped candidate source material from `data/candidates_raw/`, extracts policy positions using sub-agents, and produces `src/data/issues.ts` — the static data file consumed by the vote compass app.

The pipeline is Claude Code-native: sub-agents use the `Read`, `Write`, and `Grep` tools directly (including PDF reading) rather than calling the Anthropic SDK. The only traditional npm script is the final computation step.

---

## Pipeline Architecture

```
data/candidates_raw/          ← input (produced by scraper)
        │
        ▼
[Phase 1] Parallel per-file agents
        │  reads: each .txt or .pdf file
        │  writes: data/raw-topics/<filename>.json
        ▼
[Phase 2] Single synthesis agent
        │  reads: all data/raw-topics/*.json
        │  writes: scripts/candidate-questions.json
        ▼
── HUMAN REVIEW #1 ── (edit questions directly in the file)
        │
        ▼
[Phase 3] Parallel per-candidate agents
        │  reads: data/candidates_raw/<id>.* + scripts/candidate-questions.json
        │  writes: scripts/candidate-positions/<id>.json
        ▼
── HUMAN REVIEW #2 ── (edit positions/evidence in the files)
        │
        ▼
[Phase 4] npm run compute-info-gain
           reads: scripts/candidate-questions.json
                  scripts/candidate-positions/*.json
           writes: src/data/issues.ts
```

Each phase is invoked by asking Claude Code to run it. Claude Code dispatches agents via the Task tool, waits for completion, and reports back. Intermediate JSON files are committed to git so review state is preserved.

---

## Intermediate File Schemas

### Phase 1 output — `data/raw-topics/<filename>.json`

One file per source document. The agent extracts every specific, concrete policy position it finds, with an exact verbatim quote as evidence for each.

```json
{
  "sourceFile": "lewis.txt",
  "candidateId": "lewis",
  "topics": [
    {
      "label": "Halt new fossil fuel infrastructure",
      "stance": "supports",
      "evidence": [
        "We will immediately halt all new fossil fuel infrastructure approvals"
      ],
      "explicitness": "explicit"
    }
  ]
}
```

- `stance`: raw directional signal — `supports`, `opposes`, or `unclear`. Not a `Position` type yet.
- `explicitness`: `explicit` if the candidate states the position directly; `implied` if inferred from surrounding context.
- If no verbatim quote can be found, the topic is not included.

### Phase 2 output — `scripts/candidate-questions.json`

Human-editable. The synthesis agent deduplicates and normalises raw topics into balanced vote-compass questions.

```json
{
  "questions": [
    {
      "id": "fossil-fuel-ban",
      "question": "Canada should immediately halt approval of new fossil fuel infrastructure projects.",
      "rationale": "Explicit positions found across 3 candidates. Strong differentiator.",
      "sourcedFrom": ["lewis.txt", "mcpherson.txt", "ashton.txt"]
    }
  ]
}
```

- `rationale` and `sourcedFrom` are for human review only — not used downstream.
- This file is **Review Gate #1**: add questions, remove them, rephrase for neutrality.

### Phase 3 output — `scripts/candidate-positions/<id>.json`

One file per candidate. Human-editable.

```json
{
  "candidateId": "lewis",
  "positions": [
    {
      "questionId": "fossil-fuel-ban",
      "position": "agree",
      "evidence": "We will immediately halt all new fossil fuel infrastructure approvals.",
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

- `position`: one of `agree`, `disagree`, `neutral`, `unknown`
- `evidence`: required for any non-unknown position; null for unknown
- `confidence`: `explicit` or `implied` — implied positions warrant extra scrutiny during review
- These five files are **Review Gate #2**: verify evidence quotes, correct misclassifications.

---

## Agent Prompt Designs

### Phase 1 — Per-file topic extraction

> You are extracting policy positions from a political candidate's source material.
>
> Candidate ID: `<id>`
> File to read: `data/candidates_raw/<filename>`
>
> Read the file. For every specific, concrete policy position you find, extract an entry with:
> - `label`: a short descriptive label
> - `stance`: `supports`, `opposes`, or `unclear`
> - `evidence`: one or more exact verbatim quotes from the document
> - `explicitness`: `explicit` if the candidate states the position directly, `implied` if you are inferring it
>
> Rules:
> - Only include positions where you can provide an exact quote. If you cannot find a quote, do not include the topic.
> - Do not infer positions from general ideology or party affiliation — only from what is written.
> - Err on the side of including more topics. Recall matters more than precision at this stage.
> - Do not formulate questions. Do not classify as agree/disagree/neutral. Just extract raw stances.
>
> Write the result as JSON to `data/raw-topics/<filename>.json`.

The "exact quote required" rule is the primary hallucination guard.

### Phase 2 — Topic synthesis

> You are synthesising raw policy topics from multiple candidates into a list of balanced vote-compass questions.
>
> Read all files in `data/raw-topics/`. Each file contains topics extracted from one candidate's source material.
>
> Your job:
> 1. Group similar topics across candidates (e.g. "fossil fuel moratorium" and "ban new pipelines" are the same topic)
> 2. For each group, formulate ONE neutral declarative question suitable for a vote compass — present tense, framed as a policy statement (e.g. "Canada should immediately halt approval of new fossil fuel infrastructure projects.")
> 3. Write a brief rationale explaining why the question was included
> 4. Note which source files mentioned the topic
>
> Target 15–25 questions. Prioritise topics where at least two candidates have taken explicit positions. Deprioritise topics mentioned by only one candidate unless the topic is unusually significant.
>
> Do NOT assign positions. Do NOT reference specific candidate stances in the question text — questions must be neutrally framed.
>
> Write the result to `scripts/candidate-questions.json`.

### Phase 3 — Per-candidate position classification

> You are classifying one candidate's positions on a pre-defined set of policy questions.
>
> Candidate ID: `<id>`
> Source files: all files in `data/candidates_raw/` whose name starts with `<id>`
> Question list: `scripts/candidate-questions.json`
>
> Read the source files. Then, for each question in the question list, determine the candidate's position:
> - `agree` — the candidate has expressed support for the policy statement
> - `disagree` — the candidate has expressed opposition to the policy statement
> - `neutral` — the candidate has explicitly addressed the topic but taken no clear directional position
> - `unknown` — the candidate's source material does not address this topic
>
> For `agree`, `disagree`, and `neutral`: you MUST provide an exact verbatim quote as evidence. If you cannot find a quote, use `unknown` instead.
> For `unknown`: set evidence and confidence to null.
>
> Do not infer positions from party affiliation, general ideology, or positions on related topics. Only classify what is explicitly or near-explicitly stated.
>
> Write the result to `scripts/candidate-positions/<id>.json`.

---

## Data Model Changes

### `src/types.ts`

Add `unknown` to the `Position` type:

```ts
export type Position = 'agree' | 'disagree' | 'neutral' | 'unknown'
```

### `src/lib/scoring.ts`

Skip `unknown` positions (same as `undefined`) so they contribute nothing to `rawScores` or `maxPossible`:

```ts
// existing:
if (candidatePos === undefined) continue
// becomes:
if (candidatePos === undefined || candidatePos === 'unknown') continue
```

### `src/components/PairwiseCard.tsx`

Add `unknown` to the label and colour maps, visually distinct from `neutral`:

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

### `scripts/compute-info-gain.ts`

Update to read from `scripts/candidate-questions.json` and `scripts/candidate-positions/*.json` instead of the old `scripts/extracted-positions.json`. Exclude `unknown` positions from the entropy calculation — only candidates with `agree`, `disagree`, or `neutral` count toward information gain.

---

## New File Layout

```
data/
  candidates_raw/           # existing — produced by scraper
  raw-topics/               # new — Phase 1 output
    ashton.txt.json
    lewis.txt.json
    lewis-platform.pdf.json
    ...

scripts/
  candidate-questions.json  # new — Phase 2 output, human-editable
  candidate-positions/      # new — Phase 3 output, human-editable
    ashton.json
    johnston.json
    lewis.json
    mcpherson.json
    mcquail.json
  compute-info-gain.ts      # existing — updated to read new format
```
