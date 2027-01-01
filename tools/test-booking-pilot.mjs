import test from 'node:test'
import assert from 'node:assert/strict'
import { service, visitor, slots } from '../comparison/booking/service.mjs'

const order = slotId => ({ slotId, ...visitor })
const submit = (ledger, id, key) => ledger.dispatch('POST', '/api/bookings', order(id), key)
const current = ledger => ledger.dispatch('GET', '/api/bookings/current').body
const available = ledger => ledger.dispatch('GET', '/api/slots')

test('lost acknowledgement preserves the exact booking and replay identity', () => {
  const ledger = service('lost')
  assert.equal(submit(ledger, 'early', 'a').status, 'lost')
  const first = current(ledger)
  assert.equal(first.start, slots[0].start)
  assert.deepEqual(submit(ledger, 'early', 'a'), { status: 200, body: first })
  assert.equal(submit(ledger, 'late', 'a').status, 409)
  assert.equal(ledger.records.length, 1)
  assert.ok(!JSON.stringify(ledger.events).includes(visitor.email))
})

test('the conflict belongs to someone else and leaves the other time open', () => {
  const ledger = service('conflict')
  assert.equal(submit(ledger, 'early', 'a').status, 409)
  assert.equal(current(ledger), null)
  assert.deepEqual(available(ledger).body.slots, [slots[1]])
  assert.equal(submit(ledger, 'late', 'b').status, 201)
  assert.equal(current(ledger).slotId, 'late')
})

test('an outage happens before commit and permits one subsequent creation', () => {
  const ledger = service('outage')
  assert.equal(submit(ledger, 'early', 'a').status, 503)
  assert.equal(current(ledger), null)
  assert.equal(submit(ledger, 'early', 'a').status, 201)
  assert.equal(submit(ledger, 'early', 'b').status, 409)
  assert.equal(ledger.records.length, 1)
})

test('an empty calendar and a read outage are different states', () => {
  const unavailable = service('availability')
  assert.equal(available(unavailable).status, 503)
  assert.equal(available(unavailable).body.slots.length, 2)
  assert.deepEqual(available(service('empty')).body.slots, [])
})

test('unknown slots and incomplete data never become a reservation', () => {
  const ledger = service('book')
  assert.equal(submit(ledger, 'unknown', 'a').status, 400)
  assert.equal(ledger.dispatch('POST', '/api/bookings', {}).status, 400)
  assert.equal(current(ledger), null)
})

test('published booking data matches the evaluator and all three submissions', async () => {
  const { readFile } = await import('node:fs/promises')
  const { createHash } = await import('node:crypto')
  const { cases } = await import('../comparison/booking/judge.mjs')
  const read = path => readFile(new URL('../comparison/booking/' + path, import.meta.url))
  const data = JSON.parse(await read('results.json'))
  const arms = ['without', 'released', 'revised']
  for (const file of ['brief.md', 'plan.md', 'service.mjs', 'judge.mjs', 'run.mjs',
    ...arms.flatMap(a => ['submissions/' + a + '.html', 'submissions/' + a + '.mjs'])]) {
    assert.equal(data.sha256[file], createHash('sha256').update(await read(file)).digest('hex'), file)
  }
  assert.equal(data.rows.length, 28)
  for (const width of [390, 1440]) {
    for (const name of cases) {
      const rows = data.rows.filter(r => r.width === width && r.name === name)
      assert.equal(rows.length, 1)
      for (const arm of arms) {
        const result = rows[0][arm]
        assert.ok(['pass', 'blocked', 'fail'].includes(result.status))
        if (result.status !== 'pass') assert.ok(result.reason)
        assert.ok(Array.isArray(result.events))
        assert.ok(Number.isInteger(result.records))
        if (result.status === 'pass' && name === 'lost') {
          assert.equal(result.records, 1)
          assert.ok(result.events.some(e => e.request === 'book' && e.status === 'lost'))
        }
      }
    }
  }
})
