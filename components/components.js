// Enhance one matching HTML fragment at a time. Dispose it before replacing the root.
const active = new WeakMap()
function mount(root, setup) {
  if (!root || active.has(root)) throw Error('Supply a mounted element that has not been enhanced yet.')
  const controller = new AbortController()
  const { signal } = controller
  const on = (element, event, handler) => element.addEventListener(event, handler, { signal })
  const get = selector => {
    const element = root.querySelector(selector)
    if (!element) throw Error('Component is missing ' + selector)
    return element
  }
  let cleanup
  try { cleanup = setup({ get, on, signal }) }
  catch (error) { controller.abort(); throw error }
  active.set(root, controller)
  return () => {
    if (active.get(root) !== controller) return
    active.delete(root)
    controller.abort()
    cleanup?.()
  }
}

export function navigation(root) {
  return mount(root, ({ get, on }) => {
    const button = get('[data-toggle]')
    const links = get('[data-links]')
    if (!links.id || button.getAttribute('aria-controls') !== links.id) throw Error('Connect the menu button to its links.')
    const set = open => button.setAttribute('aria-expanded', String(open))
    on(button, 'click', () => set(button.getAttribute('aria-expanded') !== 'true'))
    on(root, 'keydown', event => {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        set(false)
        button.focus()
      }
    })
    on(links, 'click', event => { if (event.target.closest('a')) set(false) })
    on(root, 'focusout', event => { if (!root.contains(event.relatedTarget)) set(false) })
    on(root.ownerDocument, 'pointerdown', event => { if (!root.contains(event.target)) set(false) })
    const observer = new ResizeObserver(() => {
      if (!button.getClientRects().length) set(false)
      else if (links.contains(root.ownerDocument.activeElement)) set(true)
    })
    observer.observe(root)
    button.hidden = false
    set(false)
    return () => { observer.disconnect(); set(false); button.hidden = true }
  })
}

export function dialog(root) {
  return mount(root, ({ get, on }) => {
    const opener = get('[data-open]')
    const panel = get('dialog')
    const close = get('[data-close]')
    if (typeof panel.showModal !== 'function') throw Error('Provide a fallback for browsers without modal dialogs.')
    on(opener, 'click', () => { if (!panel.open) panel.showModal() })
    on(close, 'click', () => panel.close())
    on(panel, 'close', () => { if (!panel.open && opener.isConnected) opener.focus() })
    opener.disabled = false
    return () => { if (panel.open) panel.close(); opener.disabled = true }
  })
}

export function inquiry(form, send) {
  if (typeof send !== 'function') throw Error('Connect a receiver before enabling the form.')
  return mount(form, ({ get, on, signal }) => {
    const group = get('fieldset')
    const status = get('[role=status]')
    const submit = get('[type=submit]')
    const fields = [...form.querySelectorAll('[data-field]')].map(input => {
      const message = form.ownerDocument.getElementById(input.getAttribute('aria-describedby'))
      if (!message || !form.contains(message)) throw Error('Each field needs its own local message.')
      return { input, message }
    })
    const label = submit.textContent
    const native = form.noValidate
    let pending = false
    function busy(value) {
      pending = value
      form.setAttribute('aria-busy', String(value))
      for (const { input } of fields) input.readOnly = value
      submit.setAttribute('aria-disabled', String(value))
      submit.textContent = value ? 'Sending…' : label
    }
    function check({ input, message }) {
      const invalid = !input.validity.valid || (input.required && !input.value.trim())
      message.textContent = invalid ? input.validationMessage || 'Enter a value.' : ''
      if (invalid) input.setAttribute('aria-invalid', 'true')
      else input.removeAttribute('aria-invalid')
      return invalid
    }
    for (const field of fields) on(field.input, 'input', () => {
      if (!pending) {
        status.textContent = ''
        if (field.input.hasAttribute('aria-invalid')) check(field)
      }
    })
    on(form, 'submit', async event => {
      event.preventDefault()
      if (pending) return
      const invalid = fields.filter(check)
      if (invalid.length) {
        status.textContent = 'Check the highlighted fields.'
        invalid[0].input.focus()
        return
      }
      const data = new FormData(form)
      busy(true)
      status.textContent = ''
      try {
        const receipt = await send(data, signal)
        if (signal.aborted) return
        if (typeof receipt !== 'string' || !receipt.trim()) throw Error('Missing confirmation')
        status.textContent = receipt
      } catch {
        if (!signal.aborted) status.textContent = 'Submission unconfirmed. Your entries are still here.'
      } finally {
        if (!signal.aborted) busy(false)
      }
    })
    form.noValidate = true
    group.disabled = false
    status.textContent = ''
    return () => {
      busy(false)
      form.noValidate = native
      group.disabled = true
      for (const { input, message } of fields) { input.removeAttribute('aria-invalid'); message.textContent = '' }
      status.textContent = 'Form unavailable.'
    }
  })
}

