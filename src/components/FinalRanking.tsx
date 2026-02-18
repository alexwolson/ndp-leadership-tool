// src/components/FinalRanking.tsx
import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { candidates } from '../data/candidates'
import { useAppState, useAppDispatch } from '../context/AppState'

function SortableCandidate({
  id,
  rank,
  onExclude,
}: {
  id: string
  rank: number
  onExclude: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id })
  const candidate = candidates.find(c => c.id === id)!

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="flex items-center gap-4 bg-white border border-gray-200 rounded-xl p-4 shadow-sm"
    >
      <span className="text-2xl font-bold text-orange-600 w-8 text-center">{rank}</span>
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 text-xl select-none">
        ⠿
      </div>
      <img
        src={candidate.photo}
        alt={candidate.name}
        className="w-12 h-12 rounded-full object-cover bg-gray-200"
        onError={e => { (e.target as HTMLImageElement).src = '/candidates/placeholder.png' }}
      />
      <div className="flex-1">
        <p className="font-semibold text-gray-900">{candidate.name}</p>
        <p className="text-sm text-gray-500 italic">"{candidate.tagline}"</p>
      </div>
      <button
        onClick={onExclude}
        className="text-gray-300 hover:text-red-500 transition-colors text-lg font-bold"
        title="Remove from ballot"
      >
        ✕
      </button>
    </div>
  )
}

export default function FinalRanking() {
  const { sortState, excluded } = useAppState()
  const dispatch = useAppDispatch()
  const [copied, setCopied] = useState(false)

  const initialOrder = sortState?.sorted ?? candidates.map(c => c.id)
  const [order, setOrder] = useState<string[]>(initialOrder)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const ranked = order.filter(id => !excluded.includes(id))
  const excludedList = order.filter(id => excluded.includes(id))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setOrder(prev => {
        const oldIdx = prev.indexOf(String(active.id))
        const newIdx = prev.indexOf(String(over.id))
        return arrayMove(prev, oldIdx, newIdx)
      })
    }
  }

  function copyBallot() {
    const text = ranked
      .map((id, i) => `${i + 1}. ${candidates.find(c => c.id === id)?.name}`)
      .join('\n')
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      // Clipboard API not available (non-secure context or denied)
      alert('Copy failed. Please copy the text manually.')
    })
  }

  return (
    <div className="min-h-screen bg-orange-50">
      <header className="bg-orange-600 text-white py-8 px-6 text-center">
        <h1 className="text-3xl font-bold">Your Ranked Ballot</h1>
        <p className="text-orange-100 mt-2">Drag to reorder. Click ✕ to exclude a candidate.</p>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={ranked} strategy={verticalListSortingStrategy}>
            <div className="space-y-3 mb-6">
              {ranked.map((id, i) => (
                <SortableCandidate
                  key={id}
                  id={id}
                  rank={i + 1}
                  onExclude={() => dispatch({ type: 'TOGGLE_EXCLUDED', candidateId: id })}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {excludedList.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Not ranking
            </h2>
            <div className="space-y-3">
              {excludedList.map(id => {
                const candidate = candidates.find(c => c.id === id)!
                return (
                  <div
                    key={id}
                    className="flex items-center gap-4 bg-gray-100 border border-gray-200 rounded-xl p-4 opacity-50"
                  >
                    <img
                      src={candidate.photo}
                      alt={candidate.name}
                      className="w-12 h-12 rounded-full object-cover bg-gray-200 grayscale"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-gray-600">{candidate.name}</p>
                    </div>
                    <button
                      onClick={() => dispatch({ type: 'TOGGLE_EXCLUDED', candidateId: id })}
                      className="text-sm text-orange-600 hover:text-orange-700 underline"
                    >
                      Restore
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-10 flex gap-4">
          <button
            onClick={copyBallot}
            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {copied ? 'Copied! ✓' : 'Copy Ballot to Clipboard'}
          </button>
          <button
            onClick={() => dispatch({ type: 'RESET' })}
            className="px-6 py-3 border border-gray-300 text-gray-600 hover:border-gray-400 rounded-xl transition-colors"
          >
            Start Over
          </button>
        </div>
      </main>
    </div>
  )
}
