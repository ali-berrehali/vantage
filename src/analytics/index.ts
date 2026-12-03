/**
 * Analytics layer public surface (Phase 4).
 *
 * Pure computations over the demo dataset, CSV exports built from the
 * same data the charts show, and scheduled-digest settings stored in
 * localStorage (demo/stub — no email is ever sent).
 */

export {
  averageRetention,
  computeCohortRetention,
  computeFunnelRates,
  computeRevenueSummary,
  overallFunnelConversion,
  type CohortRetentionRow,
  type FunnelStageRate,
  type RevenueSummary,
} from './analytics'
export {
  buildCohortCsv,
  buildFunnelCsv,
  buildRevenueCsv,
  downloadCsv,
  escapeCsvCell,
  toCsv,
  type CsvExport,
} from './csv'
export {
  DEFAULT_DIGEST_SETTINGS,
  DIGEST_FREQUENCIES,
  DIGEST_SETTINGS_KEY,
  isValidEmail,
  loadDigestSettings,
  parseRecipients,
  saveDigestSettings,
  type DigestFrequency,
  type DigestSettings,
  type DigestStorage,
  type SaveDigestResult,
} from './digest'
