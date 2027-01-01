#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { planDesign, designCSS } from './design-system.mjs'

const usage = [
  'node plan-design.mjs --brief brief.json [--css]',
  'Required fields are subject, audience, action, intent and priority.',
  'Choose attend, shop, book, manage or read. Choose explore or act.',
  'Optionally include artwork, palette, face or colors. JSON goes to stdout by default.',
  'Exit 0 = ready for review, 1 = color checks failed, 2 = invalid input.',
].join('\n')
async function main() {
  const { values } = parseArgs({ options: {
    help: { type: 'boolean' }, brief: { type: 'string' }, css: { type: 'boolean' },
  } })
  if (values.help) return console.log(usage)
  if (!values.brief) throw Error(usage)
  let brief
  try { brief = JSON.parse(await readFile(values.brief, 'utf8')) }
  catch { throw Error('Cannot read brief. Supply a readable JSON file.') }
  const plan = planDesign(brief)
  if (!values.css) console.log(JSON.stringify(plan, null, 2))
  if (plan.status === 'needs-color-changes') {
    for (const pair of plan.checks.filter(p => !p.pass))
      console.error(pair.foreground + ' on ' + pair.background + ' needs at least ' + pair.minimum + ' to 1.')
    process.exitCode = 1
  } else if (values.css) process.stdout.write(designCSS(brief))
}
main().catch(error => { console.error(error.message); process.exitCode = 2 })
