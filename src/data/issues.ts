// src/data/issues.ts
import type { Issue } from '../types'

export const issues: Issue[] = [
  {
    id: 'pharmacare',
    question: 'The federal government should implement universal pharmacare immediately.',
    informationGain: 0.9,
    positions: { davies: 'agree', green: 'agree', ashton: 'agree' },
  },
  {
    id: 'nato',
    question: 'Canada should increase its NATO military spending commitments.',
    informationGain: 0.8,
    positions: { davies: 'neutral', green: 'disagree', ashton: 'disagree' },
  },
  {
    id: 'carbon-tax',
    question: 'Canada should maintain a consumer carbon tax as a climate policy tool.',
    informationGain: 0.75,
    positions: { davies: 'agree', green: 'agree', ashton: 'neutral' },
  },
  {
    id: 'housing',
    question: 'The federal government should directly build and own public housing.',
    informationGain: 0.7,
    positions: { davies: 'neutral', green: 'agree', ashton: 'agree' },
  },
  {
    id: 'wealth-tax',
    question: 'Canada should implement an annual wealth tax on net assets over $10 million.',
    informationGain: 0.6,
    positions: { davies: 'agree', green: 'agree', ashton: 'agree' },
  },
]
