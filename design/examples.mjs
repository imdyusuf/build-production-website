import { poster, lamp, wheel, shore } from './art.mjs'

export const briefs = {
  attend: { subject: 'Offset', audience: 'print festival visitors', action: 'choose a workshop',
    intent: 'attend', priority: 'explore', artwork: true },
  shop: { subject: 'Forma 01', audience: 'lighting shoppers', action: 'review a lamp finish',
    intent: 'shop', priority: 'explore', artwork: true },
  book: { subject: 'City tune-up', audience: 'local cyclists', action: 'choose a repair time',
    intent: 'book', priority: 'act', artwork: true },
  manage: { subject: 'Dispatch', audience: 'depot leads', action: 'review a delayed shipment',
    intent: 'manage', priority: 'act', artwork: false },
  read: { subject: 'When the water falls', audience: 'coastal field guide readers', action: 'find a tide pool',
    intent: 'read', priority: 'explore', artwork: true },
}
const group = (values, active, label) => '<div class="options" role="group" aria-label="' + label + '">' +
  values.map((value,i) => '<button data-option="' + i + '" aria-pressed="' + (i === active) + '">' + value +
    '</button>').join('') + '</div>'
const title = s => '<h3>' + s + '</h3>'
const head = (start, end) => '<div class="mast"><b>' + start + '</b><span>' + end + '</span></div>'
const act = (label, detail, open) => '<button class="primary" data-open aria-expanded="' + open +
  '" aria-controls="sample-detail">' + (open ? 'Close details' : label) + '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 9h14' +
  (open ? '' : 'M9 2v14') + '"/></svg></button><div id="sample-detail"' + (open ? '' : ' hidden') + '>' + detail + '</div>'
const media = (plan, draw) => plan.composition.artwork ? '<div class="image">' + draw() + '</div>' : ''
const order = (plan, story, task) => plan.priority === 'explore' ? story + task : task + story

function festival(p, i, open) {
  const workshops = ['Type cutting', 'Poster printing', 'Book binding']
  const times = ['10:00', '13:30', '16:00']
  const names = workshops.map((name,n) => '<b>' + times[n] + '</b> ' + name)
  const intro = '<div class="poster"><div>' + title('Offset') +
    '<p class="strap">Print Festival</p><p class="stamp">18 October<br>Old Mill, Pune</p></div>' + media(p, poster) + '</div>'
  const program = '<div class="program"><div class="sample-label">Workshop program · IST</div>' +
    group(names,i,'Choose a workshop') + act('View session',workshops[i] + ' · ' + times[i] +
    ' IST on 18 October. Studio ' + (i+1) + ', Old Mill, Pune. Materials provided.', open) + '</div>'
  return head('OFFSET / 07','Independent print fair') + order(p,intro,program)
}
function store(p, i, open) {
  const finish = ['Persimmon','Lichen'][i], price = ['₹8,400','₹8,900'][i]
  const showcase = '<div class="object">' + media(p, () => lamp(i)) +
    '<p class="sample-label">01 / Spun aluminium · 38 cm</p></div>'
  const choice = '<div class="product"><span class="sample-label">Table lighting</span>' + title('Forma 01') +
    '<p>A low dome of spun metal casts a ring of warm light.</p>' +
    '<p class="price">' + price + '</p><p class="finish">Finish · ' + finish + '</p>' +
    group(['Persimmon','Lichen'],i,'Select finish') +
    act('Review lamp', 'Forma 01 · ' + finish + ' · ' + price + '. In stock. One lamp, 38 cm tall.',open) + '</div>'
  return head('Moro','Objects for the home') + '<div class="duo">' + order(p,showcase,choice) + '</div>'
}
function booking(p, i, open) {
  const times = ['09:30', '11:00', '15:30']
  const intro = '<div class="service">' + media(p,wheel) + title('City tune-up') +
    '<p>Brakes, gears and tire pressure. Bring your bike to the workshop on Park Road.</p></div>'
  const choose = '<div class="booking"><div class="sample-label">City tune-up · 45 min · ₹650</div>' +
    '<h3 class="date">Saturday, 16 Jan</h3><p>Park Road, Pune · IST</p>' + group(times,i,'Appointment time in IST') +
    act('Review time','16 Jan at ' + times[i] + ' IST · ₹650. Pay at the workshop. This example holds no slot.',open) + '</div>'
  return head('Spoke Works','Bike repair') + '<div class="duo">' + order(p,intro,choose) + '</div>'
}
function operations(p, i, open) {
  const loads = [['RX-204','Pune','Late','Mira'],['RX-208','Nashik','Late','Ajay'],['RX-218','Mumbai','Ready','Reva'],['RX-220','Panaji','En route','Jai'],['RX-246','Surat','En route','Jo']]
  const summary = '<div class="overview"><div class="sample-label">Outbound · Morning shift</div>' +
    '<strong>2 of 5 loads late</strong><div class="chart" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div>'
  const selection = loads[i]
  const queue = '<div class="queue"><div class="sample-label">Select a shipment</div>' +
    group(loads.map(([id,place,status])=>'<b>'+id+'</b><span>'+place+'</span><span>'+status+'</span>'),i,'Select shipment') +
    act('Inspect ' + selection[0], selection[0] + ' · ' + selection[2] + ' to ' + selection[1] + '. Owner ' + selection[3] + '.',open) + '</div>'
  return head('Parcel / 04','West depot') + title('Dispatch') + order(p,summary,queue)
}
function journal(p, i, open) {
  const story = '<div class="lead-story">' + title('When the water falls') +
    '<p>Notes from a morning on the rocky shore.</p>' + media(p,shore) + '</div>'
  const guide = '<div class="guide"><div class="sample-label">Field note 08 · Tide pools</div>' +
    '<p>Look for shallow hollows in the rock just after the tide retreats. A ripple in still water often gives away a shrimp.</p>' +
    act('Read the next passage','In the first pool I count six spiral shells. In the next, one tiny crab stands still beneath a blade of green weed.',open) + '</div>'
  return head('Estuary','Field journal') + order(p,story,guide)
}

export function sample(plan, selected, open) {
  return ({attend:festival,shop:store,book:booking,manage:operations,read:journal})[plan.intent](plan,selected,open)
}
