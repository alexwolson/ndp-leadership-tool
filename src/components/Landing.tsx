// src/components/Landing.tsx
import { candidates } from '../data/candidates'
import { useAppDispatch } from '../context/AppState'

export default function Landing() {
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

        <div className="text-center">
          <button
            onClick={() => dispatch({ type: 'GO_TO', screen: 'compass' })}
            className="bg-orange-600 hover:bg-orange-700 text-white font-semibold text-lg px-10 py-4 rounded-xl transition-colors"
          >
            Start the Compass →
          </button>
          <p className="text-gray-400 text-sm mt-4">
            Takes about 5 minutes. No data is stored — everything stays in your browser.
          </p>
        </div>
      </main>
    </div>
  )
}
