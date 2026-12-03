import { expect, test } from '@playwright/test'
import { signInAs } from './helpers'

test.describe('settings', () => {
  test('admin saves workspace settings and sees confirmation', async ({
    page,
  }) => {
    await signInAs(page, 'admin')
    await page.getByRole('link', { name: /Settings/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Settings', exact: true }),
    ).toBeVisible()

    const nameField = page.getByLabel('Workspace name')
    await nameField.fill('Vantage Demo Workspace')
    await page.getByRole('button', { name: 'Save settings' }).click()
    // Announced in the form's live region and again as a toast.
    await expect(
      page.getByText('Workspace settings saved.').first(),
    ).toBeVisible()
    await expect(nameField).toHaveValue('Vantage Demo Workspace')
  })

  test('settings save rejects a blank workspace name', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.goto('/settings')
    await page.getByLabel('Workspace name').fill('')
    await page.getByRole('button', { name: 'Save settings' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
  })

  test('admin can switch plan; member cannot', async ({ page }) => {
    // Admin: switch Growth -> Starter, then back, both confirmed.
    await signInAs(page, 'admin')
    await page.goto('/settings')
    await expect(page.getByText('Current plan', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Switch to Starter' }).click()
    await expect(
      page
        .getByText('Plan changed to Starter. Demo only — no payment was processed.')
        .first(),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Switch to Growth' }).click()
    await expect(
      page
        .getByText('Plan changed to Growth. Demo only — no payment was processed.')
        .first(),
    ).toBeVisible()

    // Member: the plan buttons are disabled, with the reason shown.
    await page.getByRole('button', { name: 'Sign out' }).click()
    await signInAs(page, 'member')
    await page.goto('/settings')
    await expect(
      page.getByRole('button', { name: 'Switch to Starter' }),
    ).toBeDisabled()
    await expect(page.getByText(/Only admins can change the billing plan/i)).toBeVisible()
  })

  test('viewer is denied at /settings', async ({ page }) => {
    await signInAs(page, 'viewer')
    await page.goto('/settings')
    await expect(
      page.getByRole('heading', { name: /do not have access|not allowed|access denied/i }),
    ).toBeVisible()
  })

  test('viewer can still use the Team page (read-only controls)', async ({
    page,
  }) => {
    await signInAs(page, 'viewer')
    await page.goto('/team')
    await expect(
      page.getByRole('heading', { name: 'Team', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('Jon Okafor').first()).toBeVisible()
  })
})
