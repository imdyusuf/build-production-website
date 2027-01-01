#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { chromiumDriver, localOrigin, validateRoute } from './check-site.mjs'

const usage = [
  'node check-journeys.mjs http://127.0.0.1:4173 --plan journeys.json --tests journeys.mjs --revision BUILD_ID',
  'Runs trusted, project-owned JavaScript tests against isolated local test data.',
  'Omit --tests to see outstanding requirements without executing test code.',
  'Exit 0 = required checks passed, 1 = failed or blocked, 2 = invalid setup.',
].join('\n')
const phases = ['success', 'recovery']
const safeName = /^[a-z][a-z0-9_-]{0,79}$/i
const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value)
const scalar = (value) =>
  typeof value === 'boolean' ||
  Number.isFinite(value) ||
  (typeof value === 'string' && value.length <= 160 && value.trim().length > 0)

export function validateJourneyPlan({ origin, revision, plan }) {
  const base = localOrigin(origin)
  if (typeof revision !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,127}$/i.test(revision)) {
    throw Error(
      'Supply a revision or build ID using letters, numbers, dots, underscores and hyphens.',
    )
  }
  if (!Array.isArray(plan) || !plan.length)
    throw Error('Provide a nonempty array of required journeys.')
  const seen = new Set()
  for (const row of plan) {
    if (
      !isObject(row) ||
      typeof row.id !== 'string' ||
      !safeName.test(row.id) ||
      seen.has(row.id)
    ) {
      throw Error('Each journey requires a unique, short alphanumeric ID starting with a letter.')
    }
    seen.add(row.id)
    validateRoute(row.route, base)
    if (Object.hasOwn(row, 'timezoneId')) {
      if (typeof row.timezoneId !== 'string' || !row.timezoneId.trim()) throw Error('Expected a browser time zone.')
      new Intl.DateTimeFormat('en', { timeZone: row.timezoneId })
    }
    if (Object.keys(row).some((k) => !['id', 'route', 'timezoneId', ...phases].includes(k)))
      throw Error('Unknown plan field for ' + row.id)
    for (const phase of phases) {
      const fields = row[phase]
      if (
        !isObject(fields) ||
        !Object.keys(fields).length ||
        !Object.entries(fields).every(([k, v]) => safeName.test(k) && scalar(v))
      ) {
        throw Error('Provide nonempty scalar expectations for ' + row.id + '.' + phase)
      }
    }
  }
  return base.origin
}

// A stable fingerprint links the checked expectations to the agreed plan.
// Keep actual values and customer data out of the evidence file.
export function journeyContract(item) {
  const sorted = phases.map(phase => Object.keys(item[phase]).sort().map(key => [key, item[phase][key]]))
  const payload = [item.id, item.route, item.timezoneId ?? null, ...sorted]
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex')
}

async function measure(browser, origin, item, scenario, test, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    serviceWorkers: 'block',
    baseURL: origin,
    timezoneId: item.timezoneId,
  })
  const fields = Object.keys(item[scenario])
  const base = { id: item.id, scenario, fields, contract: journeyContract(item) }
  let timer
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(9000)
    const problems = new Set()
    page.on('pageerror', () => problems.add('uncaught-error'))
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame() && !frame.url().startsWith(origin + '/'))
        problems.add('left-preview')
    })
    // Block unplanned third-party requests in the test browser. Test code itself must be trusted.
    await context.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue()
      problems.add('outside-request')
      return route.abort()
    })
    const start = new URL(item.route, origin)
    const response = await page.goto(start.href)
    if (!response?.ok() || page.url().replace(/\/$/, '') !== start.href.replace(/\/$/, '')) {
      return { ...base, status: 'failed', reason: 'unexpected-start-page' }
    }
    const actual = await Promise.race([
      Promise.resolve().then(() => test({ page, origin })),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('time budget')), 30000)
      }),
    ])
    if (!isObject(actual)) return { ...base, status: 'blocked', reason: 'missing-observations' }
    const missing = fields.filter((k) => !Object.hasOwn(actual, k) || actual[k] === undefined)
    const mismatches = fields.filter((k) => !missing.includes(k) && actual[k] !== item[scenario][k])
    const status =
      mismatches.length || problems.size ? 'failed' : missing.length ? 'blocked' : 'passed'
    // Evidence keys only. Customer data and error text stay out of the report.
    return { ...base, status, missing, mismatches, issues: [...problems] }
  } catch {
    return { ...base, status: 'failed', reason: 'navigation-test-or-timeout' }
  } finally {
    clearTimeout(timer)
    await context.close()
  }
}

export async function runJourneys({ origin, revision, plan, tests = {}, width = 390 }) {
  const base = validateJourneyPlan({ origin, revision, plan })
  if (!Number.isInteger(width) || width < 240 || width > 4096)
    throw Error('Choose a CSS width from 240 to 4096.')
  if (!isObject(tests)) throw Error('Expected a named export called tests.')
  const results = []
  let browser
  try {
    for (const item of plan) {
      for (const scenario of phases) {
        const group = Object.hasOwn(tests, item.id) ? tests[item.id] : undefined
        if (
          !isObject(group) ||
          !Object.hasOwn(group, scenario) ||
          typeof group[scenario] !== 'function'
        ) {
          results.push({ id: item.id, scenario, status: 'blocked', reason: 'missing-test' })
          continue
        }
        browser ??= await chromiumDriver().launch({
          executablePath: process.env.CHROMIUM_PATH || undefined,
        })
        results.push(await measure(browser, base, item, scenario, group[scenario], width))
      }
    }
  } finally {
    await browser?.close()
  }
  const count = (value) => results.filter((r) => r.status === value).length
  const passed = count('passed'),
    failed = count('failed'),
    blocked = count('blocked')
  return {
    scope: 'required-journeys',
    revision,
    width,
    status: failed ? 'failed' : blocked ? 'blocked' : 'passed',
    passed,
    failed,
    blocked,
    results,
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      plan: { type: 'string' },
      tests: { type: 'string' },
      revision: { type: 'string' },
      width: { type: 'string', default: '390' },
      help: { type: 'boolean' },
    },
  })
  if (values.help) return console.log(usage)
  if (positionals.length !== 1 || !values.plan || !values.revision) throw Error(usage)
  const origin = positionals[0]
  const plan = JSON.parse(await readFile(resolve(values.plan), 'utf8'))
  const config = { origin, plan, revision: values.revision, width: Number(values.width) }
  validateJourneyPlan(config)
  if (values.tests) {
    const mod = await import(pathToFileURL(resolve(values.tests)).href)
    if (!isObject(mod.tests)) throw Error('Expected a named export called tests.')
    config.tests = mod.tests
  }
  const result = await runJourneys(config)
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.status === 'passed' ? 0 : 1
}
if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(error.message.split('\n')[0])
    process.exitCode = 2
  })
}
