// src/components/CompassIntro.tsx
import { useAppDispatch } from '../context/AppState'

export default function CompassIntro() {
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-ink px-6 py-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-ember text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Phase 1 of 2
          </p>
          <h1 className="font-serif text-4xl font-bold text-surface leading-tight">
            How the Compass works
          </h1>
          <p className="text-surface/55 text-base mt-3 max-w-lg leading-relaxed">
            For each issue, rank the approaches you find most compelling.
          </p>
        </div>
      </header>

      <main className="flex-1 px-6 py-10">
        <div className="max-w-2xl mx-auto">

          {/* Annotated mock-up */}
          <div aria-hidden="true" className="bg-surface rounded-xl border border-stroke overflow-hidden mb-10 shadow-sm">

            {/* Mock issue heading */}
            <div className="px-5 pt-5 pb-3 border-b border-stroke">
              <h2 className="font-serif text-lg font-bold text-prose">Housing affordability</h2>
              <p className="text-xs text-muted mt-0.5">
                Tap the approaches you find most compelling, in order of preference. Tap again to deselect.
              </p>
            </div>

            <div className="p-4 flex flex-col gap-3">

              {/* Mock card — unselected */}
              <div className="w-full p-4 rounded-xl border-2 border-stroke bg-surface">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold bg-stroke text-muted">
                    ·
                  </div>
                  <ul className="flex-1 space-y-1">
                    <li className="text-sm text-prose leading-snug">
                      Build 500,000 non-market homes by 2030 through a public construction agency.
                    </li>
                    <li className="text-sm text-prose leading-snug">
                      Introduce vacancy taxes on empty investment properties.
                    </li>
                  </ul>
                </div>
              </div>

              {/* Mock card — selected (rank 1) with annotation */}
              <div className="relative">
                <div className="w-full p-4 rounded-xl border-2 border-ember bg-ember-soft">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold bg-ember text-white">
                      1
                    </div>
                    <ul className="flex-1 space-y-1">
                      <li className="text-sm text-prose leading-snug">
                        Reform zoning laws to allow higher-density housing near transit hubs.
                      </li>
                      <li className="text-sm text-prose leading-snug">
                        Expand co-op housing funding through a new federal lending program.
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Annotation: rank badge */}
                <div className="absolute -right-2 top-2 flex items-center gap-1.5">
                  <span className="text-xs text-muted font-medium bg-canvas border border-stroke rounded px-2 py-0.5 whitespace-nowrap shadow-sm">
                    1st tap = your top pick
                  </span>
                  <span className="text-muted text-xs" aria-hidden="true">←</span>
                </div>
              </div>

              {/* Annotation below cards */}
              <p className="text-xs text-muted text-center pt-1">
                Tap a second card to add a 2nd choice · tap a selected card to deselect it
              </p>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center">
            <button
              onClick={() => dispatch({ type: 'GO_TO', screen: 'compass' })}
              className="bg-ember hover:bg-ember-deep text-white font-semibold text-lg px-12 py-4 rounded-lg transition-colors"
            >
              Start the Compass →
            </button>
          </div>

        </div>
      </main>
    </div>
  )
}
