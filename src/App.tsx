// src/App.tsx
import { useAppState } from './context/AppState'
import Landing from './components/Landing'
import CompassIntro from './components/CompassIntro'
import IssueRanking from './components/IssueRanking'
import PairwiseIntro from './components/PairwiseIntro'
import PairwiseCard from './components/PairwiseCard'
import FinalRanking from './components/FinalRanking'

export default function App() {
  const { screen } = useAppState()

  if (screen === 'landing') return <Landing />
  if (screen === 'compass-intro') return <CompassIntro />
  if (screen === 'compass') return <IssueRanking />
  if (screen === 'pairwise-intro') return <PairwiseIntro />
  if (screen === 'pairwise') return <PairwiseCard />
  if (screen === 'ranking') return <FinalRanking />
  return null
}
