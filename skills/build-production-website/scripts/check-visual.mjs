#!/usr/bin/env node
import { realpathSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { chromiumDriver, localOrigin, validateRoute } from './check-site.mjs'
import { inspectVisual } from './visual-review.mjs'
import { summarize } from './quality-metrics.mjs'
import { diffImages, reviewHtml } from './visual-diff.mjs'

const usage = [
  'node check-visual.mjs http://127.0.0.1:4173 --plan views.json --revision BUILD --record NEW_DIR',
  'node check-visual.mjs http://127.0.0.1:4173 --plan views.json --revision BUILD --baseline DIR --out NEW_DIR',
  'Record a trusted reference separately. Compare never updates it. Use local synthetic data only.',
  'Exit 0 = clean, 1 = failed or blocked, 2 = configuration error.',
].join('\n')
const digest = value => createHash('sha256').update(value).digest('hex')
const hash = value => digest(JSON.stringify(value ?? null))
const json = value => JSON.stringify(value, null, 2) + '\n'
const object = v => v && typeof v === 'object' && !Array.isArray(v)
const token = v => typeof v === 'string' && /^[a-z][a-z0-9_-]{0,63}$/.test(v)
const selector = v => typeof v === 'string' && v.trim() && v.length <= 512
const readJson = async file => JSON.parse(await readFile(file, 'utf8'))

export function expandViews(plan) {
  if (!Array.isArray(plan) || !plan.length) throw Error('Expected a nonempty list of views.')
  const seen = new Set()
  return plan.flatMap(view => {
    const allowed = ['id', 'route', 'ready', 'widths', 'anchors', 'separate', 'maxDiffPixels']
    if (!object(view) || !token(view.id) || seen.has(view.id) ||
        Object.keys(view).some(k => !allowed.includes(k))) throw Error('Check view fields and unique lowercase IDs.')
    seen.add(view.id)
    validateRoute(view.route, new URL('http://localhost'))
    const { id, route, ready = 'body', widths = [320, 390, 768, 1440],
      anchors = {}, separate = [], maxDiffPixels = 0 } = view
    if (!selector(ready) || !Array.isArray(widths) || !widths.length ||
        new Set(widths).size !== widths.length || widths.some(w => !Number.isInteger(w) || w < 240 || w > 4096))
      throw Error('Specify a ready selector and distinct widths from 240 to 4096.')
    if (!object(anchors) || !Object.entries(anchors).every(([name, css]) => token(name) && selector(css)) ||
        !Array.isArray(separate) || separate.some(pair => !Array.isArray(pair) || pair.length !== 2 ||
          pair[0] === pair[1] || !pair.every(k => token(k) && Object.hasOwn(anchors, k))))
      throw Error('Check named anchors and pairs of distinct anchors.')
    if (!Number.isSafeInteger(maxDiffPixels) || maxDiffPixels < 0) throw Error('Use a nonnegative pixel allowance.')
    return widths.map(width => ({ id: id + '-' + width, route, ready, width, height: width < 700 ? 844 : 960,
      anchors: Object.fromEntries(Object.entries(anchors).sort(([a], [b]) => a < b ? -1 : 1)),
      separate, maxDiffPixels }))
  })
}

// Measure document coordinates. Only explicitly separate pairs must avoid intersection.
async function measure(page, view) {
  return page.evaluate(({ anchors, separate, width }) => {
    const boxes = {}, issues = []
    const doc = document.documentElement
    const pageWidth = Math.max(doc.scrollWidth, document.body.scrollWidth)
    if (innerWidth !== width || pageWidth > width) issues.push('Horizontal overflow or wrong viewport (' + pageWidth + ' px)')
    for (const [name, css] of Object.entries(anchors)) {
      const all = document.querySelectorAll(css)
      const el = all[0]
      if (all.length !== 1 || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
        issues.push('Missing, hidden or ambiguous anchor ' + name)
        continue
      }
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height || r.left < -1 || r.right > width + 1)
        issues.push('Outside layout or empty anchor ' + name)
      boxes[name] = { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }
    }
    for (const [one, two] of separate) {
      const a = boxes[one], b = boxes[two]
      if (!a || !b) continue
      const dx = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
      const dy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
      if (dx > 0 && dy > 0) issues.push('Overlap between ' + one + ' and ' + two)
    }
    return { boxes, issues, pageWidth, pageHeight: doc.scrollHeight }
  }, view)
}

