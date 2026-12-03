import type { AxeMatchers } from 'vitest-axe/matchers'

// vitest-axe's own extend-expect augments the legacy `Vi` namespace,
// which Vitest 3 no longer uses for assertions. Augment the `vitest`
// module directly so `toHaveNoViolations` type-checks in tests.
declare module 'vitest' {
  interface Assertion<T = unknown> extends AxeMatchers {}
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
