import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { loadWorkspaceSnapshot, LocalAiEngine } from '../ai'
import type { AiMessage, WorkspaceSnapshot } from '../ai'
import { aiSuggestions } from '../data/demo'
import { useData } from '../data/useData'

/**
 * AI assistant panel (Phase 3).
 * Answers are grounded in workspace data by the local demo engine:
 * every figure comes from a cited record, and questions with no
 * grounding get an honest refusal instead of invented figures.
 * No network calls, no keys, no data leaves the browser.
 */
export default function AiPanel() {
  const providers = useData()
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      role: 'assistant',
      text: 'Hello. Ask me about revenue, churn, or project health — or pick a suggestion below.',
    },
  ])
  const [input, setInput] = useState('')
  const engine = useMemo(() => new LocalAiEngine(), [])

  useEffect(() => {
    let cancelled = false
    loadWorkspaceSnapshot(providers)
      .then((snap) => {
        if (!cancelled) setSnapshot(snap)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [providers])

  async function ask(question: string) {
    const trimmed = question.trim()
    if (!trimmed || !snapshot) return
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }])
    setInput('')
    const answer = await engine.generate(trimmed, snapshot)
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: answer.text,
        citations: answer.citations,
        grounded: answer.grounded,
      },
    ])
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void ask(input)
  }

  return (
    <section
      aria-label="AI assistant"
      className="flex flex-col rounded-lg border border-line bg-surface shadow-[var(--shadow-card)]"
    >
      <header className="border-b border-line px-4 py-3">
        <h2 className="text-base font-semibold text-ink">AI Assistant</h2>
        <p className="text-xs text-ink-muted">
          Grounded in workspace data · {engine.name}
        </p>
      </header>

      <div
        aria-live="polite"
        className="flex max-h-72 flex-col gap-3 overflow-y-auto px-4 py-3"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={`max-w-[90%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
              message.role === 'user'
                ? 'self-end bg-brand-500 text-white'
                : 'self-start bg-surface-muted text-ink'
            }`}
          >
            <p className="whitespace-pre-line">{message.text}</p>
            {message.role === 'assistant' &&
            message.citations &&
            message.citations.length > 0 ? (
              <ul className="mt-2 space-y-1 border-t border-line pt-2">
                {message.citations.map((citation) => (
                  <li key={citation.id} className="text-xs text-ink-muted">
                    <span className="font-medium text-ink">Source: </span>
                    {citation.detail}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 px-4 pb-2">
        {aiSuggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => void ask(suggestion)}
            disabled={!snapshot}
            className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="flex gap-2 border-t border-line p-3">
        <label htmlFor="ai-question" className="sr-only">
          Ask the AI assistant
        </label>
        <input
          id="ai-question"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about your workspace…"
          autoComplete="off"
          disabled={!snapshot}
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!snapshot}
          className="rounded-md bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Ask
        </button>
      </form>

      <p className="border-t border-line px-4 py-2 text-xs text-ink-muted">
        <Link to="/ai-workspace" className="font-medium text-brand-700 hover:underline">
          Open the full AI workspace
        </Link>{' '}
        for saved prompts, reports, and conversation history.
      </p>
    </section>
  )
}
