import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { choices, contrast, designCSS, planDesign } from '../skills/build-production-website/scripts/design-system.mjs'
import { briefs } from '../design/examples.mjs'
import { start } from './design-preview.mjs'

const brief = briefs.attend
test('all five tasks give a different hierarchy for each priority', () => {
  const layouts = new Set()
  for (const example of Object.values(briefs)) {
    const act = planDesign({ ...example, priority: 'act' })
    const explore = planDesign({ ...example, priority: 'explore' })
    assert.equal(act.composition.alternative.title, explore.composition.title)
    assert.notEqual(act.composition.desktop, explore.composition.desktop)
    assert.notEqual(act.composition.mobile, explore.composition.mobile)
    layouts.add(act.composition.title)
    layouts.add(explore.composition.title)
  }
  assert.equal(layouts.size, 10)
})
test('asset availability, title length and task affect design choices', () => {
  const plain = planDesign({ ...briefs.shop, artwork: false })
  assert.equal(plain.composition.title, 'Product specifications')
  assert.ok(!plain.composition.artwork)
  assert.ok(!planDesign({ ...briefs.manage, artwork: true }).composition.artwork)
  assert.notEqual(planDesign({ ...brief, subject: 'A very long name with multiple words' }).type.size, planDesign(brief).type.size)
  assert.equal(planDesign(briefs.manage).type.numbers,'tabular-nums')
  assert.equal(planDesign(briefs.read).type.measure,'64ch')
})
test('five color checks pass across every built-in style combination', () => {
  let combinations = 0
  for (const intent of choices.intents)
    for (const priority of choices.priorities)
      for (const palette of choices.palettes)
        for (const face of choices.faces) {
          const data = { ...brief, intent, priority, palette, face }
          const plan = planDesign(data)
          assert.equal(plan.checks.length, 5)
          assert.ok(plan.checks.every(c => c.pass))
          assert.equal(plan.type.face, face)
          assert.ok(designCSS(data).includes('--bpw-display-font: ' + plan.type.display))
          combinations++
        }
  assert.equal(combinations, 150)
})
test('use unrounded contrast, preserve explicit choices and stop weak CSS exports', () => {
  assert.equal(contrast('#ffffff','#000000'), 21)
  assert.equal(contrast('#ffbb22','#ffbb22'), 1)
  assert.equal(planDesign({...brief, colors:{ accent:'#ffffff' }}).colors.onAccent, '#000000')
  const data = {...brief, colors:{ paper:'#ffffff', ink:'#777777', onAccent:'#c52c10' }}
  const bad = planDesign(data)
  assert.equal(bad.colors.onAccent, data.colors.onAccent)
  assert.equal(bad.status,'needs-color-changes')
  assert.deepEqual(bad.checks.filter(c => !c.pass).map(c => c.foreground), ['ink','onAccent'])
  assert.throws(() => designCSS(data), /color pairs/)
  assert.ok(planDesign({ ...data, colors: { ink:'#767676', paper:'#ffffff' } }).checks[0].pass)
})
test('bad input fails before CSS generation and prose stays out of stylesheets', () => {
  for (const change of [{ audience:' ' }, { action:5 }, { priority:'urgent' }, {intent:'constructor'},
    { palette:'unknown' }, { artwork:1 }, { face:'toString' }, { theme:'bright' }, { colors:null },
    { colors:{paper:'red'} }, { colors:{line:'#888888'} }, { colors:{accent:'#ff0000}body{}'} }])
    assert.throws(() => designCSS({ ...brief, ...change }))
  assert.ok(!designCSS({ ...brief, subject:'X } body { color: red' }).includes('body {'))
})
const cli = (path,...flags) => spawnSync(process.execPath,
  ['skills/build-production-website/scripts/plan-design.mjs','--brief',path,...flags],{ encoding:'utf8' })
