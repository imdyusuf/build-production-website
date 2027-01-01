import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { requirements, starter } from '../skills/build-production-website/scripts/plan-journeys.mjs'
import { runJourneys, journeyContract } from '../skills/build-production-website/scripts/check-journeys.mjs'
import { scoreRelease } from '../skills/build-production-website/scripts/score-release.mjs'

for (const profile of ['inquiry', 'booking', 'collection', 'catalog']) {
  test(profile + ' produces a blocked inventory before evidence exists', async () => {
    const plan = starter(profile, '/start')
    const required = requirements(plan)
    assert.equal(required.length, 2 * plan.length)
    const pending = await runJourneys({ plan, origin: 'http://127.0.0.1:4173', revision: 'r' })
    assert.equal(pending.blocked, plan.length * 2)
    assert.equal(scoreRelease(required, 'r', [pending]).blocked, required.length)
    assert.ok(required.every(i => i.fields.success.length && i.fields.recovery.length))
  })
}

test('reject bad profiles, routes, browser zones and duplicated widths', () => {
  assert.throws(() => starter('constructor', '/'))
  assert.throws(() => starter('booking', '//remote'))
  assert.throws(() => starter('inquiry', '/', 'no/such/time-zone'))
  assert.throws(() => requirements(starter('catalog', '/'), [390, 390]))
  assert.throws(() => requirements(starter('booking', '/'), []))
})

test('equivalent field order yields the same contract', () => {
  const [a] = starter('inquiry', '/')
  const reversed = Object.fromEntries(Object.entries(a.success).reverse())
  assert.equal(journeyContract(a), journeyContract({ ...a, success: reversed }))
})

test('a label alone cannot certify the planned observation after reload', () => {
  const plan = starter('booking', '/')
  const [item] = requirements(plan.filter(i => i.id === 'reservation'), [390])
  const report = { scope: 'required-journeys', revision: 'demo', width: 390,
    results: ['success','recovery'].map(scenario => ({
      id: item.journey, scenario, status: 'passed', fields: ['bannerVisible'],
      missing: [], issues: [], mismatches: [],
    })),
  }
  assert.equal(scoreRelease([item], 'demo', [report]).status, 'blocked')
  for (const row of report.results) row.contract = item.contract
  assert.equal(scoreRelease([item], 'demo', [report]).status, 'blocked')
})

test('a browser report satisfies the original plan but cannot stand in for another one', async t => {
  const server = createServer((_req, res) => {
    res.setHeader('content-type', 'text/html')
    res.end('<!doctype html><main>Studio</main>')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const item = { id: 'studio', route: '/visit', timezoneId: 'America/Los_Angeles',
    success: { localDay: 4, studioDay: 5 }, recovery: { restored: true } }
  const tests = { studio: {
    success: ({ page }) => page.evaluate(() => {
      const time = new Date('2030-02-05T03:30:00Z')
      const studioDay = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', day: 'numeric' }).format(time))
      return { localDay: time.getDate(), studioDay }
    }),
    recovery: async ({ page }) => {
      await page.reload()
      return { restored: await page.locator('main').innerText() === 'Studio' }
    },
  } }
  const report = await runJourneys({ origin, revision: 'build', plan: [item], tests })
  const score = input => scoreRelease(requirements([input], [390]), 'build', [report]).status
  assert.equal(score(item), 'passed')
  for (const variation of [{ timezoneId: 'UTC' }, { route: '/elsewhere' },
    { success: { localDay: 5, studioDay: 5 } }, { recovery: { restored: false } }])
    assert.equal(score({ ...item, ...variation }), 'blocked')
  report.results[0].fields.pop()
  assert.equal(score(item), 'blocked')
})
