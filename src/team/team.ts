/**
 * Team layer public surface (Phase 4).
 *
 * Pure team logic over the demo dataset: the roles & permissions
 * matrix (which mirrors the actual route guards in `src/App.tsx` and
 * the admin-only controls on the Team page — it never invents a
 * permission), invite validation, and activity-log entry builders.
 * The page (`src/pages/TeamPage.tsx`) reads members, invites, and
 * activity through the data providers and renders these rules — it
 * never re-implements them inline.
 */

import type { Role } from '../auth/demoUsers'
import type { ActivityLogEntry, Invite, Member } from '../data/demo'

/* ------------------------------------------------------------------ */
/* Roles & permissions matrix                                          */
/* ------------------------------------------------------------------ */

export interface PermissionRow {
  /** What the capability is, in plain language. */
  capability: string
  admin: boolean
  member: boolean
  viewer: boolean
  /** Where the rule is actually enforced in the app. */
  enforcedBy: string
}

/**
 * Which roles can do what. Every row is grounded in a real guard:
 * viewing pages is RequireAuth only, Settings is RequireRole
 * ['admin', 'member'] in `src/App.tsx`, changing the billing plan is
 * an admin-only control on the Settings page, and changing roles /
 * inviting are admin-only controls on the Team page. Kanban moves
 * have no role check anywhere in the app, so every signed-in role
 * can do them.
 */
export const ROLE_PERMISSIONS: PermissionRow[] = [
  {
    capability: 'View the dashboard, analytics, projects, and team',
    admin: true,
    member: true,
    viewer: true,
    enforcedBy: 'RequireAuth on every workspace route (src/App.tsx)',
  },
  {
    capability: 'Use the AI workspace',
    admin: true,
    member: true,
    viewer: true,
    enforcedBy: 'RequireAuth on /ai-workspace (src/App.tsx)',
  },
  {
    capability: 'Move work items on the kanban board',
    admin: true,
    member: true,
    viewer: true,
    enforcedBy: 'No role check — any signed-in user (src/pages/ProjectsPage.tsx)',
  },
  {
    capability: 'View the team members and the activity log',
    admin: true,
    member: true,
    viewer: true,
    enforcedBy: 'RequireAuth on /team (src/App.tsx)',
  },
  {
    capability: 'Open Settings',
    admin: true,
    member: true,
    viewer: false,
    enforcedBy: "RequireRole ['admin', 'member'] on /settings (src/App.tsx)",
  },
  {
    capability: 'Change the billing plan',
    admin: true,
    member: false,
    viewer: false,
    enforcedBy: 'Admin-only plan buttons on the Settings page (src/pages/SettingsPage.tsx)',
  },
  {
    capability: 'Change a member’s role',
    admin: true,
    member: false,
    viewer: false,
    enforcedBy: 'Admin-only controls on the Team page (src/pages/TeamPage.tsx)',
  },
  {
    capability: 'Invite a member',
    admin: true,
    member: false,
    viewer: false,
    enforcedBy: 'Admin-only invite form on the Team page (src/pages/TeamPage.tsx)',
  },
]

/** True when `role` may change another member's role (admins only). */
export function canChangeRole(role: Role | null | undefined): boolean {
  return role === 'admin'
}

/** True when `role` may send a workspace invite (admins only). */
export function canInvite(role: Role | null | undefined): boolean {
  return role === 'admin'
}

/* ------------------------------------------------------------------ */
/* Invite validation                                                   */
/* ------------------------------------------------------------------ */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value)
}

export type InviteValidation = { ok: true } | { ok: false; error: string }

/**
 * Validate an invite email against the current members and invites.
 * Rejects blank addresses, malformed addresses, addresses that
 * already belong to a member, and addresses with a pending invite.
 * Comparison is case-insensitive; the returned error names the
 * address the user typed.
 */
export function validateInvite(
  email: string,
  members: Member[],
  invites: Invite[],
): InviteValidation {
  const trimmed = email.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: 'Enter an email address.' }
  }
  if (!isValidEmail(trimmed)) {
    return { ok: false, error: `"${trimmed}" is not a valid email address.` }
  }
  const needle = trimmed.toLowerCase()
  if (members.some((member) => member.email.toLowerCase() === needle)) {
    return {
      ok: false,
      error: `"${trimmed}" is already a member of this workspace.`,
    }
  }
  if (
    invites.some(
      (invite) =>
        invite.status === 'pending' &&
        invite.email.toLowerCase() === needle,
    )
  ) {
    return {
      ok: false,
      error: `"${trimmed}" already has a pending invite.`,
    }
  }
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Activity-log entries                                                */
/* ------------------------------------------------------------------ */

/** ISO date (YYYY-MM-DD) for today, in local time. */
export function todayIso(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Entry for a role change. Reads "Ali Berrehail changed the role of
 * Sara Moreau from viewer to member" when rendered as
 * `${actor} ${action} ${target}`.
 */
export function buildRoleChangeEntry(
  actor: string,
  memberName: string,
  fromRole: Role,
  toRole: Role,
  timestamp: string,
): Omit<ActivityLogEntry, 'id'> {
  return {
    actor,
    action: 'changed the role of',
    target: `${memberName} from ${fromRole} to ${toRole}`,
    timestamp,
  }
}

/** Entry for a sent invite. Reads "Ali Berrehail invited nina@…". */
export function buildInviteEntry(
  actor: string,
  email: string,
  role: Role,
  timestamp: string,
): Omit<ActivityLogEntry, 'id'> {
  return {
    actor,
    action: 'invited',
    target: `${email} as ${role}`,
    timestamp,
  }
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

/** Avatar initials from a display name, e.g. "Sara Moreau" → "SM". */
export function avatarInitials(name: string): string {
  return name
    .split(' ')
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

/** Count members per role, e.g. `{ admin: 1, member: 4, viewer: 2 }`. */
export function countMembersByRole(members: Member[]): Record<Role, number> {
  const counts: Record<Role, number> = { admin: 0, member: 0, viewer: 0 }
  for (const member of members) {
    counts[member.role] += 1
  }
  return counts
}
