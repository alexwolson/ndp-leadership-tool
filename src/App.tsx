// src/App.tsx
import { useAppState } from './context/AppState'
import Landing from './components/Landing'

export default function App() {
  const { screen } = useAppState()

  if (screen === 'landing') return <Landing />
  return <div className="p-8 text-gray-500">Screen: {screen}</div>  // placeholder for other screens
}
