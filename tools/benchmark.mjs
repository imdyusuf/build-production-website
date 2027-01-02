import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { start } from '../examples/serve.mjs'
import { chromium } from 'playwright'
import { inspectPage } from '../skills/build-production-website/scripts/check-site.mjs'
import { inspectRender } from '../skills/build-production-website/scripts/check-render.mjs'
import { runJourneys } from '../skills/build-production-website/scripts/check-journeys.mjs'
import { auditQuality } from '../skills/build-production-website/scripts/audit-quality.mjs'
import { requirements } from '../skills/build-production-website/scripts/plan-journeys.mjs'
import { scoreRelease } from '../skills/build-production-website/scripts/score-release.mjs'

const press = (page, name) => page.getByRole('button', { name, exact: true }).press('Enter')
const waitForText = (page, text) => page.getByText(text, { exact: true }).waitFor()
const selectSession = async (page) => {
  const input = page.getByLabel('10:00 am', { exact: true })
  await page.locator('fieldset:enabled').waitFor()
  await input.check()
}
async function reserve(page) {
  await selectSession(page)
  await press(page, 'Reserve a seat')
  await waitForText(page, 'Reserved for 10:00 am.')
}
async function ticket(page, site, recovery) {
  await selectSession(page)
  let unchanged
  if (recovery) {
    await page.route(
      '**/api/reservations',
      (route) => route.fulfill({ status: 503, body: 'Unavailable' }),
      { times: 1 },
    )
    await press(page, 'Reserve a seat')
    await waitForText(page, 'Could not verify the reservation. Check availability to retry.')
    unchanged = site.count() === 0
    await press(page, 'Check availability')
    await page.locator('fieldset:enabled').waitFor()
  }
  await reserve(page)
  const records = site.count()
  await page.reload()
  await waitForText(page, 'Reserved for 10:00 am.')
  const restored = site.count() === 1
  await press(page, 'Cancel reservation')
  await waitForText(page, 'Reservation cancelled.')
  assert.deepEqual(await inspectPage(page), [])
  return { records, restored, removed: site.count() === 0, ...(recovery ? { unchanged } : {}) }
}

const read = (page) => page.evaluate(() => localStorage.getItem('margin.pressure'))
const pressSave = (page) => press(page, 'Save Listen to the roller')
async function save(page) {
  await pressSave(page)
  await page.getByRole('button', { name: 'Remove Listen to the roller', exact: true }).waitFor()
}
async function bookmark(page, recovery) {
  let unchanged
  if (recovery) {
    await page.evaluate(() => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        Storage.prototype.setItem = write
        throw new DOMException('Simulated write failure', 'QuotaExceededError')
      }
    })
    await pressSave(page)
    await waitForText(page, 'Could not save the change. Try again.')
    unchanged = (await read(page)) === null
  }
  await save(page)
  const saved = (await read(page)) === '1'
  await press(page, 'Saved only 1')
  await page.reload()
  await page.locator('#filter[aria-pressed=true]').waitFor()
  const restored = (await page.getByRole('article').count()) === 1 && (await read(page)) === '1'
  await press(page, 'Remove Listen to the roller')
  await page.locator('#empty').waitFor()
  assert.ok(
    await page.locator('#filter').evaluate((filter) => document.activeElement === filter),
    'Removing the last saved note should return keyboard focus to Saved only',
  )
  await page.reload()
  await page.locator('#empty').waitFor()
  const removed = (await read(page)) === null
  await page.goBack()
  await page.locator('#register').waitFor()
  assert.equal(await page.getByRole('article').count(), 3)
  assert.deepEqual(await inspectPage(page), [])
  return { saved, restored, removed, ...(recovery ? { unchanged } : {}) }
}

async function lastSeat(browser) {
  const site = await start()
  const pages = await Promise.all([browser.newPage(), browser.newPage()])
  try {
    await Promise.all(
      pages.map(async (page) => {
        await page.goto(site.origin)
        await selectSession(page)
      }),
    )
    const responses = await Promise.all(
      pages.map(async (page) => {
        const pending = page.waitForResponse((r) => r.request().method() === 'POST')
        await press(page, 'Reserve a seat')
        const code = (await pending).status()
        await waitForText(
          page,
          code === 201
            ? 'Reserved for 10:00 am.'
            : 'That seat was just taken. Check the other session.',
        )
        return code
      }),
    )
    assert.equal(site.count(), 1)
    const winner = pages[responses.indexOf(201)]
    assert.deepEqual([...responses].sort(), [201, 409])
    const retry = await winner.evaluate(
      async () =>
        (await fetch('/api/reservations', { method: 'POST', headers: { 'X-Session': 'morning' } }))
          .status,
    )
    assert.equal(retry, 200)
    assert.equal(site.count(), 1)
    return { outcomes: responses.sort(), retry, records: site.count() }
  } finally {
    await Promise.all(pages.map((p) => p.close()))
    site.close()
  }
}

