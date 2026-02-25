// src/components/Landing.tsx
import { candidates } from '../data/candidates'
import { issues } from '../data/issues'
import { useAppState, useAppDispatch } from '../context/AppState'
import { type Depth, getFilteredIssues } from '../lib/filter-issues'

const DEPTH_OPTIONS: { value: Depth; label: string; time: string; count: number }[] = [
  { value: 'quick', label: 'Quick', time: '~3 min', count: getFilteredIssues(issues, 'quick').length },
  { value: 'standard', label: 'Standard', time: '~5 min', count: getFilteredIssues(issues, 'standard').length },
  { value: 'full', label: 'Full', time: '~8 min', count: getFilteredIssues(issues, 'full').length },
]

export default function Landing() {
  const { depth } = useAppState()
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-ink px-6 py-12 text-center">
        <h1 className="font-serif text-4xl font-bold text-surface leading-tight mb-3">
          NDP Leadership Vote Compass
        </h1>
        <p className="text-surface/55 text-base max-w-2xl mx-auto leading-relaxed">
          Answer questions about the issues that matter to you, then compare candidates
          head-to-head to build your ranked ballot for the 2026 NDP leadership election.
        </p>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 w-full">
        <h2 className="font-serif text-2xl font-bold text-prose mb-6 text-center">The Candidates</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {candidates.map(candidate => (
            <div key={candidate.id} className="bg-surface rounded-xl shadow-sm border border-stroke p-6 text-center">
              <img
                src={candidate.photo}
                alt={candidate.name}
                className="w-24 h-24 rounded-full mx-auto mb-4 object-cover bg-stroke"
                onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
              />
              <h3 className="font-semibold text-lg text-prose">{candidate.name}</h3>
              <p className="text-muted text-sm mt-1 italic">"{candidate.tagline}"</p>
            </div>
          ))}
        </div>

        {/* Depth picker */}
        <div className="mb-10 text-center">
          <p className="text-sm font-medium text-muted mb-3">
            How many questions do you want to answer?
          </p>
          <div className="flex gap-2 justify-center">
            {DEPTH_OPTIONS.map(({ value, label, count }) => (
              <button
                key={value}
                aria-pressed={depth === value}
                onClick={() => dispatch({ type: 'SELECT_DEPTH', depth: value })}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${depth === value
                    ? 'bg-ember border-ember text-white'
                    : 'bg-surface border-stroke text-muted hover:border-muted'
                  }`}
              >
                {label} &middot; {count}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={() => dispatch({ type: 'GO_TO', screen: 'compass-intro' })}
            className="bg-ember hover:bg-ember-deep text-white font-semibold text-lg px-10 py-4 rounded-xl transition-colors"
          >
            Start the Compass →
          </button>
          <p className="text-muted text-sm mt-4">
            {DEPTH_OPTIONS.find(o => o.value === depth)?.time ?? '~5 min'}. No data is stored — everything stays in your browser.
          </p>
        </div>
      </main>
    </div>
  )
}
