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
