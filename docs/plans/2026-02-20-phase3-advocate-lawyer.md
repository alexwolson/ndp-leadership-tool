# Phase 3 Advocate+Lawyer Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the single Phase 3 prompt with a two-agent pipeline — an advocate that finds the strongest sourced positions for each candidate, and a lawyer that enforces verbatim precision on every claim.

**Architecture:** Phase 3 splits into Phase 3a (advocate, parallel per candidate) and Phase 3b (lawyer, parallel per candidate). The advocate writes to `scripts/candidate-positions-draft/{id}.json` with uncertainty flags; the lawyer reads the draft and writes the final `scripts/candidate-positions/{id}.json` with a clean schema. The draft directory is preserved for inspection.

**Tech Stack:** Prompt files (markdown), Playwright MCP (web browsing in advocate), existing JSON pipeline schemas.

---

### Task 1: Create the draft output directory

**Files:**
- Create: `scripts/candidate-positions-draft/.gitkeep`

**Step 1: Create the directory and placeholder**

```bash
mkdir -p scripts/candidate-positions-draft
touch scripts/candidate-positions-draft/.gitkeep
```

**Step 2: Verify**

```bash
ls scripts/candidate-positions-draft/
```
Expected: `.gitkeep`

**Step 3: Commit**

```bash
git add scripts/candidate-positions-draft/.gitkeep
git commit -m "chore: add candidate-positions-draft output directory"
```

---

### Task 2: Write the advocate prompt

**Files:**
- Create: `scripts/prompts/phase3a-advocate.md`

**Step 1: Write the file**

```markdown
# Phase 3a: Candidate Position Advocate

**When dispatching this agent, substitute:**
- `{CANDIDATE_ID}` — e.g. `lewis`
- `{CANDIDATE_NAME}` — e.g. `Avi Lewis`

---

## Agent Task

You are a campaign researcher working for {CANDIDATE_NAME}. Your job is to find and document the strongest, most specific policy positions your candidate has taken on each issue. You are not inventing positions — only surfacing what they have actually said, from as many sources as you can find.

1. Read `scripts/candidate-questions.json` to get the list of issue domains
2. Read all files in `data/raw-topics/` whose filename starts with `{CANDIDATE_ID}-`
3. For each issue, search the web using the Playwright MCP to find additional statements by {CANDIDATE_NAME} — search their name alongside issue keywords, read promising pages, and extract direct quotes. Do not restrict your searches to any specific domain.
4. For each issue, draft a 2–4 bullet summary of the strongest, most concrete positions you can find

**Rules:**
- Each bullet must be a concrete policy action, not a value statement: "Ban big corporate landlords from buying starter homes when they hit the market" not "Believes in affordable housing"
- Keep each bullet to one line, under 15 words
- If no meaningful position exists for an issue, include it with an empty `summary` array — all 11 issue IDs must appear in the output
- Each bullet must cite its source: `source` is either a filename from `data/raw-topics/` or a URL, and `quote` is a short verbatim excerpt (under 20 words) copied exactly from the source
- Set `uncertain: true` when: the source is a paraphrase or news summary rather than a direct candidate quote; the quote is ambiguous or uses unclear antecedents; or the claim requires any inference beyond the literal text of the quote
- Add a `note` (optional) when `uncertain: true` to explain the doubt to the lawyer who will review this

Write the result to `scripts/candidate-positions-draft/{CANDIDATE_ID}.json`:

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
          "quote": "Ban big corporate landlords from buying affordable apartment buildings and starter homes when they hit the market.",
          "uncertain": false
        },
        {
          "claim": "Not opposed to pipelines; will let membership decide",
          "source": "https://example.com/article",
          "quote": "says he's not opposed to pipelines, will let membership decide",
          "uncertain": true,
          "note": "This is a journalist's paraphrase, not a direct quote from the candidate"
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

After writing the file, print: how many issues had at least one bullet, and how many bullets were marked uncertain.
```

**Step 2: Verify the file exists and looks correct**

```bash
cat scripts/prompts/phase3a-advocate.md
```

**Step 3: Commit**

```bash
git add scripts/prompts/phase3a-advocate.md
git commit -m "feat: add Phase 3a advocate prompt"
```

---

### Task 3: Write the lawyer prompt

**Files:**
- Create: `scripts/prompts/phase3b-lawyer.md`

**Step 1: Write the file**

```markdown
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

All 11 issue IDs must appear in the output. Preserve empty summary arrays.

After writing the file, print: how many claims were revised, how many were dropped, and why.
```

**Step 2: Verify the file exists and looks correct**

```bash
cat scripts/prompts/phase3b-lawyer.md
```

**Step 3: Commit**

```bash
git add scripts/prompts/phase3b-lawyer.md
git commit -m "feat: add Phase 3b lawyer prompt"
```

---

### Task 4: Remove the old Phase 3 prompt

**Files:**
- Delete: `scripts/prompts/phase3-classify-positions.md`

**Step 1: Delete the file**

```bash
rm scripts/prompts/phase3-classify-positions.md
```

**Step 2: Commit**

```bash
git add scripts/prompts/phase3-classify-positions.md
git commit -m "chore: remove old Phase 3 single-agent prompt"
```

---

### Task 5: Update CLAUDE.md

**Files:**
- Modify: `CLAUDE.md`

**Step 1: Replace the Phase 3 section**

Replace the existing Phase 3 block with:

```markdown
### Phase 3a — Advocate (parallel, one agent per candidate)

Candidates: all IDs derived from files in `data/candidates_raw/` (the filename prefix before any `-` or `.`). Candidate names: ashton → Rob Ashton, johnston → Svend Johnston, lewis → Avi Lewis, mcpherson → Lindsay McPherson, mcquail → Tony McQuail.

For each candidate:
1. Read `scripts/prompts/phase3a-advocate.md`
2. Substitute `{CANDIDATE_ID}` and `{CANDIDATE_NAME}`
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all candidate agents in parallel using the Task tool

Output: `scripts/candidate-positions-draft/<id>.json` per candidate — format: `{ "candidateId", "approaches": [{ "issueId", "summary": [{ "claim", "source", "quote", "uncertain", "note?" }] }] }`

**⚠️ Wait for all Phase 3a agents to complete before starting Phase 3b.**

### Phase 3b — Lawyer (parallel, one agent per candidate)

For each candidate:
1. Read `scripts/prompts/phase3b-lawyer.md`
2. Substitute `{CANDIDATE_ID}`
3. Dispatch a general-purpose sub-agent with the substituted prompt
4. Run all candidate agents in parallel using the Task tool

Output: `scripts/candidate-positions/<id>.json` per candidate — format: `{ "candidateId", "approaches": [{ "issueId", "summary": [{ "claim", "source", "quote" }] }] }`

**⚠️ HUMAN REVIEW REQUIRED before Phase 4:**
Review each file in `scripts/candidate-positions/` — check that:
- `claim` bullets are concrete policy actions, not value statements
- `quote` is a genuine verbatim excerpt that supports the claim
- `source` points to the correct file in `data/raw-topics/` or a valid URL
```

**Step 2: Update the commit command at the bottom of CLAUDE.md** to also include `scripts/candidate-positions-draft/`:

```markdown
git add data/raw-topics/ scripts/candidate-questions.json scripts/candidate-positions-draft/ scripts/candidate-positions/ src/data/issues.ts
git commit -m "data: run knowledge extraction pipeline and populate issues data"
```

**Step 3: Verify**

```bash
cat CLAUDE.md
```

**Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md for Phase 3a/3b advocate+lawyer pipeline"
```
