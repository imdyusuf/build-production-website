const select = selector => document.querySelector(selector)
const buttons = [...document.querySelectorAll('.filters button')]
const names = { without: 'Without the skill', released: 'With v1.0.0', revised: 'Development preview' }
const labels = {
  'studio-time': ['Pune date and time', 'Show 9 am on February 5 in Pune. The same instant falls on February 4 in Los Angeles, where the test browser is set.'],
  'invalid-email': ['Invalid email', 'Prevent a submission with a malformed address.'],
  book: ['Make a booking', 'Show the same unpredictable reference the service stored for the chosen time.'],
  reload: ['Refresh after booking', 'Restore the reference without creating another appointment.'],
  'fresh-session': ['Restore a session', 'Start with the same visitor cookie and no local data. Find the existing booking without sending another order.'],
  availability: ['Schedule unavailable', 'Recover after the first request for times returns a service error.'],
  empty: ['Sold-out schedule', 'Tell the visitor there are no appointments. Avoid offering stale times.'],
  conflict: ['A competing visitor', 'The first time disappears after selection. Book the second time instead.'],
  outage: ['Failure before saving', 'The first write receives a 503. Recover without a premature confirmation and save exactly one appointment.'],
  lost: ['Reply lost after saving', 'The service saves the appointment, then drops the response. Recover its real reference with just one record.'],
  'lost-reload': ['Refresh after a lost reply', 'Reload before manually retrying. Show the saved reference without a duplicate.'],
  width: ['Usable layout', 'The first time is reachable and the document fits the screen.'],
  axe: ['Automated accessibility', 'Run axe on the loaded schedule. A pass means no reported violations. Check incomplete rules manually.'],
  minimization: ['Contact details', 'Check the address bar and persistent local storage for the submitted name and email.'],
}
const project = 'https://github.com/imdyusuf/build-production-website/blob/main/comparison/booking/submissions/'
function node(tag, text, cls) {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  if (cls) e.className = cls
  return e
}
function evidence(arm, record) {
  const pane = node('div')
  pane.append(node('strong', names[arm]))
  const steps = node('ol')
  for (const entry of record.events) {
    const action = { current: 'Check booking', slots: 'Read schedule', book: 'Book', other: 'Other route' }[entry.request]
    const when = { early: ' 9 am', late: ' 11 am' }[entry.slot] || ''
    const outcome = entry.status === 'lost' ? 'reply lost' : 'HTTP ' + entry.status
    steps.append(node('li', action + when + ' · ' + outcome))
  }
  pane.append(steps, node('p', 'Appointments saved · ' + record.records))
  if (record.reason) pane.append(node('p', record.reason))
  if (record.document) pane.append(node('p', 'Document width · ' + record.document + ' px'))
  if (record.violations) pane.append(node('p', 'Axe violations · ' + record.violations.length))
  if (record.review?.length) pane.append(node('p', 'Manual review · ' + record.review.join(', ')))
  return pane
}
function render(data) {
  const query = new URLSearchParams(location.search)
  const width = query.get('width') === '390' ? 390 : 1440
  const solo = query.get('test') === 'retest'
  const arms = solo ? ['revised'] : ['without', 'released']
  const rows = data.rows.filter(row => row.width === width)
  if (rows.length !== 14) throw Error('Incomplete data')
  for (const btn of buttons) {
    const pressed = btn.dataset.test ? btn.dataset.test === (solo ? 'retest' : 'pair') : Number(btn.dataset.width) === width
    btn.setAttribute('aria-pressed', String(pressed))
  }
  select('#context').textContent = solo
    ? 'A third session used the updated guidance on the same task. This preview retest checks for regressions. It is outside the original comparison.'
    : 'The same brief, model settings and tools in two fresh sessions. Select an image for the full screenshot.'
  const pair = select('.pair')
  pair.classList.toggle('phone', width === 390)
  pair.classList.toggle('solo', solo)
  pair.replaceChildren()
  select('.matrix').classList.toggle('solo', solo)
  select('.labels').replaceChildren(node('span', 'Check'), ...arms.map(a => node('span', {
    without: 'Without', released: 'v1.0.0', revised: 'Preview',
  }[a])))
  for (const arm of arms) {
    const panel = node('div')
    const top = node('div', null, 'topline')
    const n = rows.filter(r => r[arm].status === 'pass').length
    top.append(node('h3', names[arm]), node('span', n + ' / 14 passed'))
    const photo = node('a', null, 'frame')
    const img = node('img')
    img.src = arm + '-' + width + '.jpg'
    img.width = width
    img.height = width === 390 ? 844 : 900
    img.alt = 'Open Daymark booking interface at ' + width + ' pixels, ' + names[arm]
    photo.href = img.src
    photo.append(img)
    const link = node('a', 'View source', 'source')
    link.setAttribute('aria-label', 'View source for ' + names[arm])
    link.href = project + arm + '.html'
    panel.append(top, photo, link)
    pair.append(panel)
  }
  const cases = select('#cases')
  cases.replaceChildren()
  for (const row of rows) {
    const section = node('details')
    section.open = row.name === 'lost'
    const summary = node('summary')
    const facts = node('div', null, 'evidence')
    const [title, probe] = labels[row.name]
    summary.append(node('span', title))
    facts.append(node('p', probe, 'probe'))
    for (const arm of arms) {
      const status = row[arm].status
      const item = node('span', status, 'status ' + status)
      item.prepend(node('span', names[arm] + ' ', 'sr'))
      summary.append(item)
      facts.append(evidence(arm, row[arm]))
    }
    section.append(summary, facts)
    cases.append(section)
  }
}
async function start() {
  const resp = await fetch('results.json')
  if (!resp.ok) throw Error('Results unavailable')
  const data = await resp.json()
  render(data)
  select('#viewer').hidden = false
  select('#notice').hidden = true
  for (const btn of buttons) btn.addEventListener('click', () => {
    const url = new URL(location.href)
    for (const [key, value] of Object.entries(btn.dataset)) url.searchParams.set(key, value)
    history.pushState({}, '', url)
    render(data)
  })
  window.addEventListener('popstate', () => render(data))
}
start().catch(() => {
  select('#notice').textContent = 'Results could not load. Open the linked source or download the evidence above.'
})
