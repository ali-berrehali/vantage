import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AuthContext } from './AuthContext'
import { demoUsers, type DemoUser } from './demoUsers'

const STORAGE_KEY = 'vantage-demo-user'

function loadStoredUser(): DemoUser | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DemoUser
    return demoUsers.some((u) => u.id === parsed.id) ? parsed : null
  } catch {
    return null
  }
}

/** Demo-only auth provider. Persists the demo user in session storage. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(loadStoredUser)

  const persist = (next: DemoUser | null) => {
    setUser(next)
    try {
      if (next) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } else {
        sessionStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Session storage unavailable (private mode, tests): keep in memory.
    }
  }

  const signIn = useCallback((email: string, _password: string) => {
    const found = demoUsers.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    )
    if (!found) return false
    persist(found)
    return true
  }, [])

  const signInAs = useCallback((userId: string) => {
    const found = demoUsers.find((u) => u.id === userId)
    if (!found) return false
    persist(found)
    return true
  }, [])

  const signOut = useCallback(() => persist(null), [])

  const value = useMemo(
    () => ({ user, signIn, signInAs, signOut }),
    [user, signIn, signInAs, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
