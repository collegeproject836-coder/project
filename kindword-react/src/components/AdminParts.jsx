import { Icon } from './Icon'

export function SearchBox({ label, value, onChange }) {
  return (
    <div className="seek">
      <Icon name="search" />
      <input type="search" id="admQ" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

/** Filter buttons with counts. `list` holds [value, label, count]. */
export function Pills({ label, list, value, onChange }) {
  return (
    <div className="pills" id="admF" role="group" aria-label={label}>
      {list.map(([key, name, n]) => (
        <button key={key} type="button" data-chip={key} aria-pressed={String(key) === String(value)} onClick={() => onChange(key)}>{name} <b>{n}</b></button>
      ))}
    </div>
  )
}

export const NoRows = ({ any, text }) => <p className="nil">{any ? 'Nothing matches. Try another search or filter.' : text}</p>

/** True when every word of the search is somewhere in `parts`. */
export const matches = (search, parts) => {
  const text = parts.join(' ').toLowerCase()
  return search.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}
