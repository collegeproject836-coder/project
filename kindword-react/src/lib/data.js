import { createStore } from './createStore'
import { setUi } from './ui'

const KEY = 'kindword-1'
const EMPTY = { posts: [], asks: [], saved: [], rejected: [] }

/*
  posts     openings people have shared
  asks      applications
  saved     ids of saved openings
  rejected  ids of rejected openings
*/
function read() {
  const o = JSON.parse(localStorage.getItem(KEY))
  if (!o) return EMPTY
  if (![o.posts, o.asks, o.saved].every(Array.isArray)) return null
  return { posts: o.posts, asks: o.asks, saved: o.saved, rejected: Array.isArray(o.rejected) ? o.rejected : [] }
}

export const nextRef = (data) => data.asks.reduce((n, a) => Math.max(n, a.ref || 0), 1000) + 1

function load() {
  try {
    const data = structuredClone(read() || EMPTY)
    data.saved = data.saved.filter((id) => data.posts.some((p) => p.id === id))
    data.asks.slice().reverse().forEach((a) => (a.ref ||= nextRef(data)))
    return data
  } catch {
    setUi({ storageBlocked: true })
    return EMPTY
  }
}

const store = createStore(load())

export const useData = store.use
export const getData = store.get

/** Changes the saved data: update((draft) => { draft.saved.push(id) }) */
export function update(change) {
  const draft = structuredClone(store.get())
  change(draft)
  store.set(draft)
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    setUi({ storageBlocked: true })
  }
}

// Another tab saved something: load it, so every tab shows the same data and none overwrites newer data.
addEventListener('storage', (e) => {
  if (e.key !== KEY && e.key !== null) return
  try {
    const data = read()
    if (data) store.set(data)
  } catch {
    // Unreadable data from another tab is ignored.
  }
})
