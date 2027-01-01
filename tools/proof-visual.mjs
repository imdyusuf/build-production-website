// Re-render a frozen release and the current checkout in one browser environment.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { readFile, mkdir, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { start } from '../examples/serve.mjs'
import { runVisual } from '../skills/build-production-website/scripts/check-visual.mjs'
import { scoreRelease } from '../skills/build-production-website/scripts/score-release.mjs'
import plan from './visual/views.json' with { type: 'json' }

const files = [
  ['/', 'index.html', 'text/html', '4fbbcdd3a952e049ba7764e1d42b1f034c167b08f9862bd5998889afebe7ae8f'],
  ['/press/app.js', 'app.js', 'text/javascript', '7115ab619ce5528c22539e4690a55e43731a1310a2fba9d5e1270ed0ed2e5e90'],
  ['/press/style.css', 'style.css', 'text/css', '42beba96b5e22abd520fab77d4f0ac8e96cb871157dec990ea84642fa35f37f0'],
]
const assets = new Map()
const build = createHash('sha256')
for (const [route, file, type, expected] of files) {
  const source = await readFile(new URL('./visual/reference/' + file, import.meta.url))
  assert.equal(createHash('sha256').update(source).digest('hex'), expected, 'Review reference changes for ' + file)
  assets.set(route, { source, type })
  build.update(await readFile(new URL('../examples/press/' + file, import.meta.url)))
}
build.update(await readFile(new URL('../examples/serve.mjs', import.meta.url)))
const revision = build.digest('hex').slice(0, 16)
assets.set('/api/reservations', { type: 'application/json', source: '{"mine":null,"taken":[]}' })
const reference = createServer((req, res) => {
  const asset = assets.get(req.url)
  if (!asset || req.method !== 'GET') return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': asset.type + '; charset=utf-8' }).end(asset.source)
})
const edits = {
  320: 'form { min-width: 380px }',
  390: 'form button { transform: translateY(-48px) }',
  768: 'h1 { transform: translateX(-18px) }',
  1440: 'form button { background: #a23246 }',
}
await mkdir('artifacts', { recursive: true })
const root = await mkdtemp('artifacts/visual-')
console.log('Open the private review.html in each folder under', root)
const baseline = join(root, 'reference')
const site = await start()
try {
  reference.listen(0, '127.0.0.1')
  await once(reference, 'listening')
  const recorded = await runVisual({
    origin: 'http://127.0.0.1:' + reference.address().port, plan, revision: 'v1.0.0', record: baseline,
  })
  assert.equal(recorded.status, 'passed', JSON.stringify(recorded.results.map(r => r.issues)))
  const requirements = JSON.parse(await readFile(join(baseline, 'requirements.json'), 'utf8'))
  const run = async (name, prepare) => {
    const result = await runVisual({ origin: site.origin, plan, revision, baseline, out: join(root, name), prepare })
    const score = scoreRelease(requirements, revision, [result])
    for (const row of result.results)
      console.log(name, row.id, row.status, row.pixels, 'changed pixels', ...row.issues)
    return { score, result }
  }
  const current = await run('current')
  assert.equal(current.score.passed, 4, 'Check current rendering against the reviewed release.')
  const changed = await run('changed', (page, { width }) => page.addStyleTag({ content: edits[width] }))
  assert.equal(changed.score.failed, 4)
  const rows = changed.result.results
  for (const [index, cause] of ['Horizontal overflow', 'Overlap between', 'title x changed', 'Pixel allowance exceeded'].entries())
    assert.ok(rows[index].issues.some(issue => issue.includes(cause)), cause)
  assert.deepEqual(rows[3].issues, ['Pixel allowance exceeded'])
  assert.ok(rows.every(r => r.pixels > r.maxDiffPixels && r.bounds))
  assert.equal(site.count(), 0)
  console.log('All four current views passed. All four deliberate changes failed as expected.')
} finally {
  reference.close()
  reference.closeAllConnections()
  site.close()
}
