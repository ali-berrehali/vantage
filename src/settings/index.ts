/**
 * Settings & billing layer public surface (Phase 4).
 *
 * Pure settings logic: the plan catalogue, the supported currencies
 * and time zones, workspace-settings validation, plan usage, and the
 * admin-only plan-change rule.
 */

export {
  buildPlanSwitchPatch,
  canChangePlan,
  computePlanUsage,
  findPlan,
  formatMonthlyPrice,
  formatRenewalDate,
  isKnownPlan,
  MAX_WORKSPACE_NAME_LENGTH,
  PLANS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_TIMEZONES,
  timezoneLabel,
  validateWorkspaceSettings,
  type Plan,
  type PlanUsage,
  type SettingsValidation,
} from './settings'
