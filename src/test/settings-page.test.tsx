import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { AuthProvider } from '../auth/AuthProvider'
import { demoUsers } from '../auth/demoUsers'
import { ToastProvider } from '../components/ui/Toast'
import { DataProvider } from '../data/DataProvider'
import SettingsPage from '../pages/SettingsPage'

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  sessionStorage.clear()
  window.history.pushState(null, '', '/')
})

function renderSettingsPage(userIndex = 0) {
  sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[userIndex]))
  return render(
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
}

describe('Settings page — workspace settings', () => {
  it('shows the seeded workspace name, currency, time zone, and plan', async () => {
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    expect(screen.getByLabelText('Workspace name')).toHaveValue('Northwind')
    expect(screen.getByLabelText('Default currency')).toHaveValue('USD')
    expect(screen.getByLabelText('Time zone')).toHaveValue('America/New_York')
    expect(screen.getByText('Growth')).toBeInTheDocument()
    expect(screen.getByText(/\$49/)).toBeInTheDocument()
    expect(screen.getByText(/Renews Jan 15, 2027/)).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it('shows plan usage meters for seats and workspaces', async () => {
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    expect(screen.getByText('Seats: 6 of 10 used')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'Seats used: 6 of 10' }),
    ).toHaveAttribute('aria-valuenow', '60')
    expect(screen.getByText('Workspaces: 1 of 3 used')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'Workspaces used: 1 of 3' }),
    ).toHaveAttribute('aria-valuenow', '33')
  })

  it('saves a valid workspace name through the provider', async () => {
    const user = userEvent.setup()
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    const nameInput = screen.getByLabelText('Workspace name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Beacon Labs')
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    // The message is announced three ways (live region, form status,
    // toast) with the same text, so check the status regions.
    const announcements = await screen.findAllByRole('status')
    expect(
      announcements.some((el) => el.textContent === 'Workspace settings saved.'),
    ).toBe(true)
    expect(screen.getByLabelText('Workspace name')).toHaveValue('Beacon Labs')
    expect(
      screen.getByText(/Workspace settings and plan & billing for Beacon Labs/),
    ).toBeInTheDocument()
  })

  it('rejects a blank workspace name inline and does not save', async () => {
    const user = userEvent.setup()
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    await user.clear(screen.getByLabelText('Workspace name'))
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(
      await screen.findByText('Enter a workspace name.'),
    ).toBeInTheDocument()
    expect(screen.queryAllByText('Workspace settings saved.')).toHaveLength(0)
    expect(screen.getByLabelText('Workspace name')).toHaveValue('')
  })

  it('rejects a workspace name over 80 characters inline', async () => {
    const user = userEvent.setup()
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    await user.type(screen.getByLabelText('Workspace name'), 'x'.repeat(81))
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(
      await screen.findByText('Workspace name must be 80 characters or fewer.'),
    ).toBeInTheDocument()
  })
})

describe('Settings page — billing stub honesty', () => {
  it('labels billing as a demo with no real payment, on the card and on plan changes', async () => {
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    expect(
      screen.getByText(/Demo only — no real payment is processed\./),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Demo only — no payment is charged and no card is needed\./),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/No card is collected or stored anywhere in this app\./),
    ).toBeInTheDocument()
  })

  it('upgrades the plan locally as admin and says no payment was processed', async () => {
    const user = userEvent.setup()
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    await user.click(screen.getByRole('button', { name: 'Switch to Scale' }))
    // Announced twice with the same text (live region + toast).
    const switched = await screen.findAllByText(
      /Plan changed to Scale\. Demo only — no payment was processed\./,
    )
    expect(switched.length).toBe(2)
    // The card now shows the new plan, price, and seat limit.
    expect(screen.getByText('Scale')).toBeInTheDocument()
    expect(screen.getByText(/\$99/)).toBeInTheDocument()
    expect(screen.getByText('Seats: 6 of 25 used')).toBeInTheDocument()
    // Renewal date and status carry over: the switch never re-bills.
    expect(screen.getByText(/Renews Jan 15, 2027/)).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    // Scale is now current, so only Starter and Growth offer a switch.
    expect(
      screen.queryByRole('button', { name: 'Switch to Scale' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Switch to Starter' }),
    ).toBeInTheDocument()
  })

  it('warns when a downgrade puts seats over the plan limit', async () => {
    const user = userEvent.setup()
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    await user.click(screen.getByRole('button', { name: 'Switch to Starter' }))
    const switched = await screen.findAllByText(
      /Plan changed to Starter\. Demo only — no payment was processed\./,
    )
    expect(switched.length).toBe(2)
    expect(screen.getByText('Seats: 6 of 3 used — over the plan limit')).toBeInTheDocument()
    expect(
      screen.getByText(/This plan covers 3 seats, but 6 members are active/),
    ).toBeInTheDocument()
  })
})

describe('Settings page — member role', () => {
  it('lets a member save workspace settings but disables the plan buttons', async () => {
    const user = userEvent.setup()
    renderSettingsPage(1) // Sara Moreau, member
    await screen.findByRole('heading', { name: 'Settings' })
    expect(
      screen.getByRole('button', { name: 'Switch to Starter' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Switch to Scale' }),
    ).toBeDisabled()
    expect(
      screen.getByText(
        /Only admins can change the billing plan\. You are signed in as member/,
      ),
    ).toBeInTheDocument()
    // The settings form itself stays usable for members.
    const nameInput = screen.getByLabelText('Workspace name')
    await user.clear(nameInput)
    await user.type(nameInput, 'Beacon Labs')
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    const announcements = await screen.findAllByRole('status')
    expect(
      announcements.some((el) => el.textContent === 'Workspace settings saved.'),
    ).toBe(true)
  })
})

describe('Settings route — RequireRole guard', () => {
  function renderAppAs(userIndex: number) {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[userIndex]))
    window.history.pushState(null, '', '/settings')
    return render(<App />)
  }

  it('denies a viewer with the access-denied notice', async () => {
    renderAppAs(2) // Jon Okafor, viewer
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument()
    expect(
      screen.getByText(/This section requires one of these roles: admin, member/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Settings' })).not.toBeInTheDocument()
  })

  it('lets a member open the Settings page', async () => {
    renderAppAs(1) // Sara Moreau, member
    await screen.findByRole('heading', { name: 'Settings' })
    expect(screen.getByLabelText('Workspace name')).toHaveValue('Northwind')
  })

  it('lets an admin open the Settings page', async () => {
    renderAppAs(0) // Ali Berrehail, admin
    await screen.findByRole('heading', { name: 'Settings' })
    expect(screen.getByLabelText('Workspace name')).toHaveValue('Northwind')
  })
})

describe('Settings page — plan list', () => {
  it('offers every other plan as a switch, with price and limits', async () => {
    renderSettingsPage()
    await screen.findByRole('heading', { name: 'Settings' })
    const list = screen.getByRole('list')
    expect(within(list).getByText(/Starter — \$19\/month/)).toBeInTheDocument()
    expect(within(list).getByText(/Scale — \$99\/month/)).toBeInTheDocument()
    expect(within(list).getByText(/3 seats · 1 workspace\./)).toBeInTheDocument()
    expect(within(list).getByText(/25 seats · 10 workspaces\./)).toBeInTheDocument()
  })
})
