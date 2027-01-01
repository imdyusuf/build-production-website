import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { install } from './install.mjs'

const root = join(import.meta.dirname, '..')
const name = 'build-production-website'
const source = join(root, 'skills', name)
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
// During development the public quick install still points at the latest stable tag.
const stable = (await readFile(join(root, 'CHANGELOG.md'), 'utf8')).match(/^## (\d+\.\d+\.\d+)$/m)?.[1]
assert.ok(stable && (version.includes('-') || version === stable))
const repository = 'imdyusuf/' + name + '@v' + stable
const cli = fileURLToPath(import.meta.resolve('skills/bin/cli.mjs'))
const local = join(root, 'tools', 'install.mjs')

async function sandbox(t) {
  const dir = await mkdtemp(join(tmpdir(), 'website agents '))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return realpath(dir)
}

async function compareTree(expected, actual) {
  assert.ok((await lstat(actual)).isDirectory(), actual)
  const entries = await readdir(expected, { withFileTypes: true })
  assert.deepEqual((await readdir(actual)).sort(), entries.map(e => e.name).sort())
  for (const entry of entries) {
    const from = join(expected, entry.name)
    const to = join(actual, entry.name)
    if (entry.isDirectory()) await compareTree(from, to)
    else {
      assert.ok((await lstat(to)).isFile(), to)
      assert.deepEqual(await readFile(to), await readFile(from), entry.name)
    }
  }
}

for (const [id, folder, profile] of [
  ['codex', '.agents', '.codex'],
  ['claude-code', '.claude', '.claude'],
  ['cursor', '.agents', '.cursor'],
]) {
  for (const installer of ['skills CLI', 'local installer']) {
    test(id + ' via ' + installer, async t => {
      const dir = await sandbox(t)
      const cwd = join(dir, 'my site')
      const home = join(dir, 'home')
      // The CLI detects agent profiles. Keep these fixtures separate from real user settings.
      await mkdir(join(home, profile), { recursive: true })
      await mkdir(cwd)
      const env = {
        PATH: process.env.PATH,
        HOME: home,
        USERPROFILE: home,
        SystemRoot: process.env.SystemRoot,
        DISABLE_TELEMETRY: '1',
        SKILLS_NO_TELEMETRY: '1',
      }
      const run = (...args) =>
        execFileSync(process.execPath, args, { cwd, env, encoding: 'utf8', timeout: 30000 })
      const dest = join(cwd, folder, 'skills', name)
      const manifest = JSON.stringify({ dependencies: { react: '^19.0.0' } })
      await writeFile(join(cwd, 'package.json'), manifest)
      await writeFile(join(cwd, 'tsconfig.json'), '{}')

      if (installer === 'skills CLI') {
        const flags = ['--skill', name, '-a', id]
        const command = ['npx', 'skills', 'add', repository, ...flags].join(' ')
        for (const guide of ['README.md', 'docs/install.md']) {
          const lines = (await readFile(join(root, guide), 'utf8')).split(/\r?\n/)
          assert.ok(lines.includes(command), 'Check the ' + id + ' command in ' + guide)
          if (id === 'codex' && guide === 'README.md' && version.includes('-')) {
            // The CLI parses @main as a skill selector. Branch names use a fragment.
            const preview = ['npx', 'skills', 'add', 'imdyusuf/' + name + '#main', ...flags].join(' ')
            assert.ok(lines.includes(preview), 'Check the development preview command in README.md')
          }
        }
        execFileSync('git', ['init', '-q'], { cwd, env })
        run(cli, 'add', root, ...flags, '-y')
        const list = JSON.parse(run(cli, 'list', '-a', id, '--json'))
        const skill = list.find(item => item.name === name && item.scope === 'project')
        assert.ok(skill?.agentIds.includes(id), JSON.stringify(list))
        assert.equal(skill.status, 'tracked')
        assert.equal(await realpath(skill.path), dest)
        const lock = JSON.parse(await readFile(join(cwd, 'skills-lock.json'), 'utf8'))
        assert.equal(lock.skills[name].sourceType, 'local')
      } else {
        run(local, cwd, '--agent', id)
      }

      await compareTree(source, dest)
      const stack = JSON.parse(run(join(dest, 'scripts/inspect-stack.mjs'), '.'))
      assert.equal(stack.selection, 'react')
      assert.equal(stack.language, 'typescript-config')
      if (installer === 'skills CLI') {
        run(cli, 'remove', name, '-a', id, '-y')
        await assert.rejects(lstat(dest), { code: 'ENOENT' })
        const lock = JSON.parse(await readFile(join(cwd, 'skills-lock.json'), 'utf8'))
        assert.equal(lock.skills[name], undefined)
      }
      assert.equal(await readFile(join(cwd, 'package.json'), 'utf8'), manifest)
    })
  }
}

test('Codex and Cursor share one copy, Claude Code has its own', async t => {
  const dir = await sandbox(t)
  const codex = await install(dir)
  const file = join(codex, 'SKILL.md')
  await writeFile(file, 'local edits')
  await assert.rejects(install(dir, 'cursor'), /already exists/)
  const claude = await install(dir, 'claude-code')
  await assert.rejects(install(dir, 'claude-code'), /already exists/)
  assert.equal(await readFile(file, 'utf8'), 'local edits')
  assert.notEqual(claude, codex)
})

test('reject invalid agent names before writing to the project', async t => {
  const dir = await sandbox(t)
  for (const agent of ['../outside', 'constructor', '', 'unknown']) {
    await assert.rejects(install(dir, agent), /--agent/)
  }
  assert.deepEqual(await readdir(dir), [])
})

test('reject a redirected Claude skills folder', { skip: process.platform === 'win32' }, async t => {
  const dir = await sandbox(t)
  await mkdir(join(dir, '.claude'))
  await symlink(dir, join(dir, '.claude', 'skills'), 'dir')
  await assert.rejects(install(dir, 'claude-code'), /link/)
  assert.deepEqual(await readdir(dir), ['.claude'])
})
