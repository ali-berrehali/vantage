/**
 * Module progress roll-ups (Phase 4, projects).
 *
 * Pure functions: one roll-up per project, counting its work items.
 * The percentage is the share of the project's items that are done;
 * a project with no work items is 0% with a total of 0 (never NaN).
 */

import type { Project, WorkItem } from '../data/demo'

export interface ModuleRollup {
  project: Project
  /** Total work items on the project. */
  total: number
  /** Work items in the Done column. */
  done: number
  /** Work items in the Doing column. */
  doing: number
  /** Work items in the To do column. */
  todo: number
  /** Share of items done, 0–100. */
  percentComplete: number
}

export function computeModuleRollups(
  projects: Project[],
  items: WorkItem[],
): ModuleRollup[] {
  return projects.map((project) => {
    const projectItems = items.filter((item) => item.projectId === project.id)
    const total = projectItems.length
    const done = projectItems.filter((item) => item.status === 'done').length
    const doing = projectItems.filter((item) => item.status === 'doing').length
    const todo = projectItems.filter((item) => item.status === 'todo').length
    return {
      project,
      total,
      done,
      doing,
      todo,
      percentComplete: total === 0 ? 0 : Math.round((done / total) * 100),
    }
  })
}
