import { useEffect, useMemo, useRef, useState } from 'react'
import type { BodyClass } from '../../data/types'
import { CLASS_LABEL, FORGE_CLASSES } from '../../data/types'
import { allBodies, useOrbital } from '../../store/useOrbital'

export default function CatalogPanel() {
  const closeRef = useRef<HTMLButtonElement>(null)
  const saved = useOrbital((state) => state.saved)
  const favorites = useOrbital((state) => state.favorites)
  const studied = useOrbital((state) => state.studied)
  const history = useOrbital((state) => state.history)
  const bodies = useMemo(() => allBodies({ saved, workshop: null, panel: 'none' }), [saved])
  const byId = useMemo(() => new Map(bodies.map((body) => [body.id, body])), [bodies])
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<BodyClass | 'all'>('all')
  const [keptOnly, setKeptOnly] = useState(false)
  const [studiedOnly, setStudiedOnly] = useState(false)
  const [record, setRecord] = useState<'all' | 'observed' | 'synthetic'>('all')

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => previous?.focus()
  }, [])

  const systems = useMemo(() => {
    const names = new Map<string, string>()
    names.set('sol', 'Sol')
    names.set('peg51', '51 Pegasi')
    names.set('trappist1', 'TRAPPIST-1')
    for (const body of bodies) {
      if (body.parentId === null) names.set(body.systemId, body.name.replace(/ Primary$/, ''))
    }
    return names
  }, [bodies])

  const visible = bodies.filter((body) => {
    if (kind !== 'all' && body.class !== kind) return false
    if (keptOnly && !favorites.includes(body.id)) return false
    if (studiedOnly && !studied.includes(body.id)) return false
    if (record !== 'all' && body.record !== record) return false
    const haystack = `${body.name} ${systems.get(body.systemId) ?? ''} ${CLASS_LABEL[body.class]}`.toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })

  return (
    <aside className="sheet" aria-label="Catalog">
      <div className="sheet-head">
        <h1>Catalog</h1>
        <button ref={closeRef} type="button" onClick={() => useOrbital.getState().closePanel()}>
          Close
        </button>
      </div>
      <label>
        Search
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or system" />
      </label>
      <fieldset>
        <legend>Class</legend>
        <div className="choices">
          <label>
            <input type="radio" name="catalog-class" checked={kind === 'all'} onChange={() => setKind('all')} />
            All
          </label>
          {FORGE_CLASSES.map((item) => (
            <label key={item}>
              <input type="radio" name="catalog-class" checked={kind === item} onChange={() => setKind(item)} />
              {CLASS_LABEL[item]}
            </label>
          ))}
          <label>
            <input type="radio" name="catalog-class" checked={kind === 'star'} onChange={() => setKind('star')} />
            Star
          </label>
        </div>
      </fieldset>
      <div className="choices">
        <label>
          <input type="checkbox" checked={keptOnly} onChange={(event) => setKeptOnly(event.target.checked)} />
          Kept
        </label>
        <label>
          <input type="checkbox" checked={studiedOnly} onChange={(event) => setStudiedOnly(event.target.checked)} />
          Studied
        </label>
        <label>
          <input type="radio" name="record" checked={record === 'all'} onChange={() => setRecord('all')} />
          Any record
        </label>
        <label>
          <input type="radio" name="record" checked={record === 'observed'} onChange={() => setRecord('observed')} />
          Published
        </label>
        <label>
          <input type="radio" name="record" checked={record === 'synthetic'} onChange={() => setRecord('synthetic')} />
          Synthetic
        </label>
      </div>
      <h2>Recent approaches</h2>
      {history.length === 0 ? (
        <p>No approaches yet. Double-click a body, or choose one below.</p>
      ) : (
        <ul className="rows">
          {history.map((item) => {
            const body = byId.get(item.id)
            return (
              <li key={`${item.id}-${item.at}`}>
                <button type="button" className="row" onClick={() => useOrbital.getState().approach(item.id)}>
                  <span>{body?.name ?? 'Removed world'}</span>
                  <span className="note">{formatWhen(item.at)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <h2>Bodies</h2>
      {visible.length === 0 ? (
        <p>Nothing matches this filter.</p>
      ) : (
        <ul className="rows">
          {visible.map((body) => {
            const kept = favorites.includes(body.id)
            const canRemove = body.record === 'synthetic' && body.parentId === null
            return (
              <li key={body.id}>
                <button type="button" className="row" onClick={() => useOrbital.getState().approach(body.id)}>
                  <span>{body.name}</span>
                  <span className="note">
                    {CLASS_LABEL[body.class]} · {systems.get(body.systemId) ?? body.systemId} ·{' '}
                    {body.record === 'observed' ? 'Published' : 'Synthetic'}
                    {studied.includes(body.id) ? ' · Studied' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={kept}
                  onClick={() => useOrbital.getState().toggleFavorite(body.id)}
                >
                  {kept ? 'Kept' : 'Keep'}
                </button>
                {canRemove ? (
                  <button type="button" onClick={() => useOrbital.getState().removeWorld(body.systemId)}>
                    Remove
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}

function formatWhen(at: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(at)
}
