// src/types.ts

export type Position = 'agree' | 'disagree' | 'neutral' | 'unknown'
export type Importance = 'low' | 'normal' | 'high'

export type Candidate = {
  id: string
  name: string
  photo: string      // path to image in /public
  website: string
  tagline: string
}

export type Issue = {
  id: string
  question: string
  positions: Record<string, Position>   // candidateId → position
  informationGain: number               // 0–1, pre-computed
}

export type CompassAnswer = {
  position: Position | null
  importance: Importance
}

export type ComparisonResult = {
  a: string      // candidateId
  b: string      // candidateId
  winner: string // candidateId
}

export type Screen = 'landing' | 'compass' | 'pairwise' | 'ranking'
