import { clearBooking, inspect, reserve } from './booking.js'

const find = selector => document.querySelector(selector)
const menu = find('.menu')
const links = find('#links')
const bar = find('.bar')
const small = matchMedia('(max-width:46rem)')

function expand(open) {
  menu.setAttribute('aria-expanded', String(open))
  links.classList.toggle('open', open)
}
menu.hidden = false
bar.classList.add('enhanced')
menu.addEventListener('click', () => {
  const open = !links.classList.contains('open')
  expand(open)
  if (open) links.querySelector('a').focus()
})
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) expand(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    expand(false)
    menu.focus()
  }
})
bar.addEventListener('focusout', event => {
  if (!bar.contains(event.relatedTarget)) expand(false)
})
small.addEventListener('change', () => expand(false))

const demo = find('.workbench')
const action = find('#test')
const fault = find('#fault')
const result = find('#result')
const reset = find('#reset')
const visual = find('#visual')
const saved = find('#stored')
let step

function view(el, title, count, tone = '') {
  const number = el.querySelector('b')
  el.querySelector('strong').textContent = title
  el.querySelector('.ticket').dataset.tone = tone
  number.textContent = String(count)
  number.dataset.count = String(count)
}

function stage(next, message, label) {
  step = next
  result.textContent = message
  action.textContent = label
  fault.parentElement.hidden = next !== 'start'
}

function start() {
  fault.checked = false
  view(visual, '1 seat available', 0)
  view(saved, '1 seat available', 0)
  stage('start', 'Compare the two booking flows.', 'Book both seats')
}

function boot() {
  try {
    if (!inspect(window.sessionStorage)) {
      start()
      return
    }
    view(visual, 'Booking lost', 0, 'bad')
    view(saved, 'Confirmed', 1, 'ok')
    stage('verified', 'Only the second page found a record after reload. The first confirmation was just a label.', 'Try again')
  } catch {
    view(visual, 'Not tested', 0)
    view(saved, 'Unavailable', '?', 'bad')
    stage('unavailable', 'The demo could not read tab storage. Reset the demo or allow storage for this site and retry.', 'Check storage')
  }
}

function restart() {
  try {
    clearBooking(window.sessionStorage)
    start()
  } catch {
    view(saved, 'Reset failed', '?', 'bad')
    stage('reset', 'The record could not be cleared. Check this tab’s storage permissions, then retry.', 'Retry reset')
  }
}

action.addEventListener('click', () => {
  if (step === 'verified' || step === 'reset') return restart()
  if (step === 'unavailable') return boot()
  if (step === 'booked') {
    // A real document reload discards UI state. Only the record survives.
    if (location.hash !== '#demo') history.replaceState(null, '', '#demo')
    location.reload()
    return
  }
  view(visual, 'Confirmed', 0, 'ok')
  if (step === 'start' && fault.checked) {
    view(saved, 'Save failed', 0, 'bad')
    stage('retry', 'The simulated write failed. The second page kept the seat unconfirmed. Retry the save.', 'Retry save')
    return
  }
  try {
    reserve(window.sessionStorage)
    view(saved, 'Confirmed', 1, 'ok')
    stage('booked', 'Both say “Confirmed.” Reload this page to check which one can recover the booking.', 'Reload and verify')
  } catch {
    view(saved, 'Save failed', '?', 'bad')
    stage('retry', 'Tab storage did not confirm the write. Allow storage or free up space and try again.', 'Retry save')
  }
})
reset.addEventListener('click', restart)
boot()
demo.hidden = false
if (step === 'verified' && location.hash === '#demo') {
  result.focus({preventScroll:true})
}

const feedback = find('#feedback')
const chooser = find('.agents')
const agents = new Map([
  ['codex', {
    name: 'Codex',
    path: '.agents/skills/',
    prefix: 'Use $build-production-website. ',
    instructions: 'Start a new Codex session in the project and paste this brief.',
  }],
  ['claude-code', {
    name: 'Claude Code',
    path: '.claude/skills/',
    prefix: '/build-production-website ',
    instructions: 'Start Claude Code in the project and paste the command and brief together.',
  }],
  ['cursor', {
    name: 'Cursor',
    path: '.agents/skills/',
    prefix: '',
    instructions: 'In a new Cursor Agent chat, type / and select build-production-website. Then paste this brief.',
  }],
])
const resetCopies = []

function showAgent(id, announce = false) {
  const agent = agents.get(id)
  chooser.querySelector('input[value="' + id + '"]').checked = true
  find('#agent-name').textContent = agent.name
  find('#agent-id').textContent = id
  find('#agent-path').textContent = agent.path
  find('#invocation').textContent = agent.prefix
  find('#start-chat').textContent = agent.instructions
  for (const clear of resetCopies) clear()
  feedback.textContent = announce ? 'Command and prompt updated for ' + agent.name + '.' : ''
}

function readAgent() {
  const id = new URL(location.href).searchParams.get('agent')
  showAgent(agents.has(id) ? id : 'codex')
}

chooser.addEventListener('change', event => {
  const id = event.target.value
  if (!agents.has(id)) return
  showAgent(id, true)
  const url = new URL(location.href)
  if (id === 'codex') url.searchParams.delete('agent')
  else url.searchParams.set('agent', id)
  url.hash = 'install'
  history.replaceState(history.state, '', url)
})
window.addEventListener('popstate', readAgent)
readAgent()
chooser.hidden = false

for (const btn of document.querySelectorAll('[data-copy]')) {
  const text = document.getElementById(btn.dataset.copy)
  const label = btn.querySelector('span')
  const icon = btn.querySelector('use')
  const container = btn.closest('.snippet')
  let timer
  let revision = 0
  function resetCopy() {
    revision++
    clearTimeout(timer)
    container.querySelector('.fallback')?.remove()
    label.textContent = 'Copy'
    icon.setAttribute('href', '#copy')
  }
  resetCopies.push(resetCopy)
  btn.hidden = false
  btn.addEventListener('click', async () => {
    resetCopy()
    const request = revision
    feedback.textContent = ''
    try {
      await navigator.clipboard.writeText(text.textContent)
      if (revision !== request) return
      label.textContent = 'Copied'
      icon.setAttribute('href', '#check')
      feedback.textContent = btn.dataset.copy === 'brief' ? 'Starter prompt copied.' : 'Install command copied.'
    } catch {
      if (revision !== request) return
      const range = document.createRange()
      range.selectNodeContents(text)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      const note = document.createElement('p')
      note.className = 'fallback'
      note.setAttribute('role', 'status')
      note.textContent = 'Clipboard access is blocked. Copy the selected text using your browser’s Copy command.'
      container.append(note)
      label.textContent = 'Retry'
      return
    }
    timer = setTimeout(resetCopy, 2400)
  })
}
