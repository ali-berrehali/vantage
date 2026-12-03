/**
 * Bundle-size budget check (Phase 5).
 *
 * Reads the production build in dist/assets and fails when the JavaScript
 * or CSS exceeds its budget. Budgets were set from the measured Phase 5
 * baseline and are meant to catch regressions, not to squeeze the app.
 * Sizes are decimal kilobytes, matching Vite's build output:
 *
 *   JS  375.15 kB measured (112.24 kB gzip) -> budget 500 kB
 *   CSS  22.39 kB measured (  5.30 kB gzip) -> budget  50 kB
 *
 * Run with `npm run budget` (after `npm run build`).
 */
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const JS_BUDGET_BYTES = 500 * 1000
const CSS_BUDGET_BYTES = 50 * 1000

const assetsDir = new URL('../dist/assets', import.meta.url)

let jsBytes = 0
let cssBytes = 0
for (const file of readdirSync(assetsDir)) {
  const size = statSync(join(assetsDir.pathname, file)).size
  if (file.endsWith('.js')) jsBytes += size
  if (file.endsWith('.css')) cssBytes += size
}

const jsKb = (jsBytes / 1000).toFixed(2)
const cssKb = (cssBytes / 1000).toFixed(2)
console.log(`JS bundle:  ${jsKb} kB (budget ${JS_BUDGET_BYTES / 1000} kB)`)
console.log(`CSS bundle: ${cssKb} kB (budget ${CSS_BUDGET_BYTES / 1000} kB)`)

let failed = false
if (jsBytes > JS_BUDGET_BYTES) {
  console.error(`FAIL: JS bundle ${jsKb} kB exceeds the ${JS_BUDGET_BYTES / 1000} kB budget.`)
  failed = true
}
if (cssBytes > CSS_BUDGET_BYTES) {
  console.error(`FAIL: CSS bundle ${cssKb} kB exceeds the ${CSS_BUDGET_BYTES / 1000} kB budget.`)
  failed = true
}
if (failed) process.exit(1)
console.log('Bundle budget: OK')
