// src/components/Landing.tsx
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'
import type { Depth } from '../lib/filter-issues'

const DEPTH_OPTIONS: { value: Depth; label: string; time: string }[] = [
  { value: 'quick',    label: 'Quick · 7',    time: '~3 min' },
  { value: 'standard', label: 'Standard · 13', time: '~5 min' },
  { value: 'full',     label: 'Full · 20',     time: '~8 min' },
]

export default function Landing() {
  const { depth } = useAppState()
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-orange-50">
      <header className="bg-orange-600 text-white py-12 px-6 text-center">
        <h1 className="text-4xl font-bold mb-3">NDP Leadership Vote Compass</h1>
        <p className="text-xl text-orange-100 max-w-2xl mx-auto">
          Answer questions about the issues that matter to you, then compare candidates
          head-to-head to build your ranked ballot for the 2026 NDP leadership election.
        </p>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">The Candidates</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {candidates.map(candidate => (
            <div key={candidate.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-center">
              <img
                src={candidate.photo}
                alt={candidate.name}
                className="w-24 h-24 rounded-full mx-auto mb-4 object-cover bg-gray-200"
                onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
              />
              <h3 className="font-semibold text-lg text-gray-900">{candidate.name}</h3>
              <p className="text-gray-500 text-sm mt-1 italic">"{candidate.tagline}"</p>
            </div>
          ))}
        </div>

        {/* Depth picker */}
        <div className="mb-10 text-center">
          <p className="text-sm font-medium text-gray-500 mb-3">
            How many questions do you want to answer?
          </p>
          <div className="flex gap-2 justify-center">
            {DEPTH_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                aria-pressed={depth === value}
                onClick={() => dispatch({ type: 'SELECT_DEPTH', depth: value })}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                  depth === value
                    ? 'bg-orange-600 border-orange-600 text-white'
                    : 'bg-white border-gray-300 text-gray-600 hover:border-gray-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={() => dispatch({ type: 'GO_TO', screen: 'compass-intro' })}
            className="bg-orange-600 hover:bg-orange-700 text-white font-semibold text-lg px-10 py-4 rounded-xl transition-colors"
          >
            Start the Compass →
          </button>
          <p className="text-gray-400 text-sm mt-4">
            {DEPTH_OPTIONS.find(o => o.value === depth)?.time ?? '~5 min'}. No data is stored — everything stays in your browser.
          </p>
        </div>
      </main>
    </div>
  )
}
