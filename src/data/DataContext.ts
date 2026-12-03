import { createContext } from 'react'
import type { DemoProviders } from './provider'

export const DataContext = createContext<DemoProviders | null>(null)
