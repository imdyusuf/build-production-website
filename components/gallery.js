import { navigation, dialog, pricing, inquiry, table } from './components.js'

const select = selector => document.querySelector(selector)
const stage = select('#stage')
const links = [...document.querySelectorAll('#picker a')]
const examples = [...stage.querySelectorAll('[data-example]')]
const guide = {
  pricing: ['Studio passes', 'Switch to annual billing, then select Resident. The total shows the full amount due for the year.', 'Call pricing(root). Set each monthly and annual price in cents.'],
  form: ['Workshop inquiry', 'Try an invalid email. Then use sample details to test failure and retry. This demo never sends your data.', 'Call inquiry(form, send). Supply an async receiver before enabling the fields.'],
  table: ['Workshop schedule', 'Sort by seats, then search for a workshop. Clear the filter to restore the sorted rows.', 'Call table(root). Use data-value for dates or other formatted values.'],
  navigation: ['Studio navigation', 'Turn on Phone. Open the menu and press Escape, or choose a link to visit another example.', 'Call navigation(root). Replace the sample destinations and give the links a unique ID.'],
  dialog: ['Materials list', 'Open the list with Enter. Press Escape and check that focus returns to the button.', 'Call dialog(root). Keep the heading and description IDs unique.'],
  layout: ['Studio feature', 'Switch between wide and phone views. The artwork and text stack when space runs out.', 'Add the HTML and CSS. Replace the artwork, text and destination. No script needed.']
}

function simulate(_data, signal) {
  const fail = select('#simulation input').checked
  return new Promise((resolve, reject) => {
    function abort() { clearTimeout(timer); reject(signal.reason) }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      if (fail) reject(Error('Demo failure'))
      else resolve('Demo complete. Nothing sent.')
    }, 450)
    signal.addEventListener('abort', abort, { once: true })
  })
}

navigation(select('.bpw-nav'))
dialog(select('.bpw-dialog'))
pricing(select('.bpw-pricing'))
inquiry(select('.bpw-form'), simulate)
table(select('.bpw-table'))

for (const id of ['phone', 'dark']) {
  const button = select('#' + id)
  button.onclick = () => button.setAttribute('aria-pressed', String(stage.classList.toggle(id)))
}

const copy = select('#copy')
const source = select('pre code')
const result = select('#result')
const details = select('details')
let active
async function show() {
  const hash = location.hash
  if (hash === '#main' && active) return
  const link = links.find(item => item.hash === hash) || links[0]
  if (link === active) return
  active = link
  const key = link.hash.slice(1)
  const transfer = stage.contains(document.activeElement)
  select('dialog[open]')?.close()
  for (const item of links) {
    if (item === link) item.setAttribute('aria-current', 'location')
    else item.removeAttribute('aria-current')
  }
  for (const panel of examples) panel.hidden = panel.dataset.example !== key
  const [name, hint, setup] = guide[key]
  select('#name').textContent = name
  select('#hint').textContent = hint
  select('#setup').textContent = setup
  select('#index').textContent = '0' + (links.indexOf(link) + 1) + ' / 0' + links.length
  select('#simulation').hidden = key !== 'form'
  const filename = './' + key + '.html'
  select('#fragment').href = filename
  copy.disabled = true
  details.open = false
  source.textContent = result.textContent = ''
  if (transfer) stage.focus()
  try {
    const response = await fetch(filename)
    if (!response.ok) throw Error('Missing file')
    const html = await response.text()
    if (active !== link) return
    source.textContent = html
    copy.disabled = false
  } catch {
    if (active === link) result.textContent = 'HTML unavailable. Use the Source link above.'
  }
}

copy.onclick = async () => {
  const link = active
  try {
    await navigator.clipboard.writeText(source.textContent)
    if (active === link) result.textContent = 'HTML copied.'
  } catch {
    if (active !== link) return
    details.open = true
    select('pre').focus()
    window.getSelection().selectAllChildren(source)
    result.textContent = 'HTML selected. Use your device’s copy command.'
  }
}
select('#loading').hidden = true
select('#gallery').hidden = false
window.addEventListener('hashchange', show)
show()
