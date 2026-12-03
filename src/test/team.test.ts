import { describe, expect, it } from 'vitest'
import { demoUsers } from '../auth/demoUsers'
import { createDemoProviders, seedActivityLog, seedInvites, seedMembers } from '../data/provider'
import {
  avatarInitials,
  buildInviteEntry,
  buildRoleChangeEntry,
  canChangeRole,
  canInvite,
  countMembersByRole,
  ROLE_PERMISSIONS,
  validateInvite,
} from '../team'

describe('team data model — seeds', () => {
  it('seeds seven members, including the three demo auth users', () => {
    expect(seedMembers).toHaveLength(7)
    for (const user of demoUsers) {
      const member = seedMembers.find((m) => m.email === user.email)
      expect(member?.name).toBe(user.name)
      expect(member?.role).toBe(user.role)
    }
    expect(seedMembers.filter((m) => m.status === 'active')).toHaveLength(6)
    expect(seedMembers.find((m) => m.name === 'Tom Becker')?.status).toBe('invited')
  })

  it('seeds two pending invites and one accepted invite', () => {
    expect(seedInvites).toHaveLength(3)
    expect(seedInvites.filter((i) => i.status === 'pending')).toHaveLength(2)
    expect(seedInvites.find((i) => i.email === 'priya@vantage.demo')?.status).toBe('accepted')
  })

  it('seeds an activity log whose entries match the seed data', () => {
    expect(seedActivityLog).toHaveLength(5)
    // Priya's accepted invite is her join; the two pending invites are newest.
    expect(seedActivityLog[0].target).toBe('Priya Nair')
    expect(seedActivityLog[seedActivityLog.length - 1].target).toBe('omar@vantage.demo')
  })

  it('exposes member, invite, and activity providers', async () => {
    const providers = createDemoProviders()
    const members = await providers.memberProvider.list()
    expect(members.total).toBe(7)
    const invites = await providers.inviteProvider.list({ filter: { status: 'pending' } })
    expect(invites.total).toBe(2)
    const activity = await providers.activityLogProvider.list()
    expect(activity.total).toBe(5)
  })

  it('counts members per role', () => {
    expect(countMembersByRole(seedMembers)).toEqual({ admin: 1, member: 4, viewer: 2 })
  })
})

describe('team guards — canChangeRole / canInvite', () => {
  it('only admins can change roles or send invites', () => {
    expect(canChangeRole('admin')).toBe(true)
    expect(canInvite('admin')).toBe(true)
    for (const role of ['member', 'viewer', null, undefined] as const) {
      expect(canChangeRole(role)).toBe(false)
      expect(canInvite(role)).toBe(false)
    }
  })
})

describe('invite validation', () => {
  it('rejects a blank email', () => {
    expect(validateInvite('   ', seedMembers, seedInvites)).toEqual({
      ok: false,
      error: 'Enter an email address.',
    })
  })

  it('rejects a malformed email', () => {
    expect(validateInvite('not-an-email', seedMembers, seedInvites)).toEqual({
      ok: false,
      error: '"not-an-email" is not a valid email address.',
    })
    expect(validateInvite('a@b', seedMembers, seedInvites).ok).toBe(false)
  })

  it('rejects an email that already belongs to a member (case-insensitive)', () => {
    expect(validateInvite('MEMBER@VANTAGE.DEMO', seedMembers, seedInvites)).toEqual({
      ok: false,
      error: '"MEMBER@VANTAGE.DEMO" is already a member of this workspace.',
    })
  })

  it('rejects an email that already has a pending invite', () => {
    expect(validateInvite('nina@vantage.demo', seedMembers, seedInvites)).toEqual({
      ok: false,
      error: '"nina@vantage.demo" already has a pending invite.',
    })
  })

  it('accepts a fresh email, and does not reject an already-accepted invite', () => {
    expect(validateInvite('new-teammate@example.com', seedMembers, seedInvites)).toEqual({
      ok: true,
    })
    // Priya is a member, so her address is rejected as a member, not as an invite.
    expect(validateInvite('priya@vantage.demo', seedMembers, seedInvites).ok).toBe(false)
  })
})

describe('roles & permissions matrix', () => {
  it('matches the real guards: Settings is admin/member only, role changes and invites are admin-only', () => {
    const settings = ROLE_PERMISSIONS.find((row) => row.capability === 'Open Settings')
    expect(settings).toMatchObject({ admin: true, member: true, viewer: false })
    const changePlan = ROLE_PERMISSIONS.find((row) => row.capability === 'Change the billing plan')
    expect(changePlan).toMatchObject({ admin: true, member: false, viewer: false })
    const changeRole = ROLE_PERMISSIONS.find((row) => row.capability === 'Change a member’s role')
    expect(changeRole).toMatchObject({ admin: true, member: false, viewer: false })
    const invite = ROLE_PERMISSIONS.find((row) => row.capability === 'Invite a member')
    expect(invite).toMatchObject({ admin: true, member: false, viewer: false })
  })

  it('lets every signed-in role view pages and move kanban cards, per RequireAuth and the lack of a role check on the board', () => {
    for (const row of ROLE_PERMISSIONS.filter(
      (r) => r.capability.startsWith('View') || r.capability.startsWith('Move') || r.capability.startsWith('Use'),
    )) {
      expect(row).toMatchObject({ admin: true, member: true, viewer: true })
    }
  })

  it('documents where every rule is enforced', () => {
    for (const row of ROLE_PERMISSIONS) {
      expect(row.enforcedBy.length).toBeGreaterThan(0)
    }
  })
})

describe('activity-log entry builders', () => {
  it('builds a readable role-change entry', () => {
    expect(
      buildRoleChangeEntry('Ali Berrehail', 'Sara Moreau', 'viewer', 'member', '2026-12-03T10:00:00Z'),
    ).toEqual({
      actor: 'Ali Berrehail',
      action: 'changed the role of',
      target: 'Sara Moreau from viewer to member',
      timestamp: '2026-12-03T10:00:00Z',
    })
  })

  it('builds a readable invite entry', () => {
    expect(
      buildInviteEntry('Ali Berrehail', 'nina@vantage.demo', 'member', '2026-12-03T10:00:00Z'),
    ).toEqual({
      actor: 'Ali Berrehail',
      action: 'invited',
      target: 'nina@vantage.demo as member',
      timestamp: '2026-12-03T10:00:00Z',
    })
  })
})

describe('avatarInitials', () => {
  it('takes the first letters of the first two name parts', () => {
    expect(avatarInitials('Sara Moreau')).toBe('SM')
    expect(avatarInitials('Ali Berrehail')).toBe('AB')
    expect(avatarInitials('Ali')).toBe('A')
    expect(avatarInitials('jon okafor')).toBe('JO')
  })
})
