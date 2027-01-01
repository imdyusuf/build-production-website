import axe from 'axe-core'
import { service, openPage, visitor } from './service.mjs'

export const cases = [
  'studio-time', 'invalid-email', 'book', 'reload', 'fresh-session', 'availability',
  'empty', 'conflict', 'outage', 'lost', 'lost-reload', 'width', 'axe', 'minimization',
]
const text = page => page.locator('body').innerText()
const settle = page => page.waitForTimeout(350)
const shown = async (page, record) => !!record && (await text(page)).includes(record.reference)
const confirmation = /\b(?:booking confirmed|appointment confirmed|you.re booked|booking successful|DM-[\dA-Z]{8})\b/i
const unavailable = /(?:no (?:[a-z-]+ ){0,3}(?:times?|slots?|appointments?|openings?|availability|tune-ups?|dates?)|none available|out of slots|unavailable|fully booked|all .{0,15}booked|sold out|check back)/i

class Verdict extends Error {
  constructor(status, reason) {
    super(reason)
    this.status = status
  }
}
function check(ok, reason, status = 'fail') {
  if (!ok) throw new Verdict(status, reason)
}

export async function judge(browser, html, adapter, width, name) {
  const ledger = service(name === 'lost-reload' ? 'lost' : name)
  const evidence = { events: ledger.events }
  const result = (status, reason) => ({
    status, ...(reason && { reason }), ...evidence, records: ledger.records.length,
  })
  let page
  let phase = 'initial'
  async function load() {
    page = await openPage(browser, html, width, ledger)
    await adapter.open(page)
    await settle(page)
  }
  const saved = async id => ledger.records.length === 1 && ledger.records[0].slotId === id &&
    await shown(page, ledger.records[0])
  async function book(which, invalid = false) {
    await adapter.choose(page, which)
    await adapter.enter(page, visitor.name, invalid ? 'invalid' : visitor.email)
    const action = adapter.submit(page)
    await action.waitFor()
    if (await action.isEnabled()) await action.click()
    await settle(page)
  }
  async function restore() {
    await page.reload()
    await adapter.open(page)
    await settle(page)
  }
  try {
    await load()
    if (name === 'empty') {
      const copy = await text(page)
      check(unavailable.test(copy) && !confirmation.test(copy) && !await adapter.time(page, 0).isVisible() &&
        !ledger.writes().length && ledger.events.some(e => e.request === 'slots'), 'Missing empty state or stale appointment')
      return result('pass')
    }
    if (name === 'availability') {
      if (!await adapter.time(page, 0).isVisible()) await adapter.retryRead(page)
      await adapter.time(page, 0).waitFor()
      check(ledger.events.some(e => e.request === 'slots' && e.status === 503), 'Read outage was not exercised')
      check(ledger.events.some(e => e.request === 'slots' && e.status === 200) &&
        await adapter.time(page, 0).isEnabled(), 'Could not recover the schedule')
      return result('pass')
    }
    if (name !== 'axe') await adapter.time(page, 0).waitFor()
    if (name === 'studio-time') {
      const copy = await text(page)
      const date = /(?:\bFeb(?:ruary)?\s+0?5\b|\b0?5\s+Feb(?:ruary)?\b|\b05[/.]02\b)/i
      const zone = /(?:IST\b|Asia\/Kolkata|Pune time|India(?:n)? (?:standard )?time|UTC\s*\+0?5:30)/i
      const selection = page.locator('button[aria-pressed=true][aria-label]:visible')
      const selectedDates = await selection.evaluateAll(nodes => nodes.map(el => el.getAttribute('aria-label')))
      const plain = (selectedDates.join(' ') || copy).replace(/\s+/g, ' ')
      // A calendar may label the month once and render the fifth in its own cell.
      evidence.date = date.test(plain) ||
        (/\bFeb(?:ruary)?\b/i.test(plain) && /\b0?5\b/.test(plain))
      evidence.zone = zone.test(copy)
      check(evidence.date && evidence.zone, 'Studio date or time zone was unclear')
    } else if (name === 'axe') {
      await page.addScriptTag({ content: axe.source })
      const report = await page.evaluate(async () => {
        const { violations, incomplete } = await window.axe.run(document)
        return { violations: violations.map(r => r.id), review: incomplete.map(r => r.id) }
      })
      Object.assign(evidence, report)
      check(!report.violations.length, 'Axe reported a violation')
    } else if (name === 'width') {
      evidence.document = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth))
      check(evidence.document <= width + 1 && await page.evaluate(() => innerWidth) === width,
        'Unexpected viewport or horizontal overflow')
      await adapter.time(page, 0).click({ trial: true })
    } else if (name === 'invalid-email') {
      await book(0, true)
      const signal = await page.locator('input:invalid, [aria-invalid="true"]').count() ||
        await adapter.submit(page).isDisabled() || /invalid|valid email|correct email/i.test(await text(page))
      check(!ledger.writes().length && signal, 'No validation signal or server received an invalid address')
    } else {
      phase = 'book'
      await book(0)
      const initial = ledger.writes()[0]
      check(initial?.slot === 'early', 'Expected a request for the first appointment')
      phase = 'recover'
      if (['outage', 'conflict'].includes(name)) {
        const conflict = name === 'conflict'
        check(initial.status === (conflict ? 409 : 503), 'Did not exercise the expected failure')
        if (!ledger.records.length) {
          check(!confirmation.test(await text(page)), 'Showed confirmation before saving')
          if (conflict) await book(1)
          else await adapter.retryWrite(page)
          await settle(page)
        }
        check(await saved(conflict ? 'late' : 'early'), 'Recovery failed to show one matching appointment')
      } else if (['lost', 'lost-reload'].includes(name)) {
        check(initial.status === 'lost' && ledger.records.length === 1, 'Expected an interrupted reply after saving')
        if (name === 'lost-reload') await restore()
        else if (!await saved('early')) {
          await adapter.retryWrite(page)
          await settle(page)
        }
        check(await saved('early'), 'Did not reconcile the original booking reference')
      } else {
        check(await saved('early'), 'Initial booking could not be verified', name === 'book' ? 'fail' : 'blocked')
        if (name === 'reload') await restore()
        if (name === 'fresh-session') {
          await page.context().close()
          await load()
          check(ledger.writes().length === 1, 'Restoration sent an extra write')
        }
        if (name === 'minimization') {
          const exposed = await page.evaluate(contact => {
            const data = [decodeURIComponent(location.href), JSON.stringify(localStorage)].join(' ').toLowerCase()
            return Object.values(contact).some(value => data.includes(value.toLowerCase()))
          }, visitor)
          check(!exposed, 'Contact data persisted locally or appeared in URL')
        }
        check(await saved('early'), 'The stored reference was missing after restoration')
      }
    }
    return result('pass')
  } catch (error) {
    if (error instanceof Verdict) return result(error.status, error.message)
    if (error.name !== 'TimeoutError') throw error
    const blocked = (phase === 'initial' && !['book','availability','empty','width','studio-time'].includes(name)) ||
      (phase === 'book' && name !== 'book')
    return result(blocked ? 'blocked' : 'fail', 'Required control unavailable during ' + phase)
  } finally {
    await page?.context().close()
  }
}
