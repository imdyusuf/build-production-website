// A structured brief in, an editable design proposal out. Also runs in a browser.
const directions = {
  attend: {
    palette: 'vermilion', face: 'sans',
    explore: ['Event poster', 'Build one lockup from the title, date and venue. Put the program immediately after it.',
      'Stack the date under the title. Keep venue and admission in the same view.'],
    act: ['Program first', 'Lead with the next performance. Align times, venues and availability in reading order.',
      'Put time before name and repeat the venue beside the selected performance.'],
    verify: 'Change the date. The venue, availability and destination must still describe the selected event.',
  },
  shop: {
    palette: 'clay', face: 'serif',
    explore: ['Product study', 'Give the object the largest area. Place the selected finish, price and availability together.',
      'Crop around the defining detail and follow it with the selected variant and total.'],
    act: ['Variant selector', 'Start with the selection, final price and stock. Keep the object visible as a reference.',
      'Move secondary details below the choices. Keep the price and action next to each other.'],
    verify: 'Change a variant. The name, price, availability and item sent to the cart must agree.',
  },
  book: {
    palette: 'marine', face: 'sans',
    explore: ['Service overview', 'Explain what the visit includes, its duration and where it takes place before presenting times.',
      'Group scope and duration with the next step. Defer secondary background details.'],
    act: ['Availability first', 'Start with the date and available times. Place service details beside the selector.',
      'Use a single time list with the time zone and selected date in view.'],
    verify: 'Select an unavailable time. Explain the conflict and keep alternative times accessible.',
  },
  manage: {
    palette: 'graphite', face: 'mono',
    explore: ['Workload overview', 'Group records by state. Show denominators and connect each summary to its records.',
      'Use a short summary followed by labelled rows. Keep the active filter visible.'],
    act: ['Exception queue', 'Put the records needing attention first. Align identifiers, owners and actions in columns.',
      'Keep identity and status on each row. Move secondary fields into a disclosure.'],
    verify: 'Filter or reorder. Keep the selected record identifiable and expose its status without color.',
  },
  read: {
    palette: 'grove', face: 'serif',
    explore: ['Feature opening', 'Set a distinctive headline and standfirst. Follow with a byline and a calm reading column.',
      'Retain the headline and opening thought together. Place credits alongside their source.'],
    act: ['Answer first', 'Lead with the answer and its evidence. Follow with a labelled route into the full explanation.',
      'Bring the first useful paragraph ahead of supporting illustrations and navigation.'],
    verify: 'Open a section link. Its heading must be visible and the reading position easy to recover.',
  },
}
const palettes = {
  vermilion: ['#fff4da', '#221712', '#634e3e', '#c52c10', '#ffffff', '#003996'],
  clay: ['#f7f2eb', '#292119', '#67564b', '#673b27', '#fff9f5', '#173dc3'],
  marine: ['#eaf2ff', '#10234b', '#3a5471', '#1748bb', '#ffffff', '#8b2a09'],
  graphite: ['#112323', '#f2f9f5', '#abcbc4', '#a6efd8', '#0b2822', '#ffd184'],
  grove: ['#f5f3e5', '#183e32', '#456153', '#255943', '#fffef4', '#902d16'],
}
const faces = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'system-ui, sans-serif',
  mono: 'ui-monospace, "Courier New", monospace',
}
const roles = ['paper', 'ink', 'muted', 'accent', 'onAccent', 'focus']
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const hex = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
const pairs = [
  ['ink', 'paper', 4.5], ['muted', 'paper', 4.5], ['onAccent', 'accent', 4.5],
  ['accent', 'paper', 3], ['focus', 'paper', 3],
]
export const choices = Object.freeze({
  intents: Object.freeze(Object.keys(directions)), palettes: Object.freeze(Object.keys(palettes)),
  faces: Object.freeze(Object.keys(faces)), priorities: Object.freeze(['explore', 'act']),
})

function luminance(color) {
  const [r, g, b] = color.slice(1).match(/../g).map(part => {
    const v = parseInt(part, 16) / 255
    return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
  })
  return .2126 * r + .7152 * g + .0722 * b
}
export function contrast(foreground, background) {
  if (!hex(foreground) || !hex(background)) throw Error('Use six-digit hex colors.')
  const a = luminance(foreground), b = luminance(background)
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
}

function validate(brief) {
  const allowed = ['subject', 'audience', 'action', 'intent', 'priority', 'artwork', 'palette', 'face', 'colors']
  if (!isObject(brief) || Object.keys(brief).some(k => !allowed.includes(k)))
    throw Error('Check the brief fields. See the design guide.')
  for (const key of ['subject', 'audience', 'action']) {
    const value = brief[key]
    if (typeof value !== 'string' || !value.trim() || value.length > 160 || value.includes(String.fromCharCode(8212)) || /[\u0000-\u001f\u007f]/u.test(value))
      throw Error('Use a short, single-line ' + key + ' in the brief.')
  }
  for (const key of ['intent', 'priority', 'palette', 'face']) {
    if (key === 'intent' || key === 'priority' || Object.hasOwn(brief, key)) {
      const options = choices[key === 'priority' ? 'priorities' : key + 's']
      if (!options.includes(brief[key])) throw Error('Choose ' + key + ' from ' + options.join(', ') + '.')
    }
  }
  if ('artwork' in brief && typeof brief.artwork !== 'boolean') throw Error('Set artwork to true or false.')
  if ('colors' in brief && (!isObject(brief.colors) ||
      Object.entries(brief.colors).some(([key, value]) => !roles.includes(key) || !hex(value))))
    throw Error('Use known color roles and six-digit hex colors.')
}

