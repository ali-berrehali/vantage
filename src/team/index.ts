/**
 * Team layer public surface (Phase 4).
 *
 * Pure team logic: roles & permissions matrix, invite validation,
 * activity-log entry builders, and display helpers.
 */

export {
  avatarInitials,
  buildInviteEntry,
  buildRoleChangeEntry,
  canChangeRole,
  canInvite,
  countMembersByRole,
  isValidEmail,
  ROLE_PERMISSIONS,
  todayIso,
  validateInvite,
  type InviteValidation,
  type PermissionRow,
} from './team'
