// src/components/PairwiseCard.tsx
import { useEffect, useState } from 'react'
import { issues } from '../data/issues'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import { getNextComparison, recordComparison, isComplete, countTotalComparisons } from '../lib/sort'
import { SketchCallout } from './SketchCallout'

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

  let prefA = 0
  let prefB = 0
  relevantIssues.forEach(i => {
    const compassRanking = issueAnswers[i.id]?.ranking ?? null
    let preferredId: string | null = null
    if (compassRanking && compassRanking.length > 0) {
      const idxA = compassRanking.indexOf(comparison.a)
      const idxB = compassRanking.indexOf(comparison.b)
      if (idxA !== -1 && (idxB === -1 || idxA < idxB)) preferredId = comparison.a
      else if (idxB !== -1) preferredId = comparison.b
    }
    if (preferredId === comparison.a) prefA++
    else if (preferredId === comparison.b) prefB++
  })
  const totalPrefs = prefA + prefB

  const evaluatedIssues = relevantIssues.filter(i => {
    const ans = issueAnswers[i.id]
    return ans && (ans.ranking.includes(comparison.a) || ans.ranking.includes(comparison.b))
  })
  const unevaluatedIssues = relevantIssues.filter(i => {
    const ans = issueAnswers[i.id]
    return !ans || (!ans.ranking.includes(comparison.a) && !ans.ranking.includes(comparison.b))
  })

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
      <div key={issueId} className="border-b border-stroke last:border-0 py-4">
        <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
          {issue.problem}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-canvas rounded-md p-3 border border-stroke">
            <p className="text-xs font-semibold text-ember mb-1">
              {candA.name.split(' ')[0]}
            </p>
            {preferredId === comparison!.a && (
              <div className="mb-1">
                <SketchCallout color="#C85200" rotate={-1} fontSize={14}>★ your pick</SketchCallout>
              </div>
            )}
            {bundleA ? (
              <>
                <p className="text-xs text-prose leading-snug">{bundleA.headline}</p>
                {bundleA.statements.length > 0 && (
                  <details className="mt-1">
                    <summary className="text-xs text-ember hover:underline cursor-pointer">show statements</summary>
                    <ul className="mt-1 space-y-1">
                      {bundleA.statements.map((s, i) => (
                        <li key={i} className="text-xs text-muted leading-snug">“{s.quote}”</li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <p className="text-xs text-muted italic">No position stated</p>
            )}
          </div>
          <div className="bg-canvas rounded-md p-3 border border-stroke">
            <p className="text-xs font-semibold text-ember mb-1">
              {candB.name.split(' ')[0]}
            </p>
            {preferredId === comparison!.b && (
              <div className="mb-1">
                <SketchCallout color="#C85200" rotate={-1} fontSize={14}>★ your pick</SketchCallout>
              </div>
            )}
            {bundleB ? (
              <>
                <p className="text-xs text-prose leading-snug">{bundleB.headline}</p>
                {bundleB.statements.length > 0 && (
                  <details className="mt-1">
                    <summary className="text-xs text-ember hover:underline cursor-pointer">show statements</summary>
                    <ul className="mt-1 space-y-1">
                      {bundleB.statements.map((s, i) => (
                        <li key={i} className="text-xs text-muted leading-snug">“{s.quote}”</li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <p className="text-xs text-muted italic">No position stated</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Progress */}
      <div className="bg-surface border-b border-stroke px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between mb-2">
          <span className="text-sm text-muted">Comparison {done + 1} of ~{total}</span>
          <span className="text-sm text-muted">Pairwise Ranking</span>
        </div>
        <div className="max-w-2xl mx-auto bg-stroke rounded-full h-0.5">
          <div
            className="bg-ember h-0.5 rounded-full transition-all"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="max-w-2xl w-full">
          <h2 className="font-serif text-xl font-bold text-prose text-center mb-6">
            Who do you prefer?
          </h2>

          <div className="bg-surface rounded-xl border border-stroke overflow-hidden mb-6">
            {/* Candidate header */}
            <div className="flex bg-canvas p-6 items-center justify-between border-b border-stroke">
              {/* Candidate A */}
              <div className="flex-1 flex flex-col items-center">
                <div className="relative mb-3">
                  <img
                    src={candA.photo}
                    alt={candA.name}
                    className="w-20 h-20 rounded-full object-cover bg-stroke border-2 border-surface shadow-sm"
                    onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
                  />
                  {prefA > prefB && totalPrefs > 0 && (
                    <div className="absolute -bottom-2 -right-2 bg-ember text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                      Leading
                    </div>
                  )}
                </div>
                <p className="font-semibold text-prose text-center leading-tight mb-1">{candA.name}</p>
                {totalPrefs > 0 && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-2xl font-bold tabular-nums text-ember">
                      {Math.round((prefA / totalPrefs) * 100)}%
                    </span>
                    <span className="text-xs text-muted leading-tight text-left">
                      match<br />with you
                    </span>
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="px-4 flex flex-col items-center justify-center">
                <div className="h-12 w-px bg-stroke mb-2"></div>
                <span className="text-xs font-semibold text-muted uppercase tracking-widest">VS</span>
                <div className="h-12 w-px bg-stroke mt-2"></div>
              </div>

              {/* Candidate B */}
              <div className="flex-1 flex flex-col items-center">
                <div className="relative mb-3">
                  <img
                    src={candB.photo}
                    alt={candB.name}
                    className="w-20 h-20 rounded-full object-cover bg-stroke border-2 border-surface shadow-sm"
                    onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
                  />
                  {prefB > prefA && totalPrefs > 0 && (
                    <div className="absolute -bottom-2 -right-2 bg-ember text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                      Leading
                    </div>
                  )}
                </div>
                <p className="font-semibold text-prose text-center leading-tight mb-1">{candB.name}</p>
                {totalPrefs > 0 && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-2xl font-bold tabular-nums text-ember">
                      {Math.round((prefB / totalPrefs) * 100)}%
                    </span>
                    <span className="text-xs text-muted leading-tight text-left">
                      match<br />with you
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Issue-by-issue approach comparison */}
            <div className="p-4">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
                Their approaches
              </p>
              {relevantIssues.length === 0 ? (
                <p className="text-sm text-muted italic">No shared issues found.</p>
              ) : (
                <>
                  {evaluatedIssues.map(i => renderIssueRow(i.id))}

                  {unevaluatedIssues.length > 0 && (
                    <>
                      <button
                        onClick={() => setShowUnevaluated(v => !v)}
                        aria-expanded={showUnevaluated}
                        className="w-full text-left text-xs text-muted hover:text-prose py-3 transition-colors"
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
              className="py-4 bg-ember hover:bg-ember-deep text-white font-semibold rounded-lg transition-colors"
            >
              I prefer {candA.name.split(' ')[0]}
            </button>
            <button
              onClick={() => choose(comparison.b)}
              className="py-4 bg-ember hover:bg-ember-deep text-white font-semibold rounded-lg transition-colors"
            >
              I prefer {candB.name.split(' ')[0]}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
