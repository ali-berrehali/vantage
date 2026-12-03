import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import App from '../App'
import { AuthProvider } from '../auth/AuthProvider'
import { demoUsers } from '../auth/demoUsers'
import SignInPage from '../pages/SignInPage'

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
