// src/components/PairwiseIntro.tsx
import { useAppDispatch } from '../context/AppState'
import { SketchCallout } from './SketchCallout'

export default function PairwiseIntro() {
  const dispatch = useAppDispatch()

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="bg-ink px-6 py-10">
        <div className="max-w-2xl mx-auto">
          <p className="text-ember text-xs font-semibold tracking-[0.2em] uppercase mb-3">
            Phase 2 of 2
          </p>
          <h1 className="font-serif text-4xl font-bold text-surface leading-tight">
            How Pairwise Ranking works
          </h1>
          <p className="text-surface/55 text-base mt-3 max-w-lg leading-relaxed">
            Compare two candidates at a time — your choices build your ranked ballot.
          </p>
        </div>
      </header>

      <main className="flex-1 px-6 py-10">
        <div className="max-w-2xl mx-auto">

          {/* Annotated mock-up */}
          <div aria-hidden="true" className="bg-surface rounded-xl border border-stroke overflow-hidden mb-10 shadow-sm">

            {/* Mock candidate header */}
            <div className="grid grid-cols-2 divide-x divide-stroke bg-canvas">
              {/* Candidate A */}
              <div className="p-4 text-center">
                <div className="w-14 h-14 rounded-full mx-auto mb-2 bg-stroke flex items-center justify-center text-muted text-xl font-bold">
                  A
                </div>
                <p className="font-semibold text-prose text-sm">Candidate A</p>
              </div>
              {/* Candidate B */}
              <div className="p-4 text-center">
                <div className="w-14 h-14 rounded-full mx-auto mb-2 bg-stroke flex items-center justify-center text-muted text-xl font-bold">
                  B
                </div>
                <p className="font-semibold text-prose text-sm">Candidate B</p>
              </div>
            </div>

            {/* Mock issue row */}
            <div className="p-4 border-t border-stroke">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
                Their approaches
              </p>
              <div className="border-b border-stroke pb-4">
                <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
                  Housing affordability
                </p>
                {/* Annotation above left column — arrow points down toward the ★ badge */}
                <div className="grid grid-cols-2 mb-2">
                  <div className="flex justify-center">
                    <SketchCallout arrow="down" color="#C85200" rotate={-1.5}>
                      ★ = your Issues Phase choice
                    </SketchCallout>
                  </div>
                  <div />
                </div>

                <div className="grid grid-cols-2 gap-3">

                  {/* Side A — with "your pick" badge */}
                  <div className="bg-canvas rounded-md p-3 border border-stroke">
                    <p className="text-xs font-semibold text-ember mb-1">Candidate A</p>
                    <p className="text-xs text-ember font-medium mb-1">★ your pick</p>
                    <ul className="space-y-1">
                      <li className="text-xs text-prose leading-snug">
                        Reform zoning laws near transit to allow higher density.
                      </li>
                    </ul>
                  </div>

                  {/* Side B */}
                  <div className="bg-canvas rounded-md p-3 border border-stroke">
                    <p className="text-xs font-semibold text-ember mb-1">Candidate B</p>
                    <ul className="space-y-1">
                      <li className="text-xs text-prose leading-snug">
                        Build 500,000 non-market homes via a public construction agency.
                      </li>
                    </ul>
                  </div>

                </div>
              </div>
            </div>

            {/* Mock choice buttons with annotation */}
            <div className="relative p-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <button
                  disabled
                  className="py-3 bg-ember text-white font-semibold rounded-lg text-sm opacity-80 cursor-default"
                >
                  I prefer Candidate A
                </button>
                <button
                  disabled
                  className="py-3 bg-ember text-white font-semibold rounded-lg text-sm opacity-80 cursor-default"
                >
                  I prefer Candidate B
                </button>
              </div>
              {/* Annotation: arrow points up toward the choice buttons */}
              <div className="flex justify-center mt-3">
                <SketchCallout arrow="up" color="#6E6580" rotate={1.2}>
                  pick who you prefer overall — every pair
                </SketchCallout>
              </div>
            </div>

          </div>

          {/* CTA */}
          <div className="text-center">
            <button
              onClick={() => dispatch({ type: 'GO_TO', screen: 'pairwise' })}
              className="bg-ember hover:bg-ember-deep text-white font-semibold text-lg px-12 py-4 rounded-lg transition-colors"
            >
              Start Comparing →
            </button>
          </div>

        </div>
      </main>
    </div>
  )
}
