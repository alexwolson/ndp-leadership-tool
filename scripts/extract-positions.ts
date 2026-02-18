// scripts/extract-positions.ts
import Anthropic from '@anthropic-ai/sdk'
import config from './candidates-config.json'

const client = new Anthropic()

async function extractPositions(candidateId: string, candidateName: string, platformText: string) {
  const questions = config.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2048,
    messages: [
      {
        role: 'user',
        content: `You are analyzing the policy platform of ${candidateName}, a candidate in the 2026 Federal NDP leadership election.

Based on the following platform text, classify their position on each question as "agree", "disagree", or "neutral". Use "neutral" if the position is unclear or not addressed.

Platform text:
---
${platformText}
---

Questions:
${questions}

Respond with ONLY a JSON object mapping question number to position, like:
{"1": "agree", "2": "neutral", "3": "disagree", ...}`,
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return JSON.parse(text)
}

async function main() {
  console.log('Paste platform text for each candidate when prompted.')
  console.log('After pasting, press Enter twice to continue.\n')

  const results: Record<string, Record<string, string>> = {}

  for (const candidate of config.candidates) {
    console.log(`\n=== ${candidate.name} (${candidate.id}) ===`)
    console.log(`Website: ${candidate.website}`)
    console.log('Paste platform text below (end with two blank lines):')

    const lines: string[] = []
    const readline = await import('readline')
    const rl = readline.createInterface({ input: process.stdin })

    let blankCount = 0
    await new Promise<void>(resolve => {
      rl.on('line', line => {
        if (line === '') {
          blankCount++
          if (blankCount >= 2) { rl.close(); resolve() }
        } else {
          blankCount = 0
          lines.push(line)
        }
      })
    })

    const platformText = lines.join('\n')
    console.log(`\nExtracting positions for ${candidate.name}...`)
    const positions = await extractPositions(candidate.id, candidate.name, platformText)
    results[candidate.id] = positions
    console.log(`Done. Positions:`, positions)
  }

  // Output structured result
  const output = {
    extractedAt: new Date().toISOString(),
    questions: config.questions,
    positions: results,
  }
  console.log('\n=== FINAL OUTPUT ===')
  console.log(JSON.stringify(output, null, 2))
  console.log('\nCopy the above into scripts/extracted-positions.json, then run compute-info-gain.')
}

main().catch(console.error)
