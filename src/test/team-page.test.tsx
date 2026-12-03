import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { demoUsers } from '../auth/demoUsers'
import { ToastProvider } from '../components/ui/Toast'
import { DataProvider } from '../data/DataProvider'
import TeamPage from '../pages/TeamPage'

beforeEach(() => {
  sessionStorage.clear()
})

afterEach(() => {
  sessionStorage.clear()
})

function renderTeamPage(userIndex = 0) {
  sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[userIndex]))
  return render(
    <MemoryRouter initialEntries={['/team']}>
      <AuthProvider>
        <DataProvider>
          <ToastProvider>
            <Routes>
              <Route path="/team" element={<TeamPage />} />
            </Routes>
          </ToastProvider>
        </DataProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Team page — members', () => {
  it('lists all seven seeded members with roles, statuses, and join dates', async () => {
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    expect(
      screen.getByText(
        (_content, element) =>
          element?.textContent ===
          '7 members · 1 admin, 4 members, 2 viewers · 2 pending invites — all on demo data.',
      ),
    ).toBeInTheDocument()
    const table = screen.getByRole('table', { name: /Workspace members/ })
    expect(within(table).getByText('Ali Berrehail')).toBeInTheDocument()
    expect(within(table).getByText('Sara Moreau')).toBeInTheDocument()
    expect(within(table).getByText('Tom Becker')).toBeInTheDocument()
    expect(within(table).getByText('Jan 15, 2026')).toBeInTheDocument()
    // Role badges are text, not colour alone; the per-row select holds the role.
    expect(screen.getByLabelText('Change role for Ali Berrehail')).toHaveValue('admin')
    expect(screen.getByLabelText('Change role for Jon Okafor')).toHaveValue('viewer')
    expect(within(table).getAllByText('Active')).toHaveLength(6)
    expect(within(table).getByText('Invited')).toBeInTheDocument()
  })

  it('shows the activity log newest first', async () => {
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    const log = screen.getByLabelText('Activity log entries')
    const items = within(log).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Ali Berrehail invited omar@vantage.demo')
    expect(items[items.length - 1]).toHaveTextContent('Ali Berrehail invited Priya Nair')
  })
})

describe('Team page — role changes (admin)', () => {
  it('changes a role, updates the badge, and appends to the activity log', async () => {
    const user = userEvent.setup()
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    await user.selectOptions(
      screen.getByLabelText('Change role for Jon Okafor'),
      'admin',
    )
    // The badge for Jon Okafor now reads Admin, and the change is announced
    // (once in the live region, once in the toast — same text).
    expect(screen.getByLabelText('Change role for Jon Okafor')).toHaveValue('admin')
    const announcements = screen.getAllByRole('status')
    expect(announcements.some((el) => el.textContent === 'Jon Okafor is now Admin.')).toBe(true)
    const log = screen.getByLabelText('Activity log entries')
    expect(
      within(log).getByText(/changed the role of Jon Okafor from viewer to admin/),
    ).toBeInTheDocument()
  })

  it('does nothing when the same role is picked again', async () => {
    const user = userEvent.setup()
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    const log = screen.getByLabelText('Activity log entries')
    const before = within(log).getAllByRole('listitem').length
    await user.selectOptions(
      screen.getByLabelText('Change role for Sara Moreau'),
      'member',
    )
    expect(within(log).getAllByRole('listitem')).toHaveLength(before)
  })
})

describe('Team page — role changes (viewer guard)', () => {
  it('disables the role controls and the invite form for a viewer, with an explanation', async () => {
    renderTeamPage(2) // Jon Okafor, viewer
    await screen.findByRole('table', { name: /Workspace members/ })
    expect(screen.getByLabelText('Change role for Sara Moreau')).toBeDisabled()
    expect(screen.getByLabelText('Change role for Ali Berrehail')).toBeDisabled()
    expect(screen.getByLabelText('Email address')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send invite' })).toBeDisabled()
    expect(
      screen.getByText(/Only admins can change roles or send invites\. You are signed in as viewer/),
    ).toBeInTheDocument()
  })

  it('disables the role controls for a member too', async () => {
    renderTeamPage(1) // Sara Moreau, member
    await screen.findByRole('table', { name: /Workspace members/ })
    expect(screen.getByLabelText('Change role for Sara Moreau')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send invite' })).toBeDisabled()
  })
})

describe('Team page — invites', () => {
  it('rejects an invalid email with an inline error and stores nothing', async () => {
    const user = userEvent.setup()
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    await user.type(screen.getByLabelText('Email address'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Send invite' }))
    expect(
      screen.getByText('"not-an-email" is not a valid email address.'),
    ).toBeInTheDocument()
    const invites = screen.getByRole('table', { name: /Invites/ })
    expect(within(invites).queryByText('not-an-email')).not.toBeInTheDocument()
  })

  it('rejects a duplicate member email and a duplicate pending invite', async () => {
    const user = userEvent.setup()
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    const email = screen.getByLabelText('Email address')
    const send = screen.getByRole('button', { name: 'Send invite' })
    await user.type(email, 'member@vantage.demo')
    await user.click(send)
    expect(
      screen.getByText('"member@vantage.demo" is already a member of this workspace.'),
    ).toBeInTheDocument()
    await user.clear(email)
    await user.type(email, 'nina@vantage.demo')
    await user.click(send)
    expect(
      screen.getByText('"nina@vantage.demo" already has a pending invite.'),
    ).toBeInTheDocument()
  })

  it('stores a valid invite as pending, labels it demo-only, and logs it', async () => {
    const user = userEvent.setup()
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    await user.type(screen.getByLabelText('Email address'), 'new-teammate@example.com')
    await user.click(screen.getByRole('button', { name: 'Send invite' }))
    expect(
      screen.getByText(/Invite saved as pending\. No email was sent/),
    ).toBeInTheDocument()
    const invites = screen.getByRole('table', { name: /Invites/ })
    expect(within(invites).getByText('new-teammate@example.com')).toBeInTheDocument()
    expect(within(invites).getAllByText('Pending')).toHaveLength(3)
    const log = screen.getByLabelText('Activity log entries')
    expect(
      within(log).getByText(/invited new-teammate@example\.com as member/),
    ).toBeInTheDocument()
  })
})

describe('Team page — roles & permissions matrix', () => {
  it('renders the matrix, grounded in the real guards', async () => {
    renderTeamPage()
    await screen.findByRole('table', { name: /Workspace members/ })
    const matrix = screen.getByRole('table', { name: /Roles and permissions matrix/ })
    const settingsRow = within(matrix).getByText('Open Settings').closest('tr')
    expect(settingsRow).toHaveTextContent('Yes')
    expect(settingsRow).toHaveTextContent('Yes')
    expect(settingsRow).toHaveTextContent('No')
    expect(
      within(matrix).getByText(/RequireRole \['admin', 'member'\] on \/settings/),
    ).toBeInTheDocument()
  })
})
