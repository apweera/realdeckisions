import { createClient } from '@supabase/supabase-js'

// The supabase-js client expects the project URL (e.g. https://xxx.supabase.co),
// not the REST endpoint. Strip a trailing `/rest/v1` if someone pasted that in .env.
const rawUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '')
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    '[supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
      'Check your .env file and restart the dev server.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseKey)

const SESSION_KEY = 'wyr_session_id'
const VOTES_KEY = 'wyr_votes'

/** Returns a stable per-browser session id, creating one on first call. */
export function getSessionId() {
  if (typeof window === 'undefined') return 'ssr'
  let id = window.localStorage.getItem(SESSION_KEY)
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`
    window.localStorage.setItem(SESSION_KEY, id)
  }
  return id
}

function readVotedMap() {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(window.localStorage.getItem(VOTES_KEY) || '{}')
  } catch {
    return {}
  }
}

function writeVotedMap(map) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(VOTES_KEY, JSON.stringify(map))
}

/** Returns `'a' | 'b' | null` for what this session previously picked. */
export function getVotedChoice(dilemmaId) {
  const map = readVotedMap()
  return map[dilemmaId] ?? null
}

/** True if this session already voted on the given dilemma. */
export function hasVoted(dilemmaId) {
  return getVotedChoice(dilemmaId) !== null
}

function rememberVote(dilemmaId, choice) {
  const map = readVotedMap()
  map[dilemmaId] = choice
  writeVotedMap(map)
}

/** Fetch all dilemmas, newest first. */
export async function fetchDilemmas() {
  const { data, error } = await supabase
    .from('dilemmas')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

/**
 * Return an array of `{ name, count }` for every category present in the
 * `dilemmas` table. Rows with no category are grouped under "Uncategorized".
 */
export async function fetchCategories() {
  const { data, error } = await supabase.from('dilemmas').select('category')
  if (error) throw error

  const counts = new Map()
  for (const row of data ?? []) {
    const name = (row.category ?? '').trim() || 'Uncategorized'
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return Array.from(counts, ([name, count]) => ({ name, count })).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  )
}

/**
 * Insert a user-submitted dilemma. Rows are always created with
 * `is_featured = false` so they can be moderated before showing up.
 */
export async function submitDilemma({ question, optionA, optionB, category }) {
  const q = (question ?? '').trim()
  const a = (optionA ?? '').trim()
  const b = (optionB ?? '').trim()
  const cat = (category ?? '').trim()

  if (!q) throw new Error('Question is required')
  if (!a) throw new Error('Option A is required')
  if (!b) throw new Error('Option B is required')

  const payload = {
    question: q,
    option_a: a,
    option_b: b,
    category: cat || null,
    is_featured: false,
    votes_a: 0,
    votes_b: 0,
  }

  const { data, error } = await supabase
    .from('dilemmas')
    .insert(payload)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Vote on a dilemma by incrementing `votes_a` or `votes_b`.
 *
 * Guards against double-voting from the same browser session via localStorage.
 * Returns the updated dilemma row, or `null` if this session already voted.
 */
export async function voteOnDilemma(dilemmaId, choice) {
  if (choice !== 'a' && choice !== 'b') {
    throw new Error(`Invalid choice "${choice}". Expected 'a' or 'b'.`)
  }
  if (hasVoted(dilemmaId)) return null

  const column = choice === 'a' ? 'votes_a' : 'votes_b'

  const { data: current, error: fetchErr } = await supabase
    .from('dilemmas')
    .select(`id, ${column}`)
    .eq('id', dilemmaId)
    .single()

  if (fetchErr) throw fetchErr

  const nextCount = (current?.[column] ?? 0) + 1

  const { data: updated, error: updateErr } = await supabase
    .from('dilemmas')
    .update({ [column]: nextCount })
    .eq('id', dilemmaId)
    .select()
    .single()

  if (updateErr) throw updateErr

  rememberVote(dilemmaId, choice)
  return updated
}
