// src/App.tsx
import { useAppState } from './context/AppState'
import Landing from './components/Landing'
import CompassQuestion from './components/CompassQuestion'
import PairwiseCard from './components/PairwiseCard'

export default function App() {
  const { screen } = useAppState()

  if (screen === 'landing') return <Landing />
  if (screen === 'compass') return <CompassQuestion />
  if (screen === 'pairwise') return <PairwiseCard />
  return <div className="p-8 text-gray-500">Screen: {screen}</div>
}
