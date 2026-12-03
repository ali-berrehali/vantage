import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { signInAs } from './helpers'

/**
 * Full WCAG 2.2 AA browser audit (Phase 5). Unlike the jsdom axe run in
 * src/test/a11y.test.tsx, this runs in real Chromium with layout and
 * applied styles, so color-contrast and visibility-dependent rules are
 * actually evaluated. Results are recorded in docs/A11Y_BASELINE.md.
 */
async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'])
    .analyze()
  expect(
    results.violations,
    `${label}: axe violations:\n${JSON.stringify(results.violations, null, 2)}`,
  ).toEqual([])
}

test.describe('browser axe audit', () => {
  test('sign-in page', async ({ page }) => {
    await page.goto('/sign-in')
    await expectNoViolations(page, 'Sign-in')
  })

  test('dashboard as admin', async ({ page }) => {
    await signInAs(page, 'admin')
    await expectNoViolations(page, 'Dashboard')
  })

  test('analytics as admin', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.goto('/analytics')
    await expectNoViolations(page, 'Analytics')
  })

  test('AI workspace as admin', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.goto('/ai-workspace')
    await expectNoViolations(page, 'AI Workspace')
  })

  test('projects board as admin', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.goto('/projects')
    await expectNoViolations(page, 'Projects board')
  })

  test('projects cycles, list, and modules tabs as admin', async ({
    page,
  }) => {
    await signInAs(page, 'admin')
    await page.goto('/projects')
    for (const tab of ['Cycles', 'List', 'Modules']) {
      await page.getByRole('tab', { name: tab }).click()
      await expectNoViolations(page, `Projects ${tab} tab`)
    }
  })

  test('team as admin and as viewer', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.goto('/team')
    await expectNoViolations(page, 'Team as admin')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await signInAs(page, 'viewer')
    await page.goto('/team')
    await expectNoViolations(page, 'Team as viewer')
  })

  test('settings as admin and viewer-denied view', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.goto('/settings')
    await expectNoViolations(page, 'Settings as admin')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await signInAs(page, 'viewer')
    await page.goto('/settings')
    await expectNoViolations(page, 'Settings viewer denial')
  })
})
