import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { session, sizes } from './browser.mjs'
import { checks } from './checks.mjs'

const root = import.meta.dirname
const require = createRequire(import.meta.url)
const conditions = ['without', 'with']
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const { values: args } = parseArgs({ options: {
  without: { type: 'string' }, with: { type: 'string' }, reverse: { type: 'boolean' },
  screens: { type: 'boolean' },
} })
const custom = args.with !== undefined || args.without !== undefined
if (custom && !(args.with && args.without)) throw Error('Supply both --without and --with project roots')

const stem = (custom ? 'comparison-local' : 'comparison') + (args.reverse ? '-reverse' : '')
const out = resolve('artifacts', stem + '.json')
const screens = resolve('artifacts', stem)
if (args.screens) await mkdir(screens, { recursive: true })
const inputs = {}
const seen = new Set()
for (const arm of conditions) {
  inputs[arm] = {}
  const directory = await realpath(args[arm] ?? join(root, 'pilot', arm))
  for (const site of Object.keys(checks)) {
    const path = join(directory, site, 'index.html')
    if (await realpath(path) !== path || seen.has(path)) throw Error('Supply distinct, unlinked site files')
    seen.add(path)
    const html = await readFile(path, 'utf8')
    if (!html.trim()) throw Error('Empty ' + arm + '/' + site)
    inputs[arm][site] = { html, sha256: hash(html) }
  }
}

const report = {
  protocol: 1,
  source: custom ? 'local' : 'pilot',
  node: process.version, playwright: require('playwright/package.json').version,
  axe: axe.version, inputs: {}, files: {}, sizes, reverse: Boolean(args.reverse), rows: [],
}
for (const file of ['brief.md', 'plan.md', 'browser.mjs', 'checks.mjs', 'run.mjs']) {
  report.files[file] = hash(await readFile(join(root, file)))
}
for (const arm of conditions) {
  report.inputs[arm] = Object.fromEntries(Object.entries(inputs[arm]).map(([key, val]) => [key, val.sha256]))
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  report.browser = browser.version()
  for (const [site, suite] of Object.entries(checks)) {
    for (const size of sizes) {
      const width = size[0]
      console.log('Checking', site, width)
      if (args.screens) {
        for (const arm of conditions) {
          const result = await session(browser, inputs[arm][site].html, site, size, {
            async run({ page }) {
              await page.evaluate(() => document.fonts.ready.then(() => undefined))
              const path = join(screens, [site, arm, width].join('-') + '.jpg')
              await page.screenshot({ path, type: 'jpeg', quality: 82, animations: 'disabled' })
            },
          })
          if (result.status !== 'pass') throw Error('Missing capture for ' + site)
        }
      }
      for (const [area, name, test] of suite) {
        const row = { site, width, area, name }
        // Alternate the first candidate. The evaluator receives only HTML and the task.
        const first = (report.rows.length + Number(report.reverse)) % 2
        for (const i of [first, 1 - first]) {
          const arm = conditions[i]
          row[arm] = await session(browser, inputs[arm][site].html, site, size, test)
        }
        report.rows.push(row)
      }
    }
  }
} finally {
  await browser.close()
}

if (report.rows.length !== 72 || new Set(report.rows.map(r => [r.site, r.width, r.name].join('/'))).size !== 72)
  throw Error('Expected 72 distinct pairs')
function totals(rows, arm) {
  const n = state => rows.filter(r => r[arm].status === state).length
  return n('pass') + '/' + rows.length + ' passed, ' + n('fail') + ' failed, ' + n('blocked') + ' blocked'
}
console.table([...new Set(report.rows.map(r => r.area))].map(area => {
  const rows = report.rows.filter(r => r.area === area)
  return { area, without: totals(rows, 'without'), with: totals(rows, 'with') }
}))
for (const row of report.rows) {
  for (const arm of conditions) {
    if (row[arm].status !== 'pass') console.log(arm, row.site, row.width, row.name, row[arm].status, row[arm].reason)
  }
}
await mkdir(resolve('artifacts'), { recursive: true })
await writeFile(out, JSON.stringify(report, null, 2) + '\n')
console.log('Wrote', out)