async function capture(browser, origin, view, prepare) {
  const context = await browser.newContext({
    viewport: { width: view.width, height: view.height }, deviceScaleFactor: 1,
    locale: 'en-US', timezoneId: 'UTC', colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const broken = new Set()
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === origin) return route.continue()
      broken.add('external request')
      return route.abort('blockedbyclient')
    })
    await context.routeWebSocket('**/*', socket => socket.close())
    page.on('pageerror', () => broken.add('page exception'))
    page.on('response', r => { if (r.status() >= 400) broken.add('HTTP error') })
    page.on('requestfailed', () => broken.add('failed request'))
    const response = await page.goto(origin + view.route)
    if (!response?.ok() || page.url() !== origin + view.route) throw Error('Route unavailable or redirected')
    if (prepare) await prepare(page, view)
    await page.locator(view.ready).first().waitFor({ state: 'visible' })
    await page.waitForFunction(() => document.fonts.status === 'loaded' &&
      [...document.images].every(img => img.complete && img.naturalWidth > 0))
    const scan = await inspectVisual(page)
    const state = await measure(page, view)
    if (scan.truncated) throw Error('Incomplete visual scan')
    for (const f of scan.findings)
      if (f.level === 'blocker') state.issues.push('Covered control at ' + f.target)
    if (state.pageWidth * state.pageHeight > 16000000 || state.pageHeight > 16384)
      throw Error('Document larger than capture limit')
    const shot = () => page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide', scale: 'css' })
    let first = await shot(), png
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.waitForTimeout(120)
      png = await shot()
      if (first.equals(png)) break
      if (attempt === 2) throw Error('Unstable capture')
      first = png
    }
    const again = await measure(page, view)
    if (hash(again.boxes) !== hash(state.boxes) || again.pageWidth !== state.pageWidth ||
        again.pageHeight !== state.pageHeight) throw Error('Unstable capture')
    if (page.url() !== origin + view.route || broken.size) throw Error('Page or asset error')
    return { ...state, png }
  } finally {
    await context.close()
  }
}

const knownErrors = ['Route unavailable or redirected', 'Incomplete visual scan',
  'Document larger than capture limit', 'Unstable capture', 'Page or asset error']
function reason(error) {
  if (knownErrors.includes(error.message)) return error.message
  if (error.name === 'TimeoutError') return 'Timed out waiting for the page, assets or ready selector'
  return 'Could not capture the requested state. Check selectors and browser setup.'
}

