/**
 * Remote AI engine (Phase 3, pluggable).
 *
 * Implements the same AiProvider interface as the local engine, but
 * delegates to a remote model over HTTP. It is inert until configured:
 * without an API key it throws AiProviderNotConfiguredError instead of
 * silently falling back or inventing answers.
 *
 * Configuration (never committed — `.env` is git-ignored; see
 * `docs/AI_WORKSPACE.md` and `.env.example`):
 *
 *   VITE_AI_API_KEY   API key for the remote provider (required)
 *   VITE_AI_API_URL   Chat-completions endpoint (optional)
 *   VITE_AI_MODEL     Model name (optional, default below)
 *
 * No real key is stored anywhere in this repository.
 */

import type { AiAnswer, AiProvider, WorkspaceSnapshot } from './types'
import { AiProviderNotConfiguredError } from './types'

export const DEFAULT_REMOTE_API_URL =
  'https://api.example.com/v1/chat/completions'
export const DEFAULT_REMOTE_MODEL = 'vantage-remote-1'

export interface RemoteAiEngineOptions {
  apiKey?: string
  apiUrl?: string
  model?: string
  fetchImpl?: typeof fetch
}

export class RemoteAiEngine implements AiProvider {
  readonly name = 'Remote engine'
  private readonly apiKey: string | undefined
  private readonly apiUrl: string
  private readonly model: string
  private readonly fetchImpl: typeof fetch

  constructor(options: RemoteAiEngineOptions = {}) {
    this.apiKey =
      options.apiKey ?? import.meta.env.VITE_AI_API_KEY ?? undefined
    this.apiUrl =
      options.apiUrl ?? import.meta.env.VITE_AI_API_URL ?? DEFAULT_REMOTE_API_URL
    this.model =
      options.model ?? import.meta.env.VITE_AI_MODEL ?? DEFAULT_REMOTE_MODEL
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  get isConfigured(): boolean {
    return Boolean(this.apiKey)
  }

  async generate(
    question: string,
    snapshot: WorkspaceSnapshot,
  ): Promise<AiAnswer> {
    if (!this.apiKey) {
      throw new AiProviderNotConfiguredError(
        'Remote AI engine is not configured: set VITE_AI_API_KEY in a ' +
          'local .env file (never committed). The local demo engine is ' +
          'used until then.',
      )
    }
    const context = snapshot.projects
      .map(
        (p) =>
          `${p.name}: ${p.progress}% complete, ${p.health}, ${p.status}, owner ${p.owner}`,
      )
      .join('\n')
    const response = await this.fetchImpl(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'Answer only from the workspace context below. Cite the ' +
              'records you use. If the context does not cover the ' +
              'question, say so instead of inventing figures.\n' +
              context,
          },
          { role: 'user', content: question },
        ],
      }),
    })
    if (!response.ok) {
      throw new Error(
        `Remote AI request failed with status ${response.status}.`,
      )
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const text = data.choices?.[0]?.message?.content?.trim() ?? ''
    if (!text) throw new Error('Remote AI returned an empty answer.')
    // The remote model cites records by name in its text; structured
    // citations are the local engine's job. Keep the contract honest:
    // a remote answer is grounded only if it names workspace records.
    const citations = snapshot.projects
      .filter((p) => text.includes(p.name))
      .map((p) => ({
        id: p.id,
        kind: 'project' as const,
        label: p.name,
        detail: `${p.name}: ${p.progress}% complete, ${p.health}, ${p.status}`,
      }))
    return { text, citations, grounded: citations.length > 0 }
  }
}
