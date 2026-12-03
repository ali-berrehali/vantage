import { expect, test } from '@playwright/test'
import { signInAs } from './helpers'

test.describe('core flows', () => {
  test('sign-in with email and password lands on the dashboard', async ({
    page,
  }) => {
    await page.goto('/sign-in')
    await expect(
      page.getByRole('heading', { name: 'Sign in to your workspace' }),
    ).toBeVisible()
    await page.getByLabel('Email').fill('admin@vantage.demo')
    await page.getByLabel('Password').fill('anything-works-in-demo')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: /Good afternoon/ }),
    ).toBeVisible()
    await expect(page.getByLabel('Key metrics')).toBeVisible()
  })

  test('sign-in with an unknown email shows an error', async ({ page }) => {
    await page.goto('/sign-in')
    await page.getByLabel('Email').fill('nobody@example.com')
    await page.getByLabel('Password').fill('whatever')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('Unknown demo email')
  })

  test('dashboard → AI workspace: grounded answer with citations', async ({
    page,
  }) => {
    await signInAs(page, 'admin')
    await page.getByRole('link', { name: /AI Workspace/ }).click()
    await expect(
      page.getByRole('heading', { name: 'AI Workspace' }),
    ).toBeVisible()
    await page
      .getByLabel('Ask the AI assistant')
      .fill('What is our monthly recurring revenue?')
    await page.getByRole('button', { name: 'Ask', exact: true }).click()
    // The local engine answers from the demo dataset and cites the record.
    const conversation = page.getByLabel('AI assistant conversation')
    await expect(conversation).toContainText('$48,290')
    await expect(conversation).toContainText(/Source|MRR|revenue/i)
  })

  test('projects: create a work item, then move it to Doing', async ({
    page,
  }) => {
    await signInAs(page, 'admin')
    await page.getByRole('link', { name: /Projects/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Projects', exact: true }),
    ).toBeVisible()

    const title = 'E2E smoke card'
    await page.getByLabel('New work item title').fill(title)
    await page.getByRole('button', { name: 'Add work item' }).click()
    const todoColumn = page.getByLabel(/To do column/)
    await expect(todoColumn).toContainText(title)

    // Move the new card one column to the right with its move button.
    await page
      .getByRole('button', { name: `Move ${title} to Doing` })
      .click()
    await expect(page.getByLabel(/Doing column/)).toContainText(title)
    await expect(todoColumn).not.toContainText(title)
  })

  test('analytics: export the revenue CSV', async ({ page }) => {
    await signInAs(page, 'admin')
    await page.getByRole('link', { name: /Analytics/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Analytics', exact: true }),
    ).toBeVisible()
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export revenue CSV' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/revenue.*\.csv$/)
    const path = await download.path()
    expect(path).toBeTruthy()
  })

  test('AI workspace: generate and download the weekly report', async ({
    page,
  }) => {
    await signInAs(page, 'admin')
    await page.goto('/ai-workspace')
    await page
      .getByRole('button', { name: 'Generate weekly business summary' })
      .click()
    const downloadButton = page.getByRole('button', {
      name: /Download weekly-business-summary/,
    })
    await expect(downloadButton).toBeVisible()
    const downloadPromise = page.waitForEvent('download')
    await downloadButton.click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(
      /weekly-business-summary.*\.md$/,
    )
  })

  test('command palette opens with Ctrl+K and navigates', async ({
    page,
  }) => {
    await signInAs(page, 'admin')
    await page.keyboard.press('Control+k')
    await expect(
      page.getByRole('dialog', { name: /command palette/i }),
    ).toBeVisible()
    await page.keyboard.type('Analytics')
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('heading', { name: 'Analytics', exact: true }),
    ).toBeVisible()
  })
})
