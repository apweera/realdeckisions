import { useEffect, useState } from 'react'
import { fetchCategories } from '../lib/supabase'
import './Categories.css'

// Lightweight icon mapping for common categories. Anything unknown falls
// back to a neutral spark icon.
const ICONS = {
  life: '✦',
  love: '♥',
  relationships: '♥',
  career: '✦',
  work: '✦',
  money: '$',
  food: '◉',
  travel: '➤',
  tech: '✦',
  fun: '✧',
  ethics: '⚖',
  health: '+',
  uncategorized: '•',
}

function iconFor(name) {
  const key = name.toLowerCase()
  return ICONS[key] ?? '✦'
}

export default function Categories({ onSelectCategory }) {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rows = await fetchCategories()
        if (!cancelled) setCategories(rows)
      } catch (err) {
        if (!cancelled) setError(err.message ?? 'Failed to load categories')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="wyr-root wyr-page">
      <header className="wyr-header">
        <h1 className="wyr-brand">Categories</h1>
      </header>
      <p className="wyr-page__intro">Browse real decisions by topic.</p>

      {loading && <p className="wyr-muted">Loading…</p>}

      {error && (
        <div className="wyr-card wyr-card--state">
          <h2 className="wyr-title">Something went wrong</h2>
          <p className="wyr-muted">{error}</p>
        </div>
      )}

      {!loading && !error && categories.length === 0 && (
        <div className="wyr-card wyr-card--state">
          <h2 className="wyr-title">No categories yet</h2>
          <p className="wyr-muted">Be the first to submit one.</p>
        </div>
      )}

      {!loading && !error && categories.length > 0 && (
        <div className="wyr-cat-grid">
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.name}
              className="wyr-cat"
              onClick={() => onSelectCategory?.(cat.name)}
            >
              <span className="wyr-cat__icon" aria-hidden="true">
                {iconFor(cat.name)}
              </span>
              <span className="wyr-cat__name">{cat.name}</span>
              <span className="wyr-cat__count">
                {cat.count} {cat.count === 1 ? 'dilemma' : 'dilemmas'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
