import { useContext } from 'react'
import { DataContext } from './DataContext'
import type { DemoProviders } from './provider'

export function useData(): DemoProviders {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error('useData must be used inside a DataProvider')
  }
  return context
}
