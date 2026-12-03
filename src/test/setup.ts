import '@testing-library/jest-dom/vitest'
import 'vitest-axe/extend-expect'
import * as matchers from 'vitest-axe/matchers'
import { expect } from 'vitest'

expect.extend(matchers)

// Mirror the real page (index.html declares lang="en"); axe's
// html-has-lang rule would otherwise fail in the jsdom document.
document.documentElement.setAttribute('lang', 'en')
