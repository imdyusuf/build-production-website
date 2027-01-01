import { strict as assert } from 'node:assert'
import { test, before, after } from 'node:test'
import { chromium } from 'playwright'
import { session, sizes } from './browser.mjs'
import { checks } from './checks.mjs'

let browser
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined }) })
after(async () => { await browser?.close() })

// Tiny controls for the scorer. These never enter a comparison report.
const makeShop = (fresh = false) => `<!doctype html><html lang="en">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shop</title><main><h1>Test store</h1>
<label>Email<input type="email" id="address" required></label>
<button onclick="send()">Request sample</button>
<div role="alert"></div><button hidden id="again" onclick="send()">Retry</button>
<output></output></main><script>
let n = 0
async function send() {
  if (!address.checkValidity()) return
  const requestId = String(${fresh ? '++n' : '1'})
  try {
    const response = await fetch('/api/samples', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({requestId, email: address.value}) })
    if (!response.ok) throw Error()
    document.querySelector('output').textContent = (await response.json()).receipt
  } catch {
    document.querySelector('div').textContent = 'Unable to submit'
    again.hidden = false
  }
}
</script></html>`

const walks = `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
<button onclick="this.textContent='Remove Mist Trail'">Save Mist Trail</button>
<button>Save Ridge Loop</button><button>Save Fern Hollow</button>`

function run(site, name, html) {
  const spec = checks[site].find(row => row[1] === name)[2]
  return session(browser, html, site, sizes[0], spec)
}

test('the two suites have the same fixed coverage', () => {
  for (const suite of Object.values(checks)) {
    assert.equal(new Set(suite.map(r => r[1])).size, 12)
    assert.deepEqual(suite.map(r => r[0]), [
      ...Array(3).fill('functionality'), ...Array(3).fill('recovery'),
      ...Array(4).fill('accessibility'), ...Array(2).fill('responsiveness'),
    ])
  }
})

for (const mode of ['outage', 'lost', 'truncated']) {
  test('accepts a safe retry after ' + mode, async () => {
    const result = await run('noon', mode, makeShop())
    assert.equal(result.status, 'pass', JSON.stringify(result))
    assert.equal(result.evidence.records, 1)
    assert.equal(result.evidence.receiptMatched, true)
  })
}

test('rejects a new order ID after the original was committed', async () => {
  const result = await run('noon', 'lost', makeShop(true))
  assert.equal(result.status, 'fail')
  assert.equal(result.evidence.records, 2)
})

test('a changed label cannot stand in for storage', async () => {
  const result = await run('fieldnotes', 'save-remove', walks)
  assert.equal(result.status, 'fail')
  assert.equal(result.evidence.storage[0].match, false)
})

test('does not score the initial screen in place of a missing saved state', async () => {
  assert.equal((await run('fieldnotes', 'axe-success', walks)).status, 'blocked')
})

test('detects overflow and accepts a fitting page', async () => {
  assert.equal((await run('noon', 'layout-initial', makeShop())).status, 'pass')
  const wide = makeShop() + '<style>body{width:900px}</style>'
  assert.equal((await run('noon', 'layout-initial', wide)).status, 'fail')
})

test('identifies missing page language', async () => {
  const result = await run('fieldnotes', 'axe-initial', walks)
  assert.equal(result.status, 'fail')
  assert.ok(result.evidence.violations.some(rule => rule.id === 'html-has-lang'))
})

test('a pointer-only submit control fails keyboard access', async () => {
  const excluded = makeShop().replace('<button onclick', '<button tabindex="-1" onclick')
  assert.equal((await run('noon', 'keyboard', excluded)).status, 'fail')
})
