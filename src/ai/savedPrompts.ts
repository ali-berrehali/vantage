/**
 * Saved prompts (Phase 3).
 *
 * A prompt the user saved for re-use: a title and the question text.
 * Persisted in localStorage (demo app, per-browser storage). The
 * storage is injectable so tests can pass a fake instead of touching
 * the real localStorage.
 */

export interface SavedPrompt {
  id: string
  title: string
  text: string
  createdAt: string
}

export const SAVED_PROMPTS_KEY = 'vantage-saved-prompts-v1'

/** Minimal storage surface used here (localStorage-compatible). */
export interface PromptStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function safeStorage(): PromptStorage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

function parse(raw: string | null): SavedPrompt[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedPrompt =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedPrompt).id === 'string' &&
        typeof (item as SavedPrompt).title === 'string' &&
        typeof (item as SavedPrompt).text === 'string',
    )
  } catch {
    return []
  }
}

export function loadSavedPrompts(
  storage: PromptStorage | null = safeStorage(),
): SavedPrompt[] {
  if (!storage) return []
  return parse(storage.getItem(SAVED_PROMPTS_KEY))
}

function persist(prompts: SavedPrompt[], storage: PromptStorage | null): void {
  if (!storage) return
  try {
    storage.setItem(SAVED_PROMPTS_KEY, JSON.stringify(prompts))
  } catch {
    // Storage full or unavailable: keep the in-memory list.
  }
}

function newId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `prompt-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`
}

export function savePrompt(
  title: string,
  text: string,
  storage: PromptStorage | null = safeStorage(),
): SavedPrompt[] {
  const prompts = loadSavedPrompts(storage)
  const trimmedTitle = title.trim()
  const trimmedText = text.trim()
  if (!trimmedTitle || !trimmedText) return prompts
  const prompt: SavedPrompt = {
    id: newId(),
    title: trimmedTitle,
    text: trimmedText,
    createdAt: new Date().toISOString(),
  }
  const next = [...prompts, prompt]
  persist(next, storage)
  return next
}

export function renamePrompt(
  id: string,
  title: string,
  storage: PromptStorage | null = safeStorage(),
): SavedPrompt[] {
  const trimmed = title.trim()
  if (!trimmed) return loadSavedPrompts(storage)
  const next = loadSavedPrompts(storage).map((prompt) =>
    prompt.id === id ? { ...prompt, title: trimmed } : prompt,
  )
  persist(next, storage)
  return next
}

export function deletePrompt(
  id: string,
  storage: PromptStorage | null = safeStorage(),
): SavedPrompt[] {
  const next = loadSavedPrompts(storage).filter((prompt) => prompt.id !== id)
  persist(next, storage)
  return next
}
