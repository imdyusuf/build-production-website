import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { cases, judge } from './judge.mjs'
import { openPage, service } from './service.mjs'

const { values } = parseArgs({ options: {
  reverse: { type: 'boolean' }, verify: { type: 'boolean' }, screens: { type: 'boolean' },
  pair: { type: 'boolean' }, retest: { type: 'boolean' },
} })
if (values.pair && values.retest) throw Error('Select either --pair or --retest')
const arms = [
  ...(!values.retest ? ['without', 'released'] : []),
  ...(!values.pair ? ['revised'] : []),
]
const read = file => readFile(join(import.meta.dirname, file), 'utf8')
const widths = [390, 1440]
const metadata = {
  playwright: createRequire(import.meta.url)('playwright/package.json').version,
  axe: axe.version, sha256: {},
}
const apps = {}
async function fingerprint(file) {
  const body = await read(file)
  metadata.sha256[file] = createHash('sha256').update(body).digest('hex')
  return body
}
for (const file of ['brief.md', 'plan.md', 'service.mjs', 'judge.mjs', 'run.mjs']) await fingerprint(file)
for (const arm of arms) {
  const html = await fingerprint('submissions/' + arm + '.html')
  await fingerprint('submissions/' + arm + '.mjs')
  apps[arm] = { html, adapter: await import('./submissions/' + arm + '.mjs') }
}

function outcomes(rows) {
  const expected = {}
  for (const width of widths) {
    for (const name of cases) {
      const matches = rows.filter(row => row.width === width && row.name === name)
      assert.equal(matches.length, 1, 'Missing or duplicate observation')
      for (const arm of arms) {
        const value = matches[0][arm]
        assert.ok(['pass', 'fail', 'blocked'].includes(value.status))
        if (value.status !== 'pass') assert.ok(value.reason)
        expected[[arm, width, name].join('/')] = value.status
      }
    }
  }
  assert.equal(rows.length, cases.length * widths.length)
  return expected
}
const record = values.verify ? JSON.parse(await read('results.json')) : null
if (record) {
  for (const [file, digest] of Object.entries(metadata.sha256))
    assert.equal(digest, record.sha256[file], 'Source differs from published run: ' + file)
}

const stem = 'booking' + (values.pair ? '-pair' : values.retest ? '-retest' : '') +
  (values.reverse ? '-reverse' : '')
const path = join('artifacts', stem)
await mkdir('artifacts', { recursive: true })
if (values.screens) await mkdir(path, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const rows = []
try {
  metadata.chromium = browser.version()
  for (const width of widths) {
    if (values.screens) {
      for (const arm of arms) {
        const page = await openPage(browser, apps[arm].html, width, service('book'))
        await apps[arm].adapter.open(page)
        await page.waitForTimeout(500)
        await page.screenshot({ path: join(path, arm + '-' + width + '.jpg'), quality: 80, animations: 'disabled' })
        await page.context().close()
      }
    }
    // Swap sequence on replay, holding the scenario and browser settings fixed.
    for (const name of cases) {
      const row = { width, name }
      const order = [...arms]
      if (Boolean(rows.length % 2) !== Boolean(values.reverse)) order.reverse()
      for (const arm of order) {
        const { html, adapter } = apps[arm]
        row[arm] = await judge(browser, html, adapter, width, name)
      }
      rows.push(row)
      console.log(width, name, ...arms.map(arm => arm + '=' + row[arm].status))
    }
  }
} finally {
  await browser.close()
}

const measured = outcomes(rows)
await writeFile(path + '.json', JSON.stringify({ ...metadata, rows }, null, 2) + '\n')
for (const arm of arms) {
  const passed = rows.filter(row => row[arm].status === 'pass').length
  const both = cases.filter(name => widths.every(w => measured[[arm, w, name].join('/')] === 'pass'))
  console.log(arm, passed + '/' + rows.length, 'observations,', both.length + '/' + cases.length, 'at both widths')
}
if (record) {
  assert.deepEqual(measured, outcomes(record.rows))
  console.log('All selected statuses match the published run.')
}
