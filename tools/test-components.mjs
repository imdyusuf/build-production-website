import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import axe from 'axe-core'
import { files, start } from './component-preview.mjs'

const names = ['pricing', 'form', 'table', 'navigation', 'dialog', 'layout']

async function open(t, name, width = 1440) {
  const site = await start()
  t.after(() => site.close())
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => {
    if (r.method() !== 'GET' || new URL(r.url()).origin !== site.origin) errors.push(r.url())
  })
  page.on('response', r => { if (!r.ok()) errors.push(r.status() + ' ' + r.url()) })
  t.after(() => assert.deepEqual(errors, []))
  page.setDefaultTimeout(5000)
  await page.goto(site.origin + '/components/#' + name)
  await page.waitForSelector('[data-example=' + name + ']:visible')
  return page
}

async function choose(page, name) {
  await page.locator('#picker [href="#' + name + '"]').press('Enter')
  await page.waitForSelector('[data-example=' + name + ']:visible')
}

async function scan(page) {
  const issues = await page.evaluate(async () => (await axe.run()).violations.map(v =>
    [v.id, v.nodes.map(n => n.target), v.nodes[0].failureSummary]))
  assert.deepEqual(issues, [])
}

test('the static site embeds and exports the installed files verbatim', async () => {
  const pages = await files()
  for (const filename of [...names.map(n => n + '.html'), 'components.d.ts', 'components.css', 'components.js']) {
    const bytes = await readFile(new URL('../skills/build-production-website/assets/components/' + filename, import.meta.url), 'utf8')
    assert.equal(pages.get(filename), bytes)
    if (filename.endsWith('.html')) assert.ok(pages.get('index.html').includes(bytes))
  }
})

test('six examples fit phone, tablet and desktop widths in both themes', async t => {
  const page = await open(t, 'pricing')
  await page.addScriptTag({ content: axe.source })
  for (const dark of [false, true]) {
    if (dark) await page.click('#dark')
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      for (const name of names) {
        await choose(page, name)
        assert.equal(await page.locator('[data-example]:visible').count(), 1)
        const fits = await page.evaluate(() => [document.documentElement, document.querySelector('#stage'),
          document.querySelector('[data-example]:not([hidden]) .bpw')].every(el => el.scrollWidth <= el.clientWidth + 1))
        assert.ok(fits, [dark, width, name].join(' '))
        if (width === 320 || width === 1440) await scan(page)
      }
    }
  }
})

test('billing and pass selections announce the full charge and survive navigation', async t => {
  const page = await open(t, 'pricing')
  const status = page.locator('.bpw-pricing [role=status]')
  assert.equal(await status.textContent(), 'Maker selected · $18.00 per month')
  await page.locator('[value=month]').press('ArrowRight')
  await page.locator('[value=maker]').press('ArrowRight')
  assert.equal(await status.textContent(), 'Resident selected · $360.00 per year')
  await choose(page, 'form')
  await page.goBack()
  await status.waitFor()
  await page.locator('[value=year]').press('ArrowLeft')
  assert.equal(await status.textContent(), 'Resident selected · $36.00 per month')
  assert.match(await page.evaluate(async () => {
    const { pricing } = await import('./components.js')
    const root = document.querySelector('.bpw-pricing').cloneNode(true)
    root.querySelector('[data-month]').dataset.month = '-1'
    try { pricing(root) } catch (e) { return e.message }
  }), /cents/)
})

test('invalid fields receive focus, failures preserve entries and a retry works offline', async t => {
  const page = await open(t, 'form', 390)
  const submit = page.locator('[type=submit]')
  const status = page.locator('form [role=status]')
  await page.fill('[name=name]', '   ')
  await page.fill('[name=email]', 'broken')
  await submit.press('Enter')
  assert.equal(await page.locator('input:focus').getAttribute('name'), 'name')
  assert.equal(await page.locator('[aria-invalid=true]').count(), 2)
  await page.fill('[name=name]', 'Sam')
  await submit.press('Enter')
  assert.equal(await page.locator('input:focus').getAttribute('name'), 'email')
  await page.fill('[name=email]', 'sam@example.test')
  await page.check('#simulation input')
  await page.context().setOffline(true)
  await submit.click()
  await status.filter({ hasText: 'unconfirmed' }).waitFor()
  assert.equal(await page.inputValue('[name=email]'), 'sam@example.test')
  await page.uncheck('#simulation input')
  await submit.click()
  await status.filter({ hasText: 'Demo complete. Nothing sent.' }).waitFor()
  assert.equal(await page.locator('[aria-invalid=true]').count(), 0)
})