const targets = [
  {
    id: 'reserve',
    route: '/',
    text: 'After Hours',
    ready: 'fieldset:enabled',
    expected: { records: 1, restored: true, removed: true },
    action: reserve,
  },
  {
    id: 'save',
    route: '/margin/',
    text: 'Ink on paper.',
    ready: '#filter',
    expected: { saved: true, restored: true, removed: true },
    action: save,
  },
]
const release = createHash('sha256')
for (const path of [
  'serve.mjs',
  'press/index.html',
  'press/style.css',
  'press/app.js',
  'margin/index.html',
  'margin/style.css',
  'margin/dist/app.js',
]) {
  release.update(path).update(await readFile(new URL('../examples/' + path, import.meta.url)))
}
const revision = release.digest('hex').slice(0, 16)
const result = { revision, render: [], journeys: [], audits: [] }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const plan = []
try {
  result.browser = browser.version()
  result.lastSeat = await lastSeat(browser)
  const page = await browser.newPage()
  const site = await start()
  try {
    assert.equal((await page.goto(site.origin + '/missing')).status(), 404)
    await page.goto(site.origin)
    await page.getByRole('link', { name: /Reading list/ }).click()
    await waitForText(page, 'Ink on paper.')
    await page.getByRole('link', { name: /workshop/ }).click()
    await waitForText(page, 'After Hours')
  } finally {
    await page.close()
    site.close()
  }
  for (const width of [390, 1440]) {
    for (const { id, route, text, ready, expected } of targets) {
      const site = await start()
      try {
        const render = await inspectRender(browser, {
          origin: site.origin,
          route,
          width,
          mode: 'html',
          selector: 'main h1',
          text,
          ready,
        })
        assert.equal(render.status, 'passed', JSON.stringify(render))
        result.render.push(render)
        const run =
          (retry) =>
          ({ page }) =>
            id === 'reserve' ? ticket(page, site, retry) : bookmark(page, retry)
        const tests = { [id]: { success: run(false), recovery: run(true) } }
        const inventory = [{ id, route, success: expected, recovery: { ...expected, unchanged: true } }]
        plan.push(...requirements(inventory, [width]))
        const journeys = await runJourneys({
          origin: site.origin,
          revision,
          width,
          tests,
          plan: inventory,
        })
        assert.equal(journeys.status, 'passed', JSON.stringify(journeys))
        result.journeys.push(journeys)
        console.log(id, width, 'initial HTML, success and recovery passed')
      } finally {
        site.close()
      }
    }
  }
} finally {
  await browser.close()
}
if (process.argv.includes('--audit')) {
  for (const { id, route, ready, action } of targets) {
    const site = await start()
    try {
      const limits = { lcpMs: 2500, inpMs: 200, cls: 0.1 }
      const report = await auditQuality({
        origin: site.origin,
        route,
        revision,
        width: 390,
        ready,
        interact: ({ page }) => action(page),
        limits,
        lighthouse: true,
        runs: 3,
      })
      result.audits.push(report)
      plan.push({
        kind: 'audit',
        route,
        width: 390,
        id: id + '-audit',
        limits,
        interaction: true,
        lighthouseRuns: 3,
      })
      console.log(id, 'lab measurements', report.vitals, report.lighthouse?.medians)
    } finally {
      site.close()
    }
  }
}
result.plan = plan
result.score = scoreRelease(plan, revision, [...result.journeys, ...result.audits])
await mkdir('artifacts', { recursive: true })
const out = process.argv.includes('--audit') ? 'artifacts/audit.json' : 'artifacts/benchmark.json'
await writeFile(out, JSON.stringify(result, null, 2) + '\n')
console.log('Last seat, two requests and one retry', result.lastSeat)
console.log('Passed requirements:', result.score.passed, 'of', result.score.total, 'in', out)
if (result.score.status !== 'passed') process.exitCode = 1
