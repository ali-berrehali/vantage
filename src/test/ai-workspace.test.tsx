import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import CommandPalette from '../components/CommandPalette'
import { DataProvider } from '../data/DataProvider'
import { ToastProvider } from '../components/ui/Toast'
import { demoUsers } from '../auth/demoUsers'
import AiWorkspacePage from '../pages/AiWorkspacePage'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

afterEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  vi.restoreAllMocks()
})

function LocationProbe() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname}</p>
}

function renderAiWorkspace() {
  return render(
    <MemoryRouter initialEntries={['/ai-workspace']}>
      <DataProvider>
        <ToastProvider>
          <Routes>
            <Route path="/ai-workspace" element={<AiWorkspacePage />} />
          </Routes>
        </ToastProvider>
      </DataProvider>
    </MemoryRouter>,
  )
}

describe('AI Workspace page', () => {
  it('answers a grounded question and shows its citations', async () => {
    const user = userEvent.setup()
    renderAiWorkspace()
    await screen.findByText('AI Workspace')
    const input = screen.getByLabelText('Ask the AI assistant')
    await user.type(input, 'Which projects need attention today?')
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    await waitFor(() => {
      expect(screen.getAllByText(/Acme billing migration/)).toHaveLength(2)
    })
    expect(screen.getByText('Sources')).toBeInTheDocument()
    // Answer text and its citation both carry the same detail.
    expect(screen.getAllByText(/Acme billing migration: 45% complete/)).toHaveLength(2)
  })

  it('refuses a question with no grounding and says so', async () => {
    const user = userEvent.setup()
    renderAiWorkspace()
    await screen.findByText('AI Workspace')
    const input = screen.getByLabelText('Ask the AI assistant')
    await user.type(input, 'What is the weather in Paris?')
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    await waitFor(() => {
      expect(screen.getByText(/do not have workspace data/)).toBeInTheDocument()
    })
    expect(screen.getByText(/Not grounded in workspace data/)).toBeInTheDocument()
  })

  it('saves, re-runs, renames, and deletes a prompt', async () => {
    const user = userEvent.setup()
    renderAiWorkspace()
    await screen.findByText('AI Workspace')
    const input = screen.getByLabelText('Ask the AI assistant')
    await user.type(input, 'How is revenue doing?')
    await user.click(screen.getByRole('button', { name: 'Save prompt' }))
    // Title and question text are identical for a short prompt, so the
    // text appears twice (title + body) in the saved-prompt card.
    expect(await screen.findAllByText('How is revenue doing?')).toHaveLength(2)
    expect(JSON.parse(localStorage.getItem('vantage-saved-prompts-v1') ?? '[]')).toHaveLength(1)

    // Re-run the saved prompt.
    await user.click(screen.getByRole('button', { name: 'Run' }))
    await waitFor(() => {
      expect(screen.getByText(/Monthly recurring revenue is \$48,290/)).toBeInTheDocument()
    })

    // Rename.
    await user.click(screen.getByRole('button', { name: 'Rename' }))
    const renameInput = screen.getByLabelText('Rename prompt')
    await user.clear(renameInput)
    await user.type(renameInput, 'Revenue check')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Revenue check')).toBeInTheDocument()

    // Delete.
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.queryByText('Revenue check')).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('vantage-saved-prompts-v1') ?? '[]')).toHaveLength(0)
  })

  it('generates the weekly report and downloads it as Markdown', async () => {
    const user = userEvent.setup()
    // jsdom has no URL.createObjectURL: attach fakes for this test only
    // and remove them afterwards so later tests see the real URL.
    const createObjectURL = vi.fn(() => 'blob:fake')
    const revokeObjectURL = vi.fn()
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    renderAiWorkspace()
    await screen.findByText('AI Workspace')
    await user.click(
      screen.getByRole('button', { name: 'Generate weekly business summary' }),
    )
    expect(await screen.findByText('Weekly business summary')).toBeInTheDocument()
    expect(screen.getByText(/\$48,290/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Download weekly-business-summary/ }))
    expect(createObjectURL).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake')
    delete (URL as unknown as Record<string, unknown>).createObjectURL
    delete (URL as unknown as Record<string, unknown>).revokeObjectURL
  })

  it('generates the churn-risk report', async () => {
    const user = userEvent.setup()
    renderAiWorkspace()
    await screen.findByText('AI Workspace')
    await user.click(screen.getByRole('button', { name: 'Generate churn-risk summary' }))
    expect(await screen.findByText('Churn-risk summary')).toBeInTheDocument()
    expect(screen.getByText(/does not store per-account churn risk/)).toBeInTheDocument()
  })
})

describe('Command palette', () => {
  function renderPalette() {
    return render(
      <MemoryRouter initialEntries={['/']}>
        <DataProvider>
          <CommandPalette open onClose={() => undefined} />
          <Routes>
            <Route path="*" element={<LocationProbe />} />
          </Routes>
        </DataProvider>
      </MemoryRouter>,
    )
  }

  it('filters by typing and navigates with arrow keys + Enter', async () => {
    const user = userEvent.setup()
    renderPalette()
    const input = await screen.findByLabelText(
      'Search pages, actions, and workspace records',
    )
    await user.type(input, 'acme billing')
    expect(await screen.findByText('Acme billing migration')).toBeInTheDocument()
    // Arrow down then Enter runs the highlighted item.
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/projects')
    })
  })

  it('shows a no-results message for an unknown query', async () => {
    const user = userEvent.setup()
    renderPalette()
    const input = await screen.findByLabelText(
      'Search pages, actions, and workspace records',
    )
    await user.type(input, 'zzzz-no-match')
    expect(await screen.findByText(/No results for/)).toBeInTheDocument()
  })

  it('closes on Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <MemoryRouter initialEntries={['/']}>
        <DataProvider>
          <CommandPalette open onClose={onClose} />
        </DataProvider>
      </MemoryRouter>,
    )
    const input = await screen.findByLabelText(
      'Search pages, actions, and workspace records',
    )
    await user.click(input)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Dashboard attention insights', () => {
  it('lists what needs attention today with links to the record', async () => {
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    render(<App />)
    await screen.findByText('Monthly recurring revenue')
    const section = screen.getByLabelText('What needs attention today')
    expect(within(section).getByText('Beacon mobile app launch is blocked')).toBeInTheDocument()
    expect(within(section).getByText('Acme billing migration is at risk')).toBeInTheDocument()
    expect(within(section).getAllByText('View record')).toHaveLength(2)
  })

  it('opens the command palette with Ctrl+K and closes it with Escape', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem('vantage-demo-user', JSON.stringify(demoUsers[0]))
    render(<App />)
    await screen.findByText('Monthly recurring revenue')
    await user.keyboard('{Control>}k{/Control}')
    expect(
      await screen.findByLabelText('Search pages, actions, and workspace records'),
    ).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(
        screen.queryByLabelText('Search pages, actions, and workspace records'),
      ).not.toBeInTheDocument()
    })
  })
})
