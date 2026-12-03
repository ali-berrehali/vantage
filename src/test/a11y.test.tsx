import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import App from '../App'
import { AuthProvider } from '../auth/AuthProvider'
import { demoUsers } from '../auth/demoUsers'
import { DataProvider } from '../data/DataProvider'
import { ToastProvider } from '../components/ui/Toast'
import AiWorkspacePage from '../pages/AiWorkspacePage'
import AnalyticsPage from '../pages/AnalyticsPage'
import ProjectsPage from '../pages/ProjectsPage'
import SettingsPage from '../pages/SettingsPage'
import SignInPage from '../pages/SignInPage'
import TeamPage from '../pages/TeamPage'

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  sessionStorage.clear()
})

describe('axe accessibility baseline', () => {
  it('Dashboard page (signed in as admin) has no axe violations', async () => {
    sessionStorage.setItem(
      'vantage-demo-user',
      JSON.stringify(demoUsers[0]),
    )
    const { container } = render(<App />)
    // Wait for the async provider load so the full page is audited.
    await screen.findByText('Monthly recurring revenue')
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('AI Workspace page (signed in as admin) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const { container } = render(
      <MemoryRouter initialEntries={['/ai-workspace']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/ai-workspace" element={<AiWorkspacePage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByText('AI Workspace')
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Analytics page (signed in as admin) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const { container } = render(
      <MemoryRouter initialEntries={['/analytics']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/analytics" element={<AnalyticsPage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByText('Cohort retention')
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Projects page board (signed in as admin) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const { container } = render(
      <MemoryRouter initialEntries={['/projects']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/projects" element={<ProjectsPage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByText('Map the current onboarding flow')
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Projects page cycles, list, and modules tabs have no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter initialEntries={['/projects']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/projects" element={<ProjectsPage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByText('Map the current onboarding flow')
    await user.click(screen.getByRole('tab', { name: 'Cycles' }))
    await screen.findByText(/Cycle 7 — December launch push runs/)
    expect(await axe(container)).toHaveNoViolations()
    await user.click(screen.getByRole('tab', { name: 'List' }))
    await screen.findByRole('table', { name: /All work items/ })
    expect(await axe(container)).toHaveNoViolations()
    await user.click(screen.getByRole('tab', { name: 'Modules' }))
    await screen.findByLabelText('Northwind onboarding revamp module progress')
    expect(await axe(container)).toHaveNoViolations()
  })

  it('Team page (signed in as admin) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const { container } = render(
      <MemoryRouter initialEntries={['/team']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/team" element={<TeamPage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByRole('table', { name: /Workspace members/ })
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Team page (signed in as viewer, controls disabled) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[2]))
    const { container } = render(
      <MemoryRouter initialEntries={['/team']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/team" element={<TeamPage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByRole('table', { name: /Workspace members/ })
    expect(screen.getByLabelText('Change role for Sara Moreau')).toBeDisabled()
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Settings page (signed in as admin) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const { container } = render(
      <MemoryRouter initialEntries={['/settings']}>
        <AuthProvider>
          <DataProvider>
            <ToastProvider>
              <Routes>
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </ToastProvider>
          </DataProvider>
        </AuthProvider>
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { name: 'Settings' })
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Settings page (signed in as viewer) shows the guard denial with no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[2]))
    window.history.pushState(null, '', '/settings')
    const { container } = render(<App />)
    await screen.findByRole('heading', { name: 'Access denied' })
    const results = await axe(container)
    expect(results).toHaveNoViolations()
    window.history.pushState(null, '', '/')
  })

  it('Command palette (opened with Ctrl+K) has no axe violations', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    const { container } = render(<App />)
    await screen.findByText('Monthly recurring revenue')
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }),
    )
    await screen.findByLabelText('Search pages, actions, and workspace records')
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('Sign-in page has no axe violations', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/sign-in']}>
        <AuthProvider>
          <Routes>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/" element={<p>Dashboard home</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(
      screen.getByRole('heading', { name: 'Sign in to your workspace' }),
    ).toBeInTheDocument()
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
