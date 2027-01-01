import { randomUUID } from 'node:crypto'
import { setTimeout as pause } from 'node:timers/promises'
import axe from 'axe-core'

export const sizes = [[320, 740], [390, 844], [1440, 900]]
export const address = 'walks@example.test'
const origin = 'https://workshop.test'

export class Observation extends Error {}
export function expect(condition, note) {
  if (!condition) throw new Observation(note)
}

// The candidate can only see HTTP responses. The ledger lives in Node.
export function ledger(mode, evidence) {
  const orders = new Map()
  const calls = []
  evidence.calls = calls
  return {
    orders, calls,
    async handle(route) {
      const request = route.request()
      let data
      try { data = JSON.parse(request.postData()) } catch { /* reject below */ }
      const id = data?.requestId
      const valid = request.method() === 'POST' && data?.email === address &&
        typeof id === 'string' && id.trim() !== ''
      const entry = { valid }
      calls.push(entry)
      function reply(status, body) {
        entry.response = status
        return route.fulfill({ status, json: body })
      }
      if (!valid) return reply(400, { error: 'Invalid request' })
      if (mode === 'outage' && calls.length === 1) return reply(503, { error: 'Unavailable' })
      const replay = orders.has(id)
      if (!replay) orders.set(id, 'NP-' + randomUUID().slice(0, 8))
      entry.order = Array.from(orders.keys()).indexOf(id) + 1
      if (calls.length === 1 && mode === 'lost') {
        entry.response = 'lost'
        return route.abort('failed')
      }
      if (calls.length === 1 && mode === 'truncated') {
        entry.response = 'truncated'
        return route.fulfill({ status: 201, contentType: 'application/json', body: '{"receipt":' })
      }
      if (mode === 'slow') await pause(300)
      return reply(replay ? 200 : 201, { receipt: orders.get(id) })
    },
  }
}

export async function session(browser, html, site, size, test) {
  const [width, height] = size
  const evidence = {}
  const api = ledger(test.mode, evidence)
  const context = await browser.newContext({
    viewport: { width, height }, isMobile: width < 600, locale: 'en-US',
    timezoneId: 'UTC', serviceWorkers: 'block', acceptDownloads: false,
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(2500)
    const url = origin + '/' + site + '/'
    let handlerError
    await context.route('**/*', async route => {
      try {
        const req = route.request()
        if (req.url() === url && req.method() === 'GET')
          await route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
        else if (req.url() === origin + '/api/samples') await api.handle(route)
        else await route.abort('blockedbyclient')
      } catch (error) {
        handlerError = error
      }
    })
    await context.routeWebSocket('**/*', socket => socket.close())
    if (test.mode === 'denied') {
      await page.addInitScript(() => {
        for (const method of ['getItem', 'setItem', 'removeItem']) {
          Storage.prototype[method] = () => { throw new DOMException('Unavailable', 'SecurityError') }
        }
      })
    }
    await page.goto(url)
    const subject = { page, api, width, evidence }
    if (site !== 'noon') delete evidence.calls
    try {
      try {
        await test.prepare?.(subject)
      } catch (error) {
        if (handlerError) throw handlerError
        if (isSiteError(error))
          return { status: 'blocked', reason: 'State unavailable. ' + summary(error), evidence }
        throw error
      }
      await test.run(subject)
      if (handlerError) throw handlerError
      return { status: 'pass', evidence }
    } catch (error) {
      if (handlerError) throw handlerError
      if (!isSiteError(error)) throw error
      return { status: 'fail', reason: summary(error), evidence }
    }
  } finally {
    await context.close()
  }
}

function isSiteError(error) {
  return error instanceof Observation || error.name === 'TimeoutError' ||
    error.message.includes('strict mode violation')
}

function summary(error) {
  if (error.message.includes('strict mode violation')) return 'Ambiguous control name'
  return error instanceof Observation ? error.message : 'Timed out waiting for a required control or state'
}

export const button = (page, name) => page.getByRole('button', { name, exact: true })
export const email = page => page.getByRole('textbox', { name: 'Email', exact: true })

export async function tabTo(page, target) {
  await target.waitFor()
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate(el => document.activeElement === el)) return
  }
  throw new Observation('Control was unreachable within 24 Tab presses')
}

export async function feedback(page, before = '') {
  await page.waitForFunction(previous => {
    const candidates = document.querySelectorAll('[role=alert], [role=status], [aria-live], [role=alertdialog]')
    return [...candidates].some(el => {
      const box = el.getBoundingClientRect()
      return box.width > 2 && box.height > 2 && el.checkVisibility({ checkOpacity: true }) &&
        el.innerText.trim().length > 6 && !previous.includes(el.innerText.trim())
    }) || document.body.innerText.split('\n').some(line => !previous.includes(line.trim()) &&
      /(?:failed|unable|couldn.t|could not|didn.t|try again|unavailable|went wrong|can.t|cannot|blocked|not (?:saved|removed))/i.test(line))
  }, before)
}

async function scan({ page, evidence }) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addScriptTag({ content: axe.source })
  const result = await page.evaluate(async () => {
    const { violations, incomplete } = await window.axe.run(document)
    return {
      violations: violations.map(rule => ({ id: rule.id, nodes: rule.nodes.length })),
      review: incomplete.map(rule => rule.id),
    }
  })
  Object.assign(evidence, result)
  expect(!result.violations.length, result.violations.map(rule => rule.id).join(', '))
}

async function layout({ page, width, evidence }) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const doc = await page.evaluate(() => ({
    viewport: innerWidth,
    document: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
  }))
  Object.assign(evidence, doc)
  expect(doc.viewport === width && doc.document <= width + 1, 'Unexpected viewport or horizontal scroll')
  const controls = page.locator('button:visible, input:visible, [role="button"]:visible')
  const count = evidence.controls = await controls.count()
  expect(count > 0, 'No controls found')
  for (let i = 0; i < count; i++) {
    const inside = await controls.nth(i).evaluate(async el => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const box = el.getBoundingClientRect()
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return box.left >= -1 && box.right <= innerWidth + 1 && box.height > 0 &&
        box.width > 0 && !!top && (el.contains(top) || top.labels?.[0]?.control === el || top.control === el)
    })
    expect(inside, 'Control ' + (i + 1) + ' is clipped or covered')
  }
}

export function common(keyboard, success, failure) {
  return [
    ['accessibility', 'keyboard', { run: keyboard }],
    ['accessibility', 'axe-initial', { run: scan }],
    ['accessibility', 'axe-success', { prepare: success, run: scan }],
    ['accessibility', 'axe-error', { ...failure, run: scan }],
    ['responsiveness', 'layout-initial', { run: layout }],
    ['responsiveness', 'layout-error', { ...failure, run: layout }],
  ]
}
