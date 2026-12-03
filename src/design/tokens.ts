/**
 * Design tokens — single source of truth for the workspace design system.
 *
 * These values mirror the CSS custom properties defined in `src/index.css`
 * (Tailwind v4 `@theme`). Components should use the Tailwind classes
 * (e.g. `bg-brand-500`, `text-ink-muted`) and only reach for this module
 * when a value is needed in TypeScript — for example chart colours.
 *
 * All values are original to this project.
 */

export const tokens = {
  color: {
    brand: {
      50: '#eef0fe',
      100: '#dfe2fd',
      200: '#c3c8fb',
      300: '#9ea4f7',
      400: '#7c7ce8',
      500: '#5b5bd6',
      600: '#4646b8',
      700: '#3a3a96',
      800: '#2e2e72',
      900: '#232354',
    },
    ink: '#131722',
    inkMuted: '#5b6472',
    inkFaint: '#5f6b7a',
    surface: '#ffffff',
    surfaceMuted: '#f6f7f9',
    surfaceSunken: '#eceef2',
    line: '#e4e7ec',
    success: '#16a34a',
    successText: '#166534',
    warning: '#b45309',
    warningText: '#92400e',
    danger: '#dc2626',
    dangerText: '#991b1b',
    info: '#0284c7',
    infoText: '#075985',
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 16,
    xl: 24,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  font: {
    sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  },
  /** Type scale (px): display / h1 / h2 / h3 / body / small / caption. */
  typeScale: {
    display: 32,
    h1: 24,
    h2: 20,
    h3: 16,
    body: 14,
    small: 12,
    caption: 11,
  },
} as const

export type Tokens = typeof tokens

/** Chart palette derived from the token set (used by the dashboard chart). */
export const chartPalette = [
  tokens.color.brand[500],
  tokens.color.info,
  tokens.color.success,
  tokens.color.warning,
  tokens.color.brand[300],
] as const
