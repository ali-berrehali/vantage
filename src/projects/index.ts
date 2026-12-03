/**
 * Projects layer public surface (Phase 4).
 *
 * Pure board/cycle/module logic over the demo dataset, plus the
 * burndown chart data. The page (`src/pages/ProjectsPage.tsx`) reads
 * work items and cycles through the data providers and renders these
 * computations — it never recomputes them inline.
 */

export {
  buildBurndown,
  cycleStatus,
  todayIso,
  type Burndown,
  type BurndownPoint,
  type CycleStatus,
} from './burndown'
export {
  computeModuleRollups,
  type ModuleRollup,
} from './modules'
export {
  moveStatus,
  nextStatus,
  previousStatus,
  WORK_ITEM_COLUMNS,
  WORK_ITEM_STATUS_LABELS,
} from './workItems'
