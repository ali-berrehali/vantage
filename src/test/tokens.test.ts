import { describe, expect, it } from 'vitest'
import { chartPalette, tokens } from '../design/tokens'

/** WCAG relative luminance, per https://www.w3.org/TR/WCAG/#dfn-relative-luminance */
function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255)
  const linear = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  )
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = luminance(foreground)
  const l2 = luminance(background)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

describe('design tokens', () => {
  it('defines the brand scale used by the UI', () => {
    expect(tokens.color.brand[500]).toBe('#5b5bd6')
    expect(tokens.color.brand[600]).toBe('#4646b8')
    expect(tokens.color.brand[50]).toBe('#eef0fe')
  })

  it('defines ink, surface, and line neutrals', () => {
    expect(tokens.color.ink).toBe('#131722')
    expect(tokens.color.inkMuted).toBe('#5b6472')
    expect(tokens.color.surface).toBe('#ffffff')
    expect(tokens.color.surfaceMuted).toBe('#f6f7f9')
    expect(tokens.color.line).toBe('#e4e7ec')
  })

  it('defines status colours', () => {
    expect(tokens.color.success).toBe('#16a34a')
    expect(tokens.color.warning).toBe('#b45309')
    expect(tokens.color.danger).toBe('#dc2626')
    expect(tokens.color.info).toBe('#0284c7')
  })

  it('defines radius, spacing, and type scale', () => {
    expect(tokens.radius.md).toBe(10)
    expect(tokens.radius.lg).toBe(16)
    expect(tokens.spacing.md).toBe(16)
    expect(tokens.spacing.lg).toBe(24)
    expect(tokens.typeScale.h1).toBe(24)
    expect(tokens.typeScale.body).toBe(14)
  })

  it('derives the chart palette from the token set', () => {
    expect(chartPalette).toContain(tokens.color.brand[500])
    expect(chartPalette).toContain(tokens.color.success)
    expect(chartPalette.length).toBeGreaterThan(0)
  })

  it('defines darker text variants for status colours', () => {
    expect(tokens.color.successText).toBe('#166534')
    expect(tokens.color.warningText).toBe('#92400e')
    expect(tokens.color.dangerText).toBe('#991b1b')
    expect(tokens.color.infoText).toBe('#075985')
  })

  it('meets WCAG AA (>= 4.5:1) for every text-on-background token pair', () => {
    const { color } = tokens
    const pairs: Array<[string, string, string]> = [
      ['ink on white', color.ink, color.surface],
      ['ink-muted on white', color.inkMuted, color.surface],
      ['ink-muted on surface-muted', color.inkMuted, color.surfaceMuted],
      ['brand-700 on brand-50', color.brand[700], color.brand[50]],
      ['brand-700 on white', color.brand[700], color.surface],
      ['white on brand-500', color.surface, color.brand[500]],
      ['success text on success bg', color.successText, '#e7f6ec'],
      ['warning text on warning bg', color.warningText, '#fdf1e0'],
      ['danger text on danger bg', color.dangerText, '#fdecec'],
      ['info text on info bg', color.infoText, '#e6f3fb'],
    ]
    for (const [name, foreground, background] of pairs) {
      expect(
        contrastRatio(foreground, background),
        `${name} must meet AA`,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('ink-faint meets AA (4.5:1) for small text on every surface it is used on', () => {
    // Phase 5: the real-browser axe audit found ink-faint #8a93a3 (3.1:1)
    // used for 12px labels, captions, and placeholders — small text, so
    // 4.5:1 applies. The token is now #5f6b7a and must stay AA on white,
    // surface-muted, and surface-sunken.
    for (const background of [
      tokens.color.surface,
      tokens.color.surfaceMuted,
      tokens.color.surfaceSunken,
    ]) {
      expect(
        contrastRatio(tokens.color.inkFaint, background),
        `ink-faint on ${background} must meet AA`,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })
})
