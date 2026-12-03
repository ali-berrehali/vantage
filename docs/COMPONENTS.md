# Component library — usage

All components live in `src/components/ui/` and are exported from
`src/components/ui/index.ts`. Every component uses the design tokens
(`src/design/tokens.ts` / Tailwind classes from `src/index.css`), is
keyboard-operable, and shows the global `:focus-visible` ring. No
Storybook: these examples are the usage docs.

## Button

Variants `primary` (default), `secondary`, `ghost`, `danger`; sizes
`sm`, `md` (default), `lg`. `loading` shows a spinner, sets
`aria-busy`, and disables the button.

```tsx
import { Button } from './components/ui'

<Button onClick={save}>Save changes</Button>
<Button variant="secondary" size="sm" onClick={cancel}>Cancel</Button>
<Button variant="danger" loading={saving} onClick={remove}>Delete</Button>
```

## Card

A bordered surface panel with optional header/title/content/footer
sections.

```tsx
import { Card, CardContent, CardHeader, CardTitle } from './components/ui'

<Card aria-label="Revenue summary">
  <CardHeader>
    <CardTitle>Revenue</CardTitle>
  </CardHeader>
  <CardContent>Monthly recurring revenue is $48,290.</CardContent>
</Card>
```

## Input and Textarea

Labelled controls. The label is always visible and linked with
`htmlFor`; `hint` adds helper text, `error` sets `aria-invalid` and is
announced with `role="alert"`.

```tsx
import { Input, Textarea } from './components/ui'

<Input
  label="Workspace name"
  hint="Shown in the sidebar."
  value={name}
  onChange={(e) => setName(e.target.value)}
/>
<Input label="Email" type="email" error="Enter a valid email address." />
<Textarea label="Notes" rows={4} />
```

## Select

A labelled native `<select>` — full keyboard support (arrows,
type-ahead, Enter/Escape) with no custom menu logic.

```tsx
import { Select } from './components/ui'

<Select label="Workspace" value={ws} onChange={(e) => setWs(e.target.value)}>
  <option value="acme">Acme Corp</option>
  <option value="northwind">Northwind</option>
</Select>
```

## Badge

A status pill. Status is always carried by the text, never by colour
alone. Tones: `success`, `warning`, `danger`, `info`, `brand`,
`neutral` (default). Text uses the darker `-text` token variants so
the pair meets WCAG AA on its tinted background.

```tsx
import { Badge } from './components/ui'

<Badge tone="success">On track</Badge>
<Badge tone="danger">Blocked</Badge>
```

## Table

A generic semantic table with a required accessible `caption` and
sortable columns. Sortable headers render a real `<button>` with
`aria-sort` on the `<th>`; clicking toggles ascending → descending →
unsorted.

```tsx
import { Table } from './components/ui'

<Table
  caption="Top projects, sorted by progress"
  columns={[
    { key: 'name', header: 'Project', sortable: true },
    { key: 'owner', header: 'Owner', sortable: true },
    {
      key: 'progress',
      header: 'Progress',
      sortable: true,
      sortValue: (row) => row.progress,
      render: (row) => <Progress value={row.progress} label={`Progress of ${row.name}`} />,
    },
  ]}
  rows={projects}
  rowKey={(row) => row.id}
  emptyMessage="No projects yet."
/>
```

## Modal

`role="alertdialog"` with `aria-modal`, labelled by its `title`.
Escape closes it, Tab is trapped inside while open, and focus returns
to the element that opened it. Clicking the backdrop also closes it.

```tsx
import { useState } from 'react'
import { Button, Modal } from './components/ui'

const [open, setOpen] = useState(false)

<Button onClick={() => setOpen(true)}>Delete project</Button>
<Modal open={open} title="Delete project" onClose={() => setOpen(false)}>
  <p>This cannot be undone.</p>
  <Button variant="danger" onClick={confirmDelete}>Delete</Button>
</Modal>
```

## Toast

`ToastProvider` renders an `aria-live="polite"` region; `useToast()`
shows toasts that auto-dismiss after 5 seconds and have a
keyboard-reachable dismiss button.

```tsx
import { ToastProvider, useToast } from './components/ui'

// Wrap the app (once) in <ToastProvider>…</ToastProvider>.
function SaveButton() {
  const { toast } = useToast()
  return (
    <Button onClick={() => toast('Saved.', { tone: 'success' })}>
      Save
    </Button>
  )
}
// toast(message, { tone: 'info' | 'success' | 'error', duration: 5000 })
// duration: 0 keeps the toast until it is dismissed.
```

## Tabs

WAI-ARIA tabs pattern: roving tabindex, ArrowLeft/ArrowRight/Home/End
navigation with automatic activation, disabled tabs skipped.

```tsx
import { Tabs } from './components/ui'

<Tabs
  label="Project views"
  tabs={[
    { id: 'list', label: 'List', content: <ProjectList /> },
    { id: 'board', label: 'Board', content: <ProjectBoard /> },
  ]}
/>
```

## Progress

`role="progressbar"` with `aria-valuenow`/`min`/`max` and a visible
text value, so progress is never conveyed by the bar alone. Values
outside 0–100 are clamped.

```tsx
import { Progress } from './components/ui'

<Progress value={72} label="Progress of Northwind onboarding revamp" />
```
