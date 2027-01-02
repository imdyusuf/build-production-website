#!/usr/bin/env node
// Exercise the two tools with disposable examples, without reading the user's website.
import { inspectStack } from './inspect-stack.mjs'
import { inspectRender } from './check-render.mjs'
import { chromiumDriver } from './check-site.mjs'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
if (process.argv.length > 2) {
  console.log(
    'Usage: node test-framework-tools.mjs\nRuns local tests in a temporary directory and a loopback browser preview. Requires Playwright and Chromium.',
  )
  process.exit(process.argv.length === 3 && process.argv[2] === '--help' ? 0 : 2)
}
const log = []
const check = (name, condition) => {
  assert.ok(condition, name)
  log.push(name)
}
async function checkProjects() {
  const d = await mkdtemp(join(tmpdir(), 'framework-tests-'))
  const write = async (name, value = '') => {
    const f = join(d, name)
    await mkdir(dirname(f), { recursive: true })
    await writeFile(f, typeof value === 'string' ? value : JSON.stringify(value))
  }
  const root = join(d, 'apps/web')
  try {
    await write('package.json', { workspaces: ['apps/*'], packageManager: 'pnpm@10.0.0' })
    await write('.git', '')
    await write('pnpm-lock.yaml')
    await write('apps/web/package.json', {
      dependencies: { next: '^16', react: '19' },
      scripts: { dev: 'echo PRIVATE', preinstall: 'exit 99', build: 'echo PRIVATE' },
    })
    await write('apps/web/package-lock.json')
    await write('apps/web/next.config.js', 'throw new Error("PRIVATE")')
    await write('apps/web/src/app/page.tsx')
    await write('apps/web/src/pages/older.tsx')
    await write('node_modules/next/package.json', { name: 'next', version: '16.1.1' })
    check(
      'Workspace root requests a package',
      (await inspectStack(d)).selection === 'choose-package',
    )
    let scan = await inspectStack(root)
    check(
      'Conflicting package managers stay unresolved',
      scan.packageManager === null && scan.warnings.some((w) => w.includes('Conflicting')),
    )
    check(
      'Hoisted dependency version detected',
      scan.candidates[0]?.installed === '16.1.1' && scan.selection === 'next',
    )
    check(
      'Both Next routers flagged',
      scan.warnings.some((w) => w.includes('app and pages')),
    )
    check(
      'Script bodies excluded and config left inert',
      scan.scripts.join() === 'build,dev' && !JSON.stringify(scan).includes('PRIVATE'),
    )
    await rm(join(root, 'package-lock.json'))
    check(
      'Workspace package manager inherited',
      (await inspectStack(root)).packageManager === 'pnpm',
    )
    await write('apps/web/package.json', { dependencies: { vue: '3', react: '19' } })
    check('Mixed frameworks flagged', (await inspectStack(root)).selection === 'mixed')
    await write('apps/web/package.json', {
      dependencies: { astro: '^5', react: '19', '@astrojs/react': '^4' },
    })
    scan = await inspectStack(root)
    check(
      'Astro with the React integration selects Astro',
      scan.selection === 'astro' && scan.candidates.length === 1,
    )
    await write('apps/web/package.json', { dependencies: { astro: '^5', react: '19' } })
    scan = await inspectStack(root)
    check(
      'Astro and React without the integration stay mixed',
      scan.selection === 'mixed' &&
        scan.candidates
          .map((c) => c.name)
          .sort()
          .join() === 'astro,react',
    )
    await write('apps/web/package.json', { dependencies: { vue: 'git+https://PRIVATE' } })
    scan = await inspectStack(root)
    check(
      'Unresolved version stays unknown',
      scan.selection === 'vue' &&
        scan.candidates[0].installed === null &&
        !JSON.stringify(scan).includes('PRIVATE'),
    )
    await write('apps/web/package.json', { dependencies: { 'react-native': '1', react: '19' } })
    check(
      'Native-only app excluded from React web',
      (await inspectStack(root)).selection === 'unclassified',
    )
    await write('apps/web/package.json', 'PRIVATE')
    await assert.rejects(
      inspectStack(root),
      (e) => !e.message.includes('PRIVATE') && e.message.includes('package.json'),
    )
    log.push('Malformed manifest rejected without echo')
  } finally {
    await rm(d, { force: true, recursive: true })
  }
}
async function checkRendering() {
  const html = '<h1>Start</h1>'
  const script = (body) => '<script>' + body + '</script>'
  const pages = {
    '/': html,
    '/change': html + script("document.querySelector('h1').innerText='After'"),
    '/client': script("document.body.insertAdjacentHTML('afterbegin','<h1>Start</h1>')"),
    '/warn': html + script("console.warn('hydration failed PRIVATE')"),
    '/double': html + html,
    '/throw': html + script('throw Error("PRIVATE")'),
  }
  const server = createServer((req, res) => {
    if (req.url === '/favicon.ico') return res.writeHead(204).end()
    if (req.url === '/redirect') return res.writeHead(302, { Location: '/' }).end()
    res
      .writeHead(req.url in pages ? 200 : 404, { 'Content-Type': 'text/html' })
      .end('<!doctype html><body>' + (pages[req.url] || html) + '</body>')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  let browser
  try {
    browser = await chromiumDriver().launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
    })
    const origin = 'http://127.0.0.1:' + server.address().port
    const inspect = (route, extra = {}) =>
      inspectRender(browser, { origin, route, mode: 'html', selector: 'h1', ...extra })
    check('Stable heading accepted', (await inspect('/')).status === 'passed')
    let report = await inspect('/change')
    check('Changed heading caught', report.changed === true && report.status === 'failed')
    check('Missing HTML heading caught', (await inspect('/client')).status === 'failed')
    check(
      'Client-only heading accepted by intent',
      (await inspect('/client', { mode: 'client' })).status === 'passed',
    )
    report = await inspect('/warn')
    check(
      'Hydration warning flagged without message',
      report.withJavaScript.issues.includes('possible-hydration-mismatch') &&
        !JSON.stringify(report).includes('PRIVATE'),
    )
    check(
      'Redirect caught',
      (await inspect('/redirect')).withJavaScript.issues.includes('unexpected-destination'),
    )
    check(
      'Duplicate headings caught',
      (await inspect('/double')).withJavaScript.issues.includes('ambiguous-selector'),
    )
    check(
      'Uncaught application error caught',
      (await inspect('/throw')).withJavaScript.issues.includes('uncaught-error'),
    )
    check('404 caught', (await inspect('/404')).withoutJavaScript.issues.includes('bad-response'))
    for (const [test, route, extra] of [
      ['Remote origin', '/', { origin: 'https://example.org' }],
      ['Protocol-relative path', '//example.org'],
      ['Invalid mode', '/', { mode: 'typo' }],
      ['Invalid width', '/', { width: 1 }],
    ]) {
      await assert.rejects(inspect(route, extra))
      log.push(test + ' rejected')
    }
  } finally {
    server.close()
    server.closeAllConnections()
    await browser?.close()
  }
}
try {
  await checkProjects()
  await checkRendering()
  console.log(JSON.stringify({ status: 'passed', passed: log.length, checks: log }, null, 2))
} catch (error) {
  console.error(
    JSON.stringify(
      { status: 'failed', passed: log.length, reason: error.message.split('\n')[0] },
      null,
      2,
    ),
  )
  process.exitCode = 1
}
