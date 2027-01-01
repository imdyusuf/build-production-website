const form = document.querySelector('form')
const fieldset = form.querySelector('fieldset')
const choices = [...form.querySelectorAll('input')]
const action = form.querySelector('button')
const statusText = form.querySelector('[role=status]')
let state = null
let pending = false

function render(message) {
  const full = state?.taken.length === choices.length && !state.mine
  fieldset.disabled = pending || !state || Boolean(state.mine)
  for (const choice of choices) {
    const unavailable = state?.taken.includes(choice.value) && choice.value !== state.mine
    choice.disabled = Boolean(unavailable)
    choice.nextElementSibling.textContent = unavailable ? 'Full' : ''
    if (unavailable) choice.checked = false
    if (state?.mine) choice.checked = choice.value === state.mine
  }
  action.disabled = false
  action.setAttribute('aria-disabled', String(pending))
  action.textContent = pending
    ? 'Checking…'
    : !state || full
      ? 'Check availability'
      : state.mine
        ? 'Cancel reservation'
        : 'Reserve a seat'
  const time = state?.mine === 'morning' ? '10:00 am' : '2:00 pm'
  statusText.textContent =
    message ??
    (state?.mine
      ? 'Reserved for ' + time + '.'
      : full
        ? 'Both sessions are full.'
        : 'One seat per session.')
}

async function update(method, slot) {
  if (pending) return
  pending = true
  render('Checking availability…')
  let message
  try {
    const response = await fetch('/api/reservations', {
      method,
      headers: slot ? { 'X-Session': slot } : {},
    })
    if (!response.ok && response.status !== 409) throw Error()
    const data = await response.json()
    if (
      !Array.isArray(data.taken) ||
      !(data.mine === null || choices.some((c) => c.value === data.mine))
    )
      throw Error()
    state = data
    if (response.status === 409 && !state.mine)
      message = 'That seat was just taken. Check the other session.'
    else if (method === 'DELETE') message = 'Reservation cancelled.'
  } catch {
    state = null
    message = 'Could not verify the reservation. Check availability to retry.'
  } finally {
    pending = false
    render(message)
  }
}
form.addEventListener('submit', (event) => {
  event.preventDefault()
  if (!state || (!state.mine && state.taken.length === choices.length)) return update('GET')
  if (state.mine) return update('DELETE')
  const selected = choices.find((c) => c.checked && !c.disabled)
  if (selected) return update('POST', selected.value)
})
update('GET')
