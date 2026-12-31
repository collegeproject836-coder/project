import { createStore } from './createStore'

export const NO_FILTERS = { q: '', city: '', field: '', exp: '', minPay: '', sort: 'new' }
export const NO_ADMIN_FILTERS = { jobs: '', jobState: '', applications: '', stage: '' }

/** Things that are remembered while the site is open, but not saved. */
const ui = createStore({
  toast: null,
  notice: '',
  storageBlocked: false,
  category: '', // category button chosen on the home page
  filters: NO_FILTERS, // Find jobs
  picked: '', // job shown beside the list
  showRejected: false,
  reviewing: {}, // openings whose applicants are showing
  opened: {}, // applicants whose details are open
  afterEdit: 'activity-mine', // where to go after editing an opening
  admin: NO_ADMIN_FILTERS,
  folded: {}, // admin: applications whose details are hidden
  drafts: {}, // edited email messages
  skipped: {}, // people unticked in the email box
  emailOpened: {}, // applications whose email was opened
  sending: {}, // applications being emailed right now
})

export const useUi = ui.use
export const getUi = ui.get
export const setUi = (patch) => ui.set((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }))
export const setFilters = (patch) => setUi((s) => ({ filters: { ...s.filters, ...patch } }))
export const setAdminFilters = (patch) => setUi((s) => ({ admin: { ...s.admin, ...patch } }))
/** Sets one entry of a map such as `opened` or `folded`. */
export const mark = (map, id, value) => setUi((s) => ({ [map]: { ...s[map], [id]: value } }))

let toastId = 0
/** Shows a short message. `undo` receives a draft of the saved data and puts things back. */
export const toast = (text, undo) => setUi({ toast: { id: ++toastId, text, undo } })

/** Runs after React has updated the page, for example to move focus to something new. */
export const afterRender = (run) => setTimeout(run, 0)
