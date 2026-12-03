/**
 * Team page (Phase 4, route /team).
 *
 * Members, invites, roles & permissions, and the activity log — all
 * on the demo dataset, read through the data providers. Changing a
 * role or sending an invite is admin-only: the controls are disabled
 * for other roles (with the reason shown), and the handler re-checks
 * the role before writing. Invites are stored locally as pending and
 * no email is ever sent (labelled demo-only, same honesty as the
 * analytics digest). Role changes and invites append to the activity
 * log, newest first.
 */

import { useEffect, useState, type FormEvent } from 'react'
import { roleLabels, type Role } from '../auth/demoUsers'
import { useAuth } from '../auth/useAuth'
import { Badge, Button, Input, Select, Table } from '../components/ui'
import { useToast } from '../components/ui/useToast'
import type { ActivityLogEntry, Invite, Member } from '../data/demo'
import { useData } from '../data/useData'
import {
  avatarInitials,
  buildInviteEntry,
  buildRoleChangeEntry,
  canChangeRole,
  canInvite,
  countMembersByRole,
  ROLE_PERMISSIONS,
  todayIso,
  validateInvite,
} from '../team'

const roleTone: Record<Role, 'brand' | 'info' | 'neutral'> = {
  admin: 'brand',
  member: 'info',
  viewer: 'neutral',
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  })
}

interface TeamData {
  members: Member[]
  invites: Invite[]
  activity: ActivityLogEntry[]
}

