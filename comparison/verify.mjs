import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sizes } from './browser.mjs'
import { checks } from './checks.mjs'

const read = async path => JSON.parse(await readFile(path, 'utf8'))
const root = import.meta.dirname
const pilot = await read(join(root, 'pilot', 'results.json'))
const arms = ['without', 'with']
const digest = async file => createHash('sha256').update(await readFile(join(root, file))).digest('hex')
const key = ({ site, name, width }) => [site, name, width].join('/')

assert.equal(pilot.source, 'pilot')
assert.equal(pilot.protocol, 1)
assert.deepEqual(pilot.sizes, sizes)
for (const file of ['brief.md', 'plan.md', 'browser.mjs', 'checks.mjs', 'run.mjs']) {
  assert.equal(await digest(file), pilot.files[file], 'Changed input or evaluator at ' + file)
}
const required = new Set()
for (const [site, suite] of Object.entries(checks)) {
  for (const arm of arms) {
    const path = join('pilot', arm, site, 'index.html')
    assert.equal(await digest(path), pilot.inputs[arm][site], 'Changed pilot input at ' + path)
  }
  for (const [width] of sizes) {
    for (const [area, name] of suite) required.add(key({ site, width, name }) + '/' + area)
  }
}

function outcomes(report) {
  const missing = new Set(required)
  const results = {}
  for (const row of report.rows) {
    assert.ok(missing.delete(key(row) + '/' + row.area), 'Unexpected or repeated ' + key(row))
    for (const arm of arms) {
      const value = row[arm]
      assert.ok(['pass', 'blocked', 'fail'].includes(value.status))
      if (value.status !== 'pass') assert.ok(value.reason)
      results[key(row) + '/' + arm] = value.status
    }
  }
  assert.equal(missing.size, 0, 'Incomplete report')
  return results
}

const expected = outcomes(pilot)
console.log('Verified pilot inputs, evaluator and', Object.keys(expected).length, 'observations.')
for (const file of process.argv.slice(2)) {
  const report = await read(file)
  for (const property of ['protocol', 'inputs', 'files', 'sizes']) {
    assert.deepEqual(report[property], pilot[property], 'Mismatched ' + property)
  }
  assert.deepEqual(outcomes(report), expected, 'Replay outcome differences in ' + file)
  console.log('All outcomes reproduced in', file, 'with Chromium', report.browser)
}
