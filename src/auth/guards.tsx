import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Role } from './demoUsers'
import { useAuth } from './useAuth'

/**
 * RequireAuth: redirects signed-out visitors to /sign-in, remembering
 * where they were headed so sign-in can send them back.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />
  }
  return <>{children}</>
}

/**
 * RequireRole: renders children only when the signed-in user's role is
 * in `roles`. Otherwise shows an access-denied notice (role="alert") —
 * the restricted content is never rendered for the wrong role.
 */
export function RequireRole({
  roles,
  children,
}: {
  roles: Role[]
  children: ReactNode
}) {
  const { user } = useAuth()
  if (!user || !roles.includes(user.role)) {
    return (
      <div role="alert" className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Access denied</h1>
        <p className="mt-2 text-sm text-ink-muted">
          This section requires one of these roles:{' '}
          {roles.map((r) => r).join(', ')}. You are signed in
          {user ? ` as ${user.role}` : ' without a role'}.
        </p>
      </div>
    )
  }
  return <>{children}</>
}