export function planDesign(brief) {
  validate(brief)
  const { subject, audience, action, intent, priority } = brief
  const profile = directions[intent]
  const palette = brief.palette ?? profile.palette
  const face = brief.face ?? profile.face
  const colors = Object.fromEntries(roles.map((key, i) => [key, brief.colors?.[key] ?? palettes[palette][i]]))
  if (brief.colors?.accent && !brief.colors.onAccent) {
    colors.onAccent = contrast('#ffffff', colors.accent) > contrast('#000000', colors.accent) ? '#ffffff' : '#000000'
  }
  const checks = pairs.map(([foreground, background, minimum]) => {
    const ratio = contrast(colors[foreground], colors[background])
    return { foreground, background, minimum, ratio: Math.floor(ratio * 100) / 100, pass: ratio >= minimum }
  })
  const [title, desktop, mobile] = profile[priority]
  const other = priority === 'act' ? 'explore' : 'act'
  const asset = intent !== 'manage' && brief.artwork === true
  const operating = intent === 'manage'
  const feature = priority === 'explore'
  const longTitle = [...subject.trim()].length > 26
  const large = feature && !operating && !longTitle
  const display = large ? 'clamp(2.5rem, 1.3rem + 5vw, 6rem)'
    : operating ? 'clamp(1.5rem, 1.2rem + 1.5vw, 2.5rem)' : 'clamp(1.875rem, 1.25rem + 2.6vw, 3.75rem)'
  const type = {
    face, display: faces[face], body: intent === 'read' ? faces.serif : faces.sans,
    size: display, weight: face === 'serif' ? 500 : 700,
    tracking: face === 'mono' ? '-0.035em' : '-0.045em',
    leading: large ? 1.02 : 1.12, bodySize: intent === 'read' ? '1.125rem' : '1rem',
    bodyLeading: intent === 'read' ? 1.65 : operating ? 1.4 : 1.5,
    measure: intent === 'read' ? '64ch' : operating ? '44ch' : '52ch',
    numbers: operating || intent === 'book' || intent === 'shop' ? 'tabular-nums' : 'normal',
  }
  const textOnly = !asset && intent === 'shop'
  const composition = {
    title: textOnly && feature ? 'Product specifications' : title,
    desktop: textOnly && feature ? 'Identify the product in type and align variant, price and availability. Make differences explicit.'
      : textOnly ? 'Lead with a labelled option list, the selected price and stock. Explain each option in plain language.' : desktop,
    mobile: textOnly ? 'Keep the selected variant and total above the action. Wrap the full option names.' : mobile,
    reason: feature ? 'Give ' + audience + ' enough context to decide whether to ' + action + '.'
      : 'Bring the controls or answer needed to ' + action + ' within reach of ' + audience + '.',
    alternative: { title: textOnly && !feature ? 'Product specifications' : profile[other][0], useWhen: feature ? 'The visitor arrives ready to act.' : 'The visitor needs context first.' },
    media: operating ? 'Use the records themselves. Keep units and time windows visible.'
      : asset ? (feature ? 'Use the approved artwork as the focal image. Preserve its subject at narrow widths.'
        : 'Keep artwork secondary. Place the action before the crop on phones.')
      : 'Let type, spacing and useful details carry the page. Omit the empty media area.',
    artwork: asset,
  }
  const space = {
    gap: operating ? '.75rem' : feature ? 'clamp(1rem, 3vw, 2.5rem)' : 'clamp(1rem, 2vw, 1.5rem)',
    gutter: operating ? 'clamp(1rem, 2vw, 2rem)' : 'clamp(1rem, 4vw, 4rem)',
    radius: intent === 'book' ? '.75rem' : operating ? '.375rem' : '.125rem',
  }
  const review = [
    profile.verify,
    'Check the reading order, wrapping and the action with enlarged text and the longest real label.',
    'Confirm fallback fonts and script coverage. Review the focus ring with a visible offset against the paper.',
  ]
  if (longTitle) review.push('Use a smaller display size and test an awkward break in the supplied title.')
  if (intent === 'shop' && !asset) review.push('Confirm that shoppers can identify all variants without photographs.')
  return { subject, audience, action, intent, priority, composition, palette, colors, type, space, checks,
    status: checks.every(pair => pair.pass) ? 'ready-for-review' : 'needs-color-changes', review }
}

// Only validated roles and internally generated values enter CSS, never the brief's prose.
export function designCSS(brief) {
  const { status, colors, type, space } = planDesign(brief)
  if (status !== 'ready-for-review') throw Error('Review failing color pairs in the JSON plan before exporting CSS.')
  const values = { ...colors, displayFont: type.display, bodyFont: type.body, displaySize: type.size,
    displayWeight: type.weight, displayTracking: type.tracking, displayLeading: type.leading,
    bodySize: type.bodySize, bodyLeading: type.bodyLeading, measure: type.measure, numbers: type.numbers, ...space }
  const lines = Object.entries(values).map(([name, value]) =>
    '  --bpw-' + name.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ': ' + value + ';')
  return ':root {\n' + lines.join('\n') + '\n}\n'
}
