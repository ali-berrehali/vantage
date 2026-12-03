import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { useAuth } from './auth/useAuth'
import { RequireAuth, RequireRole } from './auth/guards'
import Sidebar from './components/Sidebar'
import { ToastProvider } from './components/ui/Toast'
import { DataProvider } from './data/DataProvider'
import DashboardPage from './pages/DashboardPage'
import PlaceholderPage from './pages/PlaceholderPage'
import SignInPage from './pages/SignInPage'

function Header() {
  const { user, signOut } = useAuth()
  const initials = user
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '?'
  return (
    <header className="flex items-center gap-4 border-b border-line bg-surface px-6 py-3">
      <label htmlFor="global-search" className="sr-only">
        Search workspaces, projects, and people
      </label>
      <input
        id="global-search"
        type="search"
        placeholder="Search workspaces, projects, and people…"
        className="w-full max-w-md rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
      />
      <div className="ml-auto flex items-center gap-3">
        <button
          type="button"
          className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
        >
          Ask AI
        </button>
        <span
          aria-label={`Signed in as ${user?.name ?? 'unknown user'}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white"
        >
          {initials}
        </span>
        <button
          type="button"
          onClick={signOut}
          className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink hover:bg-surface-muted"
        >
          Sign out
        </button>
      </div>
    </header>
  )
}

/**
 * App shell: skip link, sidebar, header, routed main content.
 * All workspace routes require sign-in (RequireAuth); Settings also
 * requires the admin or member role (RequireRole). /sign-in stays public.
 */
function Shell() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          <main id="main-content" className="flex-1 px-6 py-6">
            <Outlet />
          </main>
          <footer className="border-t border-line px-6 py-3 text-xs text-ink-faint">
            Phase 2 slice — demo data only. Built from scratch by Ali Berrehail.
          </footer>
        </div>
      </div>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <ToastProvider>
            <Routes>
              <Route path="/sign-in" element={<SignInPage />} />
              <Route
                element={
                  <RequireAuth>
                    <Shell />
                  </RequireAuth>
                }
              >
                <Route path="/" element={<DashboardPage />} />
                <Route
                  path="/analytics"
                  element={
                    <PlaceholderPage
                      title="Analytics"
                      phase="Phase 4"
                      description="Revenue, retention, and funnel analytics with exportable reports and scheduled digests."
                    />
                  }
                />
                <Route
                  path="/ai-workspace"
                  element={
                    <PlaceholderPage
                      title="AI Workspace"
                      phase="Phase 3"
                      description="A full-screen AI workspace: grounded answers from workspace data, saved prompts, generated reports, and an AI command palette."
                    />
                  }
                />
                <Route
                  path="/projects"
                  element={
                    <PlaceholderPage
                      title="Projects"
                      phase="Phase 4"
                      description="Kanban boards, sprints, and project timelines for every team in the workspace."
                    />
                  }
                />
                <Route
                  path="/team"
                  element={
                    <PlaceholderPage
                      title="Team"
                      phase="Phase 4"
                      description="Members, roles, and permissions — who can see and change what, per workspace."
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <RequireRole roles={['admin', 'member']}>
                      <PlaceholderPage
                        title="Settings"
                        phase="Phase 4"
                        description="Workspace settings, billing, and integrations."
                      />
                    </RequireRole>
                  }
                />
                <Route
                  path="*"
                  element={
                    <PlaceholderPage
                      title="Page not found"
                      phase="Phase 1"
                      description="This page does not exist yet. Use the sidebar to navigate."
                    />
                  }
                />
              </Route>
            </Routes>
          </ToastProvider>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
