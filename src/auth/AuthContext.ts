import { createContext } from 'react'
import type { DemoUser } from './demoUsers'

export interface AuthContextValue {
  user: DemoUser | null
  /** Demo sign-in: matches the email to a demo user; any password works. */
  signIn: (email: string, password: string) => boolean
  /** Sign in directly as one of the demo users (one click). */
  signInAs: (userId: string) => boolean
  signOut: () => void
}

/** Demo-only auth context. No real backend, no real credentials, no tokens. */
export const AuthContext = createContext<AuthContextValue | null>(null)
