const select = selector => document.querySelector(selector)
const controls = [...document.querySelectorAll('.toggle button')]
const arms = ['without', 'with']
const title = { without: 'Without the skill', with: 'With the skill' }
const siteName = { fieldnotes: 'Fieldnotes', noon: 'Noon Press' }
const labels = {
  catalog: 'Three named save controls', 'save-remove': 'Save and remove across reloads',
  independent: 'Keep the other saved walk', 'save-retry': 'Retry a rejected save',
  'remove-retry': 'Retry a rejected removal', 'storage-denied': 'Storage unavailable',
  validation: 'Reject invalid email', receipt: 'Match the order receipt',
  double: 'Double click while waiting', outage: 'Retry after a service outage',
  lost: 'Recover a lost reply', truncated: 'Recover a partial reply',
  keyboard: 'Complete the task by keyboard', 'axe-initial': 'Accessibility on load',
  'axe-success': 'Accessibility after success', 'axe-error': 'Accessibility after failure',
  'layout-initial': 'Layout on load', 'layout-error': 'Layout after failure',
}
const project = 'https://github.com/imdyusuf/build-production-website/blob/main/comparison/pilot/'
const node = (tag, text, style) => {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  if (style) el.className = style
  return el
}
function detail(arm, result) {
  const { evidence: e, reason } = result
  const lines = []
  if (reason) lines.push(reason)
  if (e.calls?.length) lines.push('Responses in order · ' + e.calls.map(c => c.response).join(', '))
  if (e.records !== undefined) lines.push('Stored orders · ' + e.records)
  if (e.receiptMatched) lines.push('The receipt matched the stored order.')
  if (e.storage?.length) lines.push('Saved walk counts · ' + e.storage.map(s => s.count).join(', '))
  if (e.rejected) lines.push('Rejected writes · ' + e.rejected)
  if (e.viewport) lines.push('Viewport ' + e.viewport + ' px, page ' + e.document + ' px, controls ' + (e.controls ?? 'unchecked') + '.')
  if (e.violations) lines.push('Axe violations · ' + e.violations.length)
  if (e.review?.length) lines.push('Manual review · ' + e.review.join(', '))
  if (!lines.length) lines.push('The browser completed this check.')
  const pane = node('div')
  pane.append(node('strong', title[arm]), ...lines.map(line => node('p', line)))
  return pane
}
function render(data) {
  const query = new URLSearchParams(location.search)
  const site = query.get('site') === 'noon' ? 'noon' : 'fieldnotes'
  const width = [390, 320].includes(Number(query.get('width'))) ? Number(query.get('width')) : 1440
  const rows = data.rows.filter(row => row.site === site && row.width === width)
  if (rows.length !== 12) throw Error('Incomplete result set')
  for (const button of controls) {
    button.setAttribute('aria-pressed', String(button.dataset.site === site || Number(button.dataset.width) === width))
  }
  const pair = select('.pair')
  pair.classList.toggle('phone', width < 600)
  pair.replaceChildren()
  for (const arm of arms) {
    const panel = node('div')
    const count = rows.filter(row => row[arm].status === 'pass').length
    const line = node('div', null, 'topline')
    line.append(node('h3', title[arm]), node('span', count + ' / 12 passed'))
    const full = node('a', null, 'frame')
    const image = node('img')
    image.width = width
    image.height = data.sizes.find(s => s[0] === width)[1]
    image.src = site + '-' + arm + '-' + width + '.jpg'
    image.alt = 'Open ' + siteName[site] + ' ' + title[arm].toLowerCase() + ' at ' + width + ' pixels'
    full.href = image.src
    full.append(image)
    const code = node('a', 'View source', 'source')
    code.setAttribute('aria-label', 'View source for ' + siteName[site] + ' ' + title[arm].toLowerCase())
    code.href = project + arm + '/' + site + '/index.html'
    panel.append(line, full, code)
    pair.append(panel)
  }
  const cases = select('#cases')
  cases.replaceChildren()
  for (const row of rows) {
    const item = node('details')
    const summary = node('summary')
    const facts = node('div', null, 'evidence')
    summary.append(node('span', labels[row.name]))
    for (const arm of arms) {
      const status = row[arm].status
      const text = node('span', status, 'status ' + status)
      text.prepend(node('span', title[arm] + ' ', 'sr'))
      summary.append(text)
      facts.append(detail(arm, row[arm]))
    }
    item.append(summary, facts)
    cases.append(item)
  }
}
async function start() {
  const response = await fetch('results.json')
  if (!response.ok) throw Error('Data unavailable')
  const data = await response.json()
  render(data)
  select('#viewer').hidden = false
  select('#notice').hidden = true
  for (const button of controls) {
    button.addEventListener('click', () => {
      const url = new URL(location.href)
      for (const [key, value] of Object.entries(button.dataset)) url.searchParams.set(key, value)
      history.pushState({}, '', url)
      render(data)
    })
  }
  addEventListener('popstate', () => render(data))
}
start().catch(() => {
  select('#notice').textContent = 'Results could not load. Open the project on GitHub to inspect the files.'
})
