import { useMemo, useState, type ReactNode } from 'react'

export interface TableColumn<T> {
  /** Stable key for the column (also used as the React key). */
  key: string
  /** Header label shown in the <th>. */
  header: string
  /** Cell content for a row; defaults to String(row[key]). */
  render?: (row: T) => ReactNode
  /** Allow the column header to sort the rows. */
  sortable?: boolean
  /** Value used for sorting when sortable; defaults to String(row[key]). */
  sortValue?: (row: T) => string | number
}

export interface TableProps<T> {
  /** Accessible name for the table; rendered as <caption>. */
  caption: string
  columns: TableColumn<T>[]
  rows: T[]
  /** Stable row identity; defaults to the row index. */
  rowKey?: (row: T, index: number) => string
  /** Shown when rows is empty. */
  emptyMessage?: string
}

type SortDirection = 'asc' | 'desc'

/**
 * Generic data table. Semantic <table> with scope="col", an always-present
 * caption, and sortable headers: sortable columns render a real <button>
 * with aria-sort on the <th> and an audible direction label.
 */
export function Table<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyMessage = 'No rows to show.',
}: TableProps<T>) {
  const [sort, setSort] = useState<{
    key: string
    direction: SortDirection
  } | null>(null)

  const sortedRows = useMemo(() => {
    if (!sort) return rows
    const column = columns.find((c) => c.key === sort.key)
    if (!column) return rows
    const valueOf = (row: T): string | number => {
      if (column.sortValue) return column.sortValue(row)
      const raw = (row as Record<string, unknown>)[column.key]
      return typeof raw === 'number' ? raw : String(raw ?? '')
    }
    const factor = sort.direction === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const va = valueOf(a)
      const vb = valueOf(b)
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * factor
      }
      return String(va).localeCompare(String(vb)) * factor
    })
  }, [rows, sort, columns])

  function toggleSort(column: TableColumn<T>) {
    if (!column.sortable) return
    setSort((prev) => {
      if (prev?.key !== column.key) return { key: column.key, direction: 'asc' }
      if (prev.direction === 'asc') return { key: column.key, direction: 'desc' }
      return null
    })
  }

  function cellContent(column: TableColumn<T>, row: T): ReactNode {
    if (column.render) return column.render(row)
    const raw = (row as Record<string, unknown>)[column.key]
    return raw == null ? '' : String(raw)
  }

  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-line text-xs text-ink-muted">
          {columns.map((column) => {
            const isSorted = sort?.key === column.key
            return (
              <th
                key={column.key}
                scope="col"
                aria-sort={
                  column.sortable
                    ? isSorted
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                    : undefined
                }
                className="px-5 py-3 font-medium"
              >
                {column.sortable ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(column)}
                    aria-label={`Sort by ${column.header}${
                      isSorted
                        ? sort.direction === 'asc'
                          ? ', currently ascending'
                          : ', currently descending'
                        : ''
                    }`}
                    className="inline-flex items-center gap-1 rounded-sm font-medium text-ink-muted hover:text-ink"
                  >
                    {column.header}
                    <span aria-hidden="true">
                      {isSorted ? (sort.direction === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {sortedRows.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="px-5 py-6 text-center text-ink-muted">
              {emptyMessage}
            </td>
          </tr>
        ) : (
          sortedRows.map((row, index) => (
            <tr
              key={rowKey ? rowKey(row, index) : index}
              className="border-b border-line last:border-0"
            >
              {columns.map((column) => (
                <td key={column.key} className="px-5 py-3 text-ink">
                  {cellContent(column, row)}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}
