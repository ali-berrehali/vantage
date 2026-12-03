/**
 * AI layer public surface (Phase 3).
 *
 * Views import from here. The default engine is the local demo engine
 * (offline, grounded in workspace data). Swap `createDefaultAiProvider`
 * to return a configured RemoteAiEngine to use a remote model.
 */

import { LocalAiEngine } from './localEngine'
import { RemoteAiEngine } from './remoteEngine'
import type { AiProvider } from './types'

export { LocalAiEngine } from './localEngine'
export { RemoteAiEngine } from './remoteEngine'
export { loadWorkspaceSnapshot } from './context'
export { computeInsights, type AttentionInsight, type InsightSeverity } from './insights'
export {
  buildChurnRiskReport,
  buildWeeklyReport,
  downloadMarkdown,
  type GeneratedReport,
} from './reports'
export {
  deletePrompt,
  loadSavedPrompts,
  renamePrompt,
  savePrompt,
  SAVED_PROMPTS_KEY,
  type PromptStorage,
  type SavedPrompt,
} from './savedPrompts'
export {
  AiProviderNotConfiguredError,
  type AiAnswer,
  type AiCitation,
  type AiMessage,
  type AiProvider as AiProviderType,
  type WorkspaceSnapshot,
} from './types'

export function createDefaultAiProvider(): AiProvider {
  const remote = new RemoteAiEngine()
  return remote.isConfigured ? remote : new LocalAiEngine()
}