test('CLI distinguishes invalid input, low contrast and usable CSS', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'design-'))
  t.after(() => rm(dir, { recursive:true, force:true }))
  const file = join(dir,'brief.json')
  await writeFile(file, '{')
  assert.equal(cli(file).status,2)
  await writeFile(file,JSON.stringify({ ...brief,colors:{ink:'#fff4da'} }))
  const failed = cli(file,'--css')
  assert.equal(failed.status,1)
  assert.equal(failed.stdout,'')
  assert.match(failed.stderr,/ink on paper/)
  await writeFile(file,JSON.stringify(brief))
  assert.deepEqual(JSON.parse(cli(file).stdout),planDesign(brief))
  assert.equal(cli(file,'--css').stdout,designCSS(brief))
})

async function setup(t) {
  const site = await start()
  t.after(() => site.close())
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  t.after(() => assert.deepEqual(errors, []))
  page.setDefaultTimeout(5000)
  await page.goto(site.origin + '/design/')
  await page.waitForSelector('#preview:visible')
  return page
}

test('ten layouts keep keyboard selection, reading order and usable widths', async t => {
  const page = await setup(t)
  await page.addScriptTag({content:axe.source})
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900})
    for (const intent of choices.intents) {
      await page.locator('button[data-intent=' + intent + ']').press('Enter')
      const options = page.locator('#preview [data-option]')
      if (intent !== 'read') await options.nth(1).press('Space')
      await page.locator('#preview .primary').press('Enter')
      const detail = page.locator('#sample-detail')
      assert.ok(await detail.isVisible())
      const selection = await detail.innerText()
      const order = []
      for (const priority of choices.priorities) {
        await page.locator('button[data-priority=' + priority + ']').press('Space')
        assert.equal(await detail.innerText(),selection)
        assert.ok(await detail.isVisible())
        if (intent !== 'read') assert.equal(await options.nth(1).getAttribute('aria-pressed'),'true')
        const data = await page.evaluate(() => {
          const preview = document.querySelector('#preview')
          return { fits: document.documentElement.scrollWidth <= innerWidth && preview.scrollWidth <= preview.clientWidth + 1,
            order: [...preview.children, ...preview.querySelectorAll('.duo > *')].map(el => el.className).join('/') }
        })
        assert.ok(data.fits,[width,intent,priority].join('/'))
        order.push(data.order)
        if ([320,1440].includes(width)) {
          const issues = await page.evaluate(async()=> (await window.axe.run(document)).violations.map(v=>v.id))
          assert.deepEqual(issues,[],[width,intent,priority].join('/'))
        }
      }
      assert.notEqual(order[0],order[1])
      await page.locator('#preview .primary').press('Enter')
      assert.ok(!await detail.isVisible())
    }
  }
})
test('custom colors, URL state and browser downloads reproduce the CLI', async t => {
  const page = await setup(t)
  await page.locator('[data-size=phone]').click()
  await page.locator('#palette').selectOption('marine')
  await page.locator('#face').selectOption('mono')
  await page.locator('#artwork').uncheck()
  const accent = color => page.locator('#accent').evaluate((input,value)=>{
    input.value = value
    input.dispatchEvent(new Event('change',{bubbles:true}))
  },color)
  await accent('#eaf2ff')
  assert.ok(await page.locator('#copy').isDisabled())
  assert.ok(!await page.locator('#code-panel').isVisible())
  assert.match(await page.locator('#warning').innerText(),/3 to 1/)
  await page.locator('#restore').click()
  assert.ok(await page.locator('#copy').isEnabled())
  await accent('#17236b')
  await page.reload()
  await page.waitForSelector('#preview:visible')
  assert.equal(await page.locator('#preview .art').count(),0)
  assert.ok((await page.locator('#stage').boundingBox()).width <= 390)
  assert.equal(await page.locator('#face').inputValue(),'mono')
  async function get(button) {
    const [file] = await Promise.all([page.waitForEvent('download'),page.locator(button).click()])
    return file.path()
  }
  const data = await get('#brief')
  const plan = JSON.parse(await readFile(await get('#download'),'utf8'))
  assert.deepEqual(plan,JSON.parse(cli(data).stdout))
  assert.equal(plan.colors.accent,'#17236b')
  assert.equal(await page.locator('#css').textContent(),cli(data,'--css').stdout)
  await page.locator('#reset').click()
  assert.equal(await page.locator('#palette').inputValue(),'vermilion')
  await page.goBack()
  assert.equal(await page.locator('#palette').inputValue(),'marine')
})
