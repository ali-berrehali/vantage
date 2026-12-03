/**
 * AI Workspace page (Phase 3, route /ai-workspace, alias /ai).
 *
 * Full-screen grounded assistant: conversation history with citations
 * under every answer, saved prompts (save / rename / delete / re-run,
 * persisted in localStorage), and generated reports (weekly business
 * summary, churn-risk summary) as downloadable Markdown files.
 * Answers come from the local demo engine over the workspace snapshot —
 * no network calls, no keys.
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import {
  buildChurnRiskReport,
  buildWeeklyReport,
  createDefaultAiProvider,
  deletePrompt,
  downloadMarkdown,
  loadSavedPrompts,
  loadWorkspaceSnapshot,
  renamePrompt,
  savePrompt,
  type AiMessage,
  type GeneratedReport,
  type SavedPrompt,
  type WorkspaceSnapshot,
} from '../ai'
import { Button } from '../components/ui'
import { useData } from '../data/useData'
import { useToast } from '../components/ui/useToast'
import { aiSuggestions } from '../data/demo'

interface LocationState {
  question?: string
  generateReport?: boolean
}

export default function AiWorkspacePage() {
  const providers = useData()
  const location = useLocation()
  const { toast } = useToast()
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      role: 'assistant',
      text: 'Hello. I answer from workspace data only and cite every record I use. Ask about revenue, churn, retention, the signup funnel, or project health — or generate a report below.',
      grounded: true,
      citations: [],
    },
  ])
  const [input, setInput] = useState(
    () => (location.state as LocationState | null)?.question ?? '',
  )
  const [asking, setAsking] = useState(false)
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>(() =>
    loadSavedPrompts(),
  )
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [report, setReport] = useState<GeneratedReport | null>(null)
  const [reportKind, setReportKind] = useState<'weekly' | 'churn'>('weekly')
  const engine = useMemo(() => createDefaultAiProvider(), [])
  const engineName = engine.name

  useEffect(() => {
    let cancelled = false
    loadWorkspaceSnapshot(providers)
      .then((snap) => {
        if (cancelled) return
        setSnapshot(snap)
        // Deep-link support from the command palette: a report request
        // carried in location state is applied once the data loads.
        if ((location.state as LocationState | null)?.generateReport) {
          setReport(buildWeeklyReport(snap))
          setReportKind('weekly')
        }
      })
      .catch(() => {
        if (!cancelled) setError('Could not load workspace data.')
      })
    return () => {
      cancelled = true
    }
    // Location state is read once, when the page first loads its data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providers])

  async function ask(question: string) {
    const trimmed = question.trim()
    if (!trimmed || !snapshot || asking) return
    setAsking(true)
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }])
    setInput('')
    try {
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
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'The AI engine is not available right now. Check the remote engine configuration in docs/AI_WORKSPACE.md.',
          citations: [],
          grounded: false,
        },
      ])
    } finally {
      setAsking(false)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void ask(input)
  }

  function handleSavePrompt() {
    const trimmed = input.trim()
    if (!trimmed) return
    const title = trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed
    setSavedPrompts(savePrompt(title, trimmed))
    toast('Prompt saved', { tone: 'success' })
  }

  function handleGenerateReport(kind: 'weekly' | 'churn') {
    if (!snapshot) return
    setReportKind(kind)
    setReport(
      kind === 'weekly'
        ? buildWeeklyReport(snapshot)
        : buildChurnRiskReport(snapshot),
    )
  }

  function handleDownloadReport() {
    if (!report) return
    if (downloadMarkdown(report)) {
      toast(`Downloaded ${report.filename}`, { tone: 'success' })
    } else {
      toast('Download is not available in this browser.', { tone: 'error' })
    }
  }

  if (error) {
    return (
      <div role="alert" className="py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-muted">{error}</p>
      </div>
    )
  }

  if (!snapshot) {
    return (
      <p aria-busy="true" className="py-16 text-center text-sm text-ink-muted">
        Loading AI workspace…
      </p>
    )
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">AI Workspace</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Grounded answers from workspace data · Engine: {engineName} · No
          data leaves the browser with the local engine.
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-3">
        <section
          aria-label="AI assistant conversation"
          className="flex flex-col rounded-lg border border-line bg-surface shadow-[var(--shadow-card)] xl:col-span-2"
        >
          <div
            aria-live="polite"
            className="flex min-h-72 flex-col gap-3 px-4 py-4"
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
                  <div className="mt-2 border-t border-line pt-2">
                    <p className="text-xs font-semibold text-ink">Sources</p>
                    <ul className="mt-1 space-y-1">
                      {message.citations.map((citation) => (
                        <li key={citation.id} className="text-xs text-ink-muted">
                          {citation.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {message.role === 'assistant' && message.grounded === false ? (
                  <p className="mt-2 text-xs font-medium text-warning-text">
                    Not grounded in workspace data — no figures invented.
                  </p>
                ) : null}
              </div>
            ))}
            {asking ? (
              <p aria-busy="true" className="self-start text-sm text-ink-muted">
                Thinking…
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {aiSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => void ask(suggestion)}
                disabled={asking}
                className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted hover:border-brand-300 hover:text-brand-700 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-line p-3">
            <label htmlFor="ai-workspace-question" className="sr-only">
              Ask the AI assistant
            </label>
            <input
              id="ai-workspace-question"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about revenue, churn, retention, or the funnel…"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
            />
            <Button type="submit" loading={asking} disabled={!input.trim()}>
              Ask
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleSavePrompt}
              disabled={!input.trim()}
            >
              Save prompt
            </Button>
          </form>
        </section>

        <section
          aria-label="Saved prompts"
          className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
        >
          <h2 className="text-base font-semibold text-ink">Saved prompts</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Stored in this browser only. Re-run, rename, or delete them.
          </p>
          {savedPrompts.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              No saved prompts yet. Type a question above and choose “Save
              prompt”.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {savedPrompts.map((prompt) => (
                <li key={prompt.id} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
                  {renamingId === prompt.id ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        setSavedPrompts(renamePrompt(prompt.id, renameValue))
                        setRenamingId(null)
                      }}
                      className="flex gap-2"
                    >
                      <label htmlFor={`rename-${prompt.id}`} className="sr-only">
                        Rename prompt
                      </label>
                      <input
                        id={`rename-${prompt.id}`}
                        type="text"
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        className="min-w-0 flex-1 rounded-md border border-line bg-surface px-2 py-1 text-sm text-ink"
                      />
                      <Button type="submit" size="sm" disabled={!renameValue.trim()}>
                        Save
                      </Button>
                    </form>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-ink">{prompt.title}</p>
                      <p className="mt-1 text-xs text-ink-muted">{prompt.text}</p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void ask(prompt.text)}
                        >
                          Run
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRenamingId(prompt.id)
                            setRenameValue(prompt.title)
                          }}
                        >
                          Rename
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSavedPrompts(deletePrompt(prompt.id))}
                        >
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section
        aria-label="Generated reports"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Generated reports</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Computed from workspace data by the local AI engine. Download as a
          Markdown file.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant={reportKind === 'weekly' && report ? 'primary' : 'secondary'}
            onClick={() => handleGenerateReport('weekly')}
          >
            Generate weekly business summary
          </Button>
          <Button
            variant={reportKind === 'churn' && report ? 'primary' : 'secondary'}
            onClick={() => handleGenerateReport('churn')}
          >
            Generate churn-risk summary
          </Button>
          {report ? (
            <Button variant="secondary" onClick={handleDownloadReport}>
              Download {report.filename}
            </Button>
          ) : null}
        </div>
        {report ? (
          <article aria-label={report.title} className="mt-4">
            <h3 className="text-sm font-semibold text-ink">{report.title}</h3>
            <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded-md bg-surface-muted p-4 text-sm text-ink">
              {report.markdown}
            </pre>
          </article>
        ) : null}
      </section>
    </div>
  )
}