export async function runVisual({ origin, plan, revision, record, baseline, out, prepare }) {
  const base = localOrigin(origin).origin
  const views = expandViews(plan)
  if (!/^[a-z0-9][a-z0-9._-]{0,127}$/i.test(revision) || typeof revision !== 'string' ||
      (record ? baseline !== undefined || out !== undefined : !baseline || !out)) throw Error(usage)
  const dir = record || out
  await mkdir(dir, { mode: 0o700 })
  const save = (name, data) => writeFile(join(dir, name), data, { flag: 'wx', mode: 0o600 })
  const browser = await chromiumDriver().launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const results = [], entries = [], requirements = []
  try {
    const environment = { format: 1, browser: browser.version(), os: process.platform, arch: process.arch }
    const blank = await browser.newPage()
    let manifest
    if (!record) {
      try { manifest = await readJson(join(baseline, 'manifest.json')) }
      catch { /* Missing evidence must leave a blocked row for each view. */ }
      if (!Array.isArray(manifest?.entries) || manifest.entries.length !== views.length ||
          !views.every(view => manifest.entries.some(entry => entry?.view?.id === view.id)))
        manifest = undefined
    }
    for (const view of views) {
      const { id, route, width, maxDiffPixels } = view
      const row = { id, route, width, maxDiffPixels, images: {}, issues: [], status: 'blocked' }
      results.push(row)
      const image = async (name, data) => {
        const file = id + '-' + name + '.png'
        await save(file, data)
        row.images[name] = file
      }
      let ref, expected
      if (!record) {
        const matching = Array.isArray(manifest?.entries) && manifest.entries.filter(r => r?.view?.id === id)
        ref = matching?.length === 1 && matching[0]
        if (!ref || hash(ref.view) !== hash(view) || hash(ref.environment) !== hash(environment) ||
            !object(ref.boxes) || Object.keys(view.anchors).some(name => !object(ref.boxes[name]))) {
          row.issues.push('Missing or incompatible reference, view settings or browser')
          continue
        }
        try { expected = await readFile(join(baseline, id + '-reference.png')) } catch { /* Block below. */ }
        if (!expected || digest(expected) !== ref.png || hash(ref) !== manifest.keys?.[id]) {
          row.issues.push('Missing or changed reference data')
          continue
        }
        row.baseline = hash(ref)
        await image('reference', expected)
      }
      let current
      try { current = await capture(browser, base, view, prepare) }
      catch (error) {
        row.issues.push(reason(error))
        continue
      }
      const { png, boxes, issues } = current
      row.issues.push(...issues)
      row.boxes = boxes
      await image(record ? 'reference' : 'current', png)
      if (record) {
        const entry = { environment, view, revision, boxes, png: digest(png) }
        entries.push(entry)
        row.baseline = hash(entry)
        requirements.push({ id, kind: 'visual', route, width, maxDiffPixels, baseline: row.baseline })
      } else {
        for (const [name, box] of Object.entries(boxes)) {
          for (const key of ['x', 'y', 'width', 'height']) {
            const change = box[key] - ref.boxes[name]?.[key]
            if (!Number.isFinite(change) || Math.abs(change) > 1)
              row.issues.push(name + ' ' + key + ' changed by ' + change + ' px')
          }
        }
        const diff = await diffImages(blank, expected, png)
        await image('difference', diff.png)
        row.pixels = diff.pixels
        row.bounds = diff.bounds
        row.dimensionsChanged = diff.dimensionsChanged
        if (diff.dimensionsChanged) row.issues.push('Full page dimensions changed')
        if (diff.pixels > maxDiffPixels) row.issues.push('Pixel allowance exceeded')
      }
      row.status = row.issues.length ? 'failed' : 'passed'
    }
  } finally {
    await browser.close()
  }
  const report = { scope: record ? 'visual-reference' : 'visual-comparison', revision, ...summarize(results), results }
  await save('report.json', json(report))
  await save('review.html', reviewHtml(report))
  if (record && report.status === 'passed') {
    const keys = Object.fromEntries(requirements.map(r => [r.id, r.baseline]))
    await save('requirements.json', json(requirements))
    await save('manifest.json', json({ entries, keys }))
  }
  return report
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    plan: { type: 'string' }, revision: { type: 'string' }, record: { type: 'string' },
    baseline: { type: 'string' }, out: { type: 'string' }, help: { type: 'boolean' },
  } })
  if (values.help) return console.log(usage)
  if (positionals.length !== 1 || !values.plan) throw Error(usage)
  const report = await runVisual({ ...values, origin: positionals[0], plan: await readJson(values.plan) })
  console.log(json(report))
  process.exitCode = report.status === 'passed' ? 0 : 1
}

if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url)
  main().catch(error => { console.error(error.message.split('\n')[0]); process.exitCode = 2 })
