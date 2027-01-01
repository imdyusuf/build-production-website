const $ = id => document.getElementById(id)
const examples = {
  320: ['The form spills off the screen.', 'A 380 px minimum width expands the document to 399 px. The booking button and time slots extend beyond the 320 px viewport.', 'form { min-width: 380px }'],
  390: ['The button covers both times.', 'Moving the booking button up 48 px places it over the time slots. The pointer checks hit the button when trying to select a time.', 'form button { transform: translateY(-48px) }'],
  768: ['The heading loses its alignment.', 'The title moved 18 px to the left while the paragraph stayed in place. The checker compares the title position with its approved coordinates.', 'h1 { transform: translateX(-18px) }'],
  1440: ['The booking button changes color.', 'Its size and position still match. Only the screenshot comparison flags the switch from blue to red.', 'form button { background: #a23246 }'],
}
const hints = {
  reference: 'Approved v1.0.0 workshop',
  current: 'With one deliberate CSS change',
  split: 'Drag or use arrow keys. Before on the left.',
  difference: 'Pink marks changed pixels.',
}
const modes = [...document.querySelectorAll('[data-mode]')]
const cases = [...document.querySelectorAll('[data-width]')]
const photos = ['reference', 'current', 'difference']
let rows, sequence = 0
function reveal() {
  $('sheet').style.setProperty('--reveal', $('slider').value + '%')
  $('slider').setAttribute('aria-valuetext', $('slider').value + '% original')
}
function fail() {
  $('notice').hidden = false
  $('notice').firstChild.textContent = 'The comparison could not load. You can still '
  $('viewer').hidden = true
  $('decision').hidden = true
}
async function render() {
  const update = ++sequence
  const params = new URLSearchParams(location.search)
  const requested = params.get('width')
  const width = Object.hasOwn(examples, requested) ? requested : '390'
  const mode = Object.hasOwn(hints, params.get('mode')) ? params.get('mode') : 'split'
  const row = rows.find(r => String(r.width) === width)
  const [title, description, css] = examples[width]
  $('cases').hidden = false
  for (const btn of cases) btn.setAttribute('aria-pressed', String(btn.dataset.width === width))
  for (const btn of modes) btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode))
  if (!row || row.status !== 'failed') return fail()
  $('viewer').setAttribute('aria-busy', 'true')
  const changed = $('sheet').dataset.width !== width
  try {
    if (changed) {
      const paths = photos.map(key => 'press-' + width + '-' + key + '.png')
      const images = paths.map(path => {
        const image = new Image()
        image.src = path
        return image
      })
      await Promise.all(images.map(image => image.decode()))
      if (sequence !== update) return
      const w = Math.max(...images.map(i => i.naturalWidth))
      const h = Math.max(...images.map(i => i.naturalHeight))
      $('sheet').style.setProperty('--ratio', w / h)
      $('sheet').dataset.width = width
      photos.forEach((key, i) => {
        $(key).src = paths[i]
        $(key).style.width = (images[i].naturalWidth / w * 100) + '%'
        $(key).alt = hints[key] + ', ' + width + ' px. ' + (key === 'reference' ? 'Original layout.' : title)
      })
      $('slider').value = '50'
      reveal()
    }
    $('count').textContent = row.pixels.toLocaleString('en-US') + ' changed pixels'
    $('finding').textContent = title
    $('reason').textContent = description
    $('edit').textContent = css
    $('reference').hidden = !['reference', 'split'].includes(mode)
    $('layer').hidden = !['current', 'split'].includes(mode)
    $('layer').style.clipPath = mode === 'current' ? 'none' : ''
    $('difference').hidden = mode !== 'difference'
    $('slider').hidden = $('line').hidden = mode !== 'split'
    $('hint').textContent = hints[mode]
    $('open').href = $(mode === 'split' ? 'current' : mode).src
    $('open').textContent = mode === 'split' ? 'Open after' : 'Open full size'
    $('viewer').removeAttribute('aria-busy')
    $('viewer').hidden = $('decision').hidden = false
    $('notice').hidden = true
  } catch {
    if (sequence === update) fail()
  }
}
async function start() {
  const reply = await fetch('report.json')
  if (!reply.ok) throw Error('Unavailable')
  rows = (await reply.json()).results
  if (!Array.isArray(rows)) throw Error('Missing results')
  for (const btn of [...cases, ...modes]) btn.addEventListener('click', () => {
    const url = new URL(location.href)
    for (const [key, value] of Object.entries(btn.dataset)) url.searchParams.set(key, value)
    if (url.href !== location.href) history.pushState({}, '', url)
    render()
  })
  window.addEventListener('popstate', render)
  $('slider').addEventListener('input', reveal)
  await render()
}
start().catch(fail)
