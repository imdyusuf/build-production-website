import assert from 'node:assert/strict'
import test from 'node:test'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { expandViews, runVisual } from '../skills/build-production-website/scripts/check-visual.mjs'
import { scoreRelease } from '../skills/build-production-website/scripts/score-release.mjs'

const view = { id: 'demo', route: '/', widths: [390], ready: 'main',
  anchors: { text: 'p', action: 'button' }, separate: [['text', 'action']] }
const id = 'demo-390'
const requirement = { id, kind: 'visual', width: 390, route: '/', baseline: 'c'.repeat(64), maxDiffPixels: 2 }
const { kind, ...match } = requirement
const row = { ...match, status: 'passed', pixels: 2, dimensionsChanged: false, issues: [], boxes: {},
  images: { reference: id + '-reference.png', current: id + '-current.png', difference: id + '-difference.png' } }
const report = { scope: 'visual-comparison', revision: 'new', results: [row] }
const score = (...reports) => scoreRelease([requirement], 'new', reports).status
const change = edits => score({ ...report, results: [{ ...row, ...edits }] })

test('plain routes default to four widths and exact pixels', () => {
  const views = expandViews([{ id: 'home', route: '/' }])
  assert.deepEqual(views.map(r => r.width), [320, 390, 768, 1440])
  assert.ok(views.every(r => !r.maxDiffPixels))
})
test('reject unsafe paths, ambiguous names, bad widths and undefined anchor pairs', () => {
  for (const patch of [{ id: '../x' }, { route: '//other' }, { route: '/?private=1' },
    { widths: [390,390] }, { widths: [] }, { widths: [0] }, { widths: ['320'] },
    { maxDiffPixels: -1 }, { maxDiffPixels: 1.5 }, { separate: [['text', 'none']] },
    { separate: [['text','text']] }, { ready: '' }, { maxPixels: 4 }])
    assert.throws(() => expandViews([{ ...view, ...patch }]))
  assert.throws(() => expandViews([view, view]))
})
test('release requires one current comparison for the approved reference', () => {
  assert.equal(score(report), 'passed')
  assert.equal(score(), 'blocked')
  assert.equal(score(report, report), 'blocked')
  assert.equal(score({ ...report, revision: 'old' }), 'blocked')
  assert.throws(() => score({ ...report, scope: 'visual-reference' }))
  for (const patch of [{ baseline: 'a'.repeat(64) }, { route: '/other' }, { id: 'different' },
    { width: 1440 }, { maxDiffPixels: 3 }, { pixels: undefined }, { pixels: -1 }, { images: {} },
    { dimensionsChanged: undefined }, { issues: undefined }, { status: 'blocked' }])
    assert.equal(change(patch), 'blocked')
})
test('a pass label cannot conceal a recorded failure', () => {
  for (const patch of [{ status: 'failed' }, { pixels: 3 }, { dimensionsChanged: true }, { issues: ['Overlap'] }])
    assert.equal(change(patch), 'failed')
  for (const patch of [{ maxDiffPixels: -1 }, { baseline: 'bad' }, { route: '//other' }, { optional: true }])
    assert.throws(() => scoreRelease([{ ...requirement, ...patch }], 'new', [report]))
})

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'visual tests '))
  const server = createServer((_req, res) => {
    res.setHeader('Content-Type', 'text/html')
    res.end('<!doctype html><title>Studio</title><style>body{margin:0}p{margin:0;height:70px}button{width:110px;height:48px}</style><main><p>Day ticket</p><button>Book</button></main>')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    server.close()
    server.closeAllConnections()
    await rm(root, { recursive: true, force: true })
  })
  const dir = s => join(root, s)
  const origin = 'http://127.0.0.1:' + server.address().port
  return { origin, dir, baseline: dir('reference') }
}

test('CLI writes private review, refuses reuse, fails a changed baseline and blocks missing images', async t => {
  const { origin, dir, baseline } = await fixture(t)
  const command = (...args) => promisify(execFile)(process.execPath, [
    'skills/build-production-website/scripts/check-visual.mjs', origin, '--revision', 'test',
    '--plan', dir('views.json'), ...args,
  ])
  await writeFile(dir('views.json'), JSON.stringify([view]))
  const r = await command('--record', baseline)
  assert.equal(JSON.parse(r.stdout).status, 'passed')
  const file = join(baseline, id + '-reference.png')
  const approved = await readFile(file)
  await assert.rejects(command('--record', baseline), { code: 2 })
  const compare = folder => command('--baseline', baseline, '--out', dir(folder))
  const result = JSON.parse((await compare('same')).stdout)
  assert.equal(result.results[0].pixels, 0)
  assert.equal(result.status, 'passed')
  assert.deepEqual(await readFile(file), approved)
  const html = await readFile(dir('same/review.html'), 'utf8')
  assert.ok(html.includes(id + '-difference.png'))
  assert.ok(!html.includes('Day ticket'))
  await writeFile(file, 'edited')
  await assert.rejects(compare('edited'), { code: 1 })
  await rm(file)
  await assert.rejects(compare('absent'), { code: 1 })
  await rm(join(baseline, 'manifest.json'))
  await assert.rejects(compare('missing'), { code: 1 })
  for (const name of ['absent', 'edited', 'missing'])
    assert.equal(JSON.parse(await readFile(dir(name + '/report.json'))).blocked, 1)
})

test('geometry fails inside the pixel allowance and changing the view plan blocks comparison', async t => {
  const { origin, dir, baseline } = await fixture(t)
  const plan = [{ ...view, maxDiffPixels: 50000 }]
  const opts = { plan, origin, revision: 'demo' }
  const approved = await runVisual({ ...opts, record: baseline })
  assert.equal(approved.passed, 1)
  const run = (name, css) => runVisual({ ...opts, baseline, out: dir(name),
    prepare: page => page.addStyleTag({ content: css }) })
  const moved = (await run('moved', 'button{transform:translateY(-4px)}')).results[0]
  assert.ok(moved.pixels < moved.maxDiffPixels)
  assert.equal(moved.status, 'failed')
  assert.ok(moved.issues.includes('Overlap between text and action'))
  assert.ok(moved.issues.includes('action y changed by -4 px'))
  const hidden = (await run('hidden', 'button{visibility:hidden}')).results[0]
  assert.equal(hidden.status, 'failed')
  assert.ok(hidden.issues.some(s => s.includes('hidden')))
  const next = await runVisual({ ...opts, plan: [{ ...view, separate: [] }], baseline, out: dir('changed-plan') })
  assert.equal(next.blocked, 1)
})

test('a broken or moving page cannot become an approved baseline', async t => {
  const { origin, dir } = await fixture(t)
  const plan = [view, { ...view, id: 'moving' }]
  const result = await runVisual({ plan, origin, revision: 'draft', record: dir('bad'),
    prepare: async (page, { id }) => {
      if (id.startsWith('moving')) {
        await page.evaluate(() => {
          let x = 0
          setInterval(() => { document.querySelector('p').style.marginLeft = ++x + 'px' }, 25)
        })
      } else await page.addStyleTag({ content: 'main {min-width:600px}' })
    },
  })
  assert.equal(result.failed, 1)
  assert.equal(result.blocked, 1)
  assert.ok(result.results[1].issues.includes('Unstable capture'))
  await assert.rejects(readFile(dir('bad/manifest.json')), { code: 'ENOENT' })
  await assert.rejects(readFile(dir('bad/requirements.json')), { code: 'ENOENT' })
})
