import { useMemo, type ReactNode } from 'react'
import { DataContext } from './DataContext'
import { createDemoProviders, type DemoProviders } from './provider'

/**
 * Data provider component: supplies the workspace data providers to the
 * whole app. Views read KPIs, revenue, and projects through these
 * providers — never through raw arrays. Defaults to fresh demo
 * providers; tests can inject their own via the `providers` prop.
 */
export function DataProvider({
  children,
  providers,
}: {
  children: ReactNode
  providers?: DemoProviders
}) {
  const value = useMemo(() => providers ?? createDemoProviders(), [providers])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
