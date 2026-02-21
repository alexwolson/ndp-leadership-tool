// src/components/PairwiseCard.tsx
import { useEffect, useState } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { getNextComparison, recordComparison, isComplete, countTotalComparisons } from '../lib/sort'

const IMPORTANCE_ORDER: Record<string, number> = { high: 0, normal: 1, low: 2 }

export default function PairwiseCard() {
  const { sortState, issueAnswers, comparisonHistory } = useAppState()
  const dispatch = useAppDispatch()

  useEffect(() => {
    if (sortState && isComplete(sortState)) {
      dispatch({ type: 'GO_TO', screen: 'ranking' })
    }
  }, [sortState, dispatch])

  const total = countTotalComparisons(candidates.length)
  const done = comparisonHistory.length
  const [showUnevaluated, setShowUnevaluated] = useState(false)
  const comparison = sortState ? getNextComparison(sortState) : null

  useEffect(() => {
    setShowUnevaluated(false)
  }, [comparison?.a, comparison?.b])

  if (!sortState) return null
  if (!comparison) return null

  const candA = candidates.find(c => c.id === comparison.a)!
  const candB = candidates.find(c => c.id === comparison.b)!

  // Issues where both candidates have an approach bundle — these are the relevant comparisons
  const relevantIssues = issues
    .filter(issue =>
      issue.bundles.some(b => b.candidateId === comparison.a) &&
      issue.bundles.some(b => b.candidateId === comparison.b)
    )
    .sort((a, b) => {
      const impA = IMPORTANCE_ORDER[issueAnswers[a.id]?.importance ?? 'normal']
      const impB = IMPORTANCE_ORDER[issueAnswers[b.id]?.importance ?? 'normal']
      if (impA !== impB) return impA - impB
      return b.informationGain - a.informationGain
    })
  const evaluatedIssues = relevantIssues.filter(i => issueAnswers[i.id] !== undefined)
  const unevaluatedIssues = relevantIssues.filter(i => issueAnswers[i.id] === undefined)

  function choose(winnerId: string) {
    const result = { a: comparison!.a, b: comparison!.b, winner: winnerId }
    const nextState = recordComparison(sortState!, result)
    dispatch({ type: 'RECORD_COMPARISON', result, nextSortState: nextState })
  }

  function renderIssueRow(issueId: string) {
    const issue = issues.find(i => i.id === issueId)
    if (!issue) return null
    const bundleA = issue.bundles.find(b => b.candidateId === comparison!.a)
    const bundleB = issue.bundles.find(b => b.candidateId === comparison!.b)
    const compassRanking = issueAnswers[issueId]?.ranking ?? null
    let preferredId: string | null = null
    if (compassRanking && compassRanking.length > 0) {
      const idxA = compassRanking.indexOf(comparison!.a)
      const idxB = compassRanking.indexOf(comparison!.b)
      if (idxA !== -1 && (idxB === -1 || idxA < idxB)) preferredId = comparison!.a
      else if (idxB !== -1) preferredId = comparison!.b
    }

    return (
      <div key={issueId} className="border-b border-gray-100 last:border-0 py-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
          {issue.problem}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-orange-50 rounded-lg p-3">
            <p className="text-xs font-medium text-orange-700 mb-1">
              {candA.name.split(' ')[0]}
            </p>
            {preferredId === comparison!.a && (
              <p className="text-xs text-orange-600 font-medium mb-1">★ your pick</p>
            )}
            <ul className="space-y-1">
              {bundleA?.summary.map((point, i) => (
                <li key={i} className="text-xs text-gray-700 leading-snug">
                  {point}
                </li>
              )) ?? <li className="text-xs text-gray-400 italic">No position stated</li>}
            </ul>
          </div>
          <div className="bg-orange-50 rounded-lg p-3">
            <p className="text-xs font-medium text-orange-700 mb-1">
              {candB.name.split(' ')[0]}
            </p>
            {preferredId === comparison!.b && (
              <p className="text-xs text-orange-600 font-medium mb-1">★ your pick</p>
            )}
            <ul className="space-y-1">
              {bundleB?.summary.map((point, i) => (
                <li key={i} className="text-xs text-gray-700 leading-snug">
                  {point}
                </li>
              )) ?? <li className="text-xs text-gray-400 italic">No position stated</li>}
            </ul>
          </div>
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

            {/* Issue-by-issue approach comparison */}
            <div className="p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Their approaches
              </p>
              {relevantIssues.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No shared issues found.</p>
              ) : (
                <>
                  {evaluatedIssues.map(i => renderIssueRow(i.id))}

                  {unevaluatedIssues.length > 0 && (
                    <>
                      <button
                        onClick={() => setShowUnevaluated(v => !v)}
                        aria-expanded={showUnevaluated}
                        className="w-full text-left text-xs text-gray-400 hover:text-gray-600 py-3 transition-colors"
                      >
                        {showUnevaluated ? <>Hide <span aria-hidden="true">▴</span></> : <>Show all issues <span aria-hidden="true">▸</span></>}
                      </button>
                      {showUnevaluated && unevaluatedIssues.map(i => renderIssueRow(i.id))}
                    </>
                  )}
                </>
              )}
            </div>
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
