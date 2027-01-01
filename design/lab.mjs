import { choices, designCSS, planDesign } from '../skills/build-production-website/scripts/design-system.mjs'
import { briefs, sample } from './examples.mjs'

const el = id => document.getElementById(id)
const cap = s => s[0].toUpperCase() + s.slice(1)
const variables = document.createElement('style')
document.head.append(variables)
const roles = {paper:'Paper', ink:'Ink', muted:'Muted', accent:'Action', onAccent:'Label', focus:'Focus'}
const fill = (id, options) => {
  for (const value of options) el(id).add(new Option(cap(value),value))
}
fill('palette',choices.palettes)
fill('face',choices.faces)
let brief, selected = 0, open = false, size = 'fluid', plan, css
function load() {
  const query = new URLSearchParams(location.search)
  const intent = choices.intents.includes(query.get('intent')) ? query.get('intent') : 'attend'
  if (intent !== brief?.intent) { selected = 0; open = false }
  brief = { ...briefs[intent] }
  for (const [field, options] of [['priority',choices.priorities], ['palette',choices.palettes], ['face',choices.faces]])
    if (options.includes(query.get(field))) brief[field] = query.get(field)
  if (/^[a-f0-9]{6}$/i.test(query.get('accent') ?? '')) brief.colors = { accent: '#' + query.get('accent') }
  if (query.get('artwork') === 'off') brief.artwork = false
  size = query.get('size') === 'phone' ? 'phone' : 'fluid'
  render()
}
function save() {
  const url = new URL(location.href)
  url.search = ''
  url.searchParams.set('intent',brief.intent)
  for (const key of ['priority','palette','face']) if (brief[key]) url.searchParams.set(key,brief[key])
  if (brief.colors) url.searchParams.set('accent',brief.colors.accent.slice(1))
  if (!brief.artwork && brief.intent !== 'manage') url.searchParams.set('artwork','off')
  if (size === 'phone') url.searchParams.set('size',size)
  if (url.href !== location.href) history.pushState({},'',url)
  render()
}
function draw() {
  const preview = el('preview')
  preview.dataset.intent = plan.intent
  preview.dataset.priority = plan.priority
  preview.classList.toggle('no-art',!plan.composition.artwork)
  preview.innerHTML = sample(plan,selected,open)
}
el('preview').addEventListener('click', event => {
  const target = event.target.closest('button')
  if (!target) return
  if (target.hasAttribute('data-open')) open = !open
  else selected = Number(target.dataset.option)
  draw()
  const query = target.hasAttribute('data-open') ? '[data-open]' : '[data-option="' + selected + '"]'
  el('preview').querySelector(query).focus({ preventScroll:true })
})
function render() {
  plan = planDesign(brief)
  const failed = plan.checks.filter(pair => !pair.pass)
  const safe = !failed.length
  const fallback = { ...brief }
  delete fallback.colors
  css = safe ? designCSS(brief) : ''
  el('copy').disabled = !safe
  el('code-panel').hidden = !safe
  el('restore').disabled = !brief.colors
  el('accent').value = plan.colors.accent
  el('hex').textContent = plan.colors.accent
  el('warning').textContent = safe ? '' :
    'Action against paper measures ' + failed[0].ratio + ' to 1. Choose at least 3 to 1 to export CSS. The preview uses the original palette.'
  // Size type and spacing to the embedded sample. Export ordinary viewport units.
  variables.textContent = (css || designCSS(fallback)).replace(':root','#preview').replaceAll('vw','cqi')
  draw()
  el('stage').parentElement.classList.toggle('phone',size === 'phone')
  for (const [field,value] of [['intent',brief.intent],['priority',brief.priority],['size',size]])
    for (const btn of document.querySelectorAll('button[data-' + field + ']'))
      btn.setAttribute('aria-pressed',String(btn.dataset[field] === value))
  const direction = plan.composition
  el('palette').value = plan.palette
  el('face').value = plan.type.face
  el('asset').hidden = brief.intent === 'manage'
  el('data-note').hidden = brief.intent !== 'manage'
  el('artwork').checked = direction.artwork
  el('swatches').replaceChildren(...Object.entries(plan.colors).map(([name,color])=>{
    const item = document.createElement('span')
    item.style.background = color
    item.title = roles[name] + ' ' + color
    item.setAttribute('role','img')
    item.setAttribute('aria-label',item.title)
    return item
  }))
  el('layout').textContent = direction.title
  el('detail').textContent = direction.desktop
  el('notes-title').textContent = plan.subject
  el('summary').textContent = direction.reason
  el('adapt').textContent = direction.mobile
  el('media').textContent = direction.media
  el('alternate').textContent = direction.alternative.title + '. ' + direction.alternative.useWhen
  el('check').textContent = plan.review[0]
  el('verdict').textContent = plan.checks.filter(c => c.pass).length + ' of ' + plan.checks.length + ' meet the target'
  el('checks').replaceChildren(...plan.checks.map(c=>{
    const tr = document.createElement('tr')
    for (const text of [roles[c.foreground] + ' on ' + roles[c.background].toLowerCase(), c.ratio.toFixed(2), c.minimum.toFixed(1)]) {
      const td = document.createElement('td')
      td.textContent = text
      tr.append(td)
    }
    return tr
  }))
  el('css').textContent = css
  el('feedback').textContent = ''
  el('loading').hidden = true
  el('lab').hidden = false
}
el('examples').addEventListener('click',event=>{
  const next = event.target.closest('button')?.dataset.intent
  if (!next || next === brief.intent) return
  brief = { ...briefs[next] }
  selected = 0
  open = false
  save()
})
el('priority').addEventListener('click',event=>{
  const priority = event.target.closest('button')?.dataset.priority
  if (priority) { brief.priority = priority; save() }
})
el('size').addEventListener('click',event=>{
  const value = event.target.closest('button')?.dataset.size
  if (value) { size = value; save() }
})
for (const key of ['palette','face','artwork']) el(key).addEventListener('change',event=>{
  brief[key] = key === 'artwork' ? event.target.checked : event.target.value
  save()
})
el('accent').addEventListener('change', event => {
  brief.colors = { accent: event.target.value }
  save()
})
el('restore').addEventListener('click',()=>{
  delete brief.colors
  save()
  el('accent').focus()
})
el('reset').addEventListener('click',()=>{
  brief = { ...briefs[brief.intent] }
  selected = 0
  open = false
  size = 'fluid'
  save()
})
el('copy').addEventListener('click',async()=>{
  const value = css
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
    if (css === value) el('feedback').textContent = 'CSS copied.'
  } catch {
    if (css !== value) return
    el('code-panel').open = true
    el('css').focus()
    const selection = getSelection()
    selection.selectAllChildren(el('css'))
    el('feedback').textContent = 'Clipboard unavailable. Copy the selected CSS below.'
  }
})
function download(data, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2) + '\n'],{type:'application/json'}))
  a.download = plan.intent + '-' + name + '.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
el('download').addEventListener('click',()=>download(plan,'plan'))
el('brief').addEventListener('click',()=>download(brief,'brief'))
window.addEventListener('popstate',load)
load()
