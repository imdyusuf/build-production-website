// Only the second flow stores a record. The first confirmation lives in the DOM.
export const key = 'bpw:workshop:v1'
const ticket = { workshop: 'print', seats: 1 }

export function inspect(storage) {
  const raw = storage.getItem(key)
  if (raw === null) return false
  const saved = JSON.parse(raw)
  if (saved?.workshop !== ticket.workshop || saved?.seats !== 1) {
    throw new Error('Unexpected demo record')
  }
  return true
}

export function reserve(storage) {
  if (!inspect(storage)) storage.setItem(key, JSON.stringify(ticket))
  if (!inspect(storage)) throw new Error('Could not confirm the saved seat')
}

export function clearBooking(storage) {
  storage.removeItem(key)
  if (inspect(storage)) throw new Error('Could not clear the reservation')
}
