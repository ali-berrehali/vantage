/**
 * AI layer types (Phase 3).
 *
 * Provider-agnostic: views talk to an AiProvider, never to a concrete
 * model or HTTP client. The local demo engine answers from workspace
 * data only; the remote engine (remoteEngine.ts) is a pluggable
 * replacement behind an environment key.
 */

import type { Cohort, Cycle, FunnelStage, Invite, Kpi, Member, Project, RevenuePoint, Subscription, WorkItem, WorkspaceSettings } from '../data/demo'

/** One workspace record an answer is grounded in. */
export interface AiCitation {
  id: string
  kind: 'kpi' | 'revenue' | 'project' | 'cohort' | 'funnel' | 'work-item' | 'cycle' | 'member' | 'invite' | 'settings' | 'subscription'
  /** Short label shown with the answer, e.g. a project name. */
  label: string
  /** The exact figure or fact the answer uses. */
  detail: string
}

export interface AiAnswer {
  /** Answer text. Never contains figures that are not in `citations`. */
  text: string
  /** Workspace records the answer is grounded in (empty on refusal). */
  citations: AiCitation[]
  /**
   * True when the answer is grounded in workspace data (or is a
   * capability greeting that claims no figures). False when the
   * assistant had no grounding and refused to invent an answer.
   */
  grounded: boolean
}

export interface AiMessage {
  role: 'user' | 'assistant'
  text: string
  citations?: AiCitation[]
  grounded?: boolean
}

/** Everything the local engine may cite: a snapshot of workspace data. */
export interface WorkspaceSnapshot {
  kpis: Kpi[]
  revenue: RevenuePoint[]
  projects: Project[]
  /** Monthly signup cohorts (Phase 4 analytics); absent on old snapshots. */
  cohorts?: Cohort[]
  /** Signup → trial → paid funnel stages (Phase 4 analytics). */
  funnel?: FunnelStage[]
  /** Work items on the project boards (Phase 4 projects). */
  workItems?: WorkItem[]
  /** Time-boxed cycles (Phase 4 projects). */
  cycles?: Cycle[]
  /** Workspace members (Phase 4 team). */
  members?: Member[]
  /** Workspace invites (Phase 4 team). */
  invites?: Invite[]
  /** Workspace settings (Phase 4 settings & billing). */
  settings?: WorkspaceSettings
  /** The workspace subscription (Phase 4 settings & billing). */
  subscription?: Subscription
}

export interface AiProvider {
  /** Human-readable engine name, shown in the workspace UI. */
  readonly name: string
  /** Answer `question` using `snapshot` as the only source of facts. */
  generate(question: string, snapshot: WorkspaceSnapshot): Promise<AiAnswer>
}

/** Thrown by the remote engine until an API key is configured. */
export class AiProviderNotConfiguredError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AiProviderNotConfiguredError'
  }
}