export function table(root) {
  return mount(root, ({ get, on }) => {
    const filter = get('[type=search]')
    const body = get('tbody')
    const status = get('[role=status]')
    const empty = get('[data-empty]')
    const rows = [...body.rows]
    const columns = [...root.querySelectorAll('th button[data-sort]')]
    const collator = new Intl.Collator(root.lang || document.documentElement.lang || undefined, { numeric: true, sensitivity: 'base' })
    const value = cell => cell.dataset.value ?? cell.textContent.trim()
    let column, ascending = true
    function update() {
      const term = filter.value.toLowerCase().trim()
      let count = 0
      for (const row of rows) {
        row.hidden = ![...row.cells].some(cell => cell.textContent.toLowerCase().includes(term))
        if (!row.hidden) count++
      }
      empty.hidden = count !== 0
      status.textContent = count + ' of ' + rows.length + ' rows' +
        (column ? ', ' + column.textContent.trim() + (ascending ? ' ascending' : ' descending') : '')
    }
    for (const button of columns) {
      const th = button.closest('th')
      button.disabled = false
      on(button, 'click', () => {
        ascending = column === button ? !ascending : true
        column = button
        for (const item of columns) item.closest('th').removeAttribute('aria-sort')
        th.setAttribute('aria-sort', ascending ? 'ascending' : 'descending')
        const sorted = [...rows].sort((a,b) => {
          const x = value(a.cells[th.cellIndex]), y = value(b.cells[th.cellIndex])
          const order = button.dataset.sort === 'number' ? Number(x) - Number(y) : collator.compare(x,y)
          return ascending ? order : -order
        })
        body.append(...sorted)
        update()
      })
    }
    on(filter, 'input', update)
    filter.disabled = false
    update()
    return () => {
      for (const button of columns) { button.disabled = true; button.closest('th').removeAttribute('aria-sort') }
      for (const row of rows) row.hidden = false
      body.append(...rows)
      filter.disabled = true
      empty.hidden = true
      status.textContent = ''
    }
  })
}

export function pricing(root) {
  return mount(root, ({ get, on }) => {
    const periods = get('[data-periods]')
    const plans = get('[data-plans]')
    const status = get('[role=status]')
    const cards = [...plans.querySelectorAll('[data-month]')]
    const money = new Intl.NumberFormat(root.lang || 'en-US', { style: 'currency', currency: root.dataset.currency })
    const display = (card, key) => {
      const cents = card.dataset[key]
      if (!/^\d+$/.test(cents) || !Number.isSafeInteger(Number(cents))) throw Error('Supply whole price amounts in cents.')
      return money.format(Number(cents) / 100) + (key === 'year' ? ' per year' : ' per month')
    }
    for (const card of cards) { display(card, 'month'); display(card, 'year') }
    function update() {
      const key = get('[data-periods] input:checked').value
      for (const card of cards) {
        const price = display(card, key)
        card.querySelector('[data-price]').textContent = price
        if (card.querySelector('input').checked)
          status.textContent = card.querySelector('[data-name]').textContent + ' selected · ' + price
      }
    }
    on(root, 'change', update)
    update()
    periods.disabled = plans.disabled = false
    return () => { periods.disabled = plans.disabled = true }
  })
}
