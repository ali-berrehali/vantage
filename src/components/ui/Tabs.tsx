import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export interface TabItem {
  /** Stable id for the tab (used in aria-controls / element ids). */
  id: string
  label: string
  content: ReactNode
  /** Disable the tab; disabled tabs are skipped by arrow-key navigation. */
  disabled?: boolean
}

export interface TabsProps {
  tabs: TabItem[]
  /** Accessible name for the tab list. */
  label?: string
  /** Id of the initially selected tab; defaults to the first enabled tab. */
  defaultSelectedId?: string
}

/**
 * Tabs with the WAI-ARIA tabs pattern: role="tablist"/"tab"/"tabpanel",
 * roving tabindex, ArrowLeft/ArrowRight/Home/End navigation, and automatic
 * activation on arrow keys. Disabled tabs are skipped.
 */
export function Tabs({ tabs, label = 'Tabs', defaultSelectedId }: TabsProps) {
  const baseId = useId()
  const firstEnabled = tabs.find((t) => !t.disabled)
  const [selectedId, setSelectedId] = useState(
    defaultSelectedId ?? firstEnabled?.id ?? tabs[0]?.id,
  )
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const selectedIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === selectedId),
  )
  const selected = tabs[selectedIndex] ?? tabs[0]

  function focusTab(index: number) {
    const tab = tabRefs.current[index]
    tab?.focus()
  }

  function moveSelection(fromIndex: number, step: number) {
    const count = tabs.length
    for (let i = 1; i <= count; i += 1) {
      const next = (fromIndex + step * i + count) % count
      if (!tabs[next].disabled) {
        setSelectedId(tabs[next].id)
        focusTab(next)
        return
      }
    }
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveSelection(index, 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveSelection(index, -1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      const first = tabs.findIndex((t) => !t.disabled)
      if (first >= 0) {
        setSelectedId(tabs[first].id)
        focusTab(first)
      }
    } else if (event.key === 'End') {
      event.preventDefault()
      for (let i = tabs.length - 1; i >= 0; i -= 1) {
        if (!tabs[i].disabled) {
          setSelectedId(tabs[i].id)
          focusTab(i)
          return
        }
      }
    }
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 border-b border-line">
        {tabs.map((tab, index) => {
          const isSelected = tab.id === selected?.id
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => setSelectedId(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`-mb-px rounded-t-md border-b-2 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:text-ink-faint ${
                isSelected
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {selected ? (
        <div
          key={selected.id}
          role="tabpanel"
          id={`${baseId}-panel-${selected.id}`}
          aria-labelledby={`${baseId}-tab-${selected.id}`}
          tabIndex={0}
          className="py-4"
        >
          {selected.content}
        </div>
      ) : null}
    </div>
  )
}
