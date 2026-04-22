import { useEffect, useMemo, useState } from 'react'
import {
  fetchDilemmas,
  voteOnDilemma,
  getVotedChoice,
} from '../lib/supabase'
import './Home.css'

export default function Home({ categoryFilter, onClearCategory }) {
  const [dilemmas, setDilemmas] = useState([])
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // `result` holds the locally-known vote state for the current dilemma:
  // { choice: 'a' | 'b', votesA: number, votesB: number }
  const [result, setResult] = useState(null)
  const [voting, setVoting] = useState(false)
  const [cardKey, setCardKey] = useState(0) // bump to re-trigger swipe-in animation
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rows = await fetchDilemmas()
        if (cancelled) return
        setDilemmas(rows)
      } catch (err) {
        if (!cancelled) setError(err.message ?? 'Failed to load dilemmas')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const displayedDilemmas = useMemo(() => {
    if (!categoryFilter) return dilemmas
    const target = categoryFilter.toLowerCase()
    return dilemmas.filter(
      (d) => (d.category ?? '').toLowerCase() === target
    )
  }, [dilemmas, categoryFilter])

  // Reset to the first card whenever the filter changes.
  useEffect(() => {
    setIndex(0)
    setCardKey((k) => k + 1)
  }, [categoryFilter])

  const current = displayedDilemmas[index]

  // When the current dilemma changes, hydrate `result` if this session
  // already voted on it (so coming back shows the % bars, not the buttons).
  useEffect(() => {
    if (!current) {
      setResult(null)
      return
    }
    const prior = getVotedChoice(current.id)
    if (prior) {
      setResult({
        choice: prior,
        votesA: current.votes_a ?? 0,
        votesB: current.votes_b ?? 0,
      })
    } else {
      setResult(null)
    }
  }, [current])

  const totals = useMemo(() => {
    if (!result) return { total: 0, pctA: 0, pctB: 0 }
    const total = (result.votesA ?? 0) + (result.votesB ?? 0)
    if (total === 0) return { total: 0, pctA: 0, pctB: 0 }
    const pctA = Math.round((result.votesA / total) * 100)
    return { total, pctA, pctB: 100 - pctA }
  }, [result])

  async function handleVote(choice) {
    if (!current || voting || result) return
    setVoting(true)
    try {
      // Optimistic: show the bars immediately using local increment.
      const optimistic = {
        choice,
        votesA: (current.votes_a ?? 0) + (choice === 'a' ? 1 : 0),
        votesB: (current.votes_b ?? 0) + (choice === 'b' ? 1 : 0),
      }
      setResult(optimistic)

      const updated = await voteOnDilemma(current.id, choice)
      if (updated) {
        setResult({
          choice,
          votesA: updated.votes_a ?? 0,
          votesB: updated.votes_b ?? 0,
        })
        // Keep the in-memory list in sync so navigating away & back is correct.
        setDilemmas((list) =>
          list.map((d) => (d.id === updated.id ? updated : d))
        )
      }
    } catch (err) {
      setError(err.message ?? 'Failed to record your vote')
      setResult(null)
    } finally {
      setVoting(false)
    }
  }

  function handleNext() {
    if (index >= displayedDilemmas.length - 1) return
    setIndex((i) => i + 1)
    setCardKey((k) => k + 1)
  }

  function showToast(message) {
    setToast(message)
    window.clearTimeout(showToast._t)
    showToast._t = window.setTimeout(() => setToast(null), 2200)
  }

  async function handleShare() {
    if (!current || !result) return

    const chosenText =
      (result.choice === 'a' ? current.option_a : current.option_b) ??
      (result.choice === 'a' ? 'Option A' : 'Option B')
    const total = (result.votesA ?? 0) + (result.votesB ?? 0)
    const pctA = total === 0 ? 0 : Math.round((result.votesA / total) * 100)
    const agreedPct = result.choice === 'a' ? pctA : 100 - pctA
    const shareText = `I chose "${chosenText}". ${agreedPct}% of people agreed with me.`
    const shareUrl = `${window.location.origin}${window.location.pathname}?d=${encodeURIComponent(
      current.id
    )}`
    const shareTitle = 'Would You Rather: Real Decisions'

    // Web Share API — primarily mobile (iOS Safari, Android Chrome).
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        })
        return
      } catch (err) {
        // AbortError = user dismissed the sheet. Anything else, fall through to clipboard.
        if (err?.name === 'AbortError') return
      }
    }

    // Desktop fallback: copy link to clipboard.
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`)
      } else {
        const ta = document.createElement('textarea')
        ta.value = `${shareText}\n${shareUrl}`
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      showToast('Link copied to clipboard')
    } catch {
      showToast('Could not copy — select and copy manually')
    }
  }

  if (loading) {
    return (
      <div className="wyr-root">
        <div className="wyr-card wyr-card--state">
          <p className="wyr-muted">Loading…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="wyr-root">
        <div className="wyr-card wyr-card--state">
          <h2 className="wyr-title">Something went wrong</h2>
          <p className="wyr-muted">{error}</p>
        </div>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="wyr-root">
        {categoryFilter && (
          <div className="wyr-filter-chip">
            <span>
              Category: <strong>{categoryFilter}</strong>
            </span>
            <button
              type="button"
              className="wyr-filter-chip__x"
              onClick={() => onClearCategory?.()}
              aria-label="Clear filter"
            >
              ×
            </button>
          </div>
        )}
        <div className="wyr-card wyr-card--state">
          <h2 className="wyr-title">
            {categoryFilter ? 'Nothing in this category' : 'No dilemmas yet'}
          </h2>
          <p className="wyr-muted">
            {categoryFilter
              ? 'Try another category or submit your own.'
              : 'Check back soon.'}
          </p>
        </div>
      </div>
    )
  }

  const isDone = index >= displayedDilemmas.length - 1
  const optionA = current.option_a ?? 'Option A'
  const optionB = current.option_b ?? 'Option B'
  const chosenText = result ? (result.choice === 'a' ? optionA : optionB) : ''
  const agreedPct = result
    ? result.choice === 'a'
      ? totals.pctA
      : totals.pctB
    : 0

  return (
    <div className="wyr-root">
      <header className="wyr-header">
        <h1 className="wyr-brand">Would You Rather</h1>
        <p className="wyr-counter">
          {index + 1} <span>/ {displayedDilemmas.length}</span>
        </p>
      </header>

      {categoryFilter && (
        <div className="wyr-filter-chip">
          <span>
            Category: <strong>{categoryFilter}</strong>
          </span>
          <button
            type="button"
            className="wyr-filter-chip__x"
            onClick={() => onClearCategory?.()}
            aria-label="Clear filter"
          >
            ×
          </button>
        </div>
      )}

      <div className="wyr-card" key={cardKey}>
        <p className="wyr-prompt">Would you rather…</p>

        {!result ? (
          <div className="wyr-options">
            <button
              type="button"
              className="wyr-option wyr-option--a"
              onClick={() => handleVote('a')}
              disabled={voting}
            >
              <span className="wyr-option__label">A</span>
              <span className="wyr-option__text">{optionA}</span>
            </button>

            <div className="wyr-or">or</div>

            <button
              type="button"
              className="wyr-option wyr-option--b"
              onClick={() => handleVote('b')}
              disabled={voting}
            >
              <span className="wyr-option__label">B</span>
              <span className="wyr-option__text">{optionB}</span>
            </button>
          </div>
        ) : (
          <div className="wyr-results">
            <ResultBar
              letter="A"
              text={optionA}
              pct={totals.pctA}
              chosen={result.choice === 'a'}
              winner={totals.pctA >= totals.pctB}
            />
            <ResultBar
              letter="B"
              text={optionB}
              pct={totals.pctB}
              chosen={result.choice === 'b'}
              winner={totals.pctB > totals.pctA}
            />

            <p className="wyr-summary">
              <strong>
                {result.choice === 'a' ? totals.pctA : totals.pctB}%
              </strong>{' '}
              chose {result.choice.toUpperCase()} · {totals.total.toLocaleString()}{' '}
              {totals.total === 1 ? 'vote' : 'votes'}
            </p>
          </div>
        )}
      </div>

      {result && (
        <ShareCard
          chosenText={chosenText}
          choiceLetter={result.choice.toUpperCase()}
          agreedPct={agreedPct}
          totalVotes={totals.total}
        />
      )}

      <div className="wyr-actions">
        {result && (
          <button
            type="button"
            className="wyr-share"
            onClick={handleShare}
            aria-label="Share your result"
          >
            <ShareIcon />
            <span>Share</span>
          </button>
        )}
        <button
          type="button"
          className="wyr-next"
          onClick={handleNext}
          disabled={!result || isDone}
        >
          {isDone ? "That's all for now" : 'Next →'}
        </button>
      </div>

      {toast && (
        <div className="wyr-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

function ShareCard({ chosenText, choiceLetter, agreedPct, totalVotes }) {
  const sentiment =
    agreedPct >= 75
      ? 'with the crowd'
      : agreedPct >= 50
        ? 'with the majority'
        : agreedPct >= 25
          ? 'with the minority'
          : 'going against the grain'

  return (
    <div className="wyr-share-card" aria-label="Shareable result card">
      <div className="wyr-share-card__glow" aria-hidden="true" />
      <div className="wyr-share-card__inner">
        <div className="wyr-share-card__top">
          <span className="wyr-share-card__badge">Option {choiceLetter}</span>
          <span className="wyr-share-card__brand">
            Would You Rather · Real Decisions
          </span>
        </div>

        <p className="wyr-share-card__quote">
          <span className="wyr-share-card__mark" aria-hidden="true">“</span>
          I chose <em>{chosenText}</em>.
        </p>

        <div className="wyr-share-card__stat">
          <div className="wyr-share-card__pct">{agreedPct}%</div>
          <div className="wyr-share-card__label">
            of people agreed with me
            <span className="wyr-share-card__sub">
              {totalVotes.toLocaleString()}{' '}
              {totalVotes === 1 ? 'vote' : 'votes'} · {sentiment}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function ShareIcon() {
  return (
    <svg
      className="wyr-share__icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  )
}

function ResultBar({ letter, text, pct, chosen, winner }) {
  return (
    <div
      className={
        'wyr-bar' +
        (chosen ? ' wyr-bar--chosen' : '') +
        (winner ? ' wyr-bar--winner' : '')
      }
    >
      <div className="wyr-bar__head">
        <span className="wyr-bar__letter">{letter}</span>
        <span className="wyr-bar__text">{text}</span>
        <span className="wyr-bar__pct">{pct}%</span>
      </div>
      <div className="wyr-bar__track">
        <div
          className="wyr-bar__fill"
          style={{ width: `${pct}%` }}
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
