// src/components/CompassQuestion.tsx
import { useState } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { computeAlignmentScores } from '../lib/scoring'
import { initSortState } from '../lib/sort'
import type { Position, Importance, CompassAnswer } from '../types'

const POSITIONS: { value: Position; label: string }[] = [
  { value: 'agree', label: 'Agree' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'disagree', label: 'Disagree' },
]

const IMPORTANCES: { value: Importance; label: string }[] = [
  { value: 'low', label: 'Not important' },
  { value: 'normal', label: 'Important' },
  { value: 'high', label: 'Very important' },
]

export default function CompassQuestion() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showImportance, setShowImportance] = useState(false)
  const { compassAnswers } = useAppState()
  const dispatch = useAppDispatch()

  const issue = issues[currentIndex]
  const answer = compassAnswers[issue.id] ?? { position: null, importance: 'normal' as Importance }
  const isLast = currentIndex === issues.length - 1

  function setPosition(position: Position | null) {
    dispatch({
      type: 'ANSWER_QUESTION',
      issueId: issue.id,
      answer: { ...answer, position },
    })
  }

  function setImportance(importance: Importance) {
    dispatch({
      type: 'ANSWER_QUESTION',
      issueId: issue.id,
      answer: { ...answer, importance },
    })
  }

  function proceed() {
    // Build the most up-to-date answers including any pending answer for this issue
    const updatedAnswers = answer.position !== null
      ? { ...compassAnswers, [issue.id]: answer }
      : compassAnswers

    if (isLast) {
      finishCompass(updatedAnswers)
    } else {
      setCurrentIndex(i => i + 1)
      setShowImportance(false)
    }
  }

  function finishCompass(finalAnswers: Record<string, CompassAnswer>) {
    const scores = computeAlignmentScores(issues, finalAnswers, candidates)
    dispatch({ type: 'SET_ALIGNMENT_SCORES', scores })

    // Seed sort with candidates ordered by alignment score (best first)
    const ordered = [...candidates]
      .sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0))
      .map(c => c.id)
    dispatch({ type: 'INIT_SORT', sortState: initSortState(ordered) })
    dispatch({ type: 'GO_TO', screen: 'pairwise' })
  }

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col">
      {/* Progress bar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between mb-2">
          <span className="text-sm text-gray-500">
            Question {currentIndex + 1} of {issues.length}
          </span>
          <span className="text-sm text-gray-500">Vote Compass</span>
        </div>
        <div className="max-w-2xl mx-auto bg-gray-200 rounded-full h-2">
          <div
            className="bg-orange-600 h-2 rounded-full transition-all"
            style={{ width: `${((currentIndex + 1) / issues.length) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-2xl w-full">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-8 leading-relaxed">
              {issue.question}
            </h2>

            {/* Position toggle */}
            <div className="flex gap-3 mb-6">
              {POSITIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setPosition(answer.position === value ? null : value)}
                  className={`flex-1 py-3 rounded-xl font-medium transition-colors border-2 ${
                    answer.position === value
                      ? value === 'agree'
                        ? 'bg-green-100 border-green-500 text-green-800'
                        : value === 'disagree'
                        ? 'bg-red-100 border-red-500 text-red-800'
                        : 'bg-gray-100 border-gray-400 text-gray-800'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Importance (collapsible) */}
            <div className="mb-8">
              <button
                onClick={() => setShowImportance(v => !v)}
                className="text-sm text-orange-600 hover:text-orange-700 underline"
              >
                {showImportance ? 'Hide' : 'How important is this issue to you?'}
              </button>
              {showImportance && (
                <div className="flex gap-2 mt-3">
                  {IMPORTANCES.map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => setImportance(value)}
                      className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                        answer.importance === value
                          ? 'bg-orange-100 border-orange-400 text-orange-800'
                          : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="flex gap-3">
              {currentIndex > 0 && (
                <button
                  onClick={() => setCurrentIndex(i => i - 1)}
                  className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 hover:border-gray-400 transition-colors"
                >
                  &larr; Back
                </button>
              )}
              <button
                onClick={proceed}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {answer.position === null ? 'Skip' : isLast ? 'See my results \u2192' : 'Next \u2192'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
