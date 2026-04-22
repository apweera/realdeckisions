import { useEffect, useId, useState } from 'react'
import { fetchCategories, submitDilemma } from '../lib/supabase'
import './Submit.css'

const MAX_Q = 240
const MAX_OPT = 120

export default function Submit({ onDone }) {
  const ids = {
    q: useId(),
    a: useId(),
    b: useId(),
    c: useId(),
    list: useId(),
  }

  const [form, setForm] = useState({
    question: '',
    optionA: '',
    optionB: '',
    category: '',
  })
  const [categoryOptions, setCategoryOptions] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rows = await fetchCategories()
        if (!cancelled) {
          setCategoryOptions(
            rows.map((r) => r.name).filter((n) => n !== 'Uncategorized')
          )
        }
      } catch {
        /* Non-fatal: the datalist is just a convenience. */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  const canSubmit =
    form.question.trim().length > 0 &&
    form.optionA.trim().length > 0 &&
    form.optionB.trim().length > 0 &&
    !submitting

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    setError(null)
    try {
      await submitDilemma(form)
      setSuccess(true)
      setForm({ question: '', optionA: '', optionB: '', category: '' })
    } catch (err) {
      setError(err.message ?? 'Could not submit. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="wyr-root wyr-page">
        <header className="wyr-header">
          <h1 className="wyr-brand">Thanks!</h1>
        </header>
        <div className="wyr-card wyr-card--state wyr-submit__success">
          <div className="wyr-submit__check" aria-hidden="true">
            ✓
          </div>
          <h2 className="wyr-title">Submitted for review</h2>
          <p className="wyr-muted">
            Your dilemma is in the queue. It'll appear once it's approved.
          </p>
          <div className="wyr-submit__success-actions">
            <button
              type="button"
              className="wyr-btn-ghost"
              onClick={() => setSuccess(false)}
            >
              Submit another
            </button>
            <button
              type="button"
              className="wyr-btn-primary"
              onClick={() => onDone?.()}
            >
              Back home
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="wyr-root wyr-page">
      <header className="wyr-header">
        <h1 className="wyr-brand">Propose a dilemma</h1>
      </header>
      <p className="wyr-page__intro">
        Share a real decision. Keep it punchy and balanced.
      </p>

      <form className="wyr-form" onSubmit={handleSubmit} noValidate>
        <div className="wyr-field">
          <label htmlFor={ids.q} className="wyr-field__label">
            Question
          </label>
          <textarea
            id={ids.q}
            className="wyr-input wyr-input--textarea"
            placeholder="Would you rather…"
            value={form.question}
            onChange={update('question')}
            maxLength={MAX_Q}
            rows={2}
            required
          />
          <span className="wyr-field__hint">
            {form.question.length}/{MAX_Q}
          </span>
        </div>

        <div className="wyr-field">
          <label htmlFor={ids.a} className="wyr-field__label">
            Option A
          </label>
          <div className="wyr-input-wrap">
            <span className="wyr-input-wrap__tag wyr-input-wrap__tag--a">A</span>
            <input
              id={ids.a}
              type="text"
              className="wyr-input wyr-input--withtag"
              placeholder="Take the job offer in a new city"
              value={form.optionA}
              onChange={update('optionA')}
              maxLength={MAX_OPT}
              required
            />
          </div>
        </div>

        <div className="wyr-field">
          <label htmlFor={ids.b} className="wyr-field__label">
            Option B
          </label>
          <div className="wyr-input-wrap">
            <span className="wyr-input-wrap__tag wyr-input-wrap__tag--b">B</span>
            <input
              id={ids.b}
              type="text"
              className="wyr-input wyr-input--withtag"
              placeholder="Stay and grow where you are"
              value={form.optionB}
              onChange={update('optionB')}
              maxLength={MAX_OPT}
              required
            />
          </div>
        </div>

        <div className="wyr-field">
          <label htmlFor={ids.c} className="wyr-field__label">
            Category <span className="wyr-field__optional">(optional)</span>
          </label>
          <input
            id={ids.c}
            type="text"
            className="wyr-input"
            placeholder="e.g. Career, Love, Money"
            value={form.category}
            onChange={update('category')}
            list={ids.list}
            maxLength={40}
          />
          <datalist id={ids.list}>
            {categoryOptions.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        {error && <p className="wyr-form__error">{error}</p>}

        <button
          type="submit"
          className="wyr-btn-primary wyr-submit__btn"
          disabled={!canSubmit}
        >
          {submitting ? 'Submitting…' : 'Submit dilemma'}
        </button>
      </form>
    </div>
  )
}
