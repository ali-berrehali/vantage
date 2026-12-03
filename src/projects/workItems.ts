/**
 * Work-item board logic (Phase 4, projects).
 *
 * Pure helpers for the kanban board: the column order and the
 * previous/next-column move used by both the keyboard move buttons
 * and the drag-and-drop handlers. No I/O, no invented data.
 */

import type { WorkItemStatus } from '../data/demo'

/** Board columns, left to right. */
export const WORK_ITEM_COLUMNS: { status: WorkItemStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'doing', label: 'Doing' },
  { status: 'done', label: 'Done' },
]

export const WORK_ITEM_STATUS_LABELS: Record<WorkItemStatus, string> = {
  todo: 'To do',
  doing: 'Doing',
  done: 'Done',
}

/** The column after `status`, or null when already in the last column. */
export function nextStatus(status: WorkItemStatus): WorkItemStatus | null {
  const index = WORK_ITEM_COLUMNS.findIndex((c) => c.status === status)
  if (index === -1 || index === WORK_ITEM_COLUMNS.length - 1) return null
  return WORK_ITEM_COLUMNS[index + 1].status
}

/** The column before `status`, or null when already in the first column. */
export function previousStatus(status: WorkItemStatus): WorkItemStatus | null {
  const index = WORK_ITEM_COLUMNS.findIndex((c) => c.status === status)
  if (index <= 0) return null
  return WORK_ITEM_COLUMNS[index - 1].status
}

/**
 * Move one step in `direction` from `status`. Returns the target
 * status, or null when there is no column in that direction.
 */
export function moveStatus(
  status: WorkItemStatus,
  direction: 'next' | 'previous',
): WorkItemStatus | null {
  return direction === 'next' ? nextStatus(status) : previousStatus(status)
}
