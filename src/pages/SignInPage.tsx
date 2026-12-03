import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { demoUsers, roleLabels } from '../auth/demoUsers'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import { Input } from '../components/ui/Input'

interface LocationState {
  from?: string
}

/**
 * Demo sign-in page. Clearly labelled demo: pick a demo user with one
 * click, or type a demo email with any password. No real authentication
 * happens here and no credentials are sent anywhere.
 */
export default function SignInPage() {
  const { user, signIn, signInAs } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as LocationState | null)?.from ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (user) {
    return <Navigate to={from} replace />
  }

  function goToDestination() {
    navigate(from, { replace: true })
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (signIn(email, password)) {
      goToDestination()
    } else {
      setError(
        'Unknown demo email. Use one of the demo accounts listed below.',
      )
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <header className="text-center">
          <p className="text-2xl font-bold text-ink">Vantage</p>
          <h1 className="mt-2 text-xl font-semibold text-ink">
            Sign in to your workspace
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Demo sign-in only — no real account is created and nothing is
            sent to a server.
          </p>
        </header>

        <Card>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@vantage.demo"
                hint="Use a demo email below; any password works."
                required
              />
              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Any password (demo only)"
                required
              />
              {error ? (
                <p role="alert" className="text-sm font-medium text-danger">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" size="lg">
                Sign in
              </Button>
            </form>
          </CardContent>
        </Card>

        <section aria-label="Demo accounts">
          <h2 className="text-sm font-semibold text-ink">
            Or sign in with one click as a demo user
          </h2>
          <ul className="mt-2 space-y-2">
            {demoUsers.map((demoUser) => (
              <li key={demoUser.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (signInAs(demoUser.id)) goToDestination()
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm hover:bg-surface-muted"
                >
                  <span>
                    <span className="block font-medium text-ink">
                      {demoUser.name}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {demoUser.email}
                    </span>
                  </span>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                    {roleLabels[demoUser.role]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  )
}