export default function TeamPage() {
  const { user } = useAuth()
  const { memberProvider, inviteProvider, activityLogProvider } = useData()
  const { toast } = useToast()
  const [data, setData] = useState<TeamData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<Role>('member')
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteSaved, setInviteSaved] = useState(false)

  const isAdmin = canChangeRole(user?.role)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      memberProvider.list(),
      inviteProvider.list(),
      activityLogProvider.list(),
    ])
      .then(([memberResult, inviteResult, activityResult]) => {
        if (cancelled) return
        setData({
          members: memberResult.items,
          invites: inviteResult.items,
          activity: activityResult.items,
        })
      })
      .catch(() => {
        if (!cancelled) setError('Could not load team data.')
      })
    return () => {
      cancelled = true
    }
  }, [memberProvider, inviteProvider, activityLogProvider])

  async function handleRoleChange(member: Member, newRole: Role) {
    if (newRole === member.role) return
    if (!canChangeRole(user?.role)) {
      toast('Only admins can change member roles.', { tone: 'error' })
      return
    }
    try {
      const updated = await memberProvider.update(member.id, { role: newRole })
      const entry = await activityLogProvider.create(
        buildRoleChangeEntry(
          user?.name ?? 'Unknown user',
          member.name,
          member.role,
          newRole,
          new Date().toISOString(),
        ),
      )
      setData((current) =>
        current
          ? {
              ...current,
              members: current.members.map((row) =>
                row.id === member.id ? updated : row,
              ),
              activity: [entry, ...current.activity],
            }
          : current,
      )
      setAnnouncement(
        `${member.name} is now ${roleLabels[newRole]}.`,
      )
      toast(`${member.name} is now ${roleLabels[newRole]}.`, {
        tone: 'success',
      })
    } catch {
      toast(`Could not change ${member.name}’s role.`, { tone: 'error' })
    }
  }

  async function handleInvite(event: FormEvent) {
    event.preventDefault()
    if (!canInvite(user?.role)) {
      setInviteError('Only admins can send invites.')
      return
    }
    if (!data) return
    const validation = validateInvite(inviteEmail, data.members, data.invites)
    if (!validation.ok) {
      setInviteError(validation.error)
      setInviteSaved(false)
      return
    }
    const email = inviteEmail.trim()
    try {
      const invite = await inviteProvider.create({
        email,
        role: inviteRole,
        status: 'pending',
        sentDate: todayIso(),
      })
      const entry = await activityLogProvider.create(
        buildInviteEntry(
          user?.name ?? 'Unknown user',
          email,
          inviteRole,
          new Date().toISOString(),
        ),
      )
      setData((current) =>
        current
          ? {
              ...current,
              invites: [...current.invites, invite],
              activity: [entry, ...current.activity],
            }
          : current,
      )
      setInviteEmail('')
      setInviteError(null)
      setInviteSaved(true)
      setAnnouncement(`Invite sent to ${email} as ${roleLabels[inviteRole]}.`)
      toast(`Invite sent to ${email}.`, { tone: 'success' })
    } catch {
      toast('Could not send the invite.', { tone: 'error' })
    }
  }

  if (error) {
    return (
      <div role="alert" className="py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-muted">{error}</p>
      </div>
    )
  }

  if (!data) {
    return (
      <p aria-busy="true" className="py-16 text-center text-sm text-ink-muted">
        Loading team…
      </p>
    )
  }

  const counts = countMembersByRole(data.members)
  const pendingInvites = data.invites.filter(
    (invite) => invite.status === 'pending',
  ).length
  const activityNewestFirst = [...data.activity].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp),
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Team</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {data.members.length} members · {counts.admin} admin,{' '}
          {counts.member} member{counts.member === 1 ? '' : 's'},{' '}
          {counts.viewer} viewer{counts.viewer === 1 ? '' : 's'} ·{' '}
          {pendingInvites} pending invite{pendingInvites === 1 ? '' : 's'} —
          all on demo data.
        </p>
      </header>
      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>

      <section
        aria-label="Members"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Members</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Everyone in this workspace, with their role and status. The
          three demo sign-in users are members here too.
        </p>
        <div className="mt-4 overflow-x-auto">
          <Table<Member>
            caption="Workspace members: name, email, role, status, joined date, and role change"
            columns={[
              {
                key: 'name',
                header: 'Member',
                sortable: true,
                render: (row) => (
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white"
                    >
                      {avatarInitials(row.name)}
                    </span>
                    {row.name}
                  </span>
                ),
              },
              { key: 'email', header: 'Email', sortable: true },
              {
                key: 'role',
                header: 'Role',
                sortable: true,
                sortValue: (row) => roleLabels[row.role],
                render: (row) => (
                  <Badge tone={roleTone[row.role]}>
                    {roleLabels[row.role]}
                  </Badge>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                sortable: true,
                render: (row) => (
                  <Badge tone={row.status === 'active' ? 'success' : 'warning'}>
                    {row.status === 'active' ? 'Active' : 'Invited'}
                  </Badge>
                ),
              },
              {
                key: 'joinedDate',
                header: 'Joined',
                sortable: true,
                sortValue: (row) => row.joinedDate,
                render: (row) => formatDate(row.joinedDate),
              },
              {
                key: 'change-role',
                header: 'Change role',
                render: (row) => (
                  <Select
                    label={`Change role for ${row.name}`}
                    value={row.role}
                    disabled={!isAdmin}
                    onChange={(event) =>
                      void handleRoleChange(row, event.target.value as Role)
                    }
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </Select>
                ),
              },
            ]}
            rows={data.members}
            rowKey={(row) => row.id}
          />
        </div>
        {!isAdmin ? (
          <p className="mt-3 text-sm text-ink-muted">
            Only admins can change roles or send invites. You are signed in
            as {user ? roleLabels[user.role].toLowerCase() : 'a signed-out user'},
            so the role controls and the invite form are disabled.
          </p>
        ) : null}
      </section>

      <section
        aria-label="Invite a member"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Invite a member</h2>
        <p className="mt-1 text-sm text-ink-muted">
          The invite is stored in this browser only as pending.
          <strong className="font-semibold text-ink">
            {' '}
            Demo only — no email is ever sent.
          </strong>{' '}
          A real backend would send the invite email.
        </p>
        <form onSubmit={handleInvite} className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            label="Email address"
            type="text"
            inputMode="email"
            value={inviteEmail}
            disabled={!isAdmin}
            onChange={(event) => {
              setInviteEmail(event.target.value)
              setInviteError(null)
              setInviteSaved(false)
            }}
            placeholder="teammate@example.com"
            error={inviteError ?? undefined}
          />
          <Select
            label="Role"
            value={inviteRole}
            disabled={!isAdmin}
            onChange={(event) => setInviteRole(event.target.value as Role)}
          >
            <option value="admin">Admin</option>
            <option value="member">Member</option>
            <option value="viewer">Viewer</option>
          </Select>
          <div className="flex items-end">
            <Button type="submit" disabled={!isAdmin}>
              Send invite
            </Button>
          </div>
        </form>
        {inviteSaved ? (
          <p role="status" className="mt-2 text-sm text-success-text">
            Invite saved as pending. No email was sent — this is a demo
            invite.
          </p>
        ) : null}
        <div className="mt-4 overflow-x-auto">
          <Table<Invite>
            caption="Invites: email, role, status, and date sent"
            columns={[
              { key: 'email', header: 'Email', sortable: true },
              {
                key: 'role',
                header: 'Role',
                sortable: true,
                sortValue: (row) => roleLabels[row.role],
                render: (row) => (
                  <Badge tone={roleTone[row.role]}>
                    {roleLabels[row.role]}
                  </Badge>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                sortable: true,
                render: (row) => (
                  <Badge tone={row.status === 'pending' ? 'warning' : 'success'}>
                    {row.status === 'pending' ? 'Pending' : 'Accepted'}
                  </Badge>
                ),
              },
              {
                key: 'sentDate',
                header: 'Sent',
                sortable: true,
                sortValue: (row) => row.sentDate,
                render: (row) => formatDate(row.sentDate),
              },
            ]}
            rows={data.invites}
            rowKey={(row) => row.id}
          />
        </div>
      </section>

      <section
        aria-label="Roles and permissions"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">
          Roles &amp; permissions
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          What each role can do in this app, and where each rule is
          enforced. Nothing here is aspirational — every row matches a
          real guard or control in the code.
        </p>
        <div className="mt-4 overflow-x-auto">
          <Table<(typeof ROLE_PERMISSIONS)[number]>
            caption="Roles and permissions matrix: capability, and whether admins, members, and viewers can do it"
            columns={[
              { key: 'capability', header: 'Capability', sortable: true },
              {
                key: 'admin',
                header: 'Admin',
                render: (row) => (row.admin ? 'Yes' : 'No'),
              },
              {
                key: 'member',
                header: 'Member',
                render: (row) => (row.member ? 'Yes' : 'No'),
              },
              {
                key: 'viewer',
                header: 'Viewer',
                render: (row) => (row.viewer ? 'Yes' : 'No'),
              },
              { key: 'enforcedBy', header: 'Enforced by', sortable: true },
            ]}
            rows={ROLE_PERMISSIONS}
            rowKey={(row) => row.capability}
          />
        </div>
      </section>

      <section
        aria-label="Activity log"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Activity log</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Role changes and invites, newest first. New entries appear here
          as you change a role or send an invite.
        </p>
        {activityNewestFirst.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No activity yet.
          </p>
        ) : (
          <ul aria-label="Activity log entries" className="mt-4 space-y-2">
            {activityNewestFirst.map((entry) => (
              <li
                key={entry.id}
                className="rounded-md border border-line bg-surface-muted px-3 py-2 text-sm text-ink"
              >
                {entry.actor} {entry.action} {entry.target} ·{' '}
                <time dateTime={entry.timestamp}>
                  {formatTimestamp(entry.timestamp)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
