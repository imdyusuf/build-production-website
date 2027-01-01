// Compare evidence for one release plan against a real, disposable reservation service.
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { start } from '../examples/serve.mjs'
import { requirements } from '../skills/build-production-website/scripts/plan-journeys.mjs'
import { runJourneys } from '../skills/build-production-website/scripts/check-journeys.mjs'
import { scoreRelease } from '../skills/build-production-website/scripts/score-release.mjs'

const revision = createHash('sha256')
for (const path of ['serve.mjs', 'press/index.html', 'press/app.js', 'press/style.css'])
  revision.update(await readFile(new URL('../examples/' + path, import.meta.url)))
const build = revision.digest('hex').slice(0, 16)
const item = { id: 'reserve', route: '/' }
const visible = { bannerVisible: true }
const shallow = [{ ...item, success: visible, recovery: visible }]
const full = { ...visible, restored: true, records: 1 }
const reviewed = [{ ...item, success: full, recovery: { ...full, savedBeforeDisconnect: true } }]
const release = requirements(reviewed, [390])

async function measure(plan, inspect) {
  const site = await start()
  const exercise = lost => async ({ page }) => {
    await page.locator('fieldset:enabled').waitFor()
    await page.getByLabel('10:00 am', { exact: true }).check()
    let savedBeforeDisconnect = false
    if (lost) {
      await page.route('**/api/reservations', async route => {
        const response = await route.fetch()
        savedBeforeDisconnect = response.status() === 201 && site.count() === 1
        await route.abort('failed')
      }, { times: 1 })
    }
    await page.getByRole('button', { name: 'Reserve a seat' }).click()
    if (lost) await page.getByRole('button', { name: 'Check availability' }).click()
    const banner = page.getByText('Reserved for 10:00 am.', { exact: true })
    await banner.waitFor()
    const evidence = { bannerVisible: await banner.isVisible() }
    if (inspect) {
      await page.reload()
      await banner.waitFor()
      evidence.restored = await banner.isVisible()
      evidence.records = site.count()
      if (lost) evidence.savedBeforeDisconnect = savedBeforeDisconnect
    }
    await page.getByRole('button', { name: 'Cancel reservation' }).click()
    await page.getByText('Reservation cancelled.', { exact: true }).waitFor()
    assert.equal(site.count(), 0)
    return evidence
  }
  try {
    const tests = { reserve: { success: exercise(false), recovery: exercise(true) } }
    return await runJourneys({ origin: site.origin, plan, revision: build, width: 390, tests })
  } finally {
    site.close()
  }
}

const weak = await measure(shallow, false)
const complete = await measure(reviewed, true)
assert.equal(weak.status, 'passed')
assert.equal(complete.status, 'passed')
const score = (plan, report) => scoreRelease(plan, build, [report]).status
const legacy = [{ kind: 'journey', id: 'reserve-390', journey: 'reserve', width: 390 }]
const results = {
  legacyWithBannerOnly: score(legacy, weak),
  plannedWithBannerOnly: score(release, weak),
  plannedWithRecordAndReload: score(release, complete),
}
assert.deepEqual(results, {
  legacyWithBannerOnly: 'passed',
  plannedWithBannerOnly: 'blocked',
  plannedWithRecordAndReload: 'passed',
})
console.log(JSON.stringify({ build, ...results }, null, 2))
