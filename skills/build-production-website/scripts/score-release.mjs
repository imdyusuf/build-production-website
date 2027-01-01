#!/usr/bin/env node
// Count required outcomes for a single revision. No network access or project code execution.
import { readFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { evaluateLimits, validateLimits, summarize } from './quality-metrics.mjs'
import { validateRoute } from './check-site.mjs'

const usage =
  'node score-release.mjs --revision BUILD_ID --plan release-plan.json [audit.json journeys.json reviews.json ...]'
const idOK = (value) => typeof value === 'string' && /^[a-z0-9][a-z0-9._-]{0,127}$/i.test(value)
const validWidth = (value) => Number.isInteger(value) && value >= 240 && value <= 4096
const statuses = ['passed', 'failed', 'blocked']
const scopes = ['local-automated-checks', 'required-journeys', 'release-review', 'visual-comparison']
const object = (value) => !!value && typeof value === 'object' && !Array.isArray(value)
const validFields = (row, keys) =>
  Object.keys(row).every((k) => ['id', 'kind', ...keys].includes(k))

function validate(plan, revision, reports) {
  if (!idOK(revision) || !Array.isArray(plan) || !plan.length)
    throw Error('Expected a build ID and nonempty plan.')
  const ids = new Set()
  for (const item of plan) {
    if (!object(item) || !idOK(item.id) || ids.has(item.id))
      throw Error('Expected unique short requirement IDs.')
    ids.add(item.id)
    if (item.kind === 'review' && validFields(item, [])) continue
    if (!validWidth(item.width)) throw Error('Check plan kind and width.')
    if (item.kind === 'visual') {
      validateRoute(item.route, new URL('http://localhost'))
      if (!validFields(item, ['width', 'route', 'baseline', 'maxDiffPixels']) ||
          typeof item.baseline !== 'string' || !/^[0-9a-f]{64}$/.test(item.baseline) ||
          !Number.isSafeInteger(item.maxDiffPixels) || item.maxDiffPixels < 0)
        throw Error('Expected the reviewed visual baseline and pixel allowance.')
      continue
    }
    if (item.kind === 'journey' && idOK(item.journey) &&
        validFields(item, ['width', 'journey', 'contract', 'fields'])) {
      if ('contract' in item || 'fields' in item) {
        const fields = item.fields
        if (typeof item.contract !== 'string' || !/^[0-9a-f]{64}$/.test(item.contract) ||
            !object(fields) || Object.keys(fields).length !== 2 ||
            !['success', 'recovery'].every(phase =>
              Array.isArray(fields[phase]) && fields[phase].length &&
              fields[phase].every(idOK) && new Set(fields[phase]).size === fields[phase].length))
          throw Error('Invalid journey contract or required observation fields.')
      }
      continue
    }
    if (
      item.kind !== 'audit' ||
      !validFields(item, ['route', 'width', 'limits', 'interaction', 'lighthouseRuns', 'assets'])
    )
      throw Error('Unexpected requirement fields.')
    validateRoute(item.route, new URL('http://localhost'))
    if (item.limits !== undefined) validateLimits(item.limits)
    for (const key of ['assets', 'interaction'])
      if (key in item && typeof item[key] !== 'boolean') throw Error('Use boolean flags.')
    if (item.lighthouseRuns !== undefined && ![1, 3, 5].includes(item.lighthouseRuns))
      throw Error('Bad Lighthouse sample count.')
  }
  if (
    !Array.isArray(reports) ||
    reports.some((r) => !object(r) || !scopes.includes(r.scope) || !idOK(r.revision))
  )
    throw Error('Invalid report envelope.')
}

function auditStatus(item, report) {
  const checks = report.checks
  if (
    !Array.isArray(checks) ||
    !checks.length ||
    checks.some((c) => !object(c) || !statuses.includes(c.status))
  )
    return 'blocked'
  if (report.status === 'failed' || checks.some((c) => c.status === 'failed')) return 'failed'
  const required = ['route', 'images', 'vitals', 'axe-initial']
  if (item.interaction || item.limits?.inpMs !== undefined)
    required.push('interaction', 'axe-changed')
  if (item.assets) required.push('build-inventory')
  if (item.lighthouseRuns) required.push('lighthouse-run')
  if (
    report.status !== 'passed' ||
    !Array.isArray(report.issues) ||
    report.issues.length ||
    checks.some((c) => c.status !== 'passed') ||
    required.some((k) => checks.filter((c) => c.key === k).length !== 1)
  )
    return 'blocked'
  if (
    !Number.isFinite(report.vitals?.lcpMs) ||
    !Number.isFinite(report.vitals?.cls) ||
    !report.images
  )
    return 'blocked'
  if (required.includes('interaction') && !Number.isFinite(report.vitals.inpMs)) return 'blocked'
  if (item.assets && !report.build) return 'blocked'
  for (const state of required.includes('interaction') ? ['initial', 'changed'] : ['initial']) {
    const a = report.accessibility?.[state]
    if (!a?.passedRules || !Array.isArray(a.violations)) return 'blocked'
    if (a.violations.length) return 'failed'
  }
  if (item.lighthouseRuns && !(report.lighthouse?.samples?.length >= item.lighthouseRuns))
    return 'blocked'
  return item.limits ? summarize(evaluateLimits(report, item.limits)).status : 'passed'
}

function verdict(item, current) {
  if (item.kind === 'visual') {
    const rows = current.filter(r => r.scope === 'visual-comparison' && Array.isArray(r.results))
      .flatMap(r => r.results).filter(row => row?.id === item.id)
    if (rows.length !== 1) return 'blocked'
    const [row] = rows
    if (['width', 'route', 'baseline', 'maxDiffPixels'].some(key => row[key] !== item[key]))
      return 'blocked'
    if (row.status === 'failed') return 'failed'
    if (row.status !== 'passed' || !Number.isSafeInteger(row.pixels) || row.pixels < 0 ||
        !Array.isArray(row.issues) || typeof row.dimensionsChanged !== 'boolean' ||
        !object(row.boxes) || !['reference', 'current', 'difference'].every(k =>
          row.images?.[k] === item.id + '-' + k + '.png')) return 'blocked'
    return row.pixels > item.maxDiffPixels || row.dimensionsChanged || row.issues.length ? 'failed' : 'passed'
  }
  if (item.kind === 'review') {
    const entries = current
      .filter((r) => r.scope === 'release-review' && Array.isArray(r.results))
      .flatMap((r) => r.results)
      .filter((row) => row?.id === item.id)
    if (entries.some((row) => row.status === 'failed')) return 'failed'
    const [row] = entries
    return entries.length === 1 &&
      row.status === 'passed' &&
      typeof row.evidence === 'string' &&
      row.evidence.trim()
      ? 'passed'
      : 'blocked'
  }
  const matching = current.filter(
    (r) =>
      r.width === item.width &&
      (item.kind === 'audit'
        ? r.scope === 'local-automated-checks' && r.route === item.route
        : r.scope === 'required-journeys' &&
          Array.isArray(r.results) &&
          r.results.some((row) => row?.id === item.journey)),
  )
  if (matching.length !== 1) return 'blocked'
  const [report] = matching
  if (item.kind === 'audit') return auditStatus(item, report)
  const rows = report.results.filter((row) => row?.id === item.journey)
  if (rows.some((row) => row.status === 'failed')) return 'failed'
  if (rows.length !== 2) return 'blocked'
  for (const scenario of ['success', 'recovery']) {
    const row = rows.find((r) => r.scenario === scenario)
    if (
      row?.status !== 'passed' ||
      !Array.isArray(row.fields) ||
      !row.fields.length ||
      (item.contract && (row.contract !== item.contract ||
        row.fields.length !== item.fields[scenario].length ||
        !item.fields[scenario].every(key => row.fields.includes(key)))) ||
      ['missing', 'mismatches', 'issues'].some((k) => !Array.isArray(row[k]) || row[k].length)
    )
      return 'blocked'
  }
  return 'passed'
}

export function scoreRelease(plan, revision, reports = []) {
  validate(plan, revision, reports)
  const current = reports.filter((r) => r.revision === revision)
  const results = plan.map((item) => ({ id: item.id, status: verdict(item, current) }))
  return {
    scope: 'required-release-checks',
    revision,
    staleReports: reports.length - current.length,
    ...summarize(results),
    results,
  }
}
async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { help: { type: 'boolean' }, revision: { type: 'string' }, plan: { type: 'string' } },
  })
  if (values.help) return console.log(usage)
  if (!values.plan || !values.revision) throw Error(usage)
  async function json(file) {
    try {
      return JSON.parse(await readFile(file, 'utf8'))
    } catch {
      throw Error('Unable to read plan or evidence JSON.')
    }
  }
  const result = scoreRelease(
    await json(values.plan),
    values.revision,
    await Promise.all(positionals.map(json)),
  )
  console.log(JSON.stringify(result, null, 2))
  process.exitCode = result.status === 'passed' ? 0 : 1
}
if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(error.message.split('\n')[0])
    process.exitCode = 2
  })
}
