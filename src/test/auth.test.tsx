import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { demoUsers } from '../auth/demoUsers'
import { RequireAuth, RequireRole } from '../auth/guards'
import SignInPage from '../pages/SignInPage'

const STORAGE_KEY = 'vantage-demo-user'

function seedUser(index: number) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(demoUsers[index]))
}

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  sessionStorage.clear()
})

describe('RequireAuth', () => {
  it('redirects signed-out visitors to the sign-in page', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/"
              element={
                <RequireAuth>
                  <p>Secret workspace content</p>
                </RequireAuth>
              }
            />
            <Route path="/sign-in" element={<p>Sign in page</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText('Sign in page')).toBeInTheDocument()
    expect(screen.queryByText('Secret workspace content')).not.toBeInTheDocument()
  })

  it('renders the protected content when signed in', () => {
    seedUser(0)
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/"
              element={
                <RequireAuth>
                  <p>Secret workspace content</p>
                </RequireAuth>
              }
            />
            <Route path="/sign-in" element={<p>Sign in page</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText('Secret workspace content')).toBeInTheDocument()
  })
})

describe('RequireRole', () => {
  it('blocks a viewer from admin-only content', () => {
    seedUser(2) // viewer
    render(
      <MemoryRouter>
        <AuthProvider>
          <RequireRole roles={['admin']}>
            <p>Admin-only content</p>
          </RequireRole>
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByText('Admin-only content')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Access denied')
  })

  it('blocks signed-out visitors from role-gated content', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RequireRole roles={['admin', 'member']}>
            <p>Member content</p>
          </RequireRole>
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByText('Member content')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Access denied')
  })

  it('renders the content for an allowed role', () => {
    seedUser(1) // member
    render(
      <MemoryRouter>
        <AuthProvider>
          <RequireRole roles={['admin', 'member']}>
            <p>Member content</p>
          </RequireRole>
        </AuthProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText('Member content')).toBeInTheDocument()
  })
})

describe('SignInPage', () => {
  function renderSignIn() {
    return render(
      <MemoryRouter initialEntries={['/sign-in']}>
        <AuthProvider>
          <Routes>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/" element={<p>Dashboard home</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
  }

  it('signs in with one click as a demo user', async () => {
    const user = userEvent.setup()
    renderSignIn()
    await user.click(
      screen.getByRole('button', { name: /Ali Berrehail/ }),
    )
    expect(screen.getByText('Dashboard home')).toBeInTheDocument()
  })

  it('signs in with a demo email and any password', async () => {
    const user = userEvent.setup()
    renderSignIn()
    await user.type(screen.getByLabelText(/Email/), 'member@vantage.demo')
    await user.type(screen.getByLabelText(/Password/), 'anything-goes')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Dashboard home')).toBeInTheDocument()
  })

  it('shows an error for an unknown demo email', async () => {
    const user = userEvent.setup()
    renderSignIn()
    await user.type(screen.getByLabelText(/Email/), 'nobody@example.com')
    await user.type(screen.getByLabelText(/Password/), 'secret')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Unknown demo email')
    expect(screen.queryByText('Dashboard home')).not.toBeInTheDocument()
  })

  it('labels itself as demo-only', () => {
    renderSignIn()
    expect(screen.getByText(/Demo sign-in only/)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Sign in to your workspace' }),
    ).toBeInTheDocument()
  })
})
