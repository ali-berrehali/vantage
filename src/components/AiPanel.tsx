import { useState, type FormEvent } from 'react'
import { aiSuggestions } from '../data/demo'

interface Message {
  role: 'user' | 'assistant'
  text: string
}

const CANNED_REPLY =
  'Demo assistant (Phase 1): answers are canned in this slice. ' +
  'Phase 3 wires a provider-agnostic AI layer with real model calls, ' +
  'conversation history, and grounded answers from workspace data.'

/**
 * AI assistant panel (Phase 1 slice).
 * Local-only demo: questions are echoed back with a canned reply.
 * No network calls, no keys, no data leaves the browser.
 */
export default function AiPanel() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Hello. Ask me about revenue, churn, or project health — or pick a suggestion below.',
    },
  ])
  const [input, setInput] = useState('')

  function ask(question: string) {
    const trimmed = question.trim()
    if (!trimmed) return
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: trimmed },
      { role: 'assistant', text: CANNED_REPLY },
    ])
    setInput('')
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    ask(input)
  }

  return (
    <section
      aria-label="AI assistant"
      className="flex flex-col rounded-lg border border-line bg-surface shadow-[var(--shadow-card)]"
    >
      <header className="border-b border-line px-4 py-3">
        <h2 className="text-base font-semibold text-ink">AI Assistant</h2>
        <p className="text-xs text-ink-muted">
          Grounded in workspace data from Phase 3 onwards.
        </p>
      </header>

      <div
        aria-live="polite"
        className="flex max-h-72 flex-col gap-3 overflow-y-auto px-4 py-3"
      >
        {messages.map((message, index) => (
          <p
            key={index}
            className={`max-w-[90%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
              message.role === 'user'
                ? 'self-end bg-brand-500 text-white'
                : 'self-start bg-surface-muted text-ink'
            }`}
          >
            {message.text}
          </p>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 px-4 pb-2">
        {aiSuggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => ask(suggestion)}
            className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted hover:border-brand-300 hover:text-brand-700"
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
          className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
        />
        <button
          type="submit"
          className="rounded-md bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Ask
        </button>
      </form>
    </section>
  )
}
