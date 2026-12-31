import { useSyncExternalStore } from 'react'

/** A tiny shared store: any component can read it with use(), and re-renders when it changes. */
export function createStore(initial) {
  let state = initial
  const listeners = new Set()

  const get = () => state
  const set = (next) => {
    state = typeof next === 'function' ? next(state) : next
    listeners.forEach((listener) => listener())
  }
  const subscribe = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return { get, set, subscribe, use: () => useSyncExternalStore(subscribe, get) }
}
