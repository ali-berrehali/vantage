import type { Page } from '@playwright/test'

/** Demo users, matching src/auth/demoUsers.ts (names shown on the sign-in page). */
export const DEMO_USERS = {
  admin: { name: 'Ali Berrehail', email: 'admin@vantage.demo' },
  member: { name: 'Sara Moreau', email: 'member@vantage.demo' },
  viewer: { name: 'Jon Okafor', email: 'viewer@vantage.demo' },
} as const

/**
 * Sign in with one click as a demo user. Starts from the sign-in page,
 * clicks the demo-user button, and waits for the app shell (the Sign out
 * button). The landing page is the dashboard, unless the sign-in carried
 * a redirect target (e.g. after signing out from /settings).
 */
export async function signInAs(
  page: Page,
  role: keyof typeof DEMO_USERS,
) {
  await page.goto('/sign-in')
  await page
    .getByRole('button', { name: new RegExp(DEMO_USERS[role].name) })
    .click()
  await page
    .getByRole('button', { name: 'Sign out', exact: true })
    .waitFor({ timeout: 10_000 })
}