test('receiver required, duplicate sends blocked and disposal cancels pending work', async t => {
  const page = await open(t, 'form')
  const outcome = await page.evaluate(async () => {
    const { inquiry } = await import('./components.js')
    const form = document.querySelector('form').cloneNode(true)
    document.querySelector('form').replaceWith(form)
    const group = form.querySelector('fieldset')
    group.disabled = true
    let blocked = false, duplicate = false, calls = 0, release, signal
    try { inquiry(form) } catch { blocked = group.disabled }
    const stop = inquiry(form, (data, s) => {
      signal = s
      calls++
      return new Promise(resolve => { release = resolve })
    })
    try { inquiry(form, async () => 'again') } catch { duplicate = true }
    form.elements.namedItem('name').value = 'Sam'
    form.elements.namedItem('email').value = 'sam@example.test'
    form.requestSubmit()
    form.requestSubmit()
    const busy = form.getAttribute('aria-busy')
    stop()
    const aborted = signal.aborted && group.disabled
    const dispose = inquiry(form, async () => '<b>Receipt</b>')
    stop()
    form.requestSubmit()
    release('Stale result')
    await Promise.resolve()
    const status = form.querySelector('[role=status]')
    const result = [blocked, duplicate, calls, busy, aborted, status.textContent, status.childElementCount]
    dispose()
    return result
  })
  assert.deepEqual(outcome, [true, true, 1, 'true', true, '<b>Receipt</b>', 0])
})

test('table sorts numbers, retains equal rows, filters to zero and recovers', async t => {
  const page = await open(t, 'table', 320)
  assert.ok(await page.locator('.bpw-scroll').evaluate(el => el.scrollWidth <= el.clientWidth))
  const seats = page.getByRole('button', { name: 'Seats' })
  const rows = page.locator('tbody tr:visible th')
  await seats.press('Enter')
  assert.deepEqual(await rows.allTextContents(), ['Block printing', 'Book binding', 'Risograph', 'Letterpress'])
  await seats.press('Space')
  assert.equal(await page.getAttribute('[aria-sort]', 'aria-sort'), 'descending')
  await page.fill('[type=search]', '   PRINT ')
  assert.deepEqual(await rows.allTextContents(), ['Block printing'])
  await page.fill('[type=search]', 'xyz')
  assert.ok(await page.isVisible('[data-empty]'))
  assert.equal(await rows.count(), 0)
  await page.fill('[type=search]', '')
  assert.equal(await rows.first().innerText(), 'Letterpress')
  await page.getByRole('button', { name: 'Date' }).press('Enter')
  assert.equal(await page.locator('[aria-sort]').count(), 1)
  assert.equal(await rows.last().innerText(), 'Book binding')
})

test('mobile navigation closes on Escape, outside focus, selection and resize', async t => {
  const page = await open(t, 'navigation')
  const button = page.locator('[data-toggle]')
  assert.ok(await button.isHidden())
  await page.click('#phone')
  await button.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('a:focus').innerText(), 'Studio')
  await page.keyboard.press('Escape')
  assert.ok(await page.isVisible('[data-toggle]:focus'))
  assert.ok(await page.isHidden('[data-links]'))
  await button.click()
  await page.focus('#dark')
  assert.equal(await button.getAttribute('aria-expanded'), 'false')
  await button.click()
  await page.click('#phone')
  assert.ok(await page.isVisible('[data-links]'))
  await page.click('#phone')
  assert.ok(await page.isHidden('[data-links]'))
  await button.press('Space')
  await page.click('[data-links] a[href="#table"]')
  await page.waitForSelector('.bpw-table:visible')
  assert.equal(await button.getAttribute('aria-expanded'), 'false')
})

test('modal takes focus and restores it for both dismissal paths', async t => {
  const page = await open(t, 'dialog', 320)
  await page.addScriptTag({ content: axe.source })
  for (const key of ['Escape', 'Enter']) {
    await page.locator('[data-open]').press('Enter')
    assert.ok(await page.isVisible('dialog[open] [data-close]:focus'))
    await scan(page)
    await page.keyboard.press(key)
    await page.waitForSelector('[data-open]:focus')
    assert.ok(await page.isHidden('dialog'))
  }
})

test('responsive layout wraps inside the phone frame and keeps a usable link', async t => {
  const page = await open(t, 'layout')
  const art = page.locator('.bpw-layout svg')
  const text = page.locator('.bpw-layout div')
  assert.ok((await art.boundingBox()).x < (await text.boundingBox()).x)
  await page.click('#phone')
  const bounds = await art.boundingBox()
  assert.ok(bounds.y + bounds.height < (await text.boundingBox()).y)
  await page.locator('.bpw-layout a').press('Enter')
  await page.waitForSelector('.bpw-table:visible')
})

test('source and copy fallback use original markup, including disabled controls', async t => {
  const page = await open(t, 'pricing')
  const pages = await files()
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  for (const name of names) {
    await choose(page, name)
    await page.click('#copy')
    assert.equal(await page.locator('pre code').textContent(), pages.get(name + '.html'))
    assert.ok(await page.isVisible('pre:focus'))
    assert.equal(await page.getAttribute('#fragment','href'), './' + name + '.html')
  }
})

test('without scripts the links and rows remain readable and submission is disabled', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  t.after(() => browser.close())
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } })
  const pages = await files()
  await page.setContent('<style>' + pages.get('components.css') + '</style>' +
    names.map(n => pages.get(n + '.html')).join('\n'))
  assert.equal(await page.locator('[data-links] a:visible').count(), 4)
  assert.ok(await page.isHidden('[data-toggle]'))
  assert.ok(await page.isDisabled('form [type=submit]'))
  assert.ok(await page.isDisabled('[data-open]'))
  assert.equal(await page.locator('tbody tr:visible').count(), 4)
  assert.equal(await page.locator('[data-price]').first().innerText(), '$18.00 per month')
})
