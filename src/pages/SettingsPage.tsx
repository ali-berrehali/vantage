/**
 * Settings page (Phase 4, route /settings).
 *
 * Workspace settings and the plan & billing stub — all on the demo
 * dataset, read through the data providers. The workspace form is
 * validated inline and saved through the settings provider. Billing
 * is a stub, labelled as such everywhere it appears: switching plans
 * only changes the local demo subscription, no real payment is ever
 * processed, and no card is collected. Plan changes are admin-only:
 * the buttons are disabled for members (with the reason shown), and
 * the handler re-checks the role before writing.
 *
 * The route itself is guarded by RequireRole ['admin', 'member'] in
 * src/App.tsx, so viewers never reach this page — they get the
 * access-denied notice from the guard instead.
 */

import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { Badge, Button, Input, Progress, Select } from '../components/ui'
import { useToast } from '../components/ui/useToast'
import type { Member, Subscription, WorkspaceSettings } from '../data/demo'
import { useData } from '../data/useData'
import {
  buildPlanSwitchPatch,
  canChangePlan,
  computePlanUsage,
  formatMonthlyPrice,
  formatRenewalDate,
  PLANS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_TIMEZONES,
  timezoneLabel,
  validateWorkspaceSettings,
} from '../settings'

const statusTone: Record<Subscription['status'], 'success' | 'info' | 'warning' | 'neutral'> = {
  active: 'success',
  trialing: 'info',
  past_due: 'warning',
  cancelled: 'neutral',
}

const statusLabel: Record<Subscription['status'], string> = {
  active: 'Active',
  trialing: 'Trialing',
  past_due: 'Past due',
  cancelled: 'Cancelled',
}

interface SettingsData {
  settings: WorkspaceSettings
  subscription: Subscription
  members: Member[]
}

