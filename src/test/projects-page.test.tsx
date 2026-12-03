import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { demoUsers } from '../auth/demoUsers'
import { ToastProvider } from '../components/ui/Toast'
import { DataProvider } from '../data/DataProvider'
import ProjectsPage from '../pages/ProjectsPage'

beforeEach(() => {
  sessionStorage.clear()
  sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
})

afterEach(() => {
  sessionStorage.clear()
})

function renderProjectsPage() {
  return render(
    <MemoryRouter initialEntries={['/projects']}>
      <AuthProvider>
        <DataProvider>
          <ToastProvider>
            <Routes>
              <Route path="/projects" element={<ProjectsPage />} />
            </Routes>
          </ToastProvider>
        </DataProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('Projects page', () => {
  it('renders the board with three columns and seeded cards', async () => {
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument()
    expect(screen.getByLabelText('To do column, 5 work items')).toBeInTheDocument()
    expect(screen.getByLabelText('Doing column, 4 work items')).toBeInTheDocument()
    expect(screen.getByLabelText('Done column, 3 work items')).toBeInTheDocument()
    const card = screen.getByLabelText(
      'Prototype the guided setup checklist, To do',
    )
    expect(within(card).getByText('high priority')).toBeInTheDocument()
    expect(within(card).getByText('Due Dec 16, 2026')).toBeInTheDocument()
    expect(within(card).getByText('Northwind onboarding revamp')).toBeInTheDocument()
  })

  it('creates a work item from the form and shows it in To do', async () => {
    const user = userEvent.setup()
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    await user.type(
      screen.getByLabelText('New work item title'),
      'Draft the onboarding checklist',
    )
    await user.click(screen.getByRole('button', { name: 'Add work item' }))
    expect(
      screen.getByLabelText('To do column, 6 work items'),
    ).toBeInTheDocument()
    expect(screen.getByText('Draft the onboarding checklist')).toBeInTheDocument()
    expect(
      screen.getByLabelText('Draft the onboarding checklist, To do'),
    ).toBeInTheDocument()
  })

  it('rejects creating a work item with a blank title', async () => {
    const user = userEvent.setup()
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    await user.click(screen.getByRole('button', { name: 'Add work item' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Give the work item a title.',
    )
    expect(
      screen.getByLabelText('To do column, 5 work items'),
    ).toBeInTheDocument()
  })

  it('moves a card with the keyboard move button and updates the board', async () => {
    const user = userEvent.setup()
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    await user.click(
      screen.getByRole('button', {
        name: 'Move Prototype the guided setup checklist to Doing',
      }),
    )
    await screen.findByLabelText(
      'Prototype the guided setup checklist, Doing',
    )
    expect(screen.getByLabelText('To do column, 4 work items')).toBeInTheDocument()
    expect(screen.getByLabelText('Doing column, 5 work items')).toBeInTheDocument()
    // The move is announced to assistive technology.
    expect(screen.getByRole('status')).toHaveTextContent(
      'Moved Prototype the guided setup checklist to Doing.',
    )
  })

  it('disables the move buttons at the ends of the board', async () => {
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    const doneCard = screen.getByLabelText(
      'Map the current onboarding flow, Done',
    )
    expect(
      within(doneCard).getByRole('button', {
        name: 'Done: Map the current onboarding flow is already in the last column',
      }),
    ).toBeDisabled()
    const todoCard = screen.getByLabelText(
      'Prototype the guided setup checklist, To do',
    )
    expect(
      within(todoCard).getByRole('button', {
        name: 'To do: Prototype the guided setup checklist is already in the first column',
      }),
    ).toBeDisabled()
  })

  it('moves a card by drag-and-drop to the Done column', async () => {
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    const card = screen.getByLabelText(
      'Prototype the guided setup checklist, To do',
    )
    const dataTransfer = {
      data: '',
      setData(_type: string, value: string) {
        this.data = value
      },
      getData() {
        return this.data
      },
      effectAllowed: 'move',
    }
    fireEvent.dragStart(card, { dataTransfer })
    const doneColumn = screen.getByLabelText('Done column, 3 work items')
    fireEvent.drop(doneColumn, { dataTransfer })
    await screen.findByLabelText(
      'Prototype the guided setup checklist, Done',
    )
    expect(screen.getByLabelText('Done column, 4 work items')).toBeInTheDocument()
  })

  it('shows the cycle burndown with a data table, including an empty cycle', async () => {
    const user = userEvent.setup()
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    await user.click(screen.getByRole('tab', { name: 'Cycles' }))
    await screen.findByText(/Cycle 7 — December launch push runs/)
    expect(
      screen.getByRole('img', { name: /Burndown for Cycle 7/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('table', {
        name: /Burndown for Cycle 7 — December launch push/,
      }),
    ).toBeInTheDocument()
    await user.selectOptions(
      screen.getByLabelText('Cycle'),
      'Cycle 9 — Planning (empty)',
    )
    await screen.findByText(/has no work items yet/)
    expect(
      screen.getByRole('img', { name: /Burndown for Cycle 9/ }),
    ).toBeInTheDocument()
  })

  it('shows the list view with all work items in a table', async () => {
    const user = userEvent.setup()
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    await user.click(screen.getByRole('tab', { name: 'List' }))
    const table = await screen.findByRole('table', { name: /All work items/ })
    expect(within(table).getAllByRole('row')).toHaveLength(13) // header + 12 items
    expect(
      within(table).getByText('Fix the launch-blocking login crash'),
    ).toBeInTheDocument()
  })

  it('shows module progress roll-ups per project', async () => {
    const user = userEvent.setup()
    renderProjectsPage()
    await screen.findByText('Map the current onboarding flow')
    await user.click(screen.getByRole('tab', { name: 'Modules' }))
    const northwind = await screen.findByLabelText(
      'Northwind onboarding revamp module progress',
    )
    expect(
      within(northwind).getByRole('progressbar', {
        name: 'Northwind onboarding revamp progress: 33% complete',
      }),
    ).toHaveAttribute('aria-valuenow', '33')
    expect(within(northwind).getByText(/1 of 3 work items done/)).toBeInTheDocument()
    const beacon = screen.getByLabelText('Beacon mobile app launch module progress')
    expect(
      within(beacon).getByRole('progressbar', {
        name: 'Beacon mobile app launch progress: 0% complete',
      }),
    ).toHaveAttribute('aria-valuenow', '0')
  })
})
