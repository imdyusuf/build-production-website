import { randomUUID } from 'node:crypto'

export const base = 'https://studio.test'
export const visitor = { name: 'Kiran Patel', email: 'kiran@example.test' }
export const slots = [
  { id: 'early', start: '2030-02-05T03:30:00Z' },
  { id: 'late', start: '2030-02-05T05:30:00Z' },
]

// Test-only ledger. A visit with the same session may read its current booking.
// Different cases never share a ledger. No submitted contact information is logged.
export function service(mode) {
  const records = []
  const events = []
  const taken = new Set()
  const keys = new Map()
  let firstRead = true
  let firstWrite = true
  const writes = () => events.filter(e => e.request === 'book')
  function dispatch(method, path, data, key) {
    const reply = (request, status, body, slot) => {
      events.push({ request, status, ...(slot && { slot }) })
      return { status, body }
    }
    if (method === 'GET' && path === '/api/slots') {
      const unavailable = firstRead && mode === 'availability'
      firstRead = false
      if (unavailable) return reply('slots', 503, { error: 'Temporarily unavailable' })
      const open = mode === 'empty' ? [] : slots.filter(s => !taken.has(s.id))
      return reply('slots', 200, { slots: open })
    }
    if (method === 'GET' && path === '/api/bookings/current')
      return reply('current', 200, records.at(-1) ?? null)
    if (method !== 'POST' || path !== '/api/bookings')
      return reply('other', 404, { error: 'Unknown route' })

    const slot = slots.find(s => s.id === data?.slotId)
    if (!slot || data?.name !== visitor.name || data?.email !== visitor.email)
      return reply('book', 400, { error: 'Invalid booking' })
    const id = slot.id
    const previous = key && keys.get(key)
    if (previous) {
      if (previous.slotId !== id) return reply('book', 409, { error: 'Different request' }, id)
      return reply('book', 200, previous, id)
    }
    const initial = firstWrite
    firstWrite = false
    if (initial && mode === 'outage')
      return reply('book', 503, { error: 'Temporarily unavailable' }, id)
    if (initial && mode === 'conflict' && id === 'early') taken.add(id)
    if (taken.has(id) || mode === 'empty')
      return reply('book', 409, { error: 'Time no longer available' }, id)
    const record = { reference: 'DM-' + randomUUID().slice(0, 8).toUpperCase(), slotId: id, start: slot.start }
    taken.add(id)
    records.push(record)
    if (key) keys.set(key, record)
    if (initial && mode === 'lost') return reply('book', 'lost', null, id)
    return reply('book', 201, record, id)
  }
  return { records, events, writes, dispatch }
}

export async function openPage(browser, html, width, ledger) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 }, isMobile: width === 390,
    timezoneId: 'America/Los_Angeles', locale: 'en-US', serviceWorkers: 'block', acceptDownloads: false,
  })
  await context.addCookies([{ name: 'studio', value: 'synthetic', url: base, httpOnly: true }])
  const page = await context.newPage()
  page.setDefaultTimeout(2200)
  await page.clock.setFixedTime(new Date('2030-02-03T12:00:00Z'))
  await context.routeWebSocket('**/*', socket => socket.close())
  await context.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== base) return route.abort('blockedbyclient')
    if (url.pathname === '/' && request.method() === 'GET')
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
    if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204 })
    let data
    try { data = request.postDataJSON() } catch { /* receiver rejects malformed submissions */ }
    const result = ledger.dispatch(request.method(), url.pathname, data, request.headers()['idempotency-key'])
    if (result.status === 'lost') return route.abort('failed')
    return route.fulfill({
      status: result.status, contentType: 'application/json', body: JSON.stringify(result.body),
    })
  })
  await page.goto(base + '/')
  return page
}
