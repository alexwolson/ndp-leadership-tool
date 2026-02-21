// src/context/AppState.tsx
import { createContext, useContext, useReducer } from 'react'
import type { ReactNode } from 'react'
import type { Screen, IssueAnswer, ComparisonResult } from '../types'
import type { SortState } from '../lib/sort'
import type { Depth } from '../lib/filter-issues'

type State = {
  screen: Screen
  depth: Depth
  issueAnswers: Record<string, IssueAnswer>
  alignmentScores: Record<string, number>       // set after compass phase
  sortState: SortState | null                    // null until pairwise phase begins
  comparisonHistory: ComparisonResult[]
  excluded: string[]                             // candidateIds user has excluded
}

type Action =
  | { type: 'GO_TO'; screen: Screen }
  | { type: 'ANSWER_ISSUE'; issueId: string; answer: IssueAnswer }
  | { type: 'SET_ALIGNMENT_SCORES'; scores: Record<string, number> }
  | { type: 'INIT_SORT'; sortState: SortState }
  | { type: 'RECORD_COMPARISON'; result: ComparisonResult; nextSortState: SortState }
  | { type: 'TOGGLE_EXCLUDED'; candidateId: string }
  | { type: 'SELECT_DEPTH'; depth: Depth }
  | { type: 'RESET' }

const initialState: State = {
  screen: 'landing',
  depth: 'standard',
  issueAnswers: {},
  alignmentScores: {},
  sortState: null,
  comparisonHistory: [],
  excluded: [],
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'GO_TO':
      return { ...state, screen: action.screen }
    case 'ANSWER_ISSUE':
      return { ...state, issueAnswers: { ...state.issueAnswers, [action.issueId]: action.answer } }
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
    case 'SELECT_DEPTH':
      return { ...state, depth: action.depth }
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
