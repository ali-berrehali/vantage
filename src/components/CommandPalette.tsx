/**
 * Command palette (Phase 3): Cmd/Ctrl+K from anywhere in the app.
 *
 * Searches pages, AI actions, and workspace records (projects, KPIs)
 * in one list. Fully keyboard navigable: ArrowUp/ArrowDown move,
 * Enter runs the highlighted item, Escape closes. The list is a
 * listbox with aria-activedescendant; the input keeps focus.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loadWorkspaceSnapshot } from '../ai/context'
import type { WorkspaceSnapshot } from '../ai/types'
import { useData } from '../data/useData'
import { buildPaletteItems, filterPaletteItems, type PaletteItem } from './paletteItems'

export type { PaletteItem } from './paletteItems'

export interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  /** Test/embedding hook: called instead of navigating when provided. */
  onNavigate?: (to: string) => void
  onAskAi?: (question: string) => void
  onGenerateReport?: () => void
}

const GROUPS: PaletteItem['group'][] = ['Pages', 'AI actions', 'Projects', 'Metrics']

export default function CommandPalette({
  open,
  onClose,
  onNavigate,
  onAskAi,
  onGenerateReport,
}: CommandPaletteProps) {
  const navigate = useNavigate()
  const providers = useData()
  const [query, setQuery] = useState('')
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    loadWorkspaceSnapshot(providers)
      .then((snap) => {
        if (!cancelled) setSnapshot(snap)
      })
      .catch(() => {
        if (!cancelled) setSnapshot({ kpis: [], revenue: [], projects: [] })
      })
    return () => {
      cancelled = true
    }
  }, [open, providers])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open ])

  const items = useMemo(() => {
    if (!snapshot) return []
    return buildPaletteItems(
      snapshot,
      (question) => {
        onClose()
        if (onAskAi) onAskAi(question)
        else navigate('/ai-workspace', { state: { question } })
      },
      () => {
        onClose()
        if (onGenerateReport) onGenerateReport()
        else navigate('/ai-workspace', { state: { generateReport: true } })
      },
    )
  }, [snapshot, navigate, onClose, onAskAi, onGenerateReport])

  const filtered = useMemo(() => filterPaletteItems(query, items), [query, items])

  useEffect(() => {
    const active = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    )
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  if (!open) return null

  function run(item: PaletteItem) {
    item.run((to) => {
      onClose()
      if (onNavigate) onNavigate(to)
      else navigate(to)
    })
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const item = filtered[activeIndex]
      if (item) run(item)
    }
  }

  const activeId = filtered[activeIndex] ? `palette-option-${filtered[activeIndex].id}` : undefined

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-24"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-ink/50" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative w-full max-w-xl overflow-hidden rounded-lg border border-line bg-surface shadow-[var(--shadow-pop)]"
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <label htmlFor="command-palette-input" className="sr-only">
            Search pages, actions, and workspace records
          </label>
          <input
            ref={inputRef}
            id="command-palette-input"
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search pages, actions, projects…"
            autoComplete="off"
            role="combobox"
            aria-expanded={filtered.length > 0}
            aria-controls="command-palette-list"
            aria-activedescendant={activeId}
            className="min-w-0 flex-1 bg-surface text-sm text-ink placeholder:text-ink-faint focus:outline-none"
          />
          <kbd className="rounded border border-line bg-surface-muted px-1.5 py-0.5 text-xs text-ink-muted">
            Esc
          </kbd>
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-6 text-sm text-ink-muted">
            No results for “{query}”. Try a page name, an action, or a project.
          </p>
        ) : (
          <div
            ref={listRef}
            id="command-palette-list"
            role="listbox"
            aria-label="Commands and records"
            className="max-h-80 overflow-y-auto py-2"
          >
            {GROUPS.map((group) => {
              const groupItems = filtered.filter((item) => item.group === group)
              if (groupItems.length === 0) return null
              return (
                <div key={group} role="group" aria-label={group}>
                  <p aria-hidden="true" className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-ink-faint">
                    {group}
                  </p>
                  {groupItems.map((item) => {
                    const index = filtered.indexOf(item)
                    const active = index === activeIndex
                    return (
                      <div
                        key={item.id}
                        id={`palette-option-${item.id}`}
                        data-index={index}
                        role="option"
                        aria-selected={active}
                        onMouseDown={(event) => {
                          event.preventDefault()
                          run(item)
                        }}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`cursor-pointer px-4 py-2 ${active ? 'bg-brand-50' : ''}`}
                      >
                        <span className="block text-sm font-medium text-ink">{item.title}</span>
                        <span className="block text-xs text-ink-muted">{item.hint}</span>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        )}
        <p className="border-t border-line px-4 py-2 text-xs text-ink-faint">
          Arrow keys to move, Enter to run, Escape to close.
        </p>
      </div>
    </div>
  )
}
