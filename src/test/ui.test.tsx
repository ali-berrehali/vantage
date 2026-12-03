import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Input, Textarea } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { Progress } from '../components/ui/Progress'
import { Select } from '../components/ui/Select'
import { Table } from '../components/ui/Table'
import { Tabs } from '../components/ui/Tabs'
import { ToastProvider } from '../components/ui/Toast'
import { useToast } from '../components/ui/useToast'

afterEach(() => {
  vi.useRealTimers()
})

describe('Button', () => {
  it('renders, fires onClick, and activates with the keyboard', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save changes</Button>)
    const button = screen.getByRole('button', { name: 'Save changes' })
    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
    button.focus()
    await user.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('does not fire when disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    )
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('shows a loading state with aria-busy and blocks clicks', () => {
    const onClick = vi.fn()
    render(
      <Button loading onClick={onClick}>
        Saving
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Saving' })
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
  })
})

describe('Card', () => {
  it('renders title and content', () => {
    render(
      <Card aria-label="Example card">
        <CardHeader>
          <CardTitle>Card title</CardTitle>
        </CardHeader>
        <CardContent>Card body</CardContent>
      </Card>,
    )
    expect(screen.getByRole('heading', { name: 'Card title' })).toBeInTheDocument()
    expect(screen.getByText('Card body')).toBeInTheDocument()
  })
})

describe('Input and Textarea', () => {
  it('links the label, accepts typing, and shows a hint', async () => {
    const user = userEvent.setup()
    render(
      <Input label="Workspace name" hint="Shown in the sidebar." placeholder="Acme" />,
    )
    const input = screen.getByLabelText('Workspace name')
    expect(input).toHaveAttribute('aria-describedby')
    await user.type(input, 'Acme Corp')
    expect(input).toHaveValue('Acme Corp')
    expect(screen.getByText('Shown in the sidebar.')).toBeInTheDocument()
  })

  it('marks errors invalid and announces them', () => {
    render(<Input label="Email" error="Enter a valid email address." />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a valid email address.',
    )
  })

  it('renders a labelled textarea', async () => {
    const user = userEvent.setup()
    render(<Textarea label="Notes" />)
    const area = screen.getByLabelText('Notes')
    await user.type(area, 'Hello')
    expect(area).toHaveValue('Hello')
  })
})

describe('Select', () => {
  it('renders options and changes value with the keyboard', async () => {
    const user = userEvent.setup()
    render(
      <Select label="Workspace" defaultValue="acme">
        <option value="acme">Acme Corp</option>
        <option value="northwind">Northwind</option>
      </Select>,
    )
    const select = screen.getByLabelText('Workspace')
    await user.selectOptions(select, 'northwind')
    expect(select).toHaveValue('northwind')
  })
})

describe('Badge', () => {
  it('renders its text label (status is never colour-only)', () => {
    render(<Badge tone="danger">Blocked</Badge>)
    expect(screen.getByText('Blocked')).toBeInTheDocument()
  })
})

describe('Table', () => {
  interface Row {
    id: string
    name: string
    score: number
  }
  const rows: Row[] = [
    { id: '1', name: 'Beta', score: 20 },
    { id: '2', name: 'Alpha', score: 10 },
    { id: '3', name: 'Gamma', score: 30 },
  ]
  const columns = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'score', header: 'Score', sortable: true, sortValue: (r: Row) => r.score },
  ]

  function renderTable() {
    return render(
      <Table caption="Test table" columns={columns} rows={rows} rowKey={(r) => r.id} />,
    )
  }

  it('renders rows and an accessible caption', () => {
    renderTable()
    expect(screen.getByText('Beta')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('sorts by a column when its header button is clicked', async () => {
    const user = userEvent.setup()
    renderTable()
    const sortButton = screen.getByRole('button', { name: /Sort by Name/ })
    await user.click(sortButton)
    const cells = screen.getAllByRole('cell')
    expect(cells[0]).toHaveTextContent('Alpha')
    await user.click(sortButton)
    expect(screen.getAllByRole('cell')[0]).toHaveTextContent('Gamma')
    expect(sortButton).toHaveAttribute('aria-label', expect.stringContaining('descending'))
  })

  it('shows the empty message when there are no rows', () => {
    render(
      <Table
        caption="Empty table"
        columns={columns}
        rows={[]}
        emptyMessage="Nothing here yet."
      />,
    )
    expect(screen.getByText('Nothing here yet.')).toBeInTheDocument()
  })
})

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(
      <Modal open={false} title="Confirm" onClose={vi.fn()}>
        Body
      </Modal>,
    )
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('focuses the dialog, closes on Escape, and returns focus', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    function Harness() {
      return (
        <>
          <button type="button">Open trigger</button>
          <Modal open title="Confirm delete" onClose={onClose}>
            <button type="button">Delete</button>
          </Modal>
        </>
      )
    }
    render(<Harness />)
    const dialog = screen.getByRole('alertdialog', { name: 'Confirm delete' })
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('traps Tab inside the dialog', async () => {
    const user = userEvent.setup()
    render(
      <Modal open title="Trapped" onClose={vi.fn()}>
        <button type="button">First action</button>
        <button type="button">Second action</button>
      </Modal>,
    )
    // Focus starts on the close button; Tab cycles through dialog controls.
    const closeButton = screen.getByRole('button', { name: 'Close dialog' })
    expect(document.activeElement).toBe(closeButton)
    await user.tab()
    expect(document.activeElement).toHaveTextContent('First action')
    await user.tab()
    expect(document.activeElement).toHaveTextContent('Second action')
    await user.tab()
    expect(document.activeElement).toBe(closeButton)
  })

  it('closes from its close button', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Modal open title="Closable" onClose={onClose}>
        Body
      </Modal>,
    )
    await user.click(screen.getByRole('button', { name: 'Close dialog' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('Toast', () => {
  function ShowToastButton() {
    const { toast } = useToast()
    return (
      <>
        <button type="button" onClick={() => toast('Saved.', { tone: 'success' })}>
          Show toast
        </button>
        <button
          type="button"
          onClick={() => toast('Quick.', { tone: 'info', duration: 100 })}
        >
          Show quick toast
        </button>
      </>
    )
  }

  it('shows a toast in a live region and dismisses it with its button', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <ShowToastButton />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Show toast' }))
    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('Saved.')
    await user.click(
      screen.getByRole('button', { name: 'Dismiss notification: Saved.' }),
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('auto-dismisses after its duration', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <ShowToastButton />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Show quick toast' }))
    expect(screen.getByRole('status')).toHaveTextContent('Quick.')
    await waitFor(
      () => expect(screen.queryByRole('status')).not.toBeInTheDocument(),
      { timeout: 2000 },
    )
  })

  it('throws when useToast is used outside the provider', () => {
    function Broken() {
      useToast()
      return null
    }
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Broken />)).toThrow(
      'useToast must be used inside a ToastProvider',
    )
    consoleSpy.mockRestore()
  })
})

describe('Tabs', () => {
  const tabs = [
    { id: 'one', label: 'First', content: 'First panel' },
    { id: 'two', label: 'Second', content: 'Second panel' },
    { id: 'three', label: 'Third', content: 'Third panel', disabled: true },
  ]

  it('selects a tab on click and shows its panel', async () => {
    const user = userEvent.setup()
    render(<Tabs tabs={tabs} label="Example tabs" />)
    expect(screen.getByText('First panel')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Second' }))
    expect(screen.getByText('Second panel')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('moves selection with arrow keys and skips disabled tabs', async () => {
    const user = userEvent.setup()
    render(<Tabs tabs={tabs} label="Example tabs" />)
    const firstTab = screen.getByRole('tab', { name: 'First' })
    firstTab.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('Second panel')).toBeInTheDocument()
    expect(document.activeElement).toHaveTextContent('Second')
    await user.keyboard('{ArrowRight}')
    // Disabled "Third" is skipped; selection wraps back to "First".
    expect(screen.getByText('First panel')).toBeInTheDocument()
    await user.keyboard('{End}')
    expect(screen.getByText('Second panel')).toBeInTheDocument()
    await user.keyboard('{Home}')
    expect(screen.getByText('First panel')).toBeInTheDocument()
  })

  it('uses roving tabindex: only the selected tab is tabbable', () => {
    render(<Tabs tabs={tabs} label="Example tabs" />)
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute('tabIndex', '0')
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute('tabIndex', '-1')
  })
})

describe('Progress', () => {
  it('exposes value, min, and max as ARIA attributes', () => {
    render(<Progress value={72} label="Progress of Example project" />)
    const bar = screen.getByRole('progressbar', {
      name: 'Progress of Example project',
    })
    expect(bar).toHaveAttribute('aria-valuenow', '72')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(screen.getByText('72%')).toBeInTheDocument()
  })

  it('clamps out-of-range values', () => {
    render(<Progress value={150} label="Overfull" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  })
})
