#!/usr/bin/env node
// Print reviewable JSON only. No generated tests, project writes or network calls.
import { realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { journeyContract, validateJourneyPlan } from './check-journeys.mjs'

const examples = {
  booking: [
    ['availability', { correctLocalDate: true, zoneVisible: true },
      { readFailureRecovered: true, emptyListExplained: true }],
    ['reservation', { records: 1, matchingReference: true, restoredOnReload: true },
      { conflictHandled: true, alternateConfirmed: true, records: 1 }],
    ['uncertain-save', { rejectedRecords: 0, retryRecords: 1 },
      { replyLostAfterCommit: true, restoredAfterInterruption: true, records: 1 }],
  ],
  inquiry: [
    ['delivery', { acceptedReceipts: 1, visiblyAcknowledged: true },
      { invalidReceipts: 0, unavailableReceipts: 0, retryReceipts: 1 }],
  ],
  collection: [
    ['selection', { savedAfterReload: true, removedAfterReload: true },
      { writeRejected: true, previousSelectionIntact: true, retryPersisted: true }],
  ],
  catalog: [
    ['browse', { linkRestoresFilter: true, matchingDetail: true },
      { emptyStateVisible: true, resetRestoresItems: true }],
  ],
}

const usage = [
  'node plan-journeys.mjs --profile booking|inquiry|collection|catalog --route /path [--timezone America/Los_Angeles]',
  'node plan-journeys.mjs --from reviewed.json [--widths 390,1440]',
  'Review the suggestions and adapt them to the real product. Only measured observations can satisfy a plan.',
].join('\n')

const validate = plan => validateJourneyPlan({ origin: 'http://127.0.0.1:4173', revision: 'draft', plan })

export function starter(profile, route, timezoneId) {
  if (!Object.hasOwn(examples, profile)) throw Error(usage)
  const plan = examples[profile].map(([id, success, recovery]) => ({
    id, route, ...(timezoneId === undefined ? {} : { timezoneId }),
    success: { ...success }, recovery: { ...recovery },
  }))
  validate(plan)
  return plan
}

export function requirements(plan, widths = [390, 1440]) {
  validate(plan)
  if (!Array.isArray(widths) || !widths.length || new Set(widths).size !== widths.length ||
      !widths.every(w => Number.isInteger(w) && w >= 240 && w <= 4096))
    throw Error('Use distinct integer widths between 240 and 4096.')
  return plan.flatMap(item => widths.map(width => ({
    id: item.id + '-' + width, kind: 'journey', journey: item.id, width,
    contract: journeyContract(item),
    fields: { success: Object.keys(item.success).sort(), recovery: Object.keys(item.recovery).sort() },
  })))
}

async function main() {
  const { values } = parseArgs({ options: {
    profile: { type: 'string' }, route: { type: 'string' }, timezone: { type: 'string' },
    from: { type: 'string' }, widths: { type: 'string' }, help: { type: 'boolean' },
  } })
  if (values.help) return console.log(usage)
  let output
  if ('from' in values) {
    if ('route' in values || 'profile' in values || 'timezone' in values) throw Error(usage)
    output = requirements(JSON.parse(await readFile(values.from, 'utf8')), values.widths?.split(',').map(Number))
  } else {
    if ('widths' in values || !values.route) throw Error(usage)
    output = starter(values.profile, values.route, values.timezone)
  }
  console.log(JSON.stringify(output, null, 2))
}

if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url)
  main().catch(error => { console.error(error.message.split('\n')[0]); process.exitCode = 2 })
