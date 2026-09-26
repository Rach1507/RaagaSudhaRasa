// Where you are and where you've been: focus, trail (breadcrumbs) and recent
// hops. Pure transitions so the chrome can be tested without a DOM. The focus
// is mirrored into the URL hash by main.ts so reload / back work.
export interface FocusState {
  focus: string | null
  trail: string[]
  recent: string[]
}

export const initialFocusState = (focus: string | null = null): FocusState => ({ focus, trail: focus ? [focus] : [], recent: [] })

export function focusOn(state: FocusState, id: string): FocusState {
  if (state.focus === id) return state
  const trail = [...state.trail.filter((t) => t !== id), id]
  const recent = state.focus ? [state.focus, ...state.recent.filter((r) => r !== state.focus && r !== id)].slice(0, 5) : state.recent
  return { focus: id, trail, recent }
}

// Click a breadcrumb: go back to that point and forget what came after.
export function backTo(state: FocusState, index: number): FocusState {
  if (index < 0) return { ...state, focus: null, trail: [] }
  return { ...state, focus: state.trail[index] ?? null, trail: state.trail.slice(0, index + 1) }
}
