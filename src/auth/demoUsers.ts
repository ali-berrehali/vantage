/**
 * Demo users for the Phase 2 auth shell. Demo only — there is no real
 * backend, no password is checked, and any password is accepted.
 */

export type Role = 'admin' | 'member' | 'viewer'

export interface DemoUser {
  id: string
  name: string
  email: string
  role: Role
}

export const demoUsers: DemoUser[] = [
  { id: 'u-admin', name: 'Ali Berrehail', email: 'admin@vantage.demo', role: 'admin' },
  { id: 'u-member', name: 'Sara Moreau', email: 'member@vantage.demo', role: 'member' },
  { id: 'u-viewer', name: 'Jon Okafor', email: 'viewer@vantage.demo', role: 'viewer' },
]

export const roleLabels: Record<Role, string> = {
  admin: 'Admin',
  member: 'Member',
  viewer: 'Viewer',
}
