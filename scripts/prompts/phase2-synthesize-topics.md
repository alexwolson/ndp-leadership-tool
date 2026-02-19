# Phase 2: Issue Domain Extraction

**No substitutions required — dispatch this prompt as-is.**

---

## Agent Task

You are identifying the key issue domains on which NDP leadership candidates differ.

Read all files in `data/raw-topics/`. Each file contains policy positions extracted from one candidate's source material.

**Your job:**
1. Identify 8–12 problem domains where candidates have meaningfully *different* approaches — not just different values, but different theories of change, mechanisms, or priorities
2. For each domain, write a short `problem` label (3–6 words) and a `context` sentence (1–2 sentences explaining why this is a live policy question and where candidates diverge in their approach)
3. Assign a kebab-case `id`

**Selection criteria:**
- Prefer domains where at least 3 candidates have a distinct, named approach
- Prefer domains where the approaches are genuinely different mechanisms, not just different emphasis
- Avoid domains where all candidates propose essentially the same thing

**Do NOT include per-candidate content** — that is Phase 3's job.

Write the result to `scripts/candidate-questions.json`:

```json
{
  "issues": [
    {
      "id": "housing-affordability",
      "problem": "Housing affordability",
      "context": "Home ownership and renting have become unaffordable for many Canadians. Candidates differ significantly on which mechanisms to prioritise — from public builders to banning corporate landlords to emergency declarations."
    }
  ]
}
```

After writing the file, print: how many issues were identified, and all `problem` labels.
