import { NavLink } from 'react-router-dom'
import { roleLabels } from '../auth/demoUsers'
import { useAuth } from '../auth/useAuth'

const navItems = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/analytics', label: 'Analytics', end: false },
  { to: '/ai-workspace', label: 'AI Workspace', end: false },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/team', label: 'Team', end: false },
  { to: '/settings', label: 'Settings', end: false },
] as const

/**
 * Primary navigation sidebar.
 * Uses semantic <nav> with aria-current on the active link (WCAG).
 */
export default function Sidebar() {
  const { user } = useAuth()
  return (
    <aside
      aria-label="Primary"
      className="flex w-60 shrink-0 flex-col border-r border-line bg-surface"
    >
      <div className="flex items-center gap-2 px-5 pb-4 pt-5">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-base font-bold text-white"
        >
          V
        </span>
        <div>
          <p className="text-sm font-semibold leading-tight text-ink">
            Vantage
          </p>
          <p className="text-xs leading-tight text-ink-muted">
            B2B SaaS Dashboard
          </p>
        </div>
      </div>

      <label className="px-4 pb-2 text-xs font-medium text-ink-faint" htmlFor="workspace-select">
        Workspace
      </label>
      <div className="px-4 pb-4">
        <select
          id="workspace-select"
          className="w-full rounded-md border border-line bg-surface px-2 py-2 text-sm text-ink"
          defaultValue="acme"
        >
          <option value="acme">Acme Corp</option>
          <option value="northwind">Northwind</option>
          <option value="helios">Helios Labs</option>
        </select>
      </div>

      <nav aria-label="Sections" className="flex-1 px-3">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `block rounded-md px-3 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-line p-4">
        <p className="text-sm font-medium text-ink">{user?.name ?? 'Signed out'}</p>
        <p className="text-xs text-ink-muted">
          {user ? `Workspace ${roleLabels[user.role].toLowerCase()}` : 'Not signed in'}
        </p>
      </div>
    </aside>
  )
}
