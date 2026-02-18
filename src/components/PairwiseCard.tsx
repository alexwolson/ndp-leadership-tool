// src/components/PairwiseCard.tsx
import { useState, useEffect } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { getNextComparison, recordComparison, isComplete, countTotalComparisons } from '../lib/sort'
import type { Position } from '../types'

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

const IMPORTANCE_ORDER: Record<string, number> = { high: 0, normal: 1, low: 2 }

export default function PairwiseCard() {
  const [agreedExpanded, setAgreedExpanded] = useState(false)
  const { sortState, compassAnswers, comparisonHistory } = useAppState()
  const dispatch = useAppDispatch()

  useEffect(() => {
    if (sortState && isComplete(sortState)) {
      dispatch({ type: 'GO_TO', screen: 'ranking' })
    }
  }, [sortState, dispatch])

  if (!sortState) return null

  const comparison = getNextComparison(sortState)
  if (!comparison) return null  // sort is complete, waiting for effect to fire

  const candA = candidates.find(c => c.id === comparison.a)!
  const candB = candidates.find(c => c.id === comparison.b)!
  const total = countTotalComparisons(candidates.length)
  const done = comparisonHistory.length

  // Split issues into distinguishing vs agreed
  const distinguishing = issues
    .filter(i => i.positions[comparison.a] !== i.positions[comparison.b])
    .sort((a, b) => {
      const impA = compassAnswers[a.id]?.importance ?? 'normal'
      const impB = compassAnswers[b.id]?.importance ?? 'normal'
      const impDiff = IMPORTANCE_ORDER[impA] - IMPORTANCE_ORDER[impB]
      if (impDiff !== 0) return impDiff
      return b.informationGain - a.informationGain
    })
  const agreed = issues.filter(
    i => i.positions[comparison.a] === i.positions[comparison.b]
  )

  function choose(winnerId: string) {
    const result = { a: comparison!.a, b: comparison!.b, winner: winnerId }
    const nextState = recordComparison(sortState!, result)
    dispatch({ type: 'RECORD_COMPARISON', result, nextSortState: nextState })
    setAgreedExpanded(false)
  }

  function renderIssueRow(issueId: string) {
    const issue = issues.find(i => i.id === issueId)
    if (!issue) return null
    const userAnswer = compassAnswers[issueId]?.position ?? null
    const posA = issue.positions[comparison!.a]
    const posB = issue.positions[comparison!.b]

    return (
      <div key={issueId} className="border-b border-gray-100 last:border-0 py-3">
        <p className="text-sm text-gray-700 mb-2">{issue.question}</p>
        <div className="grid grid-cols-3 gap-2 text-xs font-medium">
          <span className={`px-2 py-1 rounded text-center ${POSITION_COLOR[posA]}`}>
            {candA.name.split(' ')[0]}: {POSITION_LABEL[posA]}
          </span>
          <span className={`px-2 py-1 rounded text-center ${userAnswer ? POSITION_COLOR[userAnswer] : 'bg-gray-100 text-gray-400'}`}>
            You: {userAnswer ? POSITION_LABEL[userAnswer] : 'Skipped'}
          </span>
          <span className={`px-2 py-1 rounded text-center ${POSITION_COLOR[posB]}`}>
            {candB.name.split(' ')[0]}: {POSITION_LABEL[posB]}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-orange-50 flex flex-col">
      {/* Progress */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between mb-2">
          <span className="text-sm text-gray-500">Comparison {done + 1} of ~{total}</span>
          <span className="text-sm text-gray-500">Pairwise Ranking</span>
        </div>
        <div className="max-w-2xl mx-auto bg-gray-200 rounded-full h-2">
          <div
            className="bg-orange-600 h-2 rounded-full transition-all"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="max-w-2xl w-full">
          <h2 className="text-lg font-semibold text-gray-700 text-center mb-6">
            Who do you prefer?
          </h2>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
            {/* Candidate header */}
            <div className="grid grid-cols-2 divide-x divide-gray-100 bg-orange-50">
              {[candA, candB].map(cand => (
                <div key={cand.id} className="p-4 text-center">
                  <img
                    src={cand.photo}
                    alt={cand.name}
                    className="w-16 h-16 rounded-full mx-auto mb-2 object-cover bg-gray-200"
                    onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
                  />
                  <p className="font-semibold text-gray-900">{cand.name}</p>
                </div>
              ))}
            </div>

            {/* Distinguishing issues */}
            <div className="p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Where they differ
              </p>
              {distinguishing.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No distinguishing issues found.</p>
              ) : (
                distinguishing.map(i => renderIssueRow(i.id))
              )}
            </div>

            {/* Agreed issues (collapsible) */}
            {agreed.length > 0 && (
              <div className="border-t border-gray-100 p-4">
                <button
                  onClick={() => setAgreedExpanded(v => !v)}
                  className="text-sm text-orange-600 hover:text-orange-700 underline w-full text-left"
                >
                  {agreedExpanded ? '▲ Hide' : '▼ Show'} where they agree ({agreed.length} issues)
                </button>
                {agreedExpanded && (
                  <div className="mt-3">
                    {agreed.map(i => renderIssueRow(i.id))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Choice buttons */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => choose(comparison.a)}
              className="py-4 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition-colors"
            >
              I prefer {candA.name.split(' ')[0]}
            </button>
            <button
              onClick={() => choose(comparison.b)}
              className="py-4 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition-colors"
            >
              I prefer {candB.name.split(' ')[0]}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
