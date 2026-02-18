// src/context/AppState.tsx
import { createContext, useContext, useReducer } from 'react'
import type { ReactNode } from 'react'
import type { Screen, CompassAnswer, ComparisonResult } from '../types'
import type { SortState } from '../lib/sort'

type State = {
  screen: Screen
  compassAnswers: Record<string, CompassAnswer>
  alignmentScores: Record<string, number>       // set after compass phase
  sortState: SortState | null                    // null until pairwise phase begins
  comparisonHistory: ComparisonResult[]
  excluded: string[]                             // candidateIds user has excluded
}

type Action =
  | { type: 'GO_TO'; screen: Screen }
  | { type: 'ANSWER_QUESTION'; issueId: string; answer: CompassAnswer }
  | { type: 'SET_ALIGNMENT_SCORES'; scores: Record<string, number> }
  | { type: 'INIT_SORT'; sortState: SortState }
  | { type: 'RECORD_COMPARISON'; result: ComparisonResult; nextSortState: SortState }
  | { type: 'TOGGLE_EXCLUDED'; candidateId: string }
  | { type: 'RESET' }

const initialState: State = {
  screen: 'landing',
  compassAnswers: {},
  alignmentScores: {},
  sortState: null,
  comparisonHistory: [],
  excluded: [],
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'GO_TO':
      return { ...state, screen: action.screen }
    case 'ANSWER_QUESTION':
      return {
        ...state,
        compassAnswers: { ...state.compassAnswers, [action.issueId]: action.answer },
      }
    case 'SET_ALIGNMENT_SCORES':
      return { ...state, alignmentScores: action.scores }
    case 'INIT_SORT':
      return { ...state, sortState: action.sortState }
    case 'RECORD_COMPARISON':
      return {
        ...state,
        sortState: action.nextSortState,
        comparisonHistory: [...state.comparisonHistory, action.result],
      }
    case 'TOGGLE_EXCLUDED':
      return {
        ...state,
        excluded: state.excluded.includes(action.candidateId)
          ? state.excluded.filter(id => id !== action.candidateId)
          : [...state.excluded, action.candidateId],
      }
    case 'RESET':
      return initialState
    default:
      return state
  }
}

const StateContext = createContext<State>(initialState)
const DispatchContext = createContext<React.Dispatch<Action>>(() => {})

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </StateContext.Provider>
  )
}

export const useAppState = () => useContext(StateContext)
export const useAppDispatch = () => useContext(DispatchContext)
