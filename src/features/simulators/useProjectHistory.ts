import { useReducer } from 'react'
import type { Project } from '../../types/contracts'

type History = { previous: Project[]; project: Project; next: Project[] }
type HistoryAction =
  | { type: 'edit'; update: (project: Project) => Project }
  | { type: 'reset'; project: Project }
  | { type: 'undo' | 'redo' }

function createHistory(project: Project): History {
  return { project, previous: [], next: [] }
}

function reduceHistory(state: History, action: HistoryAction): History {
  switch (action.type) {
    case 'edit': {
      const project = action.update(state.project)
      if (project === state.project) return state
      return { previous: [...state.previous.slice(-39), state.project], project, next: [] }
    }
    case 'reset':
      return createHistory(action.project)
    case 'undo': {
      const project = state.previous.at(-1)
      if (!project) return state
      return { previous: state.previous.slice(0, -1), project, next: [state.project, ...state.next] }
    }
    case 'redo': {
      const [project, ...next] = state.next
      if (!project) return state
      return { previous: [...state.previous, state.project], project, next }
    }
  }
}

export function useProjectHistory(initialize: () => Project) {
  const [state, dispatch] = useReducer(reduceHistory, undefined, () => createHistory(initialize()))
  return {
    project: state.project,
    canUndo: state.previous.length > 0,
    canRedo: state.next.length > 0,
    update: (update: (project: Project) => Project) => dispatch({ type: 'edit', update }),
    replace: (project: Project) => dispatch({ type: 'reset', project }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
  }
}

export type ProjectHistory = ReturnType<typeof useProjectHistory>
