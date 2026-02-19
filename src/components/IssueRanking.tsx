// src/components/IssueRanking.tsx
import { useState, useEffect } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { computeAlignmentScores } from '../lib/scoring'
import { initSortState } from '../lib/sort'
import type { Importance, IssueAnswer, ApproachBundle } from '../types'

const IMPORTANCES: { value: Importance; label: string }[] = [
  { value: 'low', label: 'Not important' },
  { value: 'normal', label: 'Important' },
  { value: 'high', label: 'Very important' },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function IssueRanking() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const { issueAnswers } = useAppState()
  const dispatch = useAppDispatch()

  const issue = issues[currentIndex]
  const answer: IssueAnswer = issueAnswers[issue.id] ?? { ranking: [], importance: 'normal' }

  const [shuffledBundles, setShuffledBundles] = useState<ApproachBundle[]>(() =>
    shuffle(issue.bundles)
  )

  useEffect(() => {
    setShuffledBundles(shuffle(issue.bundles))
  }, [currentIndex])

  function toggleCard(candidateId: string) {
    const isRanked = answer.ranking.includes(candidateId)
    const newRanking = isRanked
      ? answer.ranking.filter(id => id !== candidateId)
      : [...answer.ranking, candidateId]
    dispatch({
      type: 'ANSWER_ISSUE',
      issueId: issue.id,
      answer: { ...answer, ranking: newRanking },
    })
  }

  function setImportance(importance: Importance) {
    dispatch({
      type: 'ANSWER_ISSUE',
      issueId: issue.id,
      answer: { ...answer, importance },
    })
  }

  const canProceed = answer.ranking.length > 0
  const isLast = currentIndex === issues.length - 1

  function proceed() {
    const updatedAnswers = { ...issueAnswers, [issue.id]: answer }

    if (isLast) {
      const scores = computeAlignmentScores(issues, updatedAnswers, candidates)
      dispatch({ type: 'SET_ALIGNMENT_SCORES', scores })
      const ordered = [...candidates]
        .sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0))
        .map(c => c.id)
      dispatch({ type: 'INIT_SORT', sortState: initSortState(ordered) })
      dispatch({ type: 'GO_TO', screen: 'pairwise' })
    } else {
      setCurrentIndex(i => i + 1)
    }
  }

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col">
      {/* Progress bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between mb-2">
          <span className="text-sm text-gray-500">
            Issue {currentIndex + 1} of {issues.length}
          </span>
          <span className="text-sm text-gray-500">Leadership Compass</span>
        </div>
        <div className="max-w-2xl mx-auto bg-gray-200 rounded-full h-2">
          <div
            className="bg-orange-600 h-2 rounded-full transition-all"
            style={{ width: `${((currentIndex + 1) / issues.length) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 px-6 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Problem heading */}
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{issue.problem}</h2>
          <p className="text-gray-500 mb-6 text-sm leading-relaxed">{issue.context}</p>

          {/* Importance toggle */}
          <div className="mb-6">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
              How important is this issue to you?
            </p>
            <div className="flex gap-2">
              {IMPORTANCES.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setImportance(value)}
                  className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                    answer.importance === value
                      ? 'bg-orange-100 border-orange-400 text-orange-800 font-medium'
                      : 'bg-white border-gray-200 text-gray-500 hover:border-gray-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Instruction */}
          <p className="text-sm text-gray-500 mb-4">
            Tap the approaches you find most compelling, in order of preference. Tap again to deselect.
          </p>

          {/* Approach cards */}
          <div className="flex flex-col gap-3 mb-8">
            {shuffledBundles.map((bundle: ApproachBundle) => {
              const rankIndex = answer.ranking.indexOf(bundle.candidateId)
              const isRanked = rankIndex !== -1

              return (
                <button
                  key={bundle.candidateId}
                  onClick={() => toggleCard(bundle.candidateId)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${
                    isRanked
                      ? 'border-orange-400 bg-orange-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Rank badge */}
                    <div
                      className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                        isRanked
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {isRanked ? rankIndex + 1 : '·'}
                    </div>

                    {/* Summary bullets */}
                    <ul className="flex-1 space-y-1">
                      {bundle.summary.map((point: string, i: number) => (
                        <li key={i} className="text-sm text-gray-700 leading-snug">
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Navigation */}
          <div className="flex gap-3">
            {currentIndex > 0 && (
              <button
                onClick={() => setCurrentIndex(i => i - 1)}
                className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:border-gray-400 transition-colors"
              >
                ← Back
              </button>
            )}
            <button
              onClick={proceed}
              disabled={!canProceed}
              className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {canProceed
                ? isLast
                  ? 'See my results →'
                  : 'Next →'
                : 'Tap an approach to continue'}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
