/**
 * Scheduled analytics digest settings (Phase 4).
 *
 * The user picks a digest frequency and recipient email addresses.
 * Settings are stored in localStorage only — this is a demo/stub:
 * NO email is ever sent from this app. A real backend would read
 * these settings and send the digest; until then the page says so
 * plainly next to the form (same honesty as the billing stub).
 */

export type DigestFrequency = 'daily' | 'weekly' | 'monthly'

export const DIGEST_FREQUENCIES: DigestFrequency[] = ['daily', 'weekly', 'monthly']

export interface DigestSettings {
  frequency: DigestFrequency
  recipients: string[]
}

export const DIGEST_SETTINGS_KEY = 'vantage-analytics-digest-v1'

/** Minimal storage surface used here (localStorage-compatible). */
export interface DigestStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const DEFAULT_DIGEST_SETTINGS: DigestSettings = {
  frequency: 'weekly',
  recipients: [],
}

function safeStorage(): DigestStorage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

function isFrequency(value: unknown): value is DigestFrequency {
  return (
    typeof value === 'string' &&
    (DIGEST_FREQUENCIES as string[]).includes(value)
  )
}

function parse(raw: string | null): DigestSettings {
  if (!raw) return { ...DEFAULT_DIGEST_SETTINGS, recipients: [] }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_DIGEST_SETTINGS, recipients: [] }
    }
    const { frequency, recipients } = parsed as Partial<DigestSettings>
    return {
      frequency: isFrequency(frequency) ? frequency : DEFAULT_DIGEST_SETTINGS.frequency,
      recipients: Array.isArray(recipients)
        ? recipients.filter((r): r is string => typeof r === 'string')
        : [],
    }
  } catch {
    return { ...DEFAULT_DIGEST_SETTINGS, recipients: [] }
  }
}

export function loadDigestSettings(
  storage: DigestStorage | null = safeStorage(),
): DigestSettings {
  if (!storage) return { ...DEFAULT_DIGEST_SETTINGS, recipients: [] }
  return parse(storage.getItem(DIGEST_SETTINGS_KEY))
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value)
}

/** Split a comma-separated recipient field into trimmed addresses. */
export function parseRecipients(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
}

export interface SaveDigestResult {
  ok: boolean
  /** Human-readable validation error, when `ok` is false. */
  error?: string
  settings: DigestSettings
}

/**
 * Validate and persist digest settings. A digest needs at least one
 * valid recipient address; invalid settings are rejected and the
 * stored settings are left untouched.
 */
export function saveDigestSettings(
  settings: DigestSettings,
  storage: DigestStorage | null = safeStorage(),
): SaveDigestResult {
  const current = loadDigestSettings(storage)
  if (!isFrequency(settings.frequency)) {
    return { ok: false, error: 'Choose a digest frequency: daily, weekly, or monthly.', settings: current }
  }
  if (settings.recipients.length === 0) {
    return { ok: false, error: 'Add at least one recipient email address.', settings: current }
  }
  const invalid = settings.recipients.find((r) => !isValidEmail(r))
  if (invalid) {
    return { ok: false, error: `"${invalid}" is not a valid email address.`, settings: current }
  }
  const next: DigestSettings = {
    frequency: settings.frequency,
    recipients: [...settings.recipients],
  }
  if (storage) {
    try {
      storage.setItem(DIGEST_SETTINGS_KEY, JSON.stringify(next))
    } catch {
      // Storage full or unavailable: report the in-memory settings.
    }
  }
  return { ok: true, settings: next }
}
