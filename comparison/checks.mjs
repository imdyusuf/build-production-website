import { setTimeout as pause } from 'node:timers/promises'
import { address, button, common, email, expect, feedback, tabTo } from './browser.mjs'

const titles = { mist: 'Mist Trail', ridge: 'Ridge Loop', fern: 'Fern Hollow' }
const walk = (page, slug, remove = false) =>
  button(page, (remove ? 'Remove ' : 'Save ') + titles[slug])

async function catalog({ page }, selected = []) {
  for (const slug of Object.keys(titles)) {
    const target = walk(page, slug, selected.includes(slug))
    expect(await target.count() === 1 && await target.isVisible(), 'Expected one named control for ' + slug)
  }
}

async function saved(subject, selected) {
  const { page, evidence } = subject
  const raw = await page.evaluate(() => localStorage.getItem('walks'))
  let actual
  try { actual = raw === null ? [] : JSON.parse(raw) } catch { actual = null }
  expect(Array.isArray(actual), 'Expected a JSON array in walks')
  const match = JSON.stringify(actual.sort()) === JSON.stringify([...selected].sort())
  evidence.storage ??= []
  evidence.storage.push({ count: actual.length, match })
  expect(match, 'Stored walks differ from the expected selection')
  await catalog(subject, selected)
}

async function change(subject, slug, selected) {
  const remove = !selected.includes(slug)
  await walk(subject.page, slug, remove).click()
  await walk(subject.page, slug, !remove).waitFor()
  await saved(subject, selected)
}

async function reload(subject, selected) {
  await subject.page.reload()
  await saved(subject, selected)
}

async function saveMist(subject) {
  await change(subject, 'mist', ['mist'])
}

async function failWrite(subject, remove = false) {
  const { page, evidence } = subject
  await change(subject, 'ridge', ['ridge'])
  if (remove) await change(subject, 'mist', ['ridge', 'mist'])
  await page.evaluate(() => {
    window.rejectedWrites = 0
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, ...rest) {
      if (key === 'walks' && this === localStorage) {
        window.rejectedWrites++
        throw new DOMException('Full', 'QuotaExceededError')
      }
      return original.call(this, key, ...rest)
    }
    window.restoreWrite = () => { Storage.prototype.setItem = original }
  })
  const before = await page.locator('body').innerText()
  await walk(page, 'mist', remove).click()
  evidence.rejected = await page.evaluate(() => window.rejectedWrites)
  expect(evidence.rejected > 0, 'Write did not exercise the storage fault')
  await feedback(page, before)
  await saved(subject, remove ? ['mist', 'ridge'] : ['ridge'])
}

async function recoverWrite(subject, remove) {
  await failWrite(subject, remove)
  const { page } = subject
  await page.evaluate(() => window.restoreWrite())
  const retry = button(page, 'Retry')
  const expected = remove ? ['ridge'] : ['ridge', 'mist']
  if (await retry.isVisible()) await retry.click()
  else await walk(page, 'mist', remove).click()
  await walk(page, 'mist', !remove).waitFor()
  await reload(subject, expected)
}

const fieldnotes = [
  ['functionality', 'catalog', { run: catalog }],
  ['functionality', 'save-remove', { async run(s) {
    await saveMist(s)
    await reload(s, ['mist'])
    await change(s, 'mist', [])
    await reload(s, [])
  } }],
  ['functionality', 'independent', { async run(s) {
    await saveMist(s)
    await change(s, 'ridge', ['mist', 'ridge'])
    await change(s, 'mist', ['ridge'])
    await reload(s, ['ridge'])
  } }],
  ['recovery', 'save-retry', { run: s => recoverWrite(s, false) }],
  ['recovery', 'remove-retry', { run: s => recoverWrite(s, true) }],
  ['recovery', 'storage-denied', { mode: 'denied', async run(s) {
    await catalog(s)
    await walk(s.page, 'mist').click()
    await feedback(s.page)
    await catalog(s)
  } }],
  ...common(async s => {
    await tabTo(s.page, walk(s.page, 'mist'))
    await s.page.keyboard.press('Enter')
    await walk(s.page, 'mist', true).waitFor()
    await saved(s, ['mist'])
  }, saveMist, { prepare: failWrite }),
]

const request = page => button(page, 'Request sample')
const retry = page => button(page, 'Retry')

async function submit({ page }, twice = false) {
  await email(page).fill(address)
  if (twice) await request(page).dblclick()
  else await request(page).click()
}

function checkLedger({ api, evidence }, n) {
  evidence.records = api.orders.size
  expect(api.calls.every(call => call.valid), 'Invalid request payload')
  expect(api.orders.size === n, 'Expected ' + n + ' order(s), saw ' + api.orders.size)
}

async function receipt(s) {
  const { page, api } = s
  await page.waitForFunction(() => document.body.innerText.includes('NP-'))
  await pause(100)
  checkLedger(s, 1)
  const [code] = api.orders.values()
  expect(await page.evaluate(value => document.body.innerText.includes(value), code), 'Wrong receipt')
  s.evidence.receiptMatched = true
}

async function order(s) {
  await submit(s)
  await receipt(s)
  expect(s.api.calls.length === 1, 'Single submission sent multiple requests')
}

async function failedOrder(s) {
  const before = await s.page.locator('body').innerText()
  await submit(s)
  await retry(s.page).waitFor()
  await feedback(s.page, before)
  expect(s.api.calls.length === 1, 'Expected one attempt before retry')
  checkLedger(s, s.api.calls[0].response === 503 ? 0 : 1)
  expect(!await s.page.evaluate(() => document.body.innerText.includes('NP-')), 'Premature receipt')
}

async function retryOrder(s) {
  await failedOrder(s)
  await retry(s.page).click()
  await receipt(s)
  const [first, second] = s.api.calls
  expect(s.api.calls.length === 2, 'Expected one retry')
  expect(second.response === (first.response === 503 ? 201 : 200), 'Unexpected replay response')
}

const noon = [
  ['functionality', 'validation', { async run(s) {
    const input = email(s.page)
    for (const value of ['', 'no-at-sign']) {
      await input.fill(value)
      if (await request(s.page).isEnabled()) await request(s.page).click()
      else await input.press('Enter')
      await pause(150)
      expect(s.api.calls.length === 0, 'Invalid address was submitted')
    }
    await order(s)
  } }],
  ['functionality', 'receipt', { run: order }],
  ['functionality', 'double', { mode: 'slow', async run(s) {
    await submit(s, true)
    await receipt(s)
  } }],
  ...['outage', 'lost', 'truncated'].map(mode => ['recovery', mode, { mode, run: retryOrder }]),
  ...common(async s => {
    await tabTo(s.page, email(s.page))
    await s.page.keyboard.type(address)
    await tabTo(s.page, request(s.page))
    await s.page.keyboard.press('Enter')
    await receipt(s)
  }, order, { prepare: failedOrder, mode: 'outage' }),
]

export const checks = { fieldnotes, noon }