export default function SettingsPage() {
  const { user } = useAuth()
  const { settingsProvider, subscriptionProvider, memberProvider } = useData()
  const { toast } = useToast()
  const [data, setData] = useState<SettingsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const [workspaceName, setWorkspaceName] = useState('')
  const [defaultCurrency, setDefaultCurrency] = useState('USD')
  const [timezone, setTimezone] = useState('UTC')
  const [formErrors, setFormErrors] = useState<{
    workspaceName?: string
    defaultCurrency?: string
    timezone?: string
  }>({})
  const [settingsSaved, setSettingsSaved] = useState(false)

  const isAdmin = canChangePlan(user?.role)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      settingsProvider.list(),
      subscriptionProvider.list(),
      memberProvider.list(),
    ])
      .then(([settingsResult, subscriptionResult, memberResult]) => {
        if (cancelled) return
        const settings = settingsResult.items[0]
        const subscription = subscriptionResult.items[0]
        if (!settings || !subscription) {
          setError('Could not load settings data.')
          return
        }
        setData({ settings, subscription, members: memberResult.items })
        setWorkspaceName(settings.workspaceName)
        setDefaultCurrency(settings.defaultCurrency)
        setTimezone(settings.timezone)
      })
      .catch(() => {
        if (!cancelled) setError('Could not load settings data.')
      })
    return () => {
      cancelled = true
    }
  }, [settingsProvider, subscriptionProvider, memberProvider])

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault()
    if (!data) return
    const validation = validateWorkspaceSettings({
      workspaceName,
      defaultCurrency,
      timezone,
    })
    if (!validation.ok) {
      setFormErrors(validation.errors)
      setSettingsSaved(false)
      return
    }
    try {
      const updated = await settingsProvider.update(data.settings.id, {
        workspaceName: workspaceName.trim(),
        defaultCurrency,
        timezone,
      })
      setData((current) =>
        current ? { ...current, settings: updated } : current,
      )
      setFormErrors({})
      setSettingsSaved(true)
      setAnnouncement('Workspace settings saved.')
      toast('Workspace settings saved.', { tone: 'success' })
    } catch {
      toast('Could not save workspace settings.', { tone: 'error' })
    }
  }

  async function handlePlanSwitch(planName: string) {
    if (!data) return
    const plan = PLANS.find((p) => p.name === planName)
    if (!plan || plan.name === data.subscription.planName) return
    if (!canChangePlan(user?.role)) {
      toast('Only admins can change the billing plan.', { tone: 'error' })
      return
    }
    try {
      const updated = await subscriptionProvider.update(
        data.subscription.id,
        buildPlanSwitchPatch(plan),
      )
      setData((current) =>
        current ? { ...current, subscription: updated } : current,
      )
      setAnnouncement(
        `Plan changed to ${plan.name}. Demo only — no payment was processed.`,
      )
      toast(`Plan changed to ${plan.name}. Demo only — no payment was processed.`, {
        tone: 'success',
      })
    } catch {
      toast('Could not change the plan.', { tone: 'error' })
    }
  }

  if (error) {
    return (
      <div role="alert" className="py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-muted">{error}</p>
      </div>
    )
  }

  if (!data) {
    return (
      <p aria-busy="true" className="py-16 text-center text-sm text-ink-muted">
        Loading settings…
      </p>
    )
  }

  const usage = computePlanUsage(data.subscription, data.members)
  const otherPlans = PLANS.filter(
    (plan) => plan.name !== data.subscription.planName,
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Workspace settings and plan &amp; billing for{' '}
          {data.settings.workspaceName} — all on demo data.
        </p>
      </header>
      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>

      <section
        aria-label="Workspace settings"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Workspace settings</h2>
        <p className="mt-1 text-sm text-ink-muted">
          The name, default currency, and time zone used across this
          workspace. Saved through the settings provider.
        </p>
        <form onSubmit={handleSaveSettings} className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            label="Workspace name"
            type="text"
            value={workspaceName}
            onChange={(event) => {
              setWorkspaceName(event.target.value)
              setFormErrors((current) => ({ ...current, workspaceName: undefined }))
              setSettingsSaved(false)
            }}
            placeholder="Northwind"
            error={formErrors.workspaceName}
          />
          <Select
            label="Default currency"
            value={defaultCurrency}
            onChange={(event) => {
              setDefaultCurrency(event.target.value)
              setFormErrors((current) => ({ ...current, defaultCurrency: undefined }))
              setSettingsSaved(false)
            }}
            error={formErrors.defaultCurrency}
          >
            {SUPPORTED_CURRENCIES.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </Select>
          <Select
            label="Time zone"
            value={timezone}
            onChange={(event) => {
              setTimezone(event.target.value)
              setFormErrors((current) => ({ ...current, timezone: undefined }))
              setSettingsSaved(false)
            }}
            error={formErrors.timezone}
          >
            {SUPPORTED_TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>
                {timezoneLabel(zone)}
              </option>
            ))}
          </Select>
          <div className="flex items-end">
            <Button type="submit">Save settings</Button>
          </div>
        </form>
        {settingsSaved ? (
          <p role="status" className="mt-2 text-sm text-success-text">
            Workspace settings saved.
          </p>
        ) : null}
      </section>

      <section
        aria-label="Plan and billing"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Plan &amp; billing</h2>
        <p className="mt-1 text-sm text-ink-muted">
          The current plan, what it costs, and how much of it this
          workspace uses.
          <strong className="font-semibold text-ink">
            {' '}
            Demo only — no real payment is processed.
          </strong>{' '}
          No card is collected or stored anywhere in this app.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-md border border-line bg-surface-muted px-4 py-3">
            <p className="text-xs font-medium text-ink-muted">Current plan</p>
            <p className="mt-1 text-lg font-bold text-ink">
              {data.subscription.planName}
            </p>
            <Badge tone={statusTone[data.subscription.status]}>
              {statusLabel[data.subscription.status]}
            </Badge>
          </div>
          <div className="rounded-md border border-line bg-surface-muted px-4 py-3">
            <p className="text-xs font-medium text-ink-muted">Price</p>
            <p className="mt-1 text-lg font-bold text-ink">
              {formatMonthlyPrice(data.subscription.priceMonthly)}
              <span className="text-sm font-normal text-ink-muted"> / month</span>
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Renews {formatRenewalDate(data.subscription.renewalDate)}
            </p>
          </div>
          <div className="rounded-md border border-line bg-surface-muted px-4 py-3">
            <p className="text-xs font-medium text-ink-muted">Billing</p>
            <p className="mt-1 text-sm text-ink">
              Demo subscription — no invoice is issued and no card is on
              file.
            </p>
          </div>
        </div>

        <h3 className="mt-6 text-sm font-semibold text-ink">Plan usage</h3>
        <div className="mt-2 space-y-3">
          <div>
            <p className="text-sm text-ink">
              Seats: {usage.seatsUsed} of {usage.seatsIncluded} used
              {usage.seatsOverLimit ? ' — over the plan limit' : ''}
            </p>
            <Progress
              label={`Seats used: ${usage.seatsUsed} of ${usage.seatsIncluded}`}
              value={
                usage.seatsIncluded === 0
                  ? 0
                  : Math.round((usage.seatsUsed / usage.seatsIncluded) * 100)
              }
              displayValue={`${usage.seatsUsed} / ${usage.seatsIncluded}`}
            />
            {usage.seatsOverLimit ? (
              <p role="alert" className="mt-1 text-xs font-medium text-danger">
                This plan covers {usage.seatsIncluded} seats, but{' '}
                {usage.seatsUsed} members are active. Upgrade the plan or
                remove members to get back under the limit.
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-sm text-ink">
              Workspaces: {usage.workspacesUsed} of{' '}
              {usage.workspacesIncluded} used
            </p>
            <Progress
              label={`Workspaces used: ${usage.workspacesUsed} of ${usage.workspacesIncluded}`}
              value={
                usage.workspacesIncluded === 0
                  ? 0
                  : Math.round((usage.workspacesUsed / usage.workspacesIncluded) * 100)
              }
              displayValue={`${usage.workspacesUsed} / ${usage.workspacesIncluded}`}
            />
          </div>
        </div>

        <h3 className="mt-6 text-sm font-semibold text-ink">Change plan</h3>
        <p className="mt-1 text-sm text-ink-muted">
          Switching plans only changes this demo workspace.
          <strong className="font-semibold text-ink">
            {' '}
            Demo only — no payment is charged and no card is needed.
          </strong>
        </p>
        <ul className="mt-3 space-y-3">
          {otherPlans.map((plan) => (
            <li
              key={plan.name}
              className="flex flex-wrap items-center gap-3 rounded-md border border-line px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">
                  {plan.name} — {formatMonthlyPrice(plan.priceMonthly)}/month
                </p>
                <p className="text-xs text-ink-muted">
                  {plan.blurb} {plan.seatsIncluded} seats ·{' '}
                  {plan.workspacesIncluded} workspace
                  {plan.workspacesIncluded === 1 ? '' : 's'}.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={!isAdmin}
                onClick={() => void handlePlanSwitch(plan.name)}
              >
                Switch to {plan.name}
              </Button>
            </li>
          ))}
        </ul>
        {!isAdmin ? (
          <p className="mt-3 text-sm text-ink-muted">
            Only admins can change the billing plan. You are signed in as
            member, so the plan buttons are disabled.
          </p>
        ) : null}
      </section>
    </div>
  )
}
